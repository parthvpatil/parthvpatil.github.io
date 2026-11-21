// Screenshots of the HD island at several stops, served from `astro preview` on :4400.
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [], fails = [];
pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
pg.on('requestfailed', (r) => fails.push(r.url()));
await pg.goto('http://127.0.0.1:4400/concepts/island/?film', { waitUntil: 'networkidle', timeout: 180000 });
await pg.waitForTimeout(8000);
const stops = (process.argv[2] || '0,2,1,5').split(',').map(Number);
for (const s of stops) {
  await pg.evaluate((s) => window.__filmGo(s, 6), s); await pg.waitForTimeout(300); await pg.evaluate((s) => window.__filmGo(s, 6.4), s);
  await pg.screenshot({ path: `.mock/hd-${s}.jpg`, quality: 80 });
}
console.log(JSON.stringify({ errs: errs.slice(0, 8), fails }));
await b.close();
