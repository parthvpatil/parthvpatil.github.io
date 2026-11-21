// Matsya 5 lookalike, modelled from AUV-IITB's public top-view render and pool photo:
// a black streamlined fairing (1750 x 780 x 640 mm), tapered nose with twin camera ports,
// silver pressure hulls slung underneath, and eight ducted thrusters.
// Units: 1 = 1 m. Built smooth (bevelled extrusion + high segment counts) so it reads at any size.
import * as THREE from 'three';
import { mat, mesh } from './kit';

function topOutline() {
  // Half-outline in the XZ plane (x = length, z = width), mirrored. Nose at +x.
  const L = 1.75, W = 0.78;
  const s = new THREE.Shape();
  s.moveTo(-L / 2, 0);
  s.bezierCurveTo(-L / 2, W * 0.36, -L * 0.42, W / 2, -L * 0.3, W / 2);
  s.lineTo(L * 0.05, W * 0.46);
  s.bezierCurveTo(L * 0.28, W * 0.42, L * 0.4, W * 0.26, L * 0.46, W * 0.14);
  s.bezierCurveTo(L * 0.5, W * 0.06, L * 0.5, W * 0.02, L / 2, 0);
  s.bezierCurveTo(L * 0.5, -W * 0.02, L * 0.5, -W * 0.06, L * 0.46, -W * 0.14);
  s.bezierCurveTo(L * 0.4, -W * 0.26, L * 0.28, -W * 0.42, L * 0.05, -W * 0.46);
  s.lineTo(-L * 0.3, -W / 2);
  s.bezierCurveTo(-L * 0.42, -W / 2, -L / 2, -W * 0.36, -L / 2, 0);
  return s;
}

export function buildMatsya5() {
  const g = new THREE.Group();
  const black = mat(0x2a2e34, 0.36, 0.3, { clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const satin = mat(0x22252a, 0.55, 0.3);
  const alu = mat(0xc9ced4, 0.28, 0.9, { clearcoat: 0 });
  const acrylic = new THREE.MeshPhysicalMaterial({ color: 0xdfe8ee, roughness: 0.05, transmission: 0.85, thickness: 0.05, ior: 1.49 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0f14, roughness: 0.02, metalness: 0.2, clearcoat: 1 });

  // Fairing: bevelled extrusion of the top outline, rotated so thickness is vertical.
  const shape = topOutline();
  const fairing = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 12, curveSegments: 96 });
  fairing.rotateX(-Math.PI / 2); fairing.translate(0, 0.12, 0);
  const shell = mesh(fairing, black); g.add(shell);
  // Raised spine with hatch and a recessed panel line.
  const spine = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.absellipse(0, 0, 0.55, 0.16, 0, Math.PI * 2, false, 0); return s; })(), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 8, curveSegments: 96 });
  spine.rotateX(-Math.PI / 2); const sp = mesh(spine, satin); sp.position.set(-0.08, 0.42, 0); g.add(sp);
  const hatch = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 48), satin); hatch.position.set(0.32, 0.44, 0); g.add(hatch);
  const hatch2 = hatch.clone(); hatch2.position.x = -0.3; g.add(hatch2);
  const panel = mesh(new THREE.TorusGeometry(0.075, 0.006, 8, 64), alu, false); panel.rotation.x = Math.PI / 2; panel.position.set(0.32, 0.452, 0); g.add(panel);

  // Front camera ports and side camera eyes.
  for (const z of [-0.11, 0.11]) {
    const port = mesh(new THREE.SphereGeometry(0.055, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), glass); port.rotation.z = -Math.PI / 2; port.position.set(0.86, 0.25, z); g.add(port);
    const bezel = mesh(new THREE.TorusGeometry(0.058, 0.01, 12, 48), alu); bezel.rotation.y = Math.PI / 2; bezel.position.set(0.855, 0.25, z); g.add(bezel);
  }
  for (const z of [-0.3, 0.3]) {
    const eye = mesh(new THREE.SphereGeometry(0.045, 32, 16), glass); eye.position.set(0.45, 0.3, z); g.add(eye);
    const ring = mesh(new THREE.TorusGeometry(0.05, 0.009, 12, 48), alu); ring.rotation.x = Math.PI / 2; ring.position.copy(eye.position); ring.position.y += 0.02; g.add(ring);
  }

  // Pressure hulls underneath: two long acrylic tubes with aluminium end caps, one short battery pod.
  const tube = (len: number, r: number, x: number, y: number, z: number) => {
    const t = new THREE.Group();
    const body = mesh(new THREE.CylinderGeometry(r, r, len, 64, 1, true), acrylic); body.rotation.z = Math.PI / 2; t.add(body);
    const core = mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, len * 0.92, 32), satin); core.rotation.z = Math.PI / 2; t.add(core);
    for (const sx of [-1, 1]) {
      const cap = mesh(new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.05, 64), alu); cap.rotation.z = Math.PI / 2; cap.position.x = sx * (len / 2); t.add(cap);
      const dome = mesh(new THREE.SphereGeometry(r * 1.0, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), alu); dome.rotation.z = -sx * Math.PI / 2; dome.position.x = sx * (len / 2 + 0.025); dome.scale.set(1, 0.35, 1); t.add(dome);
      for (let k = 0; k < 3; k++) { const pen = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 12), satin); pen.rotation.z = Math.PI / 2; pen.position.set(sx * (len / 2 + 0.05), (k - 1) * r * 0.5, 0); t.add(pen); }
    }
    t.position.set(x, y, z); return t;
  };
  g.add(tube(1.05, 0.085, -0.05, -0.05, 0.17), tube(1.05, 0.085, -0.05, -0.05, -0.17), tube(0.42, 0.07, 0.48, -0.06, 0));
  // Mounting rails between the hulls and the fairing.
  for (const x of [-0.45, 0.0, 0.4]) { const r = mesh(new THREE.BoxGeometry(0.04, 0.16, 0.55), satin); r.position.set(x, 0.04, 0); g.add(r); }

  // Eight ducted thrusters: four heave (vertical) at the corners, four surge/sway on the flanks.
  const thruster = (vertical: boolean) => {
    const t = new THREE.Group();
    const duct = mesh(new THREE.TorusGeometry(0.062, 0.016, 16, 64), black); t.add(duct);
    const shroud = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 48, 1, true), satin); shroud.rotation.x = Math.PI / 2; t.add(shroud);
    const hubM = mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.09, 24), alu); hubM.rotation.x = Math.PI / 2; t.add(hubM);
    const prop = new THREE.Group(); t.add(prop);
    for (let i = 0; i < 3; i++) { const b = mesh(new THREE.BoxGeometry(0.1, 0.012, 0.004), alu, false); b.rotation.set(0, 0, (i / 3) * Math.PI * 2); b.rotation.x = 0.4; prop.add(b); }
    if (vertical) t.rotation.x = Math.PI / 2;
    t.userData.prop = prop; return t;
  };
  const props: THREE.Group[] = [];
  for (const [x, z] of [[0.52, 0.42], [0.52, -0.42], [-0.62, 0.36], [-0.62, -0.36]]) { const t = thruster(true); t.position.set(x, 0.2, z); g.add(t); props.push(t.userData.prop); }
  for (const [x, z, ry] of [[-0.86, 0.2, Math.PI / 2], [-0.86, -0.2, Math.PI / 2], [0.1, 0.47, 0], [0.1, -0.47, 0]] as const) { const t = thruster(false); t.position.set(x, 0.1, z); t.rotation.y = ry; g.add(t); props.push(t.userData.prop); }

  // Marker dropper + gripper stub at the front underside.
  const grip = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.14, 24), alu); grip.position.set(0.7, -0.05, 0); g.add(grip);
  for (const s of [-1, 1]) { const f = mesh(new THREE.BoxGeometry(0.012, 0.08, 0.03), satin); f.position.set(0.7, -0.15, s * 0.025); f.rotation.x = s * 0.25; g.add(f); }

  return { group: g, spin: (t: number) => props.forEach((p, i) => (p.rotation.z = t * (14 + i))) };
}
