import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('./lunar-lander.js');
const C = globalThis.atelierCreature, m = C.lander;
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);
const run = (state, seconds, held) => { for (let i = 0; i < Math.round(seconds * 60); i++) state = m.advance(state, 1 / 60, held); return state; };
const bounds = (mesh, keep = () => true) => {
  const out = [0, 1, 2].map(() => [Infinity, -Infinity]);
  for (let i = 0; i < mesh.v.length; i += 10) {
    if (!keep(mesh.v[i + 9])) continue;
    for (let k = 0; k < 3; k++) { out[k][0] = Math.min(out[k][0], mesh.v[i + k]); out[k][1] = Math.max(out[k][1], mesh.v[i + k]); }
  }
  return out;
};
const wide = ([lo, hi]) => hi - lo;
const WIKI = 'https://en.wikipedia.org/wiki/Apollo_Lunar_Module';
const ROGERS = 'https://ntrs.nasa.gov/api/citations/19730010151/downloads/19730010151.pdf';
const TIMELINE = 'https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm';

test(`7.04 m tall and 9.4 m across the deployed gear (${WIKI})`, () => {
  const [x, y, z] = bounds(m.craft());
  near(wide(y), 7.04, 0.01); near(y[0], 0, 0.001); near(wide(x), 9.4, 0.02); near(wide(z), 9.4, 0.02);
});

test(`descent stage: 4.22 m across, its deck 3.23 m above the pads' soles (${WIKI})`, () => {
  const [x, y, z] = bounds(m.descent(), (mat) => mat === C.FOIL);
  near(wide(x), 4.22, 0.01); near(wide(z), 4.22, 0.01); near(y[1], 3.23, 0.01);
});

test(`ascent stage: 2.83 m high, 4.29 m wide, 4.04 m deep on the deck (${WIKI})`, () => {
  const [x, y, z] = bounds(m.ascent());
  near(y[0], 3.23, 0.01); near(wide(y), 2.83, 0.01); near(wide(x), 4.29, 0.03); near(wide(z), 4.04, 0.03);
});

test('the ascent stage is not a mirror image of itself (NASA LM diagram: unequal side tanks)', () => {
  const [x] = bounds(m.ascent());
  assert.ok(Math.abs(x[0] + x[1]) > 0.08, `${x}`);
});

test(`four footpads 0.91 m across (${ROGERS})`, () => {
  assert.equal(m.LEGS.length, 4);
  for (const leg of m.LEGS) {
    const [x, , z] = bounds(leg.pad);
    near(wide(x), 0.91, 0.005); near(wide(z), 0.91, 0.005);
  }
});

test('every leg is a truss of at least four members, not a stick', () => {
  for (const leg of m.LEGS) assert.ok(leg.members.length >= 4, `${leg.members.length}`);
});

test(`probes 1.73 m long under three pads, none under the ladder leg (${ROGERS})`, () => {
  assert.equal(m.PROBE_m, 1.73);
  assert.deepEqual(m.LEGS.map((l) => [l.ladder, l.probe]), [[true, false], [false, true], [false, true], [false, true]]);
  near(bounds(m.probes(5))[1][0], -1.73, 0.03);
});

test('a probe folds on the surface and never goes under it', () => {
  for (const h of [1.7, 1, 0.3, 0]) assert.ok(bounds(m.probes(h))[1][0] >= -h - 0.04, `${h}`);
});

test(`braking 386 s, approach 229 s, final 140 s: 755 s from ignition (${TIMELINE})`, () => {
  const gets = ['102:33:05', '102:39:31', '102:43:20', '102:45:39.9'].map((t) => t.split(':').reduce((s, p) => s * 60 + Number(p), 0));
  assert.deepEqual(m.PHASES.map((p) => [p.name, p.s]), [['braking', 386], ['approach', 229], ['final', 140]]);
  m.PHASES.forEach((p, i) => near(p.s, gets[i + 1] - gets[i], 0.11));
  assert.equal(m.TOTAL_s, 755);
  assert.deepEqual([0, 385, 387, 614, 616, 755].map(m.phaseAt), ['braking', 'braking', 'approach', 'approach', 'final', 'final']);
});

test('played 25 times fast, the landing takes 30.2 s and the pointer may leave', () => {
  assert.equal(m.COMPRESSION, 25);
  const started = m.advance(m.rest(), 1 / 60, true);
  assert.equal(started.mode, 'landing');
  near(run(started, 10, false).play_s, 10, 0.02);
  assert.equal(run(started, 30, false).mode, 'landing');
  assert.equal(run(started, 30.4, false).mode, 'landed');
  near(m.frame(run(started, 10, false)).t_s, 250, 1);
});

test('after it has landed it lifts back to the hover', () => {
  assert.equal(run(m.advance(m.rest(), 1 / 60, true), 45, false).mode, 'hover');
});

test('nearly on its back while braking, upright for the last third (design attitude)', () => {
  assert.ok(m.pitchAt(0) >= 70);
  assert.ok(m.pitchAt(500) < m.pitchAt(400));
  near(m.pitchAt(700), 0, 1e-9);
});

test(`the engine throttles between 10 and 60 percent and stops at contact (${WIKI})`, () => {
  let off = false;
  for (let t = 0; t <= 755; t++) {
    const f = m.frame({ mode: 'landing', play_s: t / 25, clock_s: 0 });
    if (f.contact) { off = true; assert.equal(f.throttle, 0); } else {
      assert.ok(!off, 'the contact light went out again');
      assert.ok(f.throttle >= 0.1 && f.throttle <= 0.6, `${f.throttle} at ${t}`);
      assert.ok(f.h_m > m.PROBE_m, `unlit at ${f.h_m} m`);
    }
  }
  assert.ok(off);
});

test('the still: probes just touching, dust out, contact light on', () => {
  const f = m.frame(m.STILL);
  assert.ok(f.h_m <= m.PROBE_m && f.h_m > m.PROBE_m - 0.1, `${f.h_m}`);
  assert.ok(f.dust > 0.5 && f.contact);
});

test('one thing is in the accent: the contact light, and only once it is lit', () => {
  const lit = (state) => { const s = m.scene(state); return s.mesh.v.filter((v, i) => i % 10 === 9 && (v === 4 || v === 5)).length; };
  assert.equal(lit(m.rest()), 0);
  assert.ok(lit(m.STILL) > 0);
});

test('the frame holds the craft, its plume and dust through the whole cycle', () => {
  const states = [m.STILL, ...Array.from({ length: 8 }, (_, i) => ({ ...m.rest(), clock_s: i * 0.7 })),
    ...Array.from({ length: 62 }, (_, i) => ({ mode: 'landing', play_s: i / 2, clock_s: i / 2 })),
    ...[1, 4.9, 5.5, 6.5].map((s) => ({ mode: 'landed', play_s: s, clock_s: s }))];
  let widest = 0;
  for (const state of states) {
    const { view, mesh, ghosts } = m.scene(state);
    const yaw = view.yaw * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
    const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
    for (const part of [mesh, ...ghosts]) for (let i = 0; i < part.v.length; i += 10) {
      const p = [part.v[i] - view.at[0], part.v[i + 1] - view.at[1], part.v[i + 2] - view.at[2]];
      const x = C.v.dot(p, right) / (view.span[0] / 2), y = C.v.dot(p, up) / (view.span[1] / 2);
      assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1, `cropped ${x.toFixed(2)} ${y.toFixed(2)} in ${JSON.stringify(state)}`);
      widest = Math.max(widest, Math.abs(x));
    }
  }
  assert.ok(widest > 0.7, `lost in its frame: ${widest}`);
});

test('building a frame leaves the cached craft as it was', () => {
  const first = m.scene(m.STILL).mesh.v.slice();
  m.scene({ mode: 'landing', play_s: 2, clock_s: 2 });
  assert.deepEqual(m.scene(m.STILL).mesh.v, first);
});

const at = (play_s) => ({ mode: 'landing', play_s, clock_s: play_s });

test('the tip into braking is eased over at least 3 s of played time', () => {
  const full = m.pitchAt(37.5);
  assert.ok(m.frame(at(1.5)).pitch < 0.5 * full, `${m.frame(at(1.5)).pitch}`);
  assert.ok(m.frame(at(3)).pitch < 0.93 * full, `${m.frame(at(3)).pitch}`);
  for (let i = 1; i < 6 * 60; i++) assert.ok(Math.abs(m.frame(at((i + 1) / 60)).pitch - m.frame(at(i / 60)).pitch) < 0.8, `jumps at ${i / 60} s`);
});

test('braking visibly changes: near horizontal, then rising at least 20 degrees', () => {
  assert.ok(m.pitchAt(0) >= 80);
  assert.ok(m.pitchAt(0) - m.pitchAt(386) >= 20);
});

test('braking is seen in profile, the landing from the front quarter', () => {
  assert.ok(m.scene(at(8)).view.yaw >= 75, `${m.scene(at(8)).view.yaw}`);
  near(m.scene(at(29.5)).view.yaw, 32, 1);
});

test('the ground comes into the frame during braking', () => {
  const { view } = m.scene(at(15));
  assert.ok(view.at[1] - view.span[1] / 2 < -1, `bottom of the frame at ${view.at[1] - view.span[1] / 2}`);
  assert.ok(m.frame(at(4)).h_m - m.frame(at(15)).h_m > 2);
});

test('craters stream under it while it brakes and stand still for the touchdown', () => {
  assert.notDeepEqual(m.ground(200).v, m.ground(201).v);
  assert.deepEqual(m.ground(660).v, m.ground(755).v);
});

test('dust is raised only from about 10 m down', () => {
  let from = null;
  for (let p = 0; p <= 30.2; p += 0.1) {
    const f = m.frame(at(p));
    if (f.dust > 0) { from ??= f.alt_m; assert.ok(f.alt_m <= 10, `dust at ${f.alt_m} m`); }
  }
  assert.ok(from > 6, `first dust at ${from} m`);
});

test('the belly is bare metal: the foil is on the side walls only', () => {
  const low = m.descent(), keep = [];
  for (let i = 0; i < low.v.length; i += 10) if (low.v[i + 9] !== C.FOIL && low.v[i + 1] < 1.499) keep.push(...low.v.slice(i, i + 10));
  near(wide(bounds({ v: keep })[0]), 4.22, 0.15);
  /* the beams alone span that too: a plate also reaches out on the diagonals */
  assert.ok(keep.some((_, i) => i % 10 === 0 && Math.min(Math.abs(keep[i]), Math.abs(keep[i + 2])) > 0.8), 'no plate, only beams');
});

test('two small windows on canted facets: each leans back and turns outward (NASA LM diagram)', () => {
  const panes = m.WINDOWS;
  assert.equal(panes.length, 2);
  for (const { points, normal } of panes) {
    assert.ok(normal[0] * Math.sign(points[0][0]) > 0.2 && normal[1] > 0.05, `${normal}`);
    for (let i = 0; i < 3; i++) assert.ok(C.v.len(C.v.sub(points[i], points[(i + 1) % 3])) <= 0.65);
  }
});
