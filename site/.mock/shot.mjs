import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.goto('file://' + process.cwd() + '/.mock/parthvpatil-mock.html?film'); await pg.waitForTimeout(3000);
await pg.evaluate(() => window.__filmGo(0, 3)); await pg.waitForTimeout(500); await pg.evaluate(() => window.__filmGo(0, 3));
await pg.screenshot({ path: '.mock/hero.jpg', quality: 70 }); console.log(JSON.stringify(errs)); await b.close();
