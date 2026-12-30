import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { flattenModules } from '../plugin/scripts/bundle-gallery.mjs';
import { layout, orbitOrder, placeLabels, fitSystem, parseQuery, nearest } from '../plugin/gallery/orrery.js';
import { thingFor } from '../plugin/gallery/sky.js';

const node = (area, i, tokens = ['--ink']) => ({ id: `${area}-${i}`, area, topic: `${area}:t${i % 3}`, tokens, viaCore: [] });
const kit = (area, n, tokens) => Array.from({ length: n }, (_, i) => node(area, i, tokens));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const KITS = ['components', 'dataviz', 'instruments', 'layouts', 'materials', 'motion', 'type', 'fields', 'networks', 'creatures', 'structures', 'vehicles', 'craft', 'scifi', 'nature', 'foundations'];
const SIZES = [47, 20, 14, 22, 14, 15, 14, 8, 12, 15, 3, 1, 1, 6, 6, 1];
const library = (n = SIZES) => KITS.flatMap((a, i) => kit(a, n[i], Array.from({ length: 30 - i }, (_, t) => `--t${t}`)));

test('the atlas modules still parse once the bundle has joined them into one', () => {
  const root = fileURLToPath(new URL('../plugin/', import.meta.url)), page = 'gallery/atlas.js';
  const AsyncFunction = (async () => {}).constructor;
  assert.doesNotThrow(() => new AsyncFunction(flattenModules(readFileSync(root + page, 'utf8'), page, root)));
});

test('kits are ordered by the tokens they read, ties by name, and the foundations are the centre', () => {
  const nodes = [...kit('zeta', 1, ['--a', '--b']), ...kit('beta', 2, ['--a']), ...kit('alpha', 1, ['--b']), ...kit('foundations', 1, ['--a', '--b', '--c'])];
  nodes[1].viaCore = ['--c']; // shared kit code counts too
  assert.deepEqual(orbitOrder(nodes), ['foundations', 'beta', 'zeta', 'alpha']);
  const [centre, ...around] = layout(nodes, []).bodies;
  assert.deepEqual([centre.x, centre.y], [0, 0]);
  around.forEach((b) => assert.ok(Math.hypot(b.x, b.y) > 0));
});

test('the same library gives the same places, whatever order the nodes arrive in', () => {
  const links = [{ src: 'components-1', dst: 'dataviz-2', kinds: ['uses'] }];
  assert.deepEqual(layout(library(), links), layout([...library()].reverse(), links));
});

test('the pieces of one system never overlap, for every kit size from 1 to 45', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const name of ['components', 'materials']) for (let n = 1; n <= 45; n++) {
    const nodes = kit(name, n);
    const links = nodes.flatMap((d) => Array.from({ length: Math.floor(rnd() ** 3 * 30) }, (_, i) => ({ src: `x${i}`, dst: d.id, kinds: ['uses'] })));
    const l = layout(nodes, links), things = [...l.things.values()], [system] = l.bodies;
    assert.equal(things.length, n);
    things.forEach((t, i) => {
      assert.ok(dist(t, system) + t.size <= system.extent + 1e-9, `${n}: outside the system`);
      for (const o of things.slice(i + 1)) assert.ok(dist(t, o) >= t.size + o.size, `${name} ${n}: ${t.id} over ${o.id}`);
    });
  }
});

test('systems never overlap, on wide screens and tall ones, however large the kits grow', () => {
  let seed = 11;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let round = 0; round < 12; round++) {
    const l = layout(library(SIZES.map((_, i) => (i === SIZES.length - 1 ? 1 : 1 + Math.floor(rnd() * 45)))), [], [0.6, 1, 1.8][round % 3]);
    l.bodies.forEach((a, i) => { for (const b of l.bodies.slice(i + 1)) assert.ok(dist(a, b) >= a.extent + b.extent, `${a.area} over ${b.area}`); });
  }
});

test('a piece is larger when more pieces depend on it', () => {
  const l = layout(kit('a', 3), [{ src: 'a-1', dst: 'a-0', kinds: ['uses'] }, { src: 'a-2', dst: 'a-0', kinds: ['uses'] }, { src: 'a-2', dst: 'a-1', kinds: ['uses'] }]);
  assert.ok(l.things.get('a-0').size > l.things.get('a-1').size);
  assert.ok(l.things.get('a-1').size > l.things.get('a-2').size);
});

test('each kit has its own sort of object, the same every time, with variety inside the kit', () => {
  const families = {
    foundations: ['blackhole'], layouts: ['gas', 'storm', 'rocky', 'ice', 'ringed', 'ocean', 'dune'], components: ['dart', 'freighter', 'station', 'cruiser'],
    motion: ['comet', 'ufo'], dataviz: ['star'], networks: ['dyson'], fields: ['nebula'], materials: ['asteroid'], type: ['jelly', 'watcher', 'tesseract'], instruments: ['satellite', 'probe'],
    creatures: ['helmet'], structures: ['settlement'], evidence: ['lens'], vehicles: ['wheel'], craft: ['airship'], scifi: ['walker'], nature: ['moonlet'],
  };
  for (const [name, family] of Object.entries(families)) {
    const make = () => Array.from({ length: 12 }, (_, i) => thingFor(`${name}-piece-${i}`, name, i));
    const things = make();
    assert.deepEqual(make(), things);
    for (const t of things) assert.ok(family.includes(t.kind), `${name} has a ${t.kind}`);
    assert.equal(new Set(things.map((t) => t.kind)).size, Math.min(12, family.length), `${name} shows each of its kinds`);
    assert.ok(new Set(things.map((t) => t.seed)).size > 8);
  }
  const stars = Array.from({ length: 40 }, (_, i) => thingFor(`chart-${i}`, 'dataviz', i));
  assert.ok(stars.some((s) => s.binary) && stars.some((s) => !s.binary));
  assert.ok(new Set(stars.map((s) => s.sphere[1])).size >= 4, 'spectral colours');
});

const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
for (const [W, H] of [[1440, 900], [390, 844]]) {
  test(`every kit is named at the default zoom, without collisions, at ${W} by ${H}`, () => {
    const l = layout(library(), [], W / H), v = fitSystem(l, W, H);
    const names = placeLabels(l.bodies.map((b) => ({ x: W / 2 + (b.label.x - v.x) * v.k, y: H / 2 + (b.label.y - v.y) * v.k, r: 0, w: 120, h: 18, always: true, sides: ['centre', 'below', 'above'] })), W, H);
    assert.equal(names.filter(Boolean).length, l.bodies.length);
    names.forEach((a, i) => { for (const b of names.slice(i + 1)) assert.ok(!over(a, b), 'collision'); });
  });
}

test('each kit has one hero, the piece most others depend on, far larger than the rest', () => {
  const l = layout(kit('components', 20), [{ src: 'components-1', dst: 'components-7', kinds: ['uses'] }]);
  const heroes = [...l.things.values()].filter((t) => t.hero);
  assert.deepEqual(heroes.map((t) => [t.id, t.look.kind]), [['components-7', 'station']]);
  assert.ok([...l.things.values()].every((t) => t.hero || t.size < heroes[0].size / 2));
});

test('a label keeps off the obstacles, and is left out when there is no room', () => {
  const [box] = placeLabels([{ x: 100, y: 100, r: 5, w: 40, h: 14 }], 200, 200, [{ x: 0, y: 106, w: 200, h: 90 }]);
  assert.ok(box && box.y + box.h <= 106);
  assert.deepEqual(placeLabels([{ x: 10, y: 10, r: 5, w: 90, h: 40 }], 40, 40), [null]);
});

test('the search field takes a token or words from a name', () => {
  assert.deepEqual(parseQuery('token: --accent'), { token: '--accent' });
  assert.deepEqual(parseQuery(' --ink-2 '), { token: '--ink-2' });
  assert.deepEqual(parseQuery('token:accent'), { token: '--accent' });
  assert.deepEqual(parseQuery('Split-Flap'), { words: 'split flap' });
});

test('each kit is composed its own way, not as even rings', () => {
  const l = layout(library(), []);
  for (const body of l.bodies.filter((b) => b.pieces.length > 8)) {
    const away = body.pieces.slice(1).map((id) => Math.round(dist(l.things.get(id), body) / body.scale));
    assert.ok(new Set(away).size > away.length / 3, `${body.area}: ${new Set(away).size} distances`);
  }
});

test('the T. rex leads the creatures, though nothing depends on it more than on the others', () => {
  const nodes = ['creature-bat', 'creature-orca', 'creature-trex'].map((id) => ({ id, area: 'creatures', topic: 'x', tokens: [], viaCore: [] }));
  const l = layout(nodes, []);
  assert.deepEqual([...l.things.values()].filter((t) => t.hero).map((t) => t.id), ['creature-trex']);
});

test('the animals are of a size but for the lead, which is a hero like the other kits have', () => {
  const l = layout(kit('creatures', 15), []), sizes = [...l.things.values()].map((t) => t.size).sort((a, b) => a - b);
  const median = sizes[7], hero = [...l.things.values()].find((t) => t.hero).size;
  assert.ok(hero >= median * 2 && hero <= median * 3.5, `hero ${hero}, median ${median}`);
  assert.ok(sizes[13] / sizes[0] <= 1.25, `${sizes[0]} to ${sizes[13]}`);
  assert.ok(new Set(sizes).size > 5, 'with some variety');
});

test('pointing at one piece names the pieces beside it', () => {
  const at = new Map([['a', { x: 0, y: 0 }], ['b', { x: 3, y: 0 }], ['c', { x: 1, y: 0 }], ['d', { x: 9, y: 0 }], ['e', { x: 0, y: 2 }]]);
  assert.deepEqual(nearest('a', ['a', 'b', 'c', 'd', 'e'], at, 3), ['c', 'e', 'b']);
});
