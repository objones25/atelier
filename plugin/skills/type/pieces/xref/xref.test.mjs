// Run: node --test plugin/skills/type/pieces/xref/xref.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./xref.js');
const { plan } = globalThis.xref;
const targets = [{ id: 'sec-a', kind: 'section' }, { id: 'fig-a', kind: 'figure' }, { id: 'tab-a', kind: 'table' }, { id: '', kind: 'figure' }, { id: 'fig-b', kind: 'figure' }];

test('numbers each kind on its own, in document order, with or without an id', () => {
  assert.deepEqual(plan(targets, []).labels, ['Section 1', 'Figure 1', 'Table 1', 'Figure 2', 'Figure 3']);
});

test('a reference reads as its target, whether it comes before or after', () => {
  assert.deepEqual(plan(targets, ['fig-b', 'sec-a', 'fig-b']).refs, ['Figure 3', 'Section 1', 'Figure 3']);
});

test('a missing target throws and names it', () => {
  assert.throws(() => plan(targets, ['fig-z']), /fig-z/);
  assert.throws(() => plan(targets, ['']), /no target/);
});

test('two targets with one id throw', () => {
  assert.throws(() => plan([{ id: 'a', kind: 'figure' }, { id: 'a', kind: 'table' }], []), /two targets/);
});

test('a target with no kind throws', () => {
  assert.throws(() => plan([{ id: 'a', kind: '' }], []), /kind/);
});
