// node rank-shift.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const window = {};
new Function('window', readFileSync(new URL('rank-shift.js', import.meta.url), 'utf8'))(window);
assert.deepEqual([...window.rankShift.moves(['a', 'b', 'c'], ['c', 'new', 'a'])], [['c', 2], ['a', -2]]);
console.log('ok');
