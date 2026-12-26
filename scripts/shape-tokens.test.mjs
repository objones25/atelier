import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { forgeTheme } from '../plugin/skills/foundations/pieces/theme-forge/forge.js';

const ASSETS = new URL('../plugin/skills/foundations/assets/', import.meta.url);
const read = (p) => readFileSync(new URL(p, ASSETS), 'utf8');
const NAMES = ['--radius-control', '--radius-surface', '--radius-tag', '--corner-shape-control', '--corner-shape-surface', '--corner-shape-tag'];
const themes = readdirSync(new URL('themes/', ASSETS)).map((f) => f.replace(/\.css$/, ''));
const get = (css, name) => css.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim();

test('tokens.css and every theme set all six shape tokens', () => {
  for (const [who, css] of [['tokens', read('tokens.css')], ...themes.map((t) => [t, read(`themes/${t}.css`)])])
    for (const name of NAMES) assert.ok(get(css, name), `${who} lacks ${name}`);
});

test('no two themes share a shape character', () => {
  const seen = new Map();
  for (const t of themes) {
    const key = NAMES.map((n) => get(read(`themes/${t}.css`), n)).join('|');
    assert.ok(!seen.has(key), `${t} has the same shapes as ${seen.get(key)}`);
    seen.set(key, t);
  }
});

test('brutalist stays square', () => {
  const css = read('themes/brutalist.css');
  for (const n of NAMES) assert.equal(get(css, n), n.startsWith('--radius') ? '0px' : 'round', n);
});

test('a forged theme sets its own shapes, so it does not inherit the page theme', () => {
  const forged = forgeTheme({ radius: 'soft' });
  const css = typeof forged === 'string' ? forged : forged.css;
  for (const name of NAMES) assert.ok(get(css, name), `forge lacks ${name}`);
});
