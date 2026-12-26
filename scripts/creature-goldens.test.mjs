// The reduced-motion still of every creature in paper and nocturne, against the one in creature-goldens/.
//   node --test scripts/creature-goldens.test.mjs      (npm run goldens)
//   node scripts/creature-goldens.test.mjs --update    after a change that is meant to be seen
// CREATURE_ROOT=<plugin dir> renders a copy of the plugin in place of plugin/.
import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStudio, creatureNames, PLUGIN } from './creature-stills.mjs';
import { countDiff } from './creature-pixels.mjs';

/* a pixel differs when one channel is more than LEVEL of 255 away; a still fails with more than PIXELS_MAX such pixels */
const LEVEL = 32, PIXELS_MAX = 8;
const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const GOLDENS = at('creature-goldens'), FAILED = at('../review/goldens-failed');
const UPDATE = process.argv.includes('--update');
const ROOT = resolve(process.env.CREATURE_ROOT ?? PLUGIN);

describe('creature stills', () => {
  let studio, page;
  before(async () => {
    studio = await openStudio({ root: ROOT }); /* software drawing: the same pixels every run */
    page = await studio.browser.newPage();
    mkdirSync(GOLDENS, { recursive: true });
  });
  after(() => studio.close());

  const differing = (a, b) => page.evaluate(async ([count, a, b, level]) => {
    const pixels = async (data) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const g = new OffscreenCanvas(image.width, image.height).getContext('2d');
      g.drawImage(image, 0, 0);
      return { w: image.width, h: image.height, data: g.getImageData(0, 0, image.width, image.height).data };
    };
    const x = await pixels(a), y = await pixels(b);
    if (x.w !== y.w || x.h !== y.h) return `size changed from ${x.w}x${x.h} to ${y.w}x${y.h}`;
    return new Function(`return ${count}`)()(x.data, y.data, level);
  }, [countDiff.toString(), a.toString('base64'), b.toString('base64'), LEVEL]);

  for (const name of creatureNames(ROOT)) for (const theme of ['paper', 'nocturne']) {
    test(`${name} in ${theme}`, async () => {
      const golden = join(GOLDENS, `${name}-${theme}.png`);
      const still = await studio.mount(name, theme, { reduced: true });
      const now = await still.shot();
      await still.close();
      if (UPDATE) return writeFileSync(golden, now);
      assert.ok(existsSync(golden), `no golden for ${name} in ${theme}: run with --update`);
      const n = await differing(readFileSync(golden), now);
      if (typeof n === 'number' && n <= PIXELS_MAX) return;
      mkdirSync(FAILED, { recursive: true });
      const got = join(FAILED, `${name}-${theme}.png`);
      writeFileSync(got, now);
      assert.fail(`${name} in ${theme}: ${typeof n === 'number' ? `${n} pixels differ (limit ${PIXELS_MAX}, level ${LEVEL})` : n}; drawn now: ${got}`);
    });
  }
});
