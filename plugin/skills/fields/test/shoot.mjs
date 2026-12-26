// Screenshots every field demo in every theme into the folder given as argv[2].
import { chromium } from 'playwright';
const root = new URL('../../../', import.meta.url);
const out = process.argv[2];
const pieces = process.argv[3]?.split(',') ?? ['contour', 'flow', 'dots', 'engrave', 'rain', 'tide', 'stripes', 'units'];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1100, height: 720 } });
page.on('pageerror', (e) => console.log('ERR', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text()));
for (const p of pieces) {
  for (const theme of ['paper', 'phosphor', 'blueprint', 'riso', 'swiss', 'nocturne', 'eink', 'museum', 'almanac', 'kinari', 'broadsheet', 'brutalist', 'fineliner', 'maison', 'crayon', 'affiche']) {
    await page.goto(new URL(`skills/fields/pieces/field-${p}/demo.html?theme=${theme}&bare`, root).href, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${p}--${theme}.png`, fullPage: true });
    if (theme === 'paper') {
      await page.setViewportSize({ width: 390, height: 800 });
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${out}/${p}--390.png`, fullPage: true });
      await page.setViewportSize({ width: 1100, height: 720 });
    }
  }
}
await browser.close();
