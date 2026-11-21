// Snap to each feature and take screenshots at fixed times after arrival (real time).
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await pg.goto('http://127.0.0.1:4400/concepts/studio/', { waitUntil: 'networkidle' }); await pg.waitForTimeout(4000);
await pg.screenshot({ path: '.mock/sn-hero.jpg', quality: 78 });
const times = (process.argv[2] || '0.6,2.3,4.6,9,15').split(',').map(Number);
for (const id of ['b1', 'matsya', 'vahan', 'vulcan']) {
  await pg.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id);
  const t0 = Date.now();
  for (const t of times) { const w = t * 1000 - (Date.now() - t0); if (w > 0) await pg.waitForTimeout(w); await pg.screenshot({ path: `.mock/sn-${id}-${t}.jpg`, quality: 72 }); }
}
for (const id of ['amazon', 'papers']) { await pg.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id); await pg.waitForTimeout(800); await pg.screenshot({ path: `.mock/sn-${id}.jpg`, quality: 72 }); }
console.log(JSON.stringify(errs.slice(0, 5))); await b.close();
