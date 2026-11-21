// Snap to one feature and screenshot at given times: node .mock/snap-one.mjs <id> <t,t,...>
import { chromium } from 'playwright';
const [id, ts = '5,7.5,10,14'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
await pg.goto('http://127.0.0.1:4400/concepts/studio/', { waitUntil: 'networkidle' }); await pg.waitForTimeout(1500);
await pg.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id); const t0 = Date.now();
for (const t of ts.split(',').map(Number)) { const w = t * 1000 - (Date.now() - t0); if (w > 0) await pg.waitForTimeout(w); await pg.screenshot({ path: `.mock/sn-${id}-${t}.jpg`, quality: 72, clip: { x: 220, y: 120, width: 1000, height: 620 } }); }
console.log(JSON.stringify(errs)); await b.close();
