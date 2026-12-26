import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { inspect, inspectLoaded } from './qa-inspect.mjs';
import { readFileSync, readdirSync } from 'node:fs';

const overlaps = async (background) => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<body style="margin:0;font:16px serif">
      <p style="margin:0">text underneath</p>
      <span style="position:absolute;top:0;left:0;background:${background}">text on top</span>`);
    return (await page.evaluate(inspect)).filter((f) => f.kind === 'overlap').length;
  } finally {
    await browser.close();
  }
};

// forced colours compute see-through backgrounds other than rgba(0, 0, 0, 0)
for (const clear of ['transparent', 'rgba(255, 255, 255, 0)', 'oklab(0.5 0 0 / 0)']) {
  test(`positioned text on a ${clear} background still counts as overlapping`, async () => {
    assert.equal(await overlaps(clear), 1);
  });
}

test('positioned text on an opaque layer covers on purpose', async () => {
  assert.equal(await overlaps('rgb(255, 255, 255)'), 0);
});

// gallery.css styles the dashboard's `.atlas` panel link as a full-cover overlay; those rules must stay
// scoped to the dashboard (body.dash), and the atlas page must not be a dashboard
test('dashboard panel rules do not reach the links of the atlas page', () => {
  const gallery = new URL('../plugin/gallery/', import.meta.url);
  const page = readFileSync(new URL('atlas.html', gallery), 'utf8').match(/<body class="([^"]*)"/)[1].split(/\s+/);
  const css = readFileSync(new URL('gallery.css', gallery), 'utf8');
  const atlasRules = css.split('\n').filter((l) => /\.atlas[\w-]*\b[^{]*\{/.test(l)).map((l) => l.slice(0, l.indexOf('{')));
  assert.ok(atlasRules.length, 'gallery.css still has its atlas panel rules');
  for (const sel of atlasRules) for (const part of sel.split(',').filter((s) => s.includes('.atlas'))) assert.match(part.trim(), /^\.dash\s/, `unscoped: ${part.trim()}`);
  assert.ok(!page.includes('dash'), 'the atlas page must not carry the dashboard body class');
});

// text that appears after the settle starts its face loading just as the page is inspected
test('a face still on its way is not a fallback; one that never arrives is', async () => {
  const dir = new URL('../node_modules/playwright-core/lib/vite/traceViewer/', import.meta.url);
  const ttf = readFileSync(new URL(readdirSync(dir).find((f) => f.endsWith('.ttf')), dir));
  const browser = await chromium.launch();
  const fonts = async (answer) => {
    const page = await browser.newPage();
    await page.route('http://qa.test/**', async (r) => (r.request().url().endsWith('.ttf') ? answer(r)
      : r.fulfill({ contentType: 'text/html', body: '<!doctype html><style>@font-face { font-family: Late; src: url(late.ttf) }</style><p style="font-family: Late">1</p>' })));
    await page.goto('http://qa.test/', { waitUntil: 'commit' });
    await page.waitForSelector('p', { state: 'attached' });
    return (await inspectLoaded(page)).filter((f) => f.kind === 'font').length;
  };
  try {
    assert.equal(await fonts((r) => setTimeout(() => r.fulfill({ contentType: 'font/ttf', body: ttf }), 500)), 0);
    assert.equal(await fonts((r) => r.abort()), 1);
  } finally {
    await browser.close();
  }
});
