// Lifecycle promises of every field. Run from the repo root: node plugin/skills/fields/test/behaviour.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const pieces = ['contour', 'flow', 'dots', 'engrave', 'rain', 'tide'];
const url = (p) => new URL(`../pieces/field-${p}/demo.html?theme=paper&bare`, import.meta.url).href;
const browser = await chromium.launch();
try {
  for (const p of pieces) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(url(p), { waitUntil: 'load' });
      await page.waitForTimeout(400);
      const hero = page.locator(`field-${p}`).first();
      const running = () => hero.evaluate((el) => !!el.raf);
      const clock = () => hero.evaluate((el) => el.time_s);
      const inked = () => hero.evaluate((el) => {
        el.draw(el.time_s); // a WebGL buffer is only readable in the task that drew it
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const g = c.getContext('2d');
        g.drawImage(el.canvas, 0, 0, 64, 64);
        return g.getImageData(0, 0, 64, 64).data.join();
      });
      const name = `${p} [${reducedMotion}]`;
      const first = await inked();
      assert.ok(first.split(',').some((v) => v !== '0'), `${name}: canvas is blank`);

      const t0 = await clock();
      await page.waitForTimeout(400);
      if (reducedMotion === 'reduce') {
        assert.equal(await running(), false, `${name}: animates under reduced motion`);
        assert.equal(await clock(), t0, `${name}: clock moved`);
      } else {
        assert.ok((await clock()) > t0, `${name}: does not animate`);
        await hero.evaluate((el) => el.setAttribute('paused', ''));
        assert.equal(await running(), false, `${name}: ignores paused`);
        await hero.evaluate((el) => el.removeAttribute('paused'));
        assert.equal(await running(), true, `${name}: does not resume`);
        await hero.evaluate((el) => { el.style.marginTop = '300vh'; });
        await page.waitForTimeout(200);
        assert.equal(await running(), false, `${name}: runs offscreen`);
        await hero.evaluate((el) => { el.style.marginTop = ''; });
        await page.waitForTimeout(200);
      }

      // brutalist zeroes every --dur-*: that asks for stillness
      await page.evaluate(() => { document.documentElement.dataset.theme = 'brutalist'; });
      await page.waitForTimeout(100);
      assert.equal(await running(), false, `${name}: animates in a theme with no motion`);
      await page.evaluate(() => { document.documentElement.dataset.theme = 'paper'; });
      await page.waitForTimeout(100);

      const before = await inked();
      await page.evaluate(() => { document.documentElement.dataset.theme = 'nocturne'; });
      await page.waitForTimeout(100);
      assert.notEqual(await inked(), before, `${name}: no redraw on theme change`);

      const left = await hero.evaluate((el) => { el.remove(); return !!el.raf; });
      assert.equal(left, false, `${name}: keeps running after removal`);
      assert.deepEqual(errors, [], name);
      await page.close();
      console.log('ok', name);
    }
  }

  // WCAG 2.2.2: motion settles by itself unless the field carries a pause control
  for (const p of pieces) {
    const page = await browser.newPage();
    await page.goto(url(p), { waitUntil: 'load' });
    const made = await page.evaluate(async (name) => {
      const src = document.querySelector(name);
      const host = document.createElement('section');
      host.style.cssText = `--field-intensity: 0.11`;
      const plain = src.cloneNode(true), held = src.cloneNode(true);
      plain.removeAttribute('pause-button');
      plain.removeAttribute('endless');
      held.setAttribute('pause-button', '');
      for (const el of [plain, held]) {
        el.id = el === plain ? 'plain' : 'held';
        el.querySelectorAll(':scope > [class^=field__]').forEach((n) => n.remove());
        el.style.cssText = 'width:300px;height:120px;min-height:0';
        host.append(el);
      }
      document.querySelector('main').prepend(host);
      await new Promise((r) => setTimeout(r, 400));
      const out = { plain: !!plain.raf, held: !!held.raf, buttons: [plain, held].map((e) => e.querySelectorAll('.field__pause').length),
        opacity: getComputedStyle(plain.querySelector('canvas')).opacity };
      plain.ran_s = held.ran_s = 4.95;
      await new Promise((r) => setTimeout(r, 500));
      return { ...out, plainLater: !!plain.raf, heldLater: !!held.raf };
    }, `field-${p}`);
    assert.deepEqual(made, { plain: true, held: true, buttons: [0, 1], opacity: '0.11', plainLater: false, heldLater: true }, p);
    const button = page.locator('#held .field__pause');
    await button.focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#held').evaluate((el) => el.paused && !el.raf), true, `${p}: button does not pause`);
    assert.equal(await button.textContent(), 'Play motion');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#held').evaluate((el) => !el.paused && !!el.raf), true, `${p}: button does not resume`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(100);
    assert.equal(await button.count(), 0, `${p}: offers to pause nothing`);
    await page.close();
  }
  console.log('ok pause and parent knobs');

  const tidePage = await browser.newPage();
  await tidePage.goto(url('tide'), { waitUntil: 'load' });
  const bare = await tidePage.evaluate(() => [...document.querySelectorAll('field-tide > :not([class^=field__])')]
    .filter((el) => getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)').length);
  assert.equal(bare, 0, 'tide text sits straight on the water');
  await tidePage.close();

  // contour with real data, and rain's text twin
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url('contour'), { waitUntil: 'load' });
  const data = await page.evaluate(async () => {
    const el = document.createElement('field-contour');
    el.elevation = [[0, 10, 20], [10, 60, 90], [20, 40, 100]];
    el.setAttribute('unit', 'm');
    el.style.cssText = 'width:400px;height:300px';
    document.querySelector('main').prepend(el);
    await new Promise((r) => setTimeout(r, 300));
    return { raf: !!el.raf, cells: el.querySelectorAll('td').length, text: el.textContent, labels: el.labels };
  });
  assert.equal(data.raf, false, 'data contours must not drift');
  assert.equal(data.cells, 9, 'text twin lists every value');
  assert.match(data.text, /0 to 100 m/);
  assert.ok(data.labels.includes('50 m'), `index contour is labelled: ${data.labels}`);
  for (const bad of ['[[1,2],[3]]', '[[1,2]]', '[[1,null],[2,3]]', 'nope']) {
    const threw = await page.evaluate((v) => {
      try { document.querySelector('field-contour').elevation = JSON.parse(v); return false; } catch { return true; }
    }, bad);
    assert.ok(threw, `elevation accepts ${bad}`);
  }
  // set as a property before the element is defined, as a page script would
  const fixture = join(mkdtempSync(join(tmpdir(), 'fields-')), 'early.html');
  writeFileSync(fixture, `<base href="${url('contour')}"><field-contour style="width:200px;height:100px"></field-contour>
    <script>document.querySelector('field-contour').elevation = [[1, 2], [3, 4]];</script>
    <script src="../../../foundations/assets/atelier.js"></script><script src="../../field-base.js"></script><script src="field-contour.js"></script>`);
  await page.goto(pathToFileURL(fixture).href);
  await page.waitForTimeout(300);
  assert.equal(await page.locator('field-contour td').count(), 4, 'early property is lost');

  await page.goto(url('rain'), { waitUntil: 'load' });
  const twin = await page.evaluate(() => {
    const el = document.querySelector('field-rain');
    el.setAttribute('value', '1240');
    el.setAttribute('errors', '0.025');
    return { text: el.querySelector('.field__sr').textContent, drops: el.drops };
  });
  assert.match(twin.text, /1,240 req\/s, 2\.5% errors/);
  const more = await page.evaluate(() => { const el = document.querySelector('field-rain'); el.setAttribute('value', '10'); return el.drops; });
  assert.ok(more < twin.drops, 'density follows the value');
  await page.goto(url('flow'), { waitUntil: 'load' });
  const flow = await page.evaluate(() => {
    const el = document.querySelector('field-flow');
    el.setAttribute('unit', 'kn');
    el.vectors = [[[0, 10], [10, 0]], [[0, -5], [-20, 0]]];
    return { text: el.textContent, cells: el.querySelectorAll('td').length };
  });
  assert.match(flow.text, /Fastest: 20 kn toward W/);
  assert.equal(flow.cells, 4);
  for (const bad of [[[1, 2]], [[[1]]], [[[1, 2]], []]]) {
    assert.ok(await page.evaluate((v) => { try { document.querySelector('field-flow').vectors = v; return false; } catch { return true; } }, bad), `vectors accepts ${JSON.stringify(bad)}`);
  }

  await page.goto(url('tide'), { waitUntil: 'load' });
  assert.match(await page.locator('field-tide .field__sr').first().textContent(), /now 87 %.*2 of 12 readings above the 80 % threshold/);

  // on a phone the word gets its own band below the text, and never leaves the canvas
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(url('dots'), { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const phone = await page.evaluate(() => [...document.querySelectorAll('field-dots[word]')].map((el) => {
    const cols = [], rows = [];
    el.mask.forEach((v, i) => { if (i % 4 === 3 && v > 90) { const n = (i - 3) / 4; cols.push(n % el.cols); rows.push(Math.floor(n / el.cols)); } });
    const text = el.querySelector('p');
    return { right: (Math.max(...cols) + 1) * el.gap, width: el.clientWidth, top: Math.min(...rows) * el.gap,
      textBottom: text ? text.getBoundingClientRect().bottom - el.getBoundingClientRect().top : 0 };
  }));
  assert.equal(phone.length, 2);
  for (const d of phone) {
    assert.ok(d.right <= d.width, `word clips: ${d.right} > ${d.width}`);
    assert.ok(d.top >= d.textBottom, `word sits on the text: ${d.top} < ${d.textBottom}`);
  }
  assert.deepEqual(errors, []);
  console.log('ok data');
} finally {
  await browser.close();
}
