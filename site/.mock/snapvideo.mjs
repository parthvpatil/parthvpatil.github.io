// Records the Studio page as an MP4 on a virtual clock (performance.now and rAF timestamps are
// overridden and advanced by exactly one frame per screenshot), so motion is smooth however slow
// the software renderer is:
// snap to each section with an eased 0.6 s scroll, then let it play for its duration.
// Usage: node .mock/snapvideo.mjs <out.mp4> [fps=20]
import { chromium } from 'playwright';
import { mkdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const [out = '.mock/studio-snap.mp4', fpsArg = '20'] = process.argv.slice(2), FPS = Number(fpsArg), DT = 1000 / FPS;
const dir = '/tmp/snap_frames'; await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: Number(process.env.W ?? 960), height: Number(process.env.H ?? 600) } });
await pg.addInitScript(() => { const w = window; w.__vt = 0; performance.now = () => w.__vt;
  const raf = w.requestAnimationFrame.bind(w); w.requestAnimationFrame = (cb) => raf(() => cb(w.__vt)); });
await pg.goto('http://127.0.0.1:4400/concepts/studio/', { waitUntil: 'networkidle' }); await pg.waitForTimeout(4000);
await pg.evaluate(() => { document.documentElement.style.scrollSnapType = 'none'; document.documentElement.style.scrollBehavior = 'auto'; });
let n = 0;
const shot = async () => { await pg.evaluate((dt) => new Promise((res) => { window.__vt += dt; requestAnimationFrame(() => res(0)); }), DT); await pg.screenshot({ path: `${dir}/f${String(n++).padStart(5, '0')}.jpg`, quality: 80 }); };
const play = async (s) => { for (let i = 0; i < s * FPS; i++) await shot(); };
const tops = await pg.evaluate(() => [...document.querySelectorAll('main > section')].map((s) => [s.id || s.className.split(' ')[0], s.offsetTop - 52]));
const hold = { top: 6, units: 1.6, intro: 1.2, b1: 14.6, matsya: 17.6, vahan: 15.6, vulcan: 1.8, papers: 1.8 };
let y = 0;
for (const [id, top] of tops) {
  if (top !== y) { for (let i = 1; i <= 0.6 * FPS; i++) { const k = i / (0.6 * FPS), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      await pg.evaluate((v) => scrollTo(0, v), y + (top - y) * e); await shot(); } y = top;
    await pg.waitForTimeout(1500); } // real time for any model still loading (virtual time is paused)
  await play(hold[id] ?? 1.5);
}
await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/f%05d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out]);
console.log('frames', n, 'wrote', out);
