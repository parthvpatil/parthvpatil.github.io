// Chapter 3: a Vahan-style AGV (modelled on the public CAD render: dark chassis, big lift plate,
// red battery box on brackets, large drive wheels) drives under a rack, lifts it, turns and leaves.
import * as THREE from 'three';
import { type Chapter, mat, mesh, rbox, seg, ease, lerp, contactShadow } from './kit';

export function vahan(world: THREE.Scene, origin: THREE.Vector3): Chapter {
  const g = new THREE.Group(); g.position.copy(origin); world.add(g);

  // Rack
  const rack = new THREE.Group();
  const blue = mat(0x2f6fb8, 0.4, 0.55), shelf = mat(0x9aa0a6, 0.45, 0.7);
  const LEG = 0.38;
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const u = mesh(rbox(0.06, 2.3, 0.06, 0.02), blue); u.position.set(x, LEG + 1.15 - 0.3, z); rack.add(u); }
  const browns = [0xb98a55, 0xcf9e66, 0x9d7244, 0xd8b07a];
  [0.25, 0.95, 1.65].forEach((y, si) => {
    const sh = mesh(rbox(1.26, 0.04, 1.26, 0.01), shelf); sh.position.y = LEG + y; rack.add(sh);
    for (let b = 0; b < 3; b++) {
      const w = 0.3 + ((si + b) % 3) * 0.05, h = 0.24 + ((si * 2 + b) % 3) * 0.08;
      const bx = mesh(rbox(w, h, 0.42, 0.015), mat(browns[(si + b) % 4], 0.85, 0, { clearcoat: 0 })); bx.position.set(-0.38 + b * 0.38, LEG + y + 0.02 + h / 2, b % 2 ? 0.22 : -0.16); rack.add(bx);
    }
  });
  rack.position.set(0, 0, 0); g.add(rack);
  const rackShadow = contactShadow(2.4, 0.45); rackShadow.position.set(0, 0.004, 0); g.add(rackShadow);

  // AGV
  const agv = new THREE.Group();
  const chassisM = mat(0x5b6168, 0.4, 0.7), darkM = mat(0x1a1c1f, 0.5, 0.5), red = mat(0xd42b2b, 0.25, 0.1, { transmission: 0.25, thickness: 0.2 });
  const chassis = mesh(rbox(0.95, 0.24, 0.78, 0.05), chassisM); chassis.position.y = 0.16; agv.add(chassis);
  const batt = mesh(rbox(0.26, 0.17, 0.42, 0.03), red); batt.position.set(0.58, 0.2, 0); agv.add(batt);
  for (const z of [-0.16, 0.16]) { const br = mesh(rbox(0.32, 0.03, 0.04, 0.01), darkM); br.position.set(0.55, 0.1, z); agv.add(br); }
  for (const z of [-0.41, 0.41]) {
    const w = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 48), mat(0xd8c6a2, 0.7, 0)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.12, z); agv.add(w);
    const hub = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.075, 32), chassisM); hub.rotation.x = Math.PI / 2; hub.position.copy(w.position); agv.add(hub);
  }
  const plate = new THREE.Group();
  const disk = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.035, 96), mat(0x6c7278, 0.35, 0.8)); plate.add(disk);
  const holeM = mat(0x111214, 0.8, 0.2);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const h = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.037, 12), holeM, false); h.position.set(Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27); plate.add(h); }
  const hub = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 32), holeM, false); plate.add(hub);
  plate.position.y = 0.3; agv.add(plate);
  const led = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x38bdf8, emissiveIntensity: 2.5 });
  const strip = mesh(rbox(0.96, 0.015, 0.79, 0.005), led, false); strip.position.y = 0.06; agv.add(strip);
  g.add(agv);
  const agvShadow = contactShadow(1.5, 0.6); g.add(agvShadow);

  const LIFT = 0.08; // a little more than the real 60 mm so it reads on screen
  const xAt = (p: number) => lerp(-2.0, 0, ease(seg(p, 0.02, 0.32))) + lerp(0, 1.7, ease(seg(p, 0.78, 1)));

  return {
    origin, duration: 5.5,
    update(p, t) {
      const lift = ease(seg(p, 0.42, 0.56)), spin = ease(seg(p, 0.58, 0.74)), x = xAt(p);
      agv.position.set(x, 0, 0); agv.rotation.y = spin * Math.PI;
      plate.position.y = 0.3 + lift * LIFT;
      plate.rotation.y = -spin * Math.PI; // the lift plate counter-rotates, so the rack keeps its heading while the AGV turns
      if (lift > 0.01) { rack.position.set(x, lift * LIFT, 0); rack.rotation.y = 0; } else rack.position.set(0, 0, 0);
      rackShadow.position.set(rack.position.x, 0.004, 0); agvShadow.position.set(x, 0.003, 0);
      led.emissive.setHex(lift > 0.01 && lift < 0.99 ? 0xf5a524 : p > 0.74 ? 0xa3e635 : 0x38bdf8);
      led.emissiveIntensity = 2.2 + Math.sin(t * 5) * 0.4;
    },
    hud(p) { const lift = ease(seg(p, 0.42, 0.56)); return [lift > 0 ? 500 : 0, lift * 60]; },
  };
}
