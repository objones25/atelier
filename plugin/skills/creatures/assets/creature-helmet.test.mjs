// The glass helmet every creature can wear: it has to clear the head, the ears and the horns in every pose.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
await import('./creature-geom.js');
const C = globalThis.atelierCreature, classes = {};
C.AtelierCreature = class { static define(name, cls) { classes[name] = cls; } };
const names = readdirSync(new URL('../pieces/', import.meta.url)).filter((d) => d.startsWith('creature-')).sort();
for (const name of names) await import(`../pieces/${name}/${name}.js`);
const { add, sub, scale, len, dot, cross, norm } = C.v;

/* who has something standing off its skull that the dome must clear. The beaver's ears are not marked: cutting
   it at the water line renumbers its vertices, so only the crown landmark beside them speaks for them */
const GEARED = ['creature-bat', 'creature-chameleon', 'creature-dragon', 'creature-grizzly', 'creature-rabbit'];
const SPARE = 0.08; /* clear glass round every landmark, in head radii */

test('helmet: a dome round the head, its centre set in head radii ahead and up, its collar back and down', () => {
  const head = { centre: [1, 2, 0], forward: [1, 0, 0], up: [0, 1, 0], radius: 2 };
  const dome = C.helmet(head, { r: 1.5, at: [0.5, 0.25], neck: [-1, -1], collar: 35 });
  assert.equal(dome.radius, 3);
  assert.deepEqual(dome.centre, [2, 2.5, 0]);
  assert.ok(Math.abs(len(dome.neck) - 1) < 1e-9 && dome.neck[0] < 0 && dome.neck[1] < 0);
  assert.equal(dome.collar_deg, 35);
  assert.throws(() => C.helmet(head, { r: 0.5 }), RangeError);
});

test('headgear ranges ride along when a part is appended to the animal', () => {
  const part = C.createMesh(), mesh = C.createMesh();
  mesh.v.push(...new Array(20).fill(0));
  C.blob(part, [0, 0, 0], [1, 0, 0], 1, 1, 1, 0, 4);
  C.headgear(part, 0);
  C.append(mesh, part);
  assert.deepEqual(mesh.gear, [[2, 2 + part.v.length / 10]]);
});

for (const name of names) {
  test(`${name}: the dome clears the head and its headgear, and stays in the picture, in every pose`, () => {
    const el = Object.create(classes[name].prototype);
    el.aim = { x: 0, y: 0 };
    el.pointer = el.pointer_x = null;
    el.reset();
    const fit = el.helmetFit;
    assert.ok(fit, 'no helmet fit');
    const check = (when) => {
      const mesh = C.createMesh();
      el.build(mesh);
      const head = C.landmarks(mesh), dome = C.helmet(head, fit);
      assert.ok(dome.radius <= head.radius * 2.6, `${when}: a dome of ${(dome.radius / head.radius).toFixed(2)} head radii is not fitted`);
      for (const [part, p] of Object.entries({ centre: head.centre, crown: head.crown, snout: head.snout, leftEye: head.eyes[0], rightEye: head.eyes[1] })) {
        const room = (dome.radius - len(sub(p, dome.centre))) / head.radius;
        assert.ok(room >= SPARE, `${when}: ${part} has ${room.toFixed(2)} head radii of room`);
      }
      if (GEARED.includes(name)) assert.ok(mesh.gear?.length, `${when}: no headgear marked`);
      let worst = -Infinity;
      for (const [from, to] of mesh.gear ?? []) for (let i = from * 10; i < to * 10; i += 10) worst = Math.max(worst, len([0, 1, 2].map((j) => mesh.v[i + j] - dome.centre[j])) - dome.radius);
      assert.ok(worst <= 0, `${when}: headgear ${(worst / head.radius).toFixed(2)} head radii outside`);
      /* framed, with the zoom and lift the helmeted view takes */
      const view = el.view, y = view.yaw * Math.PI / 180, p = view.pitch * Math.PI / 180;
      const toward = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], right = [Math.cos(y), 0, -Math.sin(y)], up = cross(toward, right);
      const at = add(view.at, scale(up, fit.lift ?? 0)), from_ = sub(dome.centre, at), zoom = fit.zoom ?? 1;
      for (const [side, axis, span] of [['left or right', right, view.span[0]], ['top or bottom', up, view.span[1]]]) {
        const over = Math.abs(dot(from_, axis)) + dome.radius - span / 2 / zoom;
        assert.ok(over <= 0, `${when}: the dome leaves the ${side} by ${over.toFixed(2)}`);
      }
    };
    el.pose();
    check('still');
    el.reset();
    for (const held of [true, false]) for (let i = 0; i < 450; i++) {
      el.step(1 / 30, held);
      if (i % 9 === 0) check(`${held ? 'held' : 'idle'} ${(i / 30).toFixed(1)} s`);
    }
  });
}
