// Chapter 2: a quadruped trots in and bounds over three blocks.
import * as THREE from 'three';
import { type Chapter, mat, mesh, rbox, seg, ease, lerp, contactShadow } from './kit';
import { buildB1, b1Height } from './b1';

const BLOCKS = [-1.05, 0.05, 1.15], H = [0.28, 0.5, 0.28], BW = 0.55, START = -2.1, END = 1.85;

/** `real` swaps the stand-in body for the Unitree B1 built from its official meshes once they load. */
export function dog(world: THREE.Scene, origin: THREE.Vector3, opts: { real?: boolean } = {}): Chapter {
  const g = new THREE.Group(); g.position.copy(origin); world.add(g);
  const blockM = mat(0x3a4049, 0.55, 0.2);
  BLOCKS.forEach((x, i) => { const b = mesh(rbox(BW, H[i], 1.3, 0.05), blockM); b.position.set(x, H[i] / 2, 0); g.add(b); });

  const d = new THREE.Group();
  const shell = mat(0x4a5059, 0.3, 0.55), black = mat(0x1b1e22, 0.4, 0.45), alu = mat(0xc4c9cf, 0.25, 0.85);
  d.add(mesh(rbox(1.0, 0.24, 0.36, 0.07), shell));
  const top = mesh(rbox(0.66, 0.05, 0.26, 0.02), alu); top.position.y = 0.14; d.add(top);
  const head = mesh(rbox(0.18, 0.17, 0.3, 0.05), black); head.position.set(0.56, 0.02, 0); d.add(head);
  const visor = mesh(rbox(0.02, 0.06, 0.22, 0.01), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xa3e635, emissiveIntensity: 3 }), false);
  visor.position.set(0.655, 0.03, 0); d.add(visor);
  type Leg = { hip: THREE.Group; knee: THREE.Group; ph: number; front: boolean };
  const legs: Leg[] = [], U = 0.32, L = 0.34;
  for (const [x, z, ph] of [[0.38, 0.23, 0], [0.38, -0.23, 0.5], [-0.38, 0.23, 0.5], [-0.38, -0.23, 0]] as const) {
    const hip = new THREE.Group(); hip.position.set(x, -0.04, z);
    const motor = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 32), black); motor.rotation.x = Math.PI / 2; hip.add(motor);
    const th = mesh(new THREE.CapsuleGeometry(0.045, U, 8, 24), shell); th.position.y = -U / 2; hip.add(th);
    const knee = new THREE.Group(); knee.position.y = -U; hip.add(knee);
    const cf = mesh(new THREE.CapsuleGeometry(0.028, L, 8, 24), black); cf.position.y = -L / 2; knee.add(cf);
    const foot = mesh(new THREE.SphereGeometry(0.04, 24, 16), mat(0x050505, 0.8, 0)); foot.position.y = -L; knee.add(foot);
    hip.scale.setScalar(1); d.add(hip); legs.push({ hip, knee, ph, front: x > 0 });
  }
  d.scale.setScalar(1.25); g.add(d);
  // B1 is ~1 m nose to tail; the stand-in is 1.25 units long, so 1.25 keeps the blocks to scale.
  const B1S = 1.25, b1 = opts.real ? buildB1() : null;
  if (b1) { b1.root.scale.setScalar(B1S); b1.root.visible = false; g.add(b1.root); b1.ready.then(() => { b1.root.visible = true; d.visible = false; }); }
  const shadow = contactShadow(1.6, 0.6); g.add(shadow);

  const groundAt = (x: number) => { for (let i = 0; i < 3; i++) if (Math.abs(x - BLOCKS[i]) < BW / 2) return H[i]; return 0; };
  const hop = (x: number) => { let y = 0; for (let i = 0; i < 3; i++) { const k = (x - BLOCKS[i]) / 0.5; if (Math.abs(k) < 1) y = Math.max(y, (1 - k * k) * (H[i] + 0.32)); } return y; };
  const xAt = (p: number) => lerp(START, END, ease(seg(p, 0.02, 0.98)));

  return {
    origin, duration: 4.5,
    update(p, t) {
      const x = xAt(p), air = hop(x), y = 0.75 + Math.max(groundAt(x), air * 0.95);
      d.position.set(x, y + Math.sin(x * 20) * 0.008 + (p >= 1 ? Math.sin(t * 2) * 0.004 : 0), 0);
      d.rotation.z = -Math.atan2(hop(x + 0.05) - hop(x - 0.05), 0.1) * 0.55;
      const inAir = air > 0.18;
      for (const l of legs) {
        const ph = (x * 1.6 + l.ph) * Math.PI * 2;
        const tuck = Math.min(1, air * 2.5);
        l.hip.rotation.z = 0.55 + lerp(Math.sin(ph) * 0.45, l.front ? -0.6 : 0.65, tuck);
        l.knee.rotation.z = lerp(-1.1 - Math.max(0, Math.cos(ph)) * 0.5, -1.7, tuck);
      }
      if (b1) {
        // Trot: diagonal pairs share a phase. Stance thigh 0.75 / calf -1.5; tucked 1.05 / -2.3 over a block.
        const tuck = Math.min(1, air * 2.5), body = b1Height(0.75, -1.5) * B1S;
        b1.root.position.set(x, body + Math.max(groundAt(x), air * 0.95) + Math.sin(x * 20) * 0.008, 0);
        b1.root.rotation.z = d.rotation.z;
        b1.legs.forEach((l, i) => { const ph = (x * 1.6 + (i === 1 || i === 2 ? 0.5 : 0)) * Math.PI * 2, lift = Math.max(0, Math.cos(ph));
          l.thigh.rotation.y = lerp(0.75 + Math.sin(ph) * 0.32 - lift * 0.25, l.front ? 0.35 : 1.25, tuck);
          l.calf.rotation.y = lerp(-1.5 - lift * 0.45, -2.3, tuck); });
      }
      shadow.position.set(x, groundAt(x) + 0.004, 0);
      shadow.scale.setScalar(lerp(1, 0.6, Math.min(1, (y - 0.75 - groundAt(x)) * 1.5)));
      void inAir; void t;
    },
    hud(p) { const x = xAt(p); return [((x * 1.6) % 1 + 1) % 1, BLOCKS.filter((b) => x > b + BW / 2).length]; },
  };
}
