// A feature stage: one robot shown first as an HD 2D still, then scanned into 3D, then placed on its
// test rig. The scan is a vertical line that sweeps across the frame: left of it the live model is
// drawn (a clip plane through the camera), right of it the still remains (a CSS mask on the image),
// and on the line a band of measurement points traces the model surface. The 3D camera matches the
// still's camera (Blender camera JSON for Matsya and Vahan, the shared studio for the B1), so the
// two meet exactly at the line. After the scan the camera pulls back and the rig builds in.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { b1Studio, STILL } from './b1-studio';
import { b1Rig, matsyaRig, vahanRig, vulcanRig, type Rig } from './rig';
import { vulcanStudio, STILL as VSTILL } from './vulcan';
import { noTransmission } from './vignettes';
import matsyaCam from './cams/matsya_camera.json';
import vahanCam from './cams/vahan_camera.json';

export type Kind = 'b1' | 'matsya' | 'vahan' | 'vulcan';
type Cam = { pos: number[]; target: number[]; fov: number; aspect: number };
const CAMS: Record<string, Cam> = { matsya: matsyaCam, vahan: vahanCam };
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
let studioEnv: Promise<THREE.DataTexture> | null = null;
const ease = (x: number) => x * x * (3 - 2 * x);

/** Measurement points on the model surface; only the band at the scan line (and a faint trail) shows. */
function scanPoints(pos: Float32Array) {
  const n = pos.length / 3, seed = new Float32Array(n).map(() => Math.random());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, // depth-tested, so only the visible side of the robot is traced
    uniforms: { uScan: { value: -2 }, uPx: { value: 2 }, uInk: { value: new THREE.Color(0x1d1d1f) }, uHot: { value: new THREE.Color(0xff5f00) } },
    vertexShader: /* glsl */ `
      attribute float seed; uniform float uScan, uPx; varying float vA, vF;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        float dx = gl_Position.x / gl_Position.w - uScan;
        float front = exp(-dx * dx / 0.0018);             // the line itself
        float trail = dx < 0.0 ? 0.28 * exp(dx * 10.0) : 0.0; // points just measured, fading behind the line
        vF = front; vA = min(1.0, front + trail);
        gl_PointSize = uPx * (0.9 + 0.5 * seed + front * 0.8);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk, uHot; varying float vA, vF;
      void main() { vec2 d = gl_PointCoord - 0.5; if (dot(d, d) > 0.25) discard; gl_FragColor = vec4(mix(uInk, uHot, smoothstep(0.35, 0.9, vF)), vA); }`,
  });
  const p = new THREE.Points(g, mat); p.renderOrder = 10; p.frustumCulled = false; return p;
}

/** Surface samples of every mesh under `root`, in root space, at the current pose. */
function sampleSurface(root: THREE.Object3D, count: number) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), meshes: THREE.Mesh[] = [], areas: number[] = [];
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !(m.geometry.attributes.position)) return; meshes.push(m);
    const g = m.geometry; const b = (g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox))!; const s = b.getSize(new THREE.Vector3()).multiply(m.getWorldScale(new THREE.Vector3()));
    areas.push(Math.max(1e-6, s.x * s.y + s.y * s.z + s.x * s.z)); });
  const total = areas.reduce((a, b) => a + b, 0), out = new Float32Array(count * 3), p = new THREE.Vector3();
  let k = 0;
  meshes.forEach((m, i) => {
    const n = i === meshes.length - 1 ? count - k : Math.round(count * areas[i] / total); if (n <= 0) return;
    const s = new MeshSurfaceSampler(m).build(), M = inv.clone().multiply(m.matrixWorld);
    for (let j = 0; j < n && k < count; j++, k++) { s.sample(p); p.applyMatrix4(M); out.set([p.x, p.y, p.z], k * 3); }
  });
  return out;
}

export function makeStage(canvas: HTMLCanvasElement, kind: Kind) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 734 ? 1.5 : 2)); renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const clip = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e6);
  const still = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  let scene: THREE.Scene, cam: THREE.PerspectiveCamera, root: THREE.Object3D, rig: Rig | null = null, ready: Promise<void>;

  const shadows = (key: THREE.DirectionalLight) => { key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 }); key.shadow.radius = 4; };
  if (kind === 'b1') {
    const s = b1Studio(renderer); scene = s.scene; cam = s.cam; root = s.b1.root;
    const key = scene.children.find((c) => (c as THREE.DirectionalLight).isDirectionalLight) as THREE.DirectionalLight; shadows(key);
    ready = s.ready.then(() => { s.stand(); still.pos.copy(s.home.pos); still.target.copy(s.home.target); rig = b1Rig(s.b1, STILL.yaw); scene.add(rig.group); });
  } else if (kind === 'vulcan') {
    const s = vulcanStudio(renderer); scene = s.scene; cam = s.cam; root = s.arm.root;
    const key = scene.children.find((c) => (c as THREE.DirectionalLight).isDirectionalLight) as THREE.DirectionalLight; shadows(key);
    ready = s.ready.then(() => { still.pos.copy(s.home.pos); still.target.copy(s.home.target); rig = vulcanRig(s.arm); scene.add(rig.group); });
  } else {
    scene = new THREE.Scene(); const c = CAMS[kind];
    cam = new THREE.PerspectiveCamera(c.fov, c.aspect, 0.02, 60); still.pos.fromArray(c.pos); still.target.fromArray(c.target);
    const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(2.5, 4, 2); scene.add(key, key.target); shadows(key);
    const fill = new THREE.DirectionalLight(0xdfe6ff, 0.8); fill.position.set(-3, 2, -2); scene.add(fill);
    studioEnv ??= new HDRLoader().loadAsync('/studio/studio-256.hdr'); // 256x128 is plenty once PMREM blurs it
    const pm = new THREE.PMREMGenerator(renderer);
    root = new THREE.Group(); scene.add(root);
    ready = Promise.all([studioEnv, gltf.loadAsync(`/studio/models/${kind}.glb`)]).then(([env, g]) => {
      env.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pm.fromEquirectangular(env).texture; scene.environmentIntensity = 0.75;
      root.add(noTransmission(g.scene)); rig = kind === 'matsya' ? matsyaRig(g.scene) : vahanRig(g.scene); scene.add(rig.group);
      // The Blender JSON target is only 1 m along the view ray; move it to the model's depth so the
      // wide shot pulls back relative to the real camera distance. The view direction is unchanged.
      const fwd = still.target.clone().sub(still.pos).normalize(), c = new THREE.Box3().setFromObject(g.scene).getCenter(new THREE.Vector3());
      still.target.copy(still.pos).addScaledVector(fwd, c.sub(still.pos).dot(fwd));
    });
  }
  cam.position.copy(still.pos);

  let points: THREE.Points | null = null;
  const built = ready.then(() => {
    cam.position.copy(still.pos); cam.lookAt(still.target);
    root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true;
      (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { x.clippingPlanes = [clip]; }); });
    const lite = innerWidth < 734 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) < 4;
    points = scanPoints(sampleSurface(root, lite ? 5000 : 12000)); root.add(points);
  });

  // Keep the still's framing when the canvas aspect differs (the still is object-fit: contain).
  const aspect0 = kind === 'b1' ? STILL.w / STILL.h : kind === 'vulcan' ? VSTILL.w / VSTILL.h : CAMS[kind].aspect, fov0 = kind === 'b1' || kind === 'vulcan' ? cam.fov : CAMS[kind].fov;
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = cam.aspect >= aspect0 ? fov0 : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov0) / 2) * aspect0 / cam.aspect)); cam.updateProjectionMatrix(); };
  addEventListener('resize', size); size();

  const wide = { pos: new THREE.Vector3(), target: new THREE.Vector3() }, tmp = new THREE.Vector3(), up = new THREE.Vector3();
  const rayAt = (ndcX: number) => tmp.set(ndcX, 0, 0.5).unproject(cam).sub(cam.position).normalize().clone();
  let readout: string[] = [];

  return {
    ready: built,
    /**
     * s: scan 0..1 (line sweeps left to right), w: camera pull to the wide shot 0..1,
     * b: rig build-in 0..1, k: test progress 0..1, t: time (s). Returns the rig readouts.
     */
    draw(st: { s: number; w: number; b: number; k: number; t: number }) {
      if (!points || !rig) return readout;
      // camera: still framing -> wide shot of the rig
      const W = rig.wide; wide.target.copy(W.target);
      wide.pos.copy(still.pos).sub(still.target).multiplyScalar(W.pull).add(W.target); wide.pos.y += W.rise;
      const e = ease(st.w); cam.position.lerpVectors(still.pos, wide.pos, e); tmp.lerpVectors(still.target, wide.target, e); cam.lookAt(tmp); cam.updateMatrixWorld();
      // scan line: clip plane through the eye containing the camera's up axis and the ray at screen x
      const sx = -1 + 2 * st.s;
      if (st.s <= 0) { renderer.clear(); return readout; }
      if (st.s < 1) {
        up.set(0, 1, 0).applyQuaternion(cam.quaternion);
        const n = new THREE.Vector3().crossVectors(up, rayAt(sx)).normalize(); clip.setFromNormalAndCoplanarPoint(n, cam.position);
        if (clip.distanceToPoint(cam.position.clone().add(rayAt(-1))) < 0) clip.negate();
      } else clip.set(new THREE.Vector3(1, 0, 0), 1e6);
      const u = (points.material as THREE.ShaderMaterial).uniforms;
      u.uScan.value = sx; u.uPx.value = renderer.getPixelRatio() * 1.5; points.visible = st.s < 1;
      rig.build(st.b);
      readout = rig.run(st.k, st.t);
      renderer.render(scene, cam);
      return readout;
    },
  };
}
