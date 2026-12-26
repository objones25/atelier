// Run: node --test plugin/skills/type/pieces/footnote-pop/footnote-pop.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./footnote-pop.js');
const { place } = globalThis.footnotePop;
const view = { width: 390, height: 800 };
const size = { width: 300, height: 120 };

test('opens below the marker', () => {
  assert.deepEqual(place({ left: 40, top: 100, bottom: 120 }, size, view), { left: 24, top: 126 });
});

test('stays inside the viewport at both sides', () => {
  assert.equal(place({ left: 2, top: 100, bottom: 120 }, size, view).left, 8);
  assert.equal(place({ left: 385, top: 100, bottom: 120 }, size, view).left, 82);
});

test('flips above when there is no room below, and never leaves the top', () => {
  assert.equal(place({ left: 40, top: 760, bottom: 780 }, size, view).top, 634);
  assert.equal(place({ left: 40, top: 50, bottom: 70 }, { width: 300, height: 780 }, view).top, 8);
});
