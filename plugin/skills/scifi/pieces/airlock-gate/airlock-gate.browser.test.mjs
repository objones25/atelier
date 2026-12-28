// The element in a real browser: what it says, what it offers and when it stands still.
// Run: node --test plugin/skills/scifi/pieces/airlock-gate/airlock-gate.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

const GATE = {
  label: 'v9', phase: 'checking', inner: 'shut', outer: 'shut',
  checks: [{ label: 'unit tests', state: 'passed' }, { label: 'security sign-off', state: 'pending' }],
};

/* the demo's first gate, taking sample data; `nogl` is a browser without WebGL2 */
async function on(body, { nogl = false, dpr = 1 } = {}) {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: dpr });
  const errors = [];
  /* the words are under test, not the webfonts */
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ body: '', contentType: 'text/css' }));
  page.on('pageerror', (e) => errors.push(e.message));
  /* small gates from the first frame: no test reads pixels, and software WebGL pays for every one */
  await page.addInitScript(() => {
    const small = new CSSStyleSheet();
    small.replaceSync('airlock-gate { width: 200px !important; }');
    document.adoptedStyleSheets = [small];
  });
  if (nogl) {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === 'webgl2' ? null : get.call(this, type, ...rest); };
    });
  }
  try {
    await page.goto(new URL('./demo.html', import.meta.url).href);
    await page.waitForFunction(() => document.getElementById('export')?.abort);
    await page.evaluate((gate) => {
      window.GATE = gate;
      window.g = document.getElementById('deploy');
      document.getElementById('export').closest('section').remove();
      window.said = () => g.querySelector('[role="status"]')?.textContent;
      window.label = () => g.stage.getAttribute('aria-label');
      window.frames = (n) => new Promise((done) => { const f = () => (n-- ? requestAnimationFrame(f) : done()); f(); });
    }, GATE);
    await body(page);
    /* an attribute callback's throw reaches the page, not the caller */
    for (const message of errors) assert.match(message, nogl ? /needs WebGL2/ : /stale-after is a number/);
  } finally { await page.close(); }
}

test('without WebGL2 the whole state is still written and announced, and no dead button is offered', () => on(async (page) => {
  const seen = await page.evaluate(() => {
    g.data = GATE;
    const first = { caption: g.caption.textContent, label: label(), said: said(), buttons: [g.act.hidden, g.pauser.hidden] };
    let threw = '';
    try { g.data = { ...GATE, phase: 'nonsense' }; } catch (e) { threw = e.message; }
    return { first, threw, caption: g.caption.textContent, said: said() };
  });
  for (const text of [seen.first.caption, seen.first.label, seen.first.said]) assert.match(text, /v9: being checked.*1 of 2 checks passed.*security sign-off/);
  assert.match(seen.first.caption, /needs WebGL2/);
  assert.deepEqual(seen.first.buttons, [true, true]);
  assert.match(seen.threw, /phase is one of/);
  assert.match(seen.caption, /rejected/);
  assert.match(seen.said, /rejected/);
}, { nogl: true }));

for (const nogl of [false, true]) {
  test(`data set before the element is upgraded survives it${nogl ? ', without WebGL2 too' : ''}`, () => on(async (page) => {
    const seen = await page.evaluate(async () => {
      const early = document.implementation.createHTMLDocument('').createElement('airlock-gate');
      early.data = GATE;
      document.body.append(early);
      await frames(2);
      return { label: early.data?.label, caption: early.caption.textContent };
    });
    assert.equal(seen.label, 'v9');
    assert.match(seen.caption, /v9: being checked/);
  }, { nogl }));
}

test('what data returns can be handed back with a change, and changing it does nothing to the element', () => on(async (page) => {
  const seen = await page.evaluate(() => {
    g.data = { ...GATE, inner: 'open', outer: 'open' };
    g.data = { ...g.data, outer: 'shut', phase: 'rejected' };
    const copy = g.data;
    copy.label = 'other';
    copy.checks[0].state = 'failed';
    return { keys: Object.keys(copy), label: g.data.label, state: g.data.checks[0].state, caption: g.caption.textContent };
  });
  assert.ok(!seen.keys.includes('fault'));
  assert.deepEqual([seen.label, seen.state], ['v9', 'passed']);
  assert.match(seen.caption, /v9: rejected/);
}));

for (const [name, data] of [
  ['a fault', { ...GATE, inner: 'open', outer: 'open' }],
  ['a stale reading', { ...GATE, as_of: '2026-01-05T09:30:00Z' }],
  ['no data', null],
]) {
  test(`when Replay goes away under the keyboard for ${name}, focus moves to a neighbour`, () => on(async (page) => {
    const seen = await page.evaluate(async (next) => {
      g.data = GATE;
      g.act.focus();
      g.data = next;
      await frames(3);
      return { hidden: g.act.hidden, inside: g.contains(document.activeElement), on: document.activeElement.className };
    }, data);
    assert.deepEqual(seen, { hidden: true, inside: true, on: 'creature__pause' });
  }));
}

test('an invalid stale-after is refused out loud, and the words never lag the data', () => on(async (page) => {
  const seen = await page.evaluate(() => {
    g.data = GATE;
    const threw = [];
    try { g.setAttribute('stale-after', 'soon'); } catch (e) { threw.push(e.message); }
    try { g.data = { ...GATE, label: 'v10' }; } catch (e) { threw.push(e.message); }
    const bad = { said: said(), caption: g.caption.textContent, replay: g.act.hidden };
    g.removeAttribute('stale-after');
    return { threw: threw.length, bad, after: said() };
  });
  assert.ok(seen.threw >= 1); /* the setter throws to its caller */
  for (const text of [seen.bad.said, seen.bad.caption]) assert.match(text, /^No data: stale-after/);
  assert.equal(seen.bad.replay, true);
  assert.match(seen.after, /^v10: being checked/);
}));

test('a stale reading stops the clock: nothing moves', () => on(async (page) => {
  const seen = await page.evaluate(async () => {
    g.data = { ...GATE, as_of: '2026-01-05T09:30:00Z' };
    await frames(2);
    const at = JSON.stringify(g.now);
    await frames(30);
    return { still: at === JSON.stringify(g.now), running: g.raf > 0 };
  });
  assert.deepEqual(seen, { still: true, running: true });
}));

test('a rejected update clears the old reading from the drawing and the words', () => on(async (page) => {
  const seen = await page.evaluate(() => {
    g.data = GATE;
    try { g.data = { ...GATE, phase: 'passed' }; } catch { /* refused, as it should be */ }
    return { data: g.data, to: g.to.share, caption: g.caption.textContent, label: label() };
  });
  assert.deepEqual([seen.data, seen.to], [null, null]);
  for (const text of [seen.caption, seen.label]) assert.match(text, /^No data: the last update was rejected/);
}));

test('Replay does nothing for a fault or a stale reading, even when called', () => on(async (page) => {
  const seen = await page.evaluate(() => [
    { ...GATE, inner: 'open', outer: 'open' },
    { ...GATE, as_of: '2026-01-05T09:30:00Z' },
  ].map((data) => {
    g.data = data;
    const at = JSON.stringify(g.now);
    g.replay();
    return at === JSON.stringify(g.now);
  }));
  assert.deepEqual(seen, [true, true]);
}));

test('each change of data is announced once, and frames and Replay are not', () => on(async (page) => {
  const seen = await page.evaluate(async () => {
    g.data = GATE;
    await frames(2);
    let count = 0;
    new MutationObserver((list) => { count += list.length; }).observe(g.querySelector('[role="status"]'), { childList: true, characterData: true, subtree: true });
    g.data = { ...GATE, label: 'v10' };
    g.data = { ...GATE, label: 'v10' };
    await frames(20);
    g.act.click();
    await frames(20);
    return { count, said: said() };
  });
  assert.equal(seen.count, 1);
  assert.match(seen.said, /^v10/);
}));

/* the frame budget: this drawing is wide, so on a 1x screen it is supersampled less than the runtime's 1.6 */
for (const [dpr, px] of [[1, 1.45], [2, 2]]) {
  test(`on a ${dpr}x screen the canvas is ${px} times the stage`, () => on(async (page) => {
    await page.waitForFunction(() => g.canvas?.width > 0 && g.w === g.stage.clientWidth);
    const [canvas, stage] = await page.evaluate(() => [g.canvas.width, g.stage.clientWidth]);
    assert.equal(canvas, Math.round(stage * px));
  }, { dpr }));
}
