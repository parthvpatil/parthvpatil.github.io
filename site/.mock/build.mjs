// Builds one self-contained HTML mock of the home page: inline CSS, inline JS (all scenes), base64 images.
import { build } from 'vite';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const here = resolve('.mock');
const PAGE = process.argv[2] || 'index.html', ENTRY = process.argv[3] || 'entry.ts', OUT = process.argv[4] || 'parthvpatil-mock.html';
await build({ logLevel: 'warn', configFile: false, build: {
  outDir: resolve(here, 'out'), emptyOutDir: true, minify: true,
  lib: { entry: resolve(here, ENTRY), formats: ['iife'], name: 'mock', fileName: () => 'bundle.js' },
  rollupOptions: { output: { codeSplitting: false } },
}});
let html = await readFile('dist/' + PAGE, 'utf8');
const js = await readFile(resolve(here, 'out/bundle.js'), 'utf8');
// Inline Astro's CSS files.
for (const m of [...html.matchAll(/<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)"[^>]*>/g)]) {
  { const css = await readFile('dist' + m[1], 'utf8'); html = html.replace(m[0], () => `<style>${css}</style>`); }
}
// Drop Astro's own module scripts, add the single bundle.
html = html.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/g, '').replace(/<script type="module">[\s\S]*?<\/script>/g, '');
// EMBED_ISLAND=1: put every public/island asset (tree_01 aliased to tree_02 to stay under the 25 MB artifact cap) in window.__ISLAND_ASSETS as a data URI (see src/scenes/assets.ts).
if (process.env.EMBED_ISLAND) {
  const { readdir: rd } = await import('node:fs/promises'); const map = {};
  const mime = (f) => f.endsWith('.webp') ? 'image/webp' : f.endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream';
  for (const dir of ['models', 'b1', 'tex', 'hdri']) for (const f of await rd(`public/island/${dir}`)) if (/\.(glb|webp|hdr)$/.test(f) && f !== 'island_tree_01.glb')
    map[`${dir}/${f}`] = `data:${mime(f)};base64,${(await readFile(`public/island/${dir}/${f}`)).toString('base64')}`;
  html = html.replace('</body>', () => `<script>window.__ISLAND_ASSETS=${JSON.stringify(map)};__ISLAND_ASSETS['models/island_tree_01.glb']=__ISLAND_ASSETS['models/island_tree_02.glb']</script></body>`);
}
html = html.replace('</body>', () => `<script>${js.replace(/<\/script/g, '<\\/script')}</script></body>`);
// Inline images as data URIs.
for (const f of await readdir('public/media')) {
  const b64 = (await readFile(`public/media/${f}`)).toString('base64');
  html = html.replaceAll(`/media/${f}`, `data:image/webp;base64,${b64}`);
}
// In the mock, inner pages don't exist: point them at the live classic site / disable.
html = html.replaceAll('href="/classic/"', 'href="https://parthvpatil.github.io/" target="_blank"');
html = html.replace('<body>', '<body><div style="position:fixed;z-index:50;right:12px;bottom:12px;font:11px JetBrains Mono,monospace;letter-spacing:.06em;background:#a3e635;color:#0b0d10;padding:6px 9px">MOCK · single page · inner links disabled</div>');
await writeFile(resolve(here, OUT), html);
console.log('wrote', (html.length / 1024).toFixed(0) + ' KB', 'scripts:', (html.match(/<script/g) || []).length);
