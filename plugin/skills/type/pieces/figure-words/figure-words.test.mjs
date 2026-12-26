// Run: node --test plugin/skills/type/pieces/figure-words/figure-words.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./figure-words.js');
const { keys } = globalThis.figureWords;

test('keys follow first appearance and repeat for the same part', () => {
  assert.deepEqual([...keys(['p95', 'p50', 'p95', 'deploy'])], [['p95', 1], ['p50', 2], ['deploy', 3]]);
});

test('a fifth key is refused: four underline styles exist', () => {
  assert.equal(keys(['a', 'b', 'c', 'd']).size, 4);
  assert.throws(() => keys(['a', 'b', 'c', 'd', 'e']), RangeError);
});
