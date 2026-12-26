// Run: node --test plugin/skills/type/pieces/clauses/clauses.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./clauses.js');
const { number } = globalThis.clauses;
const li = (id, children = [], value) => ({ id, children, value });
const cites = (...a) => number(...a).map((c) => c.cite);

test('four levels: 4, 4(2), 4(2)(a), 4(2)(a)(i)', () => {
  const tree = [li('a', [li('a1'), li('a2', [li('a2a', [li('a2a-i'), li('a2a-ii')])])])];
  tree[0].value = 4;
  assert.deepEqual(cites(tree), ['4', '4(1)', '4(2)', '4(2)(a)', '4(2)(a)(i)', '4(2)(a)(ii)']);
  assert.deepEqual(number(tree).map((c) => c.label), ['4', '(1)', '(2)', '(a)', '(i)', '(ii)']);
});

test('a set value carries on from there, as in a native list', () => {
  assert.deepEqual(cites([li('a'), li('b', [], 7), li('c')]), ['1', '7', '8']);
});

test('letters and romans keep going', () => {
  const many = (n) => Array.from({ length: n }, (_, i) => li(`x${i}`));
  const letters = number([li('p', [li('q', many(28))])]).slice(2).map((c) => c.label);
  assert.deepEqual([letters[0], letters[25], letters[26], letters[27]], ['(a)', '(z)', '(aa)', '(bb)']);
  const romans = number([li('p', [li('q', [li('r', many(14))])])]).slice(3).map((c) => c.label);
  assert.deepEqual([3, 8, 13].map((i) => romans[i]), ['(iv)', '(ix)', '(xiv)']);
});

test('every clause needs its own id, written by the author', () => {
  assert.throws(() => number([li('')]), /clause 1 has no id/);
  assert.throws(() => number([li('a', [li('a')])]), /two clauses/);
});

test('a fifth level and a value below 1 throw', () => {
  assert.throws(() => number([li('1', [li('2', [li('3', [li('4', [li('5')])])])])]), /four levels/);
  assert.throws(() => number([li('a', [], 0)]), RangeError);
});
