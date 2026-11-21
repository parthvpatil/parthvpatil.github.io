// Screenshots of the Studio concept at fractions of the page height (astro preview on :4400).
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await pg.goto('http://127.0.0.1:4400/concepts/studio/', { waitUntil: 'networkidle' }); await pg.waitForTimeout(2500);
const H = await pg.evaluate(() => document.documentElement.scrollHeight);
const at = (process.argv[2] || '0').split(',').map(Number);
for (const [i, y] of at.entries()) { await pg.evaluate((y) => scrollTo(0, y), y); await pg.waitForTimeout(Number(process.env.WAIT ?? 1200)); await pg.screenshot({ path: `.mock/st-${i}.jpg`, quality: 78 }); }
console.log(JSON.stringify({ H, errs: errs.slice(0, 6) })); await b.close();
