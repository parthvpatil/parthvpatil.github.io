import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1120, height: 700 } });
await pg.goto('http://127.0.0.1:4400/concepts/studio/', { waitUntil: 'networkidle' }); await pg.waitForTimeout(5000);
await pg.evaluate(() => { document.querySelector('[data-fx="hero-3d"]').style.display = 'none'; });
const fps = async () => pg.evaluate(() => new Promise((res) => { let n = 0; const t0 = Date.now(); const f = () => { n++; if (Date.now() - t0 < 3000) requestAnimationFrame(f); else res((n / 3).toFixed(1)); }; requestAnimationFrame(f); }));
for (const keep of ['matsya', 'b1', 'vahan', 'vulcan']) {
  await pg.evaluate((k) => document.querySelectorAll('.vig-view').forEach((e) => (e.style.display = e.parentElement.dataset.vig === k ? '' : 'none')), keep);
  console.log('only', keep, await fps());
}
await b.close();
