// The element on the real creature-base tick, with only the DOM, the clock and the drawing stubbed.
// Run: node --test plugin/skills/scifi/pieces/mended-manta/mended-manta.element.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

const page = { reduced: false, dur: '0.3s', now_ms: 0, frame: null, tag: null };
const stub = () => ({ children: [{}, {}, {}], getContext: () => ({ clearRect() {}, fillRect() {}, getImageData: () => ({ data: [0, 0, 0, 255] }) }) });
/* the caption or the drawing: text and attributes, nothing else */
const node = () => ({ textContent: '', attrs: {}, getAttribute(n) { return this.attrs[n] ?? null; }, setAttribute(n, v) { this.attrs[n] = v; } });
Object.assign(globalThis, {
  window: globalThis,
  HTMLElement: class extends EventTarget {
    hasAttribute() { return false; }
    toggleAttribute() {}
  },
  document: { hidden: false, createElement: stub, head: { append() {} } },
  customElements: { define: (name, cls) => { page.tag = cls; } },
  atelier: { reducedMotion: () => page.reduced, token: () => page.dur },
  getComputedStyle: () => ({ color: 'black', getPropertyValue: () => '' }),
  requestAnimationFrame: (fn) => { page.frame = fn; return 1; },
  cancelAnimationFrame: () => { page.frame = null; },
});
performance.now = () => page.now_ms;
for (const f of ['creature-geom', 'machine-geom', 'creature-base']) await import(`../../../creatures/assets/${f}.js`);
await import('./mended-manta.js');
const m = globalThis.atelierCreature.manta;

/* an element on screen, as connectedCallback leaves it */
function mount({ reduced = false, dur = '0.3s' } = {}) {
  Object.assign(page, { reduced, dur, frame: null });
  const el = new page.tag();
  Object.assign(el, { abort: {}, ready: true, visible: true, w: 800, burst_s: 0, hover: false, focused: false,
    probe: stub(), act: {}, pauser: {}, caption: node(), stage: node(), draw() { this.say(); } });
  el.reset();
  el.refresh();
  return el;
}
const FRAME_ms = 1000 / 60;
/* frames through the runtime's own tick; `each` sees every one */
const run = (seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 60) && page.frame; i++) { page.now_ms += FRAME_ms; page.frame(page.now_ms); each?.(); }
};
const press = (el) => { el.burst_s = 3; el.sync(); }; /* what the runtime's click handler does */
const hover = (el, on) => { el.hover = on; el.sync(); };
const turn = (el) => m.turnAt(el.swim.t_s);
const banking = (el) => /banking right/.test(el.caption.textContent);
/* the most one frame of an undisturbed turn changes each value: anything more is a jump */
const STEP_MAX = { roll_rad: 0, yaw_rad: 0, amp: 0 };
for (let i = 0; i < 6 * 60; i++) {
  for (const k in STEP_MAX) STEP_MAX[k] = Math.max(STEP_MAX[k], Math.abs(m.turnAt((i + 1) / 60)[k] - m.turnAt(i / 60)[k]));
}
/* the longest roll any frame of the next `seconds` reaches, in degrees */
const bank_deg = (el, seconds) => { let max = 0; run(seconds, () => { max = Math.max(max, turn(el).roll_rad * 180 / Math.PI); }); return max; };

test('hover banks once, and the caption and the drawing\'s label say what it is doing', () => {
  const el = mount();
  assert.match(el.caption.textContent, /cruising.*once every 3\.7 seconds/);
  hover(el, true);
  run(2);
  assert.match(el.caption.textContent, /banking right.*once every 3\.7 seconds/);
  assert.equal(el.stage.getAttribute('aria-label'), el.caption.textContent);
  run(4);
  assert.match(el.caption.textContent, /cruising/);
  assert.equal(el.stage.getAttribute('aria-label'), el.caption.textContent);
  assert.ok(bank_deg(el, 6) < 1, 'one turn per visit');
});

/* the everyday case: the pointer goes from the drawing to the button, or out and back, during a turn */
for (const [name, act] of [
  ['re-hovering', (el) => hover(el, true)],
  ['pressing the button', (el) => press(el)],
]) {
  test(`${name} mid-turn lets the turn finish: roll, stroke and heading never jump`, () => {
    const el = mount();
    hover(el, true);
    run(2);
    hover(el, false);
    run(0.1);
    let last = turn(el), t_s = el.swim.t_s;
    act(el);
    run(2, () => {
      const now = turn(el);
      for (const k in STEP_MAX) assert.ok(Math.abs(now[k] - last[k]) <= STEP_MAX[k] * 1.01, `${k} jumped ${last[k]} to ${now[k]}`);
      assert.ok(el.swim.t_s > t_s, 'the same turn goes on');
      last = now; t_s = el.swim.t_s;
    });
    run(4);
    assert.ok(!banking(el), 'and nothing is queued behind it');
  });
}

test('the button starts a turn every time none is under way, with the keyboard focus still on it', () => {
  const el = mount();
  el.focused = true; el.sync();
  run(6);
  for (const nth of ['first', 'second', 'third']) {
    press(el);
    assert.ok(bank_deg(el, 6) > 24, `${nth} press`);
  }
});

test('a mouse press on a resting manta banks it', () => {
  const el = mount();
  press(el);
  assert.ok(bank_deg(el, 6) > 24);
});

for (const [name, still, back] of [
  ['reduced motion is switched off', { reduced: true }, () => { page.reduced = false; }],
  ['the theme goes from brutalist to paper', { dur: '0s' }, () => { page.dur = '0.3s'; }],
]) {
  for (const [where, rest] of [
    ['with nobody near', () => {}],
    ['with the pointer resting on the drawing', (el) => { el.hover = true; }],
    ['after a press on the still', (el) => press(el)],
  ]) {
    test(`when ${name} ${where}, it cruises until someone asks for a turn`, () => {
      const el = mount(still);
      assert.equal(page.frame, null, 'a still has no frames');
      rest(el);
      back();
      el.refresh();
      assert.ok(bank_deg(el, 8) < 1);
      assert.ok(!banking(el));
      el.hover = false;
      run(0.1);
      press(el);
      assert.ok(bank_deg(el, 6) > 24, 'and it still turns when asked');
    });
  }
}
