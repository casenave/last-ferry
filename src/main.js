// Dusk harbor district — Last Ferry (walkable milestone)
import * as THREE from 'three';
import { buildDistrict } from './world_visual.js';
import { WORLD, safeCameraDistance } from './world.js';
import { buildCourier, resetCourier, updateCourier, PLAYER } from './player.js';
import { makeInput } from './input.js';

const dom = document.getElementById('app');
const overlay = document.getElementById('hud');
const lockNote = document.getElementById('lock-note');
const resetBtn = document.getElementById('reset-btn');
const captureBtn = document.getElementById('capture-btn');
const lockStatus = document.getElementById('lock-status');
const hint = document.getElementById('hint');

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

captureBtn.addEventListener('click', (e) => { e.stopPropagation(); if (input.pointerLocked) release(); else requestCapture(); });
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR') { reset(); }
});
resetBtn.addEventListener('click', () => reset());
window.addEventListener('pointerlockchange-ui', (e) => {
  lockNote.style.display = e.detail ? 'none' : 'block';
  lockStatus.textContent = e.detail ? 'Mouse captured' : 'Mouse released';
});

function reset() {
  resetCourier();
  hint.textContent = 'Reset to the Garage';
  hint.classList.add('visible');
  setTimeout(() => { hint.classList.remove('visible'); }, 2200);
}

// Fixed-ish timestep: clamp delta, use dt directly (frame-rate independent)
let last = performance.now();
let elapsed = 0;

function tick() {
  requestAnimationFrame(tick);
  const now = performance.now();
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;

  // Camera-relative forward direction
  const yaw = getYaw();
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  input.cameraDir = { x: -sin, z: -cos };

  updateCourier(dt, input);

  // Camera positioning (third-person)
  const pitch = getPitch(), dist = 9.5;
  const height = dist * Math.sin(pitch);
  const horiz = dist * Math.cos(pitch);
  const px = PLAYER.pos.x + sin * horiz;
  const pz = PLAYER.pos.z + cos * horiz;
  const safeDist = safeCameraDistance({ x: PLAYER.pos.x, z: PLAYER.pos.z }, { x: px, z: pz }, horiz, 1.0);
  const camX = PLAYER.pos.x + sin * safeDist;
  const camZ = PLAYER.pos.z + cos * safeDist;
  const camY = 1.6 + height * (safeDist / horiz);
  camera.position.set(camX, camY, camZ);
  camera.lookAt(PLAYER.pos.x, 1.6, PLAYER.pos.z);

  for (const o of scene.children) {
    if (o.userData && o.userData.isLabel) o.lookAt(camera.position);
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// Trackpad/touch fallback: tap captures focus
dom.addEventListener('touchstart', () => release(), { passive: true });

resetBtn.textContent = 'Reset to Garage (R)';
window.__LAST_FERRY = { PLAYER, WORLD, reset, input };

console.log('Last Ferry — walkable district milestone');
console.log('Landmarks:', Object.keys(WORLD.landmarks).join(', '));

tick();
