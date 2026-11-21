// Hero scene: a live 3D lecture hall in the page's palette (white, light grey, ink edges, one orange
// accent), rebuilt from Parth's real lecture photo. The camera reproduces the photo's viewpoint, and
// the key objects (presenter, board, instructor desk, back wall, rows) are placed by casting rays
// through their pixel positions in the photo, so the real photo lines up underneath for the halo
// reveal. The presenter is a stylised Parth; the audience are anonymous mannequins.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { edges, floorGrid, shadowFloor } from './rig';
import { mannequin, parthFigure } from './people';

const INK = 0x1d1d1f, ORANGE = 0xff5f00, WHITE = 0xfbfbfc, GREY = 0xf0f0f3;
const mat = (color: number, rough = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const ss = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rand = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/** The real photo's frame: aspect and vertical field of view the scene is matched to. */
export const PHOTO = { aspect: 2400 / 1197, vfov: 30 };
const CAM = { pos: new THREE.Vector3(0.4, 4.9, 12.5), tgt: new THREE.Vector3(0, 1.15, 0) };
/** Pixel positions in the photo (fractions of width/height) of the things we line up. */
const PX = { feet: [0.325, 0.565], wallBase: [0.5, 0.475], board: [0.52, 0.098, 0.748, 0.36], desk: [0.79, 0.65], frontRow: [0.5, 0.84] };

/** Annular sector between r0 and r1 around the origin, angles a0..a0+da from +z, extruded up by h. */
function sector(r0: number, r1: number, h: number, a0: number, da: number) {
  const s = new THREE.Shape(), n = 48;
  for (let i = 0; i <= n; i++) { const a = a0 + (da * i) / n; i ? s.lineTo(r1 * Math.sin(a), -r1 * Math.cos(a)) : s.moveTo(r1 * Math.sin(a), -r1 * Math.cos(a)); }
  for (let i = n; i >= 0; i--) { const a = a0 + (da * i) / n; s.lineTo(r0 * Math.sin(a), -r0 * Math.cos(a)); }
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2);
}

/** The slide on the screen: a bench-grid drawing of a quadruped with a gait plot. */
function slideTexture() {
  const W = 2048, H = 1152, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = () => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 2; for (let x = 0; x < W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#1d1d1f'; g.font = '500 44px "JetBrains Mono", ui-monospace, monospace'; g.fillText('LECTURE 07 · STATE ESTIMATION FOR LEGGED ROBOTS', 96, 130);
    g.font = '700 110px Inter, -apple-system, sans-serif'; g.fillText('Walk, then reach.', 96, 270);
    const jx = (x: number) => 260 + x, jy = (y: number) => 760 - y; g.lineWidth = 10; g.lineCap = 'round'; g.strokeStyle = '#1d1d1f';
    g.strokeRect(jx(0), jy(250), 560, 110);
    for (const [x, t, k] of [[40, 0.55, -1.4], [180, 0.75, -1.5], [400, 0.75, -1.5], [520, -0.6, -0.8]]) { const L = 170, ax = jx(x), ay = jy(140);
      const kx = ax + Math.sin(t) * L, ky = ay + Math.cos(t) * L, fx = kx + Math.sin(t + k) * L, fy = ky + Math.cos(t + k) * L;
      g.strokeStyle = '#1d1d1f'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke();
      g.fillStyle = '#ff5f00'; for (const [px, py] of [[ax, ay], [kx, ky]]) { g.beginPath(); g.arc(px, py, 16, 0, 7); g.fill(); } }
    const px = 1180, py = 470, pw = 720, ph = 420; g.strokeStyle = '#1d1d1f'; g.lineWidth = 4; g.strokeRect(px, py, pw, ph);
    g.font = '500 32px "JetBrains Mono", monospace'; g.fillStyle = '#6e6e73'; g.fillText('GAIT PHASE vs TIME', px, py - 24);
    for (const [col, off] of [['#1d1d1f', 0], ['#ff5f00', Math.PI]] as const) { g.strokeStyle = col; g.lineWidth = 6; g.beginPath();
      for (let i = 0; i <= 200; i++) { const x = px + (pw * i) / 200, y = py + ph / 2 - Math.sin(i / 200 * Math.PI * 6 + off) * ph * 0.32; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    tex.needsUpdate = true;
  };
  draw(); document.fonts?.ready.then(draw);
  return tex;
}

export function heroLecture(canvas: HTMLCanvasElement) {
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 734 ? 1.5 : 2)); renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 16, 30);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe8e8ec, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 10, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 34 }); key.shadow.bias = -0.0004; key.shadow.radius = 5; scene.add(key, key.target);

  // ---- place the room from the photo: rays from the photo camera through known pixels ----
  const cam = new THREE.PerspectiveCamera(PHOTO.vfov, PHOTO.aspect, 0.1, 80); cam.position.copy(CAM.pos); cam.lookAt(CAM.tgt); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const ray = new THREE.Raycaster();
  const hit = (fx: number, fy: number, plane: THREE.Plane) => { ray.setFromCamera(new THREE.Vector2(fx * 2 - 1, 1 - fy * 2), cam); return ray.ray.intersectPlane(plane, new THREE.Vector3())!; };
  const ground = (y = 0) => new THREE.Plane(new THREE.Vector3(0, 1, 0), -y);
  const wallZ = hit(PX.wallBase[0], PX.wallBase[1], ground()).z;
  const wallPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(wallZ + 0.07));
  const [bx0, by0, bx1, by1] = PX.board, bTL = hit(bx0, by0, wallPlane), bBR = hit(bx1, by1, wallPlane);
  const feet = hit(PX.feet[0], PX.feet[1], ground()), desk = hit(PX.desk[0], PX.desk[1], ground());

  scene.add(shadowFloor(0, wallZ + 6, 34));
  const grid = floorGrid(feet.x + 1, wallZ + 3.5, 7.5); (grid.material as THREE.ShaderMaterial).uniforms.uO.value = 1; scene.add(grid);
  const wallG = new THREE.BoxGeometry(22, 6, 0.12).translate(0, 3, wallZ); scene.add(mesh(wallG, mat(WHITE, 0.9)), edges(wallG, 0.3));
  const rail = new THREE.BoxGeometry(22, 0.04, 0.05).translate(0, 4.1, wallZ + 0.07); scene.add(mesh(rail, mat(GREY, 0.8)));
  // board: a slide in a dark frame, with a chalk ledge, sized to the photo's chalkboard
  const bw = bBR.x - bTL.x, bh = bTL.y - bBR.y, bc = new THREE.Vector3((bTL.x + bBR.x) / 2, (bTL.y + bBR.y) / 2, wallZ + 0.085);
  const bezel = new THREE.BoxGeometry(bw, bh, 0.04).translate(bc.x, bc.y, wallZ + 0.07); scene.add(mesh(bezel, mat(INK, 0.4)));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.965, bh * 0.94), new THREE.MeshBasicMaterial({ map: slideTexture(), toneMapped: false, fog: false })); screen.position.copy(bc).setZ(wallZ + 0.093); scene.add(screen);
  const ledge = new THREE.BoxGeometry(bw * 1.25, 0.05, 0.14).translate(bc.x - bw * 0.05, bBR.y - 0.12, wallZ + 0.12); scene.add(mesh(ledge, mat(WHITE, 0.6)), edges(ledge, 0.5));
  // instructor desk (a raised counter at stage right) with a seated figure behind it
  const dg = new THREE.BoxGeometry(2.2, 1.15, 0.9).translate(0, 0.575, 0), deskG = new THREE.Group(); deskG.add(mesh(dg, mat(WHITE, 0.6)), edges(dg, 0.55));
  const dtop = mesh(new THREE.BoxGeometry(2.24, 0.03, 0.94).translate(0, 1.15, 0), mat(ORANGE, 0.5)); deskG.add(dtop);
  deskG.position.set(desk.x + 0.2, 0, desk.z - 0.45); deskG.rotation.y = -0.12; scene.add(deskG);
  const clerk = mannequin(0xc9cad0, false); clerk.root.position.set(desk.x + 0.55, 0.42, desk.z - 1.25); scene.add(clerk.root);
  const laptop = mesh(new THREE.BoxGeometry(0.34, 0.015, 0.24), mat(INK, 0.4)); laptop.position.set(desk.x + 0.5, 1.17, desk.z - 0.6); scene.add(laptop);

  // tiered rows on an arc around the stage, front-most row at the bottom of the frame
  const C = new THREE.Vector3(feet.x + 0.8, 0, wallZ + 1.4), ROWS = 6, DR = 1.12, STEP = 0.36;
  const front = hit(PX.frontRow[0], PX.frontRow[1], ground((ROWS - 1) * STEP + 0.72));
  const R0 = Math.hypot(front.x - C.x, front.z - C.z) - (ROWS - 1) * DR, A0 = -1.05, DA = 2.0;
  const rows = new THREE.Group(); rows.position.copy(C); scene.add(rows);
  const deskM = mat(WHITE, 0.7), tierM = mat(GREY, 0.85);
  const seats: { x: number; y: number; z: number; a: number }[] = [];
  for (let i = 0; i < ROWS; i++) {
    const r = R0 + i * DR, y0 = i * STEP;
    if (i > 0) { const pg = sector(r - 0.55, r + DR - 0.55, y0, A0, DA); rows.add(mesh(pg, tierM), edges(pg, 0.16)); }
    const fr = new THREE.CylinderGeometry(r, r, 0.72, 96, 1, true, A0, DA).translate(0, y0 + 0.36, 0);
    rows.add(mesh(fr, new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.7, side: THREE.DoubleSide })), edges(fr, 0.42));
    const top = sector(r - 0.02, r + 0.42, 0.04, A0, DA); top.translate(0, y0 + 0.72, 0); rows.add(mesh(top, deskM), edges(top, 0.48));
    const n = Math.round((DA * (r + 0.75)) / 0.72);
    for (let j = 0; j < n; j++) { if (rand(i, j) < 0.24) continue; const a = A0 + (DA * (j + 0.5)) / n, rr = r + 0.78;
      seats.push({ x: rr * Math.sin(a), y: y0, z: rr * Math.cos(a), a });
      if (rand(i, j + 50) < 0.35) { const lp = mesh(new THREE.BoxGeometry(0.32, 0.012, 0.22), mat(INK, 0.4)); lp.position.set((r + 0.22) * Math.sin(a), y0 + 0.77, (r + 0.22) * Math.cos(a)); lp.rotation.y = a; rows.add(lp); } }
  }
  // audience: one InstancedMesh per body part of a template mannequin (about 10 draws for the whole
  // room instead of ~900), each figure tinted one of four light greys; heads sway individually
  const tpl = mannequin(0xffffff, false); tpl.root.updateMatrixWorld(true);
  const greys = [0xd6d7dc, 0xcfd0d6, 0xdcdde1, 0xc7c8ce].map((c) => new THREE.Color(c)), figM = seats.map((st) => new THREE.Matrix4().compose(
    new THREE.Vector3(st.x, st.y, st.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), st.a + Math.PI), new THREE.Vector3(1, 1, 1)));
  const parts: { inst: THREE.InstancedMesh; local: THREE.Matrix4; head: boolean }[] = [];
  tpl.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return;
    const inst = new THREE.InstancedMesh(m.geometry, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), seats.length); inst.castShadow = inst.receiveShadow = true;
    const local = m.matrixWorld.clone(); figM.forEach((F, i) => { inst.setMatrixAt(i, F.clone().multiply(local)); inst.setColorAt(i, greys[i % 4]); });
    inst.instanceMatrix.needsUpdate = true; rows.add(inst); parts.push({ inst, local, head: m === tpl.head }); });
  const headPart = parts.find((q) => q.head)!, sway = new THREE.Matrix4(), tmpM = new THREE.Matrix4();

  // presenter: stylised Parth, standing where he stands in the photo
  // He reads about 1.3x taller in the photo than a 1.78 m figure at the feet ray (the stage is raised
  // and he stands nearer the front edge), so scale him to match the real photo under the halo.
  const P = parthFigure(); P.root.position.copy(feet); P.root.scale.setScalar(1.3); scene.add(P.root);

  // ---- view: keep the photo's framing at any canvas aspect (the photo is object-fit: cover) ----
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(PHOTO.vfov) / 2);
    cam.fov = cam.aspect >= PHOTO.aspect ? THREE.MathUtils.radToDeg(2 * Math.atan((t * PHOTO.aspect) / cam.aspect)) : PHOTO.vfov; cam.updateProjectionMatrix(); };
  addEventListener('resize', size); new ResizeObserver(size).observe(canvas); size();

  let visible = true, raf = 0, frozen: number | null = null;
  const frame = (ms: number) => {
    raf = 0; const t = frozen ?? (REDUCE ? 2 : ms / 1000);
    // a very small camera sway, so the room reads as 3D without drifting off the photo
    cam.position.set(CAM.pos.x + Math.sin(t * 0.21) * 0.08, CAM.pos.y + Math.sin(t * 0.17) * 0.04, CAM.pos.z); cam.lookAt(CAM.tgt);
    // Parth paces a little around his photo spot, turns to the board now and then, and gestures
    const pace = Math.sin(t * 0.32), toBoard = ss(Math.sin(t * 0.19), 0.65, 0.95), step = Math.abs(Math.cos(t * 0.32));
    P.root.position.set(feet.x + pace * 0.35, 0, feet.z + Math.sin(t * 0.21) * 0.1);
    P.root.rotation.y = 0.35 + Math.cos(t * 0.32) * 0.3 - toBoard * 2.2;
    P.legL!.rotation.x = Math.sin(t * 4.2) * 0.22 * step; P.legR!.rotation.x = -Math.sin(t * 4.2) * 0.22 * step;
    P.armR!.rotation.set(-0.7 - 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6)), 0, 0.35); P.foreR!.rotation.x = -0.7 - 0.35 * Math.sin(t * 2.3);
    P.armL!.rotation.set(-0.2 + 0.15 * Math.sin(t * 1.1), 0, -0.12); P.foreL!.rotation.x = -0.25;
    P.head.rotation.y = Math.sin(t * 0.6) * 0.35; P.head.rotation.x = Math.sin(t * 0.45) * 0.06;
    figM.forEach((F, i) => { sway.makeRotationY(Math.sin(t * 0.3 + i * 1.7) * 0.25).setPosition(Math.sin(t * 0.4 + i) * 0.015, 0, 0);
      headPart.inst.setMatrixAt(i, tmpM.copy(F).multiply(sway).multiply(headPart.local)); });
    headPart.inst.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
    if (visible && !REDUCE && frozen === null) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(canvas);
  raf = requestAnimationFrame(frame);
  // tuning hook for lining the scene up with the photo: __hero.freeze(t) renders a fixed pose
  (window as unknown as { __hero: object }).__hero = { freeze: (t: number | null) => { frozen = t; if (!raf) raf = requestAnimationFrame(frame); } };
}
