// Run: node --test plugin/skills/components/pieces/report-table/report-table.test.mjs
// No script to test, so this holds the demo (which people copy) to the markup contract.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('demo.html', import.meta.url), 'utf8');

test('every scroll region is focusable and labelled by its caption', () => {
  const regions = html.match(/<div class="report-table"[^>]*>/g);
  assert.ok(regions?.length >= 2);
  for (const tag of regions) {
    assert.match(tag, /role="region"/);
    assert.match(tag, /tabindex="0"/);
    const id = tag.match(/aria-labelledby="([^"]+)"/)?.[1];
    assert.match(html, new RegExp(`<caption id="${id}"`));
  }
});

test('each bar length is its number over the largest in its column', () => {
  for (const table of html.match(/<table>[\s\S]*?<\/table>/g)) {
    const columns = new Map();
    for (const row of table.match(/<tr[\s\S]*?<\/tr>/g)) {
      [...row.matchAll(/<t[hd][^>]*>([^<]*)<\/t[hd]>/g)].forEach(([cell, text], i) => {
        const v = cell.match(/--v:\s*([\d.]+)/)?.[1];
        if (v !== undefined) (columns.get(i) ?? columns.set(i, []).get(i)).push([Number(text.replace(/,/g, '')), Number(v)]);
      });
    }
    for (const cells of columns.values()) {
      const max = Math.max(...cells.map(([n]) => n));
      for (const [n, v] of cells) assert.ok(Math.abs(v - n / max) < 0.006, `${n} of ${max} drawn as ${v}`);
    }
  }
  assert.match(html, /--v:/);
});
