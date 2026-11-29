// Player courier: visual actor + movement + collision.
import * as THREE from 'three';
import { WORLD, spawnPoint, resolveCollision, clampToBounds } from './world.js';

export const PLAYER = {
  radius: 0.7,
  maxSpeed: 6.5,
  accel: 30,
  pos: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  group: null,
};

function initSpawn() {
  const s = spawnPoint();
  PLAYER.pos.set(s.x, 0, s.z);
  PLAYER.vel.set(0, 0, 0);
}
initSpawn();

export function buildCourier() {
  const g = new THREE.Group();
  const coat = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.55, 0.9, 4, 10),
    new THREE.MeshLambertMaterial({ color: 0x2f5d8a })
  );
  coat.position.y = 1.35;
  coat.castShadow = true;
  g.add(coat);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    new THREE.MeshLambertMaterial({ color: 0xe8c39a })
  );
  head.position.y = 2.35;
  head.castShadow = true;
  g.add(head);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.28, 12),
    new THREE.MeshLambertMaterial({ color: 0x8a3030 })
  );
  cap.position.y = 2.62;
  g.add(cap);
  const bag = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.5, 0.3),
    new THREE.MeshLambertMaterial({ color: 0xc9b458 })
  );
  bag.position.set(0, 1.45, -0.6);
  g.add(bag);
  g.position.copy(PLAYER.pos);
  PLAYER.group = g;
  return g;
}

export function resetCourier() {
  initSpawn();
  if (PLAYER.group) {
    PLAYER.group.position.copy(PLAYER.pos);
    PLAYER.group.rotation.y = 0;
  }
}

export function placeCourierAt(x, z) {
  PLAYER.pos.set(x, 0, z);
  PLAYER.vel.set(0, 0, 0);
  if (PLAYER.group) {
    PLAYER.group.position.set(x, 0, z);
    PLAYER.group.rotation.y = 0;
  }
}

export function updateCourier(dt, input, extraBoxes) {
  const forward = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  const side = (input.right ? 1 : 0) - (input.left ? 1 : 0);

  const f = input.cameraDir;
  let dirX = f.x * forward + (-f.z) * side;
  let dirZ = f.z * forward + (f.x) * side;
  const len = Math.hypot(dirX, dirZ);
  if (len > 0.001) { dirX /= len; dirZ /= len; } else { dirX = 0; dirZ = 0; }

  PLAYER.vel.x += dirX * PLAYER.accel * dt;
  PLAYER.vel.z += dirZ * PLAYER.accel * dt;

  if (len <= 0.001) {
    const damp = Math.max(0, 1 - 10 * dt);
    PLAYER.vel.x *= damp; PLAYER.vel.z *= damp;
  }

  const sp = Math.hypot(PLAYER.vel.x, PLAYER.vel.z);
  if (sp > PLAYER.maxSpeed) {
    PLAYER.vel.x *= PLAYER.maxSpeed / sp;
    PLAYER.vel.z *= PLAYER.maxSpeed / sp;
  }

  let px = PLAYER.pos.x + PLAYER.vel.x * dt;
  let pz = PLAYER.pos.z + PLAYER.vel.z * dt;
  const corr = resolveCollision(px, pz, PLAYER.radius, extraBoxes);
  px += corr.dx; pz += corr.dz;
  const clamped = clampToBounds(px, pz, PLAYER.radius);
  px = clamped.x; pz = clamped.z;

  PLAYER.pos.set(px, 0, pz);

  if (PLAYER.group) {
    PLAYER.group.position.set(px, 0, pz);
    const speed = Math.hypot(PLAYER.vel.x, PLAYER.vel.z);
    if (speed > 0.5) {
      const target = Math.atan2(PLAYER.vel.x, PLAYER.vel.z);
      let diff = target - PLAYER.group.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      PLAYER.group.rotation.y += diff * Math.min(1, 12 * dt);
    }
  }
}
