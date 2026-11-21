// One continuous test hall on one fixed canvas. The page is a stack of full-screen snap sections;
// each section is a "bay" in the hall. When a bay becomes active the camera glides to it and the
// bay's animations play once, then idle. Every project sits on the same test stand, so the hall
// reads as one place from the first screen to the last.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { type Chapter, ease, lerp, v, seg, stand, STAND } from './kit';
import { auv } from './auv';
import { dog } from './dog';
import { vahan } from './vahan';
import { vulcan } from './vulcan';
import { hero } from './hero';
import { papers, type Paper } from './papers';
import { environment } from './environment';

const BG = 0x10161c;
const BAY = 14;           // distance between bays along x
const SIDE = 2.75;        // stand centre offset from the bay centre (two stands per bay)
const STAND_BAY = [0, 1, 1, 2, 2, 3];

export function mountWorld(opts: { papers: Paper[]; media: { podium: string; icse: string; banner: string } }) {
  const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FILM = new URLSearchParams(location.search).has('film');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.FogExp2(BG, 0.05);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 300);

  // Lighting rig moves with the active bay, so every bay is lit identically.
  const key = new THREE.DirectionalLight(0xdfe9ff, 1.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  const rim = new THREE.DirectionalLight(0xa9c8ff, 0.7);
  scene.add(key, key.target, rim, rim.target, new THREE.HemisphereLight(0xd6e4ff, 0x0b0d10, 0.35));

  // Hall floor: one plane with a faint 1 m grid that fades into the fog.
  const floorM = new THREE.MeshStandardMaterial({ color: 0x15191e, roughness: 0.85, metalness: 0.05 });
  floorM.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <dithering_fragment>', `#include <dithering_fragment>
      vec2 gd = abs(fract(vW.xz) - 0.5); float line = 1.0 - smoothstep(0.0, 0.012, min(gd.x, gd.y));
      gl_FragColor.rgb += line * 0.035;`);
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(300, 80).rotateX(-Math.PI / 2), floorM);
  floor.position.x = 40; floor.receiveShadow = true; scene.add(floor);

  // Bays: [hero], [Matsya | quadruped], [Vahan | Vulcan], [papers].
  const at = (bay: number, side: number) => v(bay * BAY + side * SIDE, STAND.h, 0);
  const stands: THREE.MeshStandardMaterial[] = [];
  const placeStand = (x: number) => { const s = stand(); s.group.position.set(x, 0, 0); scene.add(s.group); stands.push(s.edge); };
  placeStand(at(0, 0.55).x);
  [at(1, -1), at(1, 1), at(2, -1), at(2, 1), at(3, -1)].forEach((p) => placeStand(p.x));
  const H = hero(scene, v(at(0, 0.55).x, 0, 0), opts.media);
  const chapters: Chapter[] = [auv(scene, at(1, -1)), dog(scene, at(1, 1)), vahan(scene, at(2, -1)), vulcan(scene, at(2, 1).add(v(-0.2, 0, -0.1)))];
  const P = papers(scene, v(at(3, -1).x, 0, 0), opts.papers);
  const bayChapters = [[], [0, 1], [2, 3], []] as number[][];

  const ENV = environment(scene, [0, 1, 2, 3].map((b) => b * BAY));
  // Dust ties the bays together.
  const D = 2600, dp = new Float32Array(D * 3);
  for (let i = 0; i < D; i++) { dp[i * 3] = -14 + Math.random() * 72; dp[i * 3 + 1] = Math.random() * 8; dp[i * 3 + 2] = -14 + Math.random() * 18; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.016, transparent: true, opacity: 0.3, depthWrite: false })));

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.25, 0.5, 0.92); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const narrow = () => innerWidth < 860;
  const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.fov = narrow() ? 44 : 34; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  // Camera framing per bay. Desktop frames both stands; phones frame one stand at a time.
  type Shot = { pos: THREE.Vector3; target: THREE.Vector3 };
  const shot = (bay: number, half: 0 | 1): Shot => {
    const cx = bay * BAY;
    if (narrow()) {
      const x = bay === 0 ? at(0, 0.55).x : bay === 3 ? at(3, -1).x : at(bay, half ? 1 : -1).x;
      return { pos: v(x - 0.5, 3.4, 11.8), target: v(x, 0.55, 0) };
    }
    if (bay === 0) return { pos: v(cx - 1.6, 2.7, 10.2), target: v(cx - 1.9, 1.25, 0) };
    if (bay === 3) return { pos: v(cx - 1.6, 2.2, 7.0), target: v(cx - 0.55, 0.95, 0) };
    return { pos: v(cx, 2.75, 10.0), target: v(cx, 0.42, 0) };
  };

  // Bay state.
  const sections = [...document.querySelectorAll<HTMLElement>('[data-bay]')];
  let bay = 0, half: 0 | 1 = 0, arrived = 0;      // arrived = time the active bay's animations started
  const progress = chapters.map(() => 0);
  let paperP = 0;
  const from: Shot = shot(0, 0), to: Shot = shot(0, 0); let moveStart = -1e9; const MOVE = 1.1;
  const cam = { pos: from.pos.clone(), target: from.target.clone() };
  const goto = (b: number, now: number, instant = false) => {
    if (b === bay && !instant) return;
    bay = b; half = 0;
    from.pos.copy(cam.pos); from.target.copy(cam.target);
    const s = shot(bay, 0); to.pos.copy(s.pos); to.target.copy(s.target);
    moveStart = instant ? -1e9 : now; arrived = now + (instant ? 0 : MOVE * 0.7);
    bayChapters[bay].forEach((ci) => (progress[ci] = 0)); if (bay === 3) paperP = 0;
    document.documentElement.dataset.bay = String(bay); sections.forEach((s, i) => s.classList.toggle('is-active', i === bay));
    sections[bay]?.setAttribute('data-half', '0');
  };
  const setHalf = (h: 0 | 1, now: number) => {
    if (h === half) return; half = h;
    from.pos.copy(cam.pos); from.target.copy(cam.target); const s = shot(bay, h); to.pos.copy(s.pos); to.target.copy(s.target); moveStart = FILM ? -1e9 : now;
    sections[bay]?.setAttribute('data-half', String(h));
  };
  const activeFromScroll = () => Math.min(sections.length - 1, Math.max(0, Math.round(scrollY / innerHeight)));

  // Clickable 3D: each project's stand opens its page; each paper opens Scholar.
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const hits = () => { ray.setFromCamera(ptr, camera); return ray.intersectObjects(P.targets, false)[0]?.object ?? null; };
  const projectAt = (clientX: number) => { const ids = bayChapters[bay]; if (!ids.length) return null; const i = narrow() ? half : clientX < innerWidth / 2 ? 0 : 1; return sections[bay].querySelectorAll<HTMLElement>('[data-href]')[i]?.dataset.href ?? null; };
  addEventListener('pointermove', (e) => {
    if ((e.target as HTMLElement).closest('a, button')) { document.body.style.cursor = ''; return; }
    ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    const h = bay === 3 ? hits() : null; P.setHover(h);
    document.body.style.cursor = h || projectAt(e.clientX) ? 'pointer' : '';
  });
  addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a, button, nav')) return;
    ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    const h = bay === 3 ? hits() : null; const href = (h?.userData.href as string) ?? projectAt(e.clientX);
    if (href) { if (h) open(href, '_blank', 'noopener'); else location.href = href; }
  });

  // Cursor parallax, smoothed so the camera drifts rather than snaps.
  const look = new THREE.Vector2(), lookS = new THREE.Vector2();
  addEventListener('pointermove', (e) => look.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));
  const ui = [...document.querySelectorAll<HTMLElement>('[data-chapter]')].map((el) => ({ el, hud: [...el.querySelectorAll<HTMLElement>('[data-hud]')], bar: el.querySelector<HTMLElement>('[data-hud-bar]'), verdict: el.querySelector<HTMLElement>('[data-verdict]') }));

  const frame = (now: number) => {
    // Camera glide.
    const k = reduce ? 1 : ease(Math.min(1, Math.max(0, (now - moveStart) / MOVE)));
    cam.pos.lerpVectors(from.pos, to.pos, k); cam.target.lerpVectors(from.target, to.target, k);
    if (k < 1) cam.pos.y += Math.sin(k * Math.PI) * 0.9;
    if (!reduce) lookS.lerp(look, 0.05);
    camera.position.copy(cam.pos); camera.position.x += lookS.x * 0.6; camera.position.y += -lookS.y * 0.35 + (reduce ? 0 : Math.sin(now * 0.4) * 0.025); camera.lookAt(cam.target);
    key.position.set(cam.target.x + 4, 10, 6); key.target.position.copy(cam.target);
    rim.position.set(cam.target.x - 6, 3.5, -6); rim.target.position.copy(cam.target);

    // Animations of the active bay play once. On phones the two stands play one after the other.
    const el = Math.max(0, now - arrived), ids = bayChapters[bay];
    ids.forEach((ci, j) => {
      const d = chapters[ci].duration ?? 4;
      const start = narrow() && j === 1 ? (chapters[ids[0]].duration ?? 4) + 1.4 : 0;
      progress[ci] = reduce ? 1 : Math.min(1, Math.max(0, (el - start) / d));
    });
    if (narrow() && ids.length === 2) setHalf(el > (chapters[ids[0]].duration ?? 4) + 0.6 ? 1 : 0, now);
    if (bay === 3) paperP = reduce ? 1 : Math.min(1, el / P.duration);
    chapters.forEach((c, i) => c.update(progress[i], reduce ? 0 : now));
    P.update(paperP, now); H.update(reduce ? 0 : now); ENV.update(reduce ? 0 : now, cam.target.x);
    stands.forEach((m, i) => (m.emissiveIntensity = STAND_BAY[i] === bay ? 1.1 : 0.35));
    ui.forEach((u, i) => {
      const p = progress[i], vals = chapters[i].hud(p);
      u.hud.forEach((e, j) => (e.textContent = vals[j]?.toFixed(Number(e.dataset.digits ?? 1)) ?? ''));
      if (u.bar) u.bar.style.transform = `scaleX(${p})`;
      if (u.verdict) u.verdict.dataset.state = p >= 1 ? 'pass' : p > 0 ? 'run' : 'idle';
    });
    composer.render();
  };

  if (FILM) {
    // Deterministic frames for review: __filmGo(bay, secondsSinceArrival)
    (window as any).__filmGo = (b: number, s: number) => { goto(b, 0, true); arrived = 0; moveStart = -1e9; scrollTo(0, b * innerHeight); frame(s); frame(s); };
    (window as any).__filmGo(0, 3); return;
  }
  goto(activeFromScroll(), performance.now() / 1000, true);
  addEventListener('scroll', () => goto(activeFromScroll(), performance.now() / 1000), { passive: true });
  const loop = (ms: number) => { if (!document.hidden) frame(ms / 1000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
