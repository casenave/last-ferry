// Browser verification: loads the production build from a nested path and checks
// input, movement, collisions, bounds and reset. Prints PASS/FAIL lines.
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

// Canvas exists
const canvas = await page.locator('#app canvas').count();
log(canvas > 0, 'canvas rendered', `${canvas} canvas(s)`);

// Expose game state
const state = () => page.evaluate(() => ({
  pos: window.__LAST_FERRY.PLAYER.pos.toArray(),
  keysLocked: window.__LAST_FERRY.input.pointerLocked,
  landmarks: Object.keys(window.__LAST_FERRY.WORLD.landmarks),
}));

const initial = await state();
log(initial.pos[2] < -29, 'initial spawn near garage (south of garage)', `z=${initial.pos[2].toFixed(2)}`);
log(initial.landmarks.includes('garage') && initial.landmarks.includes('market') && initial.landmarks.includes('ferry'),
  'three named landmarks present', initial.landmarks.join(','));

// Movement: hold W for 700ms
await page.keyboard.down('KeyW');
await page.waitForTimeout(700);
await page.keyboard.up('KeyW');
await page.waitForTimeout(300);
const afterMove = await state();
const moved = Math.hypot(afterMove.pos[0] - initial.pos[0], afterMove.pos[2] - initial.pos[2]);
log(moved > 1.0, 'WASD movement (camera-relative forward)', `moved ${moved.toFixed(2)}u`);

// Collision / wall stop: walk north (towards garage front) for 2s; expect stop.
const before = await state();
await page.keyboard.down('KeyW');
await page.waitForTimeout(2000);
await page.keyboard.up('KeyW');
await page.waitForTimeout(400);
const afterWall = await state();
// Garage collider: box x in [-54,-30], z in [-54,-38]; player radius 0.7
const wallStopped = before.pos[2] - afterWall.pos[2] > 1.0 && afterWall.pos[2] >= -37.31;
log(wallStopped, 'wall collision keeps player out of garage',
  `z: ${before.pos[2].toFixed(1)} -> ${afterWall.pos[2].toFixed(2)}`);
log(afterWall.pos[0] > -54 && afterWall.pos[0] < -30, 'player stays in garage x-range while pressed north',
  `x=${afterWall.pos[0].toFixed(2)}`);

// Bounds clamp: teleport near south edge, walk south; expect z <= 63.3
await page.evaluate(() => { window.__LAST_FERRY.PLAYER.pos.set(0, 0, 55); });
await page.keyboard.down('KeyS');
await page.waitForTimeout(3000);
await page.keyboard.up('KeyS');
await page.waitForTimeout(400);
const south = await state();
log(south.pos[2] <= 63.3 + 0.01, 'bounds clamp keeps player inside', `z=${south.pos[2].toFixed(2)} (limit 63.3)`);

// Reset: press R
await page.keyboard.press('KeyR');
await page.waitForTimeout(500);
const resetState = await state();
const rx = Math.abs(resetState.pos[0] - -42);
const rz = Math.abs(resetState.pos[2] - -30);
log(rx < 0.5 && rz < 0.5, 'R resets player to garage spawn', `pos=(${resetState.pos[0].toFixed(1)}, ${resetState.pos[2].toFixed(1)})`);

// Input focus loss: after blur, player coasts briefly then stops (no stuck input)
await page.keyboard.down('KeyD');
await page.waitForTimeout(300);
await page.evaluate(() => window.dispatchEvent(new Event('blur')));
await page.keyboard.up('KeyD');
await page.waitForTimeout(700);
const dPos1 = (await state()).pos[0];
await page.waitForTimeout(300);
const dPos2 = (await state()).pos[0];
log(Math.abs(dPos2 - dPos1) < 0.01, 'focus loss releases keys (no stuck movement)',
  `after blur: (${dPos1.toFixed(2)}) then (${dPos2.toFixed(2)})`);

// HUD present
const hud = await page.locator('#controls').isVisible();
log(hud, 'controls shown in game');
const captureBtn = await page.locator('#capture-btn').isVisible();
log(captureBtn, 'mouse capture/release button visible');

// Screenshot for the record
const out = 'verify-screenshot.png';
await page.mouse.move(640, 400);
await page.screenshot({ path: out });
console.log(`\nscreenshot: ${out}`);

// Page errors
const errs = [];
await browser.close();
console.log(`\n${results.filter(r => r.ok).length}/${results.length} checks passed`);
process.exit(results.every(r => r.ok) ? 0 : 1);
