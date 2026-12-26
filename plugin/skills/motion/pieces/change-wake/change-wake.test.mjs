// node change-wake.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const window = {};
new Function('window', readFileSync(new URL('change-wake.js', import.meta.url), 'utf8'))(window);
const { changed } = window.changeWake;
const lit = (a, b) => { const r = changed(a, b); return r && b.slice(...r); };
assert.equal(lit('18402 riders', '18479 riders'), '18479');
assert.equal(lit('Old Market, 6 min late', 'Glass Street, 1 min late'), 'Glass Street, 1');
assert.equal(lit('Depot, on time', 'Old Market, 5 min late'), 'Old Market, 5 min late');
assert.equal(lit('', 'new line'), 'new line');
assert.equal(lit('same', 'same'), null);
assert.equal(lit('abc def', 'abc'), null);
console.log('ok');
