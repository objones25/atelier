// Run: node --test plugin/skills/fields/pieces/field-marbled/field-marbled.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

function load() {
  let cls;
  const Base = class { static observedAttributes = []; static define(_, c) { cls = c; } };
  new Function('AtelierField', 'AtelierShaderField', readFileSync(new URL('field-marbled.js', import.meta.url), 'utf8'))(Base, Base);
  return cls;
}
const M = load();

let state = 1;
const rand = () => (state = (state * 48271) % 2147483647) / 2147483647;
const list = (n, groups = 3) => Array.from({ length: n }, (_, i) => ({ label: `d${i}`, value: 5 + rand() * 95, group: `g${Math.floor(rand() * groups)}` }));

test('inverse undoes forward through every later drop', () => {
  for (let run = 0; run < 2000; run++) {
    const drops = Array.from({ length: 1 + Math.floor(rand() * 24) }, () => ({ x: rand() * 20 - 10, y: rand() * 20 - 10, r: 0.2 + rand() * 4 }));
    const from = [rand() * 30 - 15, rand() * 30 - 15];
    let p = from;
    for (const d of drops) p = M.spread(p, d);
    for (const d of [...drops].reverse()) {
      assert.ok(Math.hypot(p[0] - d.x, p[1] - d.y) >= d.r - 1e-9, 'a displaced point is never inside the later drop');
      p = M.unspread(p, d);
    }
    assert.ok(Math.hypot(p[0] - from[0], p[1] - from[1]) < 1e-5, `run ${run}: ${p} is not ${from}`);
  }
});

/* share of each drop's area measured by sampling `owner` on a square grid over the bounds */
function areas(discs, cells = 800) {
  const b = M.bounds(discs);
  const step = Math.max(b.x1 - b.x0, b.y1 - b.y0) / cells;
  const count = new Array(discs.length).fill(0);
  let edge = 0;
  for (let y = b.y0 - step / 2; y <= b.y1 + step; y += step) {
    for (let x = b.x0 - step / 2; x <= b.x1 + step; x += step) {
      const i = M.owner(x, y, discs);
      if (i < 0) continue;
      count[i]++;
      if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) edge++;
    }
  }
  return { measured: count.map((c) => c * step * step), outside: edge };
}

test('after every later drop lands, each drop still has an area equal to its amount (within 2%), inside the bounds', () => {
  for (const [n, groups, seed] of [[1, 1, 1], [8, 1, 3], [17, 4, 7], [24, 3, 11], [24, 6, 2]]) {
    const data = list(n, groups);
    const discs = M.layout(M.drawn(data), seed);
    assert.equal(discs.length, n);
    const { measured, outside } = areas(discs);
    measured.forEach((area, i) => assert.ok(Math.abs(area / data[i].value - 1) < 0.02, `${n}/${seed} drop ${i}: ${area.toFixed(2)} of ${data[i].value.toFixed(2)}`));
    assert.equal(outside, 0, `${n}/${seed}: ink outside the bounds`);
  }
});

test('bounds cover every stage of the entrance, not only the last frame', () => {
  const discs = M.layout(M.drawn(list(20, 3)), 5);
  assert.equal(discs.length, 20);
  const all = M.bounds(discs);
  for (let n = 1; n <= discs.length; n++) {
    const part = M.bounds(discs.slice(0, n));
    assert.ok(part.x0 >= all.x0 - 1e-9 && part.y0 >= all.y0 - 1e-9 && part.x1 <= all.x1 + 1e-9 && part.y1 <= all.y1 + 1e-9, `after ${n}`);
  }
});

test('layout: same seed same picture; a group keeps one source point, separate from the others', () => {
  const data = list(20, 3);
  assert.deepEqual(M.layout(M.drawn(data), 4), M.layout(M.drawn(data), 4));
  assert.notDeepEqual(M.layout(M.drawn(data), 4), M.layout(M.drawn(data), 5));
  const discs = M.layout(M.drawn(data), 4);
  const whole = Math.sqrt(data.reduce((s, d) => s + d.value, 0) / Math.PI);
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < i; j++) {
      const apart = Math.hypot(discs[i].x - discs[j].x, discs[i].y - discs[j].y) / whole;
      if (data[i].group === data[j].group) assert.ok(apart < 0.3, `same group ${apart}`);
      else assert.ok(apart > 0.3, `different groups ${apart}`);
    }
  }
});

test('drawn: at most 24 drops, the older ones summed into one "earlier" drop', () => {
  const data = list(30);
  const out = M.drawn(data);
  assert.equal(out.length, 24);
  assert.equal(out[0].label, 'Earlier');
  assert.equal(out[0].merged, 7);
  assert.ok(Math.abs(out[0].value - data.slice(0, 7).reduce((s, d) => s + d.value, 0)) < 1e-9);
  assert.deepEqual(out.slice(1).map((d) => d.label), data.slice(7).map((d) => d.label));
  assert.equal(M.drawn(list(24)).length, 24);
  assert.equal(M.drawn(list(24))[0].label, 'd0');
});

test('check: bad input throws', () => {
  const ok = { label: 'a', value: 1 };
  assert.doesNotThrow(() => M.check([ok, { ...ok, group: 'g', date: '2026-01-02' }]));
  for (const bad of [null, 'x', {}, [], [null], [{ value: 1 }], [{ label: '', value: 1 }], [{ label: 'a' }], [{ label: 'a', value: 0 }],
    [{ label: 'a', value: -1 }], [{ label: 'a', value: NaN }], [{ label: 'a', value: '3' }], [{ ...ok, group: 3 }], [{ ...ok, date: 2026 }],
    Array(2001).fill(ok)]) {
    assert.throws(() => M.check(bad), TypeError, JSON.stringify(bad)?.slice(0, 60));
  }
});

test('timeline: older drops 120 ms apart and done by 2.4 s, 400 ms still, then 900 ms for the newest', () => {
  for (const n of [2, 5, 17, 24]) {
    const t = M.timeline(n);
    const older = t.slice(0, -1), newest = t.at(-1);
    const done = Math.max(...older.map((d) => d.at + d.dur));
    assert.ok(done <= 2.4 + 1e-9, `${n}: older done at ${done}`);
    older.slice(1).forEach((d, i) => assert.ok(d.at - older[i].at <= 0.12 + 1e-9 && d.at > older[i].at));
    assert.ok(Math.abs(newest.at - done - 0.4) < 1e-9, `${n}: still for ${newest.at - done}`);
    assert.equal(newest.dur, 0.9);
    assert.ok(newest.at + newest.dur < 5);
  }
  assert.ok(Math.abs(M.timeline(17)[1].at - 0.12) < 1e-9);
  assert.deepEqual(M.timeline(1), [{ at: 0, dur: 0.9 }]);
  const d = { at: 1, dur: 0.9 };
  assert.equal(M.radiusAt(10, d, 0.5), 0);
  assert.equal(M.radiusAt(10, d, 1.9), 10);
  assert.equal(M.radiusAt(10, d, Infinity), 10);
  assert.ok(M.radiusAt(10, d, 1.45) > 10 * Math.SQRT1_2, 'eases out: over half the area at half time');
});

/* what the label's box covers, asked of the exact hit test, every 2px */
function covered(discs, box) {
  const owners = new Set();
  for (let y = box.y; ; y = Math.min(y + 2, box.y + box.h)) {
    for (let x = box.x; ; x = Math.min(x + 2, box.x + box.w)) {
      owners.add(M.owner(x, y, discs));
      if (x === box.x + box.w) break;
    }
    if (y === box.y + box.h) break;
  }
  return [...owners];
}

test('place: every label sits on its own drop, or clear of all ink with a leader into the drop, inside the stage', () => {
  let onDrop = 0, beside = 0;
  for (const [n, groups, seed] of [[1, 1, 1], [8, 1, 3], [17, 4, 11], [24, 4, 4], [24, 6, 2]]) {
    const data = list(n, groups);
    const world = M.layout(M.drawn(data), seed);
    for (const stage of [{ w: 346, h: 395 }, { w: 500, h: 512 }]) {
      const tag = { w: 112, h: 56 };
      const discs = M.fit(world, M.bounds(world), stage, tag.h + 12);
      assert.equal(discs.length, n);
      const map = M.map(discs, stage);
      discs.forEach((_, i) => {
        const at = M.place(map, i, tag);
        const where = `${n}/${seed} ${stage.w} drop ${i}: ${JSON.stringify(at)}`;
        assert.ok(at.x >= 0 && at.y >= 0 && at.x + tag.w <= stage.w && at.y + tag.h <= stage.h, `outside, ${where}`);
        const owners = covered(discs, { x: at.x, y: at.y, w: tag.w, h: tag.h });
        if (!at.leader) { onDrop++; assert.deepEqual(owners, [i], `covers a neighbour, ${where}`); return; }
        beside++;
        assert.deepEqual(owners, [-1], `covers ink, ${where}`);
        const { x1, y1, x2, y2 } = at.leader;
        assert.equal(M.owner(x2, y2, discs), i, `the leader misses its drop, ${where}`);
        assert.ok(x1 >= at.x && x1 <= at.x + tag.w && y1 >= at.y && y1 <= at.y + tag.h, `the leader starts off the label, ${where}`);
      });
    }
  }
  assert.ok(beside > 0);
  // a drop much larger than the label keeps it
  const big = [{ x: 200, y: 200, r: 150 }];
  assert.equal(M.place(M.map(big, { w: 400, h: 470 }), 0, { w: 100, h: 50 }).leader, null);
});

const DATA = [
  { label: 'Founding grant', value: 90, group: 'Trusts', date: '2024' },
  { label: 'Alumni', value: 34, group: 'People' },
  { label: 'Your street', value: 34, group: 'People', date: 'today' },
];

test('in the page: fit, key link, scaled ancestor, text twin, stillness, reduced motion, forced colours', async () => {
  const browser = await chromium.launch();
  try {
    const url = new URL('demo.html?theme=paper&bare', import.meta.url).href;
    const open = async (options) => {
      const page = await browser.newPage(options);
      page.errors = [];
      page.on('pageerror', (e) => page.errors.push(e.message));
      await page.goto(url, { waitUntil: 'load' });
      await page.evaluate((data) => {
        const host = document.createElement('div');
        host.style.cssText = 'transform:scale(0.5);transform-origin:0 0;width:640px';
        const el = document.createElement('field-marbled');
        el.id = 't';
        el.setAttribute('prefix', '£');
        el.setAttribute('label', 'Roof fund');
        el.drops = data;
        host.append(el);
        document.body.prepend(host);
      }, DATA);
      return page;
    };

    const page = await open({ viewport: { width: 700, height: 900 }, reducedMotion: 'no-preference' });
    // wait for the first frame: a loaded machine can take a while to report the element as on screen
    await page.waitForFunction(() => document.getElementById('t').raf && document.getElementById('t').started_ms, null, { timeout: 10000 });
    assert.equal(await page.locator('#t .field-marbled__tag[data-on]').count(), 0, 'no label before the newest stops');
    await page.waitForTimeout(3800);
    const rest = await page.evaluate(() => {
      const el = document.getElementById('t');
      const stage = el.querySelector('.field-marbled__stage'), tag = el.querySelector('.field-marbled__tag');
      return { raf: !!el.raf, on: tag.hasAttribute('data-on'), tag: tag.textContent,
        tagInside: tag.offsetLeft >= 0 && tag.offsetTop >= 0 && tag.offsetLeft + tag.offsetWidth <= stage.clientWidth && tag.offsetTop + tag.offsetHeight <= stage.clientHeight,
        rows: [...el.querySelectorAll('.field-marbled__key li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
        box: el.discs, w: stage.clientWidth, h: stage.clientHeight };
    });
    assert.equal(rest.raf, false, 'still after the entrance');
    assert.ok(rest.on && rest.tagInside);
    assert.match(rest.tag, /Your street.*£34.*today/);
    assert.equal(rest.rows.length, 3);
    assert.match(rest.rows[0], /Founding grant.*£90.*2024/);
    const b = M.bounds(rest.box);
    assert.ok(b.x0 >= 0 && b.y0 >= 0 && b.x1 <= rest.w && b.y1 <= rest.h, `cropped: ${JSON.stringify(b)} in ${rest.w}x${rest.h}`);

    // key -> drawing, under a 0.5 scale
    await page.locator('#t .field-marbled__key button').nth(1).focus();
    assert.equal(await page.evaluate(() => document.getElementById('t').marked), 1);
    await page.locator('#t .field-marbled__key button').nth(1).blur();
    assert.equal(await page.evaluate(() => document.getElementById('t').marked), -1);
    // drawing -> key: point at the newest drop's centre, then beside it
    const at = await page.evaluate(() => {
      const el = document.getElementById('t'), r = el.querySelector('.field-marbled__stage').getBoundingClientRect(), d = el.discs.at(-1);
      return { x: r.left + d.x * 0.5, y: r.top + d.y * 0.5 };
    });
    await page.mouse.move(at.x, at.y);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#t li')].map((li) => li.hasAttribute('data-mark'))), [false, false, true]);

    const bad = await page.evaluate(() => {
      const el = document.getElementById('t');
      try { el.drops = [{ label: 'x', value: -1 }]; return false; } catch (e) { return e.name; }
    });
    assert.equal(bad, 'TypeError');

    const all = await page.evaluate(() => {
      const el = document.getElementById('t');
      el.drops = Array.from({ length: 40 }, (_, i) => ({ label: `Gift ${i}`, value: 10 }));
      return { drawn: el.discs.length, twin: el.textContent, buttons: el.querySelectorAll('.field-marbled__key button').length };
    });
    assert.equal(all.drawn, 24);
    assert.equal(all.buttons, 24);
    for (let i = 0; i < 40; i++) assert.ok(all.twin.includes(`Gift ${i}`), `twin lacks Gift ${i}`);
    assert.match(all.twin, /17 earlier/);
    assert.deepEqual(page.errors, []);

    for (const options of [{ reducedMotion: 'reduce' }, { reducedMotion: 'reduce', forcedColors: 'active' }]) {
      const calm = await open(options);
      await calm.waitForTimeout(300);
      const out = await calm.evaluate(() => {
        const el = document.getElementById('t'), d = el.discs.at(-1), s = el.querySelector('.field-marbled__stage');
        el.draw(el.time_s);
        const copy = document.createElement('canvas');
        copy.width = el.canvas.width; copy.height = el.canvas.height;
        const g = copy.getContext('2d');
        g.drawImage(el.canvas, 0, 0);
        const px = (x, y) => [...g.getImageData(Math.round((s.offsetLeft + x) * el.px), Math.round((s.offsetTop + y) * el.px), 1, 1).data];
        return { raf: !!el.raf, on: el.querySelector('.field-marbled__tag').hasAttribute('data-on'), centre: px(d.x, d.y) };
      });
      assert.equal(out.raf, false);
      assert.ok(out.on, 'final frame has its label');
      assert.equal(out.centre[3], 255, 'the newest drop is drawn');
      assert.deepEqual(calm.errors, []);
    }
  } finally { await browser.close(); }
});

test('in the demo: the label follows the marked entry and covers no other drop, the key runs down then across', async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
      await page.waitForTimeout(500);
      for (const nth of [0, 1]) {
        const out = await page.evaluate((nth) => {
          const el = document.querySelectorAll('field-marbled')[nth];
          const stage = el.querySelector('.field-marbled__stage'), tag = el.querySelector('.field-marbled__tag');
          const buttons = [...el.querySelectorAll('.field-marbled__key button')];
          const M = customElements.get('field-marbled');
          const read = () => {
            const box = { x: tag.offsetLeft, y: tag.offsetTop, w: tag.offsetWidth, h: tag.offsetHeight };
            const owners = new Set();
            for (let y = box.y; y <= box.y + box.h; y += 2) for (let x = box.x; x <= box.x + box.w; x += 2) owners.add(M.owner(x, y, el.discs));
            return { text: tag.textContent, owners: [...owners], inside: box.x >= 0 && box.y >= 0 && box.x + box.w <= stage.clientWidth && box.y + box.h <= stage.clientHeight };
          };
          const rest = read();
          const scroll = scrollY;
          const marked = buttons.map((b, i) => { b.focus({ preventScroll: true }); const r = read(); b.blur(); return { ...r, i, name: b.querySelector('.field-marbled__name').textContent, amount: b.querySelector('.field-marbled__amount').textContent }; });
          return { rest, after: read(), marked, moved: scrollY - scroll,
            rows: buttons.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }) };
        }, nth);
        const newest = out.rows.length - 1;
        assert.ok(out.rest.inside && out.rest.owners.every((o) => o === -1 || o === newest), `${width} rest covers ${out.rest.owners}`);
        for (const m of out.marked) {
          assert.ok(m.text.includes(m.name) && m.text.includes(m.amount), `${width} row ${m.i}: label says "${m.text}"`);
          assert.ok(m.inside, `${width} row ${m.i}: label leaves the stage`);
          assert.ok(m.owners.every((o) => o === -1 || o === m.i), `${width} row ${m.i}: label covers ${m.owners}`);
        }
        assert.equal(out.after.text, out.rest.text);
        assert.equal(out.moved, 0);
        let columns = 1;
        for (let i = 1; i < out.rows.length; i++) {
          const [x, y] = out.rows[i], [px, py] = out.rows[i - 1];
          if (x === px) assert.ok(y > py, `${width}: row ${i} is not below row ${i - 1}`);
          else { assert.ok(x > px && y < py, `${width}: row ${i} reads across`); columns++; }
        }
        assert.equal(columns, width > 1000 ? 2 : 1);
      }
      await page.close();
    }
  } finally { await browser.close(); }
});

test('in the demo: moving frames are drawn smaller, the resting one at full quality', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'no-preference' });
    // recorded from inside draw(): on a loaded machine a test cannot count on reading the page mid-entrance
    await page.addInitScript(() => {
      window.moving = [];
      addEventListener('DOMContentLoaded', () => customElements.whenDefined('field-marbled').then(() => {
        const C = customElements.get('field-marbled'), draw = C.prototype.draw;
        C.prototype.draw = function (t) {
          draw.call(this, t);
          if (this === document.querySelector('field-marbled') && this.raf && !this.done) window.moving.push(this.canvas.width / this.clientWidth);
        };
      }));
    });
    await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('field-marbled').done, null, { timeout: 20000 });
    const out = await page.evaluate(() => {
      const el = document.querySelector('field-marbled');
      return { moving: window.moving, raf: !!el.raf, ratio: el.canvas.width / el.clientWidth, full: Math.min(2, Math.sqrt(2e6 / (el.clientWidth * el.clientHeight))) };
    });
    assert.ok(out.moving.length > 0 && out.moving.every((r) => r < 1.6), `moving at ${out.moving.slice(0, 4)}`);
    // full quality is the screen's ratio, or less where field-base caps a canvas at 2 million pixels
    assert.ok(!out.raf && Math.abs(out.ratio - out.full) < 0.01, `at rest ${out.ratio} of ${out.full}`);
  } finally { await browser.close(); }
});
