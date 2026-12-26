// Screenshots every page folder in an audit directory the same way, reports console errors
// and each page's ground colour, and writes contact.html to compare them side by side.
// Usage, from the repo root: node .claude/skills/gap-audit/scripts/shoot.mjs review/gap-audit/<date>
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';

const arg = process.argv[2];
if (!arg) throw new Error('usage: shoot.mjs <audit dir holding one folder per page>');
const root = resolve(arg);
const dirs = (await readdir(root, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name).sort();
if (!dirs.length) throw new Error(`no page folders in ${root}`);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const p = resolve(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (p !== root && !p.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try {
    const f = (await stat(p)).isDirectory() ? join(p, 'index.html') : p;
    res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }).end(await readFile(f));
  } catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
let failed = 0;
for (const d of dirs) {
  for (const [w, h, full] of [[1440, 900, false], [390, 844, true]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errors = [];
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', e => errors.push(e.message));
    const r = await page.goto(`${base}/${d}/`, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => (errors.push(e.message), null));
    if (r && !r.ok()) errors.push(`HTTP ${r.status()}`);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: join(root, `${d}-${w}.png`), fullPage: full });
    // The first painted background up the tree is the page's ground.
    const ground = await page.evaluate(() => {
      for (const el of [document.body, document.documentElement]) {
        const c = getComputedStyle(el).backgroundColor;
        if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
      }
      return 'none';
    });
    if (errors.length) failed++;
    console.log(`${d}\t${w}\tground ${ground}\t${errors.length ? 'ERRORS: ' + errors.join(' | ').slice(0, 300) : 'no console errors'}`);
    await page.close();
  }
}
await browser.close();
server.close();

const figs = dirs.map(d => `<figure><a href="${d}/"><img src="${d}-1440.png" alt="${d} at 1440"></a><figcaption>${d}</figcaption></figure>`).join('\n');
await writeFile(join(root, 'contact.html'), `<!doctype html><meta charset="utf-8"><title>Gap audit</title>
<style>body{margin:16px;font:14px system-ui;background:#888}div{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0}img{width:100%;display:block}</style>
<div>${figs}</div>`);
console.log(`contact sheet: ${join(root, 'contact.html')}`);
if (failed) process.exitCode = 1;
