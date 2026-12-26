import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scopeFromFiles, failedCells, mergeReport, QUICK_THEMES, QUICK_WIDTHS } from './qa-plan.mjs';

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
