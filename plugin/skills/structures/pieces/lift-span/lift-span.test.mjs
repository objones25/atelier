// Run: node --test plugin/skills/structures/pieces/lift-span/lift-span.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { open } from '../../assets/page.mjs';
await import('../../assets/facade.js');
await import('./lift-span.js');
const { SPEC, DESIGN, rig, riseFor, drive, describe } = globalThis.liftSpan;
const near = (a, b, what, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, expected ${b}`);

test('HAER WA-100 sheet 1 (https://commons.wikimedia.org/wiki/File:City_Waterway_Bridge,_Spanning_City_Waterway_at_State_Route_509,_Tacoma,_Pierce_County,_WA_HAER_WASH,27-TACO,9-_(sheet_1_of_2).png): lift span 214 ft 3 in, side spans 189 ft, travel 75 ft, clearance 60 ft', () => {
  assert.deepEqual([SPEC.span_ft, SPEC.side_ft, SPEC.travel_ft, SPEC.clearance_ft], [214.25, 189, 75, 60]);
});

test('estimated from HAER WA-100 sheet 1 (https://commons.wikimedia.org/wiki/File:City_Waterway_Bridge,_Spanning_City_Waterway_at_State_Route_509,_Tacoma,_Pierce_County,_WA_HAER_WASH,27-TACO,9-_(sheet_1_of_2).png): towers about 126 ft above deck, trusses 27 ft and 20 ft deep', () => {
  assert.deepEqual([SPEC.tower_ft, SPEC.sideDepth_ft, SPEC.liftDepth_ft], [126, 27, 20]);
});

test('design values, listed in the README: 15 ft sheaves and a lift shown in 8 to 10 s', () => {
  assert.equal(DESIGN.SHEAVE_DIAMETER_FT, 15);
  assert.ok(DESIGN.LIFT_S >= 8 && DESIGN.LIFT_S <= 10);
});

test('the boat needs the bridge opened and fits under it when raised', () => {
  assert.ok(DESIGN.MAST_FT > SPEC.clearance_ft);
  assert.ok(DESIGN.MAST_FT < SPEC.clearance_ft + (SPEC.travel_ft * 2) / 3);
});

test('at every value the counterweight drops exactly as far as the span rises and the rope keeps its length', () => {
  const rope = rig(0).rope_ft;
  for (let v = 0; v <= 1000; v++) {
    const rise = riseFor(v, 1000), r = rig(rise);
    near(r.counterweightDrop_ft, r.spanRise_ft, 'drop');
    near(r.spanRise_ft, (75 * v) / 1000, 'rise');
    near(r.ropeSpan_ft + Math.PI * 7.5 + r.ropeWeight_ft, rope, 'rope', 1e-9);
    near(r.sheaveAngle_rad, rise / 7.5, 'sheave');
    assert.ok(r.ropeSpan_ft > 7.5 && r.weightBottom_ft > 0, `at ${v} the span or the weight runs into something`);
  }
});

test('value and max: clamped to the travel, bad input fails loudly', () => {
  assert.equal(riseFor(2, 5), 30);
  assert.equal(riseFor(-1, 5), 0);
  assert.equal(riseFor(9, 5), 75);
  assert.throws(() => riseFor(NaN, 5), RangeError);
  assert.throws(() => riseFor(1, 0), RangeError);
});

test('the car wheels roll without skating, and it waits at a closed gate', () => {
  let car = { x_ft: -200, wheel_rad: 0 };
  for (let i = 0; i < 60; i++) car = drive(car, 1 / 60, true);
  near(car.x_ft - -200, car.wheel_rad * (DESIGN.WHEEL_FT / 2), 'ground speed equals wheel speed', 1e-6);
  near(car.x_ft - -200, DESIGN.CAR_FPS, 'speed', 1e-6);
  const from = car.x_ft;
  for (let i = 0; i < 1200; i++) car = drive(car, 1 / 60, false);
  near(car.x_ft, DESIGN.STOP_FT, 'stops at the gate', 1e-6);
  near(car.x_ft - from, (car.wheel_rad - (from + 200) / (DESIGN.WHEEL_FT / 2)) * (DESIGN.WHEEL_FT / 2), 'still no skating', 1e-6);
});

test('text twin: how far along, and whether the way is open, in words', () => {
  assert.equal(describe(0, 100), '0% done: span down, channel closed to boats');
  assert.equal(describe(40, 100), '40% done: span raised 30 of 75 ft, channel not yet open');
  assert.equal(describe(100, 100), '100% done: span fully raised, 75 ft, channel open to boats');
});

const truss = fileURLToPath(new URL('../../assets/truss.js', import.meta.url));
async function show(html, context) {
  const o = await open('lift-span', '', context);
  await o.page.addScriptTag({ path: truss });
  await o.page.evaluate((h) => { document.body.innerHTML = h; }, html);
  return o;
}
/* where things are drawn, in feet, read back from the SVG */
const drawn = (page) => page.locator('lift-span').evaluate((el) => {
  const box = (s) => el.querySelector(s).getBoundingClientRect();
  const ropes = [...el.querySelectorAll('.lift-span__rope')].map((p) => p.getTotalLength() / el.scale);
  return { span: box('[data-part="span"] .lift-span__chord').bottom / el.scale, weight: box('.lift-span__weight').top / el.scale, ropes };
});

test('in the page: the drawn weights fall by what the drawn span rises, and the drawn ropes keep their length', async () => {
  const { browser, page, errors } = await show('<lift-span value="0" max="100" label="Deploy"></lift-span>', { reducedMotion: 'reduce' });
  try {
    const at0 = await drawn(page);
    for (const v of [13, 50, 100]) {
      await page.locator('lift-span').evaluate((el, n) => { el.value = n; }, v);
      const d = await drawn(page);
      near(at0.span - d.span, 0.75 * v, 'span rise', 0.2);
      near(d.weight - at0.weight, 0.75 * v, 'weight drop', 0.2);
      d.ropes.forEach((r, i) => near(r, at0.ropes[i], 'rope', 0.3));
      assert.equal(await page.locator('[role=progressbar]').getAttribute('aria-valuetext'), describe(v, 100));
    }
    assert.equal(await page.locator('lift-span').evaluate((el) => !!el.raf), false);
    assert.equal(await page.locator('button:visible').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: progress moves the span after the gates drop; with no value the button runs one opening and the span returns', async () => {
  const { browser, page, errors } = await show('<lift-span value="0"></lift-span><lift-span id="b" label="Draw bridge"></lift-span>');
  try {
    const first = page.locator('lift-span').first();
    await first.evaluate((el) => { window.requestAnimationFrame = () => 1; el.stop(); el.value = 40; el.step(0.1); });
    assert.equal(await first.evaluate((el) => el.rise_ft), 0, 'gates first');
    await first.evaluate((el) => { for (let i = 0; i < 300; i++) el.step(0.1); });
    near(await first.evaluate((el) => el.rise_ft), 30, 'settles at the value', 1e-6);
    const signal = page.locator('#b');
    assert.equal(await signal.locator('[role=progressbar]').count(), 0);
    await signal.evaluate((el) => el.pause());
    await signal.getByRole('button', { name: 'Open the channel' }).press('Enter');
    const seen = await signal.evaluate((el) => {
      const log = { rise: 0, words: new Set() };
      for (let i = 0; i < 600; i++) { el.step(0.1); log.rise = Math.max(log.rise, el.rise_ft); log.words.add(el.words); }
      return { rise: log.rise, words: [...log.words], end: el.rise_ft, gate: el.gate };
    });
    assert.equal(seen.rise, 75);
    assert.equal(seen.end, 0);
    assert.equal(seen.gate, 0);
    assert.ok(seen.words.includes('Span fully raised, 75 ft, closed to road traffic and open to boats'));
    assert.equal(seen.words.at(-1) === 'Span down, open to road traffic' || seen.words.includes('Span down, open to road traffic'), true);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('with no value, reduced motion shows the span two thirds up, with no boat', async () => {
  const { browser, page, errors } = await show('<lift-span></lift-span>', { reducedMotion: 'reduce' });
  try {
    const s = await page.locator('lift-span').evaluate((el) => ({ rise: el.rise_ft, boat: el.hasAttribute('data-boat') }));
    assert.deepEqual(s, { rise: 50, boat: false });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('Danziger Bridge (https://heavymovablestructures.org/wp-content/uploads/2017/12/00358.pdf): the same 75 ft at no more than 0.9 ft/s, so the caption claims at least 9 times faster', async () => {
  assert.equal(SPEC.travel_ft / 0.9 / DESIGN.LIFT_S >= 9, true);
  const { browser, page, errors } = await show('<lift-span value="10"></lift-span>');
  try {
    const note = await page.locator('.lift-span__note').textContent();
    assert.match(note, /travels in 9\ss here, at least 9\stimes faster than the Danziger Bridge in New Orleans/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

/* the boat as shown or not, against the lift span and the water */
const boat = (el) => {
  const hull = el.querySelector('.lift-span__hull').getBoundingClientRect(), span = el.querySelector('[data-part="span"]').getBoundingClientRect();
  return {
    shown: el.hasAttribute('data-boat'), rise: el.rise_ft, at: `${hull.x},${hull.y},${hull.width},${hull.height}`,
    overlaps: hull.left < span.right && hull.right > span.left && hull.top < span.bottom && hull.bottom > span.top,
    waterline_ft: (el.Y(0) - (hull.bottom - el.svg.getBoundingClientRect().top)) / el.scale,
  };
};

test('in the page: the boat shows only at full raise, lying still on the water clear of the span, for a few seconds', async () => {
  const { browser, page, errors } = await show('<lift-span></lift-span>');
  try {
    const log = await page.locator('lift-span').evaluate((el, read) => {
      const at = new Function(`return ${read}`)();
      el.pause();
      const out = [at(el)];
      el.raise(); el.pause();
      for (let i = 0; i < 400; i++) { el.step(0.1); out.push(at(el)); }
      return out;
    }, boat.toString());
    const shown = log.filter((s) => s.shown);
    assert.equal(log[0].shown, false, 'not at rest');
    assert.equal(log.at(-1).shown, false, 'gone after');
    for (const s of shown) { assert.equal(s.rise, 75); assert.equal(s.overlaps, false); }
    assert.equal(new Set(log.map((s) => s.at)).size, 1, 'it never moves or changes size');
    assert.ok(Math.abs(shown[0].waterline_ft - -SPEC.clearance_ft) <= 5, `on the water lines: ${shown[0].waterline_ft}`);
    assert.ok(shown.length >= 30 && shown.length <= 80, `lies there ${shown.length / 10} s`);
    const fade = await page.locator('.lift-span__boat').evaluate((e) => { const c = getComputedStyle(e); return [c.opacity, c.transitionProperty, parseFloat(c.transitionDuration) > 0]; });
    assert.deepEqual(fade, ['0', 'opacity', true]);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: in progress mode the boat is there at 100% and not before; under reduced motion with no fade', async () => {
  const { browser, page, errors } = await show('<lift-span value="99"></lift-span>', { reducedMotion: 'reduce' });
  try {
    const read = (v) => page.locator('lift-span').evaluate((el, n) => {
      el.value = n;
      const c = getComputedStyle(el.querySelector('.lift-span__boat'));
      return [el.hasAttribute('data-boat'), c.opacity, parseFloat(c.transitionDuration) < 0.001];
    }, v);
    assert.deepEqual(await read(99), [false, '0', true]);
    assert.deepEqual(await read(100), [true, '1', true]);
    assert.deepEqual(await read(40), [false, '0', true]);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: the gates stand above the side truss when open, reach across when shut, and the car stops short', async () => {
  const { browser, page, errors } = await show('<lift-span></lift-span>');
  try {
    const g = await page.locator('lift-span').evaluate((el) => {
      el.pause();
      const read = () => [...el.querySelectorAll('.lift-span__gate')].map((a) => { const b = a.getBBox(); return { top_ft: (el.Y(0) - b.y) / el.scale, width_ft: b.width / el.scale, dashed: getComputedStyle(a).strokeDasharray !== 'none', px: parseFloat(getComputedStyle(a).strokeWidth), x_ft: (b.x - el.X(0)) / el.scale }; });
      const up = read();
      el.gate = 1; el.place();
      return { up, down: read() };
    });
    assert.equal(g.up.length, 2);
    for (const a of g.up) { assert.ok(a.top_ft > SPEC.sideDepth_ft + 8, `up to ${a.top_ft}`); assert.ok(a.px >= 4 && !a.dashed); }
    for (const a of g.down) assert.ok(a.width_ft >= 30, `across ${a.width_ft}`);
    assert.ok(DESIGN.STOP_FT + 7.5 < g.down[0].x_ft, 'the car stops before the left gate');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('at 64 px: a simpler bridge of its own, the span clear of the deck and both counterweights falling as it rises', async () => {
  const { browser, page, errors } = await show('<div style="width:64px"><lift-span value="0"></lift-span></div>', { reducedMotion: 'reduce' });
  try {
    const read = (v) => page.locator('lift-span').evaluate((el, n) => {
      el.value = n;
      const box = (s) => [...el.svg.querySelectorAll(s)].map((e) => e.getBoundingClientRect());
      return { span: box('.lift-span__tiny-span')[0].bottom, deck: box('.lift-span__tiny-deck')[0].top, weights: box('.lift-span__weight').map((r) => ({ top: r.top, w: r.width })), extras: box('.lift-span__hull, .lift-span__gate, .lift-span__detail').length };
    }, v);
    const at0 = await read(0), at100 = await read(100);
    assert.ok(at0.deck - at0.span >= 5, 'raised even at 0');
    assert.ok(at100.span < at0.span - 5, 'higher when done');
    assert.equal(at0.weights.length, 2);
    for (const [i, w] of at100.weights.entries()) { assert.ok(w.w >= 6); assert.ok(w.top > at0.weights[i].top + 4, 'weight falls'); }
    assert.equal(at0.extras, 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('the counterweights are solid ink, so they stay the heaviest mass on a dark theme', async () => {
  const { browser, page, errors } = await show('<lift-span value="40"></lift-span>');
  try {
    await page.addStyleTag({ path: fileURLToPath(new URL('../../../foundations/assets/themes/nocturne.css', import.meta.url)) });
    await page.evaluate(() => { document.documentElement.dataset.theme = 'nocturne'; });
    const c = await page.locator('lift-span').evaluate((el) => ({ ink: getComputedStyle(el).color, fill: getComputedStyle(el.querySelector('.lift-span__weight')).fill }));
    assert.equal(c.fill, c.ink);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: with motion paused, the span still follows the value, so the words and the drawing agree', async () => {
  const { browser, page, errors } = await show('<lift-span value="40" label="Deploy"></lift-span>');
  try {
    await page.locator('lift-span').evaluate((el) => { el.value = 90; el.step(0.1); });
    await page.getByRole('button', { name: 'Pause motion' }).click();
    assert.equal(await page.locator('lift-span').evaluate((el) => el.rise_ft), 67.5, 'paused part way');
    for (const v of [80, 100, 10, 0]) {
      const s = await page.locator('lift-span').evaluate((el, n) => { el.value = n; return { rise: el.rise_ft, gate: el.gate, boat: el.hasAttribute('data-boat'), said: el.querySelector('.lift-span__state').textContent }; }, v);
      assert.deepEqual(s, { rise: (75 * v) / 100, gate: v ? 1 : 0, boat: v === 100, said: describe(v, 100) });
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: pause() from a script shows the value at once, as the button does', async () => {
  const { browser, page, errors } = await show('<lift-span value="0"></lift-span>');
  try {
    const s = await page.locator('lift-span').evaluate((el) => {
      const read = () => ({ rise: el.rise_ft, boat: el.hasAttribute('data-boat'), said: el.querySelector('.lift-span__state').textContent });
      el.value = 40; el.pause();
      const first = read();
      el.value = 100;
      return [first, read()];
    });
    assert.deepEqual(s, [{ rise: 30, boat: false, said: describe(40, 100) }, { rise: 75, boat: true, said: describe(100, 100) }]);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

/* drive the element by hand, 60 frames to the second, with its own frames held */
const run = (el, seconds, each) => { for (let i = 0; i < seconds * 60; i++) { each?.(i / 60); el.step(1 / 60); } };

test('in the page: a value that changes every frame does not freeze the span', async () => {
  const { browser, page, errors } = await show('<lift-span value="0"></lift-span>');
  try {
    const rise = await page.locator('lift-span').evaluate((el, r) => { window.requestAnimationFrame = () => 1; el.stop(); new Function(`return ${r}`)()(el, 9.5, (t) => { el.value = t * 10; }); return el.rise_ft; }, run.toString());
    assert.ok(rise > 55 && rise <= 0.75 * 95, `followed to ${rise} ft`);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: one change still takes about LIFT_S over the full travel, starting and stopping softly', async () => {
  const { browser, page, errors } = await show('<lift-span value="0"></lift-span>');
  try {
    const rises = await page.locator('lift-span').evaluate((el) => {
      window.requestAnimationFrame = () => 1; el.stop(); el.value = 100;
      const out = [];
      for (let i = 0; i < 900; i++) { el.step(1 / 60); out.push(el.rise_ft); }
      return out;
    });
    const moving = rises.filter((r) => r > 0 && r < 75).length / 60;
    near(moving, DESIGN.LIFT_S, 'seconds under way', 0.3);
    const v = rises.map((r, i) => (r - (rises[i - 1] ?? 0)) * 60);
    assert.ok(Math.max(...v) <= 13.2 && Math.min(...v) >= -1e-9, `speed ${Math.max(...v)}`);
    for (const [i, x] of v.entries()) assert.ok(Math.abs(x - (v[i - 1] ?? 0)) * 60 <= 5, `a jolt at frame ${i}`);
    assert.equal(rises.at(-1), 75);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: a bad value raises an error and a later good one works, even as the first value', async () => {
  for (const first of ['0', 'n/a']) {
    const { browser, page, errors } = await show(`<lift-span value="${first}"></lift-span>`);
    try {
      await page.waitForTimeout(100);
      await page.locator('lift-span').evaluate((el) => { el.value = 'n/a'; });
      await page.waitForTimeout(100);
      assert.match(errors.join(), /is not a number/);
      await page.locator('lift-span').evaluate((el) => { el.value = 90; });
      await page.waitForFunction(() => document.querySelector('lift-span').rise_ft > 0, null, { timeout: 6000 });
    } finally { await browser.close(); }
  }
});

test('in the page: the button keeps focus while the channel is open, and ignores a second press', async () => {
  const { browser, page, errors } = await show('<lift-span></lift-span>');
  try {
    const button = page.getByRole('button', { name: 'Open the channel' });
    await button.press('Enter');
    await button.press('Enter');
    const s = await button.evaluate((b) => ({ focused: document.activeElement === b, aria: b.getAttribute('aria-disabled'), opacity: getComputedStyle(b).opacity, cycle: b.closest('lift-span').cycle }));
    assert.deepEqual(s, { focused: true, aria: 'true', opacity: '0.55', cycle: 'raise' });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: the status line is written only when its words change', async () => {
  const { browser, page, errors } = await show('<lift-span></lift-span>');
  try {
    const written = await page.locator('lift-span').evaluate((el, r) => {
      el.pause(); el.raise(); el.pause();
      const seen = new MutationObserver(() => {}), out = [];
      seen.observe(el.bar, { childList: true });
      new Function(`return ${r}`)()(el, 40, () => { if (seen.takeRecords().length) out.push(el.bar.textContent); });
      return out;
    }, run.toString());
    assert.ok(written.length >= 3, `${written}`);
    written.forEach((w, i) => assert.notEqual(w, written[i - 1]));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('in the page: with value removed, nothing of the progressbar is left behind', async () => {
  const { browser, page, errors } = await show('<lift-span value="40" label="Deploy"></lift-span>');
  try {
    const attrs = await page.locator('lift-span').evaluate((el) => { el.removeAttribute('value'); return el.bar.getAttributeNames().sort(); });
    assert.deepEqual(attrs, ['class', 'role']);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('text twin: short of the top, the height never reads as the full travel', () => {
  assert.equal(describe(99.9, 100), '99% done: span raised 74 of 75 ft, channel not yet open');
});
