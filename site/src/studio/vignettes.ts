// Four small live scenes flanking the hero headline, one per robot, each running a short test on a
// loop: the B1 hops a block on a treadmill, Matsya holds depth in a tank, Vahan lifts and turns a
// rack, and a Vulcan-style arm stows items into a fabric pod. All four share one WebGL renderer: the
// canvas covers the hero and each scene is drawn into the rectangle of its placeholder element.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { buildB1 } from '../scenes/b1';
import { edges, floorGrid } from './rig';

type Vig = { scene: THREE.Scene; cam: THREE.PerspectiveCamera; el: HTMLElement; update: (t: number) => void; readout?: (t: number) => string };
const INK = 0x1d1d1f, ORANGE = 0xff5f00, WHITE = 0xfbfbfc;
const mat = (c: number, r = 0.6, x: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...x });
const ss = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Blender's acrylic panels export with transmission, which makes three.js render the whole scene a
 * second time into a full-canvas buffer every frame. Plain alpha looks the same at this size. */
export function noTransmission(root: THREE.Object3D) {
  root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
    if (m && (m as THREE.MeshPhysicalMaterial).transmission > 0) { m.opacity = 1 - m.transmission * 0.6; m.transmission = 0; m.transparent = true; m.depthWrite = false; } });
  return root;
}

let blobTex: THREE.Texture | null = null;
/** Soft contact shadow under a robot. */
function blob(w: number, d: number) {
  if (!blobTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); blobTex = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); m.position.y = 0.002; return m;
}
function base(env: THREE.Texture, gridR: number, gx = 0, gz = 0) {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.7;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6e6ea, 1.0));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2, 4, 3); scene.add(key);
  const grid = floorGrid(gx, gz, gridR); (grid.material as THREE.ShaderMaterial).uniforms.uO.value = 0.9; scene.add(grid);
  return scene;
}
const camAt = (pos: [number, number, number], tgt: [number, number, number], fov = 30) => { const c = new THREE.PerspectiveCamera(fov, 1.2, 0.02, 30); c.position.set(...pos); c.lookAt(...tgt); c.userData.tgt = new THREE.Vector3(...tgt); return c; };

// ---------------- B1 on a treadmill: blocks slide under, the dog hops each one ----------------
function b1Vig(env: THREE.Texture, el: HTMLElement): Vig {
  const scene = base(env, 1.6), b1 = buildB1(); scene.add(b1.root, blob(1.3, 0.6));
  const belt = new THREE.BoxGeometry(2.8, 0.02, 0.62).translate(0, 0.01, 0); scene.add(new THREE.Mesh(belt, mat(0xeeeef1, 0.8)), edges(belt, 0.4));
  for (const z of [-0.31, 0.31]) { const s = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.022, 0.015).translate(0, 0.011, z), mat(ORANGE, 0.5)); scene.add(s); }
  const blocks = [0, 1].map(() => { const g = new THREE.BoxGeometry(0.22, 0.14, 0.5).translate(0, 0.07 + 0.02, 0), grp = new THREE.Group();
    grp.add(new THREE.Mesh(g, mat(WHITE, 0.6, { transparent: true })), edges(g, 0.7)); scene.add(grp); return grp; });
  const P = 3.2; // seconds per block
  return { scene, el, cam: camAt([1.6, 1.2, 2.8], [0, 0.4, 0], 30), update(t) {
    let air = 0;
    blocks.forEach((b, i) => { const x = 1.4 - (((t / P + i * 0.5) % 1) * 2.8); b.position.x = x;
      const o = ss(1.4 - Math.abs(x), 0, 0.35); b.children.forEach((c) => (((c as THREE.Mesh).material as THREE.Material).opacity = o));
      const q = x / 0.42; if (Math.abs(q) < 1) air = Math.max(air, (1 - q * q) * 0.34); });
    b1.root.position.set(0, 0.55 + air * 0.95, 0); b1.root.rotation.z = 0;
    const tuck = Math.min(1, air * 3);
    b1.legs.forEach((l, i) => { const ph = t * 7 + (i === 1 || i === 2 ? Math.PI : 0), lift = Math.max(0, Math.cos(ph));
      l.thigh.rotation.y = THREE.MathUtils.lerp(0.75 + Math.sin(ph) * 0.3 - lift * 0.22, l.front ? 0.35 : 1.25, tuck);
      l.calf.rotation.y = THREE.MathUtils.lerp(-1.5 - lift * 0.45, -2.3, tuck); });
  }, readout: () => 'GAIT 2.4 Hz' };
}

// ---------------- Matsya holding depth in a small tank, with bubbles ----------------
function matsyaVig(env: THREE.Texture, el: HTMLElement): Vig {
  const scene = base(env, 2.2, 0, 0), H = 0.9, top = 0.95, sub = new THREE.Group(); scene.add(sub);
  gltf.loadAsync('/studio/models/matsya.glb').then((g) => sub.add(noTransmission(g.scene)));
  const tank = new THREE.BoxGeometry(2.2, H, 1.0).translate(0, top - H / 2, 0); scene.add(edges(tank, 0.45));
  const water = new THREE.Mesh(new THREE.BoxGeometry(2.18, H - 0.1, 0.98).translate(0, top - H / 2 - 0.05, 0), mat(0x9fd8ea, 0.15, { transparent: true, opacity: 0.25, depthWrite: false })); water.renderOrder = 3; scene.add(water);
  const N = 70, bp = new Float32Array(N * 3), seed = new Float32Array(N).map(() => Math.random()), bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  scene.add(new THREE.Points(bg, new THREE.PointsMaterial({ color: 0x5aa9c4, size: 0.02, transparent: true, opacity: 0.8, depthWrite: false })));
  scene.add(blob(1.6, 0.7));
  return { scene, el, cam: camAt([1.7, 1.45, 2.9], [0, 0.45, 0], 30), update(t) {
    const y = 0.48 + Math.sin(t * 0.9) * 0.05; sub.position.set(Math.sin(t * 0.35) * 0.18, y, 0); sub.rotation.set(Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.3) * 0.35, Math.sin(t * 0.8) * 0.03);
    sub.scale.setScalar(0.62);
    for (let i = 0; i < N; i++) { const life = (t * 0.5 + seed[i]) % 1, side = i % 2 ? 1 : -1, yaw = sub.rotation.y;
      const lx = -0.5 - life * 0.25, lz = side * 0.15; bp[i * 3] = sub.position.x + lx * Math.cos(yaw) + lz * Math.sin(yaw);
      bp[i * 3 + 1] = Math.min(top - 0.08, y - 0.05 + life * 0.45 + Math.sin(seed[i] * 40 + t) * 0.01); bp[i * 3 + 2] = -lx * Math.sin(yaw) + lz * Math.cos(yaw); }
    bg.attributes.position.needsUpdate = true;
  }, readout: (t) => `DEPTH ${(0.47 - Math.sin(t * 0.9) * 0.05).toFixed(2)} m` };
}

// ---------------- Vahan: drive under, lift, half turn, lower, back out ----------------
function vahanVig(env: THREE.Texture, el: HTMLElement): Vig {
  const scene = base(env, 1.6), robot = new THREE.Group(), rack = new THREE.Group(); scene.add(robot, rack, blob(1.2, 0.9));
  const LX = 0.42, LZ = 0.32, UNDER = 0.39;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(0.03, 0.75, 0.03).translate(sx * LX, 0.375, sz * LZ); rack.add(new THREE.Mesh(g, mat(0xdcdce0, 0.4)), edges(g, 0.5)); }
  for (const y of [UNDER, 0.72]) { const g = new THREE.BoxGeometry(LX * 2 + 0.05, 0.025, LZ * 2 + 0.05).translate(0, y, 0); rack.add(new THREE.Mesh(g, mat(0xf3f3f5, 0.5)), edges(g, 0.6)); }
  const tote = new THREE.BoxGeometry(0.5, 0.18, 0.4).translate(0, 0.825, 0); rack.add(new THREE.Mesh(tote, mat(WHITE, 0.7)), edges(tote, 0.6));
  rack.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.004).translate(0, 0.85, 0.201), mat(ORANGE, 0.5)));
  let parts: { lift: THREE.Object3D[]; y0: number[]; spin: THREE.Object3D[]; q0: THREE.Quaternion[] } | null = null;
  gltf.loadAsync('/studio/models/vahan.glb').then((g) => { robot.add(noTransmission(g.scene));
    const lift = ['turntable', 'insert', 'bearing'].map((n) => g.scene.getObjectByName(n)!).filter(Boolean), spin = ['turntable', 'insert'].map((n) => g.scene.getObjectByName(n)!).filter(Boolean);
    parts = { lift, y0: lift.map((o) => o.position.y), spin, q0: spin.map((o) => o.quaternion.clone()) }; });
  const Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), P = 7;
  return { scene, el, cam: camAt([1.9, 1.4, 2.4], [-0.1, 0.42, 0], 30), update(t) {
    const k = (t % P) / P, inn = ss(k, 0.0, 0.22), up = ss(k, 0.26, 0.36) - ss(k, 0.66, 0.76), turn = ss(k, 0.38, 0.62), out = ss(k, 0.8, 1);
    robot.position.x = -1.1 + inn * 1.1 - out * 1.1;
    if (parts) { parts.lift.forEach((o, i) => (o.position.y = parts!.y0[i] + up * 0.06)); parts.spin.forEach((o, i) => o.quaternion.copy(q.setFromAxisAngle(Y, turn * Math.PI)).multiply(parts!.q0[i])); }
    // a half turn: the rack looks the same after 180 degrees, so the loop restarts seamlessly
    rack.position.y = Math.max(0, 0.377 + up * 0.06 - UNDER); rack.rotation.y = turn * Math.PI;
  }, readout: (t) => { const k = (t % 7) / 7; return `LIFT ${Math.round((ss(k, 0.26, 0.36) - ss(k, 0.66, 0.76)) * 60)} mm`; } };
}

// ---------------- Vulcan-style stow: an arm moves items from a tote into a fabric pod ----------------
function vulcanVig(env: THREE.Texture, el: HTMLElement): Vig {
  const scene = base(env, 1.6, 0.1, 0), arm = new THREE.Group(); scene.add(arm);
  const white = mat(WHITE, 0.45), ring = mat(ORANGE, 0.4), dark = mat(INK, 0.5);
  // pod: 3x3 fabric bins with elastic bands across each opening, facing -x
  const pod = new THREE.Group(); pod.position.set(0.62, 0, 0); scene.add(pod);
  const frame = new THREE.BoxGeometry(0.36, 1.2, 0.84).translate(0, 0.6, 0); pod.add(edges(frame, 0.6));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const y = 0.28 + r * 0.32, z = -0.27 + c * 0.27;
    const bin = new THREE.BoxGeometry(0.34, 0.3, 0.25).translate(0, y, z); pod.add(new THREE.Mesh(bin, mat(0xf2f2f4, 0.9)), edges(bin, 0.35));
    for (const dy of [-0.03, 0.03]) pod.add(new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.24).translate(-0.172, y + dy, z), dark)); }
  const tote = new THREE.Group(); tote.position.set(-0.62, 0, 0.32); scene.add(tote);
  const tg = new THREE.BoxGeometry(0.36, 0.2, 0.3).translate(0, 0.1, 0); tote.add(new THREE.Mesh(tg, mat(0xe9e9ec, 0.7)), edges(tg, 0.5));
  // arm: base, shoulder, two links, wrist, paddle (planar 2-link IK + base yaw)
  const B = new THREE.Vector3(-0.15, 0, -0.35), H0 = 0.32, L1 = 0.48, L2 = 0.44, TOOL = 0.12;
  arm.position.copy(B);
  const bg = new THREE.CylinderGeometry(0.12, 0.14, 0.1, 40).translate(0, 0.05, 0); arm.add(new THREE.Mesh(bg, white), edges(bg, 0.5));
  const yaw = new THREE.Group(); arm.add(yaw);
  const col = new THREE.CylinderGeometry(0.07, 0.08, H0 - 0.1, 32).translate(0, 0.1 + (H0 - 0.1) / 2, 0); yaw.add(new THREE.Mesh(col, white), edges(col, 0.35));
  const sh = new THREE.Group(); sh.position.y = H0; yaw.add(sh);
  const jr = (r: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.11, 32).rotateX(Math.PI / 2), ring); return m; };
  sh.add(jr(0.065));
  const l1 = new THREE.BoxGeometry(L1, 0.07, 0.07).translate(L1 / 2, 0, 0); sh.add(new THREE.Mesh(l1, white), edges(l1, 0.45));
  const el2 = new THREE.Group(); el2.position.x = L1; sh.add(el2); el2.add(jr(0.055));
  const l2 = new THREE.BoxGeometry(L2, 0.06, 0.06).translate(L2 / 2, 0, 0); el2.add(new THREE.Mesh(l2, white), edges(l2, 0.45));
  const wr = new THREE.Group(); wr.position.x = L2; el2.add(wr); wr.add(jr(0.04));
  const paddle = new THREE.BoxGeometry(TOOL + 0.04, 0.012, 0.16).translate(TOOL / 2 + 0.02, -0.03, 0); wr.add(new THREE.Mesh(paddle, mat(INK, 0.4)));
  const item = new THREE.Group(); const ig = new THREE.BoxGeometry(0.1, 0.06, 0.12).translate(0, 0.03, 0); item.add(new THREE.Mesh(ig, mat(0xf7f3ec, 0.7)), edges(ig, 0.6));
  item.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.002, 0.03).translate(0, 0.061, 0), ring)); scene.add(item);
  const ik = (T: THREE.Vector3) => { // wrist target T in world space
    const d = T.clone().sub(B), r = Math.hypot(d.x, d.z), y = d.y - H0, D = Math.min(L1 + L2 - 1e-3, Math.hypot(r, y));
    const c2 = (D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2), q2 = Math.acos(Math.max(-1, Math.min(1, c2)));
    const q1 = Math.atan2(y, r) + Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
    yaw.rotation.y = Math.atan2(-d.z, d.x); sh.rotation.z = q1; el2.rotation.z = -q2; wr.rotation.z = -(q1 - q2); };
  const bin = new THREE.Vector3(0.62 - 0.17, 0.6 + 0.02, 0); // middle bin opening (world)
  const W = { rest: new THREE.Vector3(0.05, 0.75, 0.05), overTote: new THREE.Vector3(-0.62, 0.55, 0.32), pick: new THREE.Vector3(-0.62, 0.3, 0.32), before: bin.clone().add(new THREE.Vector3(-0.3, 0.03, 0)), inside: bin.clone().add(new THREE.Vector3(0.02, 0.03, 0)) };
  const path: [number, THREE.Vector3][] = [[0, W.rest], [0.12, W.overTote], [0.22, W.pick], [0.32, W.overTote], [0.52, W.before], [0.64, W.inside], [0.74, W.before], [0.9, W.rest], [1, W.rest]];
  const P = 6.5, tgt = new THREE.Vector3(), tool = new THREE.Vector3();
  const dirTo = (p: THREE.Vector3) => { const d = p.clone().sub(B); d.y = 0; return d.normalize(); };
  return { scene, el, cam: camAt([1.4, 1.5, 2.8], [0.05, 0.55, 0], 30), update(t) {
    const k = (t % P) / P; let i = 0; while (i < path.length - 2 && k > path[i + 1][0]) i++;
    const [k0, a] = path[i], [k1, b] = path[i + 1], e = ss(k, k0, k1); tgt.lerpVectors(a, b, e);
    ik(tgt.clone().sub(dirTo(tgt).multiplyScalar(TOOL)));
    wr.getWorldPosition(tool); tool.add(dirTo(tgt).multiplyScalar(TOOL * 0.6)); tool.y -= 0.03;
    const carried = k > 0.22 && k < 0.64, stowed = k >= 0.64 && k < 0.95;
    item.visible = k < 0.95; item.position.copy(carried ? tool : stowed ? W.inside.clone().add(new THREE.Vector3(0.1, -0.06, 0)) : new THREE.Vector3(-0.62, 0.2, 0.32));
    item.rotation.y = carried || stowed ? yaw.rotation.y : 0;
  }, readout: (t) => { const k = (t % 6.5) / 6.5; return k < 0.22 ? 'PICK' : k < 0.64 ? 'MOVE' : k < 0.74 ? 'STOW' : 'RETRACT'; } };
}

/** Fades each tile's edges to white so a scene never shows a hard rectangular border. */
function edgeFade() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main() { vec2 d = min(vUv, 1.0 - vUv); float e = smoothstep(0.0, 0.16, d.x) * smoothstep(0.0, 0.2, d.y); gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0 - e); }' });
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); return s;
}

export function heroVignettes(canvas: HTMLCanvasElement, host: HTMLElement) {
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setClearColor(0, 0); renderer.setScissorTest(true); renderer.autoClear = false;
  const fade = edgeFade(), fadeCam = new THREE.Camera();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const el = (k: string) => host.querySelector<HTMLElement>(`[data-vig="${k}"] .vig-view`)!;
  const vigs: Vig[] = [matsyaVig(env, el('matsya')), b1Vig(env, el('b1')), vahanVig(env, el('vahan')), vulcanVig(env, el('vulcan'))];
  const reads = vigs.map((v) => v.el.parentElement!.querySelector<HTMLElement>('.vig-read'));
  let visible = true, raf = 0, last = 0, drawn = -1e9;
  const frame = (ms: number) => {
    raf = 0;
    if (ms - drawn < 30) { if (visible && !REDUCE) raf = requestAnimationFrame(frame); return; } // small tiles: 30 fps is plenty
    drawn = ms; const t = REDUCE ? 1.5 : ms / 1000, W = canvas.clientWidth, H = canvas.clientHeight;
    if (renderer.domElement.width !== Math.round(W * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(H * renderer.getPixelRatio())) renderer.setSize(W, H, false);
    const cr = canvas.getBoundingClientRect();
    renderer.setScissor(0, 0, W, H); renderer.clear();
    vigs.forEach((v, i) => {
      const r = v.el.getBoundingClientRect(); if (r.width < 4 || r.bottom < cr.top || r.top > cr.bottom) return;
      const x = r.left - cr.left, y = cr.bottom - r.bottom; renderer.setViewport(x, y, r.width, r.height); renderer.setScissor(x, y, r.width, r.height);
      v.cam.aspect = r.width / r.height; v.cam.updateProjectionMatrix(); v.update(t); renderer.render(v.scene, v.cam); renderer.render(fade, fadeCam);
      if (reads[i] && v.readout && ms - last > 200) reads[i]!.textContent = v.readout(t);
    });
    if (ms - last > 200) last = ms;
    if (visible && !REDUCE) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(host);
  raf = requestAnimationFrame(frame);
}
