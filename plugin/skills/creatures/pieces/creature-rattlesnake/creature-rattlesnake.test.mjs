import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-rattlesnake.js');
const m = globalThis.atelierCreature.rattlesnake;

test('the rattle beats at the cited rate: about 50 a second, never above about 90', () => {
  assert.equal(m.RATTLE_HZ, 50);
  let crossings = 0, last = m.rattleOffset(0.0001);
  for (let i = 1; i <= 10000; i++) {
    const now = m.rattleOffset(0.0001 + i / 10000);
    if (Math.sign(now) !== Math.sign(last)) crossings++;
    last = now;
  }
  assert.equal(crossings, 2 * m.RATTLE_HZ);
});

test('on screen the shake is slowed to a rate 60 fps can show as motion: at least four frames a cycle, still violent', () => {
  assert.ok(60 / m.SHOWN_HZ >= 4, 'fewer than four frames a cycle strobes');
  assert.ok(m.SHOWN_HZ >= 8 && m.SHOWN_HZ < m.RATTLE_HZ);
});

test('the rattle tip whips through a visible arc, one crisp position per frame', () => {
  const tips = Array.from({ length: 60 }, (_, i) => m.rattlePath(i / 60, 1).at(-1)[0]);
  assert.ok(Math.max(...tips) - Math.min(...tips) > 0.09, 'the arc is too small to see');
  const still = Array.from({ length: 10 }, (_, i) => m.rattlePath(i / 60, 0).at(-1)[0]);
  assert.equal(new Set(still).size, 1, 'a quiet rattle does not move');
});

test('the shiver runs back down the body, fading and lagging', () => {
  const peak = (d) => Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(m.shake(d, i / 2000))));
  assert.ok(peak(0) > 0.02);
  assert.ok(peak(0.15) > 0.3 * peak(0) && peak(0.15) < peak(0));
  assert.ok(peak(0.8) < 0.1 * peak(0));
  const when = (d) => { let at = 0; for (let i = 0; i < 1000; i++) { const t = i / 1000 / m.SHOWN_HZ; if (m.shake(d, t) > m.shake(d, at)) at = t; } return at; };
  assert.ok(when(0.08) > when(0), 'the base of the tail follows the tip');
});

test('the rattle is short and tapers', () => {
  const s = m.SEGMENTS;
  assert.ok(s.reduce((sum, x) => sum + x.long, 0) <= 0.12);
  s.slice(1).forEach((x, i) => assert.ok(x.r < s[i].r));
});

test('the idle cycle breathes, raises the head, rattles, then settles', () => {
  assert.deepEqual(m.cycle(1), { raise: 0, rattle: 0 });
  const mid = m.cycle(7.8);
  assert.equal(mid.raise, 1); assert.equal(mid.rattle, 1);
  assert.deepEqual(m.cycle(1 + m.PERIOD_s), m.cycle(1));
  assert.ok(m.cycle(6.4).raise > 0 && m.cycle(6.4).raise < 1);
});

test('the head ends higher when raised, and the body keeps its length', () => {
  const length = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1], q[2] - p[i][2]), 0);
  const low = m.spine(0, 0), high = m.spine(1, 0);
  assert.ok(high.at(-1)[1] > low.at(-1)[1] + 0.2);
  assert.ok(Math.abs(length(high) - length(low)) / length(low) < 0.15);
  for (const p of [...low, ...high]) assert.ok(p[1] >= p[4] * 0.6, 'nothing sinks through the ground');
});

test('the still pose is head raised with the rattle going', () => {
  assert.equal(m.STILL.raise, 1);
  assert.equal(m.STILL.rattle, 1);
  assert.ok(Math.abs(m.shake(0, m.STILL.shake_s)) > 0.015, 'the still catches the tail mid-swing');
});
