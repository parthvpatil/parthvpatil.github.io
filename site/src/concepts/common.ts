// Shared plumbing for the four layout concepts: renderer + post, a "stops" driver for snap pages
// (camera glides between stops, each stop's animations play on arrival), and a few helpers.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { Chapter } from '../scenes/kit';
import { ease } from '../scenes/kit';

export const FILM = new URLSearchParams(location.search).has('film');
export const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const narrow = () => innerWidth < 860;

export function stage(opts: { bg: number; fog?: number; exposure?: number; bloom?: number; bloomThreshold?: number; env?: number; ortho?: boolean }) {
  const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = opts.exposure ?? 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(opts.bg);
  if (opts.fog) scene.fog = new THREE.FogExp2(opts.bg, opts.fog);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = opts.env ?? 0.5;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), opts.bloom ?? 0.25, 0.5, opts.bloomThreshold ?? 0.9); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  return { renderer, scene, camera, composer, render: () => composer.render() };
}

export function keyLight(scene: THREE.Scene, color = 0xffffff, intensity = 2, size = 12) {
  const l = new THREE.DirectionalLight(color, intensity); l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 80 });
  l.shadow.bias = -0.0003; l.shadow.normalBias = 0.02; l.shadow.radius = 5; scene.add(l, l.target); return l;
}

/** A plane with text drawn on a canvas (for signs, labels, painted titles). */
export function textPlane(lines: { text: string; font: string; color: string; y: number }[], w: number, h: number, px = 1024) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const g = c.getContext('2d')!;
  const draw = () => { g.clearRect(0, 0, c.width, c.height); lines.forEach((l) => { g.fillStyle = l.color; g.font = l.font; g.textBaseline = 'top'; g.fillText(l.text, c.width * 0.04, c.height * l.y); }); t.needsUpdate = true; };
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; draw(); document.fonts?.ready.then(draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
}

export type Shot = { pos: THREE.Vector3; target: THREE.Vector3 };

/**
 * Snap-page driver. Section i maps to stop i. On arrival the camera glides (MOVE s) to shot(i) and the
 * stop's chapters play once. Returns frame(now) to call every rAF, and a film hook.
 */
export function stops(o: {
  camera: THREE.PerspectiveCamera; shot: (i: number) => Shot; chapters: Chapter[]; byStop: number[][];
  onFrame?: (now: number, stop: number, k: number, el: number) => void; move?: number;
}) {
  const sections = [...document.querySelectorAll<HTMLElement>('[data-stop]')];
  const MOVE = o.move ?? 1.2;
  let stop = -1, arrived = 0, moveStart = -1e9;
  const from: Shot = { pos: new THREE.Vector3(), target: new THREE.Vector3() }, to: Shot = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const cam: Shot = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const progress = o.chapters.map(() => 0);
  const look = new THREE.Vector2(), lookS = new THREE.Vector2();
  addEventListener('pointermove', (e) => look.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));
  const goto = (i: number, now: number, instant = false) => {
    if (i === stop && !instant) return;
    const first = stop < 0; stop = i;
    from.pos.copy(cam.pos); from.target.copy(cam.target); const s = o.shot(i); to.pos.copy(s.pos); to.target.copy(s.target);
    if (first || instant) { cam.pos.copy(s.pos); cam.target.copy(s.target); from.pos.copy(s.pos); from.target.copy(s.target); }
    moveStart = instant || first ? -1e9 : now; arrived = now + (instant || first ? 0 : MOVE * 0.75);
    (o.byStop[i] ?? []).forEach((ci) => (progress[ci] = 0));
    sections.forEach((s, j) => s.classList.toggle('is-active', j === i));
  };
  const ui = [...document.querySelectorAll<HTMLElement>('[data-chapter]')].map((el) => ({ el, hud: [...el.querySelectorAll<HTMLElement>('[data-hud]')], verdict: el.querySelector<HTMLElement>('[data-verdict]') }));
  const frame = (now: number) => {
    const k = REDUCE ? 1 : ease(Math.min(1, Math.max(0, (now - moveStart) / MOVE)));
    cam.pos.lerpVectors(from.pos, to.pos, k); cam.target.lerpVectors(from.target, to.target, k);
    if (!REDUCE) lookS.lerp(look, 0.05);
    o.camera.position.copy(cam.pos); o.camera.position.x += lookS.x * 0.5; o.camera.position.y += -lookS.y * 0.3; o.camera.lookAt(cam.target);
    const el = Math.max(0, now - arrived);
    (o.byStop[stop] ?? []).forEach((ci) => (progress[ci] = REDUCE ? 1 : Math.min(1, el / (o.chapters[ci].duration ?? 4))));
    o.chapters.forEach((c, i) => c.update(progress[i], REDUCE ? 0 : now));
    ui.forEach((u, i) => { const v = o.chapters[i]?.hud(progress[i]) ?? []; u.hud.forEach((e, j) => (e.textContent = v[j]?.toFixed(Number(e.dataset.digits ?? 1)) ?? ''));
      if (u.verdict) u.verdict.dataset.state = progress[i] >= 1 ? 'pass' : progress[i] > 0 ? 'run' : 'idle'; });
    o.onFrame?.(now, stop, k, el);
  };
  const fromScroll = () => Math.min(sections.length - 1, Math.max(0, Math.round(scrollY / innerHeight)));
  return {
    frame, get stop() { return stop; },
    start(render: () => void) {
      if (FILM) { (window as any).__filmGo = (i: number, s: number) => { scrollTo(0, i * innerHeight); goto(i, 0, true); arrived = 0; frame(s); frame(s); render(); }; (window as any).__filmGo(0, 3); return; }
      goto(fromScroll(), performance.now() / 1000, true);
      addEventListener('scroll', () => goto(fromScroll(), performance.now() / 1000), { passive: true });
      const loop = (ms: number) => { if (!document.hidden) { frame(ms / 1000); render(); } requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    },
  };
}
