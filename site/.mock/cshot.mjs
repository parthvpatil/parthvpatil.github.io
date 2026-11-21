import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const c of ['turntable', 'blueprint', 'tower', 'line']) {
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + process.cwd() + `/.mock/concept-${c}.html?film`); await pg.waitForTimeout(2500);
  await pg.evaluate(() => window.__filmGo(2, 6)); await pg.waitForTimeout(400); await pg.evaluate(() => window.__filmGo(2, 6));
  await pg.screenshot({ path: `.mock/cm-${c}.jpg`, quality: 60 }); console.log(c, JSON.stringify(errs)); await pg.close();
}
await b.close();
