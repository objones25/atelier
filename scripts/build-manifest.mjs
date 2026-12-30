// Writes plugin/gallery/manifest.json from plugin/skills/*/SKILL.md and pieces/*/README.md. Run: npm run manifest
import { readFileSync, readdirSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { displayName } from './atlas-data.mjs';

const ROOT = fileURLToPath(new URL('../plugin/', import.meta.url));
const dirs = (p) => existsSync(p) ? readdirSync(p).filter((d) => statSync(join(p, d)).isDirectory()).sort() : [];
const ORDER = ['foundations', 'motion', 'materials', 'fields', 'dataviz', 'instruments', 'components', 'layouts', 'type', 'networks', 'structures', 'creatures', 'evidence', 'vehicles', 'craft', 'scifi', 'nature'];

const kits = dirs(join(ROOT, 'skills'))
  .filter((kit) => kit !== 'atelier') // the router, not a kit
  .filter((kit) => existsSync(join(ROOT, 'skills', kit, 'SKILL.md')) || (console.warn(`skipped ${kit}: no SKILL.md (check.mjs fails it)`), false))
  .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99))
  .map((kit) => {
    const k = ORDER.includes(kit) ? ORDER.indexOf(kit) : ORDER.length;
    const md = readFileSync(join(ROOT, 'skills', kit, 'SKILL.md'), 'utf8');
    const description = md.match(/^description:\s*(.+)$/m)?.[1].trim() ?? '';
    const pieces = dirs(join(ROOT, 'skills', kit, 'pieces')).map((name, i) => {
      const dir = join(ROOT, 'skills', kit, 'pieces', name);
      const readme = existsSync(join(dir, 'README.md')) ? readFileSync(join(dir, 'README.md'), 'utf8') : '';
      const title = displayName(readme, name);
      const summary = readme.split(/\n\n+/).find((p) => p.trim() && !p.startsWith('#'))?.replace(/\s+/g, ' ').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*?([^*]+)\*\*?/g, '$1').trim() ?? '';
      const files = readdirSync(dir);
      return {
        id: `${String.fromCharCode(65 + k)}-${String(i + 1).padStart(2, '0')}`,
        name, title, summary: summary.length > 260 ? summary.slice(0, 257).replace(/\s+\S*$/, '') + '…' : summary,
        demo: `skills/${kit}/pieces/${name}/demo.html`,
        readme: `skills/${kit}/pieces/${name}/README.md`,
        files: files.filter((f) => /\.(css|js)$/.test(f) && !/\.v\d+\./.test(f)),
        versions: files.filter((f) => /\.v\d+\./.test(f)).length,
      };
    });
    return { kit, letter: String.fromCharCode(65 + k), title: kit, description, pieces };
  });

writeFileSync(join(ROOT, 'gallery', 'manifest.json'), JSON.stringify({ kits }, null, 2));
console.log(`manifest: ${kits.length} kits, ${kits.reduce((n, k) => n + k.pieces.length, 0)} pieces`);
