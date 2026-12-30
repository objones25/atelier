// Adding a kit must reach the manifest order, the dashboard's tiles, the router and the atlas. Each was once missed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from '../plugin/scripts/serve.mjs';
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

test('creatures, structures, evidence, vehicles, craft, scifi and nature each have their own object, varied by its seed', () => {
  for (const [kit, kind] of [['creatures', 'helmet'], ['structures', 'settlement'], ['evidence', 'lens'], ['vehicles', 'wheel'], ['craft', 'airship'], ['scifi', 'walker'], ['nature', 'moonlet']]) {
    const things = [0, 1, 2].map((i) => thingFor(`${kit}-${i}`, kit, i, i === 0));
    assert.deepEqual(things.map((t) => t.kind), [kind, kind, kind]);
    assert.equal(new Set(things.map((t) => t.seed)).size, 3);
  }
});

test('no two evidence lenses hold the same figure', () => {
  const things = dirs('plugin/skills/evidence/pieces').sort().map((id, i) => thingFor(id, 'evidence', i));
  assert.equal(new Set(things.map((t) => t.variant)).size, things.length);
});

test('the dashboard lays the kit tiles in full rows at every width, however many kits there are', async () => {
  const server = createServer(fileURLToPath(new URL('../plugin/', import.meta.url))).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const width of [1440, 1280, 1180, 1024, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`http://127.0.0.1:${server.address().port}/gallery/index.html`);
      await page.waitForFunction((n) => document.querySelectorAll('.kits .kit').length === n && document.querySelector('.kits').dataset.rows, kits.length);
      const gap = await page.evaluate(() => document.querySelector('.kits').getBoundingClientRect().right - document.querySelector('.kits .kit:last-child').getBoundingClientRect().right);
      assert.ok(Math.abs(gap) < 1, `${width}: ${gap}px empty after the last of ${kits.length} tiles`);
      const cut = await page.evaluate(() => [...document.querySelectorAll('.kits .kit')].filter((k) => [...k.querySelectorAll('.kit__meta *')].some((e) => e.getBoundingClientRect().right > k.getBoundingClientRect().right - 4)).map((k) => k.querySelector('button').textContent));
      assert.deepEqual(cut, [], `${width}: words cut off at the tile's edge`);
    }
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
});
