// Run: node --test plugin/skills/dataviz/pieces/signal-stack/signal-stack.test.mjs
// No published example with inputs and an expected order of change was found: first exit and lag are hand cases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
for (const f of ['../../assets/viz-core.js', './signal-stack.js']) await import(f);
const v = globalThis.atelierViz;

// minutes after midnight; 540 is 09:00
const exit = (points, opts) => v.signalExit(points, { at: 542, end: 570, gapAfter: 5, normal: [0, 1], ...opts });
const every = (values, from = 540) => values.map((x, i) => [from + i, x]);

test('hand case: first exit at or after the event, and its lag; limits are inclusive', () => {
  const got = exit(every([0, 0, 0, 1, 1, 0, 3, 0]), { end: 547 });
  assert.deepEqual(got, { status: 'exit', at: 546, lag: 4, value: 3, gap: null });
  assert.equal(exit(every([0, 0, 0, -0.1]), { end: 543 }).status, 'exit', 'below the range counts too');
});

test('hand case: a row already outside at the event says so, whether read before or at the event', () => {
  assert.deepEqual(exit(every([0, 2, 0]).slice(0, 2), { end: 545 }), { status: 'already', at: 541, lag: null, value: 2, gap: null });
  assert.equal(exit(every([0, 0, 2]), { end: 544 }).status, 'already');
  assert.equal(exit(every([0, 2, 0, 2]), { end: 543 }).status, 'exit', 'back inside at the event, then out: a new exit');
});

test('hand case: a silence that could hide an earlier exit is named with it', () => {
  const got = exit([[540, 0], [541, 0], [560, 3]], { end: 560 });
  assert.deepEqual([got.status, got.lag, got.gap], ['exit', 18, [541, 560]]);
  const nulls = exit(every([0, 0, 0, null, 3]), { end: 544 });
  assert.deepEqual(nulls.gap, [542, 544], 'a null is a gap even inside gapAfter');
  const before = exit([[550, 0], [551, 3]], { end: 551 });
  assert.deepEqual(before.gap, [542, 550], 'no reading at all between the event and the first one');
});

test('hand case: no exit is only claimed when the signal covers the whole stretch', () => {
  assert.equal(exit(every(Array(31).fill(0))).status, 'none');
  const silent = exit(every([0, 0, 0, 0]));
  assert.deepEqual([silent.status, silent.gap], ['unknown', [543, 570]]);
  assert.equal(exit([[500, 9], [560, 0]], { end: 560 }).status, 'unknown', 'a stale outside value is not "already outside"');
});

test('thinning keeps the minimum and maximum of every bucket, so spikes survive', () => {
  const points = Array.from({ length: 2000 }, (_, i) => [i, i === 1234 ? 99 : i === 1500 ? -50 : i % 3]);
  const thin = v.signalThin(points, 0, 1999, 100);
  assert.ok(thin.length <= 400, `${thin.length} points`);
  for (let b = 0; b < 100; b++) {
    const inB = (p) => Math.min(99, Math.floor((p[0] / 1999) * 100)) === b;
    const all = points.filter(inB).map((p) => p[1]), kept = thin.filter(inB).map((p) => p[1]);
    assert.equal(Math.max(...kept), Math.max(...all));
    assert.equal(Math.min(...kept), Math.min(...all));
  }
  assert.deepEqual(thin.map((p) => p[0]), [...thin.map((p) => p[0])].sort((a, b) => a - b));
});

const clock = (n, from = 540, step = 1) => Array.from({ length: n }, (_, i) => `${String(Math.floor((from + i * step) / 60)).padStart(2, '0')}:${String((from + i * step) % 60).padStart(2, '0')}`);
const sig = (name, values, more) => ({ name, unit: 'ms', times: clock(values.length), values, normal: [0, 10], ...more });
const opts = { zone: 'UTC', gapAfter: 3, events: [{ at: '09:02', label: 'Deploy 412' }] };
const CAUSAL = /caus|because|led to|trigger|due to|drove|result of|impact/i;

test('the finding orders the exits by lag, dates itself, and says nothing about cause', () => {
  const m = v.signalModel([
    sig('slow', [1, 1, 1, 1, 1, 1, 1, 1, 50, 50]),
    sig('quick', [1, 1, 1, 50, 50, 50, 50, 50, 50, 50]),
    sig('early', [50, 50, 50, 50, 50, 50, 50, 50, 50, 50]),
    sig('calm', [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]),
  ], opts);
  assert.equal(m.finding.state, 'look');
  assert.equal(m.finding.asOf, '09:09 UTC');
  assert.match(m.finding.text, /Deploy 412.*09:02 UTC/);
  assert.match(m.finding.text, /quick \+1\u00a0min.*slow \+6\u00a0min/);
  assert.match(m.finding.text, /early was already outside/i);
  assert.match(m.finding.text, /1 stayed in range/);
  assert.doesNotMatch(m.finding.text, CAUSAL);
});

test('the finding names the first three to leave and counts the rest', () => {
  const out = (name, at) => sig(name, Array.from({ length: 10 }, (_, i) => (i >= at ? 50 : 1)));
  const { finding } = v.signalModel([out('d', 7), out('a', 3), out('c', 6), out('b', 4), out('e', 8), sig('calm', Array(10).fill(1)), sig('still', Array(10).fill(1))], opts);
  assert.match(finding.text, /a \+1\u00a0min, b \+2\u00a0min, c \+4\u00a0min and 2 more; 2 stayed in range\.$/);
  assert.doesNotMatch(finding.text, /d \+|e \+/);
});

test('a gap stays in the finding only when it could change who came first', () => {
  const first = sig('first', [1, 1, 1, 1, 1, 50, 50, 50, 50, 50]); // leaves at 09:05
  const early = sig('early gap', [1, 1, 1, null, null, null, 1, 50, 50, 50]); // silent before 09:05
  const late = sig('late gap', [1, 1, 1, 1, 1, 1, null, null, 50, 50]); // silent only after it
  const mute = sig('mute', [1, 1, 1]);
  const { text } = v.signalModel([first, early, late, mute], opts).finding;
  assert.match(text, /early gap had no signal 09:02 to 09:06, so it may have left first/);
  assert.match(text, /mute had no signal 09:02 to 09:09, so it may have left first/);
  assert.doesNotMatch(text, /late gap had/);
});

test('quiet only when every ranged row is covered and inside; a silent row is cannot-tell', () => {
  assert.equal(v.signalModel([sig('calm', Array(10).fill(1))], opts).finding.state, 'quiet');
  const silent = v.signalModel([sig('calm', Array(10).fill(1)), sig('mute', [1, 1, 1])], opts);
  assert.equal(silent.finding.state, 'cannot-tell');
  assert.match(silent.finding.text, /mute.*no signal 09:02 to 09:09/i);
  const stale = v.signalModel([sig('calm', [1, 1, 1, 50])], { ...opts, now: '09:30' });
  assert.equal(stale.finding.state, 'cannot-tell', 'every row silent at now');
  assert.equal(v.signalModel([sig('free', [1, 2, 3], { normal: undefined })], opts).finding.state, 'info');
});

test('bad input is refused, naming the row and the reason', () => {
  const bad = (signals, o, why) => assert.throws(() => v.signalModel(signals, { ...opts, ...o }), why);
  const one = sig('cpu', [1, 2, 3]);
  bad([], {}, /1 to 8/);
  bad(Array.from({ length: 9 }, (_, i) => ({ ...one, name: `s${i}` })), {}, /1 to 8/);
  bad([one], { zone: undefined }, /zone/);
  bad([one], { gapAfter: undefined }, /cpu.*gapAfter/);
  bad([{ ...one, unit: undefined }], {}, /cpu.*unit/);
  bad([{ ...one, times: ['09:00'] }], {}, /cpu.*one time per value/);
  bad([{ ...one, times: ['09:00', '09:00', '09:02'] }], {}, /cpu.*order/);
  bad([{ ...one, times: ['9h', '09:01', '09:02'] }], {}, /cpu.*9h/);
  bad([{ ...one, values: [1, NaN, 3] }], {}, /cpu/);
  bad([{ ...one, normal: [5, 1] }], {}, /cpu.*normal/);
  bad([one, one], {}, /cpu.*twice/);
  bad([one], { events: [{ at: '10:00', label: 'late' }] }, /late.*window/);
});

test('drawn: pinning another event re-reads every row; gaps say "no signal"; the zone shows', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<!doctype html><body></body>');
    for (const f of ['../../assets/viz-core.js', './signal-stack.js']) await page.addScriptTag({ path: fileURLToPath(new URL(f, import.meta.url)) });
    await page.evaluate(([signals, o]) => document.body.append(atelierViz.signalStack(signals, o)), [
      [sig('quick', [1, 1, 1, 50, 1, 1, 1, 50, 1, 1]), sig('mute', [1, 1, 1, 1, null, null, 1, 1, 1, 1])],
      { ...opts, events: [{ at: '09:02', label: 'Deploy 412' }, { at: '09:06', label: 'Failover' }] },
    ]);
    const finding = page.locator('.viz__finding');
    assert.match(await finding.textContent(), /Deploy 412.*quick \+1\u00a0min/);
    assert.match(await page.locator('figure').textContent(), /no signal/);
    assert.match(await page.locator('figure').textContent(), /UTC/);
    // "no signal" is written inside the stretch it names, not under the row
    const gap = await page.locator('.signal-stack__gap').boundingBox(), words = await page.locator('.signal-stack__gap-text').boundingBox();
    assert.ok(words.y >= gap.y && words.y + words.height <= gap.y + gap.height, `label ${words.y} to ${words.y + words.height}, gap ${gap.y} to ${gap.y + gap.height}`);
    assert.ok(words.x >= gap.x && words.x + words.width <= gap.x + gap.width);
    await page.getByRole('button', { name: /Failover/ }).click();
    assert.match(await finding.textContent(), /Failover.*quick \+1\u00a0min/);
    assert.equal(await page.evaluate(() => document.querySelector('figure').finding.state), 'look');
    const slider = page.locator('[role=slider]').first();
    await slider.focus();
    await page.keyboard.press('Home');
    assert.match(await slider.getAttribute('aria-valuetext'), /09:00 UTC[\s\S]*quick: 1\u00a0ms[\s\S]*mute: 1\u00a0ms/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
