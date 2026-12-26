// Run: node --test plugin/skills/fields/pieces/field-stripes/field-stripes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

function load() {
  let cls;
  const Base = class { static observedAttributes = []; static define(_, c) { cls = c; } };
  new Function('AtelierField', readFileSync(new URL('field-stripes.js', import.meta.url), 'utf8'))(Base);
  return cls;
}

test('bins: one band per period until there are more periods than pixels, then means', () => {
  const { bins } = load();
  assert.deepEqual(bins([1, 2, 3], 10), [1, 2, 3]);
  assert.deepEqual(bins([1, 3, 5, 7], 2), [2, 6]);
  assert.deepEqual(bins([2, 4, 6, 8, 10], 2), [3, 8]); // bins of 2 and 3, none dropped
});

test('shares: signed distance from mid, one symmetric scale for both sides', () => {
  const { shares } = load();
  assert.deepEqual(shares([0, 5, 10, 20], 10), [-1, -0.5, 0, 1]);
  assert.deepEqual(shares([9, 10, 14], 10), [-0.25, 0, 1]);
  assert.deepEqual(shares([4, 4, 4], 4), [0, 0, 0]);
});

test('in the page: colours, text twin, bad data', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const out = await page.evaluate(async () => {
      const el = document.createElement('field-stripes');
      el.setAttribute('periods', '["2021","2022","2023"]');
      el.setAttribute('unit', '°C');
      el.setAttribute('label', 'Lake surface');
      el.setAttribute('mid', '10');
      el.values = [8, 10, 12];
      el.style.cssText = 'width:300px;height:60px';
      document.querySelector('main').prepend(el);
      await new Promise((r) => setTimeout(r, 300));
      const at = (x) => [...el.canvas.getContext('2d').getImageData(Math.floor(x * el.canvas.width), el.canvas.height >> 1, 1, 1).data];
      const token = (name) => atelier.rgb(el, name);
      return { bands: [at(1 / 6), at(1 / 2), at(5 / 6)], tokens: [token('--viz-2'), token('--surface'), token('--viz-1')],
        raf: !!el.raf, buttons: el.querySelectorAll('button').length, text: el.querySelector('.field__sr p').textContent,
        rows: [...el.querySelectorAll('.field__sr tr')].map((tr) => tr.textContent) };
    });
    out.bands.forEach((band, i) => band.forEach((v, k) => assert.ok(Math.abs(v - out.tokens[i][k]) <= 2, `band ${i}: ${band} is not ${out.tokens[i]}`)));
    assert.equal(out.raf, false, 'stripes never animate');
    assert.equal(out.buttons, 0);
    assert.equal(out.text, 'Lake surface: 3 periods, 2021 to 2023. First 8 °C, last 12 °C, lowest 8 °C (2021), highest 12 °C (2023). Bands are neutral at 10 °C.');
    assert.deepEqual(out.rows, ['20218 °C', '202210 °C', '202312 °C']);
    for (const bad of ['[1]', '[1,null]', '"x"', `[${'1,'.repeat(2000)}1]`]) {
      assert.ok(await page.evaluate((v) => { try { document.querySelector('field-stripes').values = JSON.parse(v); return false; } catch { return true; } }, bad), `values accepts ${bad.slice(0, 20)}`);
    }
    assert.ok(await page.evaluate(() => {
      const el = document.createElement('field-stripes');
      el.setAttribute('periods', '["a"]');
      try { el.values = [1, 2]; document.body.append(el); el.setup(); return false; } catch (e) { return /periods/.test(e.message); }
    }), 'periods of the wrong length are accepted');
    assert.deepEqual(errors.filter((m) => !/periods/.test(m)), []);
  } finally { await browser.close(); }
});
