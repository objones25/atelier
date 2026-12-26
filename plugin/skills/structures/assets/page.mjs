// Test helper: a blank page holding one structures piece, in Chromium.
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const at = (p) => fileURLToPath(new URL(p, import.meta.url));

export async function open(piece, html, context = {}) {
  const browser = await chromium.launch();
  const page = await (await browser.newContext(context)).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setContent(`<body style="width:640px">${html}`);
  await page.addStyleTag({ path: at('../../foundations/assets/tokens.css') });
  await page.addStyleTag({ path: at(`../pieces/${piece}/${piece}.css`) });
  for (const f of ['../../foundations/assets/atelier.js', 'facade.js', `../pieces/${piece}/${piece}.js`]) await page.addScriptTag({ path: at(f) });
  return { browser, page, errors };
}
