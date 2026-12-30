// The element on the real creature-base tick, with only the DOM, the clock and the drawing stubbed.
// Run: node --test plugin/skills/scifi/pieces/pulse-ship/pulse-ship.element.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

const page = { reduced: false, dur: '0.3s', speed: '', now_ms: 0, frame: null, tag: null };
const stub = () => ({ children: [{}, {}, {}], getContext: () => ({ clearRect() {}, fillRect() {}, getImageData: () => ({ data: [0, 0, 0, 255] }) }) });
Object.assign(globalThis, {
  window: globalThis,
  HTMLElement: class extends EventTarget {
    attrs = new Set();
    hasAttribute(name) { return this.attrs.has(name); }
    toggleAttribute(name, on) { this.attrs[on ? 'add' : 'delete'](name); }
  },
  document: { hidden: false, createElement: stub, head: { append() {} } },
  customElements: { define: (name, cls) => { page.tag = cls; } },
  atelier: { reducedMotion: () => page.reduced, token: () => page.dur },
  getComputedStyle: () => ({ color: 'black', getPropertyValue: (name) => (name === '--creature-speed' ? page.speed : '') }),
  requestAnimationFrame: (fn) => { page.frame = fn; return 1; },
  cancelAnimationFrame: () => { page.frame = null; },
});
performance.now = () => page.now_ms;
for (const f of ['creature-geom', 'machine-geom', 'creature-base']) await import(`../../../creatures/assets/${f}.js`);
await import('./pulse-ship.js');

/* an element on screen, as connectedCallback leaves it, that records its pulses */
function mount({ reduced = false, dur = '0.3s', speed = '' } = {}) {
  Object.assign(page, { reduced, dur, speed, frame: null });
  const el = new page.tag();
  Object.assign(el, { abort: {}, ready: true, visible: true, w: 800, burst_s: 0, hover: false, focused: false,
    probe: stub(), act: {}, pauser: {}, draw() {} });
  el.heard = [];
  el.addEventListener('pulse', (e) => el.heard.push([e.detail.fired, e.detail.of]));
  el.reset();
  el.refresh();
  return el;
}
/* frames at 60 a second (or whatever frame_ms says), through the runtime's own tick */
const run = (seconds, frame_ms = 1000 / 60) => {
  for (let t = 0; t < seconds * 1000 && page.frame; t += frame_ms) { page.now_ms += frame_ms; page.frame(page.now_ms); }
};
const press = (el) => { el.burst_s = 3; }; /* what the runtime's click handler does */
const EACH_ONCE = [1, 2, 3, 4, 5, 6].map((k) => [k, 6]);

test('pulse fires once for each charge, in order', () => {
  const el = mount();
  run(2);
  assert.deepEqual(el.heard, [], 'nothing before someone starts it');
  press(el);
  run(20);
  assert.deepEqual(el.heard, EACH_ONCE);
  assert.equal(el.engine_s, null, 'and it comes to rest');
});

for (const [name, still, back] of [
  ['reduced motion is switched off', { reduced: true }, () => { page.reduced = false; }],
  ['the theme goes from brutalist to paper', { dur: '0s' }, () => { page.dur = '0.3s'; }],
]) {
  test(`when ${name}, the ship is at rest and fires nothing until someone starts it`, () => {
    const el = mount(still);
    assert.notEqual(el.engine_s, null, 'the still is mid-launch');
    back();
    el.refresh();
    assert.equal(el.engine_s, null, 'at rest at once, even if no frame follows');
    run(15);
    assert.deepEqual(el.heard, []);
    assert.equal(el.engine_s, null);
    press(el);
    run(20);
    assert.deepEqual(el.heard, EACH_ONCE, 'and it still starts when asked');
  });
}

test('a pointer already over the ship when motion returns does not start it', () => {
  const el = mount({ reduced: true });
  el.hover = true;
  page.reduced = false;
  el.refresh();
  run(5);
  assert.deepEqual(el.heard, []);
});

for (const speed of ['20', '1000']) {
  test(`at --creature-speed ${speed} a frame longer than a pulse still reports every charge`, () => {
    const el = mount({ speed });
    press(el);
    run(3, 100);
    assert.deepEqual(el.heard, EACH_ONCE);
  });
}

test('pressing the button again while it still has the keyboard focus starts another run', () => {
  const el = mount();
  el.focused = true;
  run(20);
  assert.deepEqual(el.heard, EACH_ONCE, 'the focus itself starts one');
  el.heard.length = 0;
  press(el);
  run(20);
  assert.deepEqual(el.heard, EACH_ONCE);
});
