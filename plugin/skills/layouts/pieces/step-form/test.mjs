// Behaviour check for step-form. Run from the repo root: node plugin/skills/layouts/pieces/step-form/test.mjs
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

const D = '../../../components/pieces/';
const step = (id, question, attrs) => `<section class="step-form__step" id="s-${id}"><h2 class="step-form__question"><label class="form-check__label" for="${id}">${question}</label></h2><div class="form-check__field"><input class="form-check__control" id="${id}" name="${id}" ${attrs}></div></section>`;
const row = (id) => `<div class="answer-review__row" data-for="${id}"><dt>${id}</dt><dd class="answer-review__value"></dd><dd class="answer-review__actions"><a class="answer-review__change" href="#${id}">Change<span class="answer-review__hidden"> ${id}</span></a></dd></div>`;
const markup = (method = 'post') => `<form class="step-form" method="${method}" action="/sent">
  ${step('name', 'What is your name?', 'required data-msg-required="Enter your name"')}
  ${step('beds', 'How many beds do you want?', 'type="number" min="1" max="4" required data-msg-required="Enter a number of beds"')}
  <section class="step-form__step" id="s-check" data-review hidden><h2 class="step-form__question">Check your answers</h2><dl class="answer-review">${row('name')}${row('beds')}</dl></section><div class="step-form__send"><button class="form-check__submit" type="submit">Send application</button></div></form>`;
const files = { css: [D + 'form-check/form-check.css', D + 'answer-review/answer-review.css', 'step-form.css'], js: [D + 'form-check/form-check.js', D + 'answer-review/answer-review.js', 'step-form.js'] };
const boot = () => $(() => {
  window.sent = [];
  window.steps = stepForm(document.querySelector('form'), { rules: { name: (v) => (v === 'x' ? 'Enter your full name' : '') } });
  document.querySelector('form').addEventListener('submit', (e) => { if (!e.defaultPrevented) { e.preventDefault(); sent.push(Object.fromEntries(new FormData(e.target))); } });
});
const shown = () => $(() => [...document.querySelectorAll('.step-form__step')].filter((s) => s.checkVisibility()).map((s) => s.id));
const focused = () => $(() => document.activeElement.textContent.trim() || document.activeElement.id);
const count = () => page.textContent('.step-form__count');

// without script every question is there and the one button sends the form
await load(markup(), { css: files.css });
assert.deepEqual(await shown(), ['s-name', 's-beds']);
assert.equal(await page.locator('button[type="submit"]:visible').count(), 1);

await load(markup(), files);
await boot();
assert.deepEqual(await shown(), ['s-name']);
assert.equal(await count(), 'Step 1 of 3');
assert.equal(await page.locator('.step-form__back').isVisible(), false);

// an empty step: summary on top with focus, link to the field, title says Error
await page.click('#s-name .step-form__continue');
assert.deepEqual(await shown(), ['s-name']);
assert.equal(await $(() => document.activeElement.className), 'form-check__summary');
assert.equal(await $(() => document.querySelector('#s-name').firstElementChild.className), 'form-check__summary');
assert.equal(await page.textContent('.form-check__summary a'), 'Enter your name', 'the summary repeats the field message exactly');
assert.match(await page.title(), /^Error: /);
await page.click('.form-check__summary a');
assert.equal(await $(() => document.activeElement.id), 'name');

// Enter continues
await page.fill('#name', 'x');
await page.keyboard.press('Enter');
assert.deepEqual(await shown(), ['s-name']);
assert.equal(await page.textContent('.form-check__summary a'), 'Enter your full name');
await page.fill('#name', 'Ada Okafor');
await page.keyboard.press('Enter');
assert.deepEqual(await shown(), ['s-beds']);
assert.equal(await count(), 'Step 2 of 3');
assert.equal(await $(() => location.hash), '#s-beds');
assert.equal(await focused(), 'How many beds do you want?');
assert.equal(await page.title(), 'Step 2 of 3: How many beds do you want? · Apply');

// browser Back keeps the answer
await page.goBack();
assert.deepEqual(await shown(), ['s-name']);
assert.equal(await page.inputValue('#name'), 'Ada Okafor');
await page.goForward();
await page.click('.step-form__back');
assert.deepEqual(await shown(), ['s-name']);
await page.click('#s-name .step-form__continue');
await page.fill('#beds', '2');
await page.click('#s-beds .step-form__continue');
assert.deepEqual(await shown(), ['s-check']);
assert.deepEqual(await page.locator('.answer-review__value').allTextContents(), ['Ada Okafor', '2']);

// Change goes to that question and comes straight back to the same link
await page.click('.answer-review a[href="#name"]');
assert.deepEqual(await shown(), ['s-name']);
assert.equal(await $(() => document.activeElement.id), 'name');
await page.fill('#name', 'Ada O. Okafor');
await page.keyboard.press('Enter');
assert.deepEqual(await shown(), ['s-check']);
assert.equal(await $(() => document.activeElement.getAttribute('href')), '#name');
assert.equal((await page.locator('.answer-review__value').allTextContents())[0], 'Ada O. Okafor');

await page.click('.step-form__send button');
assert.deepEqual(await $(() => sent), [{ name: 'Ada O. Okafor', beds: '2' }]);

// a later step in the URL cannot skip an unanswered question
await load(markup(), { ...files, query: '#s-check' });
await boot();
assert.deepEqual(await shown(), ['s-name']);
assert.equal(await page.locator('.form-check__summary').first().isVisible(), false, 'and it is not scolded for that');

// a GET form reads its answers back from the URL
await load(markup('get'), { ...files, query: '?name=Ada&beds=3#s-check' });
await boot();
assert.deepEqual(await shown(), ['s-check']);
assert.deepEqual(await page.locator('.answer-review__value').allTextContents(), ['Ada', '3']);

// radio and checkbox groups are questions too
const radio = (v) => `<label><input type="radio" name="size" value="${v}">${v}</label>`;
const box = (v) => `<label><input type="checkbox" name="tools" value="${v}">${v}</label>`;
const grouped = (method = 'post') => `<form class="step-form" method="${method}" action="/sent">
  <section class="step-form__step" id="s-size"><h2 class="step-form__question">Size</h2><fieldset class="form-check__group" id="size" data-required data-msg-required="Pick a size"><legend>Size</legend>${radio('half')}${radio('full')}</fieldset></section>
  <section class="step-form__step" id="s-tools"><h2 class="step-form__question">Tools</h2><fieldset class="form-check__group" id="tools"><legend>Tools</legend>${box('butt')}${box('shed')}${box('bin')}</fieldset></section>
  <section class="step-form__step" id="s-news"><h2 class="step-form__question">News</h2><div class="form-check__field"><label for="news">News</label><input class="form-check__control" type="checkbox" id="news" name="news"></div></section>
  <section class="step-form__step" id="s-check" data-review hidden><h2 class="step-form__question">Check</h2><dl class="answer-review">${row('size')}${row('tools')}${row('news')}</dl></section><div class="step-form__send"><button type="submit">Send</button></div></form>`;
const bootGroups = () => $(() => {
  window.sent = [];
  window.steps = stepForm(document.querySelector('form'), { rules: { tools: (v) => (v.includes('shed') ? 'No sheds' : '') } });
  document.querySelector('form').addEventListener('submit', (e) => { if (!e.defaultPrevented) { e.preventDefault(); sent.push([...new FormData(e.target)]); } });
});

await load(grouped(), { ...files, query: '#s-check' });
await bootGroups();
assert.deepEqual(await shown(), ['s-size'], 'a required group cannot be skipped');
await page.click('#s-size .step-form__continue');
assert.equal(await page.textContent('.form-check__summary a'), 'Pick a size');
await page.check('[value="full"]');
await page.click('#s-size .step-form__continue');
await page.check('[value="shed"]');
await page.click('#s-tools .step-form__continue');
assert.deepEqual(await shown(), ['s-tools'], 'a rule for a group applies');
await page.uncheck('[value="shed"]');
await page.click('#s-tools .step-form__continue');
await page.click('#s-news .step-form__continue');
await page.click('a[href="#size"]');
assert.equal(await $(() => document.activeElement.value), 'full', 'Change focuses the chosen radio');

// a GET form ticks its boxes again
await load(grouped('get'), { ...files, query: '?size=full&tools=butt&tools=bin&news=on#s-check' });
await bootGroups();
assert.deepEqual(await page.locator('.answer-review__value').allTextContents(), ['full', 'butt, bin', 'Yes']);

// destroy then init leaves one set of listeners
await load(grouped('get'), { ...files, query: '?size=full#s-check' });
await bootGroups();
await $(() => steps.destroy());
await bootGroups();
const depth = await $(() => history.length);
await page.click('a[href="#size"]');
assert.equal(await $(() => history.length) - depth, 1, 'one history entry for one Change click');

await browser.close();
assert.deepEqual(errors, []);
console.log('step-form: all checks passed');
