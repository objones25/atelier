// Run: node --test plugin/skills/components/pieces/undo-history/undo-history.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./undo-history.js');
const { stack } = globalThis.undoHistory;
const here = (f) => fileURLToPath(new URL(f, import.meta.url));

const doc = () => {
  const log = [];
  const entry = (label) => ({ label, undo: () => log.push(`-${label}`), redo: () => log.push(`+${label}`) });
  return { log, entry };
};

test('push records done actions; go walks undo and redo one step at a time, in order', () => {
  const { log, entry } = doc();
  const s = stack();
  ['a', 'b', 'c'].forEach((l) => s.push(entry(l)));
  assert.equal(s.at, 3);
  assert.deepEqual(log, [], 'push does not run anything');
  s.go(1);
  assert.deepEqual(log, ['-c', '-b']);
  s.go(3);
  assert.deepEqual(log.slice(2), ['+b', '+c']);
});

test('a new change truncates the redo branch', () => {
  const { entry } = doc();
  const s = stack();
  ['a', 'b', 'c'].forEach((l) => s.push(entry(l)));
  s.go(1);
  s.push(entry('d'));
  assert.deepEqual(s.entries.map((e) => e.label), ['a', 'd']);
  assert.equal(s.at, 2);
});

test('the oldest entry falls off past max', () => {
  const { entry } = doc();
  const s = stack(2);
  ['a', 'b', 'c'].forEach((l) => s.push(entry(l)));
  assert.deepEqual(s.entries.map((e) => e.label), ['b', 'c']);
  assert.equal(s.at, 2);
});

test('bad input is refused, and a failing step leaves the marker where the document is', () => {
  const s = stack();
  assert.throws(() => s.push({ label: 'x', undo() {} }), TypeError);
  assert.throws(() => stack(0), RangeError);
  s.push({ label: 'a', undo: () => { throw new Error('server said no'); }, redo() {} });
  s.push({ label: 'b', undo() {}, redo() {} });
  assert.throws(() => s.go(3), RangeError);
  assert.throws(() => s.go(-1), RangeError);
  assert.throws(() => s.go(0), /server said no/);
  assert.equal(s.at, 1);
});

test('recording from inside an undo is refused', () => {
  const s = stack();
  s.push({ label: 'a', undo: () => s.push({ label: 'echo', undo() {}, redo() {} }), redo() {} });
  assert.throws(() => s.go(0), /while undoing/);
});

let browser, page;
const errors = [];
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
});
after(() => browser.close());

const load = async (...scripts) => {
  await page.goto('about:blank'); // a fresh registry
  await page.setContent('<input id="name"><div id="h"></div><div id="t"></div>');
  for (const s of scripts) await page.addScriptTag({ path: here(s) });
};
const setup = () => page.evaluate(() => {
  window.value = [];
  window.h = undoHistory(document.getElementById('h'), { label: 'Edits' });
  for (const l of ['a', 'b', 'c']) { value.push(l); h.push({ label: l, undo: () => value.pop(), redo: () => value.push(l) }); }
});
const state = () => page.evaluate(() => ({
  value: value.join(''),
  current: document.querySelector('#h [aria-current="step"]').dataset.index,
  undone: [...document.querySelectorAll('#h li[data-undone] button')].map((b) => b.dataset.index),
}));

test('keys undo and redo, clicking jumps, and text fields keep their own undo', async () => {
  await load('undo-history.js');
  await setup();
  await page.keyboard.press('Control+z');
  assert.deepEqual(await state(), { value: 'ab', current: '2', undone: ['3'] });
  await page.keyboard.press('Meta+Shift+z');
  assert.equal((await state()).value, 'abc');
  await page.click('#h [data-index="1"]');
  assert.deepEqual(await state(), { value: 'a', current: '1', undone: ['3', '2'] });
  assert.match(await page.textContent('#h [role="status"]'), /Back to: a/);
  await page.focus('#name');
  await page.keyboard.press('Control+z');
  assert.equal((await state()).value, 'a', 'a text field is left alone');
});

test('one tab stop; arrows move through the list and Enter jumps without losing focus', async () => {
  await load('undo-history.js');
  await setup();
  assert.equal(await page.locator('#h button[tabindex="0"]').count(), 1);
  await page.focus('#h button[tabindex="0"]');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.equal((await state()).value, 'a');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.index), '1');
});

test('one keypress does not undo twice next to undo-action', async () => {
  await load('../toast-stack/toast-stack.js', '../undo-action/undo-action.js', 'undo-history.js');
  await page.evaluate(() => { window.toastUndos = 0; window.u = undoActions(toastStack()); u.run({ act: () => () => { toastUndos += 1; }, title: () => 'Removed' }); });
  await setup();
  await page.keyboard.press('Control+z');
  assert.equal(await page.evaluate(() => toastUndos), 1);
  assert.equal((await state()).value, 'abc');
  await page.keyboard.press('Control+z');
  assert.equal((await state()).value, 'ab', 'with nothing pending in the toast, the history takes the key');
  await page.evaluate(() => h.destroy());
  await page.keyboard.press('Control+z');
  assert.equal(await page.evaluate(() => value.join('')), 'ab');
  assert.deepEqual(errors, []);
});

test('one Ctrl+Z undoes once when undoActions shares the page', async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent('<div id="h"></div>');
  await page.addScriptTag({ path: here('./undo-history.js') });
  await page.addScriptTag({ path: here('../toast-stack/toast-stack.js') });
  await page.addScriptTag({ path: here('../undo-action/undo-action.js') });
  await page.evaluate(() => {
    window.undone = [];
    undoHistory(document.getElementById('h'), { label: 'Changes' }).push({ label: 'a', undo: () => undone.push('history'), redo() {} });
    undoActions(toastStack()).run({ act: () => () => { undone.push('action'); }, title: () => 'b removed' });
  });
  await page.keyboard.press('Control+z');
  assert.deepEqual(await page.evaluate(() => undone), ['history']);
});
