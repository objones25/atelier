// Run: node --test plugin/skills/structures/assets/facade.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('./facade.js');
const { split, hatch, facade } = globalThis.structuresFacade;
const marksOf = (f, part) => f.marks.filter((m) => m.part === part);
const box = (m) => {
  const xs = m.pts.map((p) => p[0]), ys = m.pts.map((p) => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
};

const many = Array.from({ length: 80 }, (_, i) => facade({ bays: 5, floors: 2, seed: i + 1 }));
const LETTERED = ['parapet', 'cornice', 'pediment', 'window', 'balcony', 'mezzanine', 'quoin', 'door'];

test('split: fixed sizes keep theirs, flex shares the rest, too little room throws', () => {
  assert.deepEqual(split(10, [{ name: 'q', size: 1 }, { name: 'bay', flex: 1 }, { name: 'bay', flex: 3 }, { name: 'q', size: 1 }]),
    [{ name: 'q', at: 0, size: 1 }, { name: 'bay', at: 1, size: 2 }, { name: 'bay', at: 3, size: 6 }, { name: 'q', at: 9, size: 1 }]);
  assert.throws(() => split(1, [{ name: 'a', size: 2 }]), RangeError);
});

test('floors stack bottom to top: base 1.25, piano nobile, mezzanine 0.6, upper, cornice, parapet', () => {
  const f = facade({ bays: 5, floors: 2 });
  assert.deepEqual(f.floors.map((x) => x.kind), ['base', 'noble', 'mezzanine', 'upper', 'upper', 'cornice', 'parapet']);
  const unit = f.floors[3].h;
  assert.equal(f.floors[0].h, 1.25 * unit);
  assert.equal(f.floors[2].h, 0.6 * unit);
  f.floors.reduce((y, x) => { assert.ok(Math.abs(x.y - y) < 1e-9); return y + x.h; }, 0);
  assert.ok(Math.abs(f.height - f.floors.at(-1).y - f.floors.at(-1).h) < 1e-9);
});

test('3, 5 or 7 bays; the centre bay holds the door and the balcony', () => {
  assert.throws(() => facade({ bays: 4 }), RangeError);
  assert.throws(() => facade({ floors: 0 }), RangeError);
  for (const bays of [3, 5, 7]) {
    const f = facade({ bays });
    for (const part of ['door', 'balcony']) {
      const bs = marksOf(f, part).map(box);
      assert.ok(bs.length, part);
      for (const b of bs) assert.ok(Math.abs(b.x + b.w / 2 - f.width / 2) < 0.2, `${part} is centred`);
    }
  }
});

test('openings are about 1 to 1.8, and pediments alternate along a floor and swap on the floor above', () => {
  // the seed picks the window head; this is about the pedimented fronts
  const f = many.find((x) => x.style.head === 'pediment');
  const glass = marksOf(f, 'window').filter((m) => m.role === 'opening' && f.floors[m.floor].kind === 'upper').map(box);
  assert.equal(glass.length, 10);
  for (const b of glass) assert.ok(b.h / b.w > 1.6 && b.h / b.w < 2, `${b.h / b.w}`);
  const row = (i) => marksOf(f, 'pediment').filter((m) => m.floor === i).sort((a, b) => box(a).x - box(b).x).map((m) => m.shape);
  assert.deepEqual(row(1), ['triangle', 'segment', 'triangle', 'segment', 'triangle']);
  assert.deepEqual(row(3), ['segment', 'triangle', 'segment', 'triangle', 'segment']);
});

test('line weight follows depth: ground heaviest, then outline, openings, detail', () => {
  const f = facade({});
  assert.ok(marksOf(f, 'ground').every((m) => m.weight === 'ground'));
  assert.ok(marksOf(f, 'outline').every((m) => m.weight === 'profile'));
  assert.ok(f.marks.filter((m) => m.role === 'opening').every((m) => m.weight === 'opening'));
  assert.ok(f.marks.filter((m) => m.role === 'shade').every((m) => m.weight === 'detail' && m.stage === 5));
  assert.equal(marksOf(f, 'ground')[0].stage, 0);
});

test('same seed, same building; other seeds differ; one open shutter and one drawn blind', () => {
  const a = facade({ seed: 1 }), b = facade({ seed: 1 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.marks, facade({ seed: 2 }).marks);
  assert.equal(a.marks.filter((m) => m.role === 'shutter-open').length, 1);
  assert.equal(new Set(a.marks.filter((m) => m.role === 'blind').map((m) => m.bay + ':' + m.floor)).size, 1);
});

test('site plan: equal 3.2 m storeys, every mark belongs to one, so a building can be shown part built', () => {
  const f = facade({ plan: 'site', floors: 22, bays: 5 });
  assert.equal(f.floors.length, 22);
  assert.ok(f.floors.every((x) => x.h === 3.2));
  for (const m of f.marks) if (m.part !== 'ground') {
    const b = box(m), s = f.floors[m.floor];
    assert.ok(b.y >= s.y - 1e-9 && b.y + b.h <= s.y + s.h + 1e-9, `${m.part} on floor ${m.floor}`);
  }
});

test('hatch: parallel strokes that stay inside their rectangle', () => {
  for (const angle of [45, 90, 0, 135]) {
    const lines = hatch(1, 2, 4, 3, angle, 0.5);
    assert.ok(lines.length > 3, `${angle}`);
    for (const l of lines) for (const [x, y] of l) assert.ok(x >= 1 - 1e-9 && x <= 5 + 1e-9 && y >= 2 - 1e-9 && y <= 5 + 1e-9);
  }
  assert.throws(() => hatch(0, 0, 1, 1, 45, 0), RangeError);
});

test('seed varies bay rhythm, window heads, sashes, cornice, ground floor, wall, corners and roof', () => {
  const traits = { rhythm: 3, head: 3, sash: 3, cornice: 3, base: 3, wall: 3, corner: 2, roof: 3 };
  for (const [trait, n] of Object.entries(traits)) assert.equal(new Set(many.map((f) => f.style[trait]).filter(Boolean)).size, n, trait);
  // and the choice reaches the drawing: each pair of values draws that trait's part differently
  const sig = (f, parts) => JSON.stringify(f.marks.filter((m) => parts.includes(m.part)).map((m) => m.pts.map((p) => p.map((v) => v.toFixed(2)))));
  const parts = { rhythm: ['window'], head: ['pediment'], sash: ['window'], cornice: ['cornice'], base: ['base'], wall: ['wall'], corner: ['quoin'], roof: ['parapet'] };
  for (const [trait, p] of Object.entries(parts)) {
    const seen = new Map(many.map((f) => [f.style[trait], sig(f, p)]));
    assert.equal(new Set(seen.values()).size, seen.size, trait);
  }
});

test('every style keeps the eight lettered parts, a centred door and balcony, and the same width', () => {
  for (const f of many) {
    for (const part of LETTERED) assert.ok(marksOf(f, part).length, `${part} in ${JSON.stringify(f.style)}`);
    for (const part of ['door', 'balcony']) for (const b of marksOf(f, part).map(box)) assert.ok(Math.abs(b.x + b.w / 2 - f.width / 2) < 0.2, part);
    assert.equal(f.width, many[0].width);
  }
});

test('site plan floors differ: storefronts, a tall first floor with pediments, banded uppers, a cornice only on top', () => {
  const f = facade({ plan: 'site', floors: 12, bays: 5 });
  const on = (part) => [...new Set(marksOf(f, part).map((m) => m.floor))].sort((a, b) => a - b);
  assert.deepEqual(on('shop'), [0]);
  assert.deepEqual(on('pediment'), [1]);
  assert.deepEqual(on('band'), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(on('cornice'), [11]);
  const tall = (floor) => Math.max(...f.marks.filter((m) => m.floor === floor && m.role === 'opening').map((m) => box(m).h));
  assert.ok(tall(1) > tall(2) && tall(11) < tall(2), `${tall(1)} ${tall(2)} ${tall(11)}`);
  assert.ok(marksOf(f, 'window').length > 0);
});

test('glazing by tower type: curtain wall fills its cells, punched windows leave wall between, banded runs right across', () => {
  const { glazing } = globalThis.structuresFacade;
  const curtain = glazing('curtain', 40, 4), punched = glazing('punched', 40, 5), banded = glazing('banded', 40, 5);
  assert.ok(curtain.length > punched.length && punched.length > 2);
  assert.ok(curtain[0].h / 4 >= 0.65);
  assert.ok(punched[1].x - (punched[0].x + punched[0].w) >= punched[0].w, 'more wall than glass');
  assert.ok(Math.abs(banded.reduce((s, p) => s + p.w, 0) - 40) < 1e-9 && banded[0].h / 5 <= 0.5);
  for (const panes of [curtain, punched, banded]) for (const p of panes) assert.ok(p.x >= 0 && p.x + p.w <= 40 + 1e-9);
  assert.throws(() => glazing('stained', 40, 4), RangeError);
});

test('node and html: make an element, fill it, append it to the parent when there is one', () => {
  const made = (ns, tag) => ({ ns, tag, attrs: {}, kids: [], setAttribute(k, v) { this.attrs[k] = v; }, append(el) { this.kids.push(el); } });
  globalThis.document = { createElement: (tag) => made(null, tag), createElementNS: made };
  try {
    const { node, html } = globalThis.structuresFacade;
    const svg = node('svg', { width: 4 });
    const line = node('path', { d: 'M0 0' }, svg);
    assert.deepEqual([svg.ns, svg.tag, svg.attrs, svg.kids], ['http://www.w3.org/2000/svg', 'svg', { width: 4 }, [line]]);
    const div = html('div', { className: 'x' });
    const span = html('span', { textContent: 'a' }, div);
    assert.deepEqual([div.ns, div.className, span.textContent, div.kids], [null, 'x', 'a', [span]]);
  } finally {
    delete globalThis.document;
  }
});
