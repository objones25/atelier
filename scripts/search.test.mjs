import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fuzzy, suggest, tokenKind, easingPath } from '../plugin/gallery/search.js';

const data = {
  pieces: ['Split-flap board', 'Spring lab', 'Sparkline table', 'Slope chart', 'Line chart', 'Field flow', 'Fan chart', 'Waffle chart', 'Scale bar', 'Status page'].map((title) => ({ id: title, title })),
  kits: ['dataviz', 'layouts', 'fields'].map((title) => ({ id: title, title })),
  tokens: ['--accent', '--accent-ink', '--bg', '--dur-1', '--font-mono'],
};

test('a match needs the letters in order, and a word start beats a scatter', () => {
  assert.ok(fuzzy('splt', 'Split-flap board') > 0);
  assert.ok(fuzzy('split flap', 'Split-flap board') > fuzzy('sfb', 'Split-flap board'));
  assert.ok(fuzzy('line', 'Line chart') > fuzzy('line', 'Sparkline table'));
  assert.equal(fuzzy('zq', 'Line chart'), 0);
  assert.equal(fuzzy('', 'Line chart'), 0);
});

test('at most eight results, grouped, best first', () => {
  const groups = suggest('a', data);
  assert.ok(groups.flatMap((g) => g.items).length <= 8);
  assert.deepEqual(suggest('field', data).map((g) => [g.label, g.items.map((i) => i.title ?? i)]), [['Pieces', ['Field flow']], ['Kits', ['fields']]]);
});

test('-- or token: asks only for tokens, and alone lists them', () => {
  assert.deepEqual(suggest('--acc', data).map((g) => g.items), [['--accent', '--accent-ink']]);
  assert.deepEqual(suggest('token: dur', data).map((g) => g.items), [['--dur-1']]);
  assert.equal(suggest('--', data)[0].items.length, 5);
  assert.deepEqual(suggest('   ', data), []);
});

test('each token is drawn by what it is', () => {
  assert.equal(tokenKind('--accent', '#c33'), 'colour');
  assert.equal(tokenKind('--dur-2', '240ms'), 'duration');
  assert.equal(tokenKind('--ease-out', 'cubic-bezier(0,0,1,1)'), 'easing');
  assert.equal(tokenKind('--font-mono', 'monospace'), 'font');
  assert.equal(tokenKind('--border-w', '1px'), 'line');
});

test('easings become curves from the bottom left to the top right', () => {
  assert.equal(easingPath('cubic-bezier(0, 0, 1, 1)'), 'M0 22C0 22 40 4 40 4');
  assert.equal(easingPath('linear(0, 0.5 25%, 1)'), 'M0 22L10 13L40 4');
  assert.equal(easingPath('steps(3)'), '');
});
