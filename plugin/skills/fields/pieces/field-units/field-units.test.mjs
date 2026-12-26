// Run: node --test plugin/skills/fields/pieces/field-units/field-units.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

function load() {
  let cls;
  const Base = class { static observedAttributes = []; static define(_, c) { cls = c; } };
  new Function('AtelierField', readFileSync(new URL('field-units.js', import.meta.url), 'utf8'))(Base);
  return cls;
}

test('layout: every unit gets its own cell, inside the box', () => {
  const { layout } = load();
  for (const total of [1, 2, 7, 100, 4810, 20000]) {
    for (const [w, h] of [[300, 200], [1000, 90], [80, 600]]) {
      const { pitch, cols } = layout(total, w, h);
      assert.ok(pitch > 0 && pitch <= 16, `pitch ${pitch}`);
      assert.ok(cols * pitch <= w + 1e-6, `${total} in ${w}x${h}: too wide`);
      assert.ok(Math.ceil(total / cols) * pitch <= h + 1e-6, `${total} in ${w}x${h}: too tall`);
    }
  }
  // and no smaller than needed: 100 units fill a 100x100 box at 10px
  assert.deepEqual(layout(100, 100, 100), { pitch: 10, cols: 10 });
});

test('heightFor: tall enough that dots stay 5px apart', () => {
  const { heightFor, layout } = load();
  assert.equal(heightFor(100, 100), 25);
  for (const [total, w] of [[4810, 318], [20000, 350], [20000, 1000]]) {
    assert.ok(layout(total, w, heightFor(total, w)).pitch >= 5 - 1e-9);
  }
});

test('in the page: dots stay off the content, text twin, bad data', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const out = await page.evaluate(async () => {
      const el = document.createElement('field-units');
      el.setAttribute('total', '20000');
      el.setAttribute('marked', '500');
      el.setAttribute('unit', 'requests');
      el.setAttribute('marked-label', 'failed');
      el.setAttribute('label', 'Checkout');
      el.style.cssText = 'width:300px;padding:20px';
      const p = document.createElement('p');
      p.textContent = 'Heading';
      el.append(p);
      document.querySelector('main').prepend(el);
      await new Promise((r) => setTimeout(r, 500));
      const g = el.canvas.getContext('2d');
      const textBottom = Math.ceil((p.getBoundingClientRect().bottom - el.getBoundingClientRect().top) * el.px);
      const inked = (y, h) => g.getImageData(0, y, el.canvas.width, h).data.some((v, i) => i % 4 === 3 && v > 0);
      return { above: inked(0, textBottom), below: inked(textBottom, el.canvas.height - textBottom), height: el.clientHeight,
        raf: !!el.raf, text: el.querySelector('.field__sr').textContent };
    });
    assert.equal(out.above, false, 'dots sit behind the content');
    assert.ok(out.below, 'no dots');
    assert.ok(out.height > 900, `20,000 units need more than ${out.height}px at 300px wide`);
    assert.equal(out.raf, false, 'units never animate');
    assert.equal(out.text, 'Checkout: 500 of 20,000 requests failed (2.5%).');
    for (const [total, marked] of [['20001', '0'], ['10', '11'], ['10', '-1'], ['2.5', '0']]) {
      assert.ok(await page.evaluate(([t, m]) => {
        const el = document.createElement('field-units');
        el.total = Number(t);
        try { el.setAttribute('total', t); el.setAttribute('marked', m); el.counts(); return false; } catch { return true; }
      }, [total, marked]), `accepts total ${total}, marked ${marked}`);
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
