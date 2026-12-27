// Adding a kit must reach the manifest order, the dashboard's tiles, the router and the atlas. Each was once missed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { thingFor } from '../plugin/gallery/sky.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const dirs = (path) => readdirSync(new URL(`../${path}`, import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const kits = dirs('plugin/skills').filter((k) => k !== 'atelier').sort();

test('every kit has a place in the manifest order', () => {
  const order = read('scripts/build-manifest.mjs').match(/const ORDER = \[([^\]]+)\]/)[1];
  assert.deepEqual(kits.filter((k) => !order.includes(`'${k}'`)), []);
});

test('every kit has a dashboard tile showing one of its own pieces', () => {
  const show = read('plugin/gallery/gallery.js').match(/const SHOWPIECE = \{[\s\S]*?\n\};/)[0];
  for (const kit of kits) {
    const piece = show.match(new RegExp(`'${kit}': \\['([\\w-]+)'`))?.[1];
    assert.ok(dirs(`plugin/skills/${kit}/pieces`).includes(piece), `${kit}: ${piece}`);
  }
});

test('every kit has a row in the router', () => {
  const router = read('plugin/skills/atelier/SKILL.md');
  assert.deepEqual(kits.filter((k) => !router.includes(`| ${k} |`)), []);
});

test('creatures, structures, vehicles and craft each have their own object, varied by its seed', () => {
  for (const [kit, kind] of [['creatures', 'helmet'], ['structures', 'settlement'], ['vehicles', 'wheel'], ['craft', 'airship']]) {
    const things = [0, 1, 2].map((i) => thingFor(`${kit}-${i}`, kit, i, i === 0));
    assert.deepEqual(things.map((t) => t.kind), [kind, kind, kind]);
    assert.equal(new Set(things.map((t) => t.seed)).size, 3);
  }
});

test('the wide dashboard lays the kit tiles in full rows', () => {
  const columns = Number(read('plugin/gallery/gallery.css').match(/\.kits \{ grid-template-columns: repeat\((\d+), minmax/)[1]);
  assert.equal(kits.length % columns, 0, `${kits.length} kits in rows of ${columns}`);
});
