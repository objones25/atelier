// node spring-lab.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const window = {};
for (const f of ['spring-lab.js', 'spring-lab.v1.js']) new Function('window', readFileSync(new URL(f, import.meta.url), 'utf8'))(window);
const { position, settle, easing, PRESETS } = window.springLab;

/* evaluate a linear() string the way CSS does */
function evaluate(css) {
  const stops = [];
  for (const part of css.slice(7, -1).split(', ')) {
    const [v, ...ps] = part.split(' ');
    if (!ps.length) stops.push([null, +v]);
    else for (const p of ps) stops.push([parseFloat(p) / 100, +v]);
  }
  stops[0][0] ??= 0; stops.at(-1)[0] ??= 1;
  for (let i = 1; i < stops.length - 1; i++) {
    if (stops[i][0] !== null) continue;
    let j = i; while (stops[j][0] === null) j++;
    for (let k = i; k < j; k++) stops[k][0] = stops[i - 1][0] + (stops[j][0] - stops[i - 1][0]) * (k - i + 1) / (j - i + 1);
  }
  return (p) => {
    let i = stops.findIndex(([at]) => at > p);
    if (i < 0) return stops.at(-1)[1];
    const [a, b] = [stops[i - 1], stops[i]];
    return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]);
  };
}
for (const [name, params] of Object.entries(PRESETS)) {
  const x = position(params), T = settle(x);
  const err = (css) => { const f = evaluate(css); return Math.max(...Array.from({ length: 999 }, (_, i) => Math.abs(f(i / 999) - x(i / 999 * T)))); };
  const v2 = easing(x, T), v1 = window.springLinearV1(x, T);
  console.log(name, `T=${T.toFixed(3)}s`, `v1 err ${err(v1).toFixed(4)} (23 stops)`, `v2 err ${err(v2).toFixed(4)} (${v2.split(',').length} stops)`);
  assert(err(v2) < 0.006, `${name} v2 drifts from the spring`);
}
for (const damping of [10, 2 * Math.sqrt(100), 40]) assert(Math.abs(position({ stiffness: 100, damping })(10) - 1) < 1e-3);
assert.equal(easing((t) => t, 1, 2), 'linear(0 0% 50%, 0.5 50% 100%, 1 100%)');
/* a reader with reduced motion on must still export working durations */
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
globalThis.matchMedia = () => ({ matches: true });
assert.equal(window.springLab.solve({}, PRESETS.bouncy).duration_ms, 905);
assert.throws(() => position({ stiffness: 0, damping: 1 }), RangeError);
console.log('ok');
