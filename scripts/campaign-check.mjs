// Focused campaign-sequence checks: Missions 2 & 3 + closure + epilogues + restart.
// Progression tested independently of route navigation via position hooks.
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://127.0.0.1:4174/last-ferry/';
const results = [];
const log = (ok, name, detail = '') => {
  results.push({ ok, name, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${detail ? ' (' + detail + ')' : ''}`);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForTimeout(1500);

const F = () => page.keyboard.press('KeyF');
const m = () => page.evaluate(() => ({
  mission: window.__LAST_FERRY.mission(),
  closure: window.__LAST_FERRY.closureVisible(),
  documents: window.__LAST_FERRY.documentsVisible(),
  parcel: window.__LAST_FERRY.parcelVisible(),
  markerIds: window.__LAST_FERRY.markerIds(),
  mode: window.__LAST_FERRY.getMode(),
  objective: document.getElementById('objective').textContent,
  dialogue: document.getElementById('dialogue').textContent,
  endingVisible: document.getElementById('ending').classList.contains('visible'),
  replayVisible: getComputedStyle(document.getElementById('replay-btn')).display !== 'none',
  restartVisible: getComputedStyle(document.getElementById('restart-btn')).display !== 'none',
  epilogue: document.getElementById('epilogue-text').textContent,
}));
const teleport = (x, z) => page.evaluate(([x, z]) => window.__LAST_FERRY.PLAYER.pos.set(x, 0, z), [x, z]);
const pos = () => page.evaluate(() => window.__LAST_FERRY.PLAYER.pos.toArray());
const carPos = () => page.evaluate(() => window.__LAST_FERRY.CAR.pos.toArray());
const charPosition = () => page.evaluate(() => ({ clerk: true, representative: true }));

// --- Early interactions are inert (no mission advance) ---
await teleport(46, 10);   // at the shopkeeper (before the delivery)
await F();
await page.waitForTimeout(300);
let st = await m();
log(st.mission.id === 'last-delivery' && st.mission.state === 'available',
  'early F at the shopkeeper cannot start a later mission',
  `state=${st.mission.id}/${st.mission.state}`);

// --- Mission 1: accept at the dispatcher ---
await teleport(-42, -30);
await F();
await page.waitForTimeout(300);
st = await m();
log(st.mission.id === 'last-delivery' && st.mission.state === 'carrying', 'job accepted at the dispatcher', `state=${st.mission.state}`);
log(st.parcel && st.markerIds.join(',') === 'recipient', 'parcel + recipient beacon while carrying', `parcel=${st.parcel} markers=${st.markerIds}`);

// --- Mission 1: complete at the recipient ---
await teleport(42, -14);
await F();
await page.waitForTimeout(300);
st = await m();
log(st.mission.id === 'last-delivery' && st.mission.state === 'complete', 'delivery complete at the recipient');
log(st.replayVisible, 'replay action available after delivery (kept through completion)');
log(!st.closure && !st.documents, 'road closure not yet visible at completion');

// --- Mission 2: ask at the recipient ---
await teleport(42, -14);
await F();
await page.waitForTimeout(500);
st = await m();
log(st.mission.id === 'closed-road' && st.mission.state === 'carrying',
  'F at the recipient starts the Closed Road', `state=${st.mission.state}`);
log(st.closure, 'road closure is activated at the ask');
log(st.markerIds.join(',') === 'shopkeeper', 'beacon points to the shopkeeper', `markers=${st.markerIds}`);
log(!st.parcel && !st.documents, 'parcel hidden, documents not yet revealed');
log(st.dialogue.length > 20, 'ask dialogue shown', `"${st.dialogue.slice(0, 60)}..."`);

// --- Closure collider: courier pushed out of the barrier ---
await page.evaluate(() => window.__LAST_FERRY.PLAYER.pos.set(41, 0, 0));
await page.waitForTimeout(1200);
const c = await pos();
const inClosure = c[0] >= 39.25 && c[0] <= 42.75 && c[2] >= -6.75 && c[2] <= 6.75;
log(!inClosure, 'on-foot closure collider pushes the courier out',
  `pos=(${c[0].toFixed(1)}, ${c[2].toFixed(1)})`);

// --- Mission 2: meet the shopkeeper ---
await teleport(46, 9);
await F();
await page.waitForTimeout(400);
st = await m();
log(st.mission.id === 'last-ferry' && st.mission.state === 'available',
  'meeting the shopkeeper reveals documents and starts the last ferry', `state=${st.mission.state}`);
log(st.documents, 'documents are carried by the courier');
log(st.markerIds.join(',') === 'clerk,representative', 'both choices are visible at the terminal',
  `markers=${st.markerIds}`);
log(!st.parcel && st.closure, 'parcel gone, closure remains visible at the terminal');
log(st.dialogue.length > 20, 'document reveal dialogue shown', `"${st.dialogue.slice(0, 60)}..."`);

// --- Mission 3: representative epilogue (choice 1) ---
await teleport(4, 35);
await F();
await page.waitForTimeout(400);
st = await m();
log(st.mission.done && st.mission.epilogue === 'representative',
  'choosing the representative completes the story', `epilogue=${st.mission.epilogue}`);
log(st.endingVisible && st.epilogue.length > 20, 'representative epilogue is shown', `"${st.epilogue.slice(0, 60)}..."`);
log(st.restartVisible, 'Restart Story action is available at the ending');
log(st.markerIds.length === 0 && !st.documents && !st.parcel, 'beacons and carriers hidden at the ending');

// --- Campaign restart restores the story ---
await page.locator('#restart-btn').click();
await page.waitForTimeout(500);
st = await m();
const car = await carPos();
const start = [-42, -30];
log(st.mission.id === 'last-delivery' && st.mission.state === 'available' && !st.mission.done,
  'restart resets campaign to mission 1 available', `id=${st.mission.id} state=${st.mission.state}`);
log(!st.closure && !st.documents && !st.parcel && !st.endingVisible,
  'restart restores closure, carriers, ending');
log(st.objective.toLowerCase().includes('accept'), 'HUD objective reset to the first mission', `"${st.objective}"`);
const p = await pos();
log(Math.abs(p[0] - start[0]) < 0.5 && Math.abs(p[2] - start[1]) < 0.5,
  'courier reset to the garage spawn', `pos=(${p[0].toFixed(1)}, ${p[2].toFixed(1)})`);
log(Math.abs(car[0] - -16) < 0.5 && Math.abs(car[2] - 3) < 0.5,
  'car reset to the road spawn', `pos=(${car[0].toFixed(1)}, ${car[2].toFixed(1)})`);
log(st.markerIds.join(',') === 'dispatcher', 'beacon back at the garage dispatcher', `markers=${st.markerIds}`);

// --- Mission 3: clerk epilogue (choice 2) after a restart ---
await teleport(-42, -30); await F(); await page.waitForTimeout(300);
await teleport(42, -14); await F(); await page.waitForTimeout(300);
await teleport(42, -14); await F(); await page.waitForTimeout(400);
await teleport(46, 9); await F(); await page.waitForTimeout(400);
st = await m();
log(st.mission.id === 'last-ferry' && st.mission.state === 'available',
  'campaign redone to the terminal', `id=${st.mission.id} state=${st.mission.state}`);
log(st.closure, 'closure re-activated independently of route navigation');
await teleport(-4, 35);
await F();
await page.waitForTimeout(400);
st = await m();
log(st.mission.done && st.mission.epilogue === 'clerk',
  'choosing the clerk completes the story', `epilogue=${st.mission.epilogue}`);
log(st.endingVisible && st.epilogue.length > 20, 'clerk epilogue is shown', `"${st.epilogue.slice(0, 60)}..."`);

// --- Restart through the closing page reset after ending ---
await page.locator('#ending-restart-btn').click();
await page.waitForTimeout(500);
st = await m();
log(st.mission.id === 'last-delivery' && st.mission.state === 'available' && !st.endingVisible && !st.closure,
  'restart via the ending panel restores a valid start');

console.log(`\n${results.filter(r => r.ok).length}/${results.length} campaign checks passed`);
process.exit(results.every(r => r.ok) ? 0 : 1);
