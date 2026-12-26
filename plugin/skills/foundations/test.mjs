// Offline check: a demo opened with no network logs no errors. Run from the repo root: node plugin/skills/foundations/test.mjs
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { chromium } from 'playwright';

const ROOT = new URL('../..', import.meta.url).pathname;
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const browser = await chromium.launch();
const context = await browser.newContext();
/* local files are served from disk; everything else behaves as with the cable pulled */
await context.route('**/*', (route) => {
  const url = new URL(route.request().url());
  if (url.hostname !== 'piece.test') return route.abort('internetdisconnected');
  const path = join(ROOT, url.pathname);
  if (!existsSync(path) || statSync(path).isDirectory()) return route.fulfill({ status: 204 });
  return route.fulfill({ contentType: MIME[extname(path)], body: readFileSync(path) });
});
await context.addInitScript(() => Object.defineProperty(navigator, 'onLine', { get: () => false }));
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(`${m.text()} ${m.location().url}`));
await page.goto('http://piece.test/skills/foundations/pieces/theme-forge/demo.html', { waitUntil: 'load' });
await page.waitForTimeout(500);
await page.fill('[name=seedtext]', 'tide gauge');
await page.waitForTimeout(300);
assert.ok(await page.textContent('.forge__css'), 'the forge still works');
await browser.close();
assert.deepEqual(errors, []);
console.log('foundations: offline check passed');
