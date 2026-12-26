// Behaviour check for departure-list. Run from the repo root: node plugin/skills/instruments/pieces/departure-list/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const tokens = file('../../../foundations/assets/tokens.css');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
const load = async (markup, styles = [], scripts = []) => {
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const s of [tokens, ...styles.map(file)]) await page.addStyleTag({ path: s });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

const row = (id, hhmm, delay) => `<tr data-id="${id}" ${delay === null ? '' : `data-delay="${delay}"`}><td><time datetime="2026-12-25T${hhmm}:00">${hhmm}</time></td><td data-col="expected"></td><th scope="row">To ${id}</th><td data-col="platform">2</td><td data-col="status">Boarding</td><td data-col="due"></td></tr>`;
const markup = `<departure-list now="2026-12-25T18:00:00"><table><caption>Departures</caption><thead><tr><th>Due</th><th>Expected</th><th>To</th><th>Platform</th><th>Status</th><th>In</th></tr></thead>
<tbody>${row('a', '18:02', 0)}${row('b', '18:10', 4)}${row('c', '23:58', 5)}${row('d', '19:45', null)}</tbody></table></departure-list>`;
await page.clock.install({ time: new Date('2026-12-25T12:00:00') });
await page.clock.pauseAt(new Date('2026-12-25T12:00:01')); // only runFor moves time, so nothing rests on real milliseconds
await load(markup, ['departure-list.css'], ['../../assets/instrument.js', 'departure-list.js']);
const col = (name) => $((name) => [...document.querySelectorAll(`tbody tr:not([hidden]) [data-col="${name}"]`)].map((td) => td.textContent), name);
assert.deepEqual(await col('expected'), ['on time', '18:14 +4', '00:03 +5', 'no live data'], 'three delay states, and wrapping past midnight');
assert.deepEqual(await col('due'), ['2 min', '14 min', '6 h 3 min', '1 h 45 min']);

const spoken = () => $(() => document.querySelector('[aria-live]').textContent);
await $(() => { window.said = []; new MutationObserver(() => { const t = document.querySelector('[aria-live]').textContent; if (t) said.push(t); }).observe(document.querySelector('[aria-live]'), { childList: true, characterData: true, subtree: true }); });
assert.equal(await $(() => !!document.querySelector('[data-col="due"]').closest('[aria-live], [role="status"], [role="timer"]')), false);
await page.clock.runFor(60_000);
assert.deepEqual((await col('due')).slice(0, 2), ['1 min', '13 min']);
assert.deepEqual(await $(() => said), [], 'the countdown is never announced');

await $(() => document.querySelector('departure-list').update('b', { delay_min: 9, platform: '7' }));
await page.clock.runFor(100);
assert.match(await spoken(), /To b.*18:19.*platform 7/i);
assert.equal((await col('expected'))[1], '18:19 +9');
await assert.rejects($(() => document.querySelector('departure-list').update('zz', {})), /no departure "zz"/);
await assert.rejects($(() => document.querySelector('departure-list').update('b', { delay_min: 'soon' })), /whole number/);

await page.clock.runFor(130_000); // past the one-minute grace, not on it
assert.equal((await col('due')).length, 3, 'a departed row drops off');

// hidden tab: the clock stops; visible again: it catches up at once
const visibility = (state) => $((state) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state }); document.dispatchEvent(new Event('visibilitychange')); }, state);
await visibility('hidden');
const before = await col('due');
await page.clock.runFor(5 * 60_000);
assert.deepEqual(await col('due'), before, 'paused while hidden');
await visibility('visible');
assert.notDeepEqual(await col('due'), before);

await page.clock.runFor(8 * 3600_000);
assert.equal((await col('due')).length, 0);
assert.equal(await page.isVisible('.departure-list__none'), true);

await page.setViewportSize({ width: 360, height: 700 });
await load(markup, ['departure-list.css'], ['../../assets/instrument.js', 'departure-list.js']);
assert.equal(await $(() => document.documentElement.scrollWidth <= innerWidth), true, 'fits a phone');
assert.match(await page.locator('body').ariaSnapshot(), /table[\s\S]*row[\s\S]*cell/, 'still a table when reflowed');

// the README order: markup, classic scripts, then an inline update() while the document is still loading
const inline = (s) => `<script src="/${s}"></script>`;
await page.route('http://piece.test/readme.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><title>t</title>${markup.replace('<departure-list ', '<departure-list id="stop" ')}${inline('instrument.js')}${inline('departure-list.js')}<script>document.getElementById('stop').update('b', { delay_min: 9, platform: 'A' });</script>` }));
await page.route('http://piece.test/instrument.js', (r) => r.fulfill({ path: file('../../assets/instrument.js'), contentType: 'text/javascript' }));
await page.route('http://piece.test/departure-list.js', (r) => r.fulfill({ path: file('departure-list.js'), contentType: 'text/javascript' }));
await page.goto('http://piece.test/readme.html');
assert.deepEqual(errors, [], 'update() works before DOMContentLoaded');
assert.equal((await col('expected'))[1], '18:19 +9');
assert.equal(await $(() => document.querySelectorAll('.departure-list__none').length), 1, 'built once');

// what has been spoken is not spoken again
await $(() => { window.said = []; const n = document.querySelector('[aria-live]'); new MutationObserver(() => n.textContent && said.push(n.textContent)).observe(n, { childList: true }); });
await page.clock.runFor(10_000);
await $(() => { said.length = 0; });
for (const status of ['S0', 'S1']) {
  await $((status) => document.querySelector('departure-list').update('b', { status }), status);
  await page.clock.runFor(5000);
}
assert.deepEqual(await $(() => said), ['To b, S0', 'To b, S1']);
// changes inside one quiet period are still read together
for (const status of ['S2', 'S3']) await $((status) => document.querySelector('departure-list').update('b', { status }), status);
await page.clock.runFor(5000);
assert.equal((await $(() => said)).at(-1), 'To b, S2. To b, S3');

await browser.close();
assert.deepEqual(errors, []);
console.log('departure-list: all checks passed');
