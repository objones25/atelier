import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLUGIN, creatureNames, findModel } from './creature-stills.mjs';

test('a model is found by name in any kit that holds them, a creature also without its prefix', () => {
  assert.deepEqual(findModel(PLUGIN, 'creature-trex'), { kit: 'creatures', name: 'creature-trex' });
  assert.deepEqual(findModel(PLUGIN, 'trex'), { kit: 'creatures', name: 'creature-trex' });
  assert.deepEqual(findModel(PLUGIN, 'subway-car'), { kit: 'vehicles', name: 'subway-car' });
  assert.deepEqual(findModel(PLUGIN, 'lunar-lander'), { kit: 'craft', name: 'lunar-lander' });
  assert.equal(findModel(PLUGIN, 'courier-beetle').kit, 'scifi');
  assert.throws(() => findModel(PLUGIN, 'no-such-model'), /no model no-such-model/);
});

test('with no names the set stays every creature of the creatures kit', () => {
  const all = creatureNames(PLUGIN);
  assert.ok(all.length > 10 && all.every((n) => findModel(PLUGIN, n).kit === 'creatures'));
});
