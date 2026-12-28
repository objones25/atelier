import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./turntable.js');
const T = globalThis.atelierCreature.turntable;

const NAMES = ['right', 'front right', 'front', 'front left', 'left', 'rear left', 'rear', 'rear right'];

test('a drag of the whole width is one turn, rightwards turning down, kept in -180 to 180', () => {
  assert.equal(T.draggedTo(0, 100, 400), -90);
  assert.equal(T.draggedTo(170, -100, 400), -100);
  assert.equal(T.draggedTo(30, 400, 400), 30);
});

test('the side is named from the camera bearing, in eighths, any number of turns round', () => {
  for (const [yaw, side] of [[0, 'right'], [136, 'front left'], [90, 'front'], [-90, 'rear'], [720 + 250, 'rear'], [338, 'right']]) assert.equal(T.viewedFrom(NAMES, yaw), side, `${yaw}`);
  assert.throws(() => T(class {}, { sides: ['front', 'back'] }), RangeError);
});

/* a stand-in for a piece: records what it was told to fly */
class Piece {
  step(dt_s, held) { this.held = held; }
}
const element = () => Object.assign(new (T(Piece, { sides: NAMES }))(), { hover: false, focused: false, burst_s: 0, press: null, spent: false, rested_s: 0 });
const after = (el, seconds) => { for (let i = 0; i < Math.round(seconds * 60); i++) el.step(1 / 60); return el.held; };

test('a resting pointer flies it after 0.4 s; a press or a spent drag does not; focus and the button do at once', () => {
  const el = element();
  el.hover = true;
  assert.equal(after(el, 0.3), false);
  assert.equal(after(el, 0.2), true);
  el.press = {};
  assert.equal(after(el, 1), false);
  el.press = null;
  el.spent = true;
  assert.equal(after(el, 1), false);
  for (const set of [{ focused: true }, { burst_s: 1 }]) assert.equal(after(Object.assign(element(), set), 1 / 60), true);
});
