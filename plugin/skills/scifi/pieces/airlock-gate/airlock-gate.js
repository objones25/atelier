/* <airlock-gate>: a two-stage approval drawn as a sectioned airlock. State comes only from the `data` property;
   the element approves nothing. The inner door is shut before the outer one moves, and the other way round.
   Needs atelier.js, then creature-geom.js, creature-base.js and machine-geom.js from skills/creatures/assets/.
   Length to diameter is the Quest airlock's 5.5 by 4 m (https://en.wikipedia.org/wiki/Quest_Joint_Airlock);
   every other size, angle and time here is a design value. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, cross, norm } = C.v;
  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };

  /* ---- data ---- */

  const PHASES = ['waiting', 'checking', 'passed', 'rejected'], DOORS = ['open', 'shut'], STATES = ['pending', 'passed', 'failed'];
  const KEYS = ['label', 'phase', 'inner', 'outer', 'checks', 'as_of'], CHECKS_MAX = 16;

  const need = (ok, what) => { if (!ok) throw new RangeError(`<airlock-gate> ${what}`); };
  const named = (v) => typeof v === 'string' && v.trim() !== '';
  const oneOf = (v, set, what) => {
    if (v === undefined || v === null) return null;
    need(set.includes(v), `${what} is one of ${set.join(', ')}, not ${JSON.stringify(v)}`);
    return v;
  };

  /* checked copy of the data, with what is missing as null; null when there is none */
  function read(data) {
    if (data === undefined || data === null) return null;
    need(typeof data === 'object' && !Array.isArray(data), `data is an object, not ${JSON.stringify(data)}`);
    for (const key of Object.keys(data)) need(KEYS.includes(key), `data has no field "${key}"`);
    need(named(data.label), 'data needs a label');
    let checks = null;
    if (data.checks !== undefined && data.checks !== null) {
      need(Array.isArray(data.checks), 'checks is an array');
      need(data.checks.length <= CHECKS_MAX, `checks holds at most ${CHECKS_MAX}, not ${data.checks.length}`);
      checks = data.checks.map((c, i) => {
        need(c && typeof c === 'object', `check ${i} is an object`);
        need(named(c.label), `check ${i} needs a label`);
        need(STATES.includes(c.state), `check ${i} state is one of ${STATES.join(', ')}, not ${JSON.stringify(c.state)}`);
        return { label: c.label, state: c.state };
      });
    }
    const as_of = data.as_of ?? null;
    need(as_of === null || (/^\d{4}-\d\d-\d\dT/.test(as_of) && Number.isFinite(Date.parse(as_of))), `as_of is an ISO 8601 time, not ${JSON.stringify(as_of)}`);
    /* Date.parse rolls 30 February over into March */
    need(as_of === null || new Date(Date.parse(as_of.slice(0, 10))).toISOString().startsWith(as_of.slice(0, 10)), `as_of names a day that does not exist: ${JSON.stringify(as_of)}`);
    const r = {
      label: data.label, phase: oneOf(data.phase, PHASES, 'phase'),
      inner: oneOf(data.inner, DOORS, 'inner'), outer: oneOf(data.outer, DOORS, 'outer'), checks, as_of,
    };
    const unpassed = checks?.filter((c) => c.state !== 'passed').length ?? 0;
    need(!(r.phase === 'passed' && unpassed), `phase cannot be passed with ${unpassed} check(s) not passed`);
    r.fault = r.outer !== 'open' ? null : r.inner === 'open' ? 'both doors open'
      : r.phase !== 'passed' ? 'outer door open without approval' : null;
    return r;
  }

  const isStale = (r, now_ms, after_s) => !!r?.as_of && now_ms - Date.parse(r.as_of) > after_s * 1000;

  const PHASE_TEXT = { waiting: 'waiting to be checked', checking: 'being checked', passed: 'passed', rejected: 'rejected' };
  const list = (items) => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

  /* everything the plate shows, as one sentence or a few */
  function sentence(r, stale = false) {
    if (!r) return 'No data.';
    const out = [];
    if (r.fault) out.push(`Fault: ${r.fault}.`);
    if (stale) out.push(`Stale: last reading ${new Date(r.as_of).toISOString().slice(0, 16).replace('T', ' ')} UTC.`);
    out.push(`${r.label}: ${r.phase ? PHASE_TEXT[r.phase] : 'phase not reported'}.`);
    const door = (name, v) => `${name} door ${v ?? 'not reported'}`;
    out.push(`${door('Inner', r.inner)}, ${door('outer', r.outer)}.`);
    if (!r.checks) out.push('Checks not reported.');
    else if (!r.checks.length) out.push('No checks listed.');
    else {
      const of = (state) => r.checks.filter((c) => c.state === state).map((c) => c.label);
      const passed = of('passed').length, waiting = of('pending'), failed = of('failed');
      out.push(`${passed} of ${r.checks.length} checks passed (the gauge shows this share).`);
      if (waiting.length) out.push(`Waiting on ${list(waiting)}.`);
      if (failed.length) out.push(`Failed: ${list(failed)}.`);
    }
    return out.join(' ');
  }

  /* ---- motion ----
     A door is one number: -DOG shut with its dogs home, 0 closed with them drawn, 1 wide open. */

  const DOG = 0.35, QUIET_s = 1, BEAT_s = 0.8;
  const RATE = { inner: 1, outer: 0.55, exit: 0.3, share: 0.4, bar: 2.5 }; /* per second */

  function posture(r) {
    const door = (v) => v === 'open' ? 1 : -DOG;
    return {
      inner: door(r?.inner), outer: door(r?.outer),
      exit: r && !r.fault && r.phase === 'passed' && r.outer === 'open' ? 1 : 0,
      share: r?.checks?.length ? r.checks.filter((c) => c.state === 'passed').length / r.checks.length : null,
      bar: r?.phase === 'rejected' ? 1 : 0,
      states: r?.checks?.map((c) => c.state) ?? [],
      fault: !!r?.fault,
    };
  }
  const start = (target) => ({ ...target, quiet_s: 0, held_s: 0, t_s: 0 });
  const toward = (v, to, step) => v + clamp(to - v, -step, step);

  const full = (states) => states.every((s) => s === 'passed');

  /* one step toward `to`. A door opens only while the other is shut and nothing has just shut; the figure goes out
     only through a wide-open outer door, which does not close until it is back. The outer door and its dogs stay
     home until every bolt is seated and a beat has passed, and no bolt unseats until they are home again */
  function advance(now, to, dt_s) {
    if (now.fault || to.fault) return { ...start(to), t_s: now.t_s + dt_s };
    const exit = toward(now.exit, now.outer >= 0.9 && to.outer === 1 ? to.exit : 0, RATE.exit * dt_s);
    let quiet_s = Math.max(0, now.quiet_s - dt_s);
    const door = (value, want, other, rate) => {
      const may = other <= 0 && quiet_s === 0 ? want : Math.min(want, Math.max(0, value));
      const next = toward(value, want < value ? want : Math.max(value, may), rate * dt_s);
      if (value > 0 && next <= 0) quiet_s = QUIET_s;
      return next;
    };
    /* what the bolts stand for changes only with the outer door home, or from all passed to all passed */
    const home = now.outer <= -DOG, take = home || (full(to.states) && full(now.states));
    const states = take ? to.states : now.states;
    const share = !take ? now.share : to.share === null ? null : !home ? to.share : toward(now.share ?? 0, to.share, RATE.share * dt_s);
    const held_s = take && to.outer === 1 && full(states) && share === to.share ? now.held_s + dt_s : 0;
    const inner = door(now.inner, to.inner, now.outer, RATE.inner);
    const released = home && to.outer === 1 && held_s < BEAT_s ? -DOG : to.outer;
    const outer = door(now.outer, exit > 0 ? Math.max(released, now.outer) : released, inner, RATE.outer);
    const bar = to.bar ? (outer <= 0 ? toward(now.bar, 1, RATE.bar * dt_s) : 0) : 0;
    return { inner, outer, exit, share, states, bar, quiet_s, held_s, t_s: now.t_s + dt_s, fault: false };
  }

  /* ---- the model. x runs from the station end to space, y up, +z toward the viewer ---- */

  const R = 1, R_in = 0.83, LENGTH = 2.75, DIAMETER = 2 * R;
  const X0 = -LENGTH / 2, X1 = LENGTH / 2, X_dome = -0.82, X_end = X1 - 0.16;
  const BULK = -0.2, BULK_t = 0.15, HATCH = 0.5, HINGE_in = -0.57;

  /* rigid move of what was built from `from`. The matrix is read off fn once: this runs on every vertex, every frame */
  function move(mesh, from, fn) {
    const v = mesh.v, o = fn([0, 0, 0]), [a, b, c] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => sub(fn(e), o));
    for (let i = from * 10; i < v.length; i += 10) {
      const x = v[i], y = v[i + 1], z = v[i + 2], nx = v[i + 3], ny = v[i + 4], nz = v[i + 5];
      for (let j = 0; j < 3; j++) {
        v[i + j] = a[j] * x + b[j] * y + c[j] * z + o[j];
        v[i + 3 + j] = a[j] * nx + b[j] * ny + c[j] * nz;
      }
    }
  }
  /* parts that change seldom are built once per state; the cache is emptied rather than let grow */
  const kept = new Map();
  function once(mesh, key, build) {
    C.append(mesh, built(key, build));
  }
  function built(key, build) {
    let part = kept.get(key);
    if (!part) {
      if (kept.size >= 64) kept.clear();
      part = C.createMesh();
      build(part);
      kept.set(key, part);
    }
    return part;
  }
  /* C.append copies the whole mesh each time; the big still parts go on in one copy */
  function join(mesh, parts) {
    let base = count(mesh);
    for (const part of parts) {
      for (const n of part.i) mesh.i.push(n + base);
      base += count(part);
    }
    mesh.v = mesh.v.concat(...parts.map((part) => part.v));
  }
  const count = (mesh) => mesh.v.length / 10;
  /* tips the normals built from `from` toward the light. Position is untouched: only the hatching gets paler */
  const LIGHT = norm([-0.2, 0.7, 0.65]);
  function lift(mesh, from, k) {
    const v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      const n = norm([0, 1, 2].map((j) => v[i + 3 + j] + LIGHT[j] * k));
      v[i + 3] = n[0]; v[i + 4] = n[1]; v[i + 5] = n[2];
    }
  }

  /* a grid of points: rows of [p, n, u, v] joined */
  function sheet(mesh, rows, material, wide) {
    const base = count(mesh), m = rows[0].length;
    for (const row of rows) for (const [p, n, u, v] of row) mesh.v.push(...p, ...n, u, v, wide, material);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  /* the back half of a solid of revolution about x: the profile [[x, r], ...] turned from the top, away, to the
     bottom. `out` is 1 for the outer skin, -1 for the inner */
  function half(mesh, profile, out, segments = 28) {
    let run = 0;
    const rows = profile.map(([x, r], i) => {
      const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)];
      const dx = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dx, dr) || 1;
      if (i) run += Math.hypot(x - profile[i - 1][0], r - profile[i - 1][1]);
      return Array.from({ length: segments + 1 }, (_, k) => {
        const t = Math.PI * k / segments, c = Math.cos(t), s = Math.sin(t);
        const n = norm([-dr / l, dx / l * c, -dx / l * s]);
        /* inside, the normal leans to the light: a quiet back wall, so the figure stands off it */
        /* strokes ring the drum outside and run along it inside, where rings would read as a record */
        return out < 0 ? [[x, r * c, -r * s], norm(add(scale(n, -0.45), [-0.5, 1.15, 0.9])), run, t * r * 0.8] : [[x, r * c, -r * s], n, t * r, run];
      });
    });
    sheet(mesh, rows, C.METAL, 1);
  }

  /* ink line through points */
  const ink = (mesh, points, r = 0.009) => points.slice(1).forEach((p, i) => C.bar(mesh, points[i], p, r, 11));

  /* a cut face in the plane z = 0, between two edges of equal point count, hatched at 45 degrees and ruled round */
  function cut(mesh, outer, inner) {
    /* the normal is tipped away from the light only to set how dense the runtime hatches the face */
    const n = norm([0.55, -0.1, 0.83]), z = 0.001;
    const at = ([x, y]) => [[x, y, z], n, (x + y) * 0.7, (x - y) * 0.42];
    sheet(mesh, [outer.map(at), inner.map(at)], C.METAL, 1);
    const flat = (pts) => pts.map(([x, y]) => [x, y, 0.004]);
    ink(mesh, flat(outer));
    ink(mesh, flat(inner));
    ink(mesh, flat([outer[0], inner[0]]));
    ink(mesh, flat([outer.at(-1), inner.at(-1)]));
  }

  /* the wall's two skins, station dome to outer end, as [x, r] */
  const wall = (tip, r) => [[X1, r], [0.4, r], [-0.3, r], ...Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    return [lerp(X_dome, tip, t), r * Math.max(0, 1 - t ** 2.4) ** 0.5];
  })];
  const OUTER = wall(X0, R), INNER = wall(X0 + 0.16, R_in);
  INNER[0] = [X_end, R_in];

  let hull_kept;
  function hull() {
    if (hull_kept) return hull_kept;
    const mesh = C.createMesh();
    half(mesh, OUTER, 1);
    half(mesh, INNER, -1);
    for (const side of [1, -1]) {
      const skin = (p) => p.map(([x, r]) => [x, side * r]);
      cut(mesh, skin(OUTER), skin(INNER));
      /* the bulkhead and the outer end wall, each open where its hatch sits */
      for (const [a, b] of [[BULK - BULK_t, BULK], [X_end, X1]]) {
        const ys = [R_in + (a === X_end ? R - R_in : 0), HATCH];
        cut(mesh, [[a, side * ys[0]], [a, side * ys[1]]], [[b, side * ys[0]], [b, side * ys[1]]]);
      }
    }
    /* their faces, back half */
    for (const [x, nx, r] of [[BULK, 1, R_in], [BULK - BULK_t, -1, R_in], [X1, 1, R], [X_end, -1, R_in]]) {
      sheet(mesh, [HATCH, r].map((rr) => Array.from({ length: 29 }, (_, k) => {
        const t = Math.PI * k / 28;
        return [[x, rr * Math.cos(t), -rr * Math.sin(t)], [nx, 0, 0], t * rr, rr];
      })), C.METAL, 1);
    }
    const arc = (x, r, n = 28) => Array.from({ length: n + 1 }, (_, k) => [x, r * Math.cos(Math.PI * k / n), -r * Math.sin(Math.PI * k / n)]);
    for (const x of [BULK - BULK_t, BULK, X_end, X1]) ink(mesh, arc(x, HATCH + 0.005, 20));
    /* stiffening ribs round the drum, unevenly spaced */
    for (const x of [0.28, 0.74]) half(mesh, [[x - 0.035, R_in], [x - 0.02, R_in - 0.035], [x + 0.02, R_in - 0.035], [x + 0.035, R_in]], -1);
    /* the plinth the chamber rests on, with two saddles */
    C.box(mesh, { at: [0.06, -1.2, -0.16], size: [2.3, 0.26, 0.52] });
    for (const x of [-0.55, 0.85]) C.box(mesh, { at: [x, -1.04, -0.25], size: [0.16, 0.12, 0.3] });
    const f = 0.104;
    ink(mesh, [[-1.09, -1.33, f], [1.21, -1.33, f], [1.21, -1.07, f], [-1.09, -1.07, f], [-1.09, -1.33, f]]);
    /* the gauge's post */
    /* a flange bolted to the hull, a neck and a union nut under the gauge */
    const foot = [GAUGE[0], 0, GAUGE[2] - 0.02];
    C.lathe(mesh, [[0.16, 0.97], [0.16, 1.02, 1], [0.075, 1.035, 1], [0.06, 1.055], [0.06, 1.07, 1], [0.095, 1.07, 1], [0.095, 1.115, 1], [0, 1.115]], { at: foot, segments: 20 });
    for (const dx of [-0.11, 0.11]) C.blob(mesh, [foot[0] + dx, 1.025, foot[2] + 0.04], [0, 1, 0], 0.014, 0.022, 0.022, 8, 8);
    return (hull_kept = mesh);
  }

  /* a hatch lying in the y-z plane about the origin, its face toward +x: dished plate, rim, stiffening ring, dogs */
  function hatch(mesh, dogs, wheel) {
    const turned = (profile, mat = C.METAL) => C.lathe(mesh, profile, { axis: 'x', segments: 36, material: mat });
    const plate = count(mesh);
    turned([[0, -0.04], [HATCH, -0.04, 1], [HATCH, 0.04, 1], [HATCH - 0.07, 0.04, 1], [HATCH - 0.09, 0.012, 1], [HATCH * 0.55, 0.03], [0, 0.055]]);
    lift(mesh, plate, 0.25);
    const circle = (x, r, n = 36) => Array.from({ length: n + 1 }, (_, k) => [x, r * Math.cos(TAU * k / n), r * Math.sin(TAU * k / n)]);
    ink(mesh, circle(0.043, HATCH - 0.004), 0.011);
    ink(mesh, circle(0.043, HATCH - 0.085), 0.007);
    /* dogs: short lugs that slide out past the rim as the door is secured */
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) / 8 * TAU, from = count(mesh), r = HATCH - 0.075 + 0.07 * dogs;
      C.box(mesh, { at: [0.065, r, 0], size: [0.05, 0.11, 0.07] });
      move(mesh, from, ([x, y, z]) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]);
    }
    if (!wheel) {
      /* a small port and four stiffeners, so a shut door never reads as a target */
      for (let k = 0; k < 4; k++) {
        const a = k * TAU / 4 + TAU / 8, at = (x, r) => [x, r * Math.cos(a), r * Math.sin(a)];
        C.bar(mesh, at(0.055, 0.14), at(0.055, HATCH - 0.09), 0.026);
        C.bar(mesh, at(-0.05, 0.09), at(-0.05, HATCH - 0.05), 0.03);
      }
      ink(mesh, circle(-0.044, HATCH - 0.004), 0.011);
      C.lathe(mesh, [[0, -0.085], [0.09, -0.08, 1], [0.09, -0.04]], { axis: 'x', segments: 28 });
      C.lathe(mesh, [[0.13, 0.04], [0.13, 0.085, 1], [0.09, 0.085, 1], [0.09, 0.06]], { axis: 'x', segments: 28 });
      C.lathe(mesh, [[0.09, 0.05], [0.09, 0.065, 1], [0, 0.07]], { axis: 'x', segments: 28, material: C.RUBBER });
      return;
    }
    /* the handwheel, the one part in the accent */
    const ring = 0.19, turn = dogs * Math.PI / 2;
    C.lathe(mesh, [[ring - 0.028, 0.13], [ring, 0.102], [ring + 0.028, 0.13], [ring, 0.158], [ring - 0.028, 0.13]], { axis: 'x', segments: 32, material: 5 });
    for (let k = 0; k < 4; k++) {
      const a = turn + k * TAU / 4;
      C.bar(mesh, [0.13, 0, 0], [0.13, ring * Math.cos(a), ring * Math.sin(a)], 0.018, 5);
    }
    C.lathe(mesh, [[0.055, 0.04], [0.055, 0.165, 1], [0, 0.175]], { axis: 'x', segments: 16, material: 5 });
  }

  /* dogs in tenths, so a moving door reuses what it built */
  function hatchAt(mesh, s, wheel) {
    const dogs = Math.round(clamp(-s / DOG, 0, 1) * 10) / 10;
    once(mesh, `hatch ${dogs} ${wheel}`, (part) => hatch(part, dogs, wheel));
  }

  /* inner: hinged upright at the back, swinging into the station side */
  function innerHatch(mesh, s) {
    const from = count(mesh), a = 66 * RAD * smooth(s), x = BULK + 0.045, hz = HINGE_in;
    hatchAt(mesh, s, true);
    /* strap hinges across the face, from the pin */
    for (const y of [-0.27, 0.27]) C.bar(mesh, [0.07, y, hz], [0.07, y, hz + 0.44], 0.032, C.RUBBER);
    move(mesh, from, ([px, py, pz]) => {
      const d = pz - hz; /* from the hinge, in the shut door's plane */
      return [x + px * Math.cos(a) - d * Math.sin(a), py, hz + px * Math.sin(a) + d * Math.cos(a)];
    });
    /* the pin stands still, on two brackets from the bulkhead */
    C.bar(mesh, [x + 0.07, -0.43, hz], [x + 0.07, 0.43, hz], 0.03, C.METAL);
    for (const y of [-0.27, 0.27]) {
      C.lathe(mesh, [[0.055, -0.07], [0.055, 0.07, 1], [0, 0.07]], { at: [x + 0.07, y, hz], axis: 'y', segments: 14 });
      C.bar(mesh, [x + 0.07, y * 1.35, hz], [BULK, y * 1.35, hz - 0.08], 0.035);
    }
  }

  const OUTER_deg = 155, HINGE_out = [X1 + 0.045, HATCH + 0.04];
  /* a point in the outer hatch's own frame: out of its face, down it from the hinge, across it */
  function outerLocal([px, py, pz], s) {
    const a = OUTER_deg * RAD * smooth(s), dx = px - HINGE_out[0], dy = py - HINGE_out[1];
    return [dx * Math.cos(a) + dy * Math.sin(a), dx * Math.sin(a) - dy * Math.cos(a), pz];
  }

  /* outer: hinged level at the top, swinging out and up */
  function outerHatch(mesh, s) {
    const from = count(mesh), a = OUTER_deg * RAD * smooth(s), [x, hy] = HINGE_out;
    hatchAt(mesh, s, false);
    move(mesh, from, ([px, py, pz]) => {
      const d = hy - py;
      return [x + px * Math.cos(a) + d * Math.sin(a), hy + px * Math.sin(a) - d * Math.cos(a), pz];
    });
    for (const z of [-0.2, 0.2]) C.bar(mesh, [x - 0.09, hy - 0.02, z], [x + 0.03, hy + 0.03, z], 0.038);
  }

  /* ---- the suit ---- */

  /* pale suit fabric: the runtime's two-tone skin painted white, which stays white in dark themes too (the plain
     skin banded the limbs like a zebra). Strokes run down the cloth; only a bellows is ringed */
  const SKIN = 18;
  function skin(mesh, build, ringed = false) {
    const from = count(mesh);
    build();
    C.paint(mesh, from, SKIN, (x, y, z, u, v, circ) => ringed ? [v * circ, u * 1.4, 1] : [u, v * circ * 1.2, 1]);
    lift(mesh, from, 0.8);
  }
  /* a limb through root, joint and end, radii at the three: smooth cloth either side of a ridged bellows */
  function limb(mesh, a, j, b, [ra, rj, rb], side = [1, 0, 0]) {
    const at = (t, ridged) => {
      const [p, q, k, r0, r1] = t < 0.5 ? [a, j, t * 2, ra, rj] : [j, b, t * 2 - 1, rj, rb];
      const r = lerp(r0, r1, k) * (ridged ? 1 + 0.2 * Math.abs(Math.sin((t - 0.5) * 46)) - 0.04 : 1);
      return [...add(p, scale(sub(q, p), k)), r, r];
    };
    for (const [from, to, n, ridged] of [[0, 0.37, 8, false], [0.37, 0.63, 18, true], [0.63, 1, 8, false]]) {
      skin(mesh, () => C.loft(mesh, Array.from({ length: n }, (_, i) => at(lerp(from, to, i / (n - 1)), ridged)), { segments: 14, up: side }), ridged);
    }
  }
  const band = (mesh, at, axis, r, thick) => {
    const a = norm(axis);
    C.loft(mesh, [[-1, 0.8], [-0.7, 1], [0.7, 1], [1, 0.8]].map(([h, k]) => [...add(at, scale(a, h * thick)), r * k, r * k]), { segments: 18, material: C.METAL });
  };

  const SUIT = 1.13; /* the figure's size in the chamber */
  let suit_kept;
  /* the figure, facing +x, hips near the origin, 1.2 tall */
  function suit() {
    if (suit_kept) return suit_kept;
    const mesh = C.createMesh();
    /* torso: waist, chest, shoulders; deeper than a body because it is a shell */
    skin(mesh, () => C.tube(mesh, [[-0.005, -0.09, 0, 0.1, 0.12], [0.005, 0.03, 0, 0.115, 0.13], [0.012, 0.16, 0, 0.14, 0.17], [0.0, 0.26, 0, 0.125, 0.19], [-0.005, 0.31, 0, 0.07, 0.11]], 16, { segments: 24, up: [1, 0, 0] }));
    skin(mesh, () => C.tube(mesh, [[-0.005, -0.06, 0, 0.1, 0.125], [0, -0.14, 0, 0.1, 0.14], [0.005, -0.2, 0, 0.05, 0.09]], 8, { segments: 18, up: [1, 0, 0] }));
    band(mesh, [0, -0.07, 0], [0, 1, 0], 0.135, 0.022);
    for (const z of [-1, 1]) {
      /* legs trail a little, knees soft, one further than the other */
      const lag = z < 0 ? 0.07 : 0;
      const hip = [0, -0.15, z * 0.08], knee = [0.075 - lag, -0.37, z * 0.11], ankle = [-0.02 - lag * 2, -0.57, z * 0.125];
      limb(mesh, hip, knee, ankle, [0.09, 0.074, 0.058]);
      band(mesh, ankle, sub(ankle, knee), 0.07, 0.018);
      C.blob(mesh, add(ankle, [0.035, -0.055, 0]), [1, -0.15, 0], 0.11, 0.05, 0.065, C.METAL, 14);
      C.blob(mesh, add(ankle, [0.04, -0.095, 0]), [1, -0.15, 0], 0.105, 0.018, 0.064, C.RUBBER, 12);
      /* arms held a little forward and out, as they drift */
      const shoulder = [0, 0.235, z * 0.2], elbow = [0.015 - lag * 0.5, 0.05, z * 0.31], wrist = [0.19 - lag * 0.7, 0.0, z * 0.29];
      limb(mesh, shoulder, elbow, wrist, [0.082, 0.062, 0.047]);
      band(mesh, add(shoulder, [0, -0.015, z * 0.012]), sub(elbow, shoulder), 0.093, 0.016);
      band(mesh, wrist, sub(wrist, elbow), 0.058, 0.017);
      C.blob(mesh, add(wrist, [0.062, -0.004, 0]), [1, -0.1, 0], 0.052, 0.036, 0.046, C.RUBBER, 10);
      C.blob(mesh, add(wrist, [0.055, 0.022, -z * 0.036]), [1, 0.5, -z * 0.5], 0.032, 0.016, 0.016, C.RUBBER, 8);
    }
    /* ring collar and helmet, with a dark window and nothing in it */
    band(mesh, [0, 0.305, 0], [0, 1, 0], 0.122, 0.028);
    const head = [0.012, 0.44, 0];
    const helmet = count(mesh);
    C.blob(mesh, head, [1, 0, 0], 0.14, 0.138, 0.138, SKIN, 26);
    C.paint(mesh, helmet, SKIN, (x, y) => [x, y * 0.7, 1]);
    lift(mesh, helmet, 0.5);
    /* the window: a patch of a slightly larger ball. A ruled rim read as goggles in dark themes */
    const on = (az, el, r = 0.146) => add(head, [r * Math.cos(el) * Math.cos(az), r * Math.sin(el), r * Math.cos(el) * Math.sin(az)]);
    const edge = (k) => { /* a squircle in (azimuth, elevation) */
      const c = Math.cos(k), s = Math.sin(k), p = (v) => Math.sign(v) * Math.abs(v) ** 0.6;
      return [p(c) * 62 * RAD, p(s) * 34 * RAD - 2 * RAD];
    };
    sheet(mesh, [0, 0.55, 1].map((t) => Array.from({ length: 29 }, (_, i) => {
      const [az, el] = edge(i / 28 * TAU), p = on(az * t, el * t);
      return [p, norm(sub(p, head)), az * t * 0.146, el * t * 0.146];
    })), C.RUBBER, 0.1);
    /* the backpack, its straps, and a chest box with two knobs */
    const pack = count(mesh);
    C.prism(mesh, [[-0.3, -0.07], [-0.14, -0.1], [-0.11, 0.0], [-0.11, 0.3], [-0.16, 0.39], [-0.28, 0.39], [-0.32, 0.33], [-0.32, -0.02]], 0.31, { smooth_deg: 20 });
    C.paint(mesh, pack, SKIN, (x, y) => [x, y * 0.8, 1]);
    for (const z of [-0.157, 0.157]) ink(mesh, [[-0.29, -0.05, z], [-0.15, -0.075, z], [-0.135, 0.0, z], [-0.135, 0.3, z], [-0.175, 0.365, z], [-0.27, 0.365, z], [-0.295, 0.315, z], [-0.29, -0.05, z]], 0.006);
    ink(mesh, [[-0.315, 0.17, 0.157], [-0.135, 0.17, 0.157]], 0.006);
    C.box(mesh, { at: [0.155, 0.12, 0], size: [0.07, 0.11, 0.17] });
    for (const z of [-0.04, 0.045]) C.blob(mesh, [0.198, 0.14, z], [1, 0, 0], 0.014, 0.022, 0.022, 8, 8);
    /* hose from the pack round to the chest box */
    C.tube(mesh, [[-0.15, -0.02, 0.15], [-0.03, -0.035, 0.2], [0.1, 0.0, 0.16], [0.15, 0.07, 0.07]].map((p) => [...p, 0.022, 0.022]), 20, { segments: 8, material: C.RUBBER });
    return (suit_kept = mesh);
  }

  /* where the figure floats, as [exit, x, y, lean, turn toward the viewer]: it levels out, goes through the
     hatchway head first, and only rights itself once its boots are past the wall */
  const PATH = [[0, 0.53, -0.02, 11, 38], [0.28, 0.68, 0, 88, 0], [0.68, 1.93, 0, 86, 0], [0.84, 2.04, -0.03, 50, 22], [1, 2.0, -0.07, 15, 46]];
  function place(exit, t_s) {
    const k = smooth(exit), i = Math.max(1, PATH.findIndex((row) => row[0] >= k)), a = PATH[i - 1], b = PATH[i];
    const [x, y, lean, face] = [1, 2, 3, 4].map((j) => lerp(a[j], b[j], (k - a[0]) / (b[0] - a[0])));
    /* the drift stops in the hatchway, where there is little room */
    const free = 1 - clamp(Math.min(k / 0.15, (1 - k) / 0.1), 0, 1), bob = Math.sin(TAU * 0.09 * t_s) * 0.022 * free;
    const c = Math.cos(lean * RAD), s = Math.sin(lean * RAD), cf = Math.cos(face * RAD), sf = Math.sin(face * RAD);
    const turn = ([px, py, pz]) => {
      const x1 = px * c + py * s;
      return [x1 * cf - pz * sf, -px * s + py * c, x1 * sf + pz * cf];
    };
    return (p) => add([x, y + bob, 0.02], turn(p));
  }

  function figure(mesh, now) {
    const from = count(mesh), to = place(now.exit, now.t_s), breath = 0.014 * Math.sin(TAU * 0.25 * now.t_s);
    C.append(mesh, suit());
    /* 0.25 Hz: the chest and pack swell a little */
    const v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      const k = 1 + breath * clamp(1 - Math.abs(v[i + 1] - 0.17) / 0.2, 0, 1);
      v[i] *= k * SUIT; v[i + 1] *= SUIT; v[i + 2] *= k * SUIT;
    }
    /* arms drawn in to go through the hatchway */
    const x = to([0, 0, 0])[0], tuck = smooth((x - 0.62) / 0.35) * smooth((2.02 - x) / 0.3);
    for (let i = from * 10; i < v.length; i += 10) {
      if (Math.abs(v[i + 2]) > 0.2) { v[i + 2] *= 1 - 0.2 * tuck; v[i] *= 1 - 0.55 * tuck; }
    }
    move(mesh, from, to);
    /* the tether, from the waist back to a ring on the bulkhead. Inside it hangs slack; once the figure is out it
       runs through the hatchway and pays out in a loose curve below */
    const waist = to(scale([-0.04, -0.08, 0.13], SUIT)), ring = [BULK + 0.04, -0.62, -0.12];
    const out = smooth((waist[0] - 1.5) / 0.35), taut = smooth((waist[0] - 0.5) / 0.55), sway = 0.02 * Math.sin(TAU * 0.11 * now.t_s);
    const slack = (t) => add(add(ring, scale(sub(waist, ring), t)), [0, -(0.24 + sway) * (1 - taut) * 4 * t * (1 - t), 0.1 * Math.sin(Math.PI * t)]);
    const trail = [ring, [0.62, -0.5 + sway, 0.02], [X1 - 0.08, -0.27, 0.08], [1.66, -0.6 + sway, 0.18], waist];
    C.tube(mesh, trail.map((p, i) => {
      const from_ = slack(i / 4);
      return [...from_.map((v, j) => lerp(v, p[j], out)), 0.016, 0.016];
    }), 34, { segments: 8, material: C.RUBBER });
    C.lathe(mesh, [[0.035, -0.02], [0.055, 0.0], [0.035, 0.02], [0.02, 0.0], [0.035, -0.02]], { at: ring, axis: 'x', segments: 16 });
  }

  /* ---- gauge, bolts, fault bar, tag ---- */

  const GAUGE = [0.5, 1.34, -0.05];

  /* the theme's own paper, so that ink on it reads the same way in light and dark themes: the runtime's glass with
     its glints pushed off the face. 8 and 9 hold their lightness instead, which turned a filled bolt into an empty one */
  const PAPER = C.GLASS;
  const blank = (mesh, from) => C.paint(mesh, from, PAPER, () => [0, 1, 1]);
  /* a flat disc facing +z, `dz` in front of `at` */
  const disc = (mesh, [x, y, z], r, material, dz = 0) => C.lathe(mesh, [[r, -0.01], [r, 0.01, 1], [0, 0.01]], { at: [x, y, z + dz], axis: 'z', segments: 28, material });

  /* the needle sweeps 270 degrees: the share of checks passed, one mark per check. No checks, no needle */
  function gauge(mesh, share, n) {
    const r = 0.21, spot = (k, at_r, dz) => {
      const a = (225 - 270 * k) * RAD;
      return [GAUGE[0] + Math.cos(a) * at_r, GAUGE[1] + Math.sin(a) * at_r, GAUGE[2] + dz];
    };
    C.lathe(mesh, [[r + 0.035, -0.07], [r + 0.035, 0.01, 1], [0, 0.01]], { at: GAUGE, axis: 'z', segments: 28 });
    const face = count(mesh);
    disc(mesh, GAUGE, r, PAPER, 0.012);
    blank(mesh, face);
    ink(mesh, Array.from({ length: 33 }, (_, i) => spot(i / 32 * 4 / 3, r + 0.035, 0.014)), 0.011);
    if (!n) return;
    for (let i = 0; i <= n; i++) C.bar(mesh, spot(i / n, r * (i && i < n ? 0.78 : 0.68), 0.03), spot(i / n, r * 0.95, 0.03), i && i < n ? 0.007 : 0.012, 11);
    if (share === null) return;
    C.bar(mesh, spot(share + 2 / 3, r * 0.2, 0.05), spot(share, r * 0.74, 0.05), 0.018, 11);
    disc(mesh, GAUGE, 0.035, 11, 0.055);
  }

  /* one bolt per check on the plinth: a solid head is passed, a ring pending, a cross failed */
  function bolts(mesh, states) {
    const n = states.length;
    if (!n) return;
    const gap = Math.min(0.28, 2.16 / n), r = Math.min(0.075, gap * 0.45);
    states.forEach((state, i) => {
      const at = [0.06 + (i - (n - 1) / 2) * gap, -1.2, 0.11];
      const from = count(mesh);
      disc(mesh, at, r, state === 'passed' ? 11 : PAPER, 0.012);
      if (state !== 'passed') blank(mesh, from);
      if (state === 'passed') return;
      ink(mesh, Array.from({ length: 17 }, (_, k) => add(at, [r * Math.cos(k / 16 * TAU), r * Math.sin(k / 16 * TAU), 0.03])), 0.009);
      if (state === 'failed') for (const d of [-1, 1]) C.bar(mesh, add(at, [-r * 0.9, -r * 0.9 * d, 0.045]), add(at, [r * 0.9, r * 0.9 * d, 0.045]), r * 0.2, 11);
    });
  }

  /* a bar dropped across the outer hatch (rejected), k of the way down */
  function barred(mesh, k) {
    if (!(k > 0)) return;
    const x = X1 + 0.16, up = (1 - k) * 0.25;
    for (const d of [-1, 1]) {
      const a = [x, -0.5 + up, -0.5 * d], b = [x, 0.5 + up, 0.5 * d];
      C.bar(mesh, a, b, 0.045, C.METAL);
      ink(mesh, [add(a, [0.05, 0, 0]), add(b, [0.05, 0, 0])], 0.02);
    }
  }
  /* both doors open, or out without approval: a jam bar right across the chamber */
  function jammed(mesh) {
    const a = [-0.75, -0.72, 0.62], b = [1.55, 0.72, 0.62];
    const from = count(mesh);
    C.bar(mesh, a, b, 0.065);
    blank(mesh, from);
    for (const d of [-0.066, 0.066]) ink(mesh, [add(a, [-d * 0.5, d, 0.066]), add(b, [-d * 0.5, d, 0.066])], 0.016);
    for (const p of [a, b]) C.box(mesh, { at: p, size: [0.2, 0.2, 0.16] });
  }
  /* a paper tag on a string: the reading is old */
  function tag(mesh) {
    const top = [-0.42, 0.99, 0.02], at = [-0.62, 0.62, 0.7];
    ink(mesh, [top, [-0.5, 1.05, 0.4], add(at, [0, 0.14, 0])], 0.012);
    const from = count(mesh), shape = [[-0.17, -0.2], [0.17, -0.2], [0.17, 0.08], [0.07, 0.17], [-0.07, 0.17], [-0.17, 0.08]];
    C.prism(mesh, shape, 0.02);
    blank(mesh, from);
    ink(mesh, [...shape, shape[0]].map(([x, y]) => [x, y, 0.015]), 0.012);
    for (const y of [-0.04, -0.11]) ink(mesh, [[-0.1, y, 0.015], [0.09, y, 0.015]], 0.01);
    disc(mesh, [0, 0.1, 0], 0.025, 11, 0.015);
    move(mesh, from, ([x, y, z]) => add(at, [x * 0.985 - y * 0.17, x * 0.17 + y * 0.985, z]));
  }

  /* what the bolts and the needle show this frame */
  /* one bolt seats for each passed check as the gauge reaches it, and the needle rests on the seated count, so the
     two agree in every frame. Words come from the data alone and never pass through here */
  function shown(r, now) {
    /* from the motion's own copy, which lags the data while the outer door is closing */
    const n = now.states.length;
    if (!n || now.share === null) return { states: now.states, share: null };
    const seated = Math.min(now.states.filter((s) => s === 'passed').length, Math.floor(now.share * n + 1e-9));
    let left = seated;
    return { states: now.states.map((s) => s !== 'passed' ? s : left-- > 0 ? 'passed' : 'pending'), share: seated / n };
  }
  const replayStart = (to) => ({ ...start({ ...to, inner: 1, outer: -DOG, exit: 0, bar: 0 }), share: to.share === null ? null : 0 });

  /* everything for one frame. What the data does not say is drawn half-tone (ghosts) or not at all */
  function model(mesh, r, now, stale) {
    const unsure = C.createMesh();
    innerHatch(r?.inner ? mesh : unsure, now.inner);
    outerHatch(r?.outer ? mesh : unsure, now.outer);
    if (r) figure(mesh, now);
    const { states, share } = shown(r, now), n = states.length;
    join(mesh, [hull(), built(`gauge ${share} ${n}`, (part) => gauge(part, share, n)), built(`bolts ${states}`, (part) => bolts(part, states))]);
    barred(mesh, now.bar);
    if (r?.fault) jammed(mesh);
    if (stale) tag(mesh);
    return { ghosts: unsure.i.length ? [unsure] : [] };
  }

  const VIEW = { yaw: 27, pitch: 13, at: [0.557, 0.05, -0.095], span: [3.7, 3.07], radius: 2.4, ground: false }; /* right-hand room is for the walk out */

  C.airlock = { LENGTH, DIAMETER, VIEW, DOG, HATCH, X_end, X1, BULK, BULK_t, read, sentence, posture, start, advance, model, isStale, figure, outerLocal, shown, replayStart };
  if (!C.AtelierCreature) return;

  const style = document.createElement('style');
  style.textContent = `airlock-gate .creature__stage:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .airlock-gate__live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }`;
  document.head.append(style);

  /* canvas pixels per CSS pixel on a 1x screen. The runtime draws at 1.6; this stage is wide enough that 1.6 breaks
     the 4 ms frame budget, and 1.45 looks the same */
  const PX_MIN = 1.45;

  class AirlockGate extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'stale-after'];
    get animal() { return 'Airlock'; }
    get action() { return 'Replay'; }
    get view() { return VIEW; }

    fit() {
      super.fit();
      const gl = this.gl, px = Math.min(this.px, Math.max(devicePixelRatio || 1, PX_MIN));
      if (!this.ready || !this.buffer || px === this.px) return;
      this.px = px;
      this.canvas.width = Math.round(this.w * px);
      this.canvas.height = Math.round(this.h * px);
      gl.deleteFramebuffer(this.buffer.fbo); gl.deleteTexture(this.buffer.depth); gl.deleteTexture(this.buffer.picture);
      this.buffer = this.target(this.canvas.width, this.canvas.height, true);
      this.refresh();
    }

    /* a copy the setter takes back: `fault` is worked out here, not given */
    get data() {
      if (!this.reading) return null;
      const { fault, ...given } = this.reading;
      return structuredClone(given);
    }
    /* the reading that may be shown: none while its age cannot be judged */
    get current() { return this.ageless ? null : this.reading ?? null; }
    set data(value) {
      let next;
      try { next = read(value); } catch (e) {
        /* an old picture under a rejected update would pass for current */
        this.reading = null; this.rejected = true; this.update();
        throw e;
      }
      this.reading = next; this.rejected = false;
      this.update();
    }

    connectedCallback() {
      /* a value set before the element was defined shadows the setter */
      let early;
      if (Object.hasOwn(this, 'data')) { early = this.data; delete this.data; }
      /* made first, so there is somewhere to speak even when the drawing cannot start */
      if (!this.live) {
        this.live = this.appendChild(document.createElement('span'));
        this.live.className = 'airlock-gate__live';
        this.live.setAttribute('role', 'status');
      }
      try {
        super.connectedCallback(); /* throws without WebGL2, and the throw stays loud */
        this.act.addEventListener('click', () => this.replay(), { signal: this.abort.signal });
      } finally {
        if (early !== undefined) this.data = early;
        else this.update();
      }
    }
    disconnectedCallback() {
      clearTimeout(this.timer);
      this.now = null;
      super.disconnectedCallback();
    }
    attributeChangedCallback(name) {
      if (name === 'stale-after') { if (this.abort) this.update(); } else super.attributeChangedCallback(name);
    }

    get staleAfter_s() {
      const n = Number(this.getAttribute('stale-after') ?? 300);
      need(Number.isFinite(n) && n > 0, `stale-after is a number of seconds above 0, not "${this.getAttribute('stale-after')}"`);
      return n;
    }

    /* take in a new reading, or notice that the one held has gone stale */
    update() {
      if (!this.abort) return;
      clearTimeout(this.timer);
      let after_s, refusal;
      try { after_s = this.staleAfter_s; } catch (e) { refusal = e; } /* thrown again below, once the words are right */
      this.ageless = !!refusal;
      const r = this.current;
      this.stale = isStale(r, Date.now(), after_s);
      if (r?.as_of && !this.stale) this.timer = setTimeout(() => this.update(), Math.min(2 ** 31 - 1, Math.max(1000, Date.parse(r.as_of) + after_s * 1000 - Date.now() + 50)));
      const to = posture(r);
      /* the first reading is shown as it is; only later ones move there */
      if (!this.now || !this.had || this.motionless || this.paused || this.stale || !r) this.now = { ...start(to), t_s: this.now?.t_s ?? 0 };
      this.had = !!r;
      this.to = to;
      const line = this.status();
      if (this.live.textContent !== line) this.live.textContent = line;
      this.draw();
      if (!this.gl) this.say(); /* nothing is drawn, so the caption and label are written here */
      this.sync();
      if (refusal) throw refusal;
    }

    /* from the waiting position to what the data says now. It changes nothing but the drawing */
    replay() {
      if (!this.current || this.current.fault || this.stale) return;
      this.now = replayStart(this.to);
    }

    reset() { this.to ??= posture(null); this.now ??= start(this.to); }
    pose() { this.now = start(this.to ?? posture(null)); }
    step(dt_s) { if (!this.stale) this.now = advance(this.now, this.to, dt_s); }
    build(mesh) { return model(mesh, this.current, this.now, this.stale); }
    status() {
      if (this.rejected) return 'No data: the last update was rejected.';
      if (this.ageless) return 'No data: stale-after is not a number of seconds above 0.';
      return sentence(this.reading ?? null, this.stale);
    }
    describe() { return this.gl ? this.status() : `${this.status()} The drawing needs WebGL2, which this browser does not offer.`; }
    sync() {
      if (!this.act) return super.sync();
      const held = document.activeElement === this.act;
      super.sync();
      if (!this.gl) this.act.hidden = this.pauser.hidden = true;
      else this.act.hidden ||= !this.current || !!this.current.fault || this.stale;
      /* a button that goes away must not take the keyboard's place with it */
      if (held && this.act.hidden) {
        const next = this.pauser.hidden ? this.stage : this.pauser;
        if (next === this.stage) next.tabIndex = -1;
        next.focus();
      }
    }
  }
  C.AtelierCreature.define('airlock-gate', AirlockGate);
})();
