// Behaviour check for the kit in a real browser. Run from the repo root: node plugin/skills/layouts/test.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 420 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(new URL('./pieces/docs-page/demo.html?bare', import.meta.url).href);
const current = () => page.evaluate(() => [...document.querySelectorAll('.docs-page__toc [aria-current="location"]')].map((a) => a.hash).join());
const at = async (y) => { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(200); return current(); };
const top = (id) => page.evaluate((id) => document.getElementById(id).getBoundingClientRect().top + scrollY, id);

assert.equal(await at(0), '#start', 'before any heading is reached, the first one');
assert.equal(await at(await top('steps') - 20), '#steps');
assert.equal(await at(1e6), '#stop', 'the end of the page marks the last section');
assert.equal(await at(await top('start') - 20), '#start', 'and it follows back up');

await page.goto(new URL('./pieces/settings-page/demo.html?bare', import.meta.url).href);
assert.equal(await page.isChecked('#second'), true);
await page.getByText('Require a second editor').click();
assert.equal(await page.isChecked('#second'), false, 'the caption is part of the checkbox');

await page.goto(new URL('./pieces/long-read/demo.html?bare', import.meta.url).href);
assert.equal(await page.evaluate(() => [...document.querySelectorAll('.long-read sup')].map((s) => getComputedStyle(s).lineHeight).join()), '0px,0px', 'markers do not open up the lines');
await page.click('#ref1');
assert.match(await page.textContent('.footnote-pop:popover-open'), /on-board log/);
assert.doesNotMatch(await page.textContent('.footnote-pop:popover-open'), /↩/);

await browser.close();
assert.deepEqual(errors, []);
console.log('layouts: all behaviour checks passed');
