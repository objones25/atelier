// Check every [data-theme="..."] block in a CSS file against atelier's 23 WCAG 2 contrast pairs.
// Colors may be oklch(L% C H), #rgb, #rrggbb or rgb(r g b). Blocks that set none of the colors are skipped.
// Exits 1 on a failing pair, else 2 on a token it cannot read or find.
// node check-theme.mjs themes/brand.css
import { readFileSync } from 'node:fs';
import { PAIRS, luminance } from '../skills/foundations/pieces/theme-forge/forge.js';

const file = process.argv[2];
if (!file) { console.error('usage: node check-theme.mjs <theme.css>'); process.exit(2); }

class Unreadable extends Error {}

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
function lum(value, where) {
  let m;
  if ((m = value.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/))) return luminance([m[2] ? m[1] / 100 : +m[1], +m[3], +m[4]]);
  if ((m = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i))) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
    const [r, g, b] = [0, 2, 4].map((i) => toLinear(parseInt(h.slice(i, i + 2), 16) / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  if ((m = value.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/))) {
    const [r, g, b] = [m[1], m[2], m[3]].map((x) => toLinear(x / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  throw new Unreadable(`${where} is "${value}"; write it as oklch(), hex or rgb() so it can be measured`);
}

const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const blocks = [...css.matchAll(/\[data-theme="([^"]+)"\]\s*\{([^}]*)\}/g)];
if (!blocks.length) { console.error(`check-theme: no [data-theme="..."] block in ${file}`); process.exit(2); }

let failed = false, unreadable = false;
/** Prints the block's failing pairs. Throws Unreadable at the first color it cannot judge. */
function check(name, tokens) {
  let failures = 0;
  for (const [fg, bg, min] of PAIRS) {
    for (const t of [fg, bg]) if (!(t in tokens)) throw new Unreadable(`${name} has no --${t}; every theme sets all contract colors`);
    const a = lum(tokens[fg], `${name} --${fg}`), b = lum(tokens[bg], `${name} --${bg}`);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < min) { failures++; failed = true; console.log(`FAIL ${name}: --${fg} on --${bg} = ${ratio.toFixed(2)}:1, needs ${min}`); }
  }
  console.log(`${name}: ${failures ? 'checked' : 'all 23 pairs pass'}`);
}

const colors = new Set(PAIRS.flatMap(([fg, bg]) => [fg, bg]));
const themes = blocks
  .map(([, name, body]) => [name, Object.fromEntries([...body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)].map(([, k, val]) => [k, val.trim()]))])
  .filter(([, tokens]) => Object.keys(tokens).some((k) => colors.has(k)));
if (!themes.length) { console.error(`check-theme: no block in ${file} sets a contract color`); process.exit(2); }
for (const [name, tokens] of themes) {
  try { check(name, tokens); } catch (error) {
    if (!(error instanceof Unreadable)) throw error;
    unreadable = true;
    console.error(`check-theme: ${error.message}`);
  }
}
process.exit(failed ? 1 : unreadable ? 2 : 0);
