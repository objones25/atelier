// Run: node --test plugin/skills/type/pieces/type-tester/type-tester.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
await import('./type-tester.js');
const { axes, settings, declaredAxes } = globalThis.typeTester;
const face = (weight, stretch = 'normal', style = 'normal') => ({ weight, stretch, style });

test('a variable face gives weight and width ranges', () => {
  assert.deepEqual(axes([face('400 700', '62% 125%'), face('400 700', '62% 125%')]), { weights: [], wght: [400, 700], wdth: [62, 125] });
});

test('static cuts give a list of weights and no slider', () => {
  assert.deepEqual(axes([face('700'), face('400'), face('bold'), face('normal')]), { weights: [400, 700], wght: null, wdth: null });
});

test('a single cut, or no loaded face, offers nothing', () => {
  assert.deepEqual(axes([face('400')]), { weights: [400], wght: null, wdth: null });
  assert.deepEqual(axes([]), { weights: [], wght: null, wdth: null });
});

test('feature settings name every shown toggle, on or off', () => {
  assert.equal(settings({ liga: false, tnum: true }), '"liga" 0, "tnum" 1');
  assert.equal(settings({}), 'normal');
});

test('extra axes are declared as tag, min, max', () => {
  assert.deepEqual(declaredAxes('opsz 9 144, GRAD -50 100'), [['opsz', 9, 144], ['GRAD', -50, 100]]);
  assert.deepEqual(declaredAxes(null), []);
  assert.throws(() => declaredAxes('opsz 144'), TypeError);
});

test('in a browser: a size set while hidden is kept, and a narrow visible host still starts smaller', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<div style="display:none"><type-tester size="72">Hi</type-tester></div><div style="width:280px"><type-tester size="72">Hi</type-tester></div>');
    await page.addStyleTag({ path: fileURLToPath(new URL('type-tester.css', import.meta.url)) });
    await page.addScriptTag({ path: fileURLToPath(new URL('type-tester.js', import.meta.url)) });
    assert.deepEqual(await page.locator('type-tester').evaluateAll((all) => all.map((t) => t.querySelector('.type-tester__range').value)), ['72', '40']);
  } finally { await browser.close(); }
});
