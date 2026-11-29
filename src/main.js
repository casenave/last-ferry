// Dusk harbor district — Last Ferry (walkable + driving milestone)
import * as THREE from 'three';
import { buildDistrict } from './world_visual.js';
import { WORLD, safeCameraDistance, ROAD_CLOSURE } from './world.js';
import { buildCourier, resetCourier, placeCourierAt, updateCourier, PLAYER } from './player.js';
import { buildCar, resetCar, updateCar, carBounds, exitSpot, CAR } from './vehicle.js';
import { makeInput } from './input.js';
import {
  mission, getCurrentDef,
  startDeliveryJob, completeDelivery, askShopkeeper, completeShopkeeper,
  chooseClerk, chooseRepresentative, resetMissionState, MISSION_DEFS,
} from './mission.js';
import { buildCharacters } from './characters.js';
import { ROAD_CLOSURE as CLOSURE_BOX } from './world.js';

const dom = document.getElementById('app');
const lockNote = document.getElementById('lock-note');
const resetBtn = document.getElementById('reset-btn');
const captureBtn = document.getElementById('capture-btn');
const lockStatus = document.getElementById('lock-status');
const hint = document.getElementById('hint');
const controlsPanel = document.getElementById('controls');
const instructionsEl = document.getElementById('instructions');
const speedEl = document.getElementById('speed');
const modeEl = document.getElementById('mode');
const objectiveEl = document.getElementById('objective');
const dialogueEl = document.getElementById('dialogue');
const replayBtn = document.getElementById('replay-btn');
const endingEl = document.getElementById('ending');
const epilogueEl = document.getElementById('epilogue-text');
const restartBtn = document.getElementById('restart-btn');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 400);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
dom.appendChild(renderer.domElement);

buildDistrict(scene);
scene.add(buildCourier());
scene.add(buildCar());

// Story characters + marker beacons
const { dispatcher, recipient, shopkeeper, clerk, representative, beacons } = buildCharacters(scene);
const BEACONS = beacons;

// Parcel carried by the courier (visible only during the first mission)
let parcel = null;
function ensureParcel() {
  if (parcel || !PLAYER.group) return;
  parcel = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.4, 0.45),
    new THREE.MeshLambertMaterial({ color: 0xd9b45a })
  );
  parcel.position.set(0, 2.05, -0.45);
  parcel.visible = false;
  PLAYER.group.add(parcel);
}
ensureParcel();
function setParcelVisible(v) { if (parcel) parcel.visible = v; }

// Documents carried by the courier (visible during the last mission)
let documents = null;
function ensureDocuments() {
  if (documents || !PLAYER.group) return;
  documents = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.12, 0.5),
    new THREE.MeshLambertMaterial({ color: 0xe8f4d8 })
  );
  documents.position.set(0, 2.15, -0.5);
  documents.visible = false;
  PLAYER.group.add(documents);
}
ensureDocuments();
function setDocumentsVisible(v) { if (documents) documents.visible = v; }

// Road closure (Mission 2): visible barrier across the main road
const closureMesh = (() => {
  const g = new THREE.Group();
  // Striped barrier frame
  const frameMat = new THREE.MeshLambertMaterial({ color: 0xf2e7c9 });
  const stripeMat = new THREE.MeshLambertMaterial({ color: 0xd8542c });
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 0.5), stripeMat);
  board.position.set(0, 1.15, 0); g.add(board);
  for (let i = -1; i <= 1; i++) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.6, 0.35), frameMat);
    leg.position.set(i * 1.6, 0.75, 0); g.add(leg);
  }
  for (const dz of [-4.5, 4.5]) {
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 8), stripeMat);
    tri.position.set(1.1, 0.7, dz); g.add(tri);
  }
  // Hazard sign
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.9, 1.2), new THREE.MeshLambertMaterial({ color: 0xffc75e }));
  sign.position.set(-1.7, 1.4, 0); g.add(sign);
  g.position.set(CLOSURE_BOX.x, 0, CLOSURE_BOX.z);
  g.visible = false;
  g.userData.isClosure = true;
  scene.add(g);
  return g;
})();
function setClosureVisible(v) { closureMesh.visible = v; }

// Landmark label sprites
function makeLabel(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(20,16,30,0.75)'; ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffc75e'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = '#ffe9c0'; ctx.font = 'bold 56px Georgia';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 2.5),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  m.userData.isLabel = true;
  return m;
}
for (const lm of Object.values(WORLD.landmarks)) {
  const l = makeLabel(lm.name);
  l.position.set(lm.x, 9.5, lm.z);
  scene.add(l);
}

const { input, getYaw, getPitch, requestCapture, release } = makeInput(dom);

// --- Mode state ---
let mode = 'walk';   // 'walk' | 'drive'

function showHint(text, ms = 2200) {
  hint.textContent = text;
  hint.classList.add('visible');
  clearTimeout(showHint._t);
  showHint._t = setTimeout(() => hint.classList.remove('visible'), ms);
}

function showDialogue(text, ms = 5200) {
  dialogueEl.textContent = text;
  dialogueEl.classList.add('visible');
  clearTimeout(showDialogue._t);
  showDialogue._t = setTimeout(() => dialogueEl.classList.remove('visible'), ms);
}

function showEnding(epilogueText) {
  epilogueEl.textContent = epilogueText;
  endingEl.classList.add('visible');
}
function hideEnding() {
  endingEl.classList.remove('visible');
}

function currentBeaconIds() {
  if (mission.done) return [];
  if (mission.id === 'last-delivery') {
    if (mission.state === 'available') return ['dispatcher'];
    if (mission.state === 'carrying') return ['recipient'];
    return []; // mission 1 complete — next step begins on F at the recipient
  }
  if (mission.id === 'closed-road') return mission.state === 'carrying' ? ['shopkeeper'] : [];
  if (mission.id === 'last-ferry') return mission.state === 'available' ? ['clerk', 'representative'] : [];
  return [];
}

function updateMarkers() {
  const ids = currentBeaconIds();
  for (const [id, g] of Object.entries(BEACONS)) g.visible = ids.includes(id);
  // legacy marker lookup for tests
  return ids;
}

function currentObjectiveText() {
  if (mission.done) return 'Ferry departed — the story is told';
  const def = getCurrentDef();
  if (mission.id === 'last-delivery') {
    return mission.state === 'complete'
      ? 'Delivery complete! Ask the market recipient about the shopkeeper.'
      : def.objective[mission.state];
  }
  if (mission.id === 'closed-road') {
    // carrying phase: ask already happened (mission 2 begins with the ask)
    return def.objective.carrying;
  }
  if (mission.id === 'last-ferry') return def.objective.available;
  return def.objective[mission.state] || '';
}

function updateHUD() {
  modeEl.textContent = mode === 'walk' ? 'On foot' : 'Driving';
  speedEl.textContent = mode === 'drive' ? `${Math.abs(CAR.speed * 3.6).toFixed(0)} km/h` : '';
  instructionsEl.innerHTML = mode === 'walk'
    ? `<b>WASD / Arrows</b> — walk<br><b>Mouse</b> — look &nbsp; <b>Click scene</b> — capture<br><b>E</b> — enter car (near it)<br><b>F</b> — talk to a character<br><b>R</b> — reset to garage (preserves story)`
    : `<b>W / Up</b> — accelerate &nbsp; <b>S / Down</b> — brake / reverse<br><b>A,D / Left,Right</b> — steer &nbsp; <b>E</b> — exit car (when stopped)<br><b>F</b> — mission interaction is on-foot only<br><b>R</b> — reset driving (preserves story)`;
  resetBtn.textContent = mode === 'walk' ? 'Reset to Garage (R)' : 'Reset driving (R)';
  modeEl.style.color = mode === 'walk' ? '#9fd4ff' : '#ffc75e';
  objectiveEl.textContent = currentObjectiveText();

  // Parcel: visible only during the first mission
  setParcelVisible(mission.id === 'last-delivery' && mission.state === 'carrying');
  // Documents: visible during the last mission
  setDocumentsVisible(mission.id === 'last-ferry' && !mission.done);
  // Closure: visible only while Mission 2 is active (after the ask, until the end)
  setClosureVisible(mission.id === 'closed-road' || mission.id === 'last-ferry');
  // Beacons
  updateMarkers();
  // Action buttons
  replayBtn.style.display = mission.id === 'last-delivery' && mission.state === 'complete' ? 'inline-block' : 'none';
  restartBtn.style.display = mission.done ? 'inline-block' : 'none';
  // Dialogue/ending cleanup
  if (mission.done) {
    dialogueEl.classList.remove('visible');
  } else {
    hideEnding();
  }
}

const INTERACT_REACH = 4.5;
function distanceTo(t) {
  return Math.hypot(PLAYER.pos.x - t.x, PLAYER.pos.z - t.z);
}

function missionInteract() {
  if (mode !== 'walk') {
    const def = getCurrentDef();
    showDialogue(def.id === 'last-delivery' ? def.lines.acceptFromCar : 'On foot — get out of the car first.', 3000);
    return;
  }
  if (mission.done) {
    showDialogue('The story is told — use the Restart Story action to play it again.', 3000);
    return;
  }
  const def = getCurrentDef();

  if (mission.id === 'last-delivery') {
    if (mission.state === 'complete') {
      if (distanceTo(def.recipient) > INTERACT_REACH) {
        showDialogue('The delivery is done. Ask the market recipient about the shopkeeper — he is waiting at the market stall.', 4000);
        return;
      }
      const r = askShopkeeper();
      if (r.ok) {
        const askDef = getCurrentDef();
        showDialogue(askDef.lines.ask, 5200);
        updateHUD();
      }
      return;
    }
    const target = mission.state === 'available' ? def.dispatcher : def.recipient;
    if (distanceTo(target) > INTERACT_REACH) {
      showDialogue(mission.state === 'available' ? def.lines.notStarted : 'Parcel in hand — head to the market recipient.', 3000);
      return;
    }
    if (mission.state === 'available') {
      const r = startDeliveryJob();
      showDialogue(r.reason === 'started' ? def.lines.accept : def.lines.alreadyCarrying, 5200);
      updateHUD();
    } else {
      const r = completeDelivery();
      if (r.ok) {
        showDialogue(`${def.recipient.line} Delivery complete!`, 6000);
        updateHUD();
      } else {
        showDialogue(def.lines.notStarted, 3000);
      }
    }
    return;
  }

  if (mission.id === 'closed-road') {
    const shop = def.shopkeeper;
    if (distanceTo(shop) > INTERACT_REACH) {
      showDialogue(def.lines.notNear, 4000);
      return;
    }
    const r = completeShopkeeper();
    if (r.ok) {
      showDialogue(def.lines.reveal, 7000);
      updateHUD();
    }
    return;
  }

  if (mission.id === 'last-ferry') {
    const def = getCurrentDef();
    if (distanceTo(def.clerk) <= INTERACT_REACH) {
      const r = chooseClerk();
      if (r.ok) {
        showDialogue(def.lines.clerkAsked, 5200);
        showEnding(def.epilogues.clerk);
        updateHUD();
      }
      return;
    }
    if (distanceTo(def.representative) <= INTERACT_REACH) {
      const r = chooseRepresentative();
      if (r.ok) {
        showDialogue(def.lines.repAsked, 5200);
        showEnding(def.epilogues.representative);
        updateHUD();
      }
      return;
    }
    showDialogue(def.lines.notNear, 4000);
    return;
  }
}

function replayMission() {
  resetMissionState();
  setClosureVisible(false);
  setDocumentsVisible(false);
  setParcelVisible(false);
  hideEnding();
  placeCourierAt(WORLD.landmarks.garage.spawn.x, WORLD.landmarks.garage.spawn.z);
  mode = 'walk';
  PLAYER.group.visible = true;
  resetCar();
  dialogueEl.classList.remove('visible');
  hint.classList.remove('visible');
  updateHUD();
  showHint('Mission reset — The Last Delivery is available again', 2600);
}

replayBtn.addEventListener('click', () => replayMission());
restartBtn.addEventListener('click', () => replayMission());
const endingRestartBtn = document.getElementById('ending-restart-btn');
if (endingRestartBtn) endingRestartBtn.addEventListener('click', () => replayMission());

function nearCar() {
  const dx = PLAYER.pos.x - CAR.pos.x, dz = PLAYER.pos.z - CAR.pos.z;
  return Math.hypot(dx, dz) < 5.6;
}

function toggleEnterCar() {
  if (mode !== 'walk' || !nearCar()) return;   // one press, one transition
  PLAYER.group.visible = false;
  hint.classList.remove('visible');
  mode = 'drive';
  updateHUD();
}

function toggleExitCar() {
  if (mode !== 'drive') return;
  if (Math.abs(CAR.speed) > 0.9) {
    showHint('Slow down first — pull the car to a stop to exit');
    return;
  }
  const spot = exitSpot();
  if (!spot) {
    showHint('No clear spot beside the car — keep it parked or drive away');
    return;
  }
  placeCourierAt(spot.x, spot.z);
  PLAYER.group.visible = true;
  mode = 'walk';
  updateHUD();
  hint.classList.remove('visible');
  PLAYER.group.rotation.y = Math.atan2(CAR.pos.x - spot.x, CAR.pos.z - spot.z);
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;   // hold key: no repeated missions/actions
  if (e.code === 'KeyE') {
    if (mode === 'walk') toggleEnterCar();
    else toggleExitCar();
  }
  if (e.code === 'KeyF') {
    missionInteract();
  }
  if (e.code === 'KeyR') reset();
});

captureBtn.addEventListener('click', (e) => { e.stopPropagation(); if (input.pointerLocked) release(); else requestCapture(); });
resetBtn.addEventListener('click', () => reset());
window.addEventListener('pointerlockchange-ui', (e) => {
  lockNote.style.display = e.detail ? 'none' : 'block';
  lockStatus.textContent = e.detail ? 'Mouse captured' : 'Mouse released';
});

function reset() {
  if (mode === 'drive') {
    resetCar();
    showHint('Car reset to road spawn');
  } else {
    resetCourier();
    showHint('Reset to the Garage');
  }
  updateHUD();
}

// Keyboard-relative forward direction for walking (camera-facing)
// and car driving are independent systems.
let last = performance.now();
let camPos = new THREE.Vector3();
let camInit = false;
const camTarget = new THREE.Vector3();

const STEP = 1 / 120;
let acc = 0;

function tick() {
  requestAnimationFrame(tick);
  const now = performance.now();
  let dt = (now - last) / 1000;
  last = now;
  dt = Math.min(dt, 1 / 5);
  acc += dt;

  const yaw = getYaw(), pitch = getPitch();
  const sin = Math.sin(yaw), cos = Math.cos(yaw);

  if (mode === 'walk') {
    if (nearCar()) {
      const d = Math.hypot(PLAYER.pos.x - CAR.pos.x, PLAYER.pos.z - CAR.pos.z);
      hint.textContent = `Car nearby — press E to enter (${d.toFixed(1)}m)`;
      hint.classList.add('visible');
    }
  }

  input.cameraDir = { x: -sin, z: -cos };

  while (acc >= STEP) {
    if (mode === 'walk') {
      updateCourier(STEP, input, [carBounds()]);
    } else {
      updateCar(STEP, input);
    }
    acc -= STEP;
  }

  const targetPos = mode === 'walk' ? PLAYER.pos : CAR.pos;
  const baseDist = mode === 'walk' ? 9.5 : 12.5;
  const targetHeight = mode === 'walk' ? 1.6 : 2.2;

  const horiz = baseDist * Math.cos(pitch);
  const height = baseDist * Math.sin(pitch);

  const safeDist = safeCameraDistance(
    { x: targetPos.x, z: targetPos.z },
    { x: targetPos.x + sin * horiz, z: targetPos.z + cos * horiz },
    horiz, 1.0
  );
  camPos.set(
    targetPos.x + sin * safeDist,
    targetHeight + height * (safeDist / horiz),
    targetPos.z + cos * safeDist
  );
  camTarget.set(targetPos.x, targetHeight, targetPos.z);

  if (!camInit) { camera.position.copy(camPos); camInit = true; }
  const ease = 1 - Math.exp(-dt * 7);
  camera.position.lerp(camPos, ease);
  camera.lookAt(camTarget);

  for (const o of scene.children) {
    if (o.userData && o.userData.isLabel) o.lookAt(camera.position);
  }

  if (mode === 'drive') {
    const spd = Math.abs(CAR.speed * 3.6);
    if (speedEl.textContent !== `${spd.toFixed(0)} km/h`) speedEl.textContent = `${spd.toFixed(0)} km/h`;
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

resetBtn.textContent = 'Reset to Garage (R)';
updateHUD();

window.__LAST_FERRY = {
  PLAYER, CAR, WORLD, reset, input, updateHUD, exitSpot, getMode: () => mode,
  toggleEnterCar, toggleExitCar, mission: () => ({ state: mission.state, id: mission.id, done: mission.done, epilogue: mission.epilogue }),
  goal: () => getCurrentDef(),
  setParcelVisible, parcelVisible: () => parcel ? parcel.visible : false,
  setClosureVisible, closureVisible: () => closureMesh.visible,
  documentsVisible: () => documents ? documents.visible : false,
  markerPos: () => {
    const ids = currentBeaconIds();
    if (!ids.length) return null;
    return BEACONS[ids[0]].position.toArray();
  },
  markerVisible: () => currentBeaconIds().length > 0,
  markerIds: () => currentBeaconIds(),
  replayMission,
};

console.log('Last Ferry — walk + drive milestone');

tick();
