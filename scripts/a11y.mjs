// Runs axe-core (WCAG 2.2 A/AA rules) on the gallery and every demo, in a light and a dark theme.
// Writes review/a11y.json and prints counts. Exits 1 on any serious or critical violation.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { createRequire } from 'node:module';

const ROOT = new URL('../plugin/', import.meta.url).pathname;
const REVIEW = new URL('../review', import.meta.url).pathname;
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const p = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(0);
const base = `http://localhost:${server.address().port}`;
const dirs = (p) => existsSync(p) ? readdirSync(p).filter((d) => statSync(join(p, d)).isDirectory()) : [];
const pages = ['gallery/index.html'];
for (const kit of dirs(join(ROOT, 'skills'))) for (const p of dirs(join(ROOT, 'skills', kit, 'pieces'))) {
  const demo = join(ROOT, 'skills', kit, 'pieces', p, 'demo.html');
  if (existsSync(demo)) pages.push(relative(ROOT, demo));
}
const only = process.argv[2];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
const results = [];
let blocking = 0;
for (const path of pages.filter((p) => !only || p.includes(only))) {
  for (const theme of ['paper', 'nocturne']) {
    const page = await ctx.newPage();
    await page.goto(`${base}/${path}?bare&theme=${theme}`, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    await page.addScriptTag({ content: AXE });
    const r = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
    for (const v of r.violations) {
      const serious = ['serious', 'critical'].includes(v.impact);
      if (serious) blocking++;
      results.push({ page: path, theme, id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' — ' + n.failureSummary.split('\n').slice(1, 2).join('')) });
    }
    await page.close();
  }
}
await browser.close(); server.close();
mkdirSync(REVIEW, { recursive: true });
writeFileSync(join(REVIEW, 'a11y.json'), JSON.stringify(results, null, 2));
const byPage = {};
for (const r of results) (byPage[r.page] ??= []).push(`${r.theme}:${r.id}(${r.impact},${r.nodes.length})`);
for (const [p, v] of Object.entries(byPage)) console.log(p.replace(/^skills\//, ''), '\n   ', v.join(' '));
console.log(`\naxe: ${pages.length} pages x 2 themes, ${results.length} violation groups, ${blocking} serious/critical`);
process.exit(blocking ? 1 : 0);
