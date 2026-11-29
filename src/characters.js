// Low-poly people: the dispatcher (garage) and the market recipient (stall).
// Positions come from the mission definitions in mission.js.
import * as THREE from 'three';
import { getCurrentDef } from './mission.js';

const skin = 0xe8c39a;
const wood = 0x6b5a42;

function buildPerson({ body, cap, bag, trimColor }) {
  const g = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.52, 0.95, 4, 10),
    new THREE.MeshLambertMaterial({ color: body })
  );
  trunk.position.y = 1.35;
  trunk.castShadow = true;
  g.add(trunk);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 12, 10),
    new THREE.MeshLambertMaterial({ color: skin })
  );
  head.position.y = 2.35;
  head.castShadow = true;
  g.add(head);

  const capMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.44, 0.3, 12),
    new THREE.MeshLambertMaterial({ color: cap })
  );
  capMesh.position.y = 2.62;
  g.add(capMesh);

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
  // Small low-poly market stall: two posts + canopy + crates
  const frameMat = new THREE.MeshLambertMaterial({ color: wood });
  const canopyMat = new THREE.MeshLambertMaterial({ color: 0xb8573f });
  const boxMat = new THREE.MeshLambertMaterial({ color: 0x8a8578 });

  // Posts
  for (const [dx, dz] of [[-2.2, -1.6], [2.2, -1.6], [-2.2, 1.6], [2.2, 1.6]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 0.3), frameMat);
    post.position.set(x + dx, 1.7, z + dz);
    post.castShadow = true;
    parent.add(post);
  }
  // Canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 4.2), canopyMat);
  canopy.position.set(x, 3.55, z);
  canopy.castShadow = true;
  parent.add(canopy);
  // Striped front beam (original low-poly marking — terracotta awning)
  const beam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 0.45), new THREE.MeshLambertMaterial({ color: 0xc9b458 }));
  beam.position.set(x, 3.3, z + 1.95);
  parent.add(beam);
  // Crates
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.3), boxMat);
  crate.position.set(x + 1.5, 0.5, z + 1.4);
  crate.castShadow = true;
  parent.add(crate);
  const crate2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.75, 1.0), boxMat);
  crate2.position.set(x - 1.5, 0.38, z + 1.4);
  parent.add(crate2);
}

export function buildCharacters(scene) {
  const def = getCurrentDef();
  const people = new THREE.Group();

  const dispatcher = buildPerson({ body: 0x2f5d8a, cap: 0x24303d, trimColor: 0xc9b458, bag: true });
  dispatcher.position.set(def.dispatcher.x, 0, def.dispatcher.z);
  dispatcher.userData.isCharacter = true;
  dispatcher.userData.id = 'dispatcher';
  people.add(dispatcher);

  const recipient = buildPerson({ body: 0xb8573f, cap: 0x24303d, trimColor: 0x24303d, bag: false });
  recipient.position.set(def.recipient.x, 0, def.recipient.z);
  recipient.userData.isCharacter = true;
  recipient.userData.id = 'market-recipient';
  people.add(recipient);

  // Market stall beside the recipient (southwest of it, clear of the building)
  buildStall(scene, def.recipient.x - 1.5, def.recipient.z + 3.2);

  scene.add(people);

  // Marker beacon for the current objective (position updated by mission state)
  const markerMat = new THREE.MeshBasicMaterial({
    color: 0xffc75e, transparent: true, opacity: 0.2,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 9, 12, 1, true), markerMat);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 2.0, 24),
    new THREE.MeshBasicMaterial({ color: 0xffc75e, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  const marker = new THREE.Group();
  marker.add(beacon);
  marker.add(ring);
  marker.userData.isMarker = true;
  marker.position.set(def.dispatcher.x, 0, def.dispatcher.z);
  scene.add(marker);

  return { dispatcher, recipient, marker };
}
