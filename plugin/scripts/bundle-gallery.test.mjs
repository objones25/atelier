import { test, after } from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { buildBundle, fileBatches, flattenModules, compose } from './bundle-gallery.mjs';

const root = mkdtempSync(join(tmpdir(), 'bundle-'));
after(() => rmSync(root, { recursive: true, force: true }));
const put = (p, s) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), s); };
put('gallery/demo-chrome.js', "const THEMES = ['paper', 'riso'];\nconst FONTS = 'https://fonts.googleapis.com/css2?family=Geist';\n");
put('gallery/index.html', '<!doctype html><html><head></head><body><main></main><script type="module" src="gallery.js"></script></body></html>');
put('gallery/gallery.js', 'const g = 1;');
put('gallery/gallery.css', '.g{}');
put('gallery/dialects.html', '<head><script src="demo-chrome.js" data-no-bar></script></head>');
put('gallery/manifest.json', JSON.stringify({ kits: [{ kit: 'motion', pieces: [{ name: 'wake', demo: 'skills/motion/pieces/wake/demo.html' }] }] }));
for (const f of ['tokens', 'base', 'themes/paper', 'themes/riso']) put(`skills/foundations/assets/${f}.css`, `/*${f}*/`);
put('gallery/qa-summary.json', '{}');
put('skills/foundations/assets/atelier.js', 'window.atelier = {};');
put('skills/motion/pieces/wake/demo.html', '<head><script src="../../../../gallery/demo-chrome.js"></script><link rel="stylesheet" href="wake.css"></head><body><script src="wake.js"></script><script type="module">\nimport { a } from \'./mod.js\';\na();\n</script></body>');
put('skills/motion/pieces/wake/wake.css', '.wake{}');
put('skills/motion/pieces/wake/wake.js', 'const s = "</script>";');
put('skills/motion/pieces/wake/mod.js', "import { b } from './dep.js';\nexport function a() { b(); }\n");
put('skills/motion/pieces/wake/dep.js', 'export const b = () => 1;\n');

const data = (html) => JSON.parse(html.match(/<script type="application\/json" id="bundle">([\s\S]*?)<\/script>/)[1]);

test('the bundle carries every page and the files they load', () => {
  const html = buildBundle(root);
  const d = data(html);
  assert.deepEqual(Object.keys(d.pages).sort(), ['gallery/dialects.html', 'skills/motion/pieces/wake/demo.html']);
  assert.equal(d.files['skills/motion/pieces/wake/wake.js'], 'const s = "</script>";');
  assert.equal(d.files['skills/motion/pieces/wake/wake.css'], '.wake{}');
  assert.ok(html.includes('<title>Atelier library</title>'));
  assert.ok(!/<(script|link)[^>]+(src|href)="(?!about:)/.test(html.replace(/<script\b[\s\S]*?<\/script>/g, (s) => s.slice(0, s.indexOf('>') + 1))), 'shell loads nothing by path');
});

test('the pieces the gallery page is built from go inline, after the runtime', () => {
  put('gallery/index.html', '<head><link rel="stylesheet" href="../skills/motion/pieces/wake/wake.css"><link rel="stylesheet" href="gallery.css"></head><body class="dash"><main></main><script src="../skills/motion/pieces/wake/wake.js"></script><script type="module" src="gallery.js"></script></body>');
  const html = buildBundle(root);
  assert.ok(html.indexOf('.wake{}') < html.indexOf('.g{}'), 'stylesheets in page order');
  assert.ok(html.includes('<body class="dash">'));
  assert.ok(html.indexOf('window.atelier = {};</script>') < html.indexOf('<script>const s = "<\\/script>";</script>'));
  assert.ok(!/<script src=/.test(html));
  put('gallery/index.html', '<!doctype html><html><head></head><body><main></main><script type="module" src="gallery.js"></script></body></html>');
});

test('module imports are inlined, dependencies first', () => {
  const code = data(buildBundle(root)).pages['skills/motion/pieces/wake/demo.html'];
  assert.ok(!/\bimport\b|\bexport\b/.test(code), code);
  assert.ok(code.indexOf('const b =') < code.indexOf('function a()'));
});

test('an import form the flattener cannot rewrite fails loudly', () => {
  assert.throws(() => flattenModules("import x from './dep.js';", 'skills/motion/pieces/wake/demo.html', root), /cannot inline/);
});

test('a missing referenced file fails the build', () => {
  put('skills/motion/pieces/wake/demo.html', '<script src="gone.js"></script>');
  assert.throws(() => buildBundle(root), /gone\.js/);
});

test('publish_files batches hold at most 256 files and start with index.html', () => {
  for (let i = 0; i < 300; i++) put(`skills/motion/pieces/many/f${i}.css`, '');
  const batches = fileBatches(root);
  assert.equal(batches[0][0].as, 'index.html');
  assert.ok(batches.every((b) => b.length <= 256));
  assert.ok(batches.flat().every((f) => f.path.startsWith('/') && !f.as.startsWith('/')));
});

test('publish_files batches leave out everything under a dot folder', () => {
  put('.git/config', 'secret');
  put('skills/motion/.cache/x.css', '');
  const names = fileBatches(root).flat().map((f) => f.as);
  assert.deepEqual(names.filter((n) => n.split('/').some((part) => part.startsWith('.'))), []);
});

test('a stylesheet cannot close its own <style> element', () => {
  const nasty = 'a::after { content: "</style><script>alert(1)</script>"; }';
  const data = { files: { 'a/x.css': nasty }, pages: { 'a/demo.html': '<link rel="stylesheet" href="x.css">' } };
  assert.equal(compose(data, 'a/demo.html', '').match(/<\/style/gi).length, 1);
  put('skills/motion/pieces/wake/demo.html', '<p></p>');
  put('gallery/gallery.css', nasty);
  assert.equal(buildBundle(root).split('</head>')[0].match(/<\/style/gi).length, 1);
});

test('the atlas goes in with its modules inlined and its data in the page', () => {
  put('gallery/atlas.html', '<head><script src="demo-chrome.js" data-no-bar></script></head><body><script type="module" src="atlas.js"></script></body>');
  put('gallery/atlas.js', "import { draw } from './orrery.js';\ndraw(window.ATELIER_ATLAS);\n");
  put('gallery/orrery.js', 'export function draw(a) {}\n');
  put('gallery/atlas.json', JSON.stringify({ nodes: [{ summary: '</script><link rel="stylesheet" href="x">' }] }));
  const page = data(buildBundle(root)).pages['gallery/atlas.html'];
  assert.ok(!/\bimport\b|\bexport\b|src="atlas\.js"/.test(page), page);
  assert.ok(page.indexOf('window.ATELIER_ATLAS=') < page.indexOf('function draw'));
  assert.ok(!page.includes('<link rel'), 'data is escaped');
});
