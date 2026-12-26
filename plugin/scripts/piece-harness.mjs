// Shared setup for a piece's test.mjs: a blank page with tokens.css and the piece's own files.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const TOKENS = fileURLToPath(new URL('../skills/foundations/assets/tokens.css', import.meta.url));

export async function harness(testUrl, files) {
  const browser = await chromium.launch();
  const errors = [];
  return {
    async open(markup, options = {}) {
      const page = await browser.newPage(options);
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>t</title><body style="margin:0">${markup}`);
      await page.addStyleTag({ path: TOKENS });
      for (const f of files) {
        const path = fileURLToPath(new URL(f, testUrl));
        await (f.endsWith('.css') ? page.addStyleTag({ path }) : page.addScriptTag({ path }));
      }
      return page;
    },
    async done(name) {
      await browser.close();
      assert.deepEqual(errors, []);
      console.log(`${name}: all checks passed`);
    },
  };
}
