// Builds the low-poly harbor district from WORLD data.
import * as THREE from 'three';
import { WORLD } from './world.js';

const mat = (color) =>
  new THREE.MeshLambertMaterial({ color });

const PALETTE = {
  grass: 0x2e4a32, sidewalk: 0x8a8578, road: 0x2b2b30, roadMark: 0xc9b458,
  garageBody: 0x5a3d2e, garageRoof: 0x3a2620, marketBody: 0x6d4a2c,
  marketRoof: 0xb8573f, terminalBody: 0x3c4a5c, terminalRoof: 0x24303d,
  building: 0x4a4438, dock: 0x6b5a42, water: 0x1d3550, trim: 0xc9b458,
};

function box(w, h, d, color, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y + h / 2, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

function peakedRoof(w, h, d, color, x, y, z, parent) {
  const geo = new THREE.CylinderGeometry(0.01, w / 1.4142, h, 4);
  const m = new THREE.Mesh(geo, mat(color));
  m.rotation.y = Math.PI / 4;
  m.scale.z = d / w;
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

export function buildDistrict(scene) {
  // Dusk sky & fog
  scene.background = new THREE.Color(0x2a1f3d);
  scene.fog = new THREE.Fog(0x2a1f3d, 60, 160);

  const sun = new THREE.DirectionalLight(0xffb36b, 1.4);
  sun.position.set(-40, 60, -30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -80; sun.shadow.camera.right = 80;
  sun.shadow.camera.top = 80; sun.shadow.camera.bottom = -80;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0x6b5a8a, 0x1b2030, 0.9));

  // Water plane (beyond the south dock)
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 300),
    new THREE.MeshLambertMaterial({ color: PALETTE.water })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.4, 130);
  scene.add(water);

  // Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD.size, WORLD.size),
    mat(PALETTE.grass)
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Roads
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD.roads.main.w, WORLD.roads.main.d),
    mat(PALETTE.road)
  );
  road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true;
  scene.add(road);
  const cross = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD.roads.cross.w, WORLD.roads.cross.d),
    mat(PALETTE.road)
  );
  cross.rotation.x = -Math.PI / 2; cross.position.y = 0.021; cross.receiveShadow = true;
  scene.add(cross);

  // Road center dashes
  const dashMat = mat(PALETTE.roadMark);
  for (let x = -60; x <= 60; x += 8) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.4), dashMat);
    d.rotation.x = -Math.PI / 2; d.position.set(x, 0.04, 0);
    scene.add(d);
  }
  for (let z = -60; z <= 60; z += 8) {
    if (Math.abs(z) < 8) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 3), dashMat);
    d.rotation.x = -Math.PI / 2; d.position.set(0, 0.04, z);
    scene.add(d);
  }

  // Sidewalks (light strips along roads)
  for (const [x0, z0, w, d] of [
    [0, -8.5, 128, 2.5], [0, 8.5, 128, 2.5], [-8.5, 0, 2.5, 128], [8.5, 0, 2.5, 128],
  ]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(PALETTE.sidewalk));
    s.rotation.x = -Math.PI / 2; s.position.set(x0, 0.03, z0); s.receiveShadow = true;
    scene.add(s);
  }

  // Garage
  const g = WORLD.landmarks.garage;
  const garage = new THREE.Group();
  box(24, 7, 16, PALETTE.garageBody, 0, 0, 0, garage);
  peakedRoof(25, 4, 17, PALETTE.garageRoof, 0, 7, 0, garage);
  box(10, 5.5, 0.6, 0x1e1e24, 0, 0, 8.1, garage);           // garage door
  box(24.5, 0.7, 0.5, PALETTE.trim, 0, 6.6, 8.05, garage);
  garage.position.set(g.x, 0, g.z - 4);
  scene.add(garage);

  // Covered market
  const mk = WORLD.landmarks.market;
  const market = new THREE.Group();
  box(24, 5, 14, PALETTE.marketBody, 0, 0, 0, market);
  peakedRoof(25.5, 3.5, 15, PALETTE.marketRoof, 0, 5, 0, market);
  for (let i = -2; i <= 2; i++) box(1.2, 5, 1.2, PALETTE.marketRoof, i * 4.5, 0, 7.5, market); // awning posts
  box(21, 1.2, 2, PALETTE.trim, 0, 3.4, 7.5, market);                                        // awning
  market.position.set(mk.x, 0, mk.z - 4);
  scene.add(market);

  // Ferry terminal (two wings)
  const ft = WORLD.landmarks.ferry;
  const terminal = new THREE.Group();
  box(22, 6, 14, PALETTE.terminalBody, -14, 0, 0, terminal);
  box(22, 6, 14, PALETTE.terminalBody, 16, 0, 0, terminal);
  peakedRoof(23, 3.5, 15, PALETTE.terminalRoof, -14, 6, 0, terminal);
  peakedRoof(23, 3.5, 15, PALETTE.terminalRoof, 16, 6, 0, terminal);
  box(8, 1.0, 12, PALETTE.dock, -14, 0.2, 13, terminal);   // dock piers
  box(8, 1.0, 12, PALETTE.dock, 16, 0.2, 13, terminal);
  box(3, 3.2, 2, PALETTE.trim, 0, 6, 2, terminal);          // clock tower marker
  terminal.position.set(ft.x, 0, ft.z);
  scene.add(terminal);

  // Decorative side buildings
  for (const [bx, bz] of [[-42, 42], [42, 42]]) {
    const b = new THREE.Group();
    box(20, 6, 14, PALETTE.building, 0, 0, 0, b);
    peakedRoof(21, 3, 15, 0x33261c, 0, 6, 0, b);
    b.position.set(bx, 0, bz);
    scene.add(b);
  }

  // Statue/monument markers at landmarks: glowing columns for orientation
  const markerMat = new THREE.MeshBasicMaterial({ color: 0xffc75e });
  for (const lm of Object.values(WORLD.landmarks)) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.4, 8), markerMat);
    col.position.set(lm.x, 1.7, lm.z + (lm.id === 'ferry' ? -10 : 0));
    scene.add(col);
  }

  // Street lamps along roads
  const lampMat = mat(0x222228);
  for (let i = -3; i <= 3; i++) {
    for (const side of [-1, 1]) {
      const x = i * 16, z = side * 6.5;
      const pole = box(0.35, 5.5, 0.35, 0x222228, x, 0, z, scene);
      pole.material = lampMat;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd98a }));
      bulb.position.set(x, 5.6, z); scene.add(bulb);
      const glow = new THREE.PointLight(0xffb36b, 14, 16);
      glow.position.set(x, 5.4, z); scene.add(glow);
    }
  }

  // Fence visuals (thin hedges at bounds)
  for (const [x, z, w, d] of [
    [0, -65, 136, 1.5], [0, 65, 136, 1.5], [-65, 0, 1.5, 136], [65, 0, 1.5, 136],
  ]) {
    box(w, 1.1, d, 0x3d5a3a, x, 0, z, scene);
  }
}
