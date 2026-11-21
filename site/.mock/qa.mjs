// Studio QA: axe accessibility, horizontal overflow, keyboard focus visibility, page weight, and a
// phone screenshot pass. Run against `astro preview` on :4400. Usage: node .mock/qa.mjs
import { chromium, devices } from 'playwright';
import { readFile } from 'node:fs/promises';
const axeSrc = await readFile('node_modules/axe-core/axe.min.js', 'utf8');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const URL = 'http://127.0.0.1:4400/concepts/studio/';

// Desktop: weight, axe, overflow, focus
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); let bytes = 0, firstBytes = 0; const errs = [];
pg.on('response', async (r) => { try { bytes += (await r.body()).length; } catch {} }); pg.on('pageerror', (e) => errs.push(String(e)));
await pg.goto(URL, { waitUntil: 'networkidle' }); firstBytes = bytes;
await pg.addScriptTag({ content: axeSrc });
const axe = await pg.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map((v) => `${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes[0]?.target}`));
const overflow = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const focus = [];
for (let i = 0; i < 12; i++) { await pg.keyboard.press('Tab'); focus.push(await pg.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return `${e.tagName}:${(e.textContent || '').trim().slice(0, 18)}:${cs.outlineStyle !== 'none' && cs.outlineWidth !== '0px' ? 'ring' : 'NONE'}`; })); }
for (let y = 0; y < 17500; y += 900) { await pg.evaluate((y) => scrollTo(0, y), y); await pg.waitForTimeout(500); }
await pg.waitForTimeout(1500);
console.log(JSON.stringify({ firstKB: Math.round(firstBytes / 1024), totalKB: Math.round(bytes / 1024), overflow, axe, focus, errs }, null, 1));

// Phone pass
const ph = await b.newPage({ ...devices['iPhone 14'] });
await ph.goto(URL, { waitUntil: 'networkidle' });
const H = await ph.evaluate(() => document.documentElement.scrollHeight);
const pts = [0, 0.1, 0.2, 0.3, 0.38, 0.5, 0.62, 0.72].map((f) => Math.round(f * H));
for (const [i, y] of pts.entries()) { await ph.evaluate((y) => scrollTo(0, y), y); await ph.waitForTimeout(1800); await ph.screenshot({ path: `.mock/ph-${i}.jpg`, quality: 70 }); }
console.log('phone overflow', await ph.evaluate(() => document.documentElement.scrollWidth - innerWidth));
await b.close();
