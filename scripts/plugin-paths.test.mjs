// Only plugin/ is installed, so nothing in it may point at this machine or at a file outside it.
import { test } from 'node:test';
import assert from 'node:assert';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN = fileURLToPath(new URL('../plugin', import.meta.url));
const TEXT = /\.(md|html|css|js|mjs|json|py|svg|txt)$/;
const entries = readdirSync(PLUGIN, { recursive: true, withFileTypes: true });

test('plugin/ holds no symlink', () => {
  assert.deepEqual(entries.filter((e) => e.isSymbolicLink()).map((e) => relative(PLUGIN, join(e.parentPath, e.name))), []);
});

test('nothing in plugin/ names a machine path or a file outside it', () => {
  const bad = [];
  for (const e of entries) {
    if (!e.isFile() || !TEXT.test(e.name)) continue;
    const file = join(e.parentPath, e.name), name = relative(PLUGIN, file);
    const text = readFileSync(file, 'utf8').replace(/https?:\/\/[^\s"'`)<>]+/g, '');
    for (const [hit] of text.matchAll(/(?<![\w.])\/(?:Users|home|private)\/[\w.-]*|\bC:\\\\?\w*/g)) bad.push(`${name}: machine path ${hit}`);
    for (const [hit] of text.matchAll(/(?<![\w.-])(?:research|review)\/[\w.-]*|\bCONVENTIONS\.md/g)) bad.push(`${name}: outside the plugin: ${hit}`);
    for (const [hit, script] of text.matchAll(/(?<![\w-])scripts\/([\w-]+(?:\.[\w-]+)+)/g)) if (!existsSync(join(PLUGIN, 'scripts', script))) bad.push(`${name}: not in plugin/scripts: ${hit}`);
    // the script tests hold traversal strings on purpose, as fixtures
    if (/^scripts[\\/].*\.test\.mjs$/.test(name)) continue;
    for (const [ref] of text.matchAll(/(?<![\w.])(?:\.\.\/)+[\w./-]*/g)) {
      const to = join(dirname(file), ref);
      if (to !== PLUGIN && !to.startsWith(PLUGIN + sep)) bad.push(`${name}: escapes the plugin: ${ref}`);
    }
  }
  assert.deepEqual(bad, []);
});
