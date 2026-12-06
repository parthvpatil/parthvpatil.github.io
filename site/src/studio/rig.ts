// Test rigs for the three feature stages. Each rig is the bench a robot is tested on: obstacle blocks
// for the B1, a water tank with a gate for Matsya, a rack and floor tape for Vahan. A rig builds in
// with build(b), runs the robot's test with run(k, t), and returns live readouts for the HUD.
import * as THREE from 'three';
import type { B1 } from '../scenes/b1';
import type { VulcanArm } from './vulcan';

export type Rig = {
  group: THREE.Group;
  /** Wide shot: camera target and how far to pull back relative to the still's camera distance. */
  wide: { target: THREE.Vector3; pull: number; rise: number };
  build(b: number): void;
  run(k: number, t: number): string[];
};

const INK = 0x1d1d1f, ORANGE = 0xff5f00, Y = new THREE.Vector3(0, 1, 0);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = THREE.MathUtils.lerp;

/** Floor grid (0.25 m minor, 1 m major) that fades out radially, so it has no visible edge. */
export function floorGrid(cx: number, cz: number, radius: number) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uO: { value: 0 }, uC: { value: new THREE.Vector2(cx, cz) }, uR: { value: radius } },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      uniform float uO, uR; uniform vec2 uC; varying vec3 vW;
      float grid(vec2 p, float s) { vec2 c = p / s; vec2 g = abs(fract(c - 0.5) - 0.5) / fwidth(c); return 1.0 - min(min(g.x, g.y), 1.0); }
      void main() { vec2 p = vW.xz; float a = grid(p, 0.25) * 0.14 + grid(p, 1.0) * 0.32;
        a *= 1.0 - smoothstep(uR * 0.45, uR, length(p - uC)); gl_FragColor = vec4(vec3(0.11), a * uO); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.2, radius * 2.2).rotateX(-Math.PI / 2), mat);
  m.position.set(cx, 0.001, cz); m.renderOrder = -2; return m;
}
export function shadowFloor(cx: number, cz: number, size: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.13, depthWrite: false }));
  m.position.set(cx, 0, cz); m.receiveShadow = true; m.renderOrder = -1; return m;
}
export const edges = (geo: THREE.BufferGeometry, opacity = 0.75) => new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity }));
const solid = (geo: THREE.BufferGeometry, color: number, rough = 0.6) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough })); m.castShadow = m.receiveShadow = true; return m; };

/** A light grey test block with inked edges and an orange top band. Origin at its base. */
function testBlock(w: number, h: number, d: number) {
  const g = new THREE.Group(), geo = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  g.add(solid(geo, 0xf1f1f3), edges(geo));
  const band = solid(new THREE.BoxGeometry(w * 1.004, 0.02, d * 1.004).translate(0, h - 0.01, 0), ORANGE, 0.5); g.add(band);
  return g;
}
/** Flat floor tape strip from a to b (x/z), width w. */
function tape(ax: number, az: number, bx: number, bz: number, w = 0.03, color = ORANGE) {
  const len = Math.hypot(bx - ax, bz - az), m = new THREE.Mesh(new THREE.PlaneGeometry(len, w).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true }));
  m.position.set((ax + bx) / 2, 0.002, (az + bz) / 2); m.rotation.y = -Math.atan2(bz - az, bx - ax); return m;
}
/** Small mono label drawn on a canvas, as a camera-facing sprite. */
export function label(text: string, scale = 0.22) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d')!;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const draw = () => { g.clearRect(0, 0, 512, 96); g.font = '500 44px "JetBrains Mono", ui-monospace, monospace'; g.fillStyle = '#1d1d1f'; g.textBaseline = 'middle'; g.fillText(text, 8, 48); t.needsUpdate = true; };
  draw(); document.fonts?.ready.then(draw);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(scale * 5.33, scale, 1); return s;
}
/** Fade the radial floor grid(s) directly under `g`. */
const gridFade = (g: THREE.Object3D, o: number) => g.children.forEach((c) => { const u = ((c as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms; if (u?.uO) u.uO.value = o; });
const fadeAll = (root: THREE.Object3D, o: number) => root.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
  for (const m of mm ? ([] as THREE.Material[]).concat(mm) : []) { if (m instanceof THREE.ShadowMaterial || m instanceof THREE.ShaderMaterial || !m.visible) continue;
    m.transparent = true; m.opacity = (m.userData.o0 ??= m.opacity) * o; } });

// ---------------------------------------------------------------- B1: obstacle course
export function b1Rig(b1: B1, yaw: number): Rig {
  const group = new THREE.Group(), lane = new THREE.Group(); lane.rotation.y = yaw; group.add(lane);
  const BX = [0.95, 1.95, 2.95], BH = [0.12, 0.22, 0.12], BW = 0.26, BD = 0.72, END = 3.8, LEN = 3.8;
  const blocks = BX.map((x, i) => { const b = testBlock(BW, BH[i], BD); b.position.x = x; lane.add(b);
    const l = label(`H ${Math.round(BH[i] * 1000)}`, 0.07); l.position.set(x, BH[i] + 0.09, BD / 2 + 0.02); lane.add(l); return b; });
  const marks = new THREE.Group(); lane.add(marks);
  marks.add(tape(0, -0.5, 0, 0.5, 0.025), tape(END, -0.5, END, 0.5, 0.025), tape(-0.2, 0.5, END + 0.2, 0.5, 0.01, INK), tape(-0.2, -0.5, END + 0.2, -0.5, 0.01, INK));
  const s0 = label('START', 0.06); s0.position.set(0, 0.03, 0.62); const s1 = label('FINISH', 0.06); s1.position.set(END, 0.03, 0.62); marks.add(s0, s1);
  const dir = new THREE.Vector3(1, 0, 0).applyAxisAngle(Y, yaw), mid = dir.clone().multiplyScalar(LEN / 2);
  group.add(floorGrid(mid.x, mid.z, 3.4), shadowFloor(mid.x, mid.z, 9));

  const hop = (x: number) => { let y = 0; for (let i = 0; i < 3; i++) { const q = (x - BX[i]) / 0.55; if (Math.abs(q) < 1) y = Math.max(y, (1 - q * q) * (BH[i] + 0.3)); } return y; };
  const STAND: [number, number][] = [[0.75, -1.5], [0.55, -1.35], [0.75, -1.5], [0.75, -1.5]];
  return {
    group, wide: { target: mid.clone().setY(0.35), pull: 2.35, rise: 0.4 },
    build(b) {
      group.visible = b > 0.001;
      blocks.forEach((bl, i) => { const e = ss(b, 0.15 + i * 0.12, 0.45 + i * 0.12); bl.scale.set(1, Math.max(0.001, e), 1); });
      fadeAll(marks, ss(b, 0, 0.5));
      gridFade(group, ss(b, 0, 0.6));
    },
    run(k, t) {
      const x = END * ss(k, 0.02, 0.98), air = hop(x), gait = ss(k, 0, 0.04) * (1 - ss(k, 0.97, 1));
      const y = 0.55 + air * 0.95;
      b1.root.position.copy(dir).multiplyScalar(x).setY(y + Math.sin(x * 20) * 0.006 * gait);
      b1.root.rotation.set(0, yaw, Math.atan2(hop(x + 0.05) - hop(x - 0.05), 0.1) * 0.5);
      const tuck = Math.min(1, air * 2.5);
      b1.legs.forEach((l, i) => {
        const ph = (x * 1.6 + (i === 1 || i === 2 ? 0.5 : 0)) * Math.PI * 2, lift = Math.max(0, Math.cos(ph));
        const th = lerp(0.75 + Math.sin(ph) * 0.32 - lift * 0.25, l.front ? 0.35 : 1.25, tuck), ca = lerp(-1.5 - lift * 0.45, -2.3, tuck);
        l.thigh.rotation.y = lerp(STAND[i][0], th, gait); l.calf.rotation.y = lerp(STAND[i][1], ca, gait);
      });
      void t;
      const cleared = BX.filter((b) => x > b + BW / 2 + 0.3).length;
      return [`OBSTACLES ${cleared}/3`, `BODY Z ${y.toFixed(2)} m`, `TRAVEL ${x.toFixed(2)} m`];
    },
  };
}

// ---------------------------------------------------------------- Matsya: test tank and gate
export function matsyaRig(model: THREE.Object3D): Rig {
  const group = new THREE.Group(), SURF = -0.3, BOT = -1.75, TX = 2.4, TZ = 0.95, H = SURF - BOT;
  const tankGeo = new THREE.BoxGeometry(TX * 2, H + 0.25, TZ * 2).translate(0, BOT + (H + 0.25) / 2, 0);
  const frame = edges(tankGeo, 0.55); group.add(frame);
  const water = new THREE.Mesh(new THREE.BoxGeometry(TX * 2 - 0.02, 1, TZ * 2 - 0.02).translate(0, 0.5, 0),
    new THREE.MeshStandardMaterial({ color: 0x8fd3e8, transparent: true, opacity: 0.26, roughness: 0.15, depthWrite: false }));
  water.position.y = BOT; water.renderOrder = 3; group.add(water);
  const SN = 96, sGeo = new THREE.PlaneGeometry(TX * 2 - 0.02, TZ * 2 - 0.02, SN, 40).rotateX(-Math.PI / 2), base = (sGeo.attributes.position.array as Float32Array).slice();
  const surf = new THREE.Mesh(sGeo, new THREE.MeshStandardMaterial({ color: 0xc6ecf6, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.1, depthWrite: false }));
  surf.renderOrder = 4; group.add(surf);
  // RoboSub-style gate: two orange posts and a crossbar, plus a marker buoy on the return leg
  const gate = new THREE.Group(); gate.position.set(1.2, BOT, 0); group.add(gate);
  for (const z of [-0.5, 0.5]) { const p = solid(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 24).translate(0, 0.525, 0), ORANGE, 0.4); p.position.z = z; gate.add(p); }
  const bar = solid(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 24).rotateX(Math.PI / 2).translate(0, 1.05, 0), INK, 0.4); gate.add(bar);
  const buoy = solid(new THREE.SphereGeometry(0.09, 32, 16), 0xe11d48, 0.35); buoy.position.set(-0.7, BOT + 0.9, 0.55); group.add(buoy);
  const tether = solid(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 6).translate(0, 0.45, 0), INK); tether.position.set(-0.7, BOT, 0.55); group.add(tether);
  const gl = label('GATE', 0.07); gl.position.set(1.2, SURF + 0.12, 0.62); const tl = label('TANK 4.8 × 1.9 m', 0.07); tl.position.set(-TX + 0.6, SURF + 0.12, TZ); group.add(gl, tl);
  group.add(floorGrid(0, 0, 3.6)); group.children.at(-1)!.position.y = BOT + 0.001;
  const sh = shadowFloor(0, 0, 10); sh.position.y = BOT; group.add(sh);

  // bubble trail from the two surge thrusters, in model space
  const N = 220, bp = new Float32Array(N * 3), seed = new Float32Array(N).map(() => Math.random());
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  const bubbles = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0x5aa9c4, size: 0.014, transparent: true, opacity: 0.75, depthWrite: false }));
  model.add(bubbles);
  let splashAt = -1;
  return {
    group, wide: { target: new THREE.Vector3(0.6, -0.95, 0), pull: 2.7, rise: 0.25 },
    build(b) {
      group.visible = b > 0.001;
      water.scale.y = Math.max(0.001, H * ss(b, 0.2, 0.85)); surf.position.y = BOT + water.scale.y;
      (surf.material as THREE.Material).opacity = 0.45 * ss(b, 0.6, 0.9);
      (frame.material as THREE.Material).opacity = 0.55 * ss(b, 0, 0.3);
      gate.scale.y = Math.max(0.001, ss(b, 0.5, 0.9)); buoy.visible = tether.visible = b > 0.7; gl.visible = tl.visible = b > 0.8;
      gridFade(group, ss(b, 0, 0.6));
    },
    run(k, t) {
      // lower in, dive, through the gate, U-turn, back past the buoy, surface
      const dive = ss(k, 0.02, 0.16), out = ss(k, 0.16, 0.5), turn = ss(k, 0.5, 0.66), back = ss(k, 0.66, 0.88), up = ss(k, 0.88, 1);
      const x = out * 1.9 - back * 1.75 + Math.sin(turn * Math.PI) * 0.15, z = Math.sin(turn * Math.PI) * 0.35;
      const y = lerp(0, -1.05, dive) + up * 0.87 + Math.sin(t * 0.9) * 0.012;
      model.position.set(x, y, z); model.rotation.set(0, turn * Math.PI, (dive - dive * dive) * -0.5 + (up - up * up) * 0.5);
      // splash ring at the surface when the hull crosses it
      const wet = y < SURF + 0.1; if (wet && splashAt < 0 && k > 0.05) splashAt = t; if (!wet) splashAt = -1;
      const a = sGeo.attributes.position.array as Float32Array, since = splashAt < 0 ? 99 : t - splashAt;
      for (let i = 0; i < a.length; i += 3) { const dx = base[i] - x, dz = base[i + 2] - z, r = Math.hypot(dx, dz);
        let h = Math.sin(base[i] * 3 + t * 1.2) * 0.006 + Math.cos(base[i + 2] * 4 + t) * 0.005;
        if (since < 4) { const d = r - since * 0.8; h += Math.exp(-d * d * 18) * 0.05 * Math.exp(-since * 0.9); } a[i + 1] = h; }
      sGeo.attributes.position.needsUpdate = true; sGeo.computeVertexNormals();
      for (let i = 0; i < N; i++) { const side = i % 2 ? 1 : -1, life = (t * 0.7 + seed[i]) % 1;
        bp[i * 3] = -0.8 - life * 0.8; bp[i * 3 + 1] = -0.08 + life * 0.3 + Math.sin(seed[i] * 50 + t) * 0.02 * life; bp[i * 3 + 2] = side * 0.24 + Math.cos(seed[i] * 70) * 0.03 * life;
        if (!wet || model.position.y + bp[i * 3 + 1] > SURF) bp[i * 3 + 1] = -99; }
      bg.attributes.position.needsUpdate = true;
      const depth = Math.max(0, SURF - (y - 0.05));
      return [`DEPTH ${depth.toFixed(2)} m`, `HEADING ${Math.round((turn * 180 + 360) % 360)}°`, `GATE ${x > 1.3 || back > 0 ? 'PASSED' : 'AHEAD'}`];
    },
  };
}

// ---------------------------------------------------------------- Vahan: rack pick-up
export function vahanRig(model: THREE.Object3D): Rig {
  const group = new THREE.Group(), RX = 1.55, LX = 0.55, LZ = 0.38, UNDER = 0.39, DROP = 3.1;
  const rack = new THREE.Group(); rack.position.set(RX + 0.05, 0, 0); group.add(rack);
  const frameM = 0xd6d6db;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(0.04, 1.1, 0.04).translate(sx * LX, 0.55, sz * LZ); rack.add(solid(g, frameM, 0.4), edges(g, 0.5)); }
  for (const yy of [UNDER, 1.06]) { const g = new THREE.BoxGeometry(LX * 2 + 0.06, 0.03, LZ * 2 + 0.06).translate(0, yy + 0.015, 0); rack.add(solid(g, 0xf3f3f5, 0.5), edges(g, 0.6)); }
  for (const [x, c] of [[-0.27, 0xffffff], [0.27, 0xf2f2f4]] as const) { const g = new THREE.BoxGeometry(0.46, 0.28, 0.6).translate(x, 1.09 + 0.14, 0); rack.add(solid(g, c, 0.7), edges(g, 0.6));
    const tag = solid(new THREE.BoxGeometry(0.2, 0.06, 0.004).translate(x, 1.09 + 0.2, 0.302), ORANGE, 0.5); rack.add(tag); }
  const marks = new THREE.Group(); group.add(marks);
  const box = (cx: number, hw: number, hz: number, w = 0.03) => [tape(cx - hw, -hz, cx + hw, -hz, w), tape(cx - hw, hz, cx + hw, hz, w), tape(cx - hw, -hz, cx - hw, hz, w), tape(cx + hw, -hz, cx + hw, hz, w)];
  marks.add(...box(RX + 0.05, 0.7, 0.55), ...box(DROP + 0.05, 0.7, 0.55, 0.02), tape(0, 0, RX - 0.65, 0, 0.012, INK), tape(RX + 0.75, 0, DROP - 0.65, 0, 0.012, INK));
  const pl = label('PICK', 0.07); pl.position.set(RX + 0.05, 0.03, 0.72); const dl = label('DROP', 0.07); dl.position.set(DROP + 0.05, 0.03, 0.72); marks.add(pl, dl);
  group.add(floorGrid(RX, 0, 3.4), shadowFloor(RX, 0, 10));

  const get = (n: string) => model.getObjectByName(n);
  const lifts = ['turntable', 'insert', 'bearing'].map(get).filter(Boolean) as THREE.Object3D[], spins = ['turntable', 'insert'].map(get).filter(Boolean) as THREE.Object3D[];
  const ly0 = lifts.map((o) => o.position.y), sq0 = spins.map((o) => o.quaternion.clone());
  const wheels = ['wheel-1', 'hub-1', 'wheel1', 'hub1'].map(get).filter(Boolean) as THREE.Object3D[], wq0 = wheels.map((o) => o.quaternion.clone());
  const TT_TOP = 0.377, q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  return {
    group, wide: { target: new THREE.Vector3(RX + 0.5, 0.45, 0), pull: 2.4, rise: 0.35 },
    build(b) {
      group.visible = b > 0.001;
      const d = ss(b, 0.1, 0.75); rack.position.y = (1 - d) * 1.6 + Math.sin(d * Math.PI) * 0.04 * (1 - d); fadeAll(rack, ss(b, 0.05, 0.4));
      fadeAll(marks, ss(b, 0.4, 0.9));
      gridFade(group, ss(b, 0, 0.6));
    },
    run(k) {
      const drive = ss(k, 0.02, 0.34), up = ss(k, 0.38, 0.5), turn = ss(k, 0.53, 0.68), carry = ss(k, 0.72, 0.98);
      const x = drive * RX + carry * (DROP - RX); model.position.x = x;
      lifts.forEach((o, i) => (o.position.y = ly0[i] + up * 0.06));
      spins.forEach((o, i) => o.quaternion.copy(q.setFromAxisAngle(Y, turn * Math.PI / 2)).multiply(sq0[i]));
      wheels.forEach((o, i) => o.quaternion.copy(q.setFromAxisAngle(Z, -x / 0.075)).multiply(wq0[i]));
      const raised = Math.max(0, TT_TOP + up * 0.06 - UNDER);
      if (k > 0.36) { rack.position.set(x + 0.05, raised, 0); rack.rotation.y = turn * Math.PI / 2; } else { rack.position.set(RX + 0.05, rack.position.y, 0); rack.rotation.y = 0; }
      const kg = raised > 0.005 ? 500 : 0;
      return [`LIFT ${Math.round(up * 60)} mm`, `PAYLOAD ${kg} kg`, `TRAVEL ${x.toFixed(2)} m`];
    },
  };
}

// ---------------------------------------------------------------- Vulcan: pick from a tote, stow into a fabric pod
// Public details only: yellow fabric bins with elastic bands across the opening, a tote of mixed
// items, and contact force read from the tool while the paddles push an item past the bands.
export function vulcanRig(arm: VulcanArm): Rig {
  const group = new THREE.Group(), FACE = 0.8, DEPTH = 0.42, ROWS = 4, COLS = 3, BH = 0.34, BW = 0.31, Y0 = 0.45;
  const pod = new THREE.Group(), ROT = 0.72; pod.rotation.y = ROT; group.add(pod); pod.updateMatrixWorld(true); // pod turned so its bin openings face the camera
  const fabric = new THREE.MeshStandardMaterial({ color: 0xf2c11d, roughness: 0.95, side: THREE.DoubleSide }), hidden = new THREE.MeshBasicMaterial({ visible: false });
  const legGeo = new THREE.BoxGeometry(DEPTH, Y0 - 0.06, COLS * BW + 0.04).translate(FACE + DEPTH / 2, (Y0 - 0.06) / 2, 0);
  pod.add(solid(legGeo, 0x3a3b40, 0.6), edges(legGeo, 0.4));
  const binY = (r: number) => Y0 + r * BH + BH / 2, binZ = (c: number) => (c - (COLS - 1) / 2) * BW;
  const rows: THREE.Group[] = [];
  for (let r = 0; r < ROWS; r++) { const row = new THREE.Group(); row.position.y = binY(r); pod.add(row); rows.push(row);
    for (let c = 0; c < COLS; c++) { const g = new THREE.BoxGeometry(DEPTH, BH - 0.012, BW - 0.012).translate(FACE + DEPTH / 2, 0, binZ(c));
      const bin = new THREE.Mesh(g, [fabric, hidden, fabric, fabric, fabric, fabric]); bin.castShadow = bin.receiveShadow = true; row.add(bin, edges(g, 0.22)); } }
  const podLabel = label('POD · 4 × 3 FABRIC BINS', 0.07); podLabel.position.set(FACE + 0.1, Y0 + ROWS * BH + 0.12, COLS * BW / 2); pod.add(podLabel);
  // elastic bands: two per bin; each band is two straps that meet where the item pushes through
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x1f2024, roughness: 0.7 });
  type Band = { a: THREE.Mesh; b: THREE.Mesh; y: number; z: number };
  const bands: Band[][] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const set: Band[] = [];
    for (const dy of [-0.065, 0.065]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 1), bandMat), b = a.clone(); rows[r].add(a, b); set.push({ a, b, y: dy, z: binZ(c) }); }
    bands.push(set); }
  const strap = (m: THREE.Mesh, x0: number, z0: number, x1: number, z1: number, y: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0); m.scale.set(1, 1, len); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.rotation.set(0, Math.atan2(x1 - x0, z1 - z0), 0); };
  const pushBand = (bd: Band, push: number, at: number) => { const half = BW / 2 - 0.01, zc = THREE.MathUtils.clamp(at, bd.z - half + 0.02, bd.z + half - 0.02);
    strap(bd.a, FACE - 0.004, bd.z - half, FACE - 0.004 + push, zc, bd.y); strap(bd.b, FACE - 0.004 + push, zc, FACE - 0.004, bd.z + half, bd.y); };
  bands.forEach((s) => s.forEach((bd) => pushBand(bd, 0, bd.z)));

  // tote on a small table to the arm's left
  const TX = -0.42, TZ = 0.58, TY = 0.5, cell = new THREE.Group(); group.add(cell);
  const top = new THREE.BoxGeometry(0.62, 0.03, 0.5).translate(TX, TY - 0.015, TZ); cell.add(solid(top, 0xe3e4e8, 0.5), edges(top, 0.5));
  for (const [dx, dz] of [[-0.28, -0.22], [0.28, -0.22], [-0.28, 0.22], [0.28, 0.22]]) cell.add(solid(new THREE.BoxGeometry(0.03, TY - 0.03, 0.03).translate(TX + dx, (TY - 0.03) / 2, TZ + dz), 0xc4c6cc, 0.5));
  const toteGeo = new THREE.BoxGeometry(0.5, 0.18, 0.38), tote = new THREE.Group(); tote.position.set(TX, TY, TZ); cell.add(tote);
  for (const [w, h, d, x, y, z] of [[0.5, 0.012, 0.38, 0, 0.006, 0], [0.5, 0.18, 0.012, 0, 0.09, -0.184], [0.5, 0.18, 0.012, 0, 0.09, 0.184], [0.012, 0.18, 0.38, -0.244, 0.09, 0], [0.012, 0.18, 0.38, 0.244, 0.09, 0]])
    tote.add(solid(new THREE.BoxGeometry(w, h, d).translate(x, y, z), 0x5d7f99, 0.6));
  tote.add(edges(toteGeo.translate(0, 0.09, 0), 0.5));
  const tl = label('TOTE', 0.06); tl.position.set(TX - 0.2, TY + 0.26, TZ + 0.2); cell.add(tl);
  // items: three in the tote, each stowed into its own bin
  const ITEMS = [{ s: [0.13, 0.07, 0.1], c: 0xc9a46c, bin: [2, 0] }, { s: [0.11, 0.06, 0.12], c: 0xf7f4ee, bin: [1, 1] }, { s: [0.14, 0.05, 0.09], c: 0xe9e2f0, bin: [2, 2] }] as const;
  const items = ITEMS.map((it, i) => { const g = new THREE.Group(), geo = new THREE.BoxGeometry(...it.s); g.add(solid(geo, it.c, 0.7), edges(geo, 0.6));
    if (i === 1) g.add(solid(new THREE.BoxGeometry(it.s[0] * 0.5, 0.002, it.s[2] * 0.3).translate(0, it.s[1] / 2 + 0.001, 0), ORANGE, 0.5));
    group.add(g); return g; });
  const inTote = ITEMS.map((it, i) => new THREE.Vector3(TX - 0.13 + i * 0.13, TY + 0.012 + it.s[1] / 2, TZ + (i % 2 ? 0.07 : -0.06)));
  const inBin = ITEMS.map((it) => pod.localToWorld(new THREE.Vector3(FACE + 0.2, binY(it.bin[0]) - BH / 2 + 0.008 + it.s[1] / 2, binZ(it.bin[1]))));
  const marks = new THREE.Group(), keep = new THREE.Group(); group.add(marks); keep.rotation.y = ROT; marks.add(keep);
  keep.add(tape(FACE - 0.25, -0.6, FACE - 0.25, 0.6, 0.02)); marks.add(tape(-0.35, -0.35, -0.35, 0.35, 0.012, INK), tape(0.35, -0.35, 0.35, 0.35, 0.012, INK), tape(-0.35, -0.35, 0.35, -0.35, 0.012, INK), tape(-0.35, 0.35, 0.35, 0.35, 0.012, INK));
  const kz = label('KEEP-OUT', 0.055); kz.position.set(FACE - 0.25, 0.03, -0.7); keep.add(kz);
  group.add(floorGrid(0.3, -0.1, 3.2), shadowFloor(0.3, -0.1, 9));

  const tip = new THREE.Vector3(), hp = new THREE.Vector3();
  type WP = [number, THREE.Vector3, number, number]; // k, tip, pitch, grip open
  const DOWN = -Math.PI / 2;
  const plan = (i: number): WP[] => { const p = inTote[i], q = new THREE.Vector3(FACE, binY(ITEMS[i].bin[0]) - BH / 2 + 0.008 + ITEMS[i].s[1] / 2, binZ(ITEMS[i].bin[1])), above = p.clone().setY(TY + 0.42), grab = p.clone().setY(p.y + 0.04);
    const before = pod.localToWorld(new THREE.Vector3(FACE - 0.22, q.y + 0.02, q.z)), inside = pod.localToWorld(new THREE.Vector3(FACE + 0.3, q.y + 0.02, q.z));
    return [[0, arm.rest.tip, arm.rest.phi, 1], [0.13, above, DOWN, 1], [0.22, grab, DOWN, 1], [0.27, grab, DOWN, 0], [0.36, above, DOWN, 0], [0.55, before, 0, 0], [0.7, inside, 0, 0], [0.74, inside, 0, 1], [0.86, before, 0, 1], [1, arm.rest.tip, arm.rest.phi, 1]]; };
  const plans = ITEMS.map((_, i) => plan(i));
  const NT = ITEMS.length;
  return {
    group, wide: { target: new THREE.Vector3(0.3, 0.95, -0.2), pull: 1.3, rise: 0.2 },
    build(b) {
      group.visible = b > 0.001;
      rows.forEach((row, r) => { const e = ss(b, 0.1 + r * 0.1, 0.4 + r * 0.1); row.scale.set(1, Math.max(0.001, e), 1); });
      fadeAll(pod, ss(b, 0, 0.3)); podLabel.visible = b > 0.85;
      cell.position.y = (1 - ss(b, 0.3, 0.75)) * 1.2; fadeAll(cell, ss(b, 0.3, 0.6));
      items.forEach((it, i) => { it.position.copy(inTote[i]).setY(inTote[i].y + cell.position.y); it.rotation.set(0, 0, 0); it.visible = b > 0.5; });
      fadeAll(marks, ss(b, 0.5, 0.9)); gridFade(group, ss(b, 0, 0.6));
    },
    run(k) {
      const u = Math.min(NT - 1e-6, k * NT), n = Math.floor(u), f = k >= 1 ? 1 : u - n, P = plans[n];
      let j = 0; while (j < P.length - 2 && f > P[j + 1][0]) j++;
      const [k0, p0, f0, g0] = P[j], [k1, p1, f1, g1] = P[j + 1], e = ss(f, k0, k1);
      tip.lerpVectors(p0, p1, e); const phi = lerp(f0, f1, e); arm.reach(tip, phi); arm.grip(lerp(g0, g1, e));
      // items: stowed ones sit in their bins, the current one follows the paddles between grab and release
      items.forEach((it, i) => {
        if (k <= 0) { it.position.copy(inTote[i]); it.rotation.set(0, 0, 0); return; }
        const held = i === n && f > 0.25 && f < 0.72, stowed = i < n || (i === n && f >= 0.72) || k >= 1;
        if (held) { arm.holdPoint(hp); it.position.copy(hp); it.rotation.set(0, arm.yaw(), phi); }
        else if (stowed) { it.position.copy(inBin[i]); it.rotation.set(0, ROT, 0); }
        else { it.position.copy(inTote[i]); it.rotation.set(0, 0, 0); }
      });
      // contact: the item meets the bands at the face, then slides in against them
      arm.holdPoint(hp); pod.worldToLocal(hp); const depth = hp.x - (FACE - 0.07), inBinNow = f > 0.5 && f < 0.88;
      const push = inBinNow ? THREE.MathUtils.clamp(depth, 0, 0.14) : 0;
      const [r, c] = ITEMS[n].bin; bands.forEach((s, bi) => s.forEach((bd) => pushBand(bd, bi === r * COLS + c ? push * (f < 0.74 ? 1 : 1 - ss(f, 0.74, 0.8)) : 0, hp.z)));
      const force = inBinNow && f < 0.74 ? 1.2 + push * 42 + ss(f, 0.64, 0.7) * 2.4 : f > 0.25 && f < 0.36 ? 0.8 + ss(f, 0.25, 0.3) * 1.1 : 0.2;
      const count = k >= 1 ? NT : n + (f >= 0.72 ? 1 : 0);
      return [`CONTACT ${force.toFixed(1)} N`, `STOWED ${count}/${NT}`, `BIN ${r + 1}${'ABC'[c]}`];
    },
  };
}
