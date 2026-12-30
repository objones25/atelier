import { test } from 'node:test';
import assert from 'node:assert/strict';
await import('../../../creatures/assets/creature-geom.js');
await import('../../../creatures/assets/machine-geom.js');
await import('./airlock-gate.js');
const C = globalThis.atelierCreature, m = C.airlock;

const check = (state, i = 0) => ({ label: `check ${i}`, state });
const checks = (passed, pending = 0, failed = 0) =>
  [...Array(passed).fill('passed'), ...Array(pending).fill('pending'), ...Array(failed).fill('failed')].map(check);
const gate = (over = {}) => ({ label: 'v4.2.0', phase: 'checking', inner: 'shut', outer: 'shut', checks: checks(14, 2), ...over });
const WAITING = gate({ phase: 'waiting', inner: 'open', checks: checks(0, 4) });
const PASSED = gate({ phase: 'passed', outer: 'open', checks: checks(4) });
const REJECTED = gate({ phase: 'rejected', inner: 'open', checks: checks(2, 1, 1) });
const target = (data) => m.posture(m.read(data));
const run = (now, data, seconds, each) => {
  for (let i = 0; i < seconds * 30; i++) { now = m.advance(now, target(data), 1 / 30); each?.(now); }
  return now;
};
const at = (data) => m.start(target(data));

test('https://en.wikipedia.org/wiki/Quest_Joint_Airlock: length 5.5 m to diameter 4 m', () => {
  assert.equal(m.LENGTH / m.DIAMETER, 5.5 / 4);
});

test('no data stays no data', () => {
  assert.equal(m.read(null), null);
  assert.equal(m.read(undefined), null);
  assert.match(m.sentence(null), /no data/i);
});

test('missing parts are reported as missing, never as numbers', () => {
  const r = m.read({ label: 'export 881' });
  assert.deepEqual([r.phase, r.inner, r.outer, r.checks], [null, null, null, null]);
  const s = m.sentence(r);
  assert.match(s, /phase not reported/i);
  assert.match(s, /inner door not reported/i);
  assert.match(s, /outer door not reported/i);
  assert.match(s, /checks not reported/i);
  assert.doesNotMatch(s, /%| 0 of/);
  assert.equal(m.posture(r).share, null);
});

test('malformed or impossible data is rejected loudly', () => {
  for (const [bad, why] of [
    [5, /object/], [[], /object/], [{}, /label/], [gate({ label: '' }), /label/],
    [gate({ phase: 'done' }), /phase/], [gate({ inner: 'ajar' }), /inner/], [gate({ outer: true }), /outer/],
    [gate({ progress: 0.5 }), /progress/], [gate({ checks: 3 }), /checks/], [gate({ checks: checks(17) }), /16/],
    [gate({ checks: [{ label: 'x', state: 'ok' }] }), /state/], [gate({ checks: [{ state: 'passed' }] }), /label/],
    [gate({ checks: [null] }), /check/], [gate({ as_of: 'yesterday' }), /as_of/],
    [gate({ phase: 'passed' }), /passed.*2/], [gate({ phase: 'passed', checks: checks(1, 0, 1) }), /passed/],
  ]) assert.throws(() => m.read(bad), why, JSON.stringify(bad));
});

test('the text says what is drawn: counts, who is waited on, who failed', () => {
  const s = m.sentence(m.read(gate({ checks: [{ label: 'unit tests', state: 'passed' }, { label: 'security review', state: 'pending' }, { label: 'load test', state: 'failed' }] })));
  assert.match(s, /v4\.2\.0/);
  assert.match(s, /inner door shut, outer door shut/i);
  assert.match(s, /1 of 3 checks passed/);
  assert.match(s, new RegExp('waiting on security review', 'i')); // not a literal: plugin-paths reads "review" before a slash as a folder
  assert.match(s, /failed: load test/i);
  assert.match(m.sentence(m.read(gate({ checks: [] }))), /no checks listed/i);
  assert.equal(target(gate({ checks: [] })).share, null);
});

test('both doors open, or the outer open before approval, is a fault said in words', () => {
  const both = m.read(gate({ inner: 'open', outer: 'open' }));
  assert.equal(both.fault, 'both doors open');
  assert.match(m.sentence(both), /^Fault: both doors open/);
  assert.equal(m.read(gate({ outer: 'open' })).fault, 'outer door open without approval');
  assert.equal(m.read(PASSED).fault, null);
});

test('stale data is named with the time of the last reading', () => {
  const r = m.read(gate({ as_of: '2026-12-27T14:02:00Z' })), then = Date.parse(r.as_of);
  assert.equal(m.isStale(r, then + 299e3, 300), false);
  assert.equal(m.isStale(r, then + 301e3, 300), true);
  assert.equal(m.isStale(m.read(gate()), then, 300), false);
  assert.match(m.sentence(r, true), /stale: last reading 2026-12-27 14:02 UTC/i);
});

test('the doors are never both open, whatever the phase does and whenever it changes', () => {
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const states = [WAITING, gate(), PASSED, REJECTED, gate({ inner: null, outer: null }), gate({ phase: 'waiting', inner: 'open', checks: null })];
  let now = at(WAITING);
  for (let change = 0; change < 600; change++) {
    const data = states[Math.floor(random() * states.length)];
    now = run(now, data, random() * 3, (s) => {
      assert.ok(!(s.inner > 0 && s.outer > 0), `both open: ${s.inner} ${s.outer}`);
      if (s.exit > 0) assert.ok(s.outer > 0.8 && s.inner <= 0, `figure in a doorway: exit ${s.exit} outer ${s.outer}`);
    });
  }
});

test('a pass shuts the inner door, holds still, then opens the outer and lets the figure out', () => {
  let now = at(WAITING), shut_at = null, open_at = null, i = 0;
  now = run(now, PASSED, 12, (s) => {
    i++;
    if (shut_at === null && s.inner <= 0) shut_at = i / 30;
    if (open_at === null && s.outer > 0) open_at = i / 30;
  });
  assert.ok(open_at - shut_at >= 1, `${open_at - shut_at}`);
  assert.deepEqual([now.outer, now.exit, now.share], [1, 1, 1]);
});

test('rejected after partial progress: the figure comes back, the outer shuts, the inner reopens, a bar drops', () => {
  const half = run(at(gate({ checks: checks(2, 2) })), PASSED, 6);
  assert.ok(half.outer > -0.4 && half.inner <= 0);
  const out = run(at(WAITING), PASSED, 12);
  const back = run(out, REJECTED, 12);
  assert.equal(back.exit, 0);
  assert.ok(back.outer <= 0);
  assert.equal(back.inner, 1);
  assert.equal(back.bar, 1);
});

test('sent back, the inner door waits a second after the outer has shut before it opens', () => {
  let shut_at = null, open_at = null, i = 0;
  run(run(at(WAITING), PASSED, 12), REJECTED, 12, (s) => {
    i++;
    if (shut_at === null && s.outer <= 0) shut_at = i / 30;
    if (open_at === null && s.inner > 0) open_at = i / 30;
  });
  assert.ok(open_at - shut_at >= 0.99, `${open_at - shut_at}`);
});

test('a fault is taken at once, both ways, with no in-between', () => {
  const fault = m.advance(at(WAITING), target(gate({ inner: 'open', outer: 'open' })), 1 / 30);
  assert.deepEqual([fault.inner, fault.outer], [1, 1]);
  const after = m.advance(fault, target(gate()), 1 / 30);
  assert.ok(after.inner <= 0 && after.outer <= 0);
});

test('checks added move the needle back, not below none', () => {
  const full = at(gate({ checks: checks(4) }));
  const next = run(full, gate({ checks: checks(4, 4) }), 8);
  assert.equal(next.share, 0.5);
});

const eye = () => {
  const { yaw, pitch } = m.VIEW, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
  const toward = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], right = [Math.cos(y), 0, -Math.sin(y)];
  return { right, up: C.v.cross(toward, right) };
};
const draw = (data, now = data && at(data), stale = false) => {
  const mesh = C.createMesh(), { ghosts } = m.model(mesh, m.read(data), now || m.start(m.posture(null)), stale);
  return { mesh, ghosts };
};

test('nothing crops through the whole sequence, stale tag and fault bar included', () => {
  const { right, up } = eye(), { at: mid, span } = m.VIEW;
  const inside = ({ mesh, ghosts }) => {
    for (const part of [mesh, ...ghosts]) for (let i = 0; i < part.v.length; i += 10) {
      const d = C.v.sub(part.v.slice(i, i + 3), mid);
      assert.ok(Math.abs(C.v.dot(d, right)) < span[0] / 2, `x ${part.v.slice(i, i + 3)}`);
      assert.ok(Math.abs(C.v.dot(d, up)) < span[1] / 2, `y ${part.v.slice(i, i + 3)}`);
    }
  };
  let now = at(WAITING), i = 0;
  run(now, PASSED, 9, (s) => { if (i++ % 6 === 0) inside(draw(PASSED, s)); });
  inside(draw(gate({ inner: 'open', outer: 'open' })));
  inside(draw(gate(), undefined, true));
});

test('the drawing stays light, finite, and uses only materials the runtime has', () => {
  for (const data of [null, { label: 'x' }, WAITING, PASSED, REJECTED, gate({ checks: checks(16) })]) {
    const { mesh, ghosts } = draw(data);
    for (const part of [mesh, ...ghosts]) {
      assert.ok(part.v.every(Number.isFinite));
      for (let i = 9; i < part.v.length; i += 10) assert.ok([5, 8, 11, 18, 25, 26, 27].includes(part.v[i]), `material ${part.v[i]}`);
      assert.ok(part.v.length / 10 < 30000, `${part.v.length / 10}`);
    }
  }
});

test('unknown doors are drawn half-tone; the accent is the handwheel alone; no figure without data', () => {
  assert.equal(draw(WAITING).ghosts.length, 0);
  assert.ok(draw({ label: 'x' }).ghosts[0].i.length > 0);
  const accents = (mesh) => mesh.v.filter((v, i) => i % 10 === 9 && v === 5).length;
  assert.equal(accents(draw(WAITING).mesh), accents(draw(null).mesh) + accents(draw(null).ghosts[0]));
  assert.ok(accents(draw(WAITING).mesh) > 0);
  assert.ok(draw(null).mesh.v.length < draw({ label: 'x' }).mesh.v.length, 'figure');
});

/* every frame of the passage out and back, with the doors where the motion really puts them */
function passage(each) {
  let now = at(WAITING);
  now = run(now, PASSED, 14, each);
  const out = now;
  run(out, REJECTED, 14, each);
  return out;
}
const vertices = (now) => {
  const mesh = C.createMesh();
  m.figure(mesh, now);
  return Array.from({ length: mesh.v.length / 10 }, (_, i) => ({ p: mesh.v.slice(i * 10, i * 10 + 3), n: mesh.v.slice(i * 10 + 3, i * 10 + 6), material: mesh.v[i * 10 + 9] }));
};

test('the figure and tether never pass through a wall or the outer hatch, out or back', () => {
  let frame = 0;
  passage((now) => {
    if (frame++ % 3) return;
    for (const { p } of vertices(now)) {
      const [x, y, z] = p, r = Math.hypot(y, z), where = `frame ${frame} exit ${now.exit.toFixed(2)}: ${p.map((v) => v.toFixed(2))}`;
      if (x > m.X_end && x < m.X1) assert.ok(r < m.HATCH, `through the end wall, ${where}`);
      if (x > m.BULK - m.BULK_t && x < m.BULK && y > -0.55) assert.ok(r < m.HATCH, `through the bulkhead, ${where}`);
      const [face, down, across] = m.outerLocal(p, now.outer);
      assert.ok(Math.abs(face) > 0.09 || Math.hypot(down - m.HATCH - 0.04, across) > m.HATCH + 0.06, `through the hatch, ${where}`);
    }
  });
});

test('passed, it floats clear outside: nearly upright, visor toward the viewer', () => {
  const out = passage(), all = vertices(out);
  const suit = all.filter((v) => v.material === 18);
  assert.ok(Math.min(...suit.map((v) => v.p[0])) > m.X1 + 0.08, `${Math.min(...suit.map((v) => v.p[0]))}`);
  const span = (k) => Math.max(...suit.map((v) => v.p[k])) - Math.min(...suit.map((v) => v.p[k]));
  assert.ok(span(1) > 1.1 && span(0) < 0.95, `height ${span(1)}, along ${span(0)}`);
  const visor = all.filter((v) => v.material === 27 && v.p[1] > Math.max(...suit.map((s) => s.p[1])) - 0.35);
  const toward = C.v.cross(eye().right, eye().up);
  const facing = visor.reduce((sum, v) => sum + C.v.dot(v.n, toward), 0) / visor.length;
  assert.ok(visor.length && facing > 0.55, `${facing}`);
});

test('replay: one bolt seats per passed check, and the needle agrees with the bolts in every frame', () => {
  for (const data of [gate(), gate({ checks: checks(2, 1, 1) }), gate({ phase: 'passed', outer: 'open', checks: checks(16) }), gate({ checks: checks(1, 1) })]) {
    const r = m.read(data), n = r.checks.length, total = r.checks.filter((c) => c.state === 'passed').length;
    let now = m.replayStart(m.posture(r)), seen = 0;
    assert.equal(m.shown(r, now).states.filter((s) => s === 'passed').length, 0);
    now = run(now, data, 14, (s) => {
      const { states, share } = m.shown(r, s), seated = states.filter((x) => x === 'passed').length;
      assert.ok(Math.abs(share * n - seated) < 1e-9, `needle ${share * n}, bolts ${seated}`);
      assert.ok(seated - seen === 0 || seated - seen === 1, `${seen} to ${seated}`);
      assert.equal(states.filter((x) => x === 'failed').length, r.checks.filter((c) => c.state === 'failed').length);
      seen = seated;
    });
    assert.equal(seen, total);
    assert.deepEqual(m.shown(r, now).states, r.checks.map((c) => c.state));
  }
});

test('a check taken back leaves the needle and the bolts together', () => {
  let now = at(gate({ checks: checks(4) }));
  now = run(now, gate({ checks: checks(2, 6) }), 6, (s) => {
    const { states, share } = m.shown(m.read(gate({ checks: checks(2, 6) })), s);
    assert.equal(share * 8, states.filter((x) => x === 'passed').length);
  });
  assert.equal(m.shown(m.read(gate({ checks: checks(2, 6) })), now).share, 0.25);
});

/* dogs included: past -DOG the outer hatch has started to move */
function gated(data, s, where) {
  if (s.fault || s.outer <= -m.DOG) return;
  const { states, share } = m.shown(m.read(data), s);
  assert.ok(states.every((x) => x === 'passed') && (share === null || share === 1),
    `outer at ${s.outer.toFixed(2)} with ${states.filter((x) => x === 'passed').length} of ${states.length} bolts, ${where}`);
}
const SIXTEEN = { waiting: gate({ phase: 'waiting', inner: 'open', checks: checks(0, 16) }), passed: gate({ phase: 'passed', outer: 'open', checks: checks(16) }) };

test('the outer hatch does not move until every bolt has seated, in replay, forward, back and mid-change', () => {
  const { waiting, passed } = SIXTEEN, back = gate({ checks: checks(15, 1) });
  let now = m.replayStart(m.posture(m.read(passed)));
  now = run(now, passed, 14, (s) => gated(passed, s, 'replay'));
  assert.equal(now.outer, 1);
  now = run(now, back, 14, (s) => gated(back, s, 'a check taken back'));
  assert.ok(now.outer <= -m.DOG);
  assert.equal(m.shown(m.read(back), now).states.filter((x) => x === 'passed').length, 15);
  now = run(at(waiting), passed, 4.5, (s) => gated(passed, s, 'forward'));
  now = run(now, waiting, 14, (s) => gated(waiting, s, 'sent back mid-opening'));
  now = run(m.replayStart(m.posture(m.read(passed))), back, 8, (s) => gated(back, s, 'new data mid-replay'));
});

test('nor does it through 600 changes at random moments, reported faults aside', () => {
  let seed = 11;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const states = [WAITING, gate(), PASSED, REJECTED, SIXTEEN.waiting, SIXTEEN.passed, gate({ phase: 'passed', outer: 'open', checks: null }),
    gate({ phase: 'waiting', checks: checks(2, 1) }), gate({ inner: null, outer: null }), gate({ inner: 'open', outer: 'open' })];
  let now = at(WAITING);
  for (let change = 0; change < 600; change++) {
    const data = states[Math.floor(random() * states.length)];
    now = random() < 0.1 && !target(data).fault ? m.replayStart(target(data)) : now;
    now = run(now, data, random() * 5, (s) => gated(data, s, `change ${change}`));
  }
});

test('after the last bolt there is a beat of stillness, and the whole pass is under 10 s', () => {
  const { waiting, passed } = SIXTEEN;
  let seated_at = null, moved_at = null, done_at = null, i = 0;
  run(at(waiting), passed, 14, (s) => {
    i++;
    if (seated_at === null && m.shown(m.read(passed), s).share === 1) seated_at = i / 30;
    if (moved_at === null && s.outer > -m.DOG) moved_at = i / 30;
    if (done_at === null && s.exit === 1) done_at = i / 30;
  });
  assert.ok(moved_at - seated_at >= 0.6, `beat ${moved_at - seated_at}`);
  assert.ok(done_at <= 10, `${done_at}`);
});

test('an outer door open with no phase reported is a fault too: nothing says it passed', () => {
  assert.equal(m.read(gate({ phase: null, outer: 'open' })).fault, 'outer door open without approval');
});

test('a date that does not exist is refused, not rolled over', () => {
  for (const as_of of ['2026-02-30T00:00:00Z', '2026-04-31T12:00:00Z', '2027-02-29T00:00:00Z']) assert.throws(() => m.read(gate({ as_of })), /as_of/, as_of);
  assert.equal(m.read(gate({ as_of: '2028-02-29T23:30:00-05:00' })).as_of, '2028-02-29T23:30:00-05:00');
});
