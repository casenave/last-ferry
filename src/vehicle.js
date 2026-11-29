// Low-poly courier car: build, arcade-style update, reset.
// Reuses the same collision helpers as the walking courier.
import * as THREE from 'three';
import { WORLD, clampToBounds, getColliderBoxes } from './world.js';

const SPAWN = WORLD.carSpawn;

export const CAR = {
  footprint: SPAWN.footprint,
  radius: 1.15,               // per front/rear circle (footprint length 4.6 -> centers +-1.3)
  pos: new THREE.Vector3(SPAWN.x, 0, SPAWN.z),
  heading: SPAWN.heading,
  speed: 0,
  steer: 0,                   // current steer amount (-1..1)
  maxSpeed: 21,
  maxReverse: 8,
  accel: 17,
  brake: 38,
  drag: 5,
  group: null,
};

// Two circles (front and back) so the car cannot clip corners.
const CIRCLE_OFFSET = SPAWN.footprint.length / 2 - CAR.radius;
function carCircles() {
  const sin = Math.sin(CAR.heading), cos = Math.cos(CAR.heading);
  const fx = sin, fz = cos;           // forward
  return [
    { x: CAR.pos.x + fx * CIRCLE_OFFSET, z: CAR.pos.z + fz * CIRCLE_OFFSET },
    { x: CAR.pos.x - fx * CIRCLE_OFFSET, z: CAR.pos.z - fz * CIRCLE_OFFSET },
  ];
}

function circleVsBoxes(cx, cz, radius) {
  let dx = 0, dz = 0;
  for (const b of getColliderBoxes()) {
    const minX = b.x - b.w / 2, maxX = b.x + b.w / 2;
    const minZ = b.z - b.d / 2, maxZ = b.z + b.d / 2;
    const px = Math.max(minX, Math.min(cx, maxX));
    const pz = Math.max(minZ, Math.min(cz, maxZ));
    const ox = cx - px, oz = cz - pz;
    const d2 = ox * ox + oz * oz;
    if (d2 >= radius * radius) continue;
    const d = Math.sqrt(d2);
    if (d === 0) {
      const penLeft = cx - minX, penRight = maxX - cx;
      const penTop = cz - minZ, penBottom = maxZ - cz;
      const minPen = Math.min(penLeft, penRight, penTop, penBottom);
      if (minPen === penLeft) dx = -(penLeft + radius);
      else if (minPen === penRight) dx = penRight + radius;
      else if (minPen === penTop) dz = -(penTop + radius);
      else dz = penBottom + radius;
    } else {
      const push = radius - d;
      dx += (ox / d) * push;
      dz += (oz / d) * push;
    }
  }
  return { dx, dz };
}

export function buildCar() {
  const g = new THREE.Group();

  const bodyMat = new THREE.MeshLambertMaterial({ color: 0xb8402e });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x2b2620 });
  const cabinMat = new THREE.MeshLambertMaterial({ color: 0x3b4a5a });
  const bagMat = new THREE.MeshLambertMaterial({ color: 0xc9b458 });

  // Body — oriented along +Z in local space
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 4.6), bodyMat);
  body.position.y = 1.0;
  body.castShadow = true;
  g.add(body);

  // Cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 2.3), cabinMat);
  cabin.position.set(0, 2.0, 0.35);
  cabin.castShadow = true;
  g.add(cabin);

  // Courier bag strap (yellow stripe) — marks it as the courier car
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.22, 4.65), bagMat);
  stripe.position.set(0, 1.65, -0.55);
  g.add(stripe);

  // Roof cargo pod
  const pod = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.9), trimMat);
  pod.position.set(0, 2.55, -1.05);
  pod.castShadow = true;
  g.add(pod);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.42, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1e });
  const wheels = [];
  for (const [x, , z] of [[-1.05, 0, 1.35], [1.05, 0, 1.35], [-1.05, 0, -1.35], [1.05, 0, -1.35]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.5, z);
    w.castShadow = true;
    g.add(w);
    wheels.push(w);
  }

  g.position.copy(CAR.pos);
  g.rotation.y = CAR.heading;
  CAR.group = g;
  return g;
}

export function resetCar() {
  CAR.pos.set(SPAWN.x, 0, SPAWN.z);
  CAR.heading = SPAWN.heading;
  CAR.speed = 0;
  CAR.steer = 0;
  if (CAR.group) {
    CAR.group.position.copy(CAR.pos);
    CAR.group.rotation.y = CAR.heading;
  }
}

export function updateCar(dt, input) {
  // Steering target
  const steerTarget = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const steerSpeed = 1 - Math.exp(-dt * 9);
  CAR.steer += (steerTarget - CAR.steer) * steerSpeed;

  // Throttle / brake / reverse
  if (input.up) {
    if (CAR.speed < 0) CAR.speed += CAR.brake * dt;      // braking while reversing
    else CAR.speed = Math.min(CAR.maxSpeed, CAR.speed + CAR.accel * dt);
  } else if (input.down) {
    if (CAR.speed > 0) CAR.speed -= CAR.brake * dt;       // brake while moving forward
    else CAR.speed = Math.max(-CAR.maxReverse, CAR.speed - CAR.accel * 0.6 * dt);
  }

  // Drag + rolling resistance
  const drag = (CAR.speed > 0 ? 1 : -1) * Math.min(Math.abs(CAR.speed), CAR.drag * dt);
  CAR.speed -= drag;

  // Clamp speed (stability)
  CAR.speed = Math.max(-CAR.maxReverse, Math.min(CAR.maxSpeed, CAR.speed));

  // Steering: tighter at low speed, gentler at high speed; sign follows reverse
  if (Math.abs(CAR.speed) > 0.15) {
    const rate = 1.7 / (1 + Math.abs(CAR.speed) * 0.11);
    CAR.heading -= CAR.steer * rate * dt * Math.sign(CAR.speed);
  }

  // Move
  const sin = Math.sin(CAR.heading), cos = Math.cos(CAR.heading);
  let nx = CAR.pos.x + sin * CAR.speed * dt;
  let nz = CAR.pos.z + cos * CAR.speed * dt;
  CAR.pos.set(nx, 0, nz);

  // Resolve collisions (pushed out); both circles must stay inside bounds
  for (let iter = 0; iter < 2; iter++) {
    const circles = carCircles();
    let dx = 0, dz = 0;
    for (const c of circles) {
      const corr = circleVsBoxes(c.x, c.z, CAR.radius);
      dx += corr.dx; dz += corr.dz;
    }
    if (dx === 0 && dz === 0) break;
    CAR.pos.x += dx; CAR.pos.z += dz;
    CAR.speed *= 0.55; // kill speed into the wall
    const clamped = clampToBounds(CAR.pos.x, CAR.pos.z, CAR.radius + 0.4);
    CAR.pos.x = clamped.x; CAR.pos.z = clamped.z;
  }

  // Damp speed when we were pushed out of a wall (arcade feel)
  // done via correction magnitude below
  if (CAR.group) {
    CAR.group.position.copy(CAR.pos);
    CAR.group.rotation.y = CAR.heading;
    // Steer wheel-turn visuals (wheels lean is skip; keep simple)
  }
}

// Axis-aligned bounding box (for walking collision + exit placement checks).
export function carBounds() {
  const hw = CAR.footprint.width / 2 + 0.35;
  const hl = CAR.footprint.length / 2 + 0.35;
  const sin = Math.sin(CAR.heading), cos = Math.cos(CAR.heading);
  const ex = Math.abs(hw * cos) + Math.abs(hl * sin);
  const ez = Math.abs(hw * sin) + Math.abs(hl * cos);
  return {
    x: CAR.pos.x, z: CAR.pos.z,
    w: ex * 2, d: ez * 2,
  };
}

// Spot beside the car for exiting: tries left then right; returns null if both blocked.
export function exitSpot() {
  // forward = (sin h, cos h); left of forward = (cos h, -sin h)
  const perp = { x: Math.cos(CAR.heading), z: -Math.sin(CAR.heading) };
  const carBox = carBounds();
  const spacing = (carBox.w / 2) + CAR.radius + 1.1;
  const candidates = [
    { x: CAR.pos.x + perp.x * spacing, z: CAR.pos.z + perp.z * spacing },
    { x: CAR.pos.x - perp.x * spacing, z: CAR.pos.z - perp.z * spacing },
  ];
  for (const c of candidates) {
    const b = clampToBounds(c.x, c.z, 0.7);
    // Clear of static buildings?
    let hit = false;
    for (const box of getColliderBoxes()) {
      if (c.x > box.x - box.w / 2 - 0.75 && c.x < box.x + box.w / 2 + 0.75 &&
          c.z > box.z - box.d / 2 - 0.75 && c.z < box.z + box.d / 2 + 0.75) { hit = true; break; }
    }
    if (hit) continue;
    return { x: b.x, z: b.z };
  }
  return null;
}
