// Behaviour check for the hold-count element. Run from the repo root: node plugin/skills/instruments/pieces/hold-count/test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 700 }, timezoneId: 'UTC' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
const $ = (fn, arg) => page.evaluate(fn, arg);

const markup = `<hold-count label="Cutover" at="2026-12-30T16:00:00Z" now="2026-12-30T14:00:00Z"><ol>
<li data-t="120">Freeze</li><li data-t="60" data-hold="30">Go or no-go</li><li data-t="45">Drain</li><li data-t="30">Snapshot</li><li data-t="10">Switch</li><li data-t="0">Open</li></ol></hold-count>`;
await page.clock.install({ time: new Date('2026-12-30T12:00:00Z') });
await page.clock.pauseAt(new Date('2026-12-30T12:00:01Z')); // only runFor moves time
await page.goto('http://piece.test/');
// which timers are still pending, to see that a removed element leaves none behind
await $(() => {
  const set = window.setTimeout, clear = window.clearTimeout;
  window.live = new Set();
  window.setTimeout = (fn, ms) => { const id = set(() => { live.delete(id); fn(); }, ms); live.add(id); return id; };
  window.clearTimeout = (id) => { live.delete(id); clear(id); };
});
await $((m) => { document.body.innerHTML = m; }, markup);
for (const s of ['../../../foundations/assets/tokens.css', 'hold-count.css']) await page.addStyleTag({ path: file(s) });
for (const s of ['../../assets/instrument.js', 'hold-count.js']) await page.addScriptTag({ path: file(s) });

const text = (sel) => $((sel) => [...document.querySelectorAll(sel)].map((n) => n.textContent.replaceAll('\u00a0', ' ')).join('|'), sel);
const clocks = () => text('.hold-count__value');
assert.equal(await clocks(), '2:00:00|1:30:00', 'wall left, then work left');
assert.match(await text('.hold-count__status'), /Counting/);
assert.equal(await $(() => !!document.querySelector('.hold-count__value').closest('[aria-live], [role="status"], [role="timer"]')), false);
assert.equal(await $(() => document.querySelectorAll('.hold-count li[data-near]').length), 3, 'the next three milestones are drawn');
assert.equal(await $(() => [...document.querySelectorAll('.hold-count li')].filter((li) => li.textContent.trim()).length), 6, 'all stay in the list for a screen reader');

// the bar and the sum beside it
const sum = () => text('.hold-count__sum');
const bar = () => $(() => {
  const root = document.querySelector('.hold-count__bar'), box = root.getBoundingClientRect();
  const pct = (n) => Math.round(((n - box.left) / box.width) * 100);
  return { hidden: !root.offsetParent, mark: pct(root.querySelector('.hold-count__target').getBoundingClientRect().left),
    parts: [...root.querySelectorAll('.hold-count__seg')].map((n) => `${n.dataset.kind} ${pct(n.getBoundingClientRect().right)}`),
    past: root.querySelector('.hold-count__past').offsetWidth ? pct(root.querySelector('.hold-count__past').getBoundingClientRect().left) : null };
});
assert.equal(await sum(), '1:30:00 work + 0:30:00 planned hold = 2:00:00 needed');
assert.deepEqual(await bar(), { hidden: false, mark: 100, parts: ['work 25', 'hold 50', 'work 100'], past: null }, 'on schedule it ends at the mark');
// the two labels never collide or leave the panel
const labels = () => $(() => {
  const box = document.querySelector('.hold-count__bar').getBoundingClientRect();
  const read = (sel) => { const n = document.querySelector(sel), r = n.getBoundingClientRect(); return { text: n.textContent.replaceAll('\u00a0', ' '), l: r.left - box.left, r: box.right - r.right, top: r.top, bottom: r.bottom, shown: !!r.width }; };
  return { time: read('.hold-count__when-due'), late: read('.hold-count__over') };
});
const apart = async (time, late) => {
  const l = await labels();
  assert.deepEqual([l.time.text, l.late.text], [time, late]);
  for (const x of [l.time, l.late].filter((x) => x.shown)) assert.ok(x.l > -0.5 && x.r > -0.5, `${x.text} is clipped: ${x.l} ${x.r}`);
  if (l.late.shown) assert.ok(l.late.top >= l.time.bottom - 0.5, 'the late label sits on its own line');
};
await apart('16:00', '');
assert.equal(await text('.hold-count__at'), 'Scheduled 16:00 UTC');
assert.equal(await text('.hold-count__when'), 'done 13:30|due 14:30|due 15:15|due 15:30|due 15:50|due 16:00');

await $(() => { window.said = []; const n = document.querySelector('[aria-live]'); new MutationObserver(() => n.textContent && said.push(n.textContent.replaceAll('\u00a0', ' '))).observe(n, { childList: true }); });
await page.clock.runFor(10_000);
assert.equal(await clocks(), '1:59:50|1:29:50');
assert.deepEqual(await $(() => said), [], 'ticks are never announced');

await $(() => document.querySelector('hold-count').hold('Replica lag'));
await page.clock.runFor(60_000);
assert.equal(await clocks(), '1:58:50|1:29:50', 'work left stands still');
assert.match(await text('.hold-count__status'), /Holding.*Replica lag.*1 min late if released now/);
assert.equal(await $(() => document.querySelector('hold-count').dataset.held), 'unplanned');
assert.equal((await $(() => said)).length, 1);
assert.equal(await sum(), 'If released now: 1:29:50 work + 0:30:00 planned hold = 1:59:50 needed');
const held = await bar();
assert.deepEqual([held.past, held.mark], [99, 98], 'the overrun is filled from the mark to the end');
await apart('16:00', '1 min late');
assert.equal(await text('.hold-count__when'), 'done 13:30|earliest 14:31|earliest 15:16|earliest 15:31|earliest 15:51|earliest 16:01');
assert.match((await $(() => said))[0], /Holding.*Replica lag/);
await assert.rejects($(() => document.querySelector('hold-count').hold('again')), /already holding/);
await assert.rejects($(() => document.querySelector('hold-count').hold('')), /reason/);

await $(() => document.querySelector('hold-count').resume());
await page.clock.runFor(3000);
assert.equal(await clocks(), '1:58:47|1:29:47');
assert.match(await text('.hold-count__status'), /Counting.*1 min late/);
assert.match((await $(() => said)).at(-1), /Resumed/);
await assert.rejects($(() => document.querySelector('hold-count').resume()), /not holding/);
await assert.rejects($(() => document.querySelector('hold-count').hold('x', { at: '2026-12-30T13:00:00Z' })), /earlier than/);
await assert.rejects($(() => document.querySelector('hold-count').hold('x', { at: '2026-12-30T23:00:00Z' })), /future/);

// hidden tab: the clock stops drawing; visible again: it catches up at once
const visibility = (state) => $((state) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state }); document.dispatchEvent(new Event('visibilitychange')); }, state);
await visibility('hidden');
const before = await clocks();
await page.clock.runFor(30 * 60_000);
assert.equal(await clocks(), before);
await visibility('visible');
assert.notEqual(await clocks(), before);
await page.clock.runFor(3000);
assert.match((await $(() => said)).at(-1), /Holding.*planned/, 'a built-in hold that began meanwhile is announced');
assert.equal(await $(() => document.querySelector('hold-count').dataset.held), 'planned');
assert.match(await text('.hold-count__status'), /planned hold until 15:01\./);
assert.equal(await text('.hold-count li[data-state="here"] .hold-count__when'), 'holding here');
assert.match((await $(() => said)).join(), /Go or no-go reached/);
assert.match(await sum(), /work \+ 0:\d\d:\d\d planned hold left =/);
assert.equal((await bar()).parts[0].split(' ')[0], 'hold', 'inside a built-in hold the bar starts with what is left of it');

await page.clock.runFor(3 * 3600_000);
assert.match(await text('.hold-count__status'), /Zero reached.*1 min late/);
assert.match(await clocks(), /\|0:00:00$/);
assert.match(await text('.hold-count__when'), /^(done \d\d:\d\d\|){5}done \d\d:\d\d$/, 'every finished milestone says when');
assert.match(await text('.hold-count li:first-child .hold-count__when'), /^done 13:30$/);
const done = await clocks();
assert.equal((await bar()).hidden, true, 'no bar once there is nothing ahead');
assert.equal(await $(() => document.querySelectorAll('.hold-count li[data-near]').length), 6, 'after zero every milestone is shown');
assert.match(await text('.hold-count__tally'), /Held \d\d:\d\d to \d\d:\d\d: Replica lag/);
await page.clock.runFor(60_000);
assert.equal(await clocks(), done, 'nothing counts after zero');
await assert.rejects($(() => document.querySelector('hold-count').hold('x')), /reached zero/);

// past the scheduled time, at half size: the mark sits at the start and everything is past it
await $((m) => { document.body.innerHTML = `<div style="transform:scale(.5);transform-origin:0 0">${m.replace('T14:00:00', 'T16:05:00')}</div>`; }, markup);
await $(() => document.querySelector('hold-count').hold('x', { at: '2026-12-30T15:00:00Z' }));
const past = await bar();
assert.deepEqual([past.mark, past.past, past.parts.at(-1)], [0, 0, 'work 100']);
await apart('16:00 passed', '1 h 5 min late');
assert.equal(await text('.hold-count__sign'), 'L+|T−');
for (const width of [900, 360]) {
  await page.setViewportSize({ width, height: 700 });
  for (const at of ['2026-12-30T14:00:00Z', '2026-12-30T15:59:00Z']) { // an overrun of one minute, and of most of the bar
    await $((m) => { document.body.innerHTML = m; }, markup);
    await $((at) => document.querySelector('hold-count').hold('x', { at }), at.replace('15:59', '13:59'));
    await apart('16:00', at.includes('14:00') ? '' : '1 min late');
  }
}

// offscreen: nothing is redrawn or announced; on return it is right at once
await page.setViewportSize({ width: 900, height: 700 });
await $((m) => { document.body.innerHTML = `${m}<div style="height:3000px"></div>`; }, markup);
// the element's own observer was made first, so it has run by the time this one reports
const scroll = (y) => $((y) => new Promise((done) => { scrollTo(0, y); const o = new IntersectionObserver(([e]) => { if (e.isIntersecting === (y === 0)) { o.disconnect(); done(); } }); o.observe(document.querySelector('hold-count')); }), y);
await scroll(0);
await $(() => { window.said = []; const n = document.querySelector('[aria-live]'); new MutationObserver(() => n.textContent && said.push(n.textContent)).observe(n, { childList: true }); });
const shown = await clocks();
await scroll(2500);
await $(() => document.querySelector('hold-count').hold('Offscreen hold'));
await page.clock.runFor(10 * 60_000);
assert.equal(await clocks(), shown, 'paused offscreen');
assert.deepEqual(await $(() => said), [], 'announcements wait while offscreen');
await scroll(0);
const [wall, work] = shown.split('|');
const back = await clocks();
assert.notEqual(back.split('|')[0], wall, 'wall time is caught up at once');
assert.equal(back.split('|')[1], work, 'the hold made offscreen kept the work');
await page.clock.runFor(100);
assert.match((await $(() => said)).join(), /Holding.*Offscreen hold/);
errors.length = 0;

for (const [bad, message] of [['<hold-count at="soon"><ol><li data-t="1">a</li></ol></hold-count>', /not a date/], ['<hold-count at="2026-12-30T16:00:00Z"><ol><li data-t="ten">a</li></ol></hold-count>', /data-t/], ['<hold-count at="2026-12-30T16:00:00Z"><ol><li data-t="0" data-hold="5">a</li></ol></hold-count>', /data-hold/], ['<hold-count at="2026-12-30T16:00:00Z"></hold-count>', /needs an <ol>/]]) {
  errors.length = 0;
  await $((m) => { document.body.innerHTML = m; }, bad);
  assert.match(errors.join(), message);
}
await page.setViewportSize({ width: 360, height: 700 });
errors.length = 0;
await $((m) => { document.body.innerHTML = m; }, markup);
assert.equal(await $(() => document.documentElement.scrollWidth <= innerWidth), true, 'fits a phone');
// ---- from the independent review ----
await page.setViewportSize({ width: 900, height: 700 });
errors.length = 0;
const mount = (html) => $((h) => { document.body.innerHTML = h; }, html);
const hc = ({ at = '2026-12-30T16:00:00Z', now = '2026-12-30T14:00:00Z', label = 'Cutover', lis = '<li data-t="60">Go</li><li data-t="0">Open</li>' } = {}) => `<hold-count label="${label}" at="${at}" now="${now}"><ol>${lis}</ol></hold-count>`;
const el = (fn, arg) => page.locator('hold-count').first().evaluate(fn, arg);
const hold = (reason, at) => el((n, [reason, at]) => n.hold(reason, at ? { at } : {}), [reason, at]);
const listen = () => $(() => { window.said = []; for (const n of document.querySelectorAll('[aria-live]')) new MutationObserver(() => n.textContent && said.push(n.textContent.replaceAll('\u00a0', ' '))).observe(n, { childList: true }); });
const said = () => $(() => window.said.splice(0));

// an instant without a zone is refused
for (const attrs of ['at="2026-12-30T16:00:00"', 'at="2026-12-30T16:00:00Z" now="2026-12-30T14:00:00"', 'at="2026-12-30"']) {
  errors.length = 0;
  await mount(`<hold-count ${attrs}><ol><li data-t="1">a</li></ol></hold-count>`);
  assert.match(errors.join(), /offset/, attrs);
}
errors.length = 0;
await mount(hc({ at: '2026-12-30T18:00:00+02:00' }));
assert.equal(await text('.hold-count__at'), 'Scheduled 16:00 UTC');
await assert.rejects(hold('x', '2026-12-30T13:00:00'), /offset/);
await hold('x');
await assert.rejects(el((n) => n.resume({ at: '2026-12-30T14:00:00' })), /offset/);

// dates: shown whenever a time is not on the current day, in every place a time is shown
await mount(hc({ at: '2026-12-31T16:00:00Z', lis: '<li data-t="1500">Freeze</li><li data-t="60">Go</li><li data-t="0">Open</li>' }));
assert.equal(await text('.hold-count__at'), 'Scheduled 31 Dec 16:00 UTC');
assert.equal(await text('.hold-count__when-due'), '31 Dec 16:00');
assert.equal(await text('.hold-count__when'), 'due 15:00|due 31 Dec 15:00|due 31 Dec 16:00');
await listen();
await hold('Weather');
await page.clock.runFor(100);
assert.match(await text('.hold-count__status'), /Holding since 14:00/);
assert.match(await text('.hold-count__when'), /earliest 31 Dec 15:00/);
await page.clock.runFor(11 * 3600_000); // past midnight
assert.match(await text('.hold-count__status'), /Holding since 30 Dec 14:00/);
assert.equal(await text('.hold-count__at'), 'Scheduled 16:00 UTC');
await el((n) => n.resume());
await page.clock.runFor(3000);
assert.match((await said()).join(), /Resumed/);
await mount(hc({ at: '2027-01-02T16:00:00Z' }));
assert.equal(await text('.hold-count__at'), 'Scheduled 2 Jan 2027 16:00 UTC');
// after zero the dates still turn up at midnight
await mount(hc({ now: '2026-12-30T23:59:00Z' }));
assert.match(await text('.hold-count__status'), /Zero reached at 16:00,/);
await page.clock.runFor(2 * 60_000);
assert.match(await text('.hold-count__status'), /Zero reached at 30 Dec 16:00,/);
assert.match(await text('.hold-count__when'), /done 30 Dec 15:00\|done 30 Dec 16:00/);

// milestone names: whole text, told apart by time, none dropped, with the count's own label
const named = '<li data-t="120">\n  <strong>Freeze</strong>  schema</li><li data-t="119" data-hold="0">Run <code>vacuum</code> now</li><li data-t="118">Poll</li><li data-t="117">Poll</li><li data-t="116">Seal</li><li data-t="115">Ship</li><li data-t="0">Open</li>';
await mount(hc({ now: '2026-12-30T13:59:58Z', lis: named }));
await listen();
for (const [wait_ms, name] of [[3000, 'Freeze schema'], [60_000, 'Run vacuum now'], [60_000, 'Poll'], [60_000, 'Poll']]) {
  await page.clock.runFor(wait_ms);
  assert.deepEqual(await said(), [`Cutover: ${name} reached. Counting. On schedule.`]);
}
await visibility('hidden');
await page.clock.runFor(2 * 60_000);
await visibility('visible');
await hold('Lag'); // in the same breath: the names must not be lost to the newer sentence
await page.clock.runFor(3000);
assert.match((await said()).join(' '), /Cutover: Seal, Ship reached\. Holding since \d\d:\d\d: Lag/);

await mount(hc() + hc({ label: 'Second' }));
await listen();
await $(() => document.querySelectorAll('hold-count')[1].hold('Lag'));
await page.clock.runFor(100);
assert.match((await said()).join(), /^Second: Holding/);

// a removed element leaves no timer and draws nothing; back again it is right at once
await mount(hc());
await page.clock.runFor(3000);
await $(() => {
  window.gone = document.querySelector('hold-count');
  window.undone = [];
  const off = document.removeEventListener.bind(document), stop = IntersectionObserver.prototype.disconnect;
  document.removeEventListener = (type, fn) => { undone.push(type); off(type, fn); };
  IntersectionObserver.prototype.disconnect = function () { undone.push('observer'); stop.call(this); };
  live.clear(); // only what this element starts or keeps from here on
});
await page.clock.runFor(1500);
assert.equal(await $(() => live.size), 1, 'one timer while it runs');
await $(() => gone.remove());
assert.deepEqual(await $(() => [live.size, undone.sort()]), [0, ['observer', 'visibilitychange']]);
await $(() => { window.drawn = 0; new MutationObserver((all) => { drawn += all.length; }).observe(gone, { subtree: true, childList: true, characterData: true, attributes: true }); gone.hold('While away'); });
await page.clock.runFor(60_000);
assert.deepEqual(await $(() => [live.size, drawn]), [0, 0], 'a call on a removed element starts nothing');
await $(() => document.body.append(gone));
assert.match(await text('.hold-count__status'), /While away/);

const status = () => text('.hold-count__status');
const announced = async () => { await page.clock.runFor(2500); return said(); };

// label may change after load
await mount(hc());
await el((n) => n.setAttribute('label', 'Launch'));
assert.equal(await text('.hold-count__name'), 'Launch');
assert.equal(await el((n) => n.getAttribute('aria-label')), 'Launch');

// `at` is fixed once drawn: a change is reported on window, and nothing else moves
await mount(hc());
await listen();
await hold('Weather');
await announced();
// the element's first visibility report restarts its timer; an observer made later reports after it
await el((n) => new Promise((done) => { new IntersectionObserver((_, probe) => { probe.disconnect(); done(); }).observe(n); }));
const picture = () => $(() => [document.querySelector('hold-count').innerHTML.replace(/<span aria-live[^]*?<\/span>/, ''), [...live].join()]);
const drawn = await picture();
for (const change of [(n) => n.setAttribute('at', '2026-12-30T18:00:00Z'), (n) => n.setAttribute('at', 'soon'), (n) => n.setAttribute('at', '2026-12-30T16:00:00'), (n) => n.removeAttribute('at')]) {
  errors.length = 0;
  await el(change); // does not reject: the browser reports it instead
  assert.match(errors.join(), /replace the element/, String(change));
  assert.deepEqual(await picture(), drawn, String(change));
}
errors.length = 0;
await el((n) => n.setAttribute('at', '2026-12-30T17:00:00+01:00'));
assert.deepEqual(errors, [], 'the same instant is harmless');
assert.deepEqual(await picture(), drawn);
assert.deepEqual(await announced(), []);
await el((n) => n.resume());
assert.equal(await text('.hold-count__at'), 'Scheduled 16:00 UTC');

// before it has drawn, `at` can be set as often as you like
await mount('');
await $((html) => { const box = document.createElement('template'); box.innerHTML = html; window.fresh = document.importNode(box.content, true).firstChild; customElements.upgrade(fresh); fresh.setAttribute('at', '2026-12-30T17:00:00Z'); fresh.removeAttribute('at'); fresh.setAttribute('at', '2026-12-30T18:00:00Z'); document.body.append(fresh); }, hc());
assert.deepEqual(errors, []);
assert.equal(await text('.hold-count__at'), 'Scheduled 18:00 UTC');

// after a failed first draw a corrected attribute alone does nothing; a replacement draws
await mount(hc({ at: 'soon' }));
errors.length = 0;
await el((n) => n.setAttribute('at', '2026-12-30T16:00:00Z'));
assert.deepEqual(errors, []);
assert.equal(await $(() => document.querySelector('.hold-count__head')), null);
await el((n) => n.replaceWith(n.cloneNode(true)));
assert.equal(await text('.hold-count__at'), 'Scheduled 16:00 UTC');

// while the tab is hidden: a hold, a back-dated resume, and both are told on return
await mount(hc({ lis: '<li data-t="60">Go</li><li data-t="0">Open</li>' }));
await listen();
await page.clock.runFor(20 * 60_000); // 14:20
await said();
await visibility('hidden');
await hold('Lag', '2026-12-30T14:10:00Z');
assert.deepEqual(await announced(), []);
await visibility('visible');
assert.match((await announced()).join(), /^Cutover: Holding since 14:10: Lag\./);
await visibility('hidden');
await el((n) => n.resume({ at: '2026-12-30T14:15:00Z' }));
assert.deepEqual(await announced(), []);
await visibility('visible');
assert.match((await announced()).join(), /^Cutover: Resumed\. Counting\. 5 min late\./);
await page.clock.runFor(3 * 3600_000);
assert.equal(await text('.hold-count__tally'), 'Held 14:10 to 14:15: Lag.');

// the README's way to reschedule, run as written: 16:00, held since 14:10, replaced at 14:30 by 16:20
{
  const snippet = readFileSync(file('README.md'), 'utf8').match(/## Rescheduling[^]*?```js\n([^]*?)```/)[1];
  const tab = await browser.newPage({ timezoneId: 'UTC' });
  await tab.clock.install({ time: new Date('2026-12-30T14:00:00Z') });
  await tab.clock.pauseAt(new Date('2026-12-30T14:10:00Z'));
  await tab.setContent('<hold-count id="cutover" label="Cutover" at="2026-12-30T16:00:00Z"><ol><li data-t="150">Freeze</li><li data-t="60" data-hold="20">Go</li><li data-t="0">Open</li></ol></hold-count>');
  for (const s of ['../../assets/instrument.js', 'hold-count.js']) await tab.addScriptTag({ path: file(s) });
  await tab.evaluate(() => document.getElementById('cutover').hold('Replica lag'));
  await tab.clock.runFor(20 * 60_000);
  await tab.evaluate(snippet);
  const read = async (sel) => (await tab.textContent(sel)).replaceAll('\u00a0', ' ');
  assert.equal(await read('.hold-count__clock--work .hold-count__value'), '1:30:00');
  assert.equal(await read('.hold-count__status'), 'Holding since 14:30: Replica lag. On schedule if released now.');
  assert.equal(await tab.locator('hold-count').count(), 1);
  await tab.close();
}

// an unplanned hold inside a built-in hold: still waiting at that milestone
await mount(hc({ now: '2026-12-30T14:40:00Z', lis: '<li data-t="60" data-hold="30">Go</li><li data-t="0">Open</li>' }));
await hold('x');
const first = '.hold-count li:first-child';
assert.equal(await text(`${first} .hold-count__when`), 'holding here');
assert.equal(await $((sel) => document.querySelector(sel).hasAttribute('data-near'), first), true);
await page.clock.runFor(21 * 60_000);
assert.match(await text(`${first} .hold-count__when`), /^done /, 'once its built-in hold has run out');

// under a minute late is never "on schedule"; minutes are rounded down
for (const [ago_ms, words] of [[1000, '1 s late'], [59_000, '59 s late'], [119_000, '1 min late']]) {
  await mount(hc());
  await hold('x');
  await page.clock.runFor(ago_ms);
  await el((n) => n.resume());
  assert.equal(await text('.hold-count__status'), `Counting. ${words}.`);
}

// the late label ends where the overrun ends, which is where the bar ends
const ends = () => $(() => {
  const at = (sel) => document.querySelector(sel).getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(document.querySelector('.hold-count__over'));
  return { words: range.getBoundingClientRect().right, past: at('.hold-count__past').right, bar: at('.hold-count__bar').right, start: at('.hold-count__past').left, target: at('.hold-count__target').left };
});
const meets = async (what) => {
  const e = await ends();
  assert.ok(Math.abs(e.words - e.past) < 1.5 && Math.abs(e.past - e.bar) < 1.5, `${what}: label ${e.words}, overrun ${e.past}, bar ${e.bar}`);
  assert.ok(e.past - e.start >= 8 && Math.abs(e.start - e.target) < 6, `${what}: the stripes start at the mark and are wide enough to see (${e.start} to ${e.past}, mark ${e.target})`);
};
const plan = '<li data-t="150">A</li><li data-t="60" data-hold="20">Go</li><li data-t="0">Open</li>';
const states = { holding: ['14:22:00', '14:10:00'], tiny: ['14:11:00', '14:10:00'], crossing: ['14:45:00', '13:35:00'], past: ['16:05:00', '15:20:00'] };
const ltr = {};
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 800 });
  for (const dir of ['ltr', 'rtl']) {
    for (const [what, [now, from]] of Object.entries(states)) {
      await mount(`<div dir="${dir}">${hc({ now: `2026-12-30T${now}Z`, lis: plan })}</div>`);
      await hold('x', `2026-12-30T${from}Z`);
      await meets(`${what} ${dir} ${width}`);
      // the wording is English, so the whole panel reads left to right wherever it is put
      const layout = await $(() => { const panel = document.querySelector('hold-count').getBoundingClientRect(); return [...document.querySelectorAll('hold-count *')].map((n) => { const r = n.getBoundingClientRect(); return [n.className, Math.round(r.left - panel.left), Math.round(r.top - panel.top)].join(' '); }).concat(getComputedStyle(document.querySelector('.hold-count__status')).direction); });
      if (dir === 'ltr') ltr[`${what} ${width}`] = layout;
      else assert.deepEqual(layout, ltr[`${what} ${width}`], `${what} ${width} reads differently in an rtl page`);
      // time runs left to right in both directions of text: segments, mark, labels
      const r = await $(() => {
        const box = (n) => n.getBoundingClientRect(), bar = box(document.querySelector('.hold-count__bar'));
        const lefts = [...document.querySelectorAll('.hold-count__seg')].map((n) => box(n).left);
        const inside = ['.hold-count__when-due', '.hold-count__over', '.hold-count__target'].every((s) => { const b = box(document.querySelector(s)); return b.left > bar.left - 0.5 && b.right < bar.right + 0.5; });
        return { ordered: lefts.every((x, i) => !i || x > lefts[i - 1]), first: Math.abs(lefts[0] - bar.left) < 1, inside };
      });
      assert.deepEqual(r, { ordered: true, first: true, inside: true }, `${what} ${dir} ${width}`);
    }
  }
}

// long unbroken text wraps inside the panel
const long = 'x'.repeat(120);
await page.setViewportSize({ width: 360, height: 800 });
await mount(hc({ label: long, lis: `<li data-t="60">${long}</li><li data-t="0">Open</li>` }));
await hold(long);
const spill = () => $(() => { const panel = document.querySelector('hold-count'), edge = panel.getBoundingClientRect().right; return [...panel.querySelectorAll('.hold-count__name, .hold-count__status, .hold-count__what, .hold-count__tally')].filter((n) => n.scrollWidth > n.clientWidth + 1 || n.getBoundingClientRect().right > edge).map((n) => n.className); });
assert.deepEqual(await spill(), []);
await page.clock.runFor(3 * 3600_000);
await el((n) => n.resume());
await page.clock.runFor(3 * 3600_000);
assert.match(await text('.hold-count__tally'), /Held/);
assert.deepEqual(await spill(), []);

// days to go: each clock stays on one line, and a long T− mark stays in its column
for (const width of [900, 360]) {
  await page.setViewportSize({ width, height: 800 });
  await mount(hc({ now: '2026-12-27T14:00:00Z', lis: '<li data-t="150">A</li><li data-t="0">Open</li>' }));
  assert.deepEqual(await $(() => [...document.querySelectorAll('.hold-count__value')].map((n) => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; })), [1, 1], `clocks wrap at ${width}`);
  assert.deepEqual(await spill(), []);
  assert.equal(await $(() => [...document.querySelectorAll('.hold-count__mark')].every((n) => n.scrollWidth <= n.clientWidth || !n.clientWidth)), true, `a mark overflows at ${width}`);
}

// a day the calendar doesn't have is refused, not rolled over into the next month
errors.length = 0;
for (const at of ['2026-02-29T16:00:00Z', '2100-02-29T16:00:00Z', '2026-02-30T16:00:00Z', '2027-04-31T16:00:00Z', '2026-12-30T24:00:00Z', '2026-02-30T01:00:00+05:00']) {
  errors.length = 0;
  await mount(hc({ at }));
  assert.match(errors.join(), /at=.*is not a date/, at);
  errors.length = 0;
  await mount(hc({ now: at }));
  assert.match(errors.join(), /now=.*is not a date/, `now=${at}`);
}
for (const [at, shown] of [['2028-02-29T16:00:00Z', '29 Feb 2028 16:00'], ['2400-02-29T16:00:00Z', '29 Feb 2400 16:00'], ['2027-02-28T23:00:00-05:00', '1 Mar 2027 04:00'], ['2027-03-01T01:00:00+05:00', '28 Feb 2027 20:00']]) {
  errors.length = 0;
  await mount(hc({ at }));
  assert.deepEqual(errors, [], at);
  assert.equal(await text('.hold-count__at'), `Scheduled ${shown} UTC`);
}
await mount(hc());
await assert.rejects(hold('x', '2026-11-31T13:00:00Z'), /is not a date/);
await hold('x');
await assert.rejects(el((n) => n.resume({ at: '2026-11-31T14:00:00Z' })), /is not a date/);

// a bad or missing `at` in the markup says so, and leaves the list as it was written
for (const [attrs, message] of [['at="soon"', /at="soon" is not a date/], ['', /needs an `at`/]]) {
  errors.length = 0;
  await mount(`<hold-count ${attrs}><ol><li data-t="1">a</li></ol></hold-count>`);
  assert.match(errors.join(), message);
  assert.equal(await $(() => document.querySelector('hold-count').innerHTML), '<ol><li data-t="1">a</li></ol>');
}

// a copy of a drawn element, by cloneNode or innerHTML, draws once from the copied markup
errors.length = 0;
await mount(hc({ lis: '<li data-t="60" data-hold="30"><em>Go</em> or not</li><li data-t="0">Open</li>' }));
await hold('x');
const shape = () => $(() => [...document.querySelectorAll('hold-count')].map((n) => [n.querySelectorAll('.hold-count__head').length, n.querySelectorAll('.hold-count__clocks, .hold-count__ahead, .hold-count__status, .hold-count__tally, [aria-live]').length, ...[...n.querySelectorAll('li')].map((li) => li.textContent), n.querySelector('li em')?.textContent]));
const [original] = await shape();
await $(() => { const n = document.querySelector('hold-count'); document.body.append(n.cloneNode(true)); });
await $(() => { const box = document.createElement('div'); document.body.append(box); box.innerHTML = document.querySelector('hold-count').outerHTML; });
const copies = await shape();
assert.equal(copies.length, 3);
for (const copy of copies.slice(1)) assert.deepEqual(copy.map((x) => (typeof x === 'string' ? x.replace(/(done|due|earliest) \d\d:\d\d$/, '') : x)), original.map((x) => (typeof x === 'string' ? x.replace(/(done|due|earliest) \d\d:\d\d$/, '') : x)));
assert.deepEqual(errors, []);

// a hold or resume can't be dated before the open hold began
await mount(hc());
await hold('x');
await assert.rejects(el((n) => n.resume({ at: '2026-12-30T13:00:00Z' })), /earlier than/);

// zero reached while a hold's end was never drawn: not announced as a resume
await mount(hc());
await listen();
await hold('x');
await page.clock.runFor(2500);
await visibility('hidden');
await el((n) => n.resume());
await page.clock.runFor(3 * 3600_000);
await said();
await visibility('visible');
await page.clock.runFor(2500);
const [zero] = await said();
assert.match(zero, /Zero reached/);
assert.doesNotMatch(zero, /Resumed/);

// a hold that came and went while the tab was hidden is told on return, and so is a new one with the same reason
await mount(hc());
await listen();
await visibility('hidden');
await hold('Lag');
await page.clock.runFor(4 * 60_000);
await el((n) => n.resume());
await visibility('visible');
await page.clock.runFor(2500);
assert.deepEqual(await said(), ['Cutover: Resumed. Counting. 4 min late.']);
await hold('Lag');
await page.clock.runFor(2500);
await said();
await visibility('hidden');
await el((n) => n.resume());
await page.clock.runFor(1000);
await hold('Lag');
await visibility('visible');
await page.clock.runFor(2500);
assert.match((await said()).join(), /^Cutover: (.* reached\. )?Holding since \d\d:\d\d: Lag/);

// put back in the page, it still follows the tab being hidden and shown
await mount(hc());
await $(() => { const n = document.querySelector('hold-count'); n.remove(); document.body.append(n); });
await visibility('hidden');
await page.clock.runFor(60_000);
const asleep = await clocks();
await visibility('visible');
assert.notEqual(await clocks(), asleep);

// announcements use the label the count has now
await mount(hc());
await listen();
await hold('x');
await page.clock.runFor(2500);
assert.match((await said()).join(), /^Cutover: /);
await el((n) => n.setAttribute('label', 'Renamed'));
await el((n) => n.resume());
await page.clock.runFor(2500);
assert.match((await said()).join(), /^Renamed: Resumed/);

// the header names the zone in force at the scheduled time, not today's
{
  const london = await browser.newPage({ timezoneId: 'Europe/London' });
  await london.setContent(hc({ at: '2027-03-29T12:00:00Z', now: '2027-03-27T12:00:00Z' }));
  for (const s of ['../../assets/instrument.js', 'hold-count.js']) await london.addScriptTag({ path: file(s) });
  assert.equal((await london.textContent('.hold-count__at')).replaceAll('\u00a0', ' '), 'Scheduled 29 Mar 13:00 BST');
  await london.close();
}

// of a batch of intersection entries, the last is how things stand
await $(() => { window.RealIO = IntersectionObserver; window.IntersectionObserver = class { constructor(cb) { window.seen = cb; } observe() {} disconnect() {} }; });
await mount(hc());
await $(() => { seen([{ isIntersecting: false }, { isIntersecting: true }]); });
await hold('Batched');
assert.match(await text('.hold-count__status'), /Batched/);
await $(() => { window.IntersectionObserver = RealIO; });

// hold() from a script the parser reaches inside the list waits for the whole list
await page.route('http://piece.test/lib/**', (r) => r.fulfill({ path: file(r.request().url().endsWith('instrument.js') ? '../../assets/instrument.js' : 'hold-count.js'), contentType: 'text/javascript' }));
await page.route('http://piece.test/parse.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><script src="lib/instrument.js"></script><script src="lib/hold-count.js"></script>${hc({ lis: '<li data-t="60">Go</li><script>document.querySelector("hold-count").hold("early", { at: "2026-12-30T13:30:00Z" })</script><li data-t="0">Open</li>' })}` }));
errors.length = 0;
await page.goto('http://piece.test/parse.html');
assert.deepEqual(errors, []);
assert.equal(await $(() => document.querySelectorAll('.hold-count__marks li').length), 2);
assert.match(await text('.hold-count__status'), /early/);
assert.match(await text('.hold-count__status'), /Holding since 13:30/, 'a call that had to wait keeps its `at`');

await browser.close();
assert.deepEqual(errors, []);
console.log('hold-count: all checks passed');
