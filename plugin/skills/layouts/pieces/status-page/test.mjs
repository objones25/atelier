// Behaviour check for status-page. Run from the repo root: node plugin/skills/layouts/pieces/status-page/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`file://${fileURLToPath(new URL('demo.html', import.meta.url))}?bare`);
const main = page.locator('.status-page').first();

assert.match(await main.locator('.status-page__banner').innerText(), /\S/);
const components = main.locator('.status-page__component');
assert.ok((await components.count()) >= 4);
for (const c of await components.all()) {
  assert.match(await c.locator('.status-page__state').textContent(), /Operational|Degraded|Outage|Maintenance/, 'state is a word');
  assert.equal(await c.locator('figure.uptime').count(), 1, 'each component has its own strip');
  assert.equal(await c.locator('.uptime__day').count(), 90);
}
// the strip's last day agrees with the current state
const clash = await main.evaluate((root) => [...root.querySelectorAll('.status-page__component')].filter((c) => {
  const now = c.querySelector('.status-page__state').dataset.state, last = [...c.querySelectorAll('.uptime__day')].at(-1).getAttribute('class');
  return now !== 'ok' && /--ok\b/.test(last);
}).map((c) => c.textContent.slice(0, 30)));
assert.deepEqual(clash, []);
for (const t of await main.locator('.status-page__updates time').all()) assert.match(await t.getAttribute('datetime'), /^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/);
assert.ok((await main.getByText('No incidents reported').count()) > 0, 'quiet days are listed');

// service status: worst first, a reason and an expected end for each disrupted one, healthy ones folded
const RANK = ['outage', 'degraded', 'maintenance', 'ok'];
const top = main.locator('.status-page__components > .status-page__component');
const states = await top.locator('.status-page__state').evaluateAll((els) => els.map((e) => e.dataset.state));
assert.ok(states.length >= 2 && !states.includes('ok'), 'only disrupted services stay in the open list');
assert.deepEqual(states, [...states].sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b)));
for (const c of await top.all()) {
  assert.equal(await c.locator('details.status-page__reason').count(), 1);
  assert.match(await c.locator('.status-page__until').innerText(), /expected|scheduled/i);
}
const rest = main.locator('details.status-page__group');
const healthy = await rest.locator('.status-page__component').count();
assert.equal(await rest.getAttribute('open'), null);
assert.match(await rest.locator(':scope > summary').innerText(), new RegExp(`^${healthy} others: operational`));
assert.match(await main.locator('.status-page__updated').innerText(), /Updated.*\d\d:\d\d/);
assert.equal(await main.locator('[role="status"]').textContent(), '', 'nothing is announced on load');
await page.evaluate(() => window.status_board.set('search', 'outage', { updated: '2026-12-25T14:10Z' }));
assert.match(await main.locator('[role="status"]').textContent(), /Search.*Outage/);
assert.equal(await top.first().getAttribute('id'), 'search', 'worst moves to the top');
assert.match(await main.locator('.status-page__banner').innerText(), /outage/i);
assert.match(await main.locator('.status-page__updated').innerText(), /14:10/);
assert.equal(await rest.locator('.status-page__component').count(), healthy - 1);
await assert.rejects(page.evaluate(() => window.status_board.set('search', 'on fire')), /state/);

// the fold opens from the keyboard
const group = main.locator('details.status-page__group').first();
const was = await group.getAttribute('open');
await group.locator(':scope > summary').focus();
await page.keyboard.press('Enter');
assert.notEqual(await group.getAttribute('open'), was);
assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, 'no sideways scroll on a phone');

// live changes never drop keyboard focus to <body>
await page.reload();
const focused = () => page.evaluate(() => { const a = document.activeElement; return [a.tagName, a.closest('.status-page__component')?.id ?? a.closest('details')?.className ?? '']; });
const set = (id, next) => page.evaluate(([id, next]) => status_board.set(id, next), [id, next]);
const foldSummary = main.locator('.status-page__group > summary');
await foldSummary.focus();
await set('search', 'outage');
assert.deepEqual(await focused(), ['SUMMARY', 'status-page__group'], 'focus stays on the fold');
const reason = main.locator('.status-page__components .status-page__reason > summary').first();
const id = await reason.evaluate((s) => s.closest('.status-page__component').id);
await reason.focus();
await set('search', 'degraded');
assert.deepEqual(await focused(), ['SUMMARY', id], 'focus stays on a reason while others move');
await set(id, 'ok');
assert.deepEqual(await focused(), ['SUMMARY', 'status-page__group'], 'its reason is gone: focus goes to the fold');

await browser.close();
assert.deepEqual(errors, []);
console.log('status-page: all checks passed');
