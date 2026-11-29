// Dusk harbor district — Last Ferry (walkable + driving milestone)
import * as THREE from 'three';
import { buildDistrict } from './world_visual.js';
import { WORLD, safeCameraDistance } from './world.js';
import { buildCourier, resetCourier, placeCourierAt, updateCourier, PLAYER } from './player.js';
import { buildCar, resetCar, updateCar, carBounds, exitSpot, CAR } from './vehicle.js';
import { makeInput } from './input.js';
import { mission, getCurrentDef, startDeliveryJob, completeDelivery, resetMissionState } from './mission.js';
import { buildCharacters } from './characters.js';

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

// Story characters (dispatcher at the garage, recipient at the market)
const { dispatcher, recipient, marker } = buildCharacters(scene);

// Parcel carried by the courier (visible only when the job is in progress)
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
function setParcelVisible(v) {
  if (parcel) parcel.visible = v;
}

// Landmark label sprites
function makeLabel(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(20,16,30,0.75)';
  ctx.fillRect(0, 0, 512, 128);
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

function updateObjective() {
  const def = getCurrentDef();
  objectiveEl.textContent = def.objective[mission.state];
  // Beacon follows the current objective; hidden when the job is complete
  const target = mission.state === 'available' ? def.dispatcher : (mission.state === 'carrying' ? def.recipient : null);
  marker.visible = target !== null;
  if (target) marker.position.set(target.x, 0, target.z);
  // Parcel visible only while carrying
  setParcelVisible(mission.state === 'carrying');
  replayBtn.style.display = mission.state === 'complete' ? 'inline-block' : 'none';
}

function updateHUD() {
  modeEl.textContent = mode === 'walk' ? 'On foot' : 'Driving';
  speedEl.textContent = mode === 'drive' ? `${Math.abs(CAR.speed * 3.6).toFixed(0)} km/h` : '';
  instructionsEl.innerHTML = mode === 'walk'
    ? `<b>WASD / Arrows</b> — walk<br><b>Mouse</b> — look &nbsp; <b>Click scene</b> — capture<br><b>E</b> — enter car (near it)<br><b>F</b> — mission interaction (near the dispatcher / recipient)<br><b>R</b> — reset to garage (preserves mission)`
    : `<b>W / Up</b> — accelerate &nbsp; <b>S / Down</b> — brake / reverse<br><b>A,D / Left,Right</b> — steer &nbsp; <b>E</b> — exit car (when stopped)<br><b>F</b> — mission interaction is on-foot only<br><b>R</b> — reset driving (preserves mission)`;
  resetBtn.textContent = mode === 'walk' ? 'Reset to Garage (R)' : 'Reset driving (R)';
  modeEl.style.color = mode === 'walk' ? '#9fd4ff' : '#ffc75e';
  updateObjective();
}

function showDialogue(text, ms = 5200) {
  dialogueEl.textContent = text;
  dialogueEl.classList.add('visible');
  clearTimeout(showDialogue._t);
  showDialogue._t = setTimeout(() => dialogueEl.classList.remove('visible'), ms);
}

const INTERACT_REACH = 4.5;
function missionTarget() {
  const def = getCurrentDef();
  if (mission.state === 'available') return { ...def.dispatcher, kind: 'dispatcher' };
  if (mission.state === 'carrying') return { ...def.recipient, kind: 'recipient' };
  return null;
}
function distanceTo(t) {
  return Math.hypot(PLAYER.pos.x - t.x, PLAYER.pos.z - t.z);
}
function missionInteract() {
  const def = getCurrentDef();
  if (mode !== 'walk') {
    showDialogue(def.lines.acceptFromCar, 3000);
    return;
  }
  if (mission.state === 'complete') {
    showDialogue('Job already complete — use the Replay action to run it again.', 3000);
    return;
  }
  const target = missionTarget();
  const d = distanceTo(target);
  if (d > INTERACT_REACH) {
    showDialogue(mission.state === 'available' ? def.lines.notStarted : 'Parcel in hand — head to the market recipient.', 3000);
    return;
  }
  if (mission.state === 'available') {
    const r = startDeliveryJob();
    if (r.ok) {
      showDialogue(r.reason === 'started' ? def.lines.accept : def.lines.started, 5200);
      updateHUD();
    } else {
      showDialogue(def.lines.alreadyCarrying, 3000);
    }
  } else {
    const r = completeDelivery();
    if (r.ok) {
      showDialogue(`${def.recipient.line} Delivery complete!`, 6000);
      updateHUD();
    } else {
      showDialogue(def.lines.notStarted, 3000);
    }
  }
}

function replayMission() {
  resetMissionState();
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
  // Face player toward the car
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

// Fixed-timestep simulation for stable movement across frame rates.
const STEP = 1 / 120;   // sim step in seconds
let acc = 0;

function tick() {
  requestAnimationFrame(tick);
  const now = performance.now();
  let dt = (now - last) / 1000;
  last = now;
  dt = Math.min(dt, 1 / 5);           // clamp stall; cap prevents spiral of death
  acc += dt;


  const yaw = getYaw(), pitch = getPitch();
  const sin = Math.sin(yaw), cos = Math.cos(yaw);

  // Interaction hint
  if (mode === 'walk') {
    if (nearCar()) {
      const d = Math.hypot(PLAYER.pos.x - CAR.pos.x, PLAYER.pos.z - CAR.pos.z);
      hint.textContent = `Car nearby — press E to enter (${d.toFixed(1)}m)`;
      hint.classList.add('visible');
    }
  }

  input.cameraDir = { x: -sin, z: -cos };

  // Fixed steps: movement/collision runs at a constant step rate
  while (acc >= STEP) {
    if (mode === 'walk') {
      updateCourier(STEP, input, [carBounds()]);
    } else {
      updateCar(STEP, input);
    }
    acc -= STEP;
  }

  // Camera target & offset
  const targetPos = mode === 'walk' ? PLAYER.pos : CAR.pos;
  const baseDist = mode === 'walk' ? 9.5 : 12.5;
  const targetHeight = mode === 'walk' ? 1.6 : 2.2;

  const horiz = baseDist * Math.cos(pitch);
  const height = baseDist * Math.sin(pitch);

  // Camera-forward direction is opposite of offset dir (offset behind camera)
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

  // Face labels toward camera
  for (const o of scene.children) {
    if (o.userData && o.userData.isLabel) o.lookAt(camera.position);
  }

  // Speed readout + hint refresh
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

// Reset button label
resetBtn.textContent = 'Reset to Garage (R)';
updateHUD();
window.__LAST_FERRY = { PLAYER, CAR, WORLD, reset, input, updateHUD, exitSpot, getMode: () => mode, toggleEnterCar, toggleExitCar,
  mission: () => ({ state: mission.state, id: mission.id }),
  goal: () => getCurrentDef(),
  setParcelVisible, replayMission,
  parcelVisible: () => parcel ? parcel.visible : false,
  markerPos: () => marker.position.toArray(),
  markerVisible: () => marker.visible,
  getMode: () => mode };

console.log('Last Ferry — walk + drive milestone');
console.log('Landmarks:', Object.keys(WORLD.landmarks).join(', '), '| Car spawn:', WORLD.carSpawn.x, WORLD.carSpawn.z);

tick();
