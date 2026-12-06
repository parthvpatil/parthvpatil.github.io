// A Vulcan-style stow arm, built only from what Amazon has shown in public: an industrial arm on a
// pedestal whose end-of-arm tool is a pair of belted paddles (the "hair straightener") with force
// sensing, stowing items into yellow fabric pod bins held shut by elastic bands. One studio setup is
// shared by the offline still (.mock/render-vulcan.ts) and the live stage, so the two line up.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const STILL = { w: 1600, h: 1100 };
const INK = 0x1d1d1f, ORANGE = 0xff5f00;
const H0 = 0.92, L1 = 0.72, L2 = 0.66, TOOL = 0.3; // shoulder height, link lengths, wrist to tool tip

export type VulcanArm = {
  root: THREE.Group;
  /** Place the tool tip at `tip` (world, metres) with tool pitch `phi` (0 = level, -PI/2 = pointing down). */
  reach(tip: THREE.Vector3, phi: number): void;
  /** Open the paddles, 0 = closed on an item, 1 = open. */
  grip(open: number): void;
  /** World position of the point between the paddles where a carried item sits. */
  holdPoint(out: THREE.Vector3): THREE.Vector3;
  /** Yaw of the arm turret (rad). */
  yaw(): number;
  rest: { tip: THREE.Vector3; phi: number };
};

const std = (c: number, r = 0.45, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };

export function buildVulcanArm(): VulcanArm {
  const white = std(0xf4f4f6, 0.35), grey = std(0xb9bcc3, 0.5, 0.2), dark = std(0x2a2b2f, 0.55, 0.1), orange = std(ORANGE, 0.4), steel = std(0xd0d3d8, 0.25, 0.8);
  const root = new THREE.Group(); root.name = 'vulcan-arm';
  // pedestal and floor plate
  root.add(mesh(new THREE.BoxGeometry(0.5, 0.02, 0.5).translate(0, 0.01, 0), grey));
  root.add(mesh(new THREE.BoxGeometry(0.32, 0.58, 0.32).translate(0, 0.31, 0), std(0xdfe1e5, 0.5)));
  for (const [x, z] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) root.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 12).translate(x, 0.03, z), steel));
  root.add(mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.1, 48).translate(0, 0.65, 0), white));
  root.add(mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.014, 48).translate(0, 0.705, 0), orange));
  // turret (J1)
  const turret = new THREE.Group(); turret.position.y = 0.71; root.add(turret);
  turret.add(mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.14, 40).translate(0, 0.07, 0), white));
  turret.add(mesh(new THREE.BoxGeometry(0.2, 0.16, 0.26).translate(0, 0.18, 0), white));
  // shoulder (J2)
  const sh = new THREE.Group(); sh.position.y = H0 - 0.71; turret.add(sh);
  const joint = (r: number, w: number) => { const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(r, r, w, 40).rotateX(Math.PI / 2), white));
    for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.008, 40).rotateX(Math.PI / 2).translate(0, 0, s * (w / 2 + 0.004)), dark));
    g.add(mesh(new THREE.TorusGeometry(r * 1.0, 0.007, 8, 48).translate(0, 0, w / 2 - 0.01), orange)); return g; };
  sh.add(joint(0.1, 0.24));
  const link = (len: number, r0: number, r1: number) => { const g = new THREE.Group();
    const shape = new THREE.Shape(); shape.moveTo(0, -r0); shape.lineTo(len, -r1); shape.absarc(len, 0, r1, -Math.PI / 2, Math.PI / 2, false); shape.lineTo(0, r0); shape.absarc(0, 0, r0, Math.PI / 2, Math.PI * 1.5, false);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 24 }).translate(0, 0, -0.065);
    g.add(mesh(geo, white));
    // a dark cable hose along the top of the link
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.05, r0 + 0.02, 0.05), new THREE.Vector3(len * 0.5, (r0 + r1) / 2 + 0.035, 0.05), new THREE.Vector3(len - 0.05, r1 + 0.02, 0.05)]);
    g.add(mesh(new THREE.TubeGeometry(curve, 24, 0.012, 8), dark)); return g; };
  sh.add(link(L1, 0.085, 0.065));
  const el = new THREE.Group(); el.position.x = L1; sh.add(el);
  el.add(joint(0.075, 0.2)); el.add(link(L2, 0.06, 0.045));
  const wr = new THREE.Group(); wr.position.x = L2; el.add(wr);
  wr.add(joint(0.05, 0.14));
  // end-of-arm tool: flange, force-sensor puck, then two belted paddles
  const tool = new THREE.Group(); wr.add(tool);
  tool.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 32).rotateZ(Math.PI / 2).translate(0.07, 0, 0), steel));
  tool.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 32).rotateZ(Math.PI / 2).translate(0.105, 0, 0), orange)); // force/torque sensor
  tool.add(mesh(new THREE.BoxGeometry(0.06, 0.13, 0.13).translate(0.15, 0, 0), dark));
  const belt = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d')!;
    g.fillStyle = '#2b2c30'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#3d3f45'; for (let i = 0; i < 256; i += 10) g.fillRect(i, 0, 4, 32); return c; })());
  belt.wrapS = THREE.RepeatWrapping; belt.colorSpace = THREE.SRGBColorSpace;
  const beltMat = new THREE.MeshStandardMaterial({ map: belt, roughness: 0.8 });
  const paddles = [-1, 1].map((s) => { const p = new THREE.Group();
    p.add(mesh(new THREE.BoxGeometry(TOOL - 0.17, 0.014, 0.12).translate((TOOL - 0.17) / 2 + 0.17, 0, 0), beltMat));
    p.add(mesh(new THREE.BoxGeometry(TOOL - 0.17, 0.006, 0.125).translate((TOOL - 0.17) / 2 + 0.17, s * 0.01, 0), grey));
    p.add(mesh(new THREE.BoxGeometry(0.012, 0.016, 0.13).translate(TOOL, 0, 0), orange));
    tool.add(p); return p; });
  const GAP0 = 0.034, GAP1 = 0.06;
  const grip = (o: number) => paddles.forEach((p, i) => (p.position.y = (i ? 1 : -1) * THREE.MathUtils.lerp(GAP0, GAP1, o)));
  grip(1);

  const B = new THREE.Vector3(), d = new THREE.Vector3(), w = new THREE.Vector3();
  const reach = (tip: THREE.Vector3, phi: number) => {
    root.getWorldPosition(B);
    d.copy(tip).sub(B); const r0 = Math.hypot(d.x, d.z), ux = d.x / (r0 || 1), uz = d.z / (r0 || 1);
    w.set(tip.x - TOOL * Math.cos(phi) * ux, tip.y - TOOL * Math.sin(phi), tip.z - TOOL * Math.cos(phi) * uz).sub(B);
    const r = Math.hypot(w.x, w.z), y = w.y - H0, D = Math.min(L1 + L2 - 1e-3, Math.max(0.05, Math.hypot(r, y)));
    const q2 = Math.acos(THREE.MathUtils.clamp((D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
    const q1 = Math.atan2(y, r) + Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
    turret.rotation.y = Math.atan2(-d.z, d.x); sh.rotation.z = q1; el.rotation.z = -q2; wr.rotation.z = phi - (q1 - q2);
  };
  const hold = new THREE.Vector3(TOOL - 0.06, 0, 0);
  const holdPoint = (out: THREE.Vector3) => { tool.updateWorldMatrix(true, false); return out.copy(hold).applyMatrix4(tool.matrixWorld); };
  const rest = { tip: new THREE.Vector3(0.62, 1.32, 0.18), phi: -0.35 };
  reach(rest.tip, rest.phi);
  return { root, reach, grip, holdPoint, yaw: () => turret.rotation.y, rest };
}

/** Studio for the arm alone: same lights and camera for the offline still and the live stage. */
export function vulcanStudio(renderer: THREE.WebGLRenderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.85;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2.5, 4, 3); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xdfe8ff, 1.3); rim.position.set(-3, 2.5, -2); scene.add(rim);
  const arm = buildVulcanArm(); scene.add(arm.root);
  const cam = new THREE.PerspectiveCamera(24, STILL.w / STILL.h, 0.05, 50);
  const home = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  arm.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(arm.root), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).length();
  home.target.copy(c); home.pos.set(c.x - 0.25 * s, c.y + 0.42 * s, c.z + 2.35 * s);
  cam.position.copy(home.pos); cam.lookAt(home.target);
  return { scene, cam, arm, home, ready: Promise.resolve(), render: () => renderer.render(scene, cam) };
}
