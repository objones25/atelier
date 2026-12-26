import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scopeFromFiles, failedCells, mergeReport, referencesIn, changedSince, releaseMerge, unknownArgs, QUICK_THEMES, QUICK_WIDTHS } from './qa-plan.mjs';

const pages = [
  { name: 'gallery', path: 'gallery/index.html' },
  { name: 'atlas', path: 'gallery/atlas.html' },
  { name: 'line-chart', path: 'skills/dataviz/pieces/line-chart/demo.html' },
  { name: 'fan-chart', path: 'skills/dataviz/pieces/fan-chart/demo.html' },
  { name: 'toast-stack', path: 'skills/components/pieces/toast-stack/demo.html' },
];
const names = (scope) => [...scope.keys()].sort();

test('a piece file scopes to that piece in every theme', () => {
  const s = scopeFromFiles(['plugin/skills/dataviz/pieces/line-chart/line-chart.js'], pages);
  assert.deepEqual(names(s), ['line-chart']);
  assert.equal(s.get('line-chart'), 'all');
});

test('a kit asset scopes to every piece in that kit', () => {
  assert.deepEqual(names(scopeFromFiles(['plugin/skills/dataviz/assets/viz-core.js'], pages)), ['fan-chart', 'line-chart']);
});

test('a theme file scopes to every page, in that theme only', () => {
  const s = scopeFromFiles(['plugin/skills/foundations/assets/themes/riso.css'], pages);
  assert.deepEqual(names(s), pages.map((p) => p.name).sort());
  assert.deepEqual([...s.get('gallery')], ['riso']);
});

test('tokens, base styles and the shared demo chrome reach everything', () => {
  for (const f of ['plugin/skills/foundations/assets/tokens.css', 'plugin/skills/foundations/assets/base.css', 'plugin/gallery/demo-chrome.js']) {
    const s = scopeFromFiles([f], pages);
    assert.equal(s.size, pages.length, f);
    assert.ok([...s.values()].every((v) => v === 'all'), f);
  }
});

test('gallery files scope to the gallery pages only', () => {
  assert.deepEqual(names(scopeFromFiles(['plugin/gallery/orrery.js'], pages)), ['atlas', 'gallery']);
});

test('docs, tests and dev scripts scope to nothing', () => {
  const s = scopeFromFiles(['plugin/skills/dataviz/SKILL.md', 'plugin/skills/dataviz/pieces/line-chart/README.md',
    'plugin/skills/dataviz/pieces/line-chart/test.mjs', 'plugin/skills/dataviz/pieces/line-chart/line-chart.test.mjs', 'scripts/check.mjs', 'README.md'], pages);
  assert.equal(s.size, 0);
});

test('a whole-theme change merges with a single-theme change instead of narrowing it', () => {
  const s = scopeFromFiles(['plugin/skills/dataviz/pieces/line-chart/line-chart.css', 'plugin/skills/foundations/assets/themes/riso.css'], pages);
  assert.equal(s.get('line-chart'), 'all');
  assert.deepEqual([...s.get('fan-chart')], ['riso']);
});

test('failed cells come back from the report, one per piece, width, theme and mode', () => {
  const report = { failures: [
    { piece: 'line-chart', kind: 'overlap', at: 'a', where: ['1440/riso', '390/paper/forced-colors'] },
    { piece: 'line-chart', kind: 'axe', at: 'b', where: ['1440/riso'] },
  ] };
  assert.deepEqual(failedCells(report), [
    { piece: 'line-chart', width: 1440, theme: 'riso', mode: 'normal' },
    { piece: 'line-chart', width: 390, theme: 'paper', mode: 'forced-colors' },
  ]);
});

test('merging a re-run clears fixed cells, keeps cells not re-run, and adds new failures', () => {
  const old = { summary: { date: '2026-12-25', loads: 100, failures: 2 }, failures: [
    { piece: 'line-chart', kind: 'overlap', at: 'a', detail: 'x', where: ['1440/riso', '1024/riso'] },
    { piece: 'toast-stack', kind: 'axe', at: 'b', detail: 'y', where: ['390/paper'] },
  ] };
  const rerun = [{ piece: 'line-chart', width: 1440, theme: 'riso', mode: 'normal' }, { piece: 'toast-stack', width: 390, theme: 'paper', mode: 'normal' }];
  const fresh = [{ piece: 'toast-stack', kind: 'clip', at: 'c', detail: 'z', where: ['390/paper'] }];
  const merged = mergeReport(old, rerun, fresh, '2026-12-26');
  assert.deepEqual(merged.failures.map((r) => [r.piece, r.kind, r.where]), [
    ['line-chart', 'overlap', ['1024/riso']],
    ['toast-stack', 'clip', ['390/paper']],
  ]);
  assert.equal(merged.summary.failures, 2);
  assert.equal(merged.summary.loads, 100);
  assert.equal(merged.summary.date, '2026-12-25');
  assert.equal(merged.summary.rechecked, '2026-12-26');
});

test('quick mode is four contrasting themes at a desktop and a phone width', () => {
  assert.deepEqual(QUICK_THEMES, ['paper', 'nocturne', 'riso', 'brutalist']);
  assert.deepEqual(QUICK_WIDTHS, [1440, 390]);
});

test('references are read from markup, imports and CSS, resolved from the file that names them', () => {
  const known = new Set(['plugin/skills/a/pieces/x/x.css', 'plugin/skills/a/pieces/x/x.js', 'plugin/skills/a/assets/core.js', 'plugin/skills/a/assets/tile.png']);
  const text = `<link href="x.css"><script src="./x.js?v=2"></script> import { y } from '../../assets/core.js'; background: url(../../assets/tile.png); 'missing.js'`;
  assert.deepEqual(referencesIn('plugin/skills/a/pieces/x/demo.html', text, known).sort(), [...known].sort());
});

test('a change reaches the pages that use the file, through any number of files', () => {
  const refs = new Map([
    ['plugin/skills/components/pieces/toast-stack/demo.html', ['plugin/skills/dataviz/pieces/line-chart/line-chart.js']],
    ['plugin/skills/dataviz/pieces/line-chart/line-chart.js', ['plugin/skills/shared/assets/core.js']],
  ]);
  const s = scopeFromFiles(['plugin/skills/shared/assets/core.js'], pages, refs);
  assert.deepEqual(names(s), ['line-chart', 'toast-stack']);
});

test('a theme reaches pages that use it through another file in that theme only', () => {
  const refs = new Map([['plugin/skills/dataviz/assets/print.css', ['plugin/skills/foundations/assets/themes/riso.css']]]);
  const s = scopeFromFiles(['plugin/skills/foundations/assets/themes/riso.css'], pages, refs);
  assert.deepEqual([...s.get('line-chart')], ['riso']);
});

test('files changed since the baseline are the added, removed and edited ones', () => {
  assert.deepEqual(changedSince({ same: '1', edited: '1', removed: '1' }, { same: '1', edited: '2', added: '1' }).sort(), ['added', 'edited', 'removed']);
});

const baseline = () => ({
  summary: { date: '2026-12-25', pages: 3, loads: 30, themes: ['paper', 'riso'], failures: 3 },
  pageNames: ['line-chart', 'toast-stack', 'old-piece'],
  files: { a: '1' },
  failures: [
    { piece: 'line-chart', kind: 'axe', at: 'a', detail: 'x', where: ['390/riso'] },
    { piece: 'toast-stack', kind: 'clip', at: 'b', detail: 'y', where: ['390/paper'] },
    { piece: 'old-piece', kind: 'clip', at: 'c', detail: 'z', where: ['390/paper'] },
  ],
});
const release = (over) => releaseMerge(baseline(), {
  cells: [{ piece: 'line-chart', width: 390, theme: 'riso', mode: 'normal' }, { piece: 'new-piece', width: 390, theme: 'paper', mode: 'normal' }],
  rows: [{ piece: 'new-piece', kind: 'overlap', at: 'd', detail: 'w', where: ['390/paper'] }],
  pageNames: ['line-chart', 'toast-stack', 'new-piece'], themes: ['paper', 'riso'], loads: 36, date: '2026-12-26', since: 'v1.0.0', files: { a: '2' },
  ...over,
});

test('a release run re-checks what it ran, carries the rest, counts new pages and drops removed ones', () => {
  const r = release();
  assert.deepEqual(r.failures.map((f) => [f.piece, f.kind]), [['new-piece', 'overlap'], ['toast-stack', 'clip']]);
  assert.equal(r.summary.pages, 3);
  assert.equal(r.summary.loads, 36);
  assert.equal(r.summary.failures, 2);
  assert.equal(r.summary.date, '2026-12-26');
  assert.deepEqual(r.summary.release, { since: 'v1.0.0', rerunPages: 2 });
  assert.deepEqual(r.summary.byKind, { overlap: 1, clip: 1 });
  assert.deepEqual(r.pageNames, ['line-chart', 'toast-stack', 'new-piece']);
  assert.deepEqual(r.files, { a: '2' });
});

test('a release run refuses a missing or unusable baseline and says to run a full run', () => {
  const given = { cells: [], rows: [], pageNames: [], themes: [], loads: 0, date: 'd', since: 'v1', files: {} };
  for (const bad of [null, { summary: {}, failures: [] }]) assert.throws(() => releaseMerge(bad, given), /full run/);
});

test('a release run refuses a page that neither ran nor is in the baseline', () => {
  assert.throws(() => release({ pageNames: ['line-chart', 'never-run'] }), /never-run/);
});

test('re-running failed cells keeps what the baseline was run against', () => {
  const merged = mergeReport(baseline(), [], [], '2026-12-26');
  assert.deepEqual(merged.files, { a: '1' });
  assert.deepEqual(merged.pageNames, baseline().pageNames);
});

test('a link to a page is navigation; only an embedded page is a dependency', () => {
  const known = new Set(['plugin/gallery/index.html', 'plugin/gallery/atlas.html']);
  assert.deepEqual(referencesIn('plugin/gallery/demo-chrome.js', `back.href = new URL('index.html', here); <a href="atlas.html">`, known), []);
  assert.deepEqual(referencesIn('plugin/gallery/gallery.js', 'else frame.src = `atlas.html?bare&theme=${themeNow()}`;', known), ['plugin/gallery/atlas.html']);
});

test('a misspelled or unsplit argument is reported, so it cannot start a full run by accident', () => {
  assert.deepEqual(unknownArgs(['--changed', 'v1.0.0', '--release', '--jobs', '4']), []);
  assert.deepEqual(unknownArgs(['--changed v1.0.0 --release']), ['--changed v1.0.0 --release']);
  assert.deepEqual(unknownArgs(['--quik', '--piece', 'atlas']), ['--quik']);
  assert.deepEqual(unknownArgs(['atlas']), ['atlas']);
});
