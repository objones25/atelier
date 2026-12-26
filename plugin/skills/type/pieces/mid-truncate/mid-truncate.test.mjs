// Run: node --test plugin/skills/type/pieces/mid-truncate/mid-truncate.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./mid-truncate.js');
const { shorten } = globalThis.AtelierMidTruncate;

/* a fake ruler: every character, the ellipsis included, is one unit wide */
const room = (n) => (s) => [...s].length <= n;
const id = 'dpl_8GkQ2xV9mT4wLhRn3cZb7aF1';

test('a string that fits is left alone', () => {
  assert.equal(shorten(id, 8, room(100)), id);
  assert.equal(shorten('', 8, room(0)), '');
});

test('keeps the asked tail and gives the rest of the room to the head', () => {
  assert.equal(shorten(id, 6, room(17)), 'dpl_8GkQ2x…Zb7aF1');
});

test('when the room is under twice the tail, both ends share it', () => {
  assert.equal(shorten('abcdefghijklmnopqrstuvwxyz', 8, room(8)), 'abc…wxyz');
});

test('tail 0 is an end ellipsis', () => {
  assert.equal(shorten('abcdefghij', 0, room(5)), 'abcd…');
});

test('no room at all leaves just the ellipsis', () => {
  assert.equal(shorten(id, 8, room(0)), '…');
});

test('never splits a character built from several code units', () => {
  assert.equal(shorten('ab👨‍👩‍👧cdefgh👨‍👩‍👧', 1, (s) => [...new Intl.Segmenter().segment(s)].length <= 5), 'ab👨‍👩‍👧…👨‍👩‍👧');
});

test('measures a bounded number of times', () => {
  let calls = 0;
  shorten('x'.repeat(5000), 8, (s) => (calls++, s.length <= 40));
  assert.ok(calls <= 15, `${calls} measurements`);
});

test('refuses a tail that is not a whole number of characters', () => {
  for (const bad of [-1, 1.5, NaN]) assert.throws(() => shorten(id, bad, room(5)), RangeError);
});
