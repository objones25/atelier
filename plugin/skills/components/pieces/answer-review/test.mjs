// Behaviour check for answer-review. Run from the repo root: node plugin/skills/components/pieces/answer-review/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en-GB"><title>Apply</title><body></body></html>' }));
const load = async (markup, { css = [], js = [], query = '' } = {}) => {
  await page.goto('about:blank');
  await page.goto('http://piece.test/' + query);
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const c of css) await page.addStyleTag({ path: file(c) });
  for (const s of js) await page.addScriptTag({ path: file(s) });
};
const $ = (fn, arg) => page.evaluate(fn, arg);

const row = (id, label) => `<div class="answer-review__row" data-for="${id}"><dt>${label}</dt><dd class="answer-review__value">Not provided</dd><dd class="answer-review__actions"><a class="answer-review__change" href="#${id}">Change<span class="answer-review__hidden"> ${label}</span></a></dd></div>`;
const markup = `
  <p><label for="name">Name</label> <input id="name" value="Ada Okafor"></p>
  <p><label for="plot">Plot size</label> <select id="plot"><option value="">Choose</option><option value="h">Half plot</option></select></p>
  <p><label for="from">From</label> <input id="from" type="date" value="2026-03-05"></p>
  <fieldset id="tools"><legend>Tools</legend><label><input type="checkbox" checked> Water butt</label><label><input type="checkbox"> Shed</label><label><input type="checkbox" checked> Compost bin</label></fieldset>
  <p><label for="pin">PIN</label> <input id="pin" type="password" value="4821"></p>
  <dl class="answer-review" id="r">${row('name', 'name')}${row('plot', 'plot size')}${row('from', 'start date')}${row('tools', 'tools')}${row('pin', 'PIN')}
    <div class="answer-review__row"><dt>Site</dt><dd class="answer-review__value">Mill Lane</dd></div></dl>`;
await load(markup, { css: ['answer-review.css'], js: ['answer-review.js'] });
const values = () => $(() => [...document.querySelectorAll('.answer-review__value')].map((d) => d.textContent));
await $(() => { window.review = answerReview(document.getElementById('r')); });
assert.deepEqual(await values(), ['Ada Okafor', 'Not provided', '5 March 2026', 'Water butt, Compost bin', 'Entered', 'Mill Lane']);

// Change goes to the exact field; the way back returns to the same link with the new answer
await page.click('a[href="#plot"]');
assert.equal(await $(() => document.activeElement.id), 'plot');
await page.selectOption('#plot', 'h');
await page.click('.answer-review__return');
assert.equal(await $(() => document.activeElement.getAttribute('href')), '#plot');
assert.equal((await values())[1], 'Half plot');
assert.equal(await page.locator('.answer-review__return').count(), 0);

await page.click('a[href="#name"]');
await page.fill('#name', '');
await page.keyboard.press('Enter');
assert.equal(await $(() => document.activeElement.getAttribute('href')), '#name', 'Enter returns too');
assert.equal((await values())[0], 'Not provided');

await page.click('a[href="#tools"]');
assert.equal(await $(() => document.activeElement.closest('fieldset')?.id), 'tools');
await page.click('a[href="#from"]');
assert.equal(await page.locator('.answer-review__return').count(), 1, 'only one way back at a time');

// a host (step-form) can take over the journey
await $(() => { document.querySelector('.answer-review__return').remove(); document.getElementById('r').addEventListener('answer-review:change', (e) => { window.asked = e.detail.field.id; e.preventDefault(); }); });
await page.click('a[href="#pin"]');
assert.equal(await $(() => window.asked), 'pin');
assert.equal(await page.locator('.answer-review__return').count(), 0);
assert.match(await $(() => { document.querySelector('.answer-review__row').dataset.for = 'nope'; try { review.refresh(); return ''; } catch (e) { return e.message; } }), /nope/, 'a row pointing nowhere fails loudly');

// an input method's Enter commits its text and stays in the field
await load(`<input id="c" value="にほん"><dl class="answer-review" id="r">${row('c', 'city')}</dl>`, { js: ['answer-review.js'] });
await $(() => { window.review = answerReview(document.getElementById('r')); });
await page.click('a[href="#c"]');
await $(() => c.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, keyCode: 229, bubbles: true, cancelable: true })));
assert.equal(await $(() => document.activeElement.id), 'c');
// destroy() takes the way back and the click handling with it
await $(() => review.destroy());
assert.equal(await page.locator('.answer-review__return').count(), 0);
assert.equal(await $(() => !document.querySelector('.answer-review__change').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))), false, 'the link is a plain link again');

// as a flex child it keeps its width
await load(`<div style="display:flex;width:600px"><dl class="answer-review">${row('c', 'city')}</dl></div>`, { css: ['answer-review.css'] });
assert.equal(await $(() => document.querySelector('dl').getBoundingClientRect().width), 600);

await browser.close();
assert.deepEqual(errors, []);
console.log('answer-review: all checks passed');
