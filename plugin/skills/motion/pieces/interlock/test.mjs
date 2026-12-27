// Behaviour check for interlock. Run from the repo root: node plugin/skills/motion/pieces/interlock/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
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
const settle = () => page.waitForTimeout(700);

/* a held control is really blocked, by every way of pressing it */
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

/* the press: 3 px down, stop, hold, back; then line, then mark */
await load(simple());
await page.focus('#other');
await $(() => go.click()); // a press that moves no focus
assert.equal((await state()).focus, 'other', 'focus is not moved');
const nudge = await $(() => go.getAnimations().map((a) => ({ ms: a.effect.getTiming().duration, at: a.effect.getKeyframes().map((k) => [Math.round(k.computedOffset * 250), k.translate]) })));
assert.deepEqual(nudge, [{ ms: 250, at: [[0, '0px'], [60, '0px 3px'], [160, '0px 3px'], [250, '0px']] }]);
assert.equal(await $(() => getComputedStyle(lic).outlineStyle !== 'none' && getComputedStyle(lic).outlineColor !== 'rgba(0, 0, 0, 0)'), false, 'the blocker is not marked before the line arrives');
await $(() => { go.click(); go.click(); });
assert.equal(await $(() => go.getAnimations().length), 1, 'presses do not stack');
await settle();
let s = await state();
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
  await page.waitForTimeout(150);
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

/* focus leaving lifts the mark */
await load(simple());
await page.focus('#go');
await page.keyboard.press('Enter');
await settle();
await page.focus('#other');
s = await state();
assert.deepEqual([s.marked, s.line, s.glyphs], [[], false, 0]);

/* clearing: the shackle opens and the marks fade before the control goes live; also mid-animation */
for (const wait of [700, 100]) {
  await load(simple());
  await $(() => go.click());
  await page.waitForTimeout(wait);
  const done = $(() => document.querySelector('inter-lock').release());
  assert.equal((await state()).held, 'true', 'still held while it clears');
  await done;
  s = await state();
  assert.deepEqual([s.held, s.marked, s.line, s.glyphs], [null, [], false, 0]);
  await $(() => go.click());
  assert.equal(await $(() => window.ran), 1, 'live');
}
/* and when the page lifts aria-disabled itself */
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

/* several blockers: all marked, the line goes to the first one in view, and it says how many */
const several = 'Held by <a href="#a">a price</a> and <a href="#b">the licence</a>.';
await load(`<div id="a" style="display:none">Price</div><div id="b" style="width:200px">Licence</div><div style="height:200px"></div>${lock(several)}`);
await $(() => go.click());
await settle();
s = await state();
assert.deepEqual([s.marked, s.line, s.glyphs], [['a', 'b'], true, 1], 'the hidden one gets no glyph');
assert.equal(s.said, '2 things are holding this. Held by a price and the licence.');
await $(() => { a.style.cssText = 'width:200px'; });
await page.waitForTimeout(150);
assert.equal((await state()).glyphs, 2);

/* the line to one blocker does not run through another's lock */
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

/* nor between the lines of a paragraph */
await load(`<style>body{margin:0}</style><div style="display:flex;gap:40px;align-items:start;padding:8px"><div id="lic" style="width:90px;margin-top:300px">Licence</div><p style="margin:-48px 0 0;width:300px;line-height:70px">${'some words here '.repeat(60)}</p><div style="margin-top:300px">${lock(one)}</div></div>`);
await $(() => go.click());
await settle();
s = await state();
assert.deepEqual([s.marked, s.line, s.glyphs], [['lic'], false, 1], 'mark only');

/* a phone: the second blocker's lock makes way, so the line can still reach the first */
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

/* out of sight: no line and no scrolling; the link travels and the mark is there on arrival */
await load(`${lock(one)}<div style="height:1500px"></div><div id="lic" style="width:200px">Licence</div><div style="height:900px"></div>`);
await $(() => go.click());
await settle();
s = await state();
assert.deepEqual([s.marked, s.line, s.glyphs, await $(() => scrollY)], [['lic'], false, 0, 0]);
await page.click('[data-interlock-reason] a');
await page.waitForTimeout(200);
s = await state();
assert.ok(await $(() => scrollY) > 500, 'the link did the travelling');
assert.deepEqual([s.marked, s.glyphs], [['lic'], 1]);
/* a link followed without any press marks on arrival too */
await load(`${lock(one)}<div style="height:1500px"></div><div id="lic" style="width:200px">Licence</div>`);
await page.click('[data-interlock-reason] a');
await page.waitForTimeout(200);
assert.deepEqual((await state()).marked, ['lic']);

/* in a scroll container, scrolled out: no line, the container is not scrolled */
await load(`<div id="box" style="height:80px;overflow:auto"><div style="height:400px"></div><div id="lic" style="width:200px">Licence</div></div><div style="height:100px"></div>${lock(one)}`);
await $(() => go.click());
await settle();
s = await state();
assert.deepEqual([s.line, s.glyphs, await $(() => box.scrollTop)], [false, 0, 0]);
await $(() => { box.scrollTop = 400; });
await page.waitForTimeout(150);
assert.equal((await state()).line, true, 'and it appears once scrolled to');

/* text all the way across: mark only */
await load(`<div id="lic" style="width:200px">Licence</div><p style="margin:80px 0;white-space:nowrap;overflow:hidden">${'words across the whole page '.repeat(20)}</p>${lock(one)}`);
await $(() => go.click());
await settle();
s = await state();
assert.deepEqual([s.marked, s.line, s.glyphs], [['lic'], false, 1]);

/* mark without the line, asked for */
await load(simple('no-line'));
await $(() => go.click());
await settle();
s = await state();
assert.deepEqual([s.marked, s.line, s.glyphs], [['lic'], false, 1]);

/* a hold the reader cannot clear: words, no link */
await load(lock('Only a release manager can publish. Ask in the releases channel.'));
await $(() => go.click());
await settle();
s = await state();
assert.deepEqual([s.marked, s.line, s.said, await $(() => window.ran)], [[], false, 'Only a release manager can publish. Ask in the releases channel.', 0]);
assert.deepEqual(errors, []);

/* removal cleans up */
await load(simple());
await $(() => go.click());
await $(() => document.querySelector('inter-lock').remove());
await settle();
await $(() => { dispatchEvent(new Event('resize')); document.dispatchEvent(new Event('scroll')); });
assert.equal(await $(() => document.querySelectorAll('[data-interlock-held]').length), 0);
assert.deepEqual(errors, []);

/* reduced motion, and a theme with no motion: no nudge, everything at once */
for (const still of ['reduce', 'theme']) {
  await page.emulateMedia({ reducedMotion: still === 'reduce' ? 'reduce' : 'no-preference' });
  await load(simple());
  if (still === 'theme') await page.addStyleTag({ content: ':root { --dur-1: 0ms; --dur-2: 0ms; }' });
  const now = await $(() => { go.click(); return { moving: document.getAnimations().length, marked: lic.hasAttribute('data-interlock-held'), d: document.querySelector('.interlock__line').getAttribute('d') }; });
  assert.ok(now.moving === 0 && now.marked && now.d, `${still}: ${JSON.stringify(now)}`);
  assert.equal((await state()).glyphs, 1);
}
await page.emulateMedia({ reducedMotion: 'no-preference' });

/* a link to nothing is a mistake in the page, said out loud; the control stays blocked */
await load(lock('Held by <a href="#gone">something</a>.'));
await page.waitForTimeout(50);
assert.match(errors.join(), /interlock: no element with id "gone"/);
errors.length = 0;
await $(() => go.click());
assert.equal(await $(() => window.ran), 0);
await page.waitForTimeout(50);

await browser.close();
console.log('interlock: all checks passed');
