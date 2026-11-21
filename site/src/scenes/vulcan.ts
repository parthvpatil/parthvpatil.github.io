// Amazon Robotics: a Vulcan-style stow cell, built only from what Amazon has shown publicly:
// a robot arm with a force-sensing end-of-arm tool stows an item into a fabric storage pod.
// Generic geometry; no internal designs.
import * as THREE from 'three';
import { type Chapter, mat, mesh, rbox, seg, ease, lerp, v, contactShadow } from './kit';

export function vulcan(world: THREE.Scene, origin: THREE.Vector3): Chapter {
  const g = new THREE.Group(); g.position.copy(origin); world.add(g);

  // Fabric pod: black frame, rows of yellow fabric bins with elastic bands across the front.
  const pod = new THREE.Group();
  const frameM = mat(0x1d2024, 0.5, 0.6), fabric = mat(0xf2c21b, 0.95, 0, { clearcoat: 0, sheen: 1, sheenColor: new THREE.Color(0xffe27a), sheenRoughness: 0.6 });
  const band = mat(0x2b2b2b, 0.7, 0);
  const COLS = 3, ROWS = 5, BW = 0.42, BH = 0.34, D = 0.4;
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    const bin = new THREE.Group();
    const back = mesh(rbox(BW - 0.02, BH - 0.02, 0.02, 0.008), fabric); back.position.z = -D / 2; bin.add(back);
    for (const sx of [-1, 1]) { const side = mesh(rbox(0.012, BH - 0.02, D, 0.005), fabric); side.position.x = sx * (BW / 2 - 0.01); bin.add(side); }
    const bottom = mesh(rbox(BW - 0.02, 0.012, D, 0.005), fabric); bottom.position.y = -BH / 2 + 0.01; bin.add(bottom);
    for (const y of [0.04, -0.06]) { const b = mesh(new THREE.CapsuleGeometry(0.006, BW - 0.06, 4, 8), band); b.rotation.z = Math.PI / 2; b.position.set(0, y, D / 2 - 0.01); bin.add(b); }
    bin.position.set((c - 1) * BW, 0.35 + r * BH, 0); pod.add(bin);
  }
  for (const [x, z] of [[-0.66, -0.22], [0.66, -0.22], [-0.66, 0.22], [0.66, 0.22]]) { const u = mesh(rbox(0.04, 2.2, 0.04, 0.01), frameM); u.position.set(x, 1.1, z); pod.add(u); }
  pod.position.set(1.3, 0, -0.2); pod.rotation.y = -0.5; g.add(pod);
  const podShadow = contactShadow(2.2, 0.5); podShadow.position.set(1.3, 0.004, -0.2); g.add(podShadow);

  // Arm: base, shoulder (yaw), upper arm (pitch), forearm (pitch), wrist, paddle tool.
  const white = mat(0xe9ebee, 0.35, 0.15), joint = mat(0x2a2e33, 0.4, 0.6), accent = mat(0x232f3e, 0.4, 0.3);
  const base = new THREE.Group(); base.position.set(0, 0, 0.35); g.add(base);
  base.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 64), accent).translateY(0.09));
  const yaw = new THREE.Group(); yaw.position.y = 0.18; base.add(yaw);
  yaw.add(mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.28, 64), white).translateY(0.14));
  const sh = new THREE.Group(); sh.position.y = 0.36; yaw.add(sh);
  const shJ = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 48), joint); shJ.rotation.x = Math.PI / 2; sh.add(shJ);
  const upper = mesh(rbox(0.16, 0.95, 0.16, 0.07), white); upper.position.y = 0.47; sh.add(upper);
  const el = new THREE.Group(); el.position.y = 0.95; sh.add(el);
  const elJ = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 48), joint); elJ.rotation.x = Math.PI / 2; el.add(elJ);
  const fore = mesh(rbox(0.13, 0.8, 0.13, 0.06), white); fore.position.y = 0.4; el.add(fore);
  const wr = new THREE.Group(); wr.position.y = 0.8; el.add(wr);
  const wrJ = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 40), joint); wrJ.rotation.x = Math.PI / 2; wr.add(wrJ);
  // Tool: force-sensing puck + two thin paddles (the "hand").
  const puck = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 40), mat(0x111317, 0.3, 0.7)); puck.position.y = 0.08; wr.add(puck);
  const ring = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xa3e635, emissiveIntensity: 0.2 });
  const ringM = mesh(new THREE.TorusGeometry(0.071, 0.006, 8, 48), ring, false); ringM.rotation.x = Math.PI / 2; ringM.position.y = 0.08; wr.add(ringM);
  for (const s of [-1, 1]) { const pad = mesh(rbox(0.012, 0.3, 0.18, 0.005), mat(0xb8bec5, 0.3, 0.8)); pad.position.set(s * 0.06, 0.26, 0); wr.add(pad); }
  // The item being stowed.
  const item = mesh(rbox(0.1, 0.14, 0.16, 0.01), mat(0xc7955c, 0.85, 0, { clearcoat: 0 }));
  g.add(item);
  const tote = mesh(rbox(0.5, 0.2, 0.4, 0.03), mat(0x2b62a8, 0.6, 0.1)); tote.position.set(-0.95, 0.1, 0.75); g.add(tote);
  g.add(contactShadow(1.2, 0.5).translateZ(0.35));

  // Motion is planned in tool-tip targets and solved with 2-link IK, so the hand really reaches the bin.
  const L1 = 0.95, L2 = 0.8, TOOL = 0.3, SH = 0.54;
  g.updateWorldMatrix(true, true);
  const podPt = (x: number, y: number, z: number) => g.worldToLocal(pod.localToWorld(new THREE.Vector3(x, y, z)));
  const binY = 0.35 + 2 * BH;
  const K: [number, THREE.Vector3, number][] = [ // [progress, tip target (group space), tool pitch: 0 = horizontal, -PI/2 = down]
    [0.0, v(-0.2, 1.3, 0.6), -1.2],
    [0.14, v(-0.95, 0.36, 0.75), -Math.PI / 2],
    [0.3, v(-0.6, 1.25, 0.7), -1.2],
    [0.5, podPt(0, binY, D / 2 + 0.35), 0],
    [0.66, podPt(0, binY - 0.05, -0.02), 0],
    [0.82, podPt(0, binY + 0.05, D / 2 + 0.4), 0],
    [1.0, v(-0.2, 1.3, 0.6), -1.2],
  ];
  const at = (p: number) => {
    for (let i = 0; i < K.length - 1; i++) { const [a, A, pa] = K[i], [b, B, pb] = K[i + 1]; if (p <= b) { const k = ease((p - a) / (b - a)); return { tip: A.clone().lerp(B, k), pitch: lerp(pa, pb, k) }; } }
    return { tip: K[K.length - 1][1].clone(), pitch: K[K.length - 1][2] };
  };
  const tip = new THREE.Vector3();
  const stowed = podPt(0, binY - 0.09, -0.02);
  return {
    origin, duration: 5.5,
    update(p, t) {
      const { tip: T, pitch } = at(p);
      const dx = T.x - base.position.x, dz = T.z - base.position.z;
      const yawA = Math.atan2(-dz, dx); yaw.rotation.y = yawA;
      const rT = Math.hypot(dx, dz), wr_r = rT - TOOL * Math.cos(pitch), wr_h = T.y - TOOL * Math.sin(pitch) - SH;
      const cosE = Math.min(1, Math.max(-1, (wr_r * wr_r + wr_h * wr_h - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
      const e = Math.acos(cosE);
      const sA = Math.atan2(wr_r, wr_h) - Math.atan2(L2 * Math.sin(e), L1 + L2 * Math.cos(e));
      sh.rotation.z = -sA; el.rotation.z = -e;
      const toolFromVertical = Math.PI / 2 - pitch; wr.rotation.z = -(toolFromVertical - sA - e);
      wr.updateWorldMatrix(true, true); tip.copy(g.worldToLocal(wr.localToWorld(new THREE.Vector3(0, 0.3, 0))));
      const carried = p > 0.14 && p < 0.66;
      if (p <= 0.14) item.position.set(-0.95, 0.27, 0.75);
      else if (carried) item.position.copy(tip);
      else item.position.copy(stowed);
      item.rotation.y = carried ? yawA : pod.rotation.y;
      const contact = Math.exp(-Math.pow((p - 0.65) / 0.05, 2));
      ring.emissiveIntensity = 0.3 + contact * 4 + Math.sin(t * 3) * 0.1;
    },
    hud(p) { return [Math.exp(-Math.pow((p - 0.65) / 0.05, 2)) * 12.4, p > 0.66 ? 1 : 0]; },
  };
}
