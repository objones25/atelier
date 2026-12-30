// Run: node --test plugin/skills/fields/pieces/field-marbled/field-marbled.test.mjs
import { test, describe, after } from 'node:test';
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

// one browser for the file, and the page cases run side by side, each on its own page (as field-contour's tests do)
const cases = [];
const inPage = (name, body) => cases.push([name, body]);
let shared;
after(async () => (await shared)?.close());
const launch = () => (shared ??= chromium.launch());
/* Without a GPU the shader costs seconds a frame, and the demo has two big drawings. Only a case that reads pixels
   asks for them with `paint`; the rest check the DOM and the element's state, which are the same either way. */
const newPage = async ({ paint = false, ...options }) => {
  const page = await (await launch()).newPage(options);
  if (!paint) await page.addInitScript(() => { WebGLRenderingContext.prototype.drawArrays = () => {}; });
  return page;
};
/* two rendering steps and a task: enough for observers and resize handlers to have run */
/* jump to the last frame, where the entrance itself is not what is checked */
const skip = (page) => page.evaluate(() => { for (const el of document.querySelectorAll('field-marbled')) el.started_ms -= 60000; });
const tick = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r)))));
const LOADED_MS = 30000; // a loaded machine can take a while to play an entrance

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

inPage('in the page: fit, key link, scaled ancestor, text twin, stillness, reduced motion, forced colours', async () => {
    const url = new URL('demo.html?theme=paper&bare', import.meta.url).href;
    const open = async (options) => {
      const page = await newPage(options);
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
    await page.waitForFunction(() => document.getElementById('t').raf && document.getElementById('t').started_ms, null, { timeout: LOADED_MS });
    assert.equal(await page.locator('#t .field-marbled__tag[data-on]').count(), 0, 'no label before the newest stops');
    await skip(page);
    await page.waitForFunction(() => document.getElementById('t').done, null, { timeout: LOADED_MS });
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

    for (const options of [{ paint: true, reducedMotion: 'reduce' }, { paint: true, reducedMotion: 'reduce', forcedColors: 'active' }]) {
      const calm = await open(options);
      await calm.waitForFunction(() => document.getElementById('t').done, null, { timeout: LOADED_MS });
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
});

inPage('in the demo: the label follows the marked entry and covers no other drop, the key runs down then across', async () => {
    for (const width of [1440, 390]) {
      const page = await newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
      await page.waitForFunction(() => [...document.querySelectorAll('field-marbled')].every((el) => el.done), null, { timeout: LOADED_MS });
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
});

inPage('in the demo: moving frames are drawn smaller, the resting one at full quality', async () => {
    const page = await newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'no-preference' });
    // recorded from inside draw(): on a loaded machine a test cannot count on reading the page mid-entrance
    await page.addInitScript(() => {
      window.moving = [];
      // hooked as the element is defined: later, the entrance may already be over
      const define = customElements.define;
      customElements.define = (name, C) => {
        const draw = C.prototype.draw;
        if (name === 'field-marbled') {
          C.prototype.draw = function (t) {
            draw.call(this, t);
            if (this === document.querySelector('field-marbled') && this.entries && this.raf && !this.done) window.moving.push(this.canvas.width / this.clientWidth);
          };
        }
        define.call(customElements, name, C);
      };
    });
    await page.goto(new URL('demo.html?theme=paper&bare', import.meta.url).href, { waitUntil: 'load' });
    await page.waitForFunction(() => window.moving.length, null, { timeout: LOADED_MS });
    await skip(page);
    await page.waitForFunction(() => document.querySelector('field-marbled').done, null, { timeout: LOADED_MS });
    const out = await page.evaluate(() => {
      const el = document.querySelector('field-marbled');
      return { moving: window.moving, raf: !!el.raf, ratio: el.canvas.width / el.clientWidth, full: Math.min(2, Math.sqrt(2e6 / (el.clientWidth * el.clientHeight))) };
    });
    assert.ok(out.moving.length > 0 && out.moving.every((r) => r < 1.6), `moving at ${out.moving.slice(0, 4)}`);
    // full quality is the screen's ratio, or less where field-base caps a canvas at 2 million pixels
    assert.ok(!out.raf && Math.abs(out.ratio - out.full) < 0.01, `at rest ${out.ratio} of ${out.full}`);
});

test('outline: the line lies on the true edge, not on the sampled px', () => {
  const discs = [{ x: 101.3, y: 99.6, r: 80.4 }];
  const off = [...M.outline(discs, 0, { w: 200, h: 200 }).matchAll(/M([\d.-]+) ([\d.-]+)L/g)]
    .map((m) => Math.abs(Math.hypot(m[1] - discs[0].x, m[2] - discs[0].y) - discs[0].r)).sort((a, b) => a - b);
  assert.ok(off.length > 300);
  assert.ok(off[Math.floor(off.length * 0.95)] < 0.05, `95th percentile ${off[Math.floor(off.length * 0.95)].toFixed(3)}px off the circle`);
});

test('mask: map cells clear of a drop\'s edge are filled as blocks, not asked px by px', () => {
  const data = Array.from({ length: 17 }, (_, i) => ({ label: `d${i}`, value: 10 + i, group: `k${i % 3}` }));
  const stage = { w: 640, h: 512 }, world = M.layout(data, 7);
  const discs = M.fit(world, M.bounds(world), stage, 68), map = M.map(discs, stage);
  const real = M.owner;
  let asked = 0;
  M.owner = (...args) => { asked++; return real(...args); };
  try {
    discs.forEach((_, i) => M.mask(discs, i, map));
  } finally { M.owner = real; }
  const share = asked / (stage.w * stage.h);
  assert.ok(share < 0.5, `all 17 drops together ask about ${(share * 100).toFixed(0)}% of the stage's px`);
});

/* ---- review findings ---- */

test('map: a drop too thin to own a cell still gets an anchor inside itself', () => {
  let none = 0;
  for (let run = 0; run < 40; run++) {
    // skewed amounts: most drops tiny, a few huge
    const data = Array.from({ length: 24 }, (_, i) => ({ label: `d${i}`, value: rand() ** -2, group: `g${Math.floor(rand() * 3)}` }));
    const world = M.layout(data, 7);
    const discs = M.fit(world, M.bounds(world), { w: 346, h: 400 }, 68);
    const map = M.map(discs, { w: 346, h: 400 });
    discs.forEach((_, i) => {
      if (!map.owner.includes(i)) none++;
      const a = map.anchors[i];
      assert.equal(M.owner(a.x, a.y, discs), i, `run ${run} drop ${i}`);
    });
  }
  assert.ok(none > 0, 'the data has no thin drop, so nothing was tested');
});

test('outline: closed loops along the drop\'s edge, none small enough to be a speck', () => {
  const world = M.layout(M.drawn(list(17, 4)), 11);
  const stage = { w: 500, h: 512 };
  const discs = M.fit(world, M.bounds(world), stage, 68);
  let drawn = 0;
  discs.forEach((_, i) => {
    const d = M.outline(discs, i, stage);
    const segments = [...d.matchAll(/M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)/g)].map((m) => m.slice(1).map(Number));
    if (!segments.length) return;
    drawn++;
    // every end is shared by two segments, and segments joined end to end make the loops
    const parent = new Map();
    const find = (k) => (parent.get(k) === k ? k : (parent.set(k, find(parent.get(k))), parent.get(k)));
    const degree = new Map();
    for (const [x1, y1, x2, y2] of segments) {
      for (const k of [`${x1},${y1}`, `${x2},${y2}`]) { degree.set(k, (degree.get(k) ?? 0) + 1); if (!parent.has(k)) parent.set(k, k); }
      parent.set(find(`${x1},${y1}`), find(`${x2},${y2}`));
    }
    assert.ok([...degree.values()].every((n) => n === 2), `drop ${i}: an open end`);
    const length = new Map();
    for (const [x1, y1, x2, y2] of segments) {
      const root = find(`${x1},${y1}`);
      length.set(root, (length.get(root) ?? 0) + Math.hypot(x2 - x1, y2 - y1));
      const x = (x1 + x2) / 2, y = (y1 + y2) / 2;
      const near = new Set();
      for (let a = 0; a < 24; a++) for (const r of [0, 0.7, 1.4, 2.1]) near.add(M.owner(x + r * Math.cos(a / 24 * 2 * Math.PI), y + r * Math.sin(a / 24 * 2 * Math.PI), discs) === i);
      assert.equal(near.size, 2, `drop ${i}: ${x},${y} is not on its edge`);
    }
    for (const n of length.values()) assert.ok(n >= 5, `drop ${i}: a speck ${n.toFixed(1)}px round`);
  });
  assert.ok(drawn >= 14, `${drawn} outlines`);
});

const many = Array.from({ length: 17 }, (_, i) => ({ label: `g${i}`, value: 10 + i, group: `k${i % 3}` }));
const demo = new URL('demo.html?theme=paper&bare', import.meta.url).href;
async function open(data, { attrs = {}, css = 'width:640px', dir, ...options } = {}) {
  const page = await newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce', ...options });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e));
  await page.goto(demo, { waitUntil: 'load' });
  await page.evaluate(([data, attrs, css, dir]) => {
    if (dir) document.documentElement.dir = dir;
    document.body.textContent = '';
    const host = document.createElement('div');
    host.style.cssText = css;
    const el = document.createElement('field-marbled');
    el.id = 't';
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (data) el.drops = data;
    host.append(el);
    document.body.append(host);
  }, [data, attrs, css, dir]);
  await page.waitForFunction(() => document.getElementById('t').w);
  return page;
}
const finished = (page) => page.waitForFunction(() => document.getElementById('t').done, null, { timeout: LOADED_MS });
/* put the entrance `ms` in, in the same task as what follows it, so a slow machine cannot finish it first */
const PART_WAY = `const el = document.getElementById('t'); el.started_ms = performance.now() - MS; el.ran_s = 0; el.draw(el.time_s);`;
const partWay = (page, ms, then = '') => page.evaluate(`(() => { ${PART_WAY.replace('MS', ms)} ${then} })()`);
const started = (page) => page.waitForFunction(() => document.getElementById('t').started_ms, null, { timeout: LOADED_MS });
const whole = (page) => page.evaluate(() => {
  const el = document.getElementById('t');
  return { done: el.done, ran_s: el.ran_s, short: el.shown.filter((d, i) => Math.abs(d.r - el.discs[i].r) > 1e-9).length, label: el.querySelector('.field-marbled__tag').hasAttribute('data-on') };
});

inPage('an update after the entrance, and a slow speed, still end on the whole drawing inside 5 s of running', async () => {
  const update = async () => {
    const page = await open(many, { reducedMotion: 'no-preference' });
    await started(page);
    await skip(page); // the first entrance only has to be over
    await finished(page);
    await page.evaluate((data) => { document.getElementById('t').drops = [...data, { label: 'New', value: 40, group: 'k1' }]; }, many);
    return page;
  };
  for (const page of await Promise.all([update(), open(many, { reducedMotion: 'no-preference', attrs: { speed: '0.25' } })])) {
    await finished(page);
    const out = await whole(page);
    assert.deepEqual([out.short, out.label], [0, true]);
    assert.ok(out.ran_s <= 5.3, `ran ${out.ran_s}`);
  }
});

inPage('a frame drawn near the end of the 5 s is the finished one', async () => {
  const page = await open(many, { reducedMotion: 'no-preference' });
  await started(page);
  const out = await page.evaluate(() => { const el = document.getElementById('t'); el.done = false; el.ran_s = 4.8; el.draw(0); return el.done; });
  assert.equal(out, true);
});

inPage('reduced motion turned on during the entrance shows the finished drawing at once', async () => {
  const page = await open(many, { reducedMotion: 'no-preference' });
  await started(page);
  // the loop skips frames to hold its rate, so the change can reach the base before any further draw: force that order
  await partWay(page, 500, "Object.defineProperty(el, 'fps', { get: () => 0.01 });");
  assert.equal(await page.evaluate(() => document.getElementById('t').done), false, 'already over: nothing tested');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await finished(page);
  const out = await whole(page);
  assert.deepEqual([out.done, out.short, out.label], [true, 0, true]);
});

inPage('a change of data or attributes keeps focus on the same entry, without scrolling', async () => {
  const page = await open(many, { css: 'width:640px;margin-bottom:2000px' });
  await page.locator('#t button').nth(3).focus();
  const focus = () => page.evaluate(() => [document.activeElement.querySelector?.('.field-marbled__name')?.textContent, scrollY, document.getElementById('t').marked]);
  const scroll = (await focus())[1];
  await page.evaluate((data) => { document.getElementById('t').drops = [{ label: 'Older', value: 5 }, ...data]; }, many);
  assert.deepEqual(await focus(), ['g3', scroll, 4]);
  await page.evaluate(() => scrollTo(0, 900));
  await page.evaluate(() => document.getElementById('t').setAttribute('unit', 'kg'));
  assert.deepEqual(await focus(), ['g3', 900, 4]);
});

inPage('right to left: amounts stay in order and names sit beside their swatch', async () => {
  const page = await open(many, { dir: 'rtl', attrs: { prefix: '£', unit: 'kg' } });
  const out = await page.evaluate(() => {
    const el = document.getElementById('t');
    const x = (node, i) => { const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + 1); return r.getBoundingClientRect().left; };
    const ordered = [el.querySelector('.field-marbled__row .field-marbled__amount'), el.querySelector('.field-marbled__tag .field-marbled__amount')]
      .map((s) => x(s.firstChild, 0) < x(s.firstChild, 1) && x(s.firstChild, 1) < x(s.firstChild, s.textContent.length - 1));
    const row = el.querySelector('.field-marbled__row');
    const range = document.createRange();
    range.selectNodeContents(row.querySelector('.field-marbled__name'));
    return { ordered, gap: row.querySelector('.field-marbled__swatch').getBoundingClientRect().left - range.getBoundingClientRect().right };
  });
  assert.deepEqual(out.ordered, [true, true], 'the £ must stay left of the digits and the unit right of them');
  assert.ok(out.gap < 16, `name ${out.gap}px from its swatch`);
});

inPage('the drawn pixels: each entry has its swatch\'s colour and its amount\'s share of the ink', async () => {
  const data = [60, 25, 45, 30, 50, 20].map((value, i) => ({ label: `n${i}`, value, group: `g${i}` }));
  const page = await open(data, { paint: true, deviceScaleFactor: 2 });
  const out = await page.evaluate(() => {
    const el = document.getElementById('t'), stage = el.querySelector('.field-marbled__stage');
    el.draw(0);
    const copy = document.createElement('canvas');
    copy.width = el.canvas.width;
    copy.height = el.canvas.height;
    const g = copy.getContext('2d', { willReadFrequently: true });
    g.drawImage(el.canvas, 0, 0);
    const pixels = g.getImageData(Math.floor(stage.offsetLeft * el.px), Math.floor(stage.offsetTop * el.px), Math.floor(stage.clientWidth * el.px), Math.floor(stage.clientHeight * el.px)).data;
    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const swatches = [...el.querySelectorAll('.field-marbled__swatch')].map((s) => {
      probe.fillStyle = getComputedStyle(s).backgroundColor;
      probe.fillRect(0, 0, 1, 1);
      return probe.getImageData(0, 0, 1, 1).data.slice(0, 3);
    });
    const count = swatches.map(() => 0);
    for (let k = 0; k < pixels.length; k += 4) {
      if (pixels[k + 3] < 255) continue;
      const i = swatches.findIndex((c) => Math.abs(c[0] - pixels[k]) <= 2 && Math.abs(c[1] - pixels[k + 1]) <= 2 && Math.abs(c[2] - pixels[k + 2]) <= 2);
      if (i >= 0) count[i]++;
    }
    return { count, summary: el.querySelector('.field-marbled__summary').textContent };
  });
  const ink = out.count.reduce((a, b) => a + b, 0);
  data.forEach((d, i) => assert.ok(Math.abs(out.count[i] / ink / (d.value / 230) - 1) < 0.06, `entry ${i}: ${(out.count[i] / ink).toFixed(3)} of the ink for ${(d.value / 230).toFixed(3)} of the total`));
  assert.match(out.summary, /6 entries, 230 in all/);
});

inPage('forced colours: the drops are painted Canvas and the marked one Highlight', async () => {
  const page = await open(many, { paint: true, forcedColors: 'active', colorScheme: 'dark' });
  await page.locator('#t button').nth(16).focus();
  const out = await page.evaluate(() => {
    const el = document.getElementById('t'), stage = el.querySelector('.field-marbled__stage');
    el.draw(0);
    const copy = document.createElement('canvas');
    copy.width = el.canvas.width;
    copy.height = el.canvas.height;
    const g = copy.getContext('2d', { willReadFrequently: true });
    g.drawImage(el.canvas, 0, 0);
    const at = (i) => { const d = el.discs[i]; const a = el.map.anchors[i]; return [...g.getImageData(Math.round((stage.offsetLeft + a.x) * el.px), Math.round((stage.offsetTop + a.y) * el.px), 1, 1).data]; };
    const system = (name) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = name; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
    return { rest: [at(0), at(8)], marked: at(16), canvas: system('Canvas'), highlight: system('Highlight') };
  });
  assert.deepEqual(out.rest, [out.canvas, out.canvas]);
  assert.deepEqual(out.marked, out.highlight);
});

inPage('long names wrap inside the element, and a very long one does not squeeze the drawing away', async () => {
  const name = 'The Margaret and Harold Whitcombe Memorial Charitable Trust '.repeat(8);
  const data = (label) => [{ label: 'A', value: 90 }, { label, value: 34 }, { label: 'x'.repeat(90), value: 34 }, { label: 'C', value: 34 }];
  const read = async (label) => {
    const page = await open(data(label), { css: 'width:320px' });
    return page.evaluate(() => {
      const el = document.getElementById('t');
      const out = { over: el.scrollWidth - el.clientWidth, biggest: Math.max(...el.discs.map((d) => d.r)), labels: [] };
      for (const i of [1, 2]) {
        el.querySelectorAll('button')[i].focus({ preventScroll: true });
        const tag = el.querySelector('.field-marbled__tag');
        out.labels.push({ over: tag.scrollWidth - tag.clientWidth, h: tag.offsetHeight });
      }
      return out;
    });
  };
  const short = await read('B'), long = await read(name);
  assert.equal(long.over, 0);
  assert.deepEqual(long.labels.map((l) => l.over), [0, 0]);
  assert.ok(long.labels.every((l) => l.h < 160), `label ${long.labels.map((l) => l.h)}px tall`);
  assert.ok(long.biggest > 0.75 * short.biggest, `drops shrank from ${short.biggest} to ${long.biggest}`);
});

inPage('with pause-button: pause and play hold the entrance, then the same button replays it', async () => {
  const page = await open(many, { reducedMotion: 'no-preference', attrs: { 'pause-button': '' } });
  await started(page);
  const button = page.locator('#t .field__pause');
  const state = () => page.evaluate(() => { const el = document.getElementById('t'), b = el.querySelector('.field__pause'); return { text: b.textContent, done: el.done, raf: !!el.raf, focused: document.activeElement === b, same: !window.kept || window.kept === b }; });
  await partWay(page, 500, "window.kept = el.button; el.button.focus(); el.button.click();");
  assert.deepEqual(await state(), { text: 'Play motion', done: false, raf: false, focused: true, same: true });
  await button.click();
  await started(page);
  await skip(page);
  await finished(page);
  assert.deepEqual(await state(), { text: 'Replay', done: true, raf: false, focused: true, same: true });
  await button.click();
  const again = await state();
  assert.deepEqual([again.text, again.done, again.focused, again.same], ['Pause motion', false, true, true]);
  assert.equal(await page.locator('#t .field-marbled__tag[data-on]').count(), 0);
  await started(page);
  await skip(page);
  await finished(page);
});

inPage('small amounts are not shown as zero, and one entry is "1 entry"', async () => {
  const page = await open([{ label: 'a', value: 0.004 }]);
  const text = await page.evaluate(() => document.getElementById('t').textContent);
  assert.match(text, /1 entry, 0\.004 in all/);
});

inPage('a drop too small to see is still labelled, with the leader ending on it', async () => {
  const page = await open([{ label: 'Small', value: 1, group: 'a' }, { label: 'Mid', value: 50, group: 'b' }, { label: 'Huge', value: 100000, group: 'c' }], { css: 'width:360px' });
  await page.locator('#t button').first().focus();
  const out = await page.evaluate(() => {
    const el = document.getElementById('t'), dot = el.querySelector('.field-marbled__lead-dot');
    return { text: el.querySelector('.field-marbled__tag').textContent, shown: el.querySelector('.field-marbled__lead').hasAttribute('data-on'),
      owner: customElements.get('field-marbled').owner(+dot.getAttribute('cx'), +dot.getAttribute('cy'), el.discs) };
  });
  assert.match(out.text, /Small/);
  assert.deepEqual([out.shown, out.owner], [true, 0]);
});

inPage('a marked drop gets one vector outline, cleared when the mark goes', async () => {
  const page = await open(many);
  const path = () => page.evaluate(() => document.querySelector('#t .field-marbled__outline path').getAttribute('d'));
  assert.equal(await path(), '');
  await page.locator('#t button').nth(2).focus();
  assert.ok((await path()).length > 100);
  await page.locator('#t button').nth(2).blur();
  assert.equal(await path(), '');
});

inPage('invalid JSON in the attribute is a TypeError', async () => {
  const page = await open(many);
  await page.evaluate(() => document.getElementById('t').setAttribute('drops', '[{'));
  await tick(page);
  // an error thrown in an element callback is reported as "Uncaught <name>"
  assert.deepEqual(page.errors.map((e) => e.name.replace('Uncaught ', '')), ['TypeError']);
});

inPage('without WebGL the drawing\'s box is gone and the key stays', async () => {
  const page = await (await launch()).newPage({ viewport: { width: 390, height: 800 } });
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === 'webgl' ? null : get.call(this, type, ...rest); };
  });
  await page.goto(demo, { waitUntil: 'load' });
  const out = await page.evaluate(() => { const el = document.querySelector('field-marbled'); return { box: el.querySelector('.field-marbled__stage').offsetHeight, rows: el.querySelectorAll('button').length }; });
  assert.deepEqual(out, { box: 0, rows: 17 });
});

inPage('a clone, and an element removed and put back, have one drawing and one key', async () => {
  const page = await open(many, { attrs: { 'pause-button': '' } });
  const count = () => page.evaluate(() => [...document.querySelectorAll('field-marbled')].map((el) => ['canvas', '.field-marbled__stage', '.field-marbled__key', '.field-marbled__summary'].map((s) => el.querySelectorAll(`:scope ${s}`).length).join()));
  await page.evaluate(() => { const el = document.getElementById('t'); el.after(el.cloneNode(true)); el.setAttribute('data-first', ''); });
  assert.deepEqual(await count(), ['1,1,1,1', '1,1,1,1']);
  await page.evaluate(() => { const el = document.querySelector('[data-first]'), host = el.parentElement; el.remove(); host.prepend(el); });
  await tick(page);
  assert.deepEqual(await count(), ['1,1,1,1', '1,1,1,1']);
  assert.equal(await page.evaluate(() => document.querySelector('[data-first]').done), true);
  assert.deepEqual(page.errors, []);
});

inPage('touch: a swipe that starts on the drawing scrolls the page and marks nothing; a tap marks', async () => {
  const page = await open(many, { css: 'width:360px;margin-bottom:2000px', viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });
  const at = await page.evaluate(() => { const el = document.getElementById('t'), r = el.querySelector('.field-marbled__stage').getBoundingClientRect(), a = el.map.anchors[16]; return { x: r.left + a.x, y: r.top + a.y }; });
  const cdp = await page.context().newCDPSession(page);
  // real touch events, a step at a time: Chromium's synthesizeScrollGesture scrolls no page at all on Linux
  const touch = (type, dy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: dy === undefined ? [] : [{ x: Math.round(at.x), y: Math.round(at.y) - dy }] });
  await touch('touchStart', 0);
  for (let dy = 20; dy <= 200; dy += 20) { await touch('touchMove', dy); await tick(page); }
  for (let still = 0; still < 5; still++) { await touch('touchMove', 200); await tick(page); } // rests, so it does not fling on into the tap
  await touch('touchEnd');
  await page.waitForFunction(() => scrollY > 100);
  await tick(page);
  const after = await page.evaluate(() => [scrollY > 100, document.getElementById('t').marked]);
  assert.deepEqual(after, [true, -1]);
  await page.evaluate(() => scrollTo(0, 0));
  await page.touchscreen.tap(at.x, at.y);
  assert.equal(await page.evaluate(() => document.getElementById('t').marked), 16);
});

/* ---- second review ---- */

inPage('a frame held by Pause is drawn at full resolution, and moves on at the lower one', async () => {
  const page = await open(many, { deviceScaleFactor: 2, reducedMotion: 'no-preference', attrs: { 'pause-button': '' } });
  await started(page);
  await partWay(page, 1500, 'el.button.click();');
  await tick(page);
  const read = () => page.evaluate(() => {
    const el = document.getElementById('t');
    return { done: el.done, sharp: Math.abs(el.canvas.width - el.clientWidth * el.fullPx) <= 1, full: el.fullPx };
  });
  const held = await read();
  assert.ok(held.full > 1.25, `the page has no more pixels to give: ${held.full}`);
  assert.deepEqual([held.done, held.sharp], [false, true]);
  await page.evaluate(() => { const el = document.getElementById('t'); el.paused = false; el.draw(el.time_s); });
  const moving = await read();
  assert.deepEqual([moving.done, moving.sharp], [false, false]);
});

inPage('marked while paused part way: the outline and label are drawn from the drops as shown', async () => {
  const page = await open(many, { reducedMotion: 'no-preference', attrs: { 'pause-button': '' } });
  await started(page);
  await partWay(page, 1500, 'el.button.click();');
  const read = () => page.evaluate(() => {
    const el = document.getElementById('t'), C = customElements.get('field-marbled');
    const d = el.querySelector('.field-marbled__outline path').getAttribute('d') ?? '', tag = el.querySelector('.field-marbled__tag');
    return { done: el.done, label: tag.hasAttribute('data-on') && tag.textContent, length: d.length,
      asShown: d === C.outline(el.shown, 0, { w: el.stage.clientWidth, h: el.stage.clientHeight }) };
  });
  await page.locator('#t button[data-i]').first().focus();
  let out = await read();
  assert.equal(out.done, false, 'paused too late: nothing tested');
  assert.match(String(out.label), /g0/);
  assert.ok(out.length > 100 && out.asShown, JSON.stringify(out));
  // a drop that has not landed has nothing to label
  await page.locator('#t button[data-i]').last().focus();
  out = await read();
  assert.deepEqual([out.label, out.length], [false, 0]);
  await page.locator('#t button[data-i]').first().focus();
  await page.locator('#t button[data-i]').first().blur();
  out = await read();
  assert.deepEqual([out.label, out.length], [false, 0], 'mark gone');
  // and nothing stays on the drawing once it moves again
  await page.locator('#t button[data-i]').first().focus();
  const moving = await page.evaluate(() => {
    const el = document.getElementById('t');
    el.paused = false;
    el.draw(el.time_s);
    return [el.done, el.querySelector('.field-marbled__tag').hasAttribute('data-on'), el.querySelector('.field-marbled__outline path').getAttribute('d') ?? ''];
  });
  assert.deepEqual(moving, [false, false, '']);
});

inPage('new data late in the 5 s: the new drop is still short, the count having restarted', async () => {
  const page = await open(many, { reducedMotion: 'no-preference' });
  await started(page);
  const out = await page.evaluate((data) => {
    const el = document.getElementById('t');
    el.ran_s = 4.8;
    el.drops = [...data, { label: 'New', value: 40, group: 'k1' }];
    return [el.done, el.shown.at(-1).r < el.discs.at(-1).r];
  }, many);
  assert.deepEqual(out, [false, true]);
});

inPage('Play goes on from the held moment, however long the pause', async () => {
  const page = await open(many, { reducedMotion: 'no-preference', attrs: { 'pause-button': '' } });
  await started(page);
  const [held, resumed, done] = await page.evaluate(() => {
    const el = document.getElementById('t');
    el.started_ms = performance.now() - 800;
    el.ran_s = 0;
    el.draw(el.time_s);
    el.button.click();
    const held = el.at_s;
    el.started_ms -= 60000; // as if a minute had passed on hold
    el.button.click();
    el.draw(el.time_s);
    return [held, el.at_s, el.done];
  });
  assert.equal(done, false);
  assert.ok(resumed >= held && resumed - held < 0.5, `held at ${held}, went on at ${resumed}`);
});

inPage('a very low speed is raised so the entrance ends by itself before the 5 s cutoff', async () => {
  const page = await open(many, { reducedMotion: 'no-preference', attrs: { speed: '0.1' } });
  await started(page);
  assert.equal(await page.evaluate(() => { const el = document.getElementById('t'); el.started_ms -= 4600; el.draw(el.time_s); return el.done; }), true);
});

/* in a 7rem box: the stage's height, the label strip's share of it, and the drops each row's label covers besides its own */
async function shortBox(data) {
  const page = await open(data, { css: 'width:360px;--field-marbled-height:7rem' });
  return page.evaluate(() => {
    const el = document.getElementById('t'), C = customElements.get('field-marbled'), tag = el.querySelector('.field-marbled__tag');
    const covered = [...el.querySelectorAll('button')].flatMap((b, i) => {
      b.focus({ preventScroll: true });
      const owners = new Set();
      for (let y = tag.offsetTop; y <= tag.offsetTop + tag.offsetHeight; y += 2) {
        for (let x = tag.offsetLeft; x <= tag.offsetLeft + tag.offsetWidth; x += 2) owners.add(C.owner(x, y, el.discs));
      }
      return [...owners].filter((o) => o !== -1 && o !== i);
    });
    return { h: el.stage.clientHeight, share: el.reserve / el.stage.clientHeight, covered };
  });
}

inPage('a box set to 7rem is held at 10rem, where each label covers no neighbour', async () => {
  const out = await shortBox(many.map((d) => ({ ...d, date: 'Mar 2024' })));
  assert.equal(out.h, 160);
  assert.deepEqual(out.covered, []);
});

inPage('a label of long names in a short box leaves at least 60% of it to the drawing', async () => {
  const long = 'The Margaret and Harold Whitcombe Memorial Charitable Trust '.repeat(4);
  const out = await shortBox([{ label: long, value: 90, date: long }, ...many.slice(0, 6)]);
  assert.ok(out.share <= 0.4, `the label strip takes ${out.share}`);
});

inPage('the first mark of a drop samples only near its edge, not the whole stage', async () => {
  const page = await open(many);
  const worst = await page.evaluate(() => {
    const el = document.getElementById('t'), C = customElements.get('field-marbled'), real = C.owner;
    let n = 0, worst = 0;
    C.owner = (...args) => { n++; return real(...args); };
    for (const b of el.querySelectorAll('button')) {
      el.map = null;
      el.draw(el.time_s); // the resting map, as before any mark
      n = 0;
      b.focus({ preventScroll: true });
      worst = Math.max(worst, n);
    }
    C.owner = real;
    return worst / (el.stage.clientWidth * el.stage.clientHeight);
  });
  assert.ok(worst < 0.3, `${(worst * 100).toFixed(0)}% of the stage's px`);
});

inPage('the pause button sits directly under the drawing and before the key, at any width', async () => {
  for (const width of [1440, 390]) {
    const page = await open(many, { viewport: { width, height: 800 }, reducedMotion: 'no-preference', css: `width:${width - 40}px`, attrs: { 'pause-button': '' } });
    const out = await page.evaluate(() => {
      const el = document.getElementById('t'), stage = el.stage.getBoundingClientRect(), key = el.key.getBoundingClientRect(), b = el.button.getBoundingClientRect();
      return { gap: b.top - stage.bottom, within: b.left >= stage.left && b.right <= stage.right,
        beforeKey: !!(el.button.compareDocumentPosition(el.key) & Node.DOCUMENT_POSITION_FOLLOWING), aboveKey: b.bottom <= key.top, beside: key.left >= stage.right,
        hidden: !!el.button.closest('[aria-hidden]') };
    });
    assert.ok(out.gap >= 0 && out.gap <= 24 && out.within && out.beforeKey && !out.hidden && (out.beside || out.aboveKey), `${width}: ${JSON.stringify(out)}`);
  }
});

inPage('Replay clears a mark left by a tap, so the entrance does not play faded', async () => {
  const page = await open(many, { reducedMotion: 'no-preference', attrs: { 'pause-button': '' } });
  await started(page);
  await skip(page);
  await finished(page);
  const out = await page.evaluate(() => {
    const el = document.getElementById('t'), r = el.stage.getBoundingClientRect(), a = el.map.anchors[16];
    el.stage.dispatchEvent(new MouseEvent('click', { clientX: r.left + a.x, clientY: r.top + a.y }));
    const before = el.marked;
    el.button.click();
    return [before, el.marked, el.querySelectorAll('li[data-mark]').length];
  });
  assert.deepEqual(out, [16, -1, 0]);
});

inPage('right to left: "7 earlier entries" keeps its number first, in the key and on the drawing', async () => {
  const page = await open(Array.from({ length: 30 }, (_, i) => ({ label: `g${i}`, value: 10 })), { dir: 'rtl' });
  await page.locator('#t button').first().focus();
  const out = await page.evaluate(() => [...document.querySelectorAll('#t .field-marbled__more, #t .field-marbled__tag .field-marbled__date')]
    .filter((s) => s.textContent.includes('earlier')).map((s) => {
      const text = document.createTreeWalker(s, NodeFilter.SHOW_TEXT).nextNode();
      const x = (i) => { const r = document.createRange(); r.setStart(text, i); r.setEnd(text, i + 1); return r.getBoundingClientRect().left; };
      return x(0) < x(text.data.indexOf('e'));
    }));
  assert.deepEqual(out, [true, true]);
});

inPage('once the entrance is over no loop runs, however it is woken', async () => {
  for (const attrs of [{}, { 'pause-button': '' }]) {
    const page = await open(many, { reducedMotion: 'no-preference', attrs });
    await started(page);
    await skip(page);
    await finished(page);
    // a resize, a theme change or the pointer all end in sync()
    await page.locator('#t .field-marbled__stage').hover();
    assert.equal(await page.evaluate(() => { const el = document.getElementById('t'); el.sync(); return el.raf; }), 0, JSON.stringify(attrs));
  }
});

describe('field-marbled in a page', { concurrency: 4 }, () => { for (const [name, body] of cases) test(name, body); });
