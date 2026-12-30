/* The element's wiring, on a stand-in for the runtime's base class: no browser needed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('../../../creatures/assets/vehicle-geom.js');
await import('../../../creatures/assets/turntable.js');
const C = globalThis.atelierCreature;
let Ship;
C.AtelierCreature = class {
  static observedAttributes = [];
  static define(name, cls) { Ship = cls; }
  attrs = new Map();
  turn = 0;
  getAttribute(name) { return this.attrs.get(name) ?? null; }
  attributeChangedCallback() {}
};
await import('./rigid-airship.js');

const ship = (filled, state = {}) => {
  const el = Object.assign(new Ship(), state);
  if (filled !== undefined) el.attrs.set('filled', filled);
  el.reset();
  return el;
};
const set = (el, value) => { el.attrs.set('filled', value); el.attributeChangedCallback('filled', null, value); };

test('step() steers when held and eases the gas toward the filled attribute', () => {
  const el = ship('2', { focused: true });
  el.attrs.set('filled', '10');
  el.step(0.5);
  assert.equal(el.flight.mode, 'turn');
  assert.ok(el.flight.filled > 2 && el.flight.filled < 10, `filled ${el.flight.filled}`);
});

test('a new filled value shows at once when paused, and in the still when motionless', () => {
  const paused = ship('2', { paused: true });
  set(paused, '10');
  assert.equal(paused.flight.filled, 10);
  const still = ship('2', { motionless: true });
  set(still, '7');
  assert.equal(still.flight.filled, 7);
  assert.ok(still.flight.still);
});
