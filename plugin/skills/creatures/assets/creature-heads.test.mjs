// Every creature says where its head is, so something can be fitted to it (see creature-geom mark).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
await import('./creature-geom.js');
const C = globalThis.atelierCreature, classes = {};
/* the renderer needs a browser; a stand-in collects the elements, whose build() is pure */
C.AtelierCreature = class { static define(name, cls) { classes[name] = cls; } };
const names = readdirSync(new URL('../pieces/', import.meta.url)).filter((d) => d.startsWith('creature-')).sort();
for (const name of names) await import(`../pieces/${name}/${name}.js`);
const { sub, len, dot } = C.v;

test('every creature is here', () => assert.equal(Object.keys(classes).length, 16));

for (const name of names) {
  test(`${name}: skull centre, eyes, crown, snout and radius, in the still pose and while it acts`, () => {
    const el = Object.create(classes[name].prototype);
    el.aim = { x: 0, y: 0 };
    el.pointer = el.pointer_x = null;
    el.reset();
    const check = (when) => {
      const mesh = C.createMesh();
      el.build(mesh);
      assert.ok(mesh.marks, `${when}: no head marked`);
      const head = C.landmarks(mesh);
      for (const p of [head.centre, head.crown, head.snout, ...head.eyes]) assert.ok(p.every(Number.isFinite), when);
      assert.ok(head.radius > 0.05 && head.radius < 1.6, `${when}: radius ${head.radius}`);
      for (const eye of head.eyes) assert.ok(len(sub(eye, head.centre)) < head.radius * 1.25, `${when}: an eye outside the head`);
      assert.ok(len(sub(head.eyes[0], head.eyes[1])) > head.radius * 0.2, `${when}: the eyes coincide`);
      assert.ok(dot(sub(head.eyes[1], head.eyes[0]), C.v.cross(head.forward, head.up)) > 0, `${when}: left and right swapped`);
      assert.ok(Math.abs(dot(head.up, head.forward)) < 1e-6 && head.up[1] > 0.5, `${when}: up is ${head.up}`);
    };
    el.pose();
    check('still');
    el.reset();
    for (let i = 0; i < 90; i++) el.step(1 / 30, true);
    check('held');
  });
}
