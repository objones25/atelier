// The shapes the atlas shows for its creatures until their portraits are drawn: each portrait, small, dark and
// lit from behind. Run after a creature's geometry, pose or helmet changes.
//   node scripts/atlas-silhouettes.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openStudio, creatureNames, PLUGIN } from './creature-stills.mjs';

const SIDE_px = 96;

// What a creature's silhouette is drawn from: its own file and the shared geometry.
export const sourceHash = (id) => ['assets/creature-geom.js', `pieces/${id}/${id}.js`]
  .reduce((h, f) => h.update(readFileSync(new URL(`../plugin/skills/creatures/${f}`, import.meta.url))), createHash('sha256'))
  .digest('hex').slice(0, 12);

async function generate() {
  const studio = await openStudio({ gpu: true });
  const page = await studio.browser.newPage();
  const server = await studio.mount('creature-orca', 'paper'); // only for its address
  const base = new URL('/gallery/atlas.html', server.page.url()).href;
  await server.close();
  await page.goto(base, { waitUntil: 'load' });
  const shapes = await page.evaluate(async ([ids, side]) => {
    const { makePortraits } = await import('./portraits.js');
    const shapes = {};
    await makePortraits({
      ids, theme: () => 'paper', source: (frame, id) => { frame.src = `../skills/creatures/pieces/${id}/demo.html?bare&theme=paper`; },
      show: (id, picture) => {
        const flat = (fill, cut) => { // the portrait's shape in one colour, less itself shifted by `cut`
          const c = Object.assign(document.createElement('canvas'), { width: side, height: side }), g = c.getContext('2d');
          g.imageSmoothingQuality = 'high';
          g.drawImage(picture, 0, 0, side, side);
          if (cut) { g.globalCompositeOperation = 'destination-out'; g.drawImage(picture, -cut, -cut, side, side); }
          g.globalCompositeOperation = 'source-in';
          g.fillStyle = fill;
          g.fillRect(0, 0, side, side);
          return c;
        };
        /* backlit: a dim body, and the black hole's warm light along the edges that face it */
        const small = flat('rgba(84,128,160,.36)'), g = small.getContext('2d');
        g.globalCompositeOperation = 'source-over'; // flat() left it at source-in
        g.drawImage(flat('rgba(255,200,155,.72)', 1.5), 0, 0);
        shapes[id] = small.toDataURL();
      },
      clear() {}, done() {},
    })(true);
    return shapes;
  }, [creatureNames(PLUGIN), SIDE_px]);
  await studio.close();
  writeFileSync(fileURLToPath(new URL('../plugin/gallery/silhouettes.js', import.meta.url)),
    `// Generated from the creatures\' portraits by the repo\'s silhouette tool: do not edit.\n// SOURCES is what each was drawn from, so a test can tell when one is out of date.\nexport const SOURCES = {\n${creatureNames(PLUGIN).map((id) => `  '${id}': '${sourceHash(id)}',\n`).join('')}};\nexport const SILHOUETTES = {\n${Object.entries(shapes).map(([id, data]) => `  '${id}': '${data}',\n`).join('')}};\n`);
  console.log(`${Object.keys(shapes).length} silhouettes`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await generate();
