// Matsya 5 test: the AUV is released above a glass test tank, splashes in, sinks and holds depth.
import * as THREE from 'three';
import { type Chapter, mesh, rbox, seg, ease, easeIn, easeOut, lerp, contactShadow } from './kit';
import { buildMatsya5 } from './matsya5';

const TW = 3.2, TH = 1.7, TD = 2.0, WATER = 1.25;

export function auv(world: THREE.Scene, origin: THREE.Vector3): Chapter {
  const g = new THREE.Group(); g.position.copy(origin); world.add(g);

  // Tank: thin glass walls on a black frame, water volume and a rippling surface.
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xdbe8ee, roughness: 0.04, transmission: 0.95, thickness: 0.04, ior: 1.5, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, TD), glass); walls.position.y = TH / 2; walls.renderOrder = 3; g.add(walls);
  const frameM = new THREE.MeshPhysicalMaterial({ color: 0x0f1114, roughness: 0.4, metalness: 0.7 });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = mesh(rbox(0.05, TH + 0.04, 0.05, 0.01), frameM); p.position.set(x * TW / 2, TH / 2, z * TD / 2); g.add(p); }
  for (const y of [0.02, TH]) for (const z of [-1, 1]) { const r = mesh(rbox(TW, 0.05, 0.05, 0.01), frameM); r.position.set(0, y, z * TD / 2); g.add(r); }
  for (const y of [0.02, TH]) for (const x of [-1, 1]) { const r = mesh(rbox(0.05, 0.05, TD, 0.01), frameM); r.position.set(x * TW / 2, y, 0); g.add(r); }
  const vol = new THREE.Mesh(new THREE.BoxGeometry(TW - 0.04, WATER, TD - 0.04), new THREE.MeshPhysicalMaterial({ color: 0x1a7f99, roughness: 0.2, transmission: 0.6, thickness: 2, ior: 1.33, transparent: true, opacity: 0.55, depthWrite: false }));
  vol.position.y = WATER / 2; vol.renderOrder = 2; g.add(vol);
  const N = 90; const sGeo = new THREE.PlaneGeometry(TW - 0.04, TD - 0.04, N, N).rotateX(-Math.PI / 2);
  const surf = new THREE.Mesh(sGeo, new THREE.MeshPhysicalMaterial({ color: 0x2aa6c4, roughness: 0.05, metalness: 0, transmission: 0.5, thickness: 0.5, transparent: true, opacity: 0.75, depthWrite: false }));
  surf.position.y = WATER; surf.renderOrder = 2; g.add(surf);
  const base = (sGeo.attributes.position.array as Float32Array).slice();
  const glow = new THREE.PointLight(0x37c6e6, 5, 4, 1.6); glow.position.set(0, 0.4, 0.4); g.add(glow);
  g.add(contactShadow(4.2, 0.45));

  // Vehicle, plus a hanging release hook above the tank.
  const m5 = buildMatsya5(); const body = m5.group; body.scale.setScalar(0.85); g.add(body);
  const hook = new THREE.Group();
  hook.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 3, 8), frameM).translateY(1.5));
  hook.add(mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 24, Math.PI * 1.4), frameM));
  g.add(hook);

  // Spray and bubbles, deterministic from progress.
  const P = 900, seeds = new Float32Array(P * 4).map(() => Math.random());
  const pGeo = new THREE.BufferGeometry(), pos = new Float32Array(P * 3); pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const spray = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xe2f6fb, size: 0.03, transparent: true, opacity: 0.75, depthWrite: false })); g.add(spray);
  const B = 120, bSeed = new Float32Array(B * 3).map(() => Math.random()), bGeo = new THREE.BufferGeometry(), bPos = new Float32Array(B * 3);
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  g.add(new THREE.Points(bGeo, new THREE.PointsMaterial({ color: 0xc8f2ff, size: 0.025, transparent: true, opacity: 0.6, depthWrite: false })));

  const IMPACT = 0.32, TOP = 3.3, REST = 0.62;
  const yAt = (p: number) => p < IMPACT ? lerp(TOP, WATER, easeIn(seg(p, 0.08, IMPACT))) : lerp(WATER, REST, easeOut(seg(p, IMPACT, 0.7)));

  return {
    origin, duration: 4.2,
    update(p, t) {
      const y = yAt(p), held = p < 0.08;
      body.position.set(0, y + (p > 0.7 ? Math.sin(t * 1.2) * 0.02 : 0), 0);
      body.rotation.set(0, -0.35 + Math.sin(t * 0.3) * 0.05, held ? 0 : -0.12 * seg(p, IMPACT, 0.45) * (1 - seg(p, 0.5, 0.8)));
      hook.position.set(0, held ? TOP + 0.33 : lerp(TOP + 0.33, TOP + 1.2, ease(seg(p, 0.08, 0.3))), 0);
      m5.spin(y < WATER ? t : 0);
      const since = Math.max(0, p - IMPACT) * 10, a = sGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) {
        const x = base[i], z = base[i + 2], r = Math.hypot(x, z);
        let h = Math.sin(x * 2.2 + t * 1.3) * 0.008 + Math.cos(z * 2.6 + t) * 0.008;
        if (since > 0) { const d = r - since * 1.1; h += Math.exp(-d * d * 10) * 0.07 * Math.exp(-since * 0.5) * Math.cos(d * 9); }
        a[i + 1] = h;
      }
      sGeo.attributes.position.needsUpdate = true; sGeo.computeVertexNormals();
      const k = since * 0.35;
      for (let i = 0; i < P; i++) {
        const ang = seeds[i * 4] * Math.PI * 2, sp = 0.4 + seeds[i * 4 + 1] * 0.9, up = 1.4 + seeds[i * 4 + 2] * 2.6;
        const tt = Math.max(0, k - seeds[i * 4 + 3] * 0.12), yy = up * tt - 4.9 * tt * tt;
        const on = since > 0 && yy > -0.01 && tt < 1.2;
        pos[i * 3] = on ? Math.max(-TW / 2, Math.min(TW / 2, Math.cos(ang) * sp * tt * 1.6)) : 0; pos[i * 3 + 1] = on ? WATER + yy : -99; pos[i * 3 + 2] = on ? Math.max(-TD / 2, Math.min(TD / 2, Math.sin(ang) * sp * tt)) : 0;
      }
      pGeo.attributes.position.needsUpdate = true;
      for (let i = 0; i < B; i++) { const life = (t * 0.35 + bSeed[i * 3]) % 1, on = y < WATER - 0.1;
        bPos[i * 3] = (bSeed[i * 3 + 1] - 0.5) * 1.2; bPos[i * 3 + 1] = on ? lerp(y, WATER - 0.02, life) : -99; bPos[i * 3 + 2] = (bSeed[i * 3 + 2] - 0.5) * 0.6 + Math.sin(life * 8) * 0.03; }
      bGeo.attributes.position.needsUpdate = true;
      glow.intensity = 4 + Math.sin(t * 0.8) * 0.6;
    },
    hud(p) { return [-(Math.max(0, WATER - yAt(p)) / 0.85 * 1.0), lerp(100, 10, seg(p, 0.5, 1))]; },
  };
}
