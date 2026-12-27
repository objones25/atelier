// Checks the evidence behind research/transitions.md: node scripts/check-transitions.mjs <folder of strips>
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
const strips = process.argv[2];
if (!strips) throw new Error('usage: check-transitions.mjs <folder of strips>');
const rows = [...readFileSync(new URL('../research/transitions.md', import.meta.url), 'utf8').matchAll(/^\| `((?:pf|ui|ed)-[\w-]+)` \| (https:\S+) \|/gm)].map(([, id, url]) => ({ id, url }));
// shared hosts give each author a subdomain, so there the site is three labels
const site = (url) => { const h = new URL(url).hostname.split('.'); return h.slice(/^(workers|pages|netlify)$/.test(h.at(-2)) ? -3 : -2).join('.'); };
const count = {}; for (const r of rows) count[site(r.url)] = (count[site(r.url)] ?? 0) + 1;
const missing = rows.filter((r) => { const f = join(strips, r.id + '.png'); return !existsSync(f) || statSync(f).size < 5000; });
const checks = [
  [`${rows.length} transitions (need 20)`, rows.length >= 20 && new Set(rows.map((r) => r.id)).size === rows.length],
  [`${Object.keys(count).length} sites (need 12)`, Object.keys(count).length >= 12],
  [`most from one site: ${Math.max(...Object.values(count))} (limit 3)`, Math.max(...Object.values(count)) <= 3],
  [`strips missing: ${missing.map((r) => r.id).join(', ') || 'none'}`, !missing.length],
];
for (const [text, ok] of checks) console.log(ok ? 'ok  ' : 'FAIL', text);
process.exitCode = checks.every(([, ok]) => ok) ? 0 : 1;
