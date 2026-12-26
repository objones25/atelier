// Run: node --test plugin/skills/structures/pieces/elevation-plate/elevation-plate.test.mjs
// The grammar itself is tested in ../../assets/facade.test.mjs; this is the element.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open } from '../../assets/page.mjs';

test('in the page: a described drawing, a lettered key that lights its part, and an unbuilt plot', async () => {
  const { browser, page, errors } = await open('elevation-plate', '<elevation-plate bays="3" floors="2" label="2 Alder Row"></elevation-plate>');
  try {
    assert.match(await page.locator('svg').getAttribute('aria-label'), /^2 Alder Row: front elevation, 3 bays wide.*2 upper floors/);
    assert.equal(await page.locator('.elevation-plate__key button').count(), 8);
    await page.getByRole('button', { name: /Cornice/ }).focus();
    assert.ok(await page.locator('path[data-part="cornice"][data-active]').count() > 0);
    assert.equal(await page.locator('path[data-part="door"][data-active]').count(), 0);
    await page.locator('elevation-plate').evaluate((el) => el.setAttribute('unbuilt', ''));
    assert.equal(await page.locator('.elevation-plate__envelope').count(), 1);
    assert.equal(await page.locator('.elevation-plate__key button').count(), 0);
    assert.match(await page.locator('svg').getAttribute('aria-label'), /not built/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('the balcony leader reaches the margin keeping 3 px clear of every window', async () => {
  const { browser, page, errors } = await open('elevation-plate', '<elevation-plate bays="7" floors="2" seed="7"></elevation-plate>');
  try {
    const crossed = await page.locator('elevation-plate').evaluate((el) => {
      const lead = el.querySelector('.elevation-plate__lead[data-part="balcony"] path');
      const openings = [...el.querySelectorAll('path[data-part="window"].elevation-plate__line--closed')].flatMap((p) => p.getAttribute('d').split('M').filter(Boolean).map((sub) => {
        const pts = [...sub.matchAll(/([\d.-]+) ([\d.-]+)/g)].map((m) => [+m[1], +m[2]]);
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      }));
      const n = lead.getTotalLength(), hit = new Set();
      for (let at = 0; at <= n; at += 1) {
        const { x, y } = lead.getPointAtLength(at);
        openings.forEach(([x0, x1, y0, y1], i) => { if (x > x0 - 3 && x < x1 + 3 && y > y0 - 3 && y < y1 + 3) hit.add(i); });
      }
      return { openings: openings.length, hit: hit.size };
    });
    assert.ok(crossed.openings > 10);
    assert.equal(crossed.hit, 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
