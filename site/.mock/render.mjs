// Builds an offline render page (default .mock/render-b1.ts) into dist/_render/ and saves a 2x PNG
// with alpha via `astro preview` on :4400. Usage: node .mock/render.mjs <entry.ts> <out.png> [query]
import { build } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
const [entry = '.mock/render-b1.ts', out = '.mock/render.png', query = ''] = process.argv.slice(2);
await build({ logLevel: 'warn', configFile: false, build: { outDir: resolve('dist/_render'), emptyOutDir: true, minify: false,
  lib: { entry: resolve(entry), formats: ['iife'], name: 'render', fileName: () => 'render.js' }, rollupOptions: { output: { codeSplitting: false } } } });
await mkdir('dist/_render', { recursive: true });
await writeFile('dist/_render/index.html', '<!doctype html><html><body style="margin:0;background:transparent"><script src="render.js"></script></body></html>');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const q = new URLSearchParams(query); const w = Number(q.get('w') ?? 1600), h = Number(q.get('h') ?? 1200);
const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
await pg.goto(`http://127.0.0.1:4400/_render/index.html?${query}`); await pg.waitForFunction(() => window.__done, null, { timeout: 120000 });
await pg.screenshot({ path: out, omitBackground: true }); console.log('wrote', out, JSON.stringify(errs)); await b.close();
