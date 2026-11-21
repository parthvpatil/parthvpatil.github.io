// Rewrites root-relative and absolute links in the Jekyll build so the old site works under /classic/.
// Usage: node scripts/rebase-classic.mjs <dir>   (dir = the Jekyll output, e.g. dist/classic)
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) { console.error('usage: rebase-classic.mjs <dir>'); process.exit(1); }
const ORIGIN = /https?:\/\/parthvpatil\.github\.io\/(?!classic\/)/g;
const ROOTREL = /((?:href|src|action)=["'])\/(?!\/|classic\/)/g;
const CSSURL = /(url\(["']?)\/(?!\/|classic\/)/g;

let files = 0, edits = 0;
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { await walk(p); continue; }
    if (!/\.(html|css|xml)$/.test(e.name)) continue;
    const src = await readFile(p, 'utf8');
    let n = 0;
    const out = src
      .replace(ORIGIN, () => (n++, 'https://parthvpatil.github.io/classic/'))
      .replace(ROOTREL, (_, a) => (n++, `${a}/classic/`))
      .replace(CSSURL, (_, a) => (n++, `${a}/classic/`));
    if (n) { await writeFile(p, out); files++; edits += n; }
  }
}
await walk(root);
console.log(`rebased ${edits} links in ${files} files`);
