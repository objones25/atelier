// Behaviour check for sheet-drawer. Run from the repo root: node plugin/skills/components/pieces/sheet-drawer/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
const tokens = path('../../../foundations/assets/tokens.css');
const load = async (markup, ...files) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  await page.addStyleTag({ path: tokens });
  for (const f of files) await (f.endsWith('.css') ? page.addStyleTag({ path: path(f) }) : page.addScriptTag({ path: path(f) }));
};
const $ = (fn, arg) => page.evaluate(fn, arg);
const wait = (ms) => page.waitForTimeout(ms);
const markup = (side = 'bottom') => `<button id="open">Open</button><sheet-drawer side="${side}"><dialog aria-label="Run 14">
  <div data-sheet-handle style="height:40px">Run 14 <button data-sheet-close>Close</button></div>
  <div data-sheet-body><p>Top</p><div style="height:900px">rows</div></div></dialog></sheet-drawer>`;
const open = () => $(() => { document.getElementById('open').focus(); document.querySelector('sheet-drawer').show(); });
const isOpen = () => $(() => document.querySelector('dialog').open);
const setup = async (side) => {
  await load(markup(side), 'sheet-drawer.css', 'sheet-drawer.js');
  await $(() => { window.now = 0; document.querySelector('sheet-drawer').clock = () => now; document.getElementById('open').onclick = null; });
  await open();
  await wait(700);
};
// a drag made of synthetic pointer events: steps of [distance from start, ms since the last one]
const drag = (steps, { from = '[data-sheet-handle]', type = 'touch', axis = 'y', up = true, rest = 0 } = {}) => $(([steps, from, type, axis, up, rest]) => {
  const at = document.querySelector(from);
  const send = (name, d) => at.dispatchEvent(new PointerEvent(name, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: type, button: 0, clientX: 100 + (axis === 'x' ? d : 0), clientY: 100 + (axis === 'y' ? d : 0) }));
  send('pointerdown', 0);
  let last = 0;
  for (const [d, ms] of steps) { now += ms; last = d; send('pointermove', d); }
  const style = document.querySelector('dialog').style.transform;
  now += rest;
  if (up) send('pointerup', last);
  return style;
}, [steps, from, type, axis, up, rest]);

// the release rule
await load('', 'sheet-drawer.js');
const rule = (offset, velocity, size = 400) => $(([o, v, s]) => sheetDrawer.shouldClose(o, v, s), [offset, velocity, size]);
assert.equal(await rule(90, 0), false, 'under a quarter, still');
assert.equal(await rule(101, 0), true, 'past a quarter');
assert.equal(await rule(20, 0.41), true, 'flick');
assert.equal(await rule(20, 0.39), false);
assert.equal(await rule(300, -0.5), false, 'flicked back up keeps it');
assert.equal(await rule(-30, 1), false, 'over-drag never closes');

await setup();
assert.equal(await isOpen(), true);
assert.equal(await $(() => getComputedStyle(document.querySelector('dialog')).transitionDuration.split(',')[0]), '0.48s');
const height = await $(() => document.querySelector('dialog').offsetHeight);
// slow and short: springs back
assert.equal(await drag([[20, 200], [40, 200]], { rest: 200 }), 'translateY(40px)', 'follows the finger');
await wait(700);
assert.equal(await isOpen(), true);
assert.equal(await $(() => document.querySelector('dialog').style.transform), '');
// short flick: closes (60px in 100ms = 0.6 px/ms)
await drag([[30, 50], [60, 50]]);
await wait(700);
assert.equal(await isOpen(), false, 'flick closes');
assert.equal(await $(() => document.activeElement.id), 'open', 'focus returns');
// the same flick after holding still is not a flick
await open(); await wait(700);
await drag([[30, 50], [60, 50]], { rest: 300 });
await wait(700);
assert.equal(await isOpen(), true, 'a held drag has no velocity');
// slow but far
await drag([[height * 0.15, 500], [height * 0.3, 500]], { rest: 200 });
await wait(700);
assert.equal(await isOpen(), false, 'distance closes');
// a released sheet carries on from where the finger left it
await open(); await wait(700);
await drag([[150, 500], [300, 500]], { up: false });
await wait(100);
const released = await $(() => {
  const d = document.querySelector('dialog'), h = document.querySelector('[data-sheet-handle]'), y = () => d.getBoundingClientRect().top;
  const held = y();
  now += 300;
  h.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, clientY: 400, clientX: 100 }));
  return { held, at: y() };
});
assert.ok(Math.abs(released.at - released.held) < 2, `no jump on release: ${released.held} to ${released.at}`);
await wait(700);
assert.equal(await isOpen(), false);
// over-drag is damped
await open(); await wait(700);
const up = await drag([[-100, 100]], { up: false });
const px = Number(up.match(/-?[\d.]+/)[0]);
assert.ok(px < 0 && px > -30, `damped, got ${up}`);
await $(() => document.querySelector('[data-sheet-handle]').dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 7 })));
assert.equal(await $(() => document.querySelector('dialog').style.transform), '', 'cancel resets');
// content drags only when scrolled to the top, and only by touch or pen
assert.equal(await drag([[60, 50]], { from: '[data-sheet-body] p', type: 'mouse' }), '', 'mouse selects text in the body');
await $(() => { document.querySelector('[data-sheet-body]').scrollTop = 100; });
assert.equal(await drag([[60, 50]], { from: '[data-sheet-body] p' }), '', 'scrolled: the finger scrolls');
await $(() => { document.querySelector('[data-sheet-body]').scrollTop = 0; });
assert.equal(await drag([[60, 50]], { from: '[data-sheet-body] p', up: false, rest: 0 }), 'translateY(60px)');
await $(() => document.querySelector('[data-sheet-body] p').dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 7 })));
assert.equal(await drag([[60, 50]], { from: '[data-sheet-close]' }), '', 'buttons are not drag handles');
// the three other ways out
await page.click('[data-sheet-close]'); await wait(700);
assert.equal(await isOpen(), false);
await open(); await wait(700);
await page.keyboard.press('Escape'); await wait(100);
assert.equal(await isOpen(), true, 'Esc slides out rather than vanishing');
await wait(700);
assert.equal(await isOpen(), false);
await open(); await wait(700);
await page.mouse.click(5, 5); await wait(700);
assert.equal(await isOpen(), false, 'backdrop');

// side sheet drags sideways
await setup('right');
await drag([[30, 50], [60, 50]], { axis: 'x' });
await wait(700);
assert.equal(await isOpen(), false);

// reduced motion: no slide, but the drag still follows
await page.emulateMedia({ reducedMotion: 'reduce' });
await setup();
assert.equal(await drag([[40, 200]], { up: false }), 'translateY(40px)');
await $(() => document.querySelector('[data-sheet-handle]').dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 7 })));
await page.click('[data-sheet-close]');
await wait(30);
assert.equal(await isOpen(), false, 'closes at once');

// real touch input, so pointer capture and the browser's own panning are exercised
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
await page.emulateMedia({ reducedMotion: 'no-preference' });
await load(markup(), 'sheet-drawer.css', 'sheet-drawer.js');
await $(() => document.querySelector('sheet-drawer').show());
await wait(700);
const box = await page.locator('[data-sheet-body] p').boundingBox();
const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: box.x + 20, y }] });
await touch('touchStart', box.y + 5);
for (let i = 1; i <= 8; i++) await touch('touchMove', box.y + 5 + i * 30);
await touch('touchEnd');
await wait(700);
assert.equal(await isOpen(), false, 'a touch pull from the top of the content closes');

await browser.close();
assert.deepEqual(errors, []);
console.log('sheet-drawer: all checks passed');
