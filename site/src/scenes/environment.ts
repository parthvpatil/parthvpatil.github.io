// The hall around the test stands. Modelled on what makes award-winning WebGL worlds feel full:
// a bounded diorama (walls, roof, structure) instead of a void, layered props in fore/mid/background,
// warm/cool motivated light (sodium lamps + cold skylight), visible atmosphere (light cones, window
// shafts, dust), and ambient life that never stops (conveyor, roaming AGVs, a drone, blinking beacons).
// Everything repeated is instanced, so the whole hall is a handful of draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const X0 = -16, X1 = 60;               // hall extent along the camera path
const BACK = -15;                      // back wall z
const ROOF = 9.5;

function gradientTex(stops: [number, string][], w = 4, h = 256, vertical = true) {
  const c = document.createElement('canvas'); c.width = vertical ? w : h; c.height = vertical ? h : w;
  const g = c.getContext('2d')!; const gr = vertical ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, h, 0);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function instanced(geo: THREE.BufferGeometry, m: THREE.Material, mats: THREE.Matrix4[], shadows = false) {
  const im = new THREE.InstancedMesh(geo, m, mats.length); mats.forEach((x, i) => im.setMatrixAt(i, x));
  im.castShadow = shadows; im.receiveShadow = true; return im;
}
const M = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, ry = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx, sy, sz));

function floorDecal(text: string) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(245,197,24,.9)'; g.font = '700 84px "JetBrains Mono", monospace'; g.textBaseline = 'middle'; g.fillText(text, 16, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false, opacity: 0.55 }));
  m.renderOrder = 1; return m;
}

export function environment(scene: THREE.Scene, bays: number[]) {
  const g = new THREE.Group(); scene.add(g);
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.55, metalness: 0.6 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1a1e23, roughness: 0.6, metalness: 0.5 });
  const rackBlue = new THREE.MeshStandardMaterial({ color: 0x173a63, roughness: 0.6, metalness: 0.3 });
  const rackOrange = new THREE.MeshStandardMaterial({ color: 0x8a4a16, roughness: 0.6, metalness: 0.2 });
  const card = new THREE.MeshStandardMaterial({ color: 0x6b5236, roughness: 0.95 });

  // Back wall with a band of tall windows (cold skylight) and the light they throw into the haze.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, ROOF + 1), new THREE.MeshStandardMaterial({ color: 0x1a2027, roughness: 0.95 }));
  wall.position.set((X0 + X1) / 2, (ROOF + 1) / 2, BACK); wall.receiveShadow = true; g.add(wall);
  const winTex = gradientTex([[0, '#b9d6ff'], [0.55, '#6c8fb8'], [1, '#22303f']]);
  const winM = new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false, transparent: true, opacity: 0.4, fog: true });
  const winMats: THREE.Matrix4[] = [];
  for (let x = X0 + 3; x < X1; x += 4.2) winMats.push(M(x, 5.6, BACK + 0.02, 1, 1, 1));
  g.add(instanced(new THREE.PlaneGeometry(2.4, 4.6), winM, winMats));
  const mullion = instanced(new THREE.BoxGeometry(0.08, 4.8, 0.1), darkSteel, winMats.flatMap((m) => { const p = new THREE.Vector3().setFromMatrixPosition(m); return [M(p.x, 5.6, BACK + 0.05), M(p.x - 1.22, 5.6, BACK + 0.05), M(p.x + 1.22, 5.6, BACK + 0.05)]; }));
  g.add(mullion);
  // Window light shafts: long additive planes falling forward and down through the haze.
  const shaftTex = gradientTex([[0, 'rgba(160,200,255,0.0)'], [0.15, 'rgba(160,200,255,0.09)'], [1, 'rgba(160,200,255,0.0)']]);
  const shaftM = new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  for (const wm of winMats) { const p = new THREE.Vector3().setFromMatrixPosition(wm);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 14), shaftM); s.position.set(p.x + 0.8, 4.2, BACK + 6.2); s.rotation.set(-1.0, 0, 0.12); s.renderOrder = 5; g.add(s); }

  // Structure: columns along the back and front-left, roof trusses, a catwalk.
  const colMats: THREE.Matrix4[] = [];
  for (let x = X0; x <= X1; x += 7) { colMats.push(M(x, ROOF / 2, BACK + 0.6)); colMats.push(M(x, ROOF / 2, -8.6)); }
  g.add(instanced(new THREE.BoxGeometry(0.45, ROOF, 0.45), steel, colMats, true));
  const trussMats: THREE.Matrix4[] = [];
  for (let x = X0; x <= X1; x += 7) trussMats.push(M(x, ROOF - 0.4, -4, 1, 1, 1));
  g.add(instanced(new THREE.BoxGeometry(0.25, 0.5, 26), darkSteel, trussMats));
  const beam = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 0.35, 0.3), darkSteel); beam.position.set((X0 + X1) / 2, ROOF - 0.9, -8.6); g.add(beam);
  const catwalk = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 0.08, 1.4), steel); catwalk.position.set((X0 + X1) / 2, 4.2, BACK + 1.6); g.add(catwalk);
  const railMats: THREE.Matrix4[] = []; for (let x = X0; x < X1; x += 1.2) railMats.push(M(x, 4.7, BACK + 2.25));
  g.add(instanced(new THREE.BoxGeometry(0.04, 1, 0.04), steel, railMats));
  const rail = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.5 })); rail.position.set((X0 + X1) / 2, 5.2, BACK + 2.25); g.add(rail);

  // Pallet racking rows behind the bays, stocked with cartons (all instanced).
  const uprightMats: THREE.Matrix4[] = [], beamMats: THREE.Matrix4[] = [], boxMats: THREE.Matrix4[] = [];
  const seed = (i: number) => (Math.sin(i * 127.1) * 43758.5453) % 1;
  let k = 0;
  for (const z of [-10.2, -13.2]) for (let x = X0 + 1; x < X1 - 1; x += 2.8) {
    for (const dx of [0, 2.7]) for (const dz of [-0.55, 0.55]) uprightMats.push(M(x + dx, 2.6, z + dz, 1, 1, 1));
    for (const y of [0.15, 1.75, 3.35, 4.95]) for (const dz of [-0.55, 0.55]) beamMats.push(M(x + 1.35, y, z + dz));
    for (const y of [0.25, 1.85, 3.45]) for (let b = 0; b < 3; b++) { k++; const r = Math.abs(seed(k)); if (r < 0.18) continue;
      const h = 0.6 + Math.abs(seed(k * 3)) * 0.7; boxMats.push(M(x + 0.45 + b * 0.9, y + h / 2, z + (Math.abs(seed(k * 7)) - 0.5) * 0.3, 0.8, h, 0.9)); }
  }
  g.add(instanced(new THREE.BoxGeometry(0.09, 5.2, 0.09), rackBlue, uprightMats));
  g.add(instanced(new THREE.BoxGeometry(2.7, 0.12, 0.07), rackOrange, beamMats));
  g.add(instanced(new RoundedBoxGeometry(1, 1, 1, 2, 0.03), card, boxMats));

  // Floor markings: yellow safety lines along the aisle, hatched keep-out zones, bay numbers.
  const tape = new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.7, transparent: true, opacity: 0.4, depthWrite: false });
  for (const z of [2.25, -2.25, -6.6]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 0.09).rotateX(-Math.PI / 2), tape); t.position.set((X0 + X1) / 2, 0.004, z); t.renderOrder = 1; g.add(t); }
  const hatchMats: THREE.Matrix4[] = [];
  for (let x = X0; x < X1; x += 0.5) hatchMats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.005, -3.75), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.7)), new THREE.Vector3(1, 1, 1)));
  const hatch = instanced(new THREE.PlaneGeometry(0.07, 2.2), new THREE.MeshStandardMaterial({ color: 0x9c7d18, roughness: 0.9, transparent: true, opacity: 0.35, depthWrite: false }), hatchMats);
  hatch.renderOrder = 1; g.add(hatch);
  bays.forEach((x, i) => { if (!i) return; const d = floorDecal(`BAY 0${i}`); d.position.set(x - 4.2, 0.006, 2.75); g.add(d); });

  // Hanging sodium lamps with visible light cones; a few real lights keep the cost down.
  const coneTex = gradientTex([[0, 'rgba(255,200,130,0.12)'], [1, 'rgba(255,200,130,0)']]);
  const coneM = new THREE.MeshBasicMaterial({ map: coneTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const lampM = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffc98a, emissiveIntensity: 3 });
  for (let x = X0 + 3.5; x < X1; x += 7) for (const z of [-3.2, -9.8]) {
    const lamp = new THREE.Group(); lamp.position.set(x, ROOF - 1.2, z);
    lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), darkSteel).translateY(0.6));
    lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 0.3, 24, 1, true), darkSteel));
    lamp.add(new THREE.Mesh(new THREE.CircleGeometry(0.42, 24).rotateX(Math.PI / 2), lampM).translateY(-0.14));
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 3.2, ROOF - 1.4, 32, 1, true), coneM); cone.position.y = -(ROOF - 1.4) / 2 - 0.15; cone.renderOrder = 6; lamp.add(cone);
    g.add(lamp);
  }
  const warm: THREE.PointLight[] = [];
  bays.forEach((x) => { const l = new THREE.PointLight(0xffc28a, 16, 11, 1.8); l.position.set(x + 0.5, 6.5, 0.5); scene.add(l); warm.push(l); });

  // Ambient life: conveyor with totes, roaming AGVs, a drone, blinking beacons.
  const belt = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 0.12, 0.9), new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.8 }));
  belt.position.set((X0 + X1) / 2, 0.85, -7.4); g.add(belt);
  const legMats: THREE.Matrix4[] = []; for (let x = X0; x < X1; x += 2.2) for (const dz of [-0.4, 0.4]) legMats.push(M(x, 0.42, -7.4 + dz));
  g.add(instanced(new THREE.BoxGeometry(0.06, 0.84, 0.06), steel, legMats));
  const TOTES = 26, totes = new THREE.InstancedMesh(new RoundedBoxGeometry(0.6, 0.32, 0.45, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x2b62a8, roughness: 0.55 }), TOTES);
  totes.castShadow = false; g.add(totes);
  const agvs: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const a = new THREE.Group();
    a.add(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.24, 0.75, 3, 0.05), new THREE.MeshStandardMaterial({ color: 0x5b6168, roughness: 0.4, metalness: 0.6 })).translateY(0.15));
    a.add(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.02, 0.77), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x38bdf8, emissiveIntensity: 2 })).translateY(0.05));
    a.add(new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.5, 0.6, 2, 0.04), card).translateY(0.53));
    g.add(a); agvs.push(a);
  }
  const drone = new THREE.Group();
  drone.add(new THREE.Mesh(new RoundedBoxGeometry(0.35, 0.1, 0.35, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0xe9ebee, roughness: 0.4 })));
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) drone.add(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 24).rotateX(Math.PI / 2), darkSteel).translateX(dx * 0.26).translateZ(dz * 0.26));
  const dLed = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff3b30, emissiveIntensity: 4 })); dLed.position.y = -0.07; drone.add(dLed);
  g.add(drone);
  const beaconM = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xf5a524, emissiveIntensity: 3 });
  const beacons = instanced(new THREE.SphereGeometry(0.06, 12, 8), beaconM, colMats.filter((_, i) => i % 2 === 1).map((m) => { const p = new THREE.Vector3().setFromMatrixPosition(m); return M(p.x, 2.4, p.z + 0.26); }));
  g.add(beacons);

  const tmp = new THREE.Matrix4();
  return {
    update(t: number, focusX: number) {
      for (let i = 0; i < TOTES; i++) { const x = X0 + (((i * 3.1 + t * 0.9) % (X1 - X0)) + (X1 - X0)) % (X1 - X0); totes.setMatrixAt(i, tmp.makeTranslation(x, 1.07, -7.4)); }
      totes.instanceMatrix.needsUpdate = true;
      agvs.forEach((a, i) => { const L = 16, s = ((t * (0.9 + i * 0.25) + i * 9) % (2 * L)), fwd = s < L, x = focusX - 8 + (fwd ? s : 2 * L - s);
        a.position.set(x, 0, -5.2 - i * 0.9); a.rotation.y = fwd ? 0 : Math.PI; a.visible = true; });
      drone.position.set(focusX + 3 + Math.sin(t * 0.25) * 5, 5.6 + Math.sin(t * 0.9) * 0.3, -7.5 + Math.cos(t * 0.3) * 1.5);
      drone.rotation.y = t * 0.3; (dLed.material as THREE.MeshStandardMaterial).emissiveIntensity = (t % 1) < 0.15 ? 6 : 0.5;
      beaconM.emissiveIntensity = 1.2 + Math.max(0, Math.sin(t * 3)) * 3;
      warm.forEach((l, i) => (l.intensity = 16 + Math.sin(t * 7 + i * 2) * 0.3));
    },
  };
}
