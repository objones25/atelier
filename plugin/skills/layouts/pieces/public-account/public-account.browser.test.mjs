// Run: node --test plugin/skills/layouts/pieces/public-account/public-account.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = new URL('../../../../', import.meta.url);
const MIME = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript' };
let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

/* the real page, with its data changed on the way in */
async function open(change) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'x') return route.abort();
    const ext = url.pathname.split('.').pop();
    let body = readFileSync(new URL(`.${url.pathname}`, ROOT), 'utf8');
    if (change && url.pathname.endsWith('demo.html')) {
      body = body.replace(/(<script type="application\/json"[^>]*>)([\s\S]*?)(<\/script>)/, (_, a, json, c) => { const d = JSON.parse(json); change(d); return a + JSON.stringify(d) + c; });
    }
    return route.fulfill({ body, contentType: MIME[ext] });
  });
  await page.goto('http://x/skills/layouts/pieces/public-account/demo.html');
  await page.waitForSelector('#answer .viz__finding');
  return page;
}
const read = (page) => page.evaluate(() => ({
  answer: document.getElementById('answer').innerText.replace(/\u00a0/g, ' '),
  written: [...document.querySelectorAll('[data-written-for]')].map((e) => e.checkVisibility()),
  unwritten: document.getElementById('unwritten').checkVisibility(),
  slots: ['pace', 'districts', 'forecasts'].map((id) => (document.querySelector(`#${id} figure`) ? 'drawn' : document.getElementById(id).textContent)),
}));

test('the page\'s own data shows the commentary, and the top line follows a changed finding', async () => {
  const page = await open();
  const got = await read(page);
  assert.deepEqual([got.written, got.unwritten, got.slots], [[true, true, true, true], false, ['drawn', 'drawn', 'drawn']]);
  await page.evaluate(() => { const f = document.querySelector('#districts figure'); f.finding = { state: 'act', text: 'A new finding.' }; f.append(document.createElement('i')); });
  assert.match((await read(page)).answer, /Act A new finding\./);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('another target hides the commentary, says so, and keeps the figures and the computed line', async () => {
  const page = await open((d) => { d.promise.target = { t: '2028-09', value: 80 }; });
  const got = await read(page);
  assert.deepEqual([got.written, got.unwritten, got.slots], [[false, false, false, false], true, ['drawn', 'drawn', 'drawn']]);
  assert.match(got.answer, /short of the promised 80%/);
  await page.close();
});

test('a district missing the quarter the pace started from leaves a whole page that names it', async () => {
  const page = await open((d) => { d.districts[9].quarters[1] = null; });
  const got = await read(page);
  assert.deepEqual([page.errors, got.slots], [[], ['drawn', 'drawn', 'drawn']]);
  assert.match(got.answer, /No figures from Stennet Isle for July to September 2024/);
  assert.deepEqual([got.written, got.unwritten], [[false, false, false, false], true], 'sentences written from complete figures');
  await page.close();
});

test('a figure that cannot be drawn says so, the others are drawn, and nothing reads as all clear', async () => {
  const page = await open((d) => { d.districts[9].quarters = d.quarters.map(() => null); });
  const got = await read(page);
  assert.match(got.slots[0], /can't be drawn/);
  assert.equal(got.slots[1], 'drawn');
  assert.match(got.answer, /Stennet Isle/);
  assert.doesNotMatch(got.answer, /Nothing needs you|is met/);
  await page.close();
});
