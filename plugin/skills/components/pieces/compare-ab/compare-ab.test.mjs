// Run: node --test plugin/skills/components/pieces/compare-ab/compare-ab.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./compare-ab.js');
const { diff } = globalThis.compareAb;
const here = (f) => fileURLToPath(new URL(f, import.meta.url));

test('diff lists only what differs, in the form order', () => {
  assert.deepEqual(diff({ a: '1', b: true, c: ['x'] }, { a: '2', b: true, c: ['x'] }), [{ name: 'a', a: '1', b: '2' }]);
  assert.deepEqual(diff({ c: ['x'] }, { c: ['x', 'y'] }), [{ name: 'c', a: ['x'], b: ['x', 'y'] }]);
  assert.deepEqual(diff({ a: '1' }, { a: '1' }), []);
});

let browser, page;
const errors = [];
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
});
after(() => browser.close());

const load = async () => {
  await page.goto('about:blank'); // a fresh registry
  await page.setContent(`<compare-ab label="Alert rule"><form>
    <label for="p99">p99 limit</label><input id="p99" name="p99" type="number" value="250" data-unit="ms">
    <label for="who">Page</label><select id="who" name="who"><option value="d" selected>On-call</option><option value="t">Team channel</option></select>
    <label><input type="checkbox" name="night" checked> Page at night</label>
    <output name="total">computed</output>
    <fieldset><legend>Severity</legend><label><input type="radio" name="sev" value="1" checked> One</label><label><input type="radio" name="sev" value="2"> Two</label></fieldset>
  </form></compare-ab>`);
  await page.addScriptTag({ path: here('compare-ab.js') });
};
const $ = (fn) => page.evaluate(fn);
const rows = () => $(() => [...document.querySelectorAll('.compare-ab__diff > div')].map((d) => d.textContent));

test('A and B keep their own values, the list says what differs, and copy and reset work', async () => {
  await load();
  assert.deepEqual(await rows(), []);
  await page.getByRole('radio', { name: 'B', exact: true }).check();
  await page.fill('#p99', '400');
  await page.selectOption('#who', 't');
  await page.uncheck('[name="night"]');
  await page.check('[value="2"]');
  assert.deepEqual(await rows(), ['p99 limitA 250 msB 400 ms', 'PageA On-callB Team channel', 'Page at nightA onB off', 'SeverityA OneB Two']);
  await page.getByRole('radio', { name: 'A', exact: true }).check();
  assert.equal(await page.inputValue('#p99'), '250');
  assert.equal(await page.isChecked('[name="night"]'), true);
  await page.getByRole('button', { name: 'Copy A to B' }).click();
  assert.deepEqual(await rows(), []);
  await page.getByRole('radio', { name: 'B', exact: true }).check();
  await page.fill('#p99', '900');
  await page.getByRole('button', { name: 'Reset B' }).click();
  assert.equal(await page.inputValue('#p99'), '250');
  assert.deepEqual(await rows(), []);
});

test('restoring fires input on what changed, set() fills a side, and unknown names throw', async () => {
  await load();
  const seen = await $(() => {
    const el = document.querySelector('compare-ab');
    const names = [];
    el.addEventListener('input', (e) => names.push(e.target.name));
    el.set('b', { p99: '400' });
    el.use('b');
    return names;
  });
  assert.equal(await $(() => "total" in document.querySelector('compare-ab').get('a')), false, 'a computed output is not a setting');
  assert.deepEqual(seen, ['p99']);
  assert.deepEqual(await rows(), ['p99 limitA 250 msB 400 ms']);
  await assert.rejects($(() => document.querySelector('compare-ab').set('b', { nope: 1 })), /no field "nope"/);
  await assert.rejects($(() => document.querySelector('compare-ab').use('c')), /"a" or "b"/);
  assert.deepEqual(errors, []);
});

test('set() with a number equal to the field is not a difference', async () => {
  await load();
  assert.deepEqual(await $(() => { const el = document.querySelector('compare-ab'); el.set('b', { p99: 250, sev: 1, night: true }); return el.differences; }), []);
});

test('reset() leaves password fields alone', async () => {
  await load();
  assert.equal(await $(() => {
    document.body.innerHTML = '<compare-ab><form><input type="password" name="pw"><input name="t" value="d"></form></compare-ab>';
    const pw = document.querySelector('[name="pw"]');
    pw.value = 'secret';
    document.querySelector('compare-ab').reset();
    return pw.value;
  }), 'secret');
});
