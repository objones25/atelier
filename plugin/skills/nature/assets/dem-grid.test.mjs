import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
await import('./dem-grid.js');
const { dem } = globalThis.atelierNature;
const JOERD = 'https://github.com/tilezen/joerd/blob/master/docs/formats.md';
const pack64 = (h, cols) => deflateRawSync(dem.pack(h, cols)).toString('base64');

test(`heights survive the grid coding in 4 m steps, cliffs that need the 16-bit escape included (terrarium tiles: ${JOERD})`, async () => {
  const cols = 7, h = Array.from({ length: cols * 5 }, (_, i) => (i % 9 === 4 ? 4190 : 2000 + 13 * i) - (i % 11 === 3 ? 3000 : 0));
  const got = await dem.unpack(pack64(h, cols), cols, h.length);
  assert.equal(got.length, h.length);
  got.forEach((v, i) => assert.ok(Math.abs(v - h[i]) <= 2, `cell ${i}: ${v}, wanted ${h[i]}`));
});

test(`a grid of the wrong length is refused (${JOERD})`, async () => {
  const h = Array.from({ length: 20 }, (_, i) => 100 * i);
  await assert.rejects(dem.unpack(pack64(h, 5), 5, 25), RangeError);
  await assert.rejects(dem.unpack(pack64(h, 5), 5, 15), RangeError);
});

test(`rows: 32 spaced geometrically from 100 m, then 96 evenly to 1500 m past the summit (design values over ${JOERD})`, () => {
  const d = dem.rows(14400);
  assert.equal(d.length, 128);
  assert.equal(d[0], 100);
  assert.ok(Math.abs(d[32] - 9400) < 1e-6 && Math.abs(d[127] - 15900) < 1e-6);
  assert.ok(d.every((v, i) => !i || v > d[i - 1]));
  assert.ok(Math.abs(dem.rows(4500)[32] - 2250) < 1e-6);
});
