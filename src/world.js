import * as THREE from 'three';

// ---------------------------------------------------------------------------
// World layout & collision data. Edit this file to change the district.
// Coordinates: X to the east, Z to the south. Units in meters.
// Colliders are axis-aligned boxes { x, z, w, d } (center + size).
// Named landmark positions are used by future missions and vehicle spawning.
// ---------------------------------------------------------------------------

export const WORLD = {
  size: 140,               // ground plane size
  bounds: { minX: -64, maxX: 64, minZ: -64, maxZ: 64 },
  roads: {
    // Horizontal road (east-west) and vertical road (north-south)
    main: { x: 0, z: 0, w: 128, d: 12 },   // east-west road
    cross: { x: 0, z: 0, w: 12, d: 128 },  // north-south road
  },
  // Courier car spawn: clear stretch of the east-west road near the garage.
  // heading: 0 = facing +Z (south); math.PI/2 = facing east (+X).
  carSpawn: {
    x: -16,
    z: 3,
    heading: Math.PI / 2,
    footprint: { width: 2.2, length: 4.6 }, // meters
  },
  landmarks: {
    garage: {
      id: 'garage', name: 'Garage',
      x: -42, z: -42,
      // spawn point for the courier (reset location)
      spawn: { x: -42, z: -30 },
    },
    market: {
      id: 'market', name: 'Covered Market',
      x: 42, z: -42,
    },
    ferry: {
      id: 'ferry', name: 'Ferry Terminal',
      x: 0, z: 46,
    },
  },
  // Colliders: buildings, terminal structures, lamps, fences.
  // Ground cover and roads are not colliders.
  colliders: [
    // Garage building (west-north)
    { x: -42, z: -46, w: 24, d: 16 },
    // Covered market (east-north)
    { x: 42, z: -46, w: 24, d: 16 },
    // Ferry terminal building (south, on the land side with dock beyond)
    { x: -14, z: 48, w: 22, d: 14 },
    { x: 16, z: 48, w: 22, d: 14 },
    // Decorative side buildings
    { x: -42, z: 42, w: 20, d: 14 },
    { x: 42, z: 42, w: 20, d: 14 },
    // Perimeter fence walls (as colliders at edges)
    { x: 0, z: -66, w: 136, d: 2 },
    { x: 0, z: 66, w: 136, d: 2 },
    { x: -66, z: 0, w: 2, d: 136 },
    { x: 66, z: 0, w: 2, d: 136 },
  ],
};

export function spawnPoint() {
  return { ...WORLD.landmarks.garage.spawn };
}

// Simple axis-aligned circle-vs-AABB push-out; returns correction vector.
// [extraBoxes] are dynamic boxes (e.g. the car) that should be treated the same.
export function resolveCollision(px, pz, radius, extraBoxes) {
  let dx = 0, dz = 0;
  const boxes = getColliderBoxes().concat(extraBoxes ? extraBoxes : []);
  for (const b of boxes) {
    const minX = b.x - b.w / 2, maxX = b.x + b.w / 2;
    const minZ = b.z - b.d / 2, maxZ = b.z + b.d / 2;
    const cx = Math.max(minX, Math.min(px, maxX));
    const cz = Math.max(minZ, Math.min(pz, maxZ));
    const ox = px - cx, oz = pz - cz;
    const distSq = ox * ox + oz * oz;
    if (distSq >= radius * radius) continue;
    const dist = Math.sqrt(distSq);
    if (dist === 0) {
      // Center inside box: push out along smallest penetration axis
      const penLeft = px - minX, penRight = maxX - px;
      const penTop = pz - minZ, penBottom = maxZ - pz;
      const minPen = Math.min(penLeft, penRight, penTop, penBottom);
      if (minPen === penLeft) dx = -(penLeft + radius);
      else if (minPen === penRight) dx = penRight + radius;
      else if (minPen === penTop) dz = -(penTop + radius);
      else dz = penBottom + radius;
    } else {
      const push = radius - dist;
      dx += (ox / dist) * push;
      dz += (oz / dist) * push;
    }
  }
  return { dx, dz };
}

export function clampToBounds(px, pz, radius) {
  const b = WORLD.bounds;
  const nx = Math.max(b.minX + radius, Math.min(px, b.maxX - radius));
  const nz = Math.max(b.minZ + radius, Math.min(pz, b.maxZ - radius));
  return { x: nx, z: nz };
}

// Shorten camera ray so the player stays visible near obstacles.
// Returns safe distance along the ray direction, stopping before a hit.
export function safeCameraDistance(from, to, maxDist, radius) {
  const dir = new THREE.Vector3(to.x - from.x, 0, to.z - from.z);
  const len = dir.length();
  if (len < 0.001) return maxDist;
  dir.normalize();
  for (let d = maxDist; d > 1.2; d -= 0.5) {
    const px = from.x + dir.x * d;
    const pz = from.z + dir.z * d;
    let hit = false;
    for (const b of getColliderBoxes()) {
      const minX = b.x - b.w / 2 - radius, maxX = b.x + b.w / 2 + radius;
      const minZ = b.z - b.d / 2 - radius, maxZ = b.z + b.d / 2 + radius;
      if (px > minX && px < maxX && pz > minZ && pz < maxZ) { hit = true; break; }
    }
    if (!hit) return d;
  }
  return 1.2;
}

// --- Road closure (Mission 2) ---
// A visible, working barrier placed across the main east-west road after the
// first delivery is done. It is toggled at runtime; active colliders are part
// of the shared collision list so walking, driving and the camera all see it.
export const ROAD_CLOSURE = { x: 41, z: 0, w: 3.5, d: 13.5 }; // barrier across the main road

const dynamicColliders = [];

export function setRoadClosure(active) {
  dynamicColliders.length = 0;
  if (active) dynamicColliders.push({ ...ROAD_CLOSURE });
}

export function getDynamicColliders() {
  return dynamicColliders.slice();
}

export function getColliderBoxes() {
  return WORLD.colliders.concat(dynamicColliders);
}

export function isRoadClosureActive() {
  return dynamicColliders.length > 0;
}
