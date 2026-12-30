import { test, after } from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAtlas, tokensRead, displayName } from './atlas-data.mjs';

const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

// files: { 'kit/piece/file': text }, on top of a tiny foundation
function lab(files) {
  const root = mkdtempSync(join(tmpdir(), 'atlas-'));
  roots.push(root);
  const put = (p, s) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), s); };
  put('skills/foundations/assets/tokens.css', ':root { /* --ghost: 0 */ --ink: black; --accent: red; --line: gray; --frame: 1px solid var(--line); }');
  put('skills/foundations/assets/themes/paper.css', '[data-theme="paper"] { --accent: blue; --hover-lift: 0; }');
  for (const [p, s] of Object.entries(files)) {
    if (p.startsWith('!')) put(`skills/${p.slice(1)}`, s);
    else { const [kit, piece, file] = p.split('/'); put(`skills/${kit}/pieces/${piece}/${file}`, s); }
  }
  return root;
}
const piece = (path, extra = {}) => ({ [`${path}/demo.html`]: '<p>demo</p>', [`${path}/README.md`]: `# ${path.split('/')[1]}\n\nA thing.\n`, ...extra });
const link = (atlas, src, dst) => atlas.links.find((l) => l.src === src && l.dst === dst);

test('a demo that loads another piece file is a loads link; its own files and navigation links are not', () => {
  const a = buildAtlas(lab({
    ...piece('components/alpha', { 'components/alpha/demo.html': '<link rel="stylesheet" href="../beta/beta.css"><script src="alpha.js"></script><a href="../gamma/demo.html">see</a>' }),
    ...piece('components/beta'), ...piece('components/gamma'),
  }));
  assert.deepEqual(a.links, [{ src: 'alpha', dst: 'beta', kinds: ['loads'] }]);
});

test('a js import of another piece is a loads link', () => {
  const a = buildAtlas(lab({ ...piece('components/alpha', { 'components/alpha/alpha.js': "import { b } from '../beta/beta.js';\n" }), ...piece('components/beta') }));
  assert.deepEqual(link(a, 'alpha', 'beta').kinds, ['loads']);
});

test('js that uses another piece global or custom element is a uses link; comments are not', () => {
  const a = buildAtlas(lab({
    ...piece('components/step-form', { 'components/step-form/step-form.js': "if (!window.formCheck) throw 1; formCheck(x); // toastStack() would be nice\nconst c = 'scrub-number, input';\n/* <log-tail> */" }),
    ...piece('components/form-check', { 'components/form-check/form-check.js': 'window.formCheck = formCheck;' }),
    ...piece('components/toast-stack', { 'components/toast-stack/toast-stack.js': 'window.toastStack = toastStack;' }),
    ...piece('components/scrub-number', { 'components/scrub-number/scrub-number.js': "customElements.define('scrub-number', X);" }),
    ...piece('components/log-tail', { 'components/log-tail/log-tail.js': "customElements.define('log-tail', Y);" }),
  }));
  assert.deepEqual(a.links.map((l) => `${l.src}>${l.dst}:${l.kinds}`), ['step-form>form-check:uses', 'step-form>scrub-number:uses']);
});

test('functions registered on atelierViz count as globals', () => {
  const a = buildAtlas(lab({
    ...piece('dataviz/fan-chart', { 'dataviz/fan-chart/fan-chart.js': 'const v = g.atelierViz; v.lineChart([]);' }),
    ...piece('dataviz/line-chart', { 'dataviz/line-chart/line-chart.js': 'const v = g.atelierViz; v.lineChart = (s) => s; v.summary = (s) => s;' }),
    ...piece('dataviz/uptime-strip', { 'dataviz/uptime-strip/uptime-strip.js': 'const summary = []; summary.push(1);' }),
  }));
  assert.deepEqual(a.links, [{ src: 'fan-chart', dst: 'line-chart', kinds: ['uses'] }]);
});

test('a README that names another piece file or says it needs one is a needs link; Versions is ignored', () => {
  const a = buildAtlas(lab({
    ...piece('components/alpha', { 'components/alpha/README.md': '# Alpha\n\nNeeds the `beta` piece.\n\n```html\n<script src="gamma.js"></script>\n```\n\n## Versions\nOnce used delta.js.\n' }),
    ...piece('components/beta'), ...piece('components/gamma'), ...piece('components/delta'),
  }));
  assert.deepEqual(a.links.map((l) => `${l.dst}:${l.kinds}`), ['beta:needs', 'gamma:needs']);
});

test('links to missing pieces are dropped with a warning', () => {
  const a = buildAtlas(lab(piece('components/alpha', {
    'components/alpha/demo.html': '<script src="../gone/gone.js"></script>',
    'components/alpha/README.md': '# A\n\nNeeds `nowhere`.\n',
  })));
  assert.deepEqual(a.links, []);
  assert.match(a.warnings.join('\n'), /alpha.*gone/);
  assert.match(a.warnings.join('\n'), /alpha.*nowhere/);
});

test('token extraction: fallbacks, JS reads, comments and writes', () => {
  const names = new Set(['--ink', '--accent', '--line']);
  assert.deepEqual(tokensRead('.a { color: var(--x, var(--accent, var( --ink))); /* var(--line) */ }', 'css', names), ['--accent', '--ink']);
  assert.deepEqual(tokensRead("g.getPropertyValue('--line'); token(el, '--ink'); el.style.setProperty('--accent', 'red'); // '--accent'\n", 'js', names), ['--ink', '--line']);
});

test('a token name built in a template reads every token it can name', () => {
  const names = new Set(['--viz-1', '--viz-2', '--viz-seq-hi']);
  assert.deepEqual(tokensRead('el.style.color = `var(--viz-${i})`;', 'js', names), ['--viz-1', '--viz-2']);
});

test('a piece whose name starts with "test" after a hyphen still has its files read', () => {
  const a = buildAtlas(lab(piece('type/type-tester', { 'type/type-tester/type-tester.css': '.a { color: var(--ink); }', 'type/type-tester/type-tester.test.mjs': "'--accent'" })));
  assert.deepEqual(a.nodes[0].tokens, ['--ink']);
});

test('a piece token list excludes its knobs and unknown names, and records kit core reads apart', () => {
  const a = buildAtlas(lab({
    ...piece('dataviz/alpha', {
      'dataviz/alpha/demo.html': '<link href="../../assets/core.css" rel="stylesheet"><link href="../../assets/demo.css" rel="stylesheet">',
      'dataviz/alpha/alpha.css': '.alpha { color: var(--alpha-ink, var(--ink)); gap: var(--nope); }',
      'dataviz/alpha/alpha.v1.css': '.alpha { color: var(--accent); }',
    }),
    '!dataviz/assets/core.css': '.core { border: var(--frame); color: var(--ink); }',
    '!dataviz/assets/demo.css': '.demo { color: var(--accent); }',
  }));
  assert.deepEqual(a.nodes[0].tokens, ['--ink']);
  assert.deepEqual(a.nodes[0].viaCore, ['--frame']);
  assert.ok(a.tokens.includes('--hover-lift') && !a.tokens.includes('--ghost'));
});

test('a layout is a derived item whose basis is what its demo composes', () => {
  const a = buildAtlas(lab({
    ...piece('layouts/shell', { 'layouts/shell/demo.html': '<script src="../../../components/pieces/alpha/alpha.js"></script>' }),
    ...piece('layouts/bare'), ...piece('components/alpha'),
  }));
  const node = (id) => a.nodes.find((n) => n.id === id);
  assert.deepEqual(node('shell').basis, ['alpha']);
  assert.equal(node('bare').basis, undefined);
  assert.equal(node('alpha').area, 'components');
});

test('the summary is the first README paragraph as plain text', () => {
  const a = buildAtlas(lab(piece('type/alpha', { 'type/alpha/README.md': '# A\n\nUse `x` for [this](u.md),\n**not** that.\n\nMore.\n' })));
  assert.equal(a.nodes[0].summary, 'Use x for this, not that.');
});

test('the real library', () => {
  const root = fileURLToPath(new URL('../plugin/', import.meta.url));
  const a = buildAtlas(root);
  const onDisk = readdirSync(join(root, 'skills')).flatMap((k) => {
    const p = join(root, 'skills', k, 'pieces');
    return existsSync(p) ? readdirSync(p).filter((d) => existsSync(join(p, d, 'demo.html'))) : [];
  });
  assert.equal(a.nodes.length, onDisk.length);
  assert.ok(a.nodes.length >= 119);
  const ids = new Set(a.nodes.map((n) => n.id));
  for (const l of a.links) assert.ok(ids.has(l.src) && ids.has(l.dst), `${l.src} > ${l.dst}`);
  for (const [s, d] of [['tune-panel', 'scrub-number'], ['status-page', 'uptime-strip'], ['step-form', 'form-check']]) assert.ok(link(a, s, d), `${s} > ${d}`);
});

test('the committed atlas.json matches the pieces, because the router finds pieces only there', () => {
  const root = fileURLToPath(new URL('../plugin/', import.meta.url));
  const { warnings, ...built } = buildAtlas(root);
  const committed = JSON.parse(readFileSync(join(root, 'gallery/atlas.json'), 'utf8'));
  assert.deepStrictEqual(committed, JSON.parse(JSON.stringify(built)), 'gallery/atlas.json is stale: run node scripts/atlas-data.mjs');
});

test('a piece is named by its README heading, or by its folder name in words', () => {
  assert.equal(displayName('# Split-flap board\n\nText.', 'split-flap'), 'Split-flap board');
  assert.equal(displayName('# connector-lines\n', 'connector-lines'), 'Connector lines');
  assert.equal(displayName('', 'draw-in'), 'Draw in');
});
