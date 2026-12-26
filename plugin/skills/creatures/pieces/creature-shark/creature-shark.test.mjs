import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../assets/creature-geom.js');
await import('./creature-shark.js');
const m = globalThis.atelierCreature.shark;

const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
/* sideways excursion, peak to peak, at s along the body (0 snout, 1 tail tip), as a share of total length */
const excursion = (s) => {
  const z = Array.from({ length: 400 }, (_, i) => m.lateral(s, i / 400));
  return (Math.max(...z) - Math.min(...z)) / m.TL;
};
const run = (state, seconds, held) => { for (let i = 0; i < Math.round(seconds * 240); i++) state = m.advance(state, 1 / 240, held); return state; };

test('cruising, the tail beats 0.4 times a second', () => {
  near(run(m.rest(), 10, false).phase, 4, 1e-6);
});

test('the tail tip sweeps 0.2 of total length (reef shark figure) and the front half is nearly rigid', () => {
  near(excursion(1), 0.2, 0.002);
  assert.ok(excursion(0.25) < 0.025, `${excursion(0.25)}`);
  assert.ok(excursion(0.5) < excursion(0.75) && excursion(0.75) < excursion(1));
});

test('the wave runs from head to tail', () => {
  const peak = (s) => { let at = 0; for (let i = 0; i < 1000; i++) if (m.lateral(s, i / 1000) > m.lateral(s, at)) at = i / 1000; return at; };
  near((peak(0.9) - peak(0.8) + 1) % 1, 0.1, 0.01);
});

test('noticing the pointer it makes two beats at 1.2 Hz, then cruises again', () => {
  const after = run(m.rest(), 2 / 1.2, true);
  near(after.phase, 2, 0.02);
  near(run(after, 5, true).phase - after.phase, 2, 0.02);
});

test('it turns toward the viewer while attended to, and back after', () => {
  const held = run(m.rest(), 4, true);
  assert.ok(held.turn > 0.9);
  assert.ok(run(held, 4, false).turn < 0.05);
});

test('the still is mid-turn: tail swung toward the viewer, body in an S, mouth a little open', () => {
  assert.ok(m.STILL.turn > 0.2 && m.STILL.turn < 1);
  assert.ok(m.lateral(1, m.STILL.phase) > 0.07 * m.TL);
  assert.ok(m.lateral(0.6, m.STILL.phase) < 0, 'the middle bows the other way');
  assert.ok(m.STILL.gape > 0);
});

test('at rest the mouth is all but shut: a shark is not grinning', () => {
  assert.ok(m.STILL.gape <= 0.2 && m.REST_gape <= 0.1);
});
