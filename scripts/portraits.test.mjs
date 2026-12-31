// The atlas's creatures and towns: each must be its own, and stay the same from one visit to the next.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { poseFor, dropProps, makePortraits } from '../plugin/gallery/portraits.js';
import { SILHOUETTES, SOURCES } from '../plugin/gallery/silhouettes.js';
import { sourceHash } from './atlas-silhouettes.mjs';
import { thingFor } from '../plugin/gallery/sky.js';
import { TOWNS } from '../plugin/gallery/art.js';

const creatures = readdirSync(new URL('../plugin/skills/creatures/pieces/', import.meta.url)).filter((d) => d.startsWith('creature-'));

test('each creature is drawn at a pose of its own, the same every time, within bounds', () => {
  const poses = creatures.map(poseFor);
  assert.deepEqual(creatures.map(poseFor), poses);
  assert.ok(new Set(poses.map((p) => JSON.stringify(p))).size >= creatures.length - 1);
  assert.ok(poses.some((p) => p.held) && poses.some((p) => !p.held), 'some act and some rest');
  for (const p of poses) assert.ok(p.steps >= 1 && p.steps <= 150 && Math.abs(p.turn) <= 12, JSON.stringify(p));
});

test('neighbouring towns are of different sorts, and every sort gets used', () => {
  const towns = Array.from({ length: 2 * TOWNS }, (_, i) => thingFor(`structure-${i}`, 'structures', i));
  assert.ok(TOWNS >= 5);
  assert.equal(new Set(towns.slice(0, TOWNS).map((t) => t.variant)).size, TOWNS);
});

test('a portrait keeps the whole animal and its dome in a square, however long the body is', async () => {
  const { frameAround } = await import('../plugin/gallery/portraits.js');
  const whole = frameAround({ x0: 100, x1: 300, y0: 100, y1: 200 }, { x: 280, y: 130, r: 40 });
  assert.ok(whole.x <= 100 && whole.x + whole.side >= 320 && whole.y <= 90 && whole.y + whole.side >= 200, JSON.stringify(whole));
  const long = frameAround({ x0: 0, x1: 1000, y0: 100, y1: 200 }, { x: 960, y: 150, r: 40 });
  assert.equal(long.side, 1040);
  assert.ok(long.x <= 0 && long.x + long.side >= 1000, JSON.stringify(long));
});

/* the creatures' geometry is pure; a stand-in collects their classes in place of the renderer */
await import('../plugin/skills/creatures/assets/creature-geom.js');
const C = globalThis.atelierCreature, classes = {};
C.AtelierCreature = class { static define(name, cls) { classes[name] = cls; } };
for (const id of creatures) await import(`../plugin/skills/creatures/pieces/${id}/${id}.js`);
const { sub, len } = C.v;

// the animal as portraits.js poses it
function sitter(id) {
  const el = Object.create(classes[id].prototype), pose = poseFor(id);
  Object.assign(el, { aim: { x: 0, y: 0 }, pointer: null, pointer_x: null, w: 640 });
  el.reset();
  for (let i = 0; i < pose.steps; i++) el.step(1 / 30, pose.held);
  const mesh = C.createMesh();
  el.build(mesh);
  return { el, mesh };
}
const xs = (mesh, axis) => mesh.i.map((k) => mesh.v[k * 10 + axis]);

test('in every portrait the dome is centred within the head, at the pose it is drawn in', () => {
  for (const id of creatures) {
    const { el, mesh } = sitter(id), head = C.landmarks(mesh);
    const off = len(sub(C.helmet(head, el.helmetFit).centre, head.centre));
    assert.ok(off <= head.radius, `${id}: ${(off / head.radius).toFixed(2)} head radii off`);
  }
});

test('every portrait holds the whole animal and its helmet, with a margin', async () => {
  const { frameAround } = await import('../plugin/gallery/portraits.js');
  const cut = [];
  for (const id of creatures) {
    const { el, mesh } = sitter(id), { yaw, pitch, at } = el.view;
    dropProps(id, mesh);
    // the renderer's orthographic view (creature-base.js), one unit to the pixel, y down
    const a = (yaw + poseFor(id).turn) * Math.PI / 180, p = pitch * Math.PI / 180;
    const right = [Math.cos(a), 0, -Math.sin(a)], up = [-Math.sin(a) * Math.sin(p), Math.cos(p), -Math.cos(a) * Math.sin(p)];
    const screen = (q) => { const d = sub(q, at); return [C.v.dot(d, right), -C.v.dot(d, up)]; };
    const points = mesh.i.map((k) => screen(mesh.v.slice(k * 10, k * 10 + 3)));
    const body = points.reduce((box, [x, y]) => ({ x0: Math.min(box.x0, x), x1: Math.max(box.x1, x), y0: Math.min(box.y0, y), y1: Math.max(box.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
    const dome = C.helmet(C.landmarks(mesh), el.helmetFit), [x, y] = screen(dome.centre), r = dome.radius;
    const frame = frameAround(body, { x, y, r }), edge = frame.side * .01;
    const out = Math.max(frame.x + edge - Math.min(body.x0, x - r), frame.y + edge - Math.min(body.y0, y - r),
      Math.max(body.x1, x + r) - (frame.x + frame.side - edge), Math.max(body.y1, y + r) - (frame.y + frame.side - edge));
    if (out > 0) cut.push(`${id} by ${(out / frame.side * 100).toFixed(0)}%`);
  }
  assert.deepEqual(cut, []);
});

test('the hummingbird sits without its flower and the chameleon without its branch or fly', () => {
  for (const [id, more] of [['creature-hummingbird', [0, 40, 90, 140]], ['creature-chameleon', [0, 40, 90, 140]]]) {
    for (const steps of more) {
      const { el, mesh } = sitter(id);
      for (let i = 0; i < steps; i++) el.step(1 / 30, true);
      const full = C.createMesh();
      el.build(full);
      const bare = C.createMesh();
      el.build(bare);
      dropProps(id, bare);
      const head = C.landmarks(bare), wide = (m) => Math.max(...xs(m, 0)) - Math.min(...xs(m, 0));
      assert.ok(Math.max(...xs(bare, 0)) <= head.snout[0] + .6, `${id} ${steps}: something still stands ahead of it`);
      assert.ok(wide(bare) < wide(full) * .75, `${id} ${steps}: ${wide(bare).toFixed(2)} of ${wide(full).toFixed(2)}`);
      assert.ok(bare.i.length > full.i.length * .7 || id === 'creature-chameleon', `${id} ${steps}: the animal went too`);
      if (id === 'creature-chameleon') assert.ok(Math.min(...xs(bare, 1)) > -.4 && Math.max(...xs(bare, 1)) > 1.5, `${id} ${steps}: the casque stays, the leaves go`);
    }
  }
  const { mesh } = sitter('creature-orca'), before = mesh.i.length;
  dropProps('creature-orca', mesh);
  assert.equal(mesh.i.length, before);
});

test('the octopus sits without the pebbles of its sea floor, at rest or jetting', () => {
  const grit = C.createMesh();
  C.blob(grit, [0, 0, 0], [1, 0, 0], .1, .1, .1, 6, 8);
  for (const [held, steps] of [[false, 30], [true, 10], [true, 90]]) {
    const { el, mesh } = sitter('creature-octopus');
    el.reset();
    for (let i = 0; i < steps; i++) el.step(1 / 30, held);
    mesh.v.length = mesh.i.length = 0;
    delete mesh.marks;
    delete mesh.gear;
    el.build(mesh);
    const before = mesh.i.length;
    dropProps('creature-octopus', mesh);
    assert.equal(before - mesh.i.length, 26 * grit.i.length, `${held} ${steps}: all 26 pebbles go, and nothing of the animal`);
  }
});

test('the owl sits without its post, perched or in the air', () => {
  for (const [held, steps] of [[false, 30], [true, 8], [true, 20], [true, 40], [true, 70]]) {
    const { el, mesh } = sitter('creature-owl');
    el.reset();
    for (let i = 0; i < steps; i++) el.step(1 / 30, held);
    mesh.v.length = mesh.i.length = 0;
    delete mesh.marks;
    delete mesh.gear;
    el.build(mesh);
    const before = mesh.i.length;
    dropProps('creature-owl', mesh);
    assert.equal(before - mesh.i.length, 600 + 2 * 210, `${held} ${steps}: the post and its two splits go, and nothing of the owl`);
  }
});

test('portraits are drawn only when asked for, once for each theme', async () => {
  globalThis.document = { documentElement: { dataset: {} } };
  let theme = 'paper', shown = [], sat = [];
  const draw = makePortraits({
    ids: ['a', 'b'], theme: () => theme, sit: async (id) => { sat.push(`${id} ${theme}`); return `${id} ${theme}`; },
    show: (id, picture) => shown.push(picture), clear: () => shown.push('cleared'), done() {},
  });
  await draw(false);
  assert.deepEqual([sat, shown], [[], []], 'the title screen pays nothing');
  await draw(true);
  await draw(true);
  assert.deepEqual(sat, ['a paper', 'b paper']);
  assert.deepEqual(shown, ['a paper', 'b paper']);
  theme = 'riso';
  shown = [];
  await draw(false);
  assert.deepEqual(shown, ['cleared'], 'a new theme away from the creatures shows placeholders');
  theme = 'paper';
  await draw(false);
  assert.deepEqual(shown, ['cleared', 'cleared', 'a paper', 'b paper'], 'a theme seen before is free');
  assert.equal(sat.length, 2);
  delete globalThis.document;
});

test('every creature has a silhouette to show before its portrait is drawn', () => {
  assert.deepEqual(Object.keys(SILHOUETTES).sort(), [...creatures].sort());
  for (const data of Object.values(SILHOUETTES)) assert.ok(data.startsWith('data:image/png;base64,') && data.length < 12000, `${data.length} characters`);
});

test('the lead is drawn alone for the title screen, and the rest when looked at, even while it is still sitting', async () => {
  globalThis.document = { documentElement: { dataset: {} } };
  const sat = [], shown = [];
  let done = 0, release;
  const draw = makePortraits({
    ids: ['a', 'lead', 'b'], theme: () => 'paper', show: (id) => shown.push(id), clear() {}, done: () => done++,
    sit: (id) => { sat.push(id); return new Promise((ok) => { release = () => ok(id); }); },
  });
  const tick = () => new Promise((ok) => setTimeout(ok, 5));
  const title = draw(['lead']);
  await tick();
  draw(true); // the creatures are looked at while the lead is being drawn
  for (let i = 0; i < 3; i++) { release(); await tick(); }
  await title;
  assert.deepEqual(sat, ['lead', 'a', 'b']);
  assert.deepEqual(shown, sat);
  assert.equal(done, 1);
  assert.equal(document.documentElement.dataset.portraits, 'ready');
  sat.length = 0;
  const other = makePortraits({ ids: ['a', 'lead'], theme: () => 'paper', show() {}, clear() {}, done() {}, sit: async (id) => { sat.push(id); return id; } });
  await other(['lead']);
  assert.deepEqual(sat, ['lead']);
  assert.notEqual(document.documentElement.dataset.portraits, 'ready', 'one of two is not all of them');
  delete globalThis.document;
});

test('the silhouettes were made from the creatures as they are now; if not, run node scripts/atlas-silhouettes.mjs', () => {
  assert.deepEqual(SOURCES, Object.fromEntries(creatures.map((id) => [id, sourceHash(id)])));
});
