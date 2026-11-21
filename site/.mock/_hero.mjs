import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await pg.goto('http://127.0.0.1:4400/concepts/studio/', { waitUntil: 'networkidle' }); await pg.waitForTimeout(6000);
await pg.screenshot({ path: '.mock/h-auto.jpg', quality: 82 });
await pg.evaluate(() => window.__hero.freeze(2));
const st = await pg.locator('[data-halo]').boundingBox();
await pg.mouse.move(st.x + st.width * 0.36, st.y + st.height * 0.42); await pg.waitForTimeout(1500);
await pg.screenshot({ path: '.mock/h-halo.jpg', quality: 82 });
// alignment check: full reveal
await pg.evaluate(() => { const h = document.querySelector('[data-halo]'); h.style.setProperty('--hr', '3000px'); });
await pg.mouse.move(5, 5); await pg.evaluate(() => { const h = document.querySelector('[data-halo]'); h.dispatchEvent(new PointerEvent('pointerleave')); });
await pg.waitForTimeout(100);
await pg.evaluate(() => { const img = document.querySelector('.hero-real'); img.style.webkitMaskImage = 'none'; img.style.maskImage = 'none'; img.style.opacity = '0.5'; });
await pg.screenshot({ path: '.mock/h-align.jpg', quality: 82 });
console.log(JSON.stringify(errs.slice(0, 5))); await b.close();
