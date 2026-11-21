// Frame-by-frame scroll-through of the Studio concept, assembled into an MP4 with ffmpeg.
// Usage: node .mock/stvideo.mjs <out.mp4> [px_per_frame=28]
import { chromium } from 'playwright';
import { mkdir, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const [out = '.mock/studio.mp4', step = '28'] = process.argv.slice(2);
const dir = '/tmp/studio_frames'; await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
await pg.goto('http://127.0.0.1:4400/concepts/studio/', { waitUntil: 'networkidle' }); await pg.waitForTimeout(2000);
const H = await pg.evaluate(() => document.documentElement.scrollHeight - innerHeight);
let n = 0; const shot = async () => pg.screenshot({ path: `${dir}/f${String(n++).padStart(5, '0')}.jpg`, quality: 82 });
for (let i = 0; i < 20; i++) await shot(); // hold on the hero
for (let y = 0; y <= H; y += Number(step)) { await pg.evaluate((y) => scrollTo(0, y), y); await pg.waitForTimeout(Number(process.env.FRAME_MS ?? 40)); await shot(); }
for (let i = 0; i < 20; i++) await shot();
await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${dir}/f%05d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out]);
console.log('frames', n, 'wrote', out);
