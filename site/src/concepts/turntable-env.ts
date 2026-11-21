// Futuristic setting for the turntable: a circular observation deck at night. Mirror-dark floor
// (real reflection at half resolution), a panoramic window band onto a lit city skyline under a
// gradient sky with stars, ceiling halo rings, LED wall ribs, and slowly rotating floor holo-rings.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export function futureDeck(scene: THREE.Scene) {
  const g = new THREE.Group(); scene.add(g);
  const RW = 26; // deck wall radius

  // Sky dome: vertical gradient + stars.
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 512; const sg = sc.getContext('2d')!;
  const gr = sg.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#05070d'); gr.addColorStop(0.55, '#0d1730'); gr.addColorStop(0.78, '#2a2a52'); gr.addColorStop(0.9, '#5a3a5c'); gr.addColorStop(1, '#0a0b12');
  sg.fillStyle = gr; sg.fillRect(0, 0, 64, 512);
  const skyT = new THREE.CanvasTexture(sc); skyT.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(160, 48, 24), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false, depthWrite: false }));
  g.add(sky);
  const N = 1600, sp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 0.85 + 0.15); sp[i * 3] = 150 * Math.sin(ph) * Math.cos(th); sp[i * 3 + 1] = 150 * Math.cos(ph); sp[i * 3 + 2] = 150 * Math.sin(ph) * Math.sin(th); }
  const sgm = new THREE.BufferGeometry(); sgm.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  g.add(new THREE.Points(sgm, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, fog: false, transparent: true, opacity: 0.8, depthWrite: false })));

  // City skyline beyond the glass: instanced towers with lit-window texture.
  const wc = document.createElement('canvas'); wc.width = 64; wc.height = 256; const wg = wc.getContext('2d')!;
  wg.fillStyle = '#0b0e14'; wg.fillRect(0, 0, 64, 256);
  for (let y = 4; y < 256; y += 8) for (let x = 4; x < 64; x += 8) if (Math.random() < 0.38) { wg.fillStyle = Math.random() < 0.8 ? '#ffd9a0' : '#9fd4ff'; wg.fillRect(x, y, 4, 4); }
  const winT = new THREE.CanvasTexture(wc); winT.colorSpace = THREE.SRGBColorSpace; winT.wrapS = winT.wrapT = THREE.RepeatWrapping;
  const towerM = new THREE.MeshStandardMaterial({ color: 0x0b0e14, emissive: 0xffffff, emissiveMap: winT, emissiveIntensity: 0.9, roughness: 0.6, metalness: 0.4 });
  const T = 260, towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), towerM, T), m = new THREE.Matrix4();
  for (let i = 0; i < T; i++) { const a = Math.random() * Math.PI * 2, r = 55 + Math.random() * 70, h = 6 + Math.pow(Math.random(), 2.2) * 55, w = 3 + Math.random() * 6;
    m.compose(new THREE.Vector3(Math.cos(a) * r, h / 2 - 14, Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.random() * 3, 0)), new THREE.Vector3(w, h, w)); towers.setMatrixAt(i, m); }
  g.add(towers);
  const beacons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4040, fog: false }), 40);
  for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 60; m.makeTranslation(Math.cos(a) * r, 10 + Math.random() * 35, Math.sin(a) * r); beacons.setMatrixAt(i, m); }
  g.add(beacons);

  // Deck: reflective floor, inner floor ring trims, wall ribs with LED strips, window band, ceiling halos.
  const mirror = new Reflector(new THREE.CircleGeometry(RW, 96), { textureWidth: Math.floor(innerWidth * (location.search.includes('film') ? 0.3 : 0.5)), textureHeight: Math.floor(innerHeight * (location.search.includes('film') ? 0.3 : 0.5)), color: 0x2a3038, clipBias: 0.003 });
  mirror.rotation.x = -Math.PI / 2; g.add(mirror);
  const haze = new THREE.Mesh(new THREE.CircleGeometry(RW, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0e1218, roughness: 0.35, metalness: 0.6, transparent: true, opacity: 0.72 }));
  haze.position.y = 0.004; haze.receiveShadow = true; g.add(haze);
  const holo = new THREE.Group(); g.add(holo);
  const holoM = (o: number) => new THREE.MeshBasicMaterial({ color: 0x5ee7ff, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
  [[8.6, 0.04, 0.5], [9.4, 0.015, 0.35], [12, 0.02, 0.25], [15.5, 0.05, 0.18]].forEach(([r, w, o], i) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 160, 1, 0, i % 2 ? Math.PI * 1.6 : Math.PI * 2).rotateX(-Math.PI / 2), holoM(o)); ring.position.y = 0.01 + i * 0.001; holo.add(ring); });
  for (let i = 0; i < 48; i++) { const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.06, i % 4 ? 0.35 : 0.8).rotateX(-Math.PI / 2), holoM(0.4)); const a = (i / 48) * Math.PI * 2; tick.position.set(Math.cos(a) * 10.6, 0.012, Math.sin(a) * 10.6); tick.rotation.y = -a + Math.PI / 2; holo.add(tick); }

  const ribM = new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.4, metalness: 0.8 });
  const ledM = new THREE.MeshStandardMaterial({ color: 0, emissive: 0x7fdcff, emissiveIntensity: 2.2 });
  const RIBS = 28;
  for (let i = 0; i < RIBS; i++) { const a = (i / RIBS) * Math.PI * 2, x = Math.cos(a) * RW, z = Math.sin(a) * RW;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.8, 16, 1.4), ribM); rib.position.set(x, 8, z); rib.rotation.y = -a; g.add(rib);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 14, 0.08), ledM); led.position.set(Math.cos(a) * (RW - 0.75), 7.5, Math.sin(a) * (RW - 0.75)); g.add(led); }
  // Lower wall and the window band: tinted glass ring between rail and roof.
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(RW, RW, 2.2, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x141920, roughness: 0.5, metalness: 0.7, side: THREE.BackSide }));
  lower.position.y = 1.1; g.add(lower);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(RW - 0.3, 0.05, 8, 200), ledM); rail.rotation.x = Math.PI / 2; rail.position.y = 2.25; g.add(rail);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(RW + 0.2, RW + 0.2, 13, 96, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x6f8fb8, roughness: 0.05, metalness: 0, transmission: 0.0, transparent: true, opacity: 0.08, side: THREE.BackSide, depthWrite: false }));
  glass.position.y = 8.7; g.add(glass);
  // Roof with an open oculus, so the opening top-down shot looks in from the night sky.
  const roof = new THREE.Mesh(new THREE.RingGeometry(12.5, RW + 0.5, 96, 1).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.6, metalness: 0.6, side: THREE.DoubleSide }));
  roof.position.y = 15.3; g.add(roof);
  const halos: THREE.Mesh[] = [];
  [[13.4, 0.08], [16.5, 0.06], [20, 0.05]].forEach(([r, t], i) => { const h = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 220), new THREE.MeshStandardMaterial({ color: 0, emissive: i === 0 ? 0xffffff : 0x9fe3ff, emissiveIntensity: i === 0 ? 2 : 1.3 }));
    h.rotation.x = Math.PI / 2; h.position.y = 14.6 - i * 0.6; g.add(h); halos.push(h); });

  // Floating dust in the deck air.
  const D = 900, dp = new Float32Array(D * 3);
  for (let i = 0; i < D; i++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 22; dp[i * 3] = Math.cos(a) * r; dp[i * 3 + 1] = Math.random() * 12; dp[i * 3 + 2] = Math.sin(a) * r; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xcfe9ff, size: 0.03, transparent: true, opacity: 0.45, depthWrite: false })); g.add(dust);

  return {
    update(t: number) {
      holo.rotation.y = t * 0.03; holo.children[1].rotation.y = -t * 0.08;
      halos.forEach((h, i) => ((h.material as THREE.MeshStandardMaterial).emissiveIntensity = (i ? 1.2 : 1.9) + Math.sin(t * 0.8 + i) * 0.2));
      ledM.emissiveIntensity = 2 + Math.sin(t * 0.6) * 0.3; dust.rotation.y = t * 0.01;
      (beacons.material as THREE.MeshBasicMaterial).color.setHex((t % 2) < 0.2 ? 0xff6060 : 0x601010);
    },
  };
}
