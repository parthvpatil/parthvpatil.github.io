// Studio page (white test bench). Sections snap one screen at a time; each section plays its own
// animation in time once it is on screen, instead of being scrubbed by scroll.
//  - Hero: a live 3D rebuild of the lecture with a halo that reveals the real photo underneath, and
//    four small live robot scenes flanking the headline.
//  - Each feature: the 2D cutout floats, a scan line sweeps it into the live 3D model, the camera
//    pulls back while the test rig builds in, then the test runs and loops, the HUD reading out live
//    values and PASS at the end of every run. Leaving and re-entering a feature replays it.
import { makeStage, type Kind } from './stage';
import { heroLecture } from './hero3d';
import { heroVignettes } from './vignettes';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(pointer: fine)').matches;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const r = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const lin = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const now = () => performance.now() / 1000;
const fx = (name: string) => document.querySelector<HTMLElement>(`[data-fx="${name}"]`);
const set = (el: HTMLElement | null, o: { x?: number; y?: number; s?: number; rot?: number; o?: number }) => {
  if (!el) return;
  el.style.transform = `translate3d(${o.x ?? 0}px, ${o.y ?? 0}px, 0) rotate(${o.rot ?? 0}deg) scale(${o.s ?? 1})`;
  if (o.o !== undefined) el.style.opacity = String(o.o);
};

// ---------- hero ----------
heroLecture(fx('hero-3d') as unknown as HTMLCanvasElement);
const heroEl = document.querySelector<HTMLElement>('.hero')!;
const vigCanvas = document.querySelector<HTMLCanvasElement>('[data-vig-canvas]');
if (vigCanvas && getComputedStyle(vigCanvas).display !== 'none') heroVignettes(vigCanvas, vigCanvas.parentElement!);

// Halo: a soft circle at the pointer reveals the real photo under the 3D scene. On first view it
// sweeps once across the presenter by itself, so visitors on touch screens see it too.
const halo = document.querySelector<HTMLElement>('[data-halo]');
if (halo) {
  let tr = 0, want = 0, hx = 0.2, hy = 0.36, tx = hx, ty = hy, raf = 0, auto = !REDUCE, autoT0 = 0;
  const apply = () => { halo.style.setProperty('--hx', `${hx * 100}%`); halo.style.setProperty('--hy', `${hy * 100}%`); halo.style.setProperty('--hr', `${tr}px`); };
  const tick = () => {
    raf = 0;
    if (auto) { const k = now() - autoT0; tx = 0.2 + 0.13 * r(k, 0, 1.2); ty = 0.36 + Math.sin(k * 1.4) * 0.02; want = k < 3.6 ? 150 : 0; if (k > 4) auto = false; } // drift onto the real presenter, hold, release
    hx += (tx - hx) * 0.18; hy += (ty - hy) * 0.18; tr += (want - tr) * 0.14; apply();
    if (auto || Math.abs(want - tr) > 0.5 || Math.abs(tx - hx) > 0.001) raf = requestAnimationFrame(tick);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const move = (e: PointerEvent) => { const b = halo.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width; ty = (e.clientY - b.top) / b.height; want = innerWidth < 734 ? 110 : 160; auto = false; go(); };
  halo.addEventListener('pointermove', move); halo.addEventListener('pointerdown', move);
  halo.addEventListener('pointerleave', () => { want = 0; go(); });
  halo.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { want = 0; go(); } });
  new IntersectionObserver(([en]) => { if (en.isIntersecting && auto && !autoT0) { setTimeout(() => { autoT0 = now(); go(); }, 1200); } }, { threshold: 0.5 }).observe(halo);
}

// ---------- features: time-based timelines, started when the section snaps into view ----------
const TEST: Record<Kind, number> = { b1: 8, matsya: 11, vahan: 9, vulcan: 13 }; // seconds per test run
const T_SCAN = 1.2, T_SCAN_END = 3.2, T_TEST = 5.8, HOLD = 1.8;
type Run = { stage: ReturnType<typeof makeStage>; ready: boolean; t0: number; active: boolean };
const runs: Partial<Record<Kind, Run>> = {};
const getRun = (k: Kind) => runs[k] ??= (() => { const run: Run = { stage: makeStage(fx(`${k}-live`) as unknown as HTMLCanvasElement, k), ready: false, t0: now(), active: false };
  run.stage.ready.then(() => { run.ready = true; run.t0 = now(); }); return run; })();

function feature(id: Kind, run: Run, T: number) {
  const D = TEST[id];
  set(fx(`${id}-head`), { y: lerp(40, 0, r(T, 0, 0.7)), o: r(T, 0, 0.6) });
  // 1. the 2D cutout floats in and settles before the scan, so the line meets a still image
  const float = REDUCE ? 0 : 1 - r(T, 0.6, T_SCAN), still = fx(`${id}-still`);
  set(still, { y: Math.sin(T * 2.1) * 8 * float, rot: Math.sin(T * 1.5) * 0.9 * float, s: lerp(0.9, 1, r(T, 0, 0.8)) });
  // 2. scan at constant speed: 3D on the left of the line, the still on the right
  const s = run.ready ? lin(T, T_SCAN, T_SCAN_END) : 0, pct = (s * 100).toFixed(2);
  if (still) { const m = s > 0 ? `linear-gradient(90deg, transparent ${pct}%, #000 ${pct}%)` : 'none'; still.style.maskImage = m; still.style.webkitMaskImage = m; }
  const line = fx(`${id}-line`); if (line) { line.style.left = `${pct}%`; line.style.opacity = String(s > 0 && s < 1 ? 1 : 0); line.dataset.pct = `SCAN ${Math.round(s * 100)}%`; }
  // 3. camera pulls back while the rig builds in; 4. the test runs, holds on PASS, and loops
  const w = r(T, T_SCAN_END, 5.0), b = r(T, 3.6, 5.6), cyc = Math.max(0, T - T_TEST), n = Math.floor(cyc / (D + HOLD)), inCyc = cyc - n * (D + HOLD);
  const k = T < T_TEST ? 0 : clamp(inCyc / D);
  // dip the canvas briefly as a run ends so the reset to the start pose is not a visible jump
  const canvas = fx(`${id}-live`);
  if (canvas) canvas.style.opacity = String(T < T_TEST ? 1 : n > 0 && inCyc < 0.3 ? r(inCyc, 0, 0.3) : 1 - r(inCyc, D + HOLD - 0.3, D + HOLD));
  const vals = run.ready ? run.stage.draw({ s, w, b, k: REDUCE ? 1 : k, t: T }) : [];
  const hud = fx(`${id}-hud`);
  if (hud) { hud.style.opacity = String(r(T, T_SCAN_END, T_SCAN_END + 0.6)); const pass = T >= T_TEST && k >= 1;
    hud.querySelector('.hud-vals')!.textContent = vals.join('   ');
    const v = hud.querySelector<HTMLElement>('.verdict')!; v.textContent = s < 1 ? 'SCANNING' : T < T_TEST ? 'READY' : pass ? 'PASS' : `RUN ${String(n + 1).padStart(2, '0')}`; v.dataset.state = pass ? 'pass' : 'run'; }
  const swap = T_TEST + D * 0.55;
  set(fx(`${id}-c1`), { y: lerp(20, 0, r(T, T_TEST, T_TEST + 0.6)), o: r(T, T_TEST, T_TEST + 0.6) * (1 - r(T, swap - 0.4, swap)) });
  set(fx(`${id}-c2`), { y: lerp(20, 0, r(T, swap, swap + 0.6)), o: r(T, swap, swap + 0.6) });
  set(fx(`${id}-stats`), { y: lerp(20, 0, r(T, T_TEST + D, T_TEST + D + 0.6)), o: r(T, T_TEST + D, T_TEST + D + 0.6) });
}

const feats = [...document.querySelectorAll<HTMLElement>('section.feature')];
const io = new IntersectionObserver((ents) => ents.forEach((en) => {
  const id = (en.target as HTMLElement).dataset.pin as Kind, run = getRun(id);
  if (en.isIntersecting && en.intersectionRatio >= 0.55) { if (!run.active) { run.active = true; run.t0 = now(); kick(); } }
  else if (en.intersectionRatio < 0.25) run.active = false;
}), { threshold: [0, 0.25, 0.55, 0.9] });
feats.forEach((f) => io.observe(f));
// prepare the next stage a screen early so its model is loaded before it snaps in
const pre = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) getRun((en.target as HTMLElement).dataset.pin as Kind); }), { rootMargin: '100% 0px' });
feats.forEach((f) => pre.observe(f));

let raf = 0;
const frame = () => {
  raf = 0; let live = false;
  for (const f of feats) { const id = f.dataset.pin as Kind, run = runs[id]; if (!run?.active) continue;
    feature(id, run, REDUCE ? T_TEST + TEST[id] + 0.5 : now() - run.t0); live = true; }
  if (live && !REDUCE) raf = requestAnimationFrame(frame);
};
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

// ---------- bench instruments: ruler on the left edge, pointer crosshair ----------
const ruler = document.querySelector<HTMLElement>('[data-ruler]'), rulerVal = ruler?.querySelector<HTMLElement>('b');
const onScroll = () => { if (!ruler) return; ruler.style.setProperty('--y', `${-scrollY}px`);
  if (rulerVal) rulerVal.textContent = `Y ${String(Math.round(scrollY)).padStart(5, '0')}`; };
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const xh = document.querySelector<HTMLElement>('[data-crosshair]');
if (xh && FINE && !REDUCE) {
  const lab = xh.querySelector<HTMLElement>('b')!;
  addEventListener('pointermove', (e) => { xh.style.setProperty('--x', `${e.clientX}px`); xh.style.setProperty('--y', `${e.clientY}px`); xh.style.opacity = '1';
    lab.textContent = `X ${String(Math.round(e.clientX)).padStart(4, '0')}  Y ${String(Math.round(e.clientY + scrollY)).padStart(5, '0')}`; }, { passive: true });
  document.addEventListener('pointerleave', () => (xh.style.opacity = '0'));
}
