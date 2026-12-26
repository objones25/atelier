// Screenshot any repo page: node scripts/shot.mjs <path-from-repo-root> <out.png> [theme] [width] [--dark-forge]
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
const ROOT = new URL('..', import.meta.url).pathname;
const [, , path, out, theme = 'paper', width = '1280', height = '900'] = process.argv;
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const p = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(0);
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: +width, height: +height } });
pg.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
pg.on('pageerror', (e) => console.log('pageerror:', e.message));
await pg.goto(`http://localhost:${server.address().port}/${path}${path.includes('?') ? '&' : '?'}theme=${theme}`, { waitUntil: 'networkidle' });
await pg.waitForTimeout(800);
await pg.screenshot({ path: out, fullPage: true });
await b.close(); server.close();
