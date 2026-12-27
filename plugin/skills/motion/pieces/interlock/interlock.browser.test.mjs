// Behaviour check for interlock. Run: node --test plugin/skills/motion/pieces/interlock/interlock.browser.test.mjs
import { after, before, describe, test as run } from 'node:test';
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
// one browser for the file, and the cases run side by side: `page` is the running case's own
const cases = [];
const test = (name, body) => cases.push([name, body]);
const here = new AsyncLocalStorage();
const page = new Proxy({}, {
  get: (_, key) => {
    const mine = here.getStore(), value = mine[key];
    return typeof value === 'function' ? value.bind(mine) : value;
  },
});
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());
const open = async () => {
  const mine = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  mine.errors = [];
  mine.on('pageerror', (e) => mine.errors.push(e.message));
  mine.on('console', (m) => m.type() === 'error' && mine.errors.push(m.text()));
  await mine.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
  return mine;
};
const $ = (fn, arg) => page.evaluate(fn, arg);
const load = async (body) => {
  await page.goto('http://piece.test/');
  await page.addStyleTag({ path: file('../../../foundations/assets/tokens.css') });
  await page.addStyleTag({ path: file('interlock.css') });
  await $((b) => {
    document.body.innerHTML = b;
    window.ran = 0; window.sent = 0;
    document.getElementById('go')?.addEventListener('click', () => window.ran++);
    document.querySelector('form')?.addEventListener('submit', (e) => { e.preventDefault(); window.sent++; });
  }, body);
  await page.addScriptTag({ path: file('interlock.js') });
};
const lock = (reason, attrs = '', type = 'submit') => `<inter-lock ${attrs}><button id="go" type="${type}" aria-disabled="true">Publish</button><p data-interlock-reason>${reason}</p></inter-lock>`;
const one = 'Held by <a href="#lic">the cover photo licence</a>.';
const simple = (attrs = '') => `<form><input id="title" aria-label="Title"><div id="lic" style="width:200px;padding:8px">Licence: missing</div><div style="height:220px"></div><div style="margin-left:420px">${lock(one, attrs)}</div></form><p><button type="button" id="other">Elsewhere</button></p>`;
const state = () => $(() => {
  const go = document.getElementById('go'), path = document.querySelector('.interlock__line');
  const shown = (el) => !!el && el.checkVisibility({ visibilityProperty: true });
  return {
    held: go.getAttribute('aria-disabled'),
    marked: [...document.querySelectorAll('[data-interlock-held]')].map((el) => el.id),
    line: shown(path) && !!path.getAttribute('d'),
    glyphs: [...document.querySelectorAll('.interlock__glyph')].filter(shown).length,
    said: document.querySelector('inter-lock [role="status"]')?.textContent,
    focus: document.activeElement.id,
  };
});
/* two rendering steps and a task: enough for observers and the redraw they ask for */
const tick = () => $(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r)))));
/* until nothing is moving, then past the announcement's delay (a later, longer timer in the page fires later) */
const settle = async () => {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
  await $(() => new Promise((r) => setTimeout(r, 100)));
  await tick();
};
const several = 'Held by <a href="#a">a price</a> and <a href="#b">the licence</a>.';

test('a held control is really blocked, by every way of pressing it', async () => {
  await load(simple());
  assert.equal(await page.getAttribute('#go', 'aria-describedby'), await $(() => document.querySelector('[data-interlock-reason]').id));
  assert.equal(await page.isVisible('[data-interlock-reason]'), true, 'the reason is there before any press');
  await page.focus('#title');
  await page.keyboard.press('Enter');
  await page.click('#go', { force: true });
  await page.focus('#go');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  assert.deepEqual(await $(() => [window.ran, window.sent]), [0, 0], 'neither the click handler nor the form ran');
});

test('the press: 3 px down, stop, hold, back; then line, then mark', async () => {
  let s;
  await load(simple());
  await page.focus('#other');
  const at = await $(() => {
    go.click(); // a press that moves no focus
    const focus = document.activeElement.id;
    const nudge = go.getAnimations().map((a) => ({ ms: a.effect.getTiming().duration, at: a.effect.getKeyframes().map((k) => [Math.round(k.computedOffset * 250), k.translate]) }));
    const marked = getComputedStyle(lic).outlineStyle !== 'none' && getComputedStyle(lic).outlineColor !== 'rgba(0, 0, 0, 0)';
    go.click(); go.click();
    return { focus, nudge, marked, moving: go.getAnimations().length };
  });
  assert.equal(at.focus, 'other', 'focus is not moved');
  assert.deepEqual(at.nudge, [{ ms: 250, at: [[0, '0px'], [60, '0px 3px'], [160, '0px 3px'], [250, '0px']] }]);
  assert.equal(at.marked, false, 'the blocker is not marked before the line arrives');
  assert.equal(at.moving, 1, 'presses do not stack');
  await settle();
  s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs, s.held], [['lic'], true, 1, 'true']);
  assert.equal(s.said, 'Held by the cover photo licence.');
  assert.equal(await $(() => document.querySelectorAll('.interlock__line').length), 1);
  assert.equal(await $(() => getComputedStyle(document.querySelector('.interlock__wire')).pointerEvents), 'none');

  /* the line starts on the control and ends at the glyph beside the blocker, also scaled, resized and scrolled */
  const ends = () => $(() => {
    const path = document.querySelector('.interlock__line'), m = path.getScreenCTM();
    const at = (d) => { const p = path.getPointAtLength(d).matrixTransform(m); return { x: p.x, y: p.y }; };
    const r = (el) => el.getBoundingClientRect().toJSON();
    return { a: at(0), b: at(path.getTotalLength()), go: r(go), glyph: r(document.querySelector('.interlock__glyph')), lic: r(lic) };
  });
  const near = (p, r, slack = 1.5) => p.x >= r.left - slack && p.x <= r.right + slack && p.y >= r.top - slack && p.y <= r.bottom + slack;
  const joined = async (why) => {
    await tick();
    const e = await ends();
    assert.ok(near(e.a, e.go), `${why}: starts on the control ${JSON.stringify(e)}`);
    assert.ok(near(e.b, e.glyph), `${why}: ends on the glyph ${JSON.stringify(e)}`);
    assert.ok(near({ x: e.glyph.x + e.glyph.width / 2, y: e.glyph.y + e.glyph.height / 2 }, e.lic, 40), `${why}: the glyph is by the blocker`);
  };
  await joined('at rest');
  await $(() => { lic.style.marginLeft = '180px'; });
  await joined('after the layout moved');
  await $(() => { document.body.style.height = '1400px'; scrollTo(0, 30); });
  await joined('after a scroll');
  await load(`<div style="transform:scale(0.5);transform-origin:0 0">${simple()}</div>`);
  await $(() => go.click());
  await settle();
  await joined('under a scaled ancestor');
});

test('focus leaving lifts the mark', async () => {
  let s;
  await load(simple());
  await page.focus('#go');
  await page.keyboard.press('Enter');
  await settle();
  await page.focus('#other');
  s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [[], false, 0]);
});

test('clearing: the shackle opens and the marks fade before the control goes live; also mid-animation', async () => {
  let s;
  for (const wait of [700, 100]) {
    await load(simple());
    await $(() => go.click());
    await page.waitForTimeout(wait);
    const during = await $(async () => {
      const done = document.querySelector('inter-lock').release(), held = go.getAttribute('aria-disabled');
      await done;
      return held;
    });
    assert.equal(during, 'true', 'still held while it clears');
    s = await state();
    assert.deepEqual([s.held, s.marked, s.line, s.glyphs], [null, [], false, 0]);
    await $(() => go.click());
    assert.equal(await $(() => window.ran), 1, 'live');
  }
});

test('and when the page lifts aria-disabled itself', async () => {
  let s;
  await load(simple());
  await $(() => go.click());
  await settle();
  await $(() => go.removeAttribute('aria-disabled'));
  s = await state();
  assert.deepEqual([s.marked, s.line], [[], false]);
  /* held again by the page */
  await $(() => { go.setAttribute('aria-disabled', 'true'); go.click(); });
  await settle();
  assert.equal((await state()).line, true);
});

test('several blockers: all marked, the line goes to the first one in view, and it says how many', async () => {
  let s;
  await load(`<div id="a" style="display:none">Price</div><div id="b" style="width:200px">Licence</div><div style="height:200px"></div>${lock(several)}`);
  await $(() => go.click());
  await settle();
  s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [['a', 'b'], true, 1], 'the hidden one gets no glyph');
  assert.equal(s.said, '2 things are holding this. Held by a price and the licence.');
  await $(() => { a.style.cssText = 'width:200px'; });
  await tick();
  assert.equal((await state()).glyphs, 2);
});

test("the line to one blocker does not run through another's lock", async () => {
  await load(`<div style="width:260px"><div id="a" style="margin-bottom:30px">Price</div><div id="b">Licence</div></div><div style="height:200px"></div><div style="margin-left:420px">${lock(several)}</div>`);
  await $(() => go.click());
  await settle();
  assert.equal(await $(() => {
    const path = document.querySelector('.interlock__line'), m = path.getScreenCTM();
    const others = [...document.querySelectorAll('.interlock__glyph')].slice(1).map((g) => g.getBoundingClientRect());
    for (let d = 0; d <= path.getTotalLength(); d++) {
      const p = path.getPointAtLength(d).matrixTransform(m);
      if (others.some((r) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom)) return 'through a lock';
    }
    return 'clear';
  }), 'clear');

  /* nor along a blocker's outline, which is drawn outside its box */
  assert.equal(await $(() => {
    const path = document.querySelector('.interlock__line'), m = path.getScreenCTM();
    const rings = [a, b].map((el) => el.getBoundingClientRect());
    for (let d = 0; d <= path.getTotalLength(); d++) {
      const p = path.getPointAtLength(d).matrixTransform(m);
      if (rings.some((r) => p.x > r.left - 4.5 && p.x < r.right + 4.5 && p.y > r.top - 4.5 && p.y < r.bottom + 4.5)) return 'on an outline';
    }
    return 'clear';
  }), 'clear');
});

test('nor between the lines of a paragraph', async () => {
  let s;
  await load(`<style>body{margin:0}</style><div style="display:flex;gap:40px;align-items:start;padding:8px"><div id="lic" style="width:90px;margin-top:300px">Licence</div><p style="margin:-48px 0 0;width:300px;line-height:70px">${'some words here '.repeat(60)}</p><div style="margin-top:300px">${lock(one)}</div></div>`);
  await $(() => go.click());
  await settle();
  s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [['lic'], false, 1], 'mark only');
});

test("a phone: the second blocker's lock makes way, so the line can still reach the first", async () => {
  let s;
  await page.setViewportSize({ width: 390, height: 700 });
  await load(`<style>body{margin:0;padding:0 24px}</style><div id="a" style="height:40px">Price</div><div style="height:30px"></div><div id="b" style="height:40px">Licence</div><div style="height:200px"></div><div style="margin-left:230px">${lock(several)}</div>`);
  await $(() => go.click());
  await settle();
  s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [['a', 'b'], true, 2]);
  assert.equal(await $(() => {
    const path = document.querySelector('.interlock__line'), m = path.getScreenCTM();
    const boxes = [...[a, b].map((el) => [el, 4.5]), [document.querySelectorAll('.interlock__glyph')[1], 0]].map(([el, by]) => [el.getBoundingClientRect(), by]);
    for (let d = 0; d <= path.getTotalLength(); d++) {
      const p = path.getPointAtLength(d).matrixTransform(m);
      if (boxes.some(([r, by]) => p.x > r.left - by && p.x < r.right + by && p.y > r.top - by && p.y < r.bottom + by)) return 'crosses';
    }
    return 'clear';
  }), 'clear');
  await page.setViewportSize({ width: 1000, height: 700 });
});

test('out of sight: no line and no scrolling; the link travels and the mark is there on arrival', async () => {
  let s;
  await load(`${lock(one)}<div style="height:1500px"></div><div id="lic" style="width:200px">Licence</div><div style="height:900px"></div>`);
  await $(() => go.click());
  await settle();
  s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs, await $(() => scrollY)], [['lic'], false, 0, 0]);
  await page.click('[data-interlock-reason] a');
  await page.waitForFunction(() => scrollY > 500);
  await tick();
  s = await state();
  assert.ok(await $(() => scrollY) > 500, 'the link did the travelling');
  assert.deepEqual([s.marked, s.glyphs], [['lic'], 1]);
});

test('a link followed without any press marks on arrival too', async () => {
  await load(`${lock(one)}<div style="height:1500px"></div><div id="lic" style="width:200px">Licence</div>`);
  await page.click('[data-interlock-reason] a');
  await tick();
  assert.deepEqual((await state()).marked, ['lic']);
});

test('in a scroll container, scrolled out: no line, the container is not scrolled', async () => {
  let s;
  await load(`<div id="box" style="height:80px;overflow:auto"><div style="height:400px"></div><div id="lic" style="width:200px">Licence</div></div><div style="height:100px"></div>${lock(one)}`);
  await $(() => go.click());
  await settle();
  s = await state();
  assert.deepEqual([s.line, s.glyphs, await $(() => box.scrollTop)], [false, 0, 0]);
  await $(() => { box.scrollTop = 400; });
  await tick();
  assert.equal((await state()).line, true, 'and it appears once scrolled to');
});

test('text all the way across: mark only', async () => {
  let s;
  await load(`<div id="lic" style="width:200px">Licence</div><p style="margin:80px 0;white-space:nowrap;overflow:hidden">${'words across the whole page '.repeat(20)}</p>${lock(one)}`);
  await $(() => go.click());
  await settle();
  s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [['lic'], false, 1]);
});

test('mark without the line, asked for', async () => {
  let s;
  await load(simple('no-line'));
  await $(() => go.click());
  await settle();
  s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [['lic'], false, 1]);
});

test('a hold the reader cannot clear: words, no link', async () => {
  let s;
  await load(lock('Only a release manager can publish. Ask in the releases channel.'));
  await $(() => go.click());
  await settle();
  s = await state();
  assert.deepEqual([s.marked, s.line, s.said, await $(() => window.ran)], [[], false, 'Only a release manager can publish. Ask in the releases channel.', 0]);
  assert.deepEqual(page.errors, []);
});

test('removal cleans up', async () => {
  await load(simple());
  await $(() => go.click());
  await $(() => document.querySelector('inter-lock').remove());
  await settle();
  await $(() => { dispatchEvent(new Event('resize')); document.dispatchEvent(new Event('scroll')); });
  assert.equal(await $(() => document.querySelectorAll('[data-interlock-held]').length), 0);
  assert.deepEqual(page.errors, []);
});

test('reduced motion, and a theme with no motion: no nudge, everything at once', async () => {
  for (const still of ['reduce', 'theme']) {
    await page.emulateMedia({ reducedMotion: still === 'reduce' ? 'reduce' : 'no-preference' });
    await load(simple());
    if (still === 'theme') await page.addStyleTag({ content: ':root { --dur-1: 0ms; --dur-2: 0ms; }' });
    const now = await $(() => { go.click(); return { moving: document.getAnimations().length, marked: lic.hasAttribute('data-interlock-held'), d: document.querySelector('.interlock__line').getAttribute('d') }; });
    assert.ok(now.moving === 0 && now.marked && now.d, `${still}: ${JSON.stringify(now)}`);
    assert.equal((await state()).glyphs, 1);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

test('a link to nothing is a mistake in the page, said out loud; the control stays blocked', async () => {
  await load(lock('Held by <a href="#gone">something</a>.'));
  await tick();
  assert.match(page.errors.join(), /interlock: no element with id "gone"/);
  page.errors.length = 0;
  await $(() => go.click());
  assert.equal(await $(() => window.ran), 0);
  await tick();
  page.errors.length = 0; // pressing it reports the dead link again
});

/* ---- found in review ---- */
const go = () => $(() => document.getElementById('go').click());
const counts = () => $(() => [window.ran, window.sent]);
const licence = '<div id="lic" style="width:200px">Licence</div><div style="height:200px"></div>';
const listen = () => $(() => {
  window.ran = 0; window.sent = 0;
  document.addEventListener('click', (e) => e.target.id === 'go' && window.ran++);
  document.addEventListener('submit', (e) => { e.preventDefault(); window.sent++; });
});
/* every pixel of the line, against the boxes of what it must not cross */
const over = (selector, by = 0) => $(([selector, by]) => {
  const path = document.querySelector('.interlock__line');
  if (!path.getAttribute('d')) return 'no line';
  const m = path.getScreenCTM(), boxes = [...document.querySelectorAll(selector)].map((el) => el.getBoundingClientRect());
  for (let d = 0; d <= path.getTotalLength(); d++) {
    const p = path.getPointAtLength(d).matrixTransform(m);
    if (boxes.some((r) => p.x > r.left - by && p.x < r.right + by && p.y > r.top - by && p.y < r.bottom + by)) return 'crosses';
  }
  return 'clear';
}, [selector, by]);

for (const [what, rerender] of [
  ['the button', () => { go.outerHTML = '<button id="go" type="submit" aria-disabled="true">Publish</button>'; }],
  ['the whole contents', () => { const lock = document.querySelector('inter-lock'); lock.innerHTML = lock.querySelector('button').outerHTML + lock.querySelector('p').outerHTML; }],
]) {
  test(`${what} re-rendered inside the lock is still held and described`, async () => {
    await load(`<form>${licence}${lock(one)}</form>`);
    await listen();
    await $(rerender);
    await page.click('#go', { force: true });
    assert.deepEqual(await counts(), [0, 0]);
    await settle();
    assert.equal(await $(() => document.getElementById(go.getAttribute('aria-describedby'))?.matches('[data-interlock-reason]')), true);
    assert.deepEqual(await $(() => [document.querySelectorAll('.interlock__wire').length, document.querySelectorAll('.interlock__status').length]), [1, 1]);
    assert.equal((await state()).line, true);
  });
}

test('a reason element that is replaced is the one announced and linked', async () => {
  await load(`${licence}<div id="x">Other</div>${lock(one)}`);
  await $(() => { document.querySelector('[data-interlock-reason]').outerHTML = '<p data-interlock-reason id="r2">Held by <a href="#x">something else</a>.</p>'; });
  await go();
  await settle();
  const s = await state();
  assert.deepEqual([s.marked, s.said], [['x'], 'Held by something else.']);
  assert.equal(await page.getAttribute('#go', 'aria-describedby'), 'r2');
});

test('held from the first moment, while a script in the head has run and the page is still parsing', async () => {
  const early = await browser.newPage();
  let finish;
  const gate = new Promise((f) => { finish = f; });
  await early.route('http://early.test/**', async (r) => {
    const url = r.request().url();
    if (url.endsWith('interlock.js')) return r.fulfill({ path: file('interlock.js'), contentType: 'text/javascript' });
    if (url.endsWith('slow.js')) { await gate; return r.fulfill({ body: '', contentType: 'text/javascript' }); }
    return r.fulfill({ contentType: 'text/html', body: `<script src="interlock.js"></script><script>window.ran=0;window.sent=0;addEventListener('submit',e=>{e.preventDefault();sent++})</script><form><p id="lic">Licence</p>${lock(one)}</form><script>go.onclick=()=>ran++</script><script src="slow.js"></script>` });
  });
  await early.goto('http://early.test/', { waitUntil: 'commit' });
  await early.waitForSelector('#go');
  await early.click('#go', { force: true, noWaitAfter: true });
  const got = await early.evaluate(() => [document.readyState, window.ran, window.sent]);
  finish();
  await early.close();
  assert.deepEqual(got, ['loading', 0, 0]);
});

test('a blocker re-rendered while marked keeps its mark', async () => {
  await load(`${licence}${lock(one)}`);
  await go();
  await settle();
  await $(() => { lic.outerHTML = '<div id="lic" style="width:200px">Licence, again</div>'; });
  await tick();
  const s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [['lic'], true, 1]);
  await $(() => lic.removeAttribute('data-interlock-held'));
  await go();
  assert.deepEqual((await state()).marked, ['lic'], 'and pressing again restores it');
});

for (const forced of ['none', 'active']) {
  test(`a focused blocker that is marked still shows focus (forced colours: ${forced})`, async () => {
    await page.emulateMedia({ forcedColors: forced });
    await load(`<button type="button" id="lic">Accept terms</button><div style="height:200px"></div>${lock(one)}`);
    await page.addStyleTag({ content: 'button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }' });
    const ring = () => $(() => { const s = getComputedStyle(lic); return [s.outlineStyle, s.outlineWidth].join(); });
    await go();
    await settle();
    const marked = await ring();
    await page.focus('#go');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await $(() => lic.focus({ focusVisible: true }));
    const both = await ring();
    assert.equal(await $(() => lic.hasAttribute('data-interlock-held') && lic.matches(':focus-visible')), true);
    assert.notEqual(both, marked, 'focus changes the ring');
    await $(() => lic.removeAttribute('data-interlock-held'));
    assert.notEqual(both, await ring(), 'and it is not the plain focus ring either');
  });
}

for (const [how, lift] of [
  ['release()', () => document.querySelector('inter-lock').release()],
  ['the page removing aria-disabled', () => go.removeAttribute('aria-disabled')],
]) {
  for (const after_ms of [0, 300]) {
    test(`no stale "held" message after ${how}, ${after_ms} ms after a press`, async () => {
      await load(`${licence}${lock(one)}`);
      await page.addStyleTag({ content: ':root { --dur-2: 0ms; }' });
      await go();
      await page.waitForTimeout(after_ms);
      await $(lift);
      await page.waitForTimeout(150);
      assert.equal((await state()).said, '');
    });
  }
}

test('the demo says how many things hold Publish once', async () => {
  await page.goto(new URL('demo.html', import.meta.url).href);
  await $(() => document.querySelector('#publish button').click());
  await page.waitForFunction(() => document.querySelector('#publish [role="status"]').textContent);
  const said = await page.textContent('#publish [role="status"]');
  assert.equal(said.match(/2 things|two things/gi).length, 1, said);
  page.errors.length = 0; // fonts are not reachable from file://
});

for (const [name, middle, selector] of [
  ['progress', '<progress value=".5" style="display:block;width:900px"></progress>', 'progress'],
  ['meter', '<meter value=".5" style="display:block;width:900px"></meter>', 'meter'],
  ['iframe', '<iframe style="display:block;width:900px;height:40px"></iframe>', 'iframe'],
  ['ARIA slider', '<div role="slider" tabindex="0" aria-label="v" style="width:900px;height:30px;background:gray"></div>', '[role="slider"]'],
  ['text inside display:contents', `<div id="words" style="width:900px"><span style="display:contents">${'important words across here '.repeat(5)}</span></div>`, '#words'],
  ['image', '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" style="display:block;width:900px;height:30px">', 'img'],
  ['button', '<button type="button" style="display:block;width:900px;height:30px"></button>', 'button:not(#go)'],
]) {
  test(`the line does not cross a ${name}`, async () => {
    await load(`<div id="lic" style="width:200px">Licence</div><div style="height:60px"></div>${middle}<div style="height:60px"></div><div style="margin-left:300px">${lock(one)}</div>`);
    await go();
    await settle();
    assert.notEqual(await over(selector), 'crosses');
    assert.deepEqual((await state()).marked, ['lic']);
  });
}

test('a blocker under a sticky header is not in view: no line, no lock', async () => {
  await load(`<div style="position:sticky;top:0;height:120px;background:var(--bg);z-index:1">Header</div><div style="height:150px"></div>${'<div id="lic" style="width:200px">Licence</div>'}<div style="height:250px"></div><div style="margin-left:300px">${lock(one)}</div><div style="height:1500px"></div>`);
  await $(() => scrollTo(0, 190));
  await go();
  await settle();
  const s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [['lic'], false, 0]);
  await $(() => scrollTo(0, 0));
  await tick();
  assert.equal((await state()).line, true);
});

test('the line and lock follow a blocker moved by a CSS transition', async () => {
  await load(`<div id="lic" style="width:200px;transition:margin-left .3s">Licence</div><div style="height:200px"></div><div style="margin-left:500px">${lock(one)}</div>`);
  await go();
  await settle();
  await $(() => { lic.style.marginLeft = '600px'; });
  await settle();
  const gap_px = await $(() => { const g = document.querySelector('.interlock__glyph').getBoundingClientRect(), r = lic.getBoundingClientRect(); return Math.hypot(Math.max(0, r.left - g.right, g.left - r.right), Math.max(0, r.top - g.bottom, g.top - r.bottom)); }); // box to box: the lock may sit on any side
  assert.ok(gap_px < 10, `lock is ${gap_px}px from the blocker`);
});

test('thousands of rows below the fold do not cost the line', async () => {
  await load(`${licence}${lock(one)}<table style="margin-top:900px">${'<tr><td> cell </td></tr>'.repeat(5100)}</table><div>${'<input type="checkbox">'.repeat(1100)}</div>`);
  await go();
  await settle();
  assert.equal((await state()).line, true);
});

test('pressing during a release plays and says nothing', async () => {
  await load(`${licence}${lock(one)}`);
  await go();
  await settle();
  const got = await $(async () => {
    const done = document.querySelector('inter-lock').release();
    go.click();
    const moving = go.getAnimations().length;
    await new Promise((f) => setTimeout(f, 120));
    const said = document.querySelector('.interlock__status').textContent;
    await done;
    return [moving, said, window.ran];
  });
  assert.deepEqual(got, [0, '', 0]);
});

test('the shackle opens before the marks go', async () => {
  await load(`${licence}${lock(one)}`);
  await go();
  await settle();
  const lift = await $(async () => {
    const done = document.querySelector('inter-lock').release();
    const frames = document.querySelector('.interlock__shackle').getAnimations().map((a) => a.effect.getKeyframes().at(-1).translate);
    await done;
    return frames;
  });
  assert.deepEqual(lift, ['0px -3px']);
});

test('a page that holds the button again during the release keeps it held', async () => {
  await load(`${licence}${lock(one)}`);
  await go();
  await settle();
  await $(async () => {
    const done = document.querySelector('inter-lock').release();
    await new Promise((f) => setTimeout(f, 50));
    go.setAttribute('aria-disabled', 'true');
    await done;
  });
  assert.equal((await state()).held, 'true');
});

test('a rewritten reason moves the marks', async () => {
  await load(`<div id="x">Other</div>${licence}${lock(one)}`);
  await go();
  await settle();
  await $(() => { document.querySelector('[data-interlock-reason]').innerHTML = 'Held by <a href="#x">something else</a>.'; });
  await tick();
  assert.deepEqual((await state()).marked, ['x']);
});

test("the button keeps the description it already had", async () => {
  await load(`${licence}<p id="hint">Publishing is public.</p><inter-lock><button id="go" aria-disabled="true" aria-describedby="hint">Publish</button><p data-interlock-reason id="why">${one}</p></inter-lock>`);
  assert.equal(await page.getAttribute('#go', 'aria-describedby'), 'hint why');
});

test('a viewport that grows taller brings the line in', async () => {
  await page.setViewportSize({ width: 1000, height: 250 });
  await load(`${lock(one)}<div style="height:300px"></div><div id="lic" style="width:200px">Licence</div>`);
  await go();
  await settle();
  assert.equal((await state()).line, false);
  await page.setViewportSize({ width: 1000, height: 700 });
  await tick();
  assert.equal((await state()).line, true);
});

test('a click on empty page lifts the mark', async () => {
  await load(`${licence}${lock(one)}`);
  await go();
  await settle();
  await page.mouse.click(900, 650);
  assert.deepEqual((await state()).marked, []);
});

test('a blocker removed before the reason is rewritten: the press still marks the rest and announces', async () => {
  await load(`<div id="a">Price</div><div id="b">Licence</div><div style="height:200px"></div>${lock(several)}`);
  await $(() => a.remove());
  await go();
  await settle();
  const s = await state();
  assert.deepEqual([s.marked, s.said], [['b'], '2 things are holding this. Held by a price and the licence.']);
  assert.match(page.errors.join(), /no element with id "a"/, 'and it is still said out loud');
  page.errors.length = 0;
});

test('two links to one target are one thing', async () => {
  await load(`${licence}${lock('Held by <a href="#lic">the licence</a> (<a href="#lic">why?</a>).')}`);
  await go();
  await settle();
  const s = await state();
  assert.deepEqual([s.said, s.glyphs], ['Held by the licence (why?).', 1]);
});

test('a re-serialised lock has one wire, one status and no orphan mark', async () => {
  await load(`<div id="w">${licence}${lock(one)}</div>`);
  await go();
  await settle();
  await $(() => { w.innerHTML = w.innerHTML; });
  assert.deepEqual(await $(() => ['.interlock__wire', '.interlock__status', '[data-interlock-held]'].map((q) => document.querySelectorAll(q).length)), [1, 1, 0]);
});

test('a detached lock still blocks its button and draws nothing', async () => {
  await load(`${licence}${lock(one)}`);
  const got = await $(() => {
    const lock = document.querySelector('inter-lock'), button = go;
    lock.remove();
    button.click();
    return [window.ran, document.querySelectorAll('[data-interlock-held]').length];
  });
  assert.deepEqual(got, [0, 0]);
});

test('in a modal dialog: nothing is marked behind the backdrop, and text back there does not stop the line', async () => {
  const words = `<p style="white-space:nowrap;overflow:hidden">${'words behind the dialog '.repeat(30)}</p>`;
  await load(`<div id="behind" style="width:200px">Behind</div>${words.repeat(14)}<dialog style="width:600px;height:400px"><div id="lic" style="width:200px">Licence</div><div style="height:200px"></div><div style="margin-left:300px">${lock(one)}</div></dialog>`);
  await $(() => document.querySelector('dialog').showModal());
  await go();
  await settle();
  assert.equal((await state()).line, true);
  assert.equal(await $(() => { const p = document.querySelector('.interlock__line').getBoundingClientRect(), d = document.querySelector('dialog').getBoundingClientRect(); return p.left >= d.left && p.right <= d.right && p.top >= d.top && p.bottom <= d.bottom; }), true, 'the line stays inside the dialog');
  await $(() => { document.querySelector('[data-interlock-reason]').innerHTML = 'Held by <a href="#behind">the page</a>.'; });
  await tick();
  const s = await state();
  assert.deepEqual([s.line, s.glyphs], [false, 0]);
});

test('"#" is not a blocker, and an id with a stray % is found', async () => {
  await load(`<div id="50%">Half</div><div style="height:200px"></div>${lock('Held by <a href="#50%">the half</a>. <a href="#">Back to top</a>')}`);
  await go();
  await settle();
  assert.deepEqual((await state()).marked, ['50%']);
});

test('with no room beside the blockers, the other lock moves out of the way of the line', async () => {
  await page.setViewportSize({ width: 390, height: 700 });
  await load(`<style>body{margin:0}</style><div style="height:60px"></div><div id="a" style="width:366px;height:40px">Price</div><div style="height:30px"></div><div id="b" style="width:366px;height:40px">Licence</div><div style="height:200px"></div><div style="margin-left:230px">${lock(several)}</div>`);
  await go();
  await settle();
  const s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [['a', 'b'], true, 2]);
  assert.equal(await over('.interlock__glyph ~ .interlock__glyph'), 'clear');
});

/* ---- second review ---- */
const reason = `<p data-interlock-reason>${one}</p>`;
const held = (id, label = id) => `<button type="button" id="${id}" aria-disabled="true">${label}</button>`;
/* press Publish and count, in that same task, what each button is then playing */
const pressed = (ids) => $((ids) => { document.getElementById('go').click(); return ids.map((id) => document.getElementById(id).getAnimations().length); }, ids);
const attrs = (id) => $((id) => { const b = document.getElementById(id); return [b.getAttribute('aria-disabled'), !!b.getAttribute('aria-describedby'), b.getAnimations().length]; }, id);

test('a button that is not held works normally beside one that is', async () => {
  await load(`${licence}<form><inter-lock><button type="button" id="cancel">Cancel</button>${held('go')}${reason}</inter-lock></form>`);
  await $(() => { window.cancelled = 0; cancel.onclick = () => window.cancelled++; });
  assert.deepEqual(await pressed(['go', 'cancel']), [1, 0]);
  assert.deepEqual([(await attrs('go')).slice(0, 2), (await attrs('cancel')).slice(0, 2)], [['true', true], [null, false]]);
  await page.click('#cancel');
  assert.equal(await $(() => window.cancelled), 1);
  await $(() => document.querySelector('inter-lock').release());
  assert.deepEqual(await attrs('go'), [null, false, 0]);
  await go();
  assert.equal(await $(() => window.ran), 1);
});

test('several held buttons: the pressed one nudges, all are described, release lifts them all', async () => {
  await load(`${licence}<inter-lock>${held('draft')}${held('go')}${reason}</inter-lock>`);
  assert.deepEqual([await attrs('draft'), await attrs('go')], [['true', true, 0], ['true', true, 0]]);
  assert.deepEqual(await pressed(['draft', 'go']), [0, 1]);
  await settle();
  assert.ok(await $(() => { const p = document.querySelector('.interlock__line'), a = p.getPointAtLength(0).matrixTransform(p.getScreenCTM()), r = go.getBoundingClientRect(); return a.x >= r.left - 2 && a.x <= r.right + 2 && a.y >= r.top - 2 && a.y <= r.bottom + 2; }), 'the line starts on the pressed button');
  await $(() => document.querySelector('inter-lock').release());
  assert.deepEqual([(await attrs('draft'))[0], (await attrs('go'))[0]], [null, null]);
});

test('each button belongs to its nearest lock', async () => {
  await load(`<div id="x">X</div>${licence}<inter-lock id="outer"><inter-lock id="inner">${held('go')}${reason}</inter-lock>${held('far')}<p data-interlock-reason>Held by <a href="#x">outer</a>.</p></inter-lock>`);
  await go();
  await settle();
  assert.deepEqual([(await state()).marked, await $(() => inner.querySelector('[role="status"]').textContent)], [['lic'], 'Held by the cover photo licence.']);
  // the outer lock keeps to its own button and reason
  assert.equal(await $(() => go.getAttribute('aria-describedby') === inner.querySelector('[data-interlock-reason]').id), true);
  await $(() => inner.release());
  assert.deepEqual([(await attrs('go'))[0], (await attrs('far'))[0]], [null, 'true']);
  await go();
  assert.equal(await $(() => window.ran), 1);
  await $(() => far.click());
  await settle();
  assert.deepEqual([(await state()).marked, await $(() => outer.querySelector(':scope > [role="status"]').textContent)], [['x'], 'Held by outer.']);
  await $(() => { far.setAttribute('aria-disabled', 'true'); go.setAttribute('aria-disabled', 'true'); });
  await $(() => outer.release());
  assert.deepEqual([(await attrs('go'))[0], (await attrs('far'))[0]], ['true', null]);
});

test('a lock filled later still says when a link goes nowhere', async () => {
  await load(licence);
  await $(([b]) => { const l = document.createElement('inter-lock'); document.body.append(l); l.innerHTML = b + '<p data-interlock-reason>Held by <a href="#gone">something</a>.</p>'; }, [held('go')]);
  await tick();
  assert.match(page.errors.join(), /no element with id "gone"/);
  page.errors.length = 0;
});

test('a button re-rendered during release() is freed', async () => {
  await load(`${licence}${lock(one)}`);
  await go();
  await settle();
  await $(async () => {
    const done = document.querySelector('inter-lock').release();
    await new Promise((f) => setTimeout(f, 50));
    go.outerHTML = go.outerHTML;
    await done;
  });
  assert.equal((await state()).held, null);
});

test('after a release that the page overrode, no faded marks are left behind', async () => {
  await load(`${licence}${lock(one)}`);
  await go();
  await settle();
  await $(async () => {
    const done = document.querySelector('inter-lock').release();
    go.setAttribute('aria-disabled', 'true');
    await done;
  });
  const s = await state();
  assert.deepEqual([s.held, s.marked, s.line, s.glyphs], ['true', [], false, 0]);
});

test('a ticking reason does not restart or cancel the press', async () => {
  await load(`${licence}${lock(`${one} <span id="t">9</span> s left.`)}`);
  const got = await $(async () => {
    go.click();
    const running = () => [go.getAnimations().length, document.querySelector('.interlock__line').getAnimations().length];
    const before = running();
    t.textContent = '8';
    await new Promise((f) => setTimeout(f, 20));
    return [before, running()];
  });
  assert.deepEqual(got, [[1, 1], [1, 1]]);
});

test('text behind an open popover does not stop the line', async () => {
  const words = `<p style="white-space:nowrap;overflow:hidden">${'words behind the popover '.repeat(30)}</p>`;
  await load(`${words.repeat(14)}<div popover id="pop" style="width:600px;height:400px"><div id="lic" style="width:200px">Licence</div><div style="height:200px"></div><div style="margin-left:300px">${lock(one)}</div></div>`);
  await $(() => pop.showPopover());
  await go();
  await settle();
  assert.equal((await state()).line, true);
});

test('a lock appended empty and filled afterwards works', async () => {
  await load(licence);
  await $(([b, r]) => { const l = document.createElement('inter-lock'); document.body.append(l); l.innerHTML = b + r; }, [held('go'), reason]);
  assert.deepEqual(await attrs('go'), ['true', true, 0]);
  await go();
  await settle();
  assert.deepEqual([(await state()).marked, await $(() => window.ran)], [['lic'], 0]);
});

test('a big page gives up on the line, quickly', async () => {
  await load(`${licence}${lock(one)}<div style="margin-top:2000px">${'<span>x </span>'.repeat(60000)}</div>`);
  await go();
  await settle();
  const s = await state();
  assert.deepEqual([s.marked, s.line, s.glyphs], [['lic'], false, 1]);
  const ms = await $(() => { const el = document.querySelector('inter-lock'), t = []; for (let i = 0; i < 9; i++) { const a = performance.now(); el.draw(); t.push(performance.now() - a); } return t.sort((a, b) => a - b)[4]; });
  assert.ok(ms < 16, `median draw ${ms.toFixed(1)} ms`);
});

test('a blocker with one corner covered is not in view', async () => {
  await load(`<div id="lic" style="width:200px;height:40px">Licence</div><div style="height:200px"></div>${lock(one)}<div style="position:fixed;left:0;top:0;width:20px;height:20px;background:gray"></div>`);
  await go();
  await settle();
  const s = await state();
  assert.deepEqual([s.line, s.glyphs], [false, 0]);
});

test('the line and lock follow a blocker moved by a CSS animation', async () => {
  await load(`<style>@keyframes away { to { margin-left: 600px; } }</style><div id="lic" style="width:200px">Licence</div><div style="height:200px"></div><div style="margin-left:500px">${lock(one)}</div>`);
  await go();
  await settle();
  await $(() => { lic.style.animation = 'away .3s forwards'; });
  await settle();
  const gap_px = await $(() => { const g = document.querySelector('.interlock__glyph').getBoundingClientRect(), r = lic.getBoundingClientRect(); return Math.hypot(Math.max(0, r.left - g.right, g.left - r.right), Math.max(0, r.top - g.bottom, g.top - r.bottom)); });
  assert.ok(gap_px < 10, `lock is ${gap_px}px from the blocker`);
});

test('in forced colours a focused mark is Highlight', async () => {
  await page.emulateMedia({ forcedColors: 'active' });
  await load(`<button type="button" id="lic">Accept terms</button><div style="height:200px"></div>${lock(one)}`);
  await go();
  await settle();
  await page.focus('#go');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  const [ring, highlight] = await $(() => { lic.focus({ focusVisible: true }); const probe = document.body.appendChild(document.createElement('span')); probe.style.color = 'Highlight'; return [getComputedStyle(lic).outlineColor, getComputedStyle(probe).color]; });
  assert.equal(ring, highlight);
});

test('a held image button does not submit', async () => {
  await load(`<form><input id="title">${licence}<inter-lock><input type="image" id="go" alt="Publish" aria-disabled="true" src="data:,">${reason}</inter-lock></form>`);
  await page.focus('#title');
  await page.keyboard.press('Enter');
  await page.click('#go', { force: true });
  assert.equal(await $(() => window.sent), 0);
});

/* ---- third review ---- */
const off = () => $(() => document.getElementById('go').getAttribute('aria-disabled'));

test('a held reset input does not reset the form', async () => {
  await load(`<form><input id="title" aria-label="Title">${licence}<inter-lock><input type="reset" id="go" aria-disabled="true">${reason}</inter-lock></form>`);
  await page.fill('#title', 'typed');
  await page.click('#go', { force: true });
  assert.equal(await page.inputValue('#title'), 'typed');
});

for (const [when, delivered] of [['at once', false], ['after the observer has run', true]]) {
  test(`release() again ${when} after holding again during a release: the latest call wins`, async () => {
    await load(`${licence}${lock(one)}`);
    await go();
    await settle();
    await $(async (delivered) => {
      const lock = document.querySelector('inter-lock');
      lock.release();
      go.setAttribute('aria-disabled', 'true');
      if (delivered) await null;
      await lock.release();
    }, delivered);
    assert.equal(await off(), null);
  });
}

for (const marked of [true, false]) {
  test(`"true" written just before release() is not holding again (mark up: ${marked})`, async () => {
    await load(`${licence}${lock(one)}`);
    if (marked) { await go(); await settle(); }
    await $(async () => {
      go.setAttribute('aria-disabled', 'true');
      await document.querySelector('inter-lock').release();
    });
    assert.equal(await off(), null);
  });
}

test('past the text limit the lock keeps to the corner of its blocker, off the control beside it', async () => {
  await load(`<div style="display:flex;gap:8px;margin-top:20px"><div id="lic" style="width:200px">Licence</div><button id="fix" type="button">Attach licence</button></div><div style="height:200px"></div><div style="margin-left:300px">${lock(one)}</div><div style="margin-top:900px">${'<i>x </i>'.repeat(13000)}</div>`);
  await go();
  await settle();
  assert.equal((await state()).glyphs, 1);
  assert.equal(await $(() => { const g = document.querySelector('.interlock__glyph').getBoundingClientRect(), r = fix.getBoundingClientRect(); return g.left < r.right && g.right > r.left && g.top < r.bottom && g.bottom > r.top; }), false);
});

test('a button the page frees loses our description and keeps its own', async () => {
  await load(`${licence}<p id="hint">Public.</p><inter-lock><button type="button" id="draft" aria-disabled="true" aria-describedby="hint">Draft</button>${held('go')}<button type="button" id="send" aria-disabled="true">Send</button>${reason}</inter-lock>`);
  await $(() => { draft.removeAttribute('aria-disabled'); send.removeAttribute('aria-disabled'); });
  const got = await $(() => [draft, go, send].map((b) => b.getAttribute('aria-describedby')));
  assert.deepEqual([got[0], !!got[1], got[2]], ['hint', true, null]);
});

test('an empty lock that is removed and then filled waits until it is back', async () => {
  await load(licence);
  await $(([b, r]) => { window.l = document.createElement('inter-lock'); document.body.append(l); l.remove(); l.innerHTML = b + r; }, [held('go'), reason]);
  await $(() => document.body.append(l));
  await go();
  await settle();
  assert.deepEqual([(await state()).marked, await $(() => window.ran)], [['lic'], 0]);
});

/* each of these could be removed from the piece and nothing else here noticed */
test('hidden text past the node limit costs nothing: the line still draws', async () => {
  await load(`${licence}${lock(one)}<div hidden>${'<i>x </i>'.repeat(5100)}</div>`);
  await go();
  await settle();
  assert.equal((await state()).line, true);
});

for (const [what, inside] of [['a button', `<button>Publish</button>`], ['a reason', reason]]) {
  test(`a filled lock with only ${what} is a mistake, said out loud`, async () => {
    await load(`${licence}<inter-lock>${inside}</inter-lock>`);
    await tick();
    assert.match(page.errors.join(), /needs a <button> and an element with data-interlock-reason/);
    page.errors.length = 0;
  });
}

test('a lock that only wraps other locks needs no button of its own', async () => {
  await load(`${licence}<inter-lock><inter-lock>${held('go')}${reason}</inter-lock></inter-lock>`);
  await tick(); // afterwards the hook asserts that nothing was thrown
});

test('content that moves the button without moving the blockers redraws the line', async () => {
  await load(`${licence}<inter-lock style="display:block;height:120px"><div><span id="t">Now </span>${held('go')}</div>${reason}</inter-lock>`);
  await go();
  await settle();
  await $(() => { t.textContent = 'In a moment, when it can be, '; });
  await tick();
  assert.ok(await $(() => { const p = document.querySelector('.interlock__line'), a = p.getPointAtLength(0).matrixTransform(p.getScreenCTM()), r = go.getBoundingClientRect(); return a.x >= r.left - 2 && a.x <= r.right + 2 && a.y >= r.top - 2 && a.y <= r.bottom + 2; }), 'the line starts on the button where it is now');
});

test('freed by the page in the same task as release(): the description still goes', async () => {
  await load(`${licence}${lock(one)}`);
  await $(async () => {
    go.removeAttribute('aria-disabled');
    await document.querySelector('inter-lock').release();
  });
  assert.equal(await page.getAttribute('#go', 'aria-describedby'), null);
});

test("a description order the page wrote itself is left as it is", async () => {
  await load(`${licence}<p id="hint">Public.</p><inter-lock><button id="go" aria-disabled="true" aria-describedby="why hint">Publish</button><p data-interlock-reason id="why">${one}</p></inter-lock>`);
  assert.equal(await page.getAttribute('#go', 'aria-describedby'), 'why hint');
});

describe('interlock', { concurrency: 4 }, () => {
  for (const [name, body] of cases) {
    run(name, async () => {
      const mine = await open();
      try {
        await here.run(mine, body);
        assert.deepEqual(mine.errors, [], 'no page errors');
      } finally { await mine.close(); }
    });
  }
});
