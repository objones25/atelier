// Grades eval outputs: node scripts/grade-eval.mjs <dir with run folders, each holding index.html>
// Per run: axe contrast + serious/critical counts, console errors, running animations with and without reduced motion.
import { chromium } from 'playwright';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.argv[2];
if (!root || !existsSync(root)) { console.error('usage: node scripts/grade-eval.mjs <eval dir>'); process.exit(2); }
const axe = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const browser = await chromium.launch();
const rows = [];
for (const run of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const file = join(root, run, 'index.html');
  if (!existsSync(file)) { rows.push({ run, error: 'no index.html' }); continue; }
  const row = { run };
  for (const motion of ['no-preference', 'reduce']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: motion });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(pathToFileURL(resolve(file)).href, { waitUntil: 'load', timeout: 20000 });
    await page.waitForTimeout(1500);
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    if (motion === 'no-preference') {
      await page.addScriptTag({ content: axe });
      const v = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag22aa'] })).violations);
      row.contrast = v.filter((x) => x.id === 'color-contrast').reduce((n, x) => n + x.nodes.length, 0);
      row.serious = v.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => x.id).join(' ') || '-';
      row.anim = running;
      row.errors = errors.length;
    } else row.animReduced = running;
    await page.close();
  }
  rows.push(row);
}
await browser.close();
console.table(rows);
