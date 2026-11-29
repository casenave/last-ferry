// Low-poly people: dispatcher (garage), market recipient, shopkeeper,
// ferry clerk, market representative (+ objective beacon markers).
// Positions come from the mission definitions in mission.js.
import * as THREE from 'three';
import { MISSION_DEFS } from './mission.js';

const skin = 0xe8c39a;
const wood = 0x6b5a42;

function buildPerson({ body, cap, bag, trimColor }) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.52, 0.95, 4, 10),
    new THREE.MeshLambertMaterial({ color: body })
  );
  trunk.position.y = 1.35; trunk.castShadow = true; g.add(trunk);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 12, 10),
    new THREE.MeshLambertMaterial({ color: skin })
  );
  head.position.y = 2.35; head.castShadow = true; g.add(head);
  const capMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.44, 0.3, 12),
    new THREE.MeshLambertMaterial({ color: cap })
  );
  capMesh.position.y = 2.62; g.add(capMesh);
  if (bag) {
    const bagMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.5, 0.3),
      new THREE.MeshLambertMaterial({ color: trimColor })
    );
    bagMesh.position.set(0, 1.45, -0.55);
    g.add(bagMesh);
  }
  return g;
}

function buildStall(parent, x, z) {
  const frameMat = new THREE.MeshLambertMaterial({ color: wood });
  const canopyMat = new THREE.MeshLambertMaterial({ color: 0xb8573f });
  const boxMat = new THREE.MeshLambertMaterial({ color: 0x8a8578 });
  for (const [dx, dz] of [[-2.2, -1.6], [2.2, -1.6], [-2.2, 1.6], [2.2, 1.6]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 0.3), frameMat);
    post.position.set(x + dx, 1.7, z + dz);
    post.castShadow = true; parent.add(post);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 4.2), canopyMat);
  canopy.position.set(x, 3.55, z); canopy.castShadow = true; parent.add(canopy);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 0.45), new THREE.MeshLambertMaterial({ color: 0xc9b458 }));
  beam.position.set(x, 3.3, z + 1.95); parent.add(beam);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.3), boxMat);
  crate.position.set(x + 1.5, 0.5, z + 1.4); crate.castShadow = true; parent.add(crate);
  const crate2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.75, 1.0), boxMat);
  crate2.position.set(x - 1.5, 0.38, z + 1.4); parent.add(crate2);
}

function makeBeacon(parent) {
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffc75e, transparent: true, opacity: 0.2,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 9, 12, 1, true), beaconMat);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 2.0, 24),
    new THREE.MeshBasicMaterial({ color: 0xffc75e, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
  const g = new THREE.Group();
  g.add(beacon); g.add(ring);
  g.userData.isBeacon = true;
  parent.add(g);
  return g;
}

export function buildCharacters(scene) {
  const [d1, d2, d3] = MISSION_DEFS;
  const people = new THREE.Group();
  const markers = new THREE.Group();
  scene.add(people); scene.add(markers);

  const dispatcher = buildPerson({ body: 0x2f5d8a, cap: 0x24303d, trimColor: 0xc9b458, bag: true });
  dispatcher.position.set(d1.dispatcher.x, 0, d1.dispatcher.z);
  people.add(dispatcher);

  const recipient = buildPerson({ body: 0xb8573f, cap: 0x24303d, trimColor: 0x24303d, bag: false });
  recipient.position.set(d1.recipient.x, 0, d1.recipient.z);
  people.add(recipient);
  buildStall(scene, d1.recipient.x - 1.5, d1.recipient.z + 3.2);

  const shopkeeper = buildPerson({ body: 0x4f7d3f, cap: 0x24303d, trimColor: 0xc9b458, bag: false });
  shopkeeper.position.set(d2.shopkeeper.x, 0, d2.shopkeeper.z);
  people.add(shopkeeper);
  buildStall(scene, d2.shopkeeper.x, d2.shopkeeper.z + 3.2);

  const clerk = buildPerson({ body: 0x6b5a42, cap: 0x24303d, trimColor: 0x24303d, bag: false });
  clerk.position.set(d3.clerk.x, 0, d3.clerk.z);
  people.add(clerk);

  const representative = buildPerson({ body: 0x8a3030, cap: 0x24303d, trimColor: 0x24303d, bag: false });
  representative.position.set(d3.representative.x, 0, d3.representative.z);
  people.add(representative);

  const beacon = {};
  for (const [id, x, z] of [
    ['dispatcher', d1.dispatcher.x, d1.dispatcher.z],
    ['recipient', d1.recipient.x, d1.recipient.z],
    ['shopkeeper', d2.shopkeeper.x, d2.shopkeeper.z],
    ['clerk', d3.clerk.x, d3.clerk.z],
    ['representative', d3.representative.x, d3.representative.z],
  ]) {
    const g = makeBeacon(markers);
    g.position.set(x, 0, z);
    g.visible = false;
    g.userData.id = id;
    beacon[id] = g;
  }

  return { dispatcher, recipient, shopkeeper, clerk, representative, beacons: beacon };
}
