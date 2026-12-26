import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitRect, focusOf } from '../plugin/gallery/previews.js';

const frame = { width: 384, height: 240 };
const corners = (part, { k, x, y }) => [part.x * k + x, part.y * k + y, (part.x + part.width) * k + x, (part.y + part.height) * k + y];

test('the part shown is whole, inside the frame and centred, whatever its shape', () => {
  for (const part of [{ x: 100, y: 40, width: 700, height: 200 }, { x: 0, y: 0, width: 300, height: 900 }, { x: 200, y: 300, width: 400, height: 250 }]) {
    const [l, t, r, b] = corners(part, fitRect(part, frame));
    assert.ok(l >= -1e-9 && t >= -1e-9 && r <= 384 + 1e-9 && b <= 240 + 1e-9);
    assert.ok(Math.abs(l - (384 - r)) < 1e-9 && Math.abs(t - (240 - b)) < 1e-9);
  }
});

test('a small part is enlarged, but not without limit', () => {
  assert.equal(fitRect({ x: 0, y: 0, width: 480, height: 300 }, frame).k, .8);
  assert.equal(fitRect({ x: 0, y: 0, width: 20, height: 10 }, frame).k, 2.6 * .4);
});

test('a creature demo previews the drawing, not just the headline above it', () => {
  const stage = { left: 0, top: 300, right: 900, bottom: 710 };
  const doc = { querySelector: (selector) => (selector.includes('.creature__stage') ? { getBoundingClientRect: () => stage } : null) };
  assert.deepEqual(focusOf(doc), stage);
});
