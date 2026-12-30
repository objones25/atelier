import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('../../../creatures/assets/vehicle-geom.js');
await import('../../../creatures/assets/turntable.js');
await import('./light-plane.js');
const C = globalThis.atelierCreature, m = C.lightPlane;

/* sources */
const POH = 'https://kerrville.cap.gov/media/cms/Cessna_172R_POH_712F3D6CCB3C7.pdf';
const TCDS = 'https://www.caa.co.uk/Documents/Download/3934/ca692457-336e-4190-840e-cd26cf498935/3660';
const FAA = 'https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/airplane_handbook/04_afh_ch3.pdf';
const RATE = 'https://en.wikipedia.org/wiki/Standard_rate_turn';

const near = (a, b, eps, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} is not ${b}`);
const pct = (a, b, what) => near(a, b, Math.abs(b) * 0.03, what);
const bounds = (...meshes) => {
  const out = [0, 1, 2].map(() => [Infinity, -Infinity]);
  for (const mesh of meshes) for (let i = 0; i < mesh.v.length; i += 10) for (let k = 0; k < 3; k++) {
    out[k][0] = Math.min(out[k][0], mesh.v[i + k]); out[k][1] = Math.max(out[k][1], mesh.v[i + k]);
  }
  return out;
};
const wide = ([lo, hi]) => hi - lo;
/* the vertex of a mesh that is furthest along `axis` */
const most = (mesh, score) => {
  let best = null, top = -Infinity;
  for (let i = 0; i < mesh.v.length; i += 10) { const p = mesh.v.slice(i, i + 3), s = score(p); if (s > top) { top = s; best = p; } }
  return best;
};
const level = () => ({ flaps_deg: 0, ail_left_deg: 0, ail_right_deg: 0, rudder_deg: 0, elevator_deg: 0 });
const whole = () => [...Object.values(m.parts()), ...Object.values(m.surfaces(level()))];
const run = (state, seconds, held = false, flaps = 0, each) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) { state = m.advance(state, 1 / 60, held, flaps); each?.(state, (i + 1) / 60); }
  return state;
};
const turning = () => m.advance(m.rest(0), 1 / 60, true, 0);

test(`span 10.998 m and propeller 75 in (1.905 m) (${TCDS}, ${POH})`, () => {
  near(wide(bounds(m.parts().wing, m.surfaces(level()).aileron_left, m.surfaces(level()).aileron_right)[2]), 10.998, 0.05);
  const p = m.propeller(0);
  let r = 0;
  for (let i = 0; i < p.v.length; i += 10) r = Math.max(r, Math.hypot(p.v[i + 1], p.v[i + 2]));
  near(2 * r, 1.905, 0.04);
});

test(`tail span 11 ft 4 in (3.45 m) and wheelbase 65 in (1.65 m) (${POH})`, () => {
  const s = m.surfaces(level());
  pct(wide(bounds(m.parts().tail, s.elevator)[2]), 3.45, 'tail span');
  pct(m.WHEELS.nose[0] - m.WHEELS.main[0], 1.651, 'wheelbase');
});

/* measured from Figure 1-1 of the handbook, side view levelled; read in pixels, so estimated */
test(`proportions of the built mesh: length to span and to height, within 3% of Figure 1-1 (${POH})`, () => {
  const [x, y, z] = bounds(...whole());
  pct(wide(x) / wide(z), 8.02 / 10.96, 'length : span');
  pct(wide(x) / wide(y), 8.02 / (1.87 + 1.23), 'length : height'); /* beacon top over nose tyre bottom */
});

test(`landmarks: fin top, strut upper end, wing leading edge, track (${POH})`, () => {
  const fin = most(m.parts().fin, (p) => p[1]);
  near(fin[1] - 0, 1.87, 0.05, 'beacon top above the hub');
  pct(1.93 - fin[0], 1.93 + 5.54, 'spinner tip to beacon');
  const top = most(m.parts().strut, (p) => p[1] + 1e-3 * p[0]);
  near(top[1], 0.67, 0.06, 'strut top y'); near(Math.abs(top[2]), 2.45, 0.075, 'strut top z'); near(top[0], -0.24, 0.1, 'strut top x');
  pct(most(m.parts().wing, (p) => p[0])[0] - m.WHEELS.main[0], 0.85, 'wing leading edge ahead of the main axle');
  pct(2 * m.WHEELS.main[2], 2.55, 'track');
});

test(`every surface stays inside its data-sheet range through cruise and turns (${TCDS})`, () => {
  assert.deepEqual(m.RANGE, { aileron: [-15, 20], elevator: [-23, 28], rudder: [-16.17, 16.17], flaps: [0, 30] });
  const seen = (s) => {
    for (const [k, range] of [['ail_left_deg', m.RANGE.aileron], ['ail_right_deg', m.RANGE.aileron], ['rudder_deg', m.RANGE.rudder], ['elevator_deg', m.RANGE.elevator], ['flaps_deg', m.RANGE.flaps]]) {
      assert.ok(s[k] >= range[0] && s[k] <= range[1], `${k} ${s[k]}`);
    }
    if (s.ail_left_deg * s.ail_right_deg > 0.01) assert.fail(`ailerons move together: ${s.ail_left_deg} ${s.ail_right_deg}`);
  };
  run(run(turning(), 30, true, 30, seen), 30, false, 0, seen);
});

test('positive surface angles move the trailing edge: ailerons and elevator up, flaps down, rudder to the right', () => {
  const still = m.surfaces(level());
  const moved = (name, key, k, angle = 10) => {
    const after = m.surfaces({ ...level(), [key]: angle })[name];
    let sum = 0;
    for (let i = k; i < after.v.length; i += 10) sum += after.v[i] - still[name].v[i];
    return sum;
  };
  assert.ok(moved('aileron_left', 'ail_left_deg', 1) > 0);
  assert.ok(moved('aileron_right', 'ail_right_deg', 1) > 0);
  assert.ok(moved('elevator', 'elevator_deg', 1) > 0);
  assert.ok(moved('flap_left', 'flaps_deg', 1) < 0 && moved('flap_right', 'flaps_deg', 1) < 0);
  assert.ok(moved('rudder', 'rudder_deg', 2) > 0); /* right is +z */
});

test(`a left roll is left aileron up, right down, left rudder, and it yaws left (${FAA})`, () => {
  const early = run(turning(), 1.2, true);
  assert.ok(early.ail_left_deg > 4 && early.ail_right_deg < -4, `${early.ail_left_deg} ${early.ail_right_deg}`);
  assert.ok(early.rudder_deg < -3 && early.elevator_deg > 1);
  assert.ok(early.bank_deg < -1, `left wing down is negative bank, got ${early.bank_deg}`);
  assert.ok(early.heading_deg < 0, `turning left, got ${early.heading_deg}`);
});

test(`rudder cancels adverse yaw: with it the nose stays on the path, without it the nose swings the wrong way (${FAA})`, () => {
  const rolling = { ...level(), ail_left_deg: 12, ail_right_deg: -10 };
  assert.ok(m.slipRate_dps({ ...rolling, rudder_deg: 0 }) > 1, 'rolling left, adverse yaw takes the nose right');
  near(m.slipRate_dps({ ...rolling, rudder_deg: -10 }), 0, 0.3);
  assert.ok(m.slipRate_dps({ ...level(), rudder_deg: 10 }) > 0);
});

test('the surfaces move first, then the aircraft answers', () => {
  const s = run(turning(), 0.25, true);
  assert.ok(Math.abs(s.ail_left_deg) > 4, `${s.ail_left_deg}`);
  assert.ok(Math.abs(s.bank_deg) < 0.6, `${s.bank_deg}`);
});

test(`standard rate: 18.5 degrees of bank at 122 kn turns 3 degrees a second (${RATE})`, () => {
  near(m.turnRate_dps(18.5, 122 * 0.514444), 3, 0.05);
  near(m.turnRate_dps(-18.5, 122 * 0.514444), -3, 0.05);
  const held = run(turning(), 8, true);
  assert.equal(held.mode, 'hold');
  near(held.bank_deg, -18.5, 0.5);
  near((run(held, 1, true).heading_deg - held.heading_deg), -3, 0.15);
});

test('roll in, hold, roll out, back to level: once started it runs to the end without the pointer', () => {
  const modes = [];
  const end = run(turning(), 25, false, 0, (s) => { if (s.mode !== modes.at(-1)) modes.push(s.mode); });
  assert.deepEqual(modes, ['roll-in', 'hold', 'roll-out', 'cruise']);
  assert.ok(Math.abs(end.bank_deg) <= 2.5, `${end.bank_deg}`);
});

test('cruising in light air: bank stays within about 2 degrees, the surfaces at work', () => {
  let most_deg = 0, worked = 0;
  run(m.rest(0), 20, false, 0, (s) => { most_deg = Math.max(most_deg, Math.abs(s.bank_deg)); worked = Math.max(worked, Math.abs(s.ail_left_deg)); });
  assert.ok(most_deg > 1 && most_deg < 2.5, `${most_deg}`);
  assert.ok(worked > 3, `${worked}`);
});

test('a 2400 rpm two-blade propeller is drawn at 3 rev/s, and it turns', () => {
  assert.equal(m.PROP.rpm, 2400);
  near(m.PROP.shown_rps, 3, 1e-9);
  assert.notDeepEqual(m.propeller(0).v, m.propeller(0.05).v);
  assert.deepEqual(m.propeller(0).v.length, m.propeller(1 / 3).v.length);
  near(m.propeller(0).v[1], m.propeller(1 / 3).v[1], 1e-6); /* one shown turn */
});

test('flaps ease to the setting the page gives, and describe() says so', () => {
  const part = run(m.rest(0), 1, false, 30);
  assert.ok(part.flaps_deg > 2 && part.flaps_deg < 15, `${part.flaps_deg}`);
  near(run(part, 8, false, 30).flaps_deg, 30, 1e-9);
  assert.match(m.describe(run(part, 8, false, 30)), /flaps at 30\u00a0degrees/i);
  assert.match(m.describe(m.rest(0)), /flaps up/i);
  for (const bad of [-1, 31, NaN, 'ten', '']) assert.throws(() => m.flapsOf(bad), RangeError, `${bad}`);
  assert.equal(m.flapsOf('10'), 10);
});

test('describe() states bank, surfaces and both propeller rates in words', () => {
  const idle = m.describe(m.rest(0));
  assert.match(idle, /2400\u00a0rpm/);
  assert.match(idle, /180\u00a0rpm/);
  assert.match(m.describe(run(turning(), 1.2, true)), /left aileron up, right aileron down, rudder left/i);
  assert.match(m.describe(run(turning(), 8, true)), /bank 1[89]\u00a0degrees left/i);
});

test('the still: level, flaps 20, one blade near vertical', () => {
  const s = m.still(null);
  assert.equal(s.flaps_deg, 20);
  assert.equal(m.still(30).flaps_deg, 30);
  assert.ok(Math.abs(s.bank_deg) < 0.1);
  const [, y, z] = bounds(m.propeller(s.clock_s));
  assert.ok(wide(y) > 1.75 && wide(z) < 0.7, `${wide(y)} ${wide(z)}`);
});

test('the accent is the beacon on the fin and nothing else: a red spinner over two inlets read as a face', () => {
  let lit = 0;
  const all = m.scene(m.still(null)).mesh;
  for (let i = 0; i < all.v.length; i += 10) if (all.v[i + 9] === 4 || all.v[i + 9] === 5) {
    lit++;
    assert.ok(all.v[i] < -5.3 && all.v[i + 1] > 1.7, `accent at ${all.v.slice(i, i + 3)}`);
  }
  assert.ok(lit > 0);
});

/* how far forward the skin reaches along a line into the nose at (y, z) */
const depthAt = (y, z) => {
  let front = -Infinity;
  for (const mesh of Object.values(m.parts())) for (let t = 0; t < mesh.i.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => mesh.v.slice(mesh.i[t + k] * 10, mesh.i[t + k] * 10 + 3));
    if (Math.max(a[0], b[0], c[0]) < 1.2 || mesh.v[mesh.i[t] * 10 + 9] === 11) continue;
    const det = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / det, v = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / det;
    if (u >= 0 && v >= 0 && u + v <= 1) front = Math.max(front, a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]));
  }
  return front;
};
test(`the cowl inlets are openings with depth, z 0.15 to 0.36 either side of the spinner (${POH})`, () => {
  for (const side of [1, -1]) {
    assert.ok(depthAt(0.001, side * 0.26) < 1.4, `inlet floor at ${depthAt(0.001, side * 0.26)}`);
    assert.ok(depthAt(0.001, side * 0.39) > 1.47, `face outboard at ${depthAt(0.001, side * 0.39)}`);
    assert.ok(depthAt(0.11, side * 0.25) > 1.47, 'face above');
    assert.ok(depthAt(-0.11, side * 0.25) > 1.47, 'face below');
  }
});

const camera = () => {
  const yaw = m.VIEW.yaw * Math.PI / 180, pitch = m.VIEW.pitch * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  return { toward, right, up: C.v.cross(toward, right) };
};
test('windscreen strokes are straight on screen: the glass is mapped in the plane of the picture, with a dark coaming under it', () => {
  const { right, up } = camera(), w = m.parts().windscreen;
  let first, dark = 0;
  for (let i = 0; i < w.v.length; i += 10) {
    if (w.v[i + 9] === 8) dark++;
    if (w.v[i + 9] !== C.GLASS) continue;
    const p = w.v.slice(i, i + 3), at = [w.v[i + 6] - C.v.dot(p, right), w.v[i + 7] - C.v.dot(p, up)];
    first ??= at;
    near(at[0], first[0], 1e-6); near(at[1], first[1], 1e-6);
  }
  assert.ok(first && dark > 0, `${dark}`);
});

test('a blade never goes thread-thin: at least 8 cm of it shows at six tenths of its radius, at every angle', () => {
  const { toward } = camera();
  for (let step = 0; step < 36; step++) {
    const mesh = m.propeller(step / 108); /* a third of a second is one shown turn */
    for (const blade of [0, 1]) {
      const half = mesh.v.length / 20, pts = [];
      for (let i = blade * half * 10; i < (blade + 1) * half * 10; i += 10) pts.push([mesh.v[i], mesh.v[i + 1], mesh.v[i + 2]]);
      const tip = pts.reduce((a, b) => Math.hypot(b[1], b[2]) > Math.hypot(a[1], a[2]) ? b : a);
      const out = C.v.norm([0, tip[1], tip[2]]), across = C.v.norm(C.v.cross(toward, out));
      const at = pts.filter((p) => Math.abs(C.v.dot(p, out) - 0.57) < 0.2).map((p) => C.v.dot(p, across));
      assert.ok(Math.max(...at) - Math.min(...at) >= 0.08, `blade ${blade} at step ${step}: ${Math.max(...at) - Math.min(...at)}`);
    }
  }
});

test('a highlight band along the upper fuselage: the skin there faces the light, so no strokes are laid', () => {
  const { toward, right } = camera();
  const az = -38 * Math.PI / 180, el = 48 * Math.PI / 180; /* the runtime's light */
  const light = C.v.norm([0, 1, 2].map((k) => right[k] * Math.sin(az) * Math.cos(el) + (k === 1 ? Math.sin(el) : 0) + toward[k] * Math.cos(az) * Math.cos(el)));
  const mesh = m.parts().fuselage, facing = (x0) => {
    let best = -1;
    for (let i = 0; i < mesh.v.length; i += 10) if (mesh.v[i + 9] === C.METAL && Math.abs(mesh.v[i] - x0) < 0.1 && mesh.v[i + 2] < 0) best = Math.max(best, C.v.dot(mesh.v.slice(i + 3, i + 6), light));
    return best;
  };
  for (const x of [-3.5, -2.9, 1.0]) assert.ok(facing(x) > 0.96, `${facing(x)} at x ${x}`);
});

test('every frame of cruise and turn is finite, bounded and inside the picture', () => {
  const states = [m.still(null), m.still(30)];
  run(m.rest(0), 6, false, 0, (s, t) => { if (Math.round(t * 60) % 20 === 0) states.push(s); });
  run(turning(), 24, false, 30, (s, t) => { if (Math.round(t * 60) % 20 === 0) states.push(s); });
  let widest = 0, tall = 0;
  for (const [state, turn] of states.flatMap((s, i) => [0, 45, 90, 135, 180, 225, 270, 315].map((t) => [s, t + (i % 3) * 15]))) {
    const { view, mesh, ghosts } = m.scene(state, turn);
    assert.ok(mesh.i.length < 90000 && mesh.v.length / 10 < 30000, `${mesh.i.length / 3} triangles`);
    const yaw = (view.yaw + turn) * Math.PI / 180, pitch = view.pitch * Math.PI / 180;
    const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
    for (const part of [mesh, ...ghosts]) {
      assert.ok(part.i.every((i) => i < part.v.length / 10));
      for (let i = 0; i < part.v.length; i += 10) {
        assert.ok(part.v.slice(i, i + 10).every(Number.isFinite), 'not finite');
        const p = [part.v[i] - view.at[0], part.v[i + 1] - view.at[1], part.v[i + 2] - view.at[2]];
        const sx = C.v.dot(p, right) / (view.span[0] / 2), sy = C.v.dot(p, up) / (view.span[1] / 2);
        assert.ok(Math.abs(sx) <= 1 && Math.abs(sy) <= 1, `cropped ${sx.toFixed(2)} ${sy.toFixed(2)} in ${state.mode} at turn ${turn}`);
        widest = Math.max(widest, Math.abs(sx)); tall = Math.max(tall, Math.abs(sy));
      }
    }
  }
  assert.ok(widest > 0.85 && tall > 0.7, `lost in its frame: ${widest} ${tall}`);
});

test('building a frame leaves the cached airframe as it was', () => {
  const first = m.scene(m.still(null)).mesh.v.slice();
  m.scene(run(turning(), 3, true));
  assert.deepEqual(m.scene(m.still(null)).mesh.v, first);
});

/* ---- turning the view ---- */

const TURNS = [0, 45, 90, 135, 180, 225, 270, 315];
const eyeAt = (turn) => {
  const yaw = (m.VIEW.yaw + turn) * Math.PI / 180, pitch = m.pitchAt(turn) * Math.PI / 180, az = -38 * Math.PI / 180, el = 48 * Math.PI / 180;
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const light = C.v.norm([0, 1, 2].map((k) => right[k] * Math.sin(az) * Math.cos(el) + (k === 1 ? Math.sin(el) : 0) + toward[k] * Math.cos(az) * Math.cos(el)));
  return { toward, right, up: C.v.cross(toward, right), light };
};
const verts = (mesh) => Array.from({ length: mesh.v.length / 10 }, (_, k) => mesh.v.slice(k * 10, k * 10 + 10));

test('a drag of the whole width turns once round, rightwards bringing the near side to the right, kept in -180 to 180', () => {
  near(m.draggedTo(0, 100, 400), -90, 1e-9);
  near(m.draggedTo(0, -100, 400), 90, 1e-9);
  near(m.draggedTo(170, -100, 400), -100, 1e-9);
  near(m.draggedTo(30, 400, 400), 30, 1e-9);
});

test('describe() says which side is being viewed', () => {
  for (const [turn, side] of [[0, 'front left'], [-45, 'front'], [-90, 'front right'], [-135, 'right'], [45, 'left'], [90, 'rear left'], [135, 'rear'], [180, 'rear right'], [-180, 'rear right'], [360, 'front left']]) {
    assert.equal(m.viewedFrom(turn), side, `${turn}`);
    assert.match(m.describe(m.rest(0), turn), new RegExp(`Seen from the ${side}\\.`));
  }
});

test('the highlight band follows the view: the lit side of the fuselage faces that view\'s light', () => {
  for (const turn of TURNS) {
    const { light } = eyeAt(turn), mesh = m.parts(turn).fuselage;
    for (const x of [-3.5, -2.9, 1.0]) {
      const best = Math.max(...verts(mesh).filter((v) => v[9] === C.METAL && Math.abs(v[0] - x) < 0.1 && v[2] * (light[2] < 0 ? -1 : 1) > 0).map((v) => C.v.dot(v.slice(3, 6), light)));
      assert.ok(best > 0.96, `${best} at x ${x}, turn ${turn}`);
    }
  }
});

test('glass strokes stay straight from every side: windscreen and rear window are mapped in the plane of the picture', () => {
  for (const turn of TURNS) for (const name of ['windscreen', 'rearWindow']) {
    const { right, up } = eyeAt(turn);
    const at = verts(m.parts(turn)[name]).filter((v) => v[9] === C.GLASS).map((v) => [v[6] - C.v.dot(v.slice(0, 3), right), v[7] - C.v.dot(v.slice(0, 3), up)]);
    assert.ok(at.length > 0, `${name} has no glass`);
    for (const p of at) { near(p[0], at[0][0], 1e-6, name); near(p[1], at[0][1], 1e-6, name); }
  }
});

test('the rear window is one piece over the spine, not a pane on each side that reads as goggles from behind', () => {
  const glass = verts(m.parts().rearWindow).filter((v) => v[9] === C.GLASS);
  assert.ok(glass.some((v) => Math.abs(v[2]) < 0.03), 'nothing over the spine');
  assert.ok(glass.some((v) => v[2] > 0.3) && glass.some((v) => v[2] < -0.3), 'does not reach both sides');
  assert.ok(verts(m.parts().fuselage).every((v) => v[9] !== C.GLASS || v[0] > -1.8), 'side panes still behind the cabin');
});

test('the body is not inside out from any side: its normals point away from the middle', () => {
  for (const turn of TURNS) {
    const parts = m.parts(turn);
    for (const name of ['fuselage', 'windscreen', 'rearWindow']) {
      for (const v of verts(parts[name])) if ((v[9] === C.METAL || v[9] === C.GLASS) && Math.abs(v[2]) > 0.12 && v[1] > -0.6 && v[1] < 0.8) assert.ok(v[5] * v[2] > -0.05, `${name} at ${v.slice(0, 6)} turn ${turn}`);
    }
  }
});

test('the air runs along the flight path from every side, and fades where it would be seen end-on', () => {
  for (const turn of TURNS) {
    const { ghosts: [air] } = m.scene(m.still(null), turn), a = verts(air);
    for (let k = 0; k < a.length; k += 18) {
      const along = C.v.sub(a[k + 16].slice(0, 3), a[k].slice(0, 3)), across = C.v.sub(a[k + 1].slice(0, 3), a[k].slice(0, 3));
      assert.ok(Math.abs(C.v.norm(along)[0]) > 0.999, `not along the path: ${along}`);
      assert.ok(Math.abs(C.v.dot(C.v.norm(across), eyeAt(turn).toward)) < 1e-6, `edge-on at turn ${turn}`);
    }
  }
  const faint = (turn) => Math.min(...verts(m.scene(m.still(null), turn).ghosts[0]).map((v) => v[8]));
  assert.ok(faint(-46) > 0.9 && faint(134) > 0.9, `${faint(-46)} ${faint(134)}`);
  assert.ok(faint(0) < 0.3);
});

/* where the foot of the glass was set above the skin, its last rows pinched onto the spine and came out ragged */
test('the foot of the windscreen runs along the sides of the cowl and never climbs onto the spine', () => {
  const glass = verts(m.parts().windscreen).filter((v) => v[9] === C.GLASS);
  for (let row = 0; row < 17; row++) for (const end of [glass[row * 17], glass[row * 17 + 16]]) assert.ok(Math.abs(end[2]) > 0.38, `${end.slice(0, 3)}`);
});

/* ---- framing that follows the angle ---- */

test('the camera looks down 13 degrees at rest and comes down toward dead side and dead astern, without a lurch', () => {
  assert.equal(m.pitchAt(0), 13);
  for (const turn of [-46, 89]) assert.equal(m.pitchAt(turn), 13, `${turn}`); /* head-on and rear quarter */
  for (const turn of [44, -136]) assert.ok(m.pitchAt(turn) <= 4, `dead side ${turn}: ${m.pitchAt(turn)}`);
  assert.ok(m.pitchAt(134) <= 5, `astern: ${m.pitchAt(134)}`);
  for (let turn = -180; turn < 180; turn++) assert.ok(Math.abs(m.pitchAt(turn + 1) - m.pitchAt(turn)) < 0.5, `${turn}`);
});

test('the rest view fills its frame, the frame opens smoothly as it turns, and its shape never changes', () => {
  const span = (turn) => m.viewAt(turn).span;
  assert.deepEqual(span(0), [10.2, 5.5]);
  for (let turn = -180; turn <= 180; turn++) {
    const [w, h] = span(turn);
    near(w / h, 10.2 / 5.5, 1e-9, `${turn}`);
    assert.ok(Math.abs(span(turn + 1)[0] - w) < 0.08, `jump at ${turn}`);
  }
});

test('nothing is cropped at any angle, a degree or five apart, through a turn', () => {
  const states = [m.still(30), m.rest(0)];
  run(turning(), 24, false, 30, (s, t) => { if (Math.round(t * 60) % 90 === 0) states.push(s); });
  for (const turn of [-44, -35, -25, -15, -5, 5, 15, 25, 35, 40, 50, 65, 80, 120, 134, 150, -120, -150]) for (const state of states) {
    const { view, mesh, ghosts } = m.scene(state, turn), { right, up } = eyeAt(turn);
    for (const part of [mesh, ...ghosts]) for (const v of verts(part)) {
      const p = C.v.sub(v.slice(0, 3), view.at);
      const sx = C.v.dot(p, right) / (view.span[0] / 2), sy = C.v.dot(p, up) / (view.span[1] / 2);
      assert.ok(Math.abs(sx) <= 1 && Math.abs(sy) <= 1, `cropped ${sx.toFixed(2)} ${sy.toFixed(2)} at turn ${turn}, ${state.mode}`);
    }
  }
});

test('from astern the fin stands clear above the wing', () => {
  const { up } = eyeAt(134), parts = m.parts(134), height = (mesh, keep) => Math.max(...verts(mesh).filter(keep).map((v) => C.v.dot(v.slice(0, 3), up)));
  const clear = height(parts.fin, () => true) - height(parts.wing, (v) => Math.abs(v[2]) < 1);
  assert.ok(clear > 0.5, `${clear}`);
});

test('the beacon is big enough to find: at least 22 cm across', () => {
  const [x] = bounds({ v: verts(m.parts().fin).filter((v) => v[9] === 4).flat() });
  assert.ok(wide(x) >= 0.22, `${wide(x)}`);
});

test('the blades are solid ink, so they are not hollow outlines on a dark theme', () => {
  assert.ok(verts(m.propeller(0)).every((v) => v[9] !== 8), 'a blade takes the background colour on dark themes');
});

test('"wings level within 2 degrees" is said only when they are', () => {
  let banked = 0, started = false;
  run(run(m.rest(0), 0.5, true), 40, false, 0, (s) => {
    started ||= s.mode !== 'cruise';
    const said = /wings level within 2/.test(m.describe(s));
    if (s.mode !== 'cruise') return;
    if (Math.abs(s.bank_deg) > 2) { banked++; assert.ok(!said, `bank ${s.bank_deg}`); assert.match(m.describe(s), /coming level, bank \d\u00a0degrees (left|right)/); }
    else assert.ok(said, `bank ${s.bank_deg}`);
  });
  assert.ok(banked > 0);
});

test('two aircraft seen from different sides each keep their own airframe', () => {
  const a = {}, b = {};
  m.scene(m.rest(0), 0, a);
  const kept = a.mesh;
  m.scene(m.rest(0), 45, b);
  m.scene(m.rest(0), 0, a);
  assert.ok(kept && a.mesh === kept && b.mesh !== kept);
});
