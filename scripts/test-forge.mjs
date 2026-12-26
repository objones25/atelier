// Sweeps the theme forge across hues, chromas and both modes; every generated theme must pass every pair.
import assert from 'node:assert/strict';
import { forgeTheme, hueFromText, contrast } from '../plugin/skills/foundations/pieces/theme-forge/forge.js';

let n = 0;
for (let hue = 0; hue < 360; hue += 5)
  for (const chroma of [0, 0.05, 0.12, 0.2, 0.3])
    for (const dark of [false, true])
      for (const accentOffset of [0, 120, 200]) {
        const { report } = forgeTheme({ hue, chroma, dark, accentHue: hue + accentOffset });
        for (const r of report) assert.ok(r.ratio >= r.min, `hue ${hue} c ${chroma} dark ${dark} acc+${accentOffset}: ${r.fg}/${r.bg} ${r.ratio.toFixed(2)} < ${r.min}`);
        n++;
      }
assert.equal(hueFromText('deploy queue'), hueFromText('deploy queue'));
assert.ok(Math.abs(contrast([1, 0, 0], [0, 0, 0]) - 21) < 0.01, 'white on black is 21:1');
console.log(`forge: ${n} themes, all pairs pass`);
