// Behaviour check for date-phrase. Run from the repo root: node plugin/skills/components/pieces/date-phrase/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ timezoneId: 'UTC' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en-GB"><title>t</title><body></body>' }));
const load = async (markup, scripts = [], styles = []) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const s of styles) await page.addStyleTag({ path: file(s) });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

const NOW = '2026-12-25T12:00:00Z';
await page.clock.install({ time: new Date(NOW) });
await load('', ['date-phrase.js']);
const say = (then) => $(([t, n]) => datePhrase.phrase(t, Date.parse(n), 'en'), [then, NOW]);
assert.equal(await say('2026-12-25T11:59:30Z'), 'now');
assert.equal(await say('2026-12-25T11:55:00Z'), '5 minutes ago');
assert.equal(await say('2026-12-25T10:01:00Z'), '1 hour ago', 'whole units only, never rounded up');
assert.equal(await say('2026-12-22T12:00:00Z'), '3 days ago');
assert.equal(await say('2026-12-24'), 'yesterday', 'a date without a time is a local calendar day');
assert.equal(await say('2026-12-25'), 'today');
assert.equal(await say('2026-12-28T12:00:00Z'), 'in 3 days');
assert.equal(await say('2026-12-11T12:00:00Z'), '2 weeks ago');
assert.equal(await say('2026-09-20T12:00:00Z'), '3 months ago');
assert.equal(await say('2023-12-01T12:00:00Z'), '3 years ago');
await assert.rejects(say('next Tuesday'), /datetime/);

await load('<p>Merged <date-phrase><time datetime="2026-12-25T11:58:00Z">25 December</time></date-phrase></p>', ['date-phrase.js'], ['date-phrase.css']);
const time = page.locator('date-phrase time');
const tip = page.locator('[role="tooltip"]');
assert.equal(await time.textContent(), '2 minutes ago');
assert.equal(await tip.isVisible(), false);
await page.keyboard.press('Tab');
assert.equal(await tip.isVisible(), true, 'focus shows the exact date');
assert.match(await tip.textContent(), /Friday.*25 December 2026.*11:58/);
assert.equal(await time.getAttribute('aria-describedby'), await tip.getAttribute('id'));
await page.keyboard.press('Escape');
assert.equal(await tip.isVisible(), false);
await time.hover();
assert.equal(await tip.isVisible(), true);
assert.equal(await page.locator('[aria-live], [role="status"], [role="timer"]').count(), 0, 'nothing ticking is announced');
await page.clock.runFor(60_000);
assert.equal(await time.textContent(), '3 minutes ago');

// hidden tabs run no timer and catch up when shown
const visibility = (state) => $((s) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s }); document.dispatchEvent(new Event('visibilitychange')); }, state);
await visibility('hidden');
await page.clock.runFor(10 * 60_000);
assert.equal(await time.textContent(), '3 minutes ago');
await visibility('visible');
assert.equal(await time.textContent(), '13 minutes ago');

assert.equal(await say('2024-12-25'), '2 years ago', 'two calendar years exactly');
assert.equal(await say('2028-12-25'), 'in 2 years');
for (const bad of ['2026-13-45', '2025-02-30', '2025-02-30T10:00:00Z']) await assert.rejects(say(bad), /not a datetime/, bad);

await browser.close();
assert.deepEqual(errors, []);
console.log('date-phrase: all checks passed');
