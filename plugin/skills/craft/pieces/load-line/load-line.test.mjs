import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./load-line.js');
const L = globalThis.atelierLoadLine;
const CFR = 'https://www.ecfr.gov/current/title-46/chapter-I/subchapter-E/part-42/subpart-42.13';
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a}, wanted ${b}`);
const SAMPLE = { name: 'Archive storage', value: '78', max: '100', unit: 'TB', limits: '[["Normal",80],["Quarter end",72],["Holiday peak",88]]', now: 'Quarter end' };
const at = (extra) => L.model({ ...SAMPLE, ...extra });

test('the limit in force is the one named by now, or the first', () => {
  assert.equal(at({}).now.name, 'Quarter end');
  assert.equal(at({ now: null }).now.name, 'Normal');
  assert.equal(at({}).main.name, 'Normal', 'the ring stays on the first limit');
});

test('status is measured against the limit in force; exactly at it is not over', () => {
  assert.equal(L.status(at({})), '6\u00a0TB over the Quarter end limit');
  assert.equal(L.status(at({ now: 'Normal' })), '2\u00a0TB under the Normal limit');
  assert.equal(L.status(at({ value: '72' })), 'At the Quarter end limit');
  assert.equal(L.over(at({ value: '72' })), false);
  assert.equal(L.over(at({ value: '72.01' })), true);
});

test('numbers carry enough digits that what is over never looks equal, and nothing looks like zero that is not', () => {
  assert.equal(L.status(at({ value: '72.004' })), '0.004\u00a0TB over the Quarter end limit');
  assert.equal(L.status(at({ value: '71.996' })), '0.004\u00a0TB under the Quarter end limit');
  const fine = L.model({ value: '99.9995', unit: '%', limits: '[["stretch",99.999]]' });
  assert.equal(L.describe(fine), 'Load: 99.9995 of 100\u00a0%. 0.0005\u00a0% over the stretch limit. Limits: stretch 99.999\u00a0% (in force).');
  const small = L.describe(L.model({ value: '0.004', max: '0.01', limits: '[["soft",0.003]]' }));
  assert.match(small, /^Load: 0\.004 of 0\.01\. 0\.001 over the soft limit\./);
  assert.match(L.describe(at({ value: '100.001' })), /0\.001\u00a0TB past capacity/);
  assert.match(L.describe(at({ value: '78.123456' })), /78\.12 of 100/, 'and no more digits than that');
});

test('a difference that is only floating point noise is at the limit', () => {
  const m = L.model({ value: String(0.1 + 0.2), max: '1', limits: '[["soft",0.3]]' });
  assert.equal(L.status(m), 'At the soft limit');
  assert.equal(L.over(m), false);
});

test('a missing value is no reading, never zero and never under a limit', () => {
  for (const value of [null, undefined, '', '  ']) {
    const m = at({ value });
    assert.equal(m.value, null);
    assert.equal(L.status(m), '');
    assert.equal(L.over(m), false);
    assert.match(L.describe(m), /no reading/i);
  }
  assert.equal(at({ value: '0' }).value, 0);
});

test('describe gives the value, the capacity, the standing and the other limits', () => {
  assert.equal(L.describe(at({})), 'Archive storage: 78 of 100\u00a0TB. 6\u00a0TB over the Quarter end limit. Limits: Quarter end 72\u00a0TB (in force), Normal 80\u00a0TB, Holiday peak 88\u00a0TB.');
  assert.match(L.describe(at({ value: '104' })), /4\u00a0TB past capacity/);
});

test('bad input throws a RangeError that names it', () => {
  for (const [extra, what] of [
    [{ value: 'lots' }, /value/], [{ value: 'Infinity' }, /value/], [{ value: '-1' }, /value/],
    [{ max: '0' }, /max/], [{ min: '100' }, /min/], [{ min: '75' }, /Quarter end/],
    [{ limits: null }, /limits/], [{ limits: '[]' }, /limits/], [{ limits: '{' }, /limits/], [{ limits: '[["Normal","80"]]' }, /limits/],
    [{ limits: '[["Normal",80],["Normal",70]]', now: null }, /Normal.*twice/], [{ limits: '[["Normal",120]]', now: null }, /Normal/],
    [{ limits: JSON.stringify(Array.from({ length: 7 }, (_, i) => [`L${i}`, 50 + i])), now: null }, /limits/],
    [{ now: 'Winter' }, /now/],
  ]) assert.throws(() => at(extra), (e) => e instanceof RangeError && what.test(e.message), JSON.stringify(extra));
});

test('depth is linear: capacity at the deck, min at the keel end, more load means a higher water line', () => {
  const y = L.yScale({ min: 40, max: 100 }, 50, 350);
  near(y(100), 50); near(y(40), 350); near(y(70), 200);
});

test(`the mark: ring 12 in across and 1 in wide, an 18 in line with its upper edge through the centre (${CFR}#p-42.13-25(a))`, () => {
  const k = L.mark(10, 0, 200, [200]);
  near(2 * (k.ring.r + k.ring.w / 2), 120); near(k.ring.w, 10);
  near(k.line.w, 180); near(k.line.h, 10);
  near(k.line.x + k.line.w / 2, 0); near(k.line.y, 200);
});

test(`the other limits: 9 in lines forward of an upright 21 in from the ring, each by its upper edge (${CFR}#p-42.13-30(a))`, () => {
  const k = L.mark(10, 0, 200, [150, 200, 240]);
  near(k.post.x + k.post.w / 2, 210); near(k.post.w, 10);
  assert.deepEqual(k.bars.map((b) => b.y), [150, 200, 240]);
  for (const b of k.bars) { near(b.w, 90); near(b.h, 10); near(b.x, k.post.x + k.post.w); }
  assert.ok(k.post.y <= 150 && k.post.y + k.post.h >= 250, 'the upright joins them all');
});

test('close limits get thinner bars so hull shows between them; the others keep their inch, and none vanishes', () => {
  const h = (ys) => L.mark(10, 0, 200, ys).bars.map((b) => b.h);
  assert.deepEqual(h([194, 200, 260]), [3, 3, 10]);
  assert.deepEqual(h([200, 200, 260]), [10, 10, 10], 'equal limits share one');
  assert.deepEqual(h([199.98, 200, 260]), [1.5, 1.5, 10]);
});

test('scale numerals never repeat, and large ones are short', () => {
  assert.deepEqual(L.numerals([0, 0.002, 0.004]), ['0', '0.002', '0.004']);
  assert.deepEqual(L.numerals([0, 1000, 2000]), ['0', '1,000', '2,000']);
  assert.deepEqual(L.numerals([0, 1e7, 2e7]), ['0', '10M', '20M']);
  for (const [lo, hi] of [[0, 0.01], [1e6, 1.0001e6], [0, 5e7], [0.02, 0.031]]) { const n = L.numerals(L.ticks(lo, hi)); assert.equal(new Set(n).size, n.length, `${n}`); }
});

test('scale numerals are round, inside the range and few', () => {
  assert.deepEqual(L.ticks(0, 100), [0, 20, 40, 60, 80, 100]);
  for (const [lo, hi] of [[0, 1], [900, 1000], [3, 17], [0, 2.5e6], [0.02, 0.031]]) {
    const t = L.ticks(lo, hi);
    assert.ok(t.length >= 3 && t.length <= 8, `${lo} to ${hi}: ${t}`);
    assert.ok(t[0] >= lo && t.at(-1) <= hi);
  }
});

test('labels keep their order and a clear gap, and stay inside, however the limits crowd', () => {
  for (const ys of [[100, 101, 102], [0, 0, 0, 0, 0, 0], [298, 299, 300], [10, 150, 290], [], [20, 40, 41, 43]]) {
    const out = L.spread(ys, 24, 0, 300);
    assert.equal(out.length, ys.length);
    out.forEach((v, i) => { assert.ok(v >= 0 && v <= 300, `${out}`); if (i) assert.ok(v - out[i - 1] >= 24 - 1e-9, `${out}`); });
  }
  assert.deepEqual(L.spread([10, 150, 290], 24, 0, 300), [10, 150, 290], 'nothing moves without need');
});
