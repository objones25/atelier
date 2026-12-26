// Layout check for ticket-stub. Run from the repo root: node plugin/skills/layouts/pieces/ticket-stub/test.mjs
import assert from 'node:assert/strict';
import { harness } from '../../../../scripts/piece-harness.mjs';

const h = await harness(import.meta.url, ['ticket-stub.css']);
const page = await h.open(`<div style="padding:20px"><article class="ticket-stub"><div class="ticket-stub__main"><h3>Late view</h3><p>Friday 8 January, 18:00</p></div><div class="ticket-stub__stub"><p>Seat 14</p><a href="#t">Show code</a></div></article></div>`, { viewport: { width: 800, height: 500 } });
const measure = () => page.evaluate(() => ['main', 'stub'].map((n) => {
  const el = document.querySelector(`.ticket-stub__${n}`), r = el.getBoundingClientRect(), s = getComputedStyle(el);
  return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, shape: [s.borderTopRightRadius, s.borderBottomLeftRadius, s.cornerTopRightShape, s.cornerBottomLeftShape] };
}));
let [main, stub] = await measure();
assert.ok(Math.abs(main.right - stub.x) < 1 && Math.abs(main.y - stub.y) < 1, 'stub sits beside the body');
assert.equal(main.shape[0], '14px');
assert.equal(main.shape[2], 'superellipse(-1)', 'the tear line has a bite top and bottom');
assert.equal(stub.shape[3], 'superellipse(-1)', 'computed form of scoop');
await page.setViewportSize({ width: 360, height: 700 });
[main, stub] = await measure();
assert.ok(Math.abs(main.bottom - stub.y) < 1 && Math.abs(main.x - stub.x) < 1, 'stacks when narrow');
assert.equal(stub.shape[2], 'superellipse(-1)', 'bites move to the new tear line');
await h.done('ticket-stub');
