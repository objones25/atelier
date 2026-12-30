// Run: node --test plugin/skills/scifi/pieces/courier-beetle/courier-beetle.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

/* the demo's first beetle; `speed` 10 spares a test sitting through flights */
async function open(speed, options) {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 }, ...options });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(new URL('./demo.html', import.meta.url).href);
  await page.addStyleTag({ content: `courier-beetle { --creature-speed: ${speed}; }` });
  await page.evaluate(() => {
    const el = document.querySelector('courier-beetle'), step = el.step.bind(el);
    el.flights = 0;
    el.step = (dt_s, held) => { const stood = el.now.flight_s === null; step(dt_s, held); if (stood && el.now.flight_s !== null) el.flights += 1; };
    el.refresh();
  });
  return page;
}
const until = (page, flights) => page.waitForFunction((n) => { const el = document.querySelector('courier-beetle'); return el.flights === n && el.now.flight_s === null; }, flights, { timeout: 8000 });

test('the button flies the beetle every time it is pressed, while it keeps the keyboard focus', async () => {
  const page = await open(10);
  try {
    /* the button is under test, not the picture: without a graphics card a frame can take over a second to draw */
    await page.evaluate(() => { for (const el of document.querySelectorAll('courier-beetle')) el.draw = () => {}; });
    const button = page.locator('courier-beetle .creature__act').first();
    await page.keyboard.press('Shift'); /* the next focus counts as the keyboard's */
    await button.focus();
    await until(page, 1);
    await button.press('Enter');
    await until(page, 2);
    await button.press('Space');
    await until(page, 3);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
});

test('when reduced motion is switched off the beetle goes back to waiting, and does not fly on from the still pose', async () => {
  /* true speed: the rest of a flight takes over 2 s, so one that carries on is still in the air */
  const page = await open(1, { reducedMotion: 'reduce' });
  try {
    const now = () => page.evaluate(() => document.querySelector('courier-beetle').now);
    assert.ok((await now()).flight_s > 0, 'still pose is mid lift-off');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() => document.querySelector('courier-beetle').now !== null && document.querySelector('courier-beetle').script_ms > 0);
    await page.waitForTimeout(200);
    assert.equal((await now()).flight_s, null);
    assert.match(await page.locator('courier-beetle .creature__stage').first().getAttribute('aria-label'), /waiting on a bough/);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
});

test('a paused beetle is back on its bough as soon as reduced motion is switched off', async () => {
  const page = await open(1, { reducedMotion: 'reduce' });
  try {
    await page.evaluate(() => { document.querySelector('courier-beetle').paused = true; });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() => !document.querySelector('courier-beetle').motionless);
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.querySelector('courier-beetle').now.flight_s), null);
    assert.match(await page.locator('courier-beetle .creature__stage').first().getAttribute('aria-label'), /waiting on a bough/);
    assert.deepEqual(page.errors, []);
  } finally { await page.close(); }
});
