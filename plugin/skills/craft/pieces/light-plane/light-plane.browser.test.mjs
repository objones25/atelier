// Run: node --test plugin/skills/craft/pieces/light-plane/light-plane.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

/* painted only for a test that compares pictures: without a graphics card a frame takes seconds, as on GitHub's machines */
async function open({ painted = false, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, ...options });
  await page.route(/^https?:/, (route) => route.abort()); /* webfonts */
  if (!painted) await page.addInitScript(() => {
    const define = CustomElementRegistry.prototype.define;
    CustomElementRegistry.prototype.define = function (name, cls, ...rest) {
      if (name === 'light-plane') cls.prototype.draw = function () { if (this.colors) { this.build(globalThis.atelierCreature.createMesh()); this.say(); } };
      return define.call(this, name, cls, ...rest);
    };
  });
  await page.goto(new URL('demo.html', import.meta.url).href);
  await page.waitForFunction(() => document.querySelector('#hero')?.ready);
  const stage = page.locator('#hero .creature__stage');
  await stage.evaluate((s) => s.scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => document.querySelector('#hero').visible);
  return { page, box: await stage.boundingBox() };
}
const hero = (page) => page.evaluate(() => {
  const el = document.querySelector('#hero');
  return { turn: el.turn, mode: el.flight.mode, paused: el.paused, label: el.querySelector('.creature__stage').getAttribute('aria-label'), slider: el.querySelector('input[type=range]').getAttribute('aria-valuetext') };
});
const picture = (page) => page.evaluate(() => { const el = document.querySelector('#hero'); el.draw(); return el.canvas.toDataURL(); });
async function drag(page, box, dx) {
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y);
  await page.mouse.move(x + dx, y);
  await page.mouse.up();
}
const leave = (page) => page.mouse.move(2, 2);

test('a drag turns the view and does not fly; a plain hover still flies', async () => {
  const { page, box } = await open();
  try {
    await drag(page, box, box.width / 4);
    let now = await hero(page);
    assert.ok(Math.abs(now.turn + 90) < 2, `turn ${now.turn}`);
    await page.waitForTimeout(900); /* still over the picture */
    now = await hero(page);
    assert.equal(now.mode, 'cruise');
    assert.match(now.label, /Seen from the front right\./);
    await leave(page);
    assert.equal((await hero(page)).turn, now.turn, 'stays where it was left');
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.waitForFunction(() => document.querySelector('#hero').flight.mode === 'roll-in', null, { timeout: 4000 });
  } finally { await page.close(); }
});

test('the slider turns it from the keyboard, and Front view brings it back', async () => {
  const { page } = await open();
  try {
    await page.locator('#hero input[type=range]').focus();
    await page.keyboard.press('ArrowRight');
    let now = await hero(page);
    assert.equal(now.turn, -5);
    assert.equal(now.mode, 'cruise');
    assert.equal(now.slider, 'seen from the front left');
    await page.keyboard.press('End');
    now = await hero(page);
    assert.equal(now.turn, -180);
    assert.equal(now.slider, 'seen from the rear right');
    assert.ok(await page.locator('#hero input[type=range]').evaluate((r) => getComputedStyle(r).outlineStyle !== 'none'), 'no focus ring');
    await page.locator('#hero').getByRole('button', { name: 'Front view' }).press('Enter');
    assert.equal((await hero(page)).turn, 0);
  } finally { await page.close(); }
});

test('paused and in reduced motion a drag redraws the still', async () => {
  for (const reduced of [false, true]) {
    const { page, box } = await open({ painted: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    try {
      if (!reduced) await page.evaluate(() => { document.querySelector('#hero').paused = true; });
      const first = await picture(page);
      await drag(page, box, 120);
      assert.notEqual((await hero(page)).turn, 0);
      assert.notEqual(await picture(page), first, `reduced ${reduced}`);
      if (!reduced) assert.ok((await hero(page)).paused);
    } finally { await page.close(); }
  }
});

test('an author turn sets the start, the slider shows it, and a move in the page keeps one set of listeners', async () => {
  const { page } = await open();
  try {
    await page.evaluate(() => {
      const el = document.querySelector('#hero');
      el.setAttribute('turn', '90');
      el.parentElement.prepend(el);
      el.scrollIntoView({ block: 'center' });
    });
    await page.waitForFunction(() => document.querySelector('#hero').ready);
    assert.equal((await hero(page)).slider, 'seen from the rear left');
    assert.equal(await page.locator('#hero input[type=range]').inputValue(), '-90');
    assert.equal(await page.locator('#hero input[type=range]').count(), 1);
    const box = await page.locator('#hero .creature__stage').boundingBox();
    await drag(page, box, box.width / 8);
    assert.ok(Math.abs((await hero(page)).turn - 45) < 2, `${(await hero(page)).turn}`);
  } finally { await page.close(); }
});

test('touch: a sideways swipe turns it, an upward swipe scrolls the page', async () => {
  const { page, box } = await open({ viewport: { width: 390, height: 600 }, hasTouch: true, isMobile: true });
  try {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    const swipe = async (dx, dy) => {
      await touch('touchStart', x, y);
      for (let i = 1; i <= 10; i++) await touch('touchMove', x + dx * i / 10, y + dy * i / 10);
      await touch('touchEnd');
      await page.waitForTimeout(300);
    };
    await swipe(100, 4);
    const turned = (await hero(page)).turn;
    assert.ok(turned < -40, `turn ${turned}`);
    assert.equal((await hero(page)).mode, 'cruise');
    const top = await page.evaluate(() => scrollY);
    await swipe(6, -150);
    assert.ok(await page.evaluate(() => scrollY) > top + 40, 'did not scroll');
    assert.equal((await hero(page)).turn, turned);
    assert.equal((await hero(page)).mode, 'cruise');
  } finally { await page.close(); }
});
