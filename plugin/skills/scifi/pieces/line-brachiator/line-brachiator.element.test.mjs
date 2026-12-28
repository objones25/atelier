// The element on the real creature-base lifecycle and tick, with the DOM, the clock and the GL drawing stubbed.
// Run: node --test plugin/skills/scifi/pieces/line-brachiator/line-brachiator.element.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

const page = { reduced: false, dur: '0.3s', vars: {}, webgl: true, width: 800, now_ms: 0, frame: null, tag: null };

class Node_ extends EventTarget {
  attrs = new Map();
  kids = [];
  get children() { return this.kids; }
  dataset = {};
  textContent = '';
  hidden = false;
  style = { setProperty() {} };
  classList = { add() {} };
  get localName() { return 'line-brachiator'; }
  get clientWidth() { return page.width; }
  get clientHeight() { return page.width / 2; }
  get firstChild() { return this.kids[0]; }
  appendChild(e) { this.kids.push(e); return e; }
  insertBefore(e, at) { this.kids.splice(this.kids.indexOf(at), 0, e); return e; }
  contains(e) { return e === this || this.kids.some((k) => k.contains(e)); }
  focus() { globalThis.document.activeElement = this; }
  matches() { return false; }
  remove() {}
  getContext() { return page.webgl ? { getExtension: () => null, deleteFramebuffer() {}, deleteTexture() {}, deleteRenderbuffer() {}, clearRect() {}, fillRect() {}, getImageData: () => ({ data: [0, 0, 0, 255] }) } : null; }
  getAttribute(name) { return this.attrs.get(name) ?? null; }
  hasAttribute(name) { return this.attrs.has(name); }
  setAttribute(name, value) { this.change(name, () => this.attrs.set(name, String(value))); }
  removeAttribute(name) { this.change(name, () => this.attrs.delete(name)); }
  toggleAttribute(name, on) { if (on) this.setAttribute(name, ''); else this.removeAttribute(name); }
  change(name, make) {
    const was = this.getAttribute(name);
    make();
    if (this.constructor.observedAttributes?.includes(name)) this.attributeChangedCallback(name, was, this.getAttribute(name));
  }
}
const observer = class { observe() {} disconnect() {} };
Object.assign(globalThis, {
  window: globalThis,
  devicePixelRatio: 1,
  HTMLElement: Node_,
  document: Object.assign(new EventTarget(), { hidden: false, readyState: 'complete', activeElement: null, createElement: () => new Node_(), head: { append() {} } }),
  customElements: { define: (name, cls) => { page.tag = cls; } },
  atelier: { reducedMotion: () => page.reduced, token: () => page.dur, onTheme: () => () => {} },
  matchMedia: () => new EventTarget(),
  IntersectionObserver: observer,
  ResizeObserver: observer,
  getComputedStyle: () => ({ color: 'black', getPropertyValue: (name) => page.vars[name] ?? '' }),
  requestAnimationFrame: (fn) => { page.frame = fn; return 1; },
  cancelAnimationFrame: () => { page.frame = null; },
});
performance.now = () => page.now_ms;
for (const f of ['creature-geom', 'machine-geom', 'creature-base']) await import(`../../../creatures/assets/${f}.js`);
await import('./line-brachiator.js');

/* everything that needs a real GL context; the rest of the element is its own */
function element(attrs = {}, setup = {}) {
  Object.assign(page, { reduced: false, dur: '0.3s', vars: {}, webgl: true, width: 800, frame: null }, setup);
  globalThis.document.activeElement = null;
  const el = new page.tag();
  el.build_gl = () => { el.ready = true; };
  el.target = () => ({});
  el.draw = () => { if (el.ready) el.say(); };
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  return el;
}
/* on screen, as the intersection observer would have it */
function connect(el) {
  el.connectedCallback();
  el.visible = true;
  el.sync();
  return el;
}
const mount = (attrs, setup) => connect(element(attrs, setup));
const run = (seconds, each) => {
  for (let i = 0; i < seconds * 60 && page.frame; i++) { each?.(i); page.now_ms += 1000 / 60; page.frame(page.now_ms); }
};
const aria = (el) => Object.fromEntries(['role', 'aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'].map((a) => [a, el.stage.getAttribute(a)]));
const hand_pct = (el) => (el.now.pivot / el.lay.length_m + 0.5) * 100;
const share = (css) => parseFloat(css);

test('a progressbar named by the label, whose value and text follow `value`', () => {
  const el = mount({ label: 'Release', value: '40' });
  assert.deepEqual(aria(el), { role: 'progressbar', 'aria-label': 'Release', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '40', 'aria-valuetext': 'Maintenance robot hanging from the line at 40 percent.' });
  assert.equal(el.readout.textContent, '40%');
  el.value = 60;
  assert.equal(aria(el)['aria-valuenow'], '60');
  assert.match(aria(el)['aria-valuetext'], /swinging .* 60 percent/);
  el.setAttribute('label', 'Rollout');
  assert.equal(aria(el)['aria-label'], 'Rollout');
  el.value = null;
  assert.equal(aria(el)['aria-valuenow'], null);
  assert.equal(el.readout.textContent, 'No value yet');
});

test('the same value streamed ten times a second still arrives', () => {
  const el = mount({ value: '0' });
  run(12, (i) => { if (i % 6 === 0) el.value = 90; });
  assert.ok(Math.abs(hand_pct(el) - 90) < 1e-6, `${hand_pct(el)}`);
  assert.equal(share(el.done.style.width).toFixed(3), '90.000');
});

for (const [name, still, back] of [
  ['reduced motion is switched off', { reduced: true }, () => { page.reduced = false; }],
  ['the theme goes from brutalist to paper', { dur: '0s' }, () => { page.dur = '0.3s'; }],
]) {
  for (const hover of [false, true]) {
    test(`when ${name}${hover ? ' under a resting pointer' : ''}, the robot hangs at the value and stays`, () => {
      const el = mount({ value: '99' }, still);
      assert.ok(el.now.still, 'the still pose');
      el.hover = hover;
      back();
      el.refresh();
      assert.ok(!el.now.still, 'the still is put away at once');
      let most = 0;
      run(8, () => { most = Math.max(most, Math.abs(hand_pct(el) - 99)); });
      assert.ok(most < 1e-6, `the hand strayed ${most} percent`);
      assert.equal(share(el.done.style.width).toFixed(3), '99.000');
    });
  }
}

test('with nothing moving, a new value is where the robot is, not somewhere it sets out for', () => {
  const el = mount({ value: '10' });
  el.paused = true;
  el.value = 80;
  assert.equal(el.now.mode, 'hang');
  assert.ok(Math.abs(hand_pct(el) - 80) < 1e-6, `${hand_pct(el)}`);
});

test('an empty string is no value, and nothing throws', () => {
  const el = mount({ value: '40' });
  el.value = '';
  assert.equal(el.getAttribute('value'), null);
  assert.equal(el.value, null);
  run(1);
});

test('a `value` set before the element was upgraded is kept, and later ones are followed', () => {
  const el = element();
  Object.defineProperty(el, 'value', { value: 40, writable: true, enumerable: true, configurable: true });
  connect(el);
  assert.equal(el.getAttribute('value'), '40');
  el.value = 70;
  assert.equal(aria(el)['aria-valuenow'], '70');
});

test('an invalid value is reported once and leaves the element working', () => {
  const el = element();
  assert.throws(() => el.setAttribute('value', '120'), RangeError);
  connect(el);
  assert.equal(el.readout.textContent, 'No value yet');
  el.value = 50;
  assert.equal(aria(el)['aria-valuenow'], '50');
  assert.throws(() => el.setAttribute('value', 'soon'), RangeError);
  assert.equal(el.value, 50, 'the last good value');
  run(1);
});

test('without WebGL2 the rule is still laid out, with the value on it', () => {
  const el = element({ value: '40' }, { webgl: false });
  assert.throws(() => connect(el), /needs WebGL2/);
  assert.ok(share(el.rule.style.width) > 500, `${el.rule.style.width}`);
  assert.equal(share(el.done.style.width), 40);
  const note = el.caption.textContent;
  el.value = 60;
  assert.equal(share(el.done.style.width), 60);
  assert.equal(el.caption.textContent, note, 'the note about WebGL2 stays');
});

test('`refresh()` after `--creature-scale` changes lays the rule again', () => {
  const el = mount({ value: '40' });
  const was = share(el.rule.style.width);
  page.vars['--creature-scale'] = '0.6';
  el.refresh();
  assert.ok(Math.abs(share(el.rule.style.width) - was * 0.6) < 0.01, `${el.rule.style.width} from ${was}px`);
});

test('a resize mid-travel leaves the robot where it was on the rule, still on its way', () => {
  const el = mount({ value: '0' }, { width: 900 });
  el.value = 100;
  run(2);
  const was = hand_pct(el), length = el.lay.length_m;
  assert.ok(was > 0 && was < 100);
  page.width = 1150;
  el.fit();
  assert.notEqual(el.lay.length_m, length, 'the rule did change length');
  assert.ok(Math.abs(hand_pct(el) - was) < 1e-6, `${was} to ${hand_pct(el)}`);
  run(12);
  assert.ok(Math.abs(hand_pct(el) - 100) < 1e-6);
});

for (const [name, hide] of [
  ['`value` is removed', (el) => el.removeAttribute('value')],
  ['reduced motion comes on', (el) => { page.reduced = true; el.refresh(); }],
]) {
  test(`when ${name}, focus on a button that goes away moves to the progressbar`, () => {
    for (const button of ['act', 'pauser']) {
      const el = mount({ value: '40' });
      el[button].focus();
      hide(el);
      assert.equal(el[button].hidden, true);
      assert.equal(globalThis.document.activeElement, el.stage);
    }
    const el = mount({ value: '40' });
    hide(el);
    assert.equal(globalThis.document.activeElement, null, 'focus is not taken from elsewhere');
  });
}
