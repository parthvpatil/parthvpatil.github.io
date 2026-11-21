import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
await pg.goto('file://' + process.cwd() + '/.mock/parthvpatil-mock.html');
const top = await pg.$eval('.bay', e => 0);
await pg.evaluate(y => scrollTo(0, y), top); await pg.waitForTimeout(6000);
console.log('live:', await pg.$$eval('#world.is-live', e => e.length), 'errors:', JSON.stringify(errs));
await pg.screenshot({ path: '.mock/check.png' }); await b.close();
