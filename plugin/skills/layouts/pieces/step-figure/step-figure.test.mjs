// Run: node --test plugin/skills/layouts/pieces/step-figure/step-figure.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./step-figure.js');
const s = globalThis.stepFigure;

test('steps stop at both ends and never loop', () => {
  assert.equal(s.go(0, 4, 'prev'), 0);
  assert.equal(s.go(0, 4, 'next'), 1);
  assert.equal(s.go(3, 4, 'next'), 3);
  assert.equal(s.go(1, 4, 9), 3);
  assert.equal(s.go(1, 4, -2), 0);
  assert.equal(s.go(1, 4, '2'), 2);
  assert.throws(() => s.go(1, 4, 'sideways'), TypeError);
});

test('scrolly sticks only when wide and motion is allowed', () => {
  assert.equal(s.mode({ layout: 'scrolly', width: 900, reducedMotion: false }), 'scrolly');
  assert.equal(s.mode({ layout: 'scrolly', width: 500, reducedMotion: false }), 'plain');
  assert.equal(s.mode({ layout: 'scrolly', width: 900, reducedMotion: true }), 'plain');
  assert.equal(s.mode({ layout: null, width: 320, reducedMotion: true }), 'steps');
});

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const steps = `<step-figure label="R" layout="scrolly">${[1, 2, 3].map((i) => `<section data-step="s${i}"><svg data-art viewBox="0 0 100 20" role="img" aria-label="art${i}"></svg><p>text ${i}</p></section>`).join('')}</step-figure>`;

test('in a browser: loads from a classic script in head, and print shows every step', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const served = { '/': ['text/html', `<!doctype html><title>t</title><link rel="stylesheet" href="step-figure.css"><script src="step-figure.js"></script>${steps}`], '/step-figure.js': ['text/javascript'], '/step-figure.css': ['text/css'] };
    await page.route('http://piece.test/**', (r) => {
      const path = new URL(r.request().url()).pathname, [contentType, body] = served[path];
      return r.fulfill(body ? { contentType, body } : { contentType, path: file(`.${path}`) });
    });
    await page.goto('http://piece.test/');
    assert.deepEqual(errors, []);
    assert.equal(await page.getAttribute('step-figure', 'data-mode'), 'scrolly');
    await page.emulateMedia({ media: 'print' });
    const printed = await page.locator('[data-art]').evaluateAll((arts) => arts.map((a) => [getComputedStyle(a).visibility, getComputedStyle(a).opacity, Math.round(a.getBoundingClientRect().top)]));
    assert.deepEqual(printed.map((p) => p.slice(0, 2)), Array(3).fill(['visible', '1']));
    assert.equal(new Set(printed.map((p) => p[2])).size, 3, 'one under another, not stacked');
    assert.equal(await page.locator('.step-figure__stage').evaluate((s) => getComputedStyle(s).position), 'static');
  } finally { await browser.close(); }
});
