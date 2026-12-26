import { test, before, after } from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, piecePath } from './serve.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'serve-'));
const root = join(tmp, 'plugin');
let server, port;
before(async () => {
  mkdirSync(join(root, 'gallery'), { recursive: true });
  mkdirSync(join(root, 'skills', 'motion', 'pieces', 'wake'), { recursive: true });
  writeFileSync(join(root, 'gallery', 'index.html'), '<p>gallery</p>');
  writeFileSync(join(root, 'gallery', 'gallery.js'), '1');
  writeFileSync(join(root, 'gallery', 'gallery.css'), 'a{}');
  writeFileSync(join(root, 'gallery', 'manifest.json'), '{}');
  writeFileSync(join(root, 'skills', 'motion', 'pieces', 'wake', 'demo.html'), 'demo');
  writeFileSync(join(tmp, 'secret.txt'), 'SECRET');
  mkdirSync(join(tmp, 'plugin-evil'));
  writeFileSync(join(tmp, 'plugin-evil', 'x.txt'), 'SECRET');
  symlinkSync(join(tmp, 'secret.txt'), join(root, 'link.txt'));
  server = createServer(root);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  port = server.address().port;
});
after(() => { server.close(); rmSync(tmp, { recursive: true, force: true }); });

// http.request sends the path as written; fetch() would normalize the dots away
const get = (path, method = 'GET', headers) => new Promise((resolve, reject) => {
  request({ host: '127.0.0.1', port, path, method, headers, timeout: 2000 }, (res) => {
    let body = '';
    res.on('data', (d) => { body += d; }).on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
  }).on('error', reject).end();
});

test('serves files with their MIME types', async () => {
  for (const [f, type] of [['index.html', 'text/html'], ['gallery.js', 'text/javascript'], ['gallery.css', 'text/css'], ['manifest.json', 'application/json']]) {
    const r = await get(`/gallery/${f}?theme=riso`);
    assert.equal(r.status, 200, f);
    assert.ok(r.headers['content-type'].startsWith(type), `${f}: ${r.headers['content-type']}`);
  }
});

test('/ redirects to the gallery and keeps the query', async () => {
  const r = await get('/?theme=riso');
  assert.equal(r.status, 302);
  assert.equal(r.headers.location, '/gallery/index.html?theme=riso');
});

test('nothing outside the root is readable', async () => {
  for (const p of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/gallery/..%2f..%2fsecret.txt', '/..%2fplugin-evil%2fx.txt', '/..%5csecret.txt', '/link.txt', `/${tmp}/secret.txt`]) {
    const r = await get(p);
    assert.ok([403, 404].includes(r.status), `${p} -> ${r.status}`);
    assert.ok(!r.body.includes('SECRET'), p);
  }
});

test('bad escapes, directories, missing files and writes are refused', async () => {
  assert.equal((await get('/%')).status, 400);
  assert.equal((await get('/%00')).status, 400);
  assert.equal((await get('/gallery')).status, 404);
  assert.equal((await get('/nope.html')).status, 404);
  assert.equal((await get('/gallery/index.html', 'POST')).status, 405);
});

test('piecePath finds a demo and rejects unknown names', () => {
  assert.equal(piecePath(root, 'wake'), '/skills/motion/pieces/wake/demo.html');
  assert.throws(() => piecePath(root, 'nope'), /no piece "nope"/);
});

test('a path outside the root answers like a missing file, so it does not say what exists', async () => {
  for (const p of ['/..%2fsecret.txt', '/link.txt', '/..%2fplugin-evil%2fx.txt']) assert.equal((await get(p)).status, 404, p);
});

test('only requests addressed to this machine are answered', async () => {
  for (const host of [`127.0.0.1:${port}`, `localhost:${port}`]) assert.equal((await get('/gallery/index.html', 'GET', { host })).status, 200, host);
  for (const host of ['evil.example', `evil.example:${port}`, '127.0.0.1:1', 'localhost']) {
    const r = await get('/gallery/index.html', 'GET', { host });
    assert.equal(r.status, 421, host);
    assert.ok(!r.body.includes('gallery'), host);
  }
});

test('an unknown --piece prints one message and exits 2', () => {
  mkdirSync(join(root, 'scripts'));
  copyFileSync(new URL('serve.mjs', import.meta.url), join(root, 'scripts', 'serve.mjs'));
  mkdirSync(join(root, 'skills', 'foundations', 'assets', 'themes'), { recursive: true });
  const r = spawnSync(process.execPath, [join(root, 'scripts', 'serve.mjs'), '--piece', 'nope', '--no-open'], { encoding: 'utf8', timeout: 5000 });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /^no piece "nope"\. Pieces: wake\n$/);
});
