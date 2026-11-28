import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const routes = ['work', 'experience', 'about', 'hobbies', 'resume'];
const origin = 'https://akshay09968.github.io';
let pages = 0;

async function checkDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) { await checkDirectory(file); continue; }
    if (entry.name.endsWith('.js')) execFileSync(process.execPath, ['--check', file]);
    if (!entry.name.endsWith('.html')) continue;
    pages++;
    const html = await readFile(file, 'utf8');
    const base = new URL(path.relative(root, file), `${origin}/`);
    for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      if (match[1].startsWith('#')) {
        assert(html.includes(`id="${match[1].slice(1)}"`), `${file}: missing anchor ${match[1]}`);
        continue;
      }
      const url = new URL(match[1], base);
      if (url.origin !== origin) continue;
      assert(!url.pathname.endsWith('.html'), `${file}: link still contains .html: ${match[1]}`);
      let target = path.join(root, decodeURIComponent(url.pathname));
      if ((await stat(target)).isDirectory()) target = path.join(target, 'index.html');
      assert((await stat(target)).isFile(), `${file}: missing target ${match[1]}`);
    }
  }
}

await checkDirectory(root);
for (const route of routes) {
  const page = await readFile(path.join(root, route, 'index.html'), 'utf8');
  assert(page.includes(`<link rel="canonical" href="${origin}/${route}">`), `Missing clean canonical: ${route}`);
  assert(page.includes('<script src="/routes.js"></script>'), `Missing URL normalization: ${route}`);
  const legacy = await readFile(path.join(root, `${route}.html`), 'utf8');
  assert(legacy.includes(`content="0;url=/${route}/"`), `Missing directory redirect: ${route}`);
  assert(legacy.includes(`data-route-redirect="/${route}/"`), `Missing query-preserving redirect: ${route}`);
}
console.log(`Validated JavaScript, ${pages} HTML pages, local links/assets, and ${routes.length} clean routes with legacy redirects.`);
