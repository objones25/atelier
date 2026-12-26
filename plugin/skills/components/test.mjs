// Behaviour check for the kit in a real browser. Run from the repo root: node plugin/skills/components/test.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL('./pieces/', import.meta.url).href;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/fonts\.g/.test(m.text()) && errors.push(m.text()));
const open = async (p) => { await page.goto(`${base}${p}/demo.html?bare`); await page.waitForTimeout(200); };
const $ = (fn, arg) => page.evaluate(fn, arg);
const focused = () => $(() => document.activeElement.textContent.trim().replace(/\s+/g, ' '));

await open('command-palette');
assert.equal(await $(() => commandPalette.match('zz', 'Roll back')), null);
await page.click('#open');
await page.keyboard.type('rbp');
const selected = () => $(() => document.querySelector('[aria-selected="true"]').textContent);
assert.match(await selected(), /^Roll back production/);
await page.keyboard.press('Enter');
assert.equal(await $(() => document.getElementById('ran').textContent), 'Ran: Roll back production');
assert.equal(await $(() => document.activeElement.id), 'open', 'focus returns to opener');
await page.keyboard.press('Control+k');
await page.keyboard.press('ArrowUp');
assert.match(await selected(), /compact rows/, 'arrow wraps');
await page.keyboard.press('Escape');
assert.equal(await $(() => document.querySelector('dialog[open]')), null);

await open('key-hint');
await page.keyboard.down('j');
assert.equal(await $(() => document.querySelectorAll('[data-key="j"][data-down]').length), 2);
await page.keyboard.up('j');
assert.equal(await $(() => document.querySelectorAll('[data-down]').length), 0);

await open('toast-stack');
assert.equal(await $(() => document.querySelectorAll('.toast-stack__toast').length), 2);
for (let i = 0; i < 6; i++) await page.click('[data-toast="0"]');
await page.waitForTimeout(400);
assert.equal(await $(() => document.querySelectorAll('.toast-stack__toast').length), 4, 'max');
assert.equal(await $(() => document.querySelectorAll('.toast-stack [data-kind="bad"]').length), 1, 'errors are never evicted');
assert.equal(await $(() => document.querySelectorAll('#history li').length), 8);

await open('log-tail');
const bottom = () => $(() => { const l = document.querySelector('#big .log-tail__lines'); return l.scrollHeight - l.scrollTop - l.clientHeight; });
assert.ok((await bottom()) <= 8, 'starts following');
await $(() => { document.querySelector('#big .log-tail__lines').scrollTop = 0; });
await page.waitForTimeout(2000);
assert.equal(await $(() => document.querySelector('#big .log-tail__lines').scrollTop), 0, 'place held while paused');
assert.match(await $(() => document.querySelector('#big .log-tail__jump').textContent), /^\d+ new lines?/);
await page.click('#big .log-tail__jump');
assert.ok((await bottom()) <= 8);
await page.click('#big .log-tail__filter:has-text("info") input');
assert.equal(await $(() => document.querySelector('#big [data-level="info"]').offsetParent), null);

await open('diff-view');
assert.deepEqual(await $(() => diffView.rows('a\nb\nc', 'a\nB\nc\nd').map((r) => [r.type, r.a, r.b])),
  [['same', 'a', 'a'], ['change', 'b', 'B'], ['same', 'c', 'c'], ['change', undefined, 'd']]);
assert.ok(await $(() => document.querySelector('#config .diff-view__split')));
assert.equal(await $(() => !!document.querySelector('#copy .diff-view__split')), false, 'narrow is unified');
const gaps = () => $(() => document.querySelectorAll('#config .diff-view__gap').length);
const before = await gaps();
await page.click('#config .diff-view__gap button');
assert.equal(await gaps(), before - 1);
await page.setViewportSize({ width: 500, height: 800 });
await page.waitForTimeout(200);
assert.equal(await $(() => !!document.querySelector('#config .diff-view__split')), false);
await page.setViewportSize({ width: 1280, height: 860 });

await open('anchor-menu');
for (const id of ['row-menu', 'probe-menu']) {
  const trigger = page.locator(`[popovertarget="${id}"]`);
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(200);
  const [t, m] = [await trigger.boundingBox(), await page.locator(`#${id}`).boundingBox()];
  assert.ok(Math.abs(m.x - t.x) < 4 && m.y >= t.y + t.height - 2 && m.y < t.y + t.height + 16, `${id} sits under its button ${JSON.stringify({ t, m })}`);
  const first = await focused();
  await page.keyboard.press('ArrowDown');
  assert.notEqual(await focused(), first);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
  assert.ok(await trigger.evaluate((n) => n === document.activeElement));
}
for (const id of ['why', 'cal']) {
  await page.focus(`#${id}`);
  await page.waitForTimeout(200);
  const [b, tip] = [await page.locator(`#${id}`).boundingBox(), await page.locator(`#${id} + [role="tooltip"]`).boundingBox()];
  assert.ok(tip.y + tip.height <= b.y + 2 && tip.y + tip.height > b.y - 20, `${id} tip above ${JSON.stringify({ b, tip })}`);
}

await open('view-switch');
await page.focus('#t-sum');
await page.keyboard.press('ArrowLeft');
assert.equal(await $(() => document.activeElement.id), 't-art');
assert.equal(await $(() => document.getElementById('p-art').hidden), false);
await page.focus('input[name="range"]:checked');
await page.keyboard.press('ArrowRight');
assert.match(await $(() => document.getElementById('reading').textContent), /week/);

await open('ghost-tile');
await page.click('[data-set="loading"]');
assert.equal(await $(() => getComputedStyle(document.querySelector('#deploys .ghost-tile__content')).visibility), 'hidden', 'nothing for the first 200ms');
await page.waitForTimeout(250);
await page.click('[data-set="ready"]');
assert.equal(await $(() => document.getElementById('deploys').dataset.state), 'loading', 'skeleton held');
await page.waitForTimeout(500);
assert.equal(await $(() => document.getElementById('deploys').dataset.state), 'ready');
assert.equal(await $(() => document.querySelector('#deploys .ghost-tile__content').inert), false);

await open('data-table');
const active = () => $(() => { const c = document.activeElement; return [c.parentElement.rowIndex, c.cellIndex]; });
const nSel = () => $(() => document.querySelectorAll('#queue [aria-selected="true"]').length);
await page.focus('#queue td[tabindex="0"]');
assert.deepEqual(await active(), [1, 0]);
assert.equal(await $(() => document.querySelectorAll('#queue [tabindex="0"]').length), 1, 'one tab stop');
await page.keyboard.press('Space');
await page.keyboard.press('Shift+ArrowDown');
await page.keyboard.press('Shift+ArrowDown');
assert.equal(await nSel(), 3, 'shift extends');
await page.keyboard.press('Shift+ArrowUp');
assert.equal(await nSel(), 2, 'shift shrinks');
await page.keyboard.press('Escape');
assert.equal(await nSel(), 0);
await page.keyboard.press('ArrowUp');
await page.keyboard.press('ArrowUp');
await page.keyboard.press('End');
await page.keyboard.press('Enter');
assert.equal(await $(() => document.querySelector('#queue th[aria-sort]').getAttribute('aria-sort')), 'ascending');
assert.match(await $(() => document.querySelector('#queue [role="status"]').textContent), /Sorted by Build \(s\), ascending/);
const secs = await $(() => [...document.querySelectorAll('#queue tbody tr')].map((r) => Number(r.cells[5].textContent)));
assert.deepEqual(secs, [...secs].sort((a, b) => a - b));
await page.keyboard.press('ArrowDown');
await page.keyboard.press('ArrowLeft');
const was = await focused();
await page.keyboard.press('Enter');
await page.keyboard.type('discard me');
await page.keyboard.press('Escape');
assert.equal(await focused(), was, 'escape cancels');
await page.keyboard.press('Enter');
await page.keyboard.type('Ship the fix');
await page.keyboard.press('Enter');
assert.equal(await focused(), 'Ship the fix');
await page.keyboard.press('Enter');
await page.keyboard.type('x'.repeat(41));
await page.keyboard.press('Enter');
assert.equal(await $(() => document.activeElement.getAttribute('aria-invalid')), 'true');
await page.keyboard.press('Escape');
assert.equal(await focused(), 'Ship the fix');

// a shift-click after the anchor row has been filtered out selects from nowhere, not from the top
await $(() => {
  document.body.insertAdjacentHTML('beforeend', '<div id="stale"></div>');
  window.stale = dataTable(document.getElementById('stale'), { label: 'S', columns: [{ key: 'n', label: 'N' }], rows: [1, 2, 3, 4, 5, 6].map((id) => ({ id, n: `r${id}` })) });
});
await page.click('#stale tbody tr:nth-child(5) td:first-child');
await $(() => stale.setRows([1, 2, 3, 4, 6].map((id) => ({ id, n: `r${id}` }))));
await page.click('#stale tbody tr:nth-child(4) td:nth-child(2)', { modifiers: ['Shift'] });
assert.deepEqual(await $(() => stale.selected()), [4]);

await open('undo-action');
const drafts = () => $(() => document.querySelectorAll('#drafts li').length);
await page.focus('#drafts button');
await page.keyboard.press('Enter');
assert.equal(await focused(), 'Undo', 'focus lands on Undo');
await page.click('#drafts button');
await page.waitForTimeout(400);
assert.equal(await $(() => document.querySelectorAll('.toast-stack__toast').length), 1, 'one toast for the run');
await page.click('.toast-stack__action');
assert.equal(await drafts(), 4);
assert.match(await $(() => document.querySelector('#drafts li').textContent), /Harbor/, 'order restored');
await page.click('#drafts button');
await page.keyboard.press('Control+z');
assert.equal(await drafts(), 4);
const purged = () => $(() => document.getElementById('purged').textContent);
await page.click('#purge');
assert.equal(await purged(), '', 'a tap does nothing');
await page.focus('#purge');
await page.keyboard.down('Space');
await page.waitForTimeout(300);
await page.keyboard.up('Space');
assert.equal(await purged(), '', 'letting go cancels');
await page.keyboard.down('Space');
await page.waitForTimeout(1350);
await page.keyboard.up('Space');
assert.equal(await purged(), 'Readings deleted.');
await open('undo-action');
await $(() => document.getElementById('purge').click());
assert.equal(await purged(), '', 'assistive-tech click arms first');
await $(() => document.getElementById('purge').click());
assert.equal(await purged(), 'Readings deleted.');

// destroy() takes the error state with it, so a second init starts clean
await open('form-check');
const left = await $(() => {
  document.body.insertAdjacentHTML('beforeend', '<form id="gone"><fieldset class="form-check__group" id="g" data-required aria-describedby="g-hint"><legend>G</legend><p id="g-hint">h</p><label><input type="radio" name="g">a</label></fieldset><div class="form-check__field"><label for="t">T</label><input class="form-check__control" id="t" name="t" required></div></form>');
  const form = document.getElementById('gone');
  const first = formCheck(form, { onSubmit() {} });
  first.check();
  first.destroy();
  const after = { invalid: form.querySelectorAll('[data-invalid], [aria-invalid]').length, group: document.getElementById('g').getAttribute('aria-describedby'), text: document.getElementById('t').getAttribute('aria-describedby') };
  formCheck(form, { onSubmit() {} });
  after.again = document.getElementById('g').getAttribute('aria-describedby');
  return after;
});
assert.deepEqual(left, { invalid: 0, group: 'g-hint', text: null, again: 'g-hint g-error' });

await open('form-check');
// The field's blur error must not push the button away from under the pointer.
await page.fill('#name', 'Bad Name');
await page.click('#probe [type="submit"]');
assert.equal(await $(() => document.activeElement.className), 'form-check__summary', 'first click submits');
await open('form-check');
await page.fill('#name', 'Bad Name');
assert.equal(await page.getAttribute('#name', 'aria-invalid'), null, 'quiet while typing');
await page.keyboard.press('Tab');
assert.equal(await page.getAttribute('#name', 'aria-invalid'), 'true');
await page.fill('#name', 'freezer-b');
assert.equal(await page.getAttribute('#name', 'aria-invalid'), null, 'clears when fixed');
await page.click('#probe [type="submit"]');
assert.equal(await $(() => document.activeElement.className), 'form-check__summary');
await page.click('.form-check__summary a');
assert.equal(await $(() => document.activeElement.id), 'email');
await page.fill('#email', 'lab@example.org');
await page.click('#probe [type="submit"]');
await page.waitForTimeout(800);
assert.match(await page.textContent('#probe .form-check__summary'), /name is taken/);
await page.fill('#name', 'freezer-b-2');
await page.click('#probe [type="submit"]');
await page.waitForTimeout(800);
assert.equal(await page.textContent('#saved'), 'freezer-b-2 paired.');
await page.selectOption('#service', 'api-gateway');
await page.fill('#why', 'fix');
const thrown = errors.length;
await page.click('#window [type="submit"]');
await page.waitForTimeout(600);
assert.match(await page.textContent('#window .form-check__summary'), /Not saved: the deploy server/);
assert.equal(await page.inputValue('#why'), 'fix');
assert.match(errors.splice(thrown).join(), /deploy server/, 'still reported');


/* groups, bare messages, the Error: title and a container that is not the form itself */
await open('form-check');
await $(() => {
  document.body.insertAdjacentHTML('beforeend', `<form id="own"><section id="part">
    <fieldset class="form-check__group" id="size" data-required data-msg-required="Pick a size"><legend>Size</legend>
      <label><input type="radio" name="size" value="s"> Small</label><label><input type="radio" name="size" value="l"> Large</label></fieldset>
    <fieldset class="form-check__group" data-msg-required="Pick a day"><legend>Days</legend>
      <label><input type="checkbox" name="day" value="mon" required> Mon</label><label><input type="checkbox" name="day" value="tue"> Tue</label></fieldset>
  </section></form>`);
  window.base = document.title;
  window.seen = [];
  window.own = formCheck(document.getElementById('part'), { summaryLabels: false, errorTitle: true, rules: { day: (v) => (seen.push(v), v.includes('mon') ? '' : 'Monday is required') }, onSubmit() {} });
});
const links = () => page.locator('#part .form-check__summary a').allTextContents();
assert.equal(await $(() => own.check()), false);
assert.deepEqual(await links(), ['Pick a size', 'Pick a day'], 'one link a group, the message alone');
assert.equal(await page.locator('#part .form-check__error:visible').count(), 2);
assert.equal(await $(() => document.title === `Error: ${base}`), true);
await page.click('#part .form-check__summary a >> nth=0');
assert.equal(await $(() => document.activeElement.value), 's', 'the link goes to the first input');
await page.keyboard.press('Space');
assert.equal(await page.locator('#size .form-check__error').textContent(), '', 'clears once picked');
assert.equal(await page.getAttribute('#size input >> nth=0', 'aria-invalid'), null);
await page.check('#part input[value="tue"]');
assert.equal(await $(() => own.check()), false);
assert.deepEqual(await links(), ['Monday is required']);
assert.deepEqual(await $(() => seen.at(-1)), ['tue'], 'a checkbox rule gets the checked values');
await page.check('#part input[value="mon"]');
assert.equal(await $(() => own.check()), true);
assert.equal(await $(() => document.title === base), true, 'the title is restored');
await $(() => own.destroy());

await open('nav-rail');
assert.ok((await page.locator('.app-shell__side').boundingBox()).width > 150, 'a rail elsewhere on the page leaves the shell alone');
await page.focus('#shell-rail [aria-current="page"]');
await page.keyboard.press('ArrowDown');
assert.match(await focused(), /^SeServices/);
await page.keyboard.press('ArrowLeft');
assert.equal(await $(() => document.activeElement.textContent), 'Delivery', 'left folds to the heading');
assert.equal(await $(() => document.activeElement.parentElement.open), false);
await page.click('#shell-rail .nav-rail__toggle');
assert.equal(await $(() => [...document.querySelectorAll('#shell-rail details')].every((d) => d.open)), true, 'rail shows every link');
assert.ok((await page.locator('.app-shell__side').boundingBox()).width < 90, 'shell column follows the rail');
assert.equal(await page.getByRole('link', { name: 'Services 14' }).count(), 1, 'names survive collapse');
await page.click('#shell-rail .nav-rail__toggle');
assert.equal(await $(() => document.querySelector('#shell-rail details').open), false, 'folded group comes back');

await open('shortcut-sheet');
const ran = () => page.textContent('#ran');
await page.keyboard.press('j');
assert.equal(await ran(), 'Ran: Next deploy');
await page.keyboard.press('Shift+P');
assert.equal(await ran(), 'Ran: Pause the queue');
await page.fill('#note', '');
await page.type('#note', 'jk?');
assert.equal(await page.inputValue('#note'), 'jk?');
assert.equal(await ran(), 'Ran: Pause the queue', 'typing is not a shortcut');
await $(() => document.activeElement.blur());
await page.keyboard.press('Shift+?');
assert.ok(await $(() => document.querySelector('.shortcut-sheet').open));
await page.keyboard.type('roll');
assert.equal(await page.locator('.shortcut-sheet__row:visible').count(), 1);
await page.keyboard.press('Control+Shift+Z');
assert.equal(await ran(), 'Ran: Pause the queue', 'nothing fires behind a modal');
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
assert.equal(await $(() => document.querySelector('.shortcut-sheet').open), false);
await page.keyboard.press('Control+Shift+Z');
assert.equal(await ran(), 'Ran: Roll back production');
await page.keyboard.press('Control+k');
assert.equal(await page.locator('.command-palette [role="option"]').count(), 7, 'palette shows only runnable commands');
assert.match(await page.locator('.command-palette__hint').first().textContent(), /J/);
await page.keyboard.press('Escape');
await page.click('#sheet');
await page.click('.shortcut-sheet__foot input');
await page.keyboard.press('Escape');
await $(() => document.activeElement.blur());
await page.keyboard.press('j');
assert.equal(await ran(), 'Ran: Roll back production', 'single keys off');
assert.match(await $(() => { try { shortcutSheet({ commands: [{ title: 'a', keys: 'j' }, { title: 'b', keys: 'j' }] }); } catch (e) { return e.message; } }), /bound twice/);

await open('file-drop');
const rows = () => page.locator('#readings .file-drop__file');
assert.match(await rows().nth(2).textContent(), /a \.xlsx file\. This takes CSV/);
await page.getByRole('button', { name: 'Cancel plate-07-od600.csv' }).click();
assert.match(await rows().nth(0).textContent(), /Cancelled/);
await page.waitForFunction(() => /Failed: the server closed/.test(document.querySelector('#readings').textContent), null, { timeout: 4000 });
await page.getByRole('button', { name: 'Retry plate-07-od600.csv' }).click();
assert.match(await rows().nth(0).textContent(), /Uploading|Waiting/);
await page.setInputFiles('#photos input', [{ name: 'pier.png', mimeType: 'image/png', buffer: Buffer.alloc(10) }, { name: 'empty.png', mimeType: 'image/png', buffer: Buffer.alloc(0) }]);
assert.match(await page.textContent('#photos'), /It is empty/);
await page.getByRole('button', { name: 'Remove empty.png' }).click();
assert.match(await $(() => document.activeElement.getAttribute('aria-label')), /pier\.png/, 'focus stays in the list');
await page.focus('#readings input');
assert.equal(await $(() => document.activeElement.type), 'file', 'keyboard path');
await page.setInputFiles('#readings input', Array.from({ length: 100 }, (_, i) => ({ name: `r${i}.csv`, mimeType: 'text/csv', buffer: Buffer.alloc(1) })));
assert.equal(await rows().count(), 100);
assert.match(await page.textContent('#readings [role="status"]'), /3 files not added/);
await open('toast-stack');
await page.focus('[data-toast="3"]');
await page.click('.toast-stack__close >> nth=0');
await page.waitForTimeout(400);
await page.focus('[data-toast="3"]');
await page.keyboard.press('Enter');
await page.focus('.toast-stack__close >> nth=-1');
for (let i = 0; i < 3 && await page.locator('.toast-stack__close').count(); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(400); }
assert.equal(await page.locator('.toast-stack__toast').count(), 0);
assert.equal(await $(() => document.activeElement.dataset.toast), '3', 'focus returns after the last toast');

await open('log-tail');
const count = () => page.locator('#big .log-tail__line').count();
await page.click('#big .log-tail__pause');
const held_at = await count();
await page.waitForTimeout(2000);
assert.equal(await count(), held_at, 'pause stops arrivals');
assert.match(await page.textContent('#big .log-tail__pause'), /Resume \(\d+ held\)/);
await page.click('#big .log-tail__pause');
assert.ok(await count() > held_at, 'held lines appear');

await open('nav-rail');
await page.click('#shell-rail .nav-rail__toggle');
assert.equal(await $(() => [...document.querySelectorAll('#shell-rail summary, #lab-rail summary')].every((s) => s.tabIndex === -1)), true, 'no hidden tab stops');

await open('log-tail');
await $(() => { document.getElementById('big').parentElement.style.setProperty('--log-tail-height', '123px'); });
assert.equal(Math.round((await page.locator('#big .log-tail__lines').boundingBox()).height), 123, 'a parent can set the knob');

await open('view-switch');
/* slow the marker right down: the newly picked label must read before it arrives */
await $(() => document.documentElement.style.cssText = '--dur-2: 60s');
const option = page.locator('.view-switch__option').nth(await $(() => [...document.querySelectorAll('.view-switch__option')].findIndex((o) => !o.querySelector(':checked'))));
await option.click();
const png = (await option.screenshot()).toString('base64');
const range = await $(async (src) => {
  const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode();
  const c = new OffscreenCanvas(img.width, img.height).getContext('2d'); c.drawImage(img, 0, 0);
  const d = c.getImageData(4, 4, img.width - 8, img.height - 8).data, lum = [];
  for (let i = 0; i < d.length; i += 4) lum.push([0, 1, 2].reduce((s, k) => { const v = d[i + k] / 255; return s + (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][k]; }, 0));
  return (Math.max(...lum) + 0.05) / (Math.min(...lum) + 0.05);
}, png);
assert.ok(range >= 3, `label legible while the marker travels: ${range.toFixed(2)}:1`);

await open('anchor-menu');
const tipOpen = (id) => $((id) => document.querySelector(`#${id} + [role="tooltip"]`).matches(':popover-open'), id);
await page.hover('#why');
assert.equal(await tipOpen('why'), false, 'a passing pointer does not open the tip');
await page.waitForTimeout(600);
assert.equal(await tipOpen('why'), true, 'a resting pointer does');
await page.mouse.move(0, 0);
await page.waitForTimeout(700);
await page.focus('#why');
assert.equal(await tipOpen('why'), true, 'focus opens at once');

await open('toast-stack');
const visibility = (hidden) => $((hidden) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
await $(() => { window.short = toastStack({ duration_ms: 1200 }); });
await visibility(true);
await $(() => window.short.push({ title: 'Seen later' }));
const later = page.locator('.toast-stack__toast', { hasText: 'Seen later' });
await page.waitForTimeout(1800);
assert.equal(await later.count(), 1, 'no expiry in a hidden tab');
await visibility(false);
await page.waitForTimeout(1800);
assert.equal(await later.count(), 0, 'expires once visible');

await open('data-table');
await $(() => {
  const root = document.createElement('div');
  root.id = 'own';
  document.body.append(root);
  window.picks = [];
  window.own = dataTable(root, { label: 'Own', empty: 'Nothing queued.', columns: [{ key: 'n', label: 'N', numeric: true }], rows: [{ id: 1, n: 3 }, { id: 2, n: 1 }, { id: 3, n: 2 }], onSelect: (keys) => picks.push(keys) });
});
const cells = () => $(() => [...document.querySelectorAll('#own tbody tr')].map((r) => r.cells[1].textContent));
await page.click('#own th >> nth=1');
await page.click('#own tbody input >> nth=0');
await $(() => own.setRows([{ id: 4, n: 9 }, { id: 2, n: 1 }, { id: 5, n: 4 }]));
assert.deepEqual(await cells(), ['1', '4', '9'], 'the sort survives new rows');
assert.equal(await page.getAttribute('#own th >> nth=1', 'aria-sort'), 'ascending');
assert.deepEqual(await $(() => picks), [[2]], 'keeping the selection is not a change');
await $(() => own.setRows([{ id: 4, n: 9 }]));
assert.deepEqual(await $(() => picks.at(-1)), [], 'a dropped selection is reported');
await page.click('#own tbody input >> nth=0');
await $(() => own.clear());
assert.deepEqual(await $(() => [own.selected(), picks.at(-1)]), [[], []], 'clear');
assert.equal(await page.isVisible('#own .data-table__empty'), false);
await $(() => own.setRows([]));
assert.equal(await page.textContent('#own .data-table__empty'), 'Nothing queued.');
assert.equal(await page.isVisible('#own .data-table__empty'), true);

await open('toast-stack');
const where = () => $(() => { const s = getComputedStyle(document.querySelector('.toast-stack')); return [s.right, s.bottom]; });
const [right_was, bottom_was] = await where();
await $(() => document.querySelector('.toast-stack').style.setProperty('--toast-stack-inset-block', '90px'));
assert.deepEqual(await where(), [right_was, '90px'], 'raising the stack does not move it sideways');
assert.notEqual(bottom_was, '90px');

await browser.close();
assert.deepEqual(errors, []);
console.log('components: all behaviour checks passed');
