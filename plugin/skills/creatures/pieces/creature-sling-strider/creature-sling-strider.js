/* <creature-sling-strider>: an invented animal of a light world. Three long legs, knees high over a body slung
   between them, and no eyes: its front is a throat that opens in three petals round two feeler threads.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   The walking speed follows the Froude number Fr = v^2/gL (https://pmc.ncbi.nlm.nih.gov/articles/PMC2719915/);
   the animal, its gravity, sizes and timings are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, norm } = C.v;

  const FROUDE = 0.25, G_m_s2 = 9.81 / 6, HIP_m = 1.5;
  const SPEED_m_s = Math.sqrt(FROUDE * G_m_s2 * HIP_m);
  const SWING_s = 0.9, CYCLE_s = 3 * SWING_s; /* one leg at a time, so two are always down */
  const HALF_m = SPEED_m_s * (CYCLE_s - SWING_s) / 2;
  const LAG = 0.1;                            /* cycles the slung body runs behind the hips */
  const LOOK_s = 1.2, TAU = Math.PI * 2;
  const THIGH_m = 1.6, SHIN_m = 2.65, THIGH_radius_m = 0.27, SHIN_radius_m = 0.135, ANKLE_m = 0.2;
  /* The runtime pushes hide behind z = 0, below y = 2, back into near black. The whole animal stands this far to the
     near side of that, with the view and its ground moved along, so the picture is the same and the far leg keeps its tone */
  const STAND_z_m = 1.85;
  const VIEW = { yaw: 30, pitch: 9, at: [0.3, 1.6, STAND_z_m], span: [6.1, 3.9], radius: 3.6 };
  /* toward the key light, as the runtime places it: the default --creature-light of -38 degrees, 48 up */
  const LIGHT = (() => {
    const rad = Math.PI / 180, y = VIEW.yaw * rad, p = VIEW.pitch * rad, az = -38 * rad, el = 48 * rad;
    const right = [Math.cos(y), 0, -Math.sin(y)], toward = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
    return norm(add(add(scale(right, Math.sin(az) * Math.cos(el)), [0, Math.sin(el), 0]), scale(toward, Math.cos(az) * Math.cos(el))));
  })();

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;
  const sum = (...v) => v.reduce((s, x) => add(s, x));
  const rand = (n) => { const x = Math.sin(n * 91.345 + 47.853) * 43758.5453; return x - Math.floor(x); };

  /* two at the shoulders and one behind, in the order they step. home: where a foot stands; out: where its knee points */
  const LEGS = [
    { hip: [0.42, 1.48, 0.24], home: [0.75, 1.3], out: [-0.15, 1] },
    { hip: [-0.46, 1.32, 0], home: [-1.45, 0.2], out: [-1, 0.12], knee: [-0.9, 0.8], swing_out: 0.75 }, /* its foot swings round outside the flank, or the body hides it */
    { hip: [0.42, 1.48, -0.24], home: [0.75, -1.3], out: [-0.15, -1] },
  ];

  /* where the hips ride: up over each step and aside, away from the foot in the air */
  function hub(phase) {
    const q = wrap(phase) * 3, i = Math.floor(q) % 3, k = Math.sin(Math.PI * (q - Math.floor(q)));
    return [0, 0.07 * k - 0.02, -0.11 * Math.sign(LEGS[i].hip[2]) * k];
  }
  const sag = (phase) => hub(phase - LAG);

  /* one foot against the body: x from its home spot, y off the ground */
  function step(i, phase) {
    const q = wrap(phase - i / 3);
    if (q > 1e-9 && q < 1 / 3 - 1e-9) {
      const k = q * 3, m = -SPEED_m_s * SWING_s; /* leaves and arrives at the ground's speed, so touchdown does not skid */
      const x = -HALF_m * (2 * k ** 3 - 3 * k ** 2 + 1) + m * (k ** 3 - 2 * k ** 2 + k) + HALF_m * (-2 * k ** 3 + 3 * k ** 2) + m * (k ** 3 - k ** 2);
      return { planted: false, k, x, y: 0.55 * Math.sin(Math.PI * k) };
    }
    const s = q <= 1e-9 ? CYCLE_s - SWING_s : Math.max(0, q - 1 / 3) * CYCLE_s;
    return { planted: true, k: 0, x: HALF_m - SPEED_m_s * s, y: 0 };
  }
  const ground_m = (phase) => SPEED_m_s * CYCLE_s * phase;

  function legs(phase) {
    const h = hub(phase);
    return LEGS.map((leg, i) => {
      const f = step(i, phase), hip = add(leg.hip, h), foot = [leg.home[0] + f.x, f.y, leg.home[1] + (leg.swing_out ?? 0) * Math.sin(Math.PI * f.k)];
      const { joint, end } = C.twoBone(hip, add(foot, [0, ANKLE_m, 0]), THIGH_m, SHIN_m, [(leg.knee ?? leg.out)[0], 1.1, (leg.knee ?? leg.out)[1]]);
      return { hip, knee: joint, ankle: end, foot, thigh_m: THIGH_m, shin_m: SHIN_m, planted: f.planted, k: f.k };
    });
  }

  /* walking it runs on; asked to stop it finishes the step in the air */
  function advance(phase, dt_s, walking) {
    const next = phase + dt_s / CYCLE_s;
    return walking ? next : Math.min(next, Math.ceil(phase * 3 - 1e-9) / 3);
  }

  const rest = () => ({ t_s: 0, look: 0, phase: 0 });
  const still = () => ({ t_s: 1.2, look: 1, phase: 1 / 6 });
  /* held, the throat lifts and opens first; only then do the legs move */
  function act({ t_s, look, phase }, dt_s, held) {
    const next = clamp(look + (held ? 1 : -1) * dt_s / LOOK_s, 0, 1);
    return { t_s: t_s + dt_s, look: next, phase: advance(phase, dt_s, held && next >= 1) };
  }

  const idle = (t_s) => [0, 0.035 * Math.sin(TAU * t_s / 5), 0.04 * Math.sin(TAU * t_s / 5 + 1.6)];
  /* how far the body is from its built place: it swings in its sling */
  const hang = ({ t_s, phase }) => add(sag(phase), idle(t_s));

  /* the mouth: where it is, which way it opens, and its own up and side */
  function mouth(state) {
    const k = smooth(state.look), t = state.t_s;
    const at = sum([lerp(2.2, 2.25, k), lerp(2.42, 2.78, k) + 0.05 * Math.sin(t * 0.8), 0.2], hang(state));
    const out = norm([0.74, lerp(-0.1, -0.02, k), lerp(0.66, 0.54, k) + (1 - k) * 0.12 * Math.sin(t * 0.55)]);
    const side = norm(cross(out, [0, 1, 0]));
    return { at, out, side, up: cross(side, out), open: clamp(lerp(0.64, 1, k) + 0.07 * Math.sin(t * 1.9) * (1 - 0.6 * k), 0, 1) };
  }

  /* the mouth where it is drawn */
  const throat = (state) => { const head = mouth(state); return { ...head, at: add(head.at, [0, 0, STAND_z_m]) }; };

  const LIP_m = 0.21, PETAL_m = 0.74, ROWS = 12;
  /* each petal's midline, from the lip forward; shut its tip hooks in, open it flares */
  function petals(head, open) {
    return [78, 198, 318].map((deg, petal) => {
      const a = deg * Math.PI / 180, radial = add(scale(head.side, Math.cos(a)), scale(head.up, Math.sin(a)));
      const spine = [{ p: add(head.at, scale(radial, LIP_m)), turn: 0 }];
      for (let i = 1; i <= ROWS; i++) {
        /* the top one is seen along its own surface when half open, so it alone turns out further there */
        const s = i / ROWS, turn = lerp(0.2, 0.78, open) + lerp(-0.85, 0.3, open) * s * s + (petal ? 0 : 1.3 * open * (1 - open));
        const way = add(scale(head.out, Math.cos(turn)), scale(radial, Math.sin(turn)));
        spine.push({ p: add(spine[i - 1].p, scale(way, PETAL_m / ROWS)), turn });
      }
      spine[0].turn = spine[1].turn;
      return { radial, spine, tip: spine.at(-1).p, thick_m: 0.11 };
    });
  }

  /* a surface through rows of points; `way` says which side of it is seen */
  function sheet(mesh, rows, way, material, u0 = 0) {
    const R = rows.length, N = rows[0].length, base = mesh.v.length / 10;
    let u = u0;
    for (let r = 0; r < R; r++) {
      if (r) u += C.v.len(sub(rows[r][N >> 1], rows[r - 1][N >> 1])) || 0.02;
      const wide = rows[r].slice(1).reduce((s, p, i) => s + C.v.len(sub(p, rows[r][i])), 0);
      for (let c = 0; c < N; c++) {
        const du = sub(rows[Math.min(r + 1, R - 1)][c], rows[Math.max(r - 1, 0)][c]);
        const dv = sub(rows[r][Math.min(c + 1, N - 1)], rows[r][Math.max(c - 1, 0)]);
        let n = norm(cross(du, dv));
        if (dot(n, way(r, c)) < 0) n = scale(n, -1);
        mesh.v.push(...rows[r][c], ...n, u, c / (N - 1), 2 * wide, material);
      }
    }
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < N - 1; c++) {
      const i = base + r * N + c;
      mesh.i.push(i, i + N, i + 1, i + 1, i + N, i + N + 1);
    }
  }

  const tube = (mesh, points, rings, segments, material, u0 = 0) => C.loft(mesh, C.resample(points, rings), { segments, material, u0 });

  /* one petal: a thick shell, cupped toward the throat, edged in horn */
  function petal(mesh, head, { radial, spine, thick_m }) {
    const COLS = [-1, -0.82, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.82, 1];
    const inner = [], outer = [], normals = [], halves = [];
    spine.forEach(({ p, turn }, i) => {
      const s = i / ROWS;
      const half = s < 0.3 ? lerp(0.17, 0.235, smooth(s / 0.3)) : 0.225 * Math.cos((s - 0.3) / 0.7 * Math.PI / 2) ** 0.9 + 0.01;
      const n = norm(sub(scale(radial, Math.cos(turn)), scale(head.out, Math.sin(turn))));
      const across = norm(cross(radial, head.out)), thick = lerp(thick_m, 0.02, s);
      normals.push(n);
      halves.push(half);
      const mid = COLS.map((c) => sum(p, scale(across, c * half), scale(n, -0.5 * half * c * c)));
      inner.push(mid);
      outer.push(mid.map((q, j) => add(q, scale(n, thick * (1 - 0.75 * COLS[j] ** 2)))));
    });
    /* inside is a stretched sheet (material 16): strokes a set distance from the midrib, unevenly spaced, thinning
       toward the rim and darkening into the throat; its `fraction out` runs only a short way, or its noise ripples
       the strokes. The top petal casts onto the others, and this takes only a
       third of a cast shadow, where skin took all of it and blotted */
    const from = mesh.v.length / 10;
    sheet(mesh, inner, (r) => scale(normals[r], -1), C.MEMBRANE);
    for (let j = 0, at = from * 10; j < inner.length * COLS.length; j++, at += 10) {
      const row = Math.floor(j / COLS.length), s = row / ROWS, c = COLS[j % COLS.length];
      const q = c * halves[row];
      mesh.v.splice(at + 6, 3, 1.7 * q + 0.018 * Math.sin(q * 37) + 0.01 * Math.sin(q * 83 + 2), 0.22 * s, (1 - s) ** 1.3 * (1 - 0.35 * c * c));
    }
    sheet(mesh, outer, (r) => normals[r], 6, 30);
    const rim = [...outer.map((row) => row[0]), ...outer.map((row) => row.at(-1)).reverse()];
    C.loft(mesh, rim.map((p, i) => { const r = 0.022 + 0.018 * Math.sin(Math.PI * i / (rim.length - 1)); return [...p, r, r]; }), { segments: 7, material: 2, u0: 0.02 });
    /* a blunt hook of horn at the tip */
    const tip = spine.at(-1).p, along = norm(sub(tip, spine.at(-2).p)), hook = sum(tip, scale(along, 0.07), scale(radial, -0.045));
    tube(mesh, [[...sub(tip, scale(along, 0.06)), 0.032, 0.035], [...add(tip, scale(along, 0.025)), 0.024, 0.022], [...hook, 0.004, 0.004]], 8, 8, 8);
  }

  const ringAt = (head, depth, r, n = 20) => Array.from({ length: n + 1 }, (_, i) => {
    const a = i / n * TAU;
    return sum(head.at, scale(head.out, -depth), scale(head.side, Math.cos(a) * r), scale(head.up, Math.sin(a) * r));
  });

  /* the inside of the throat: a funnel with two folds, going down into the dark */
  function gullet(mesh, head) {
    const inward = (rows) => (r, c) => sub(sum(head.at, scale(head.out, 0.1)), rows[r][c]);
    for (const [spec, material] of [[[[0, LIP_m], [0.05, 0.185], [0.1, 0.17]], 6], [[[0.1, 0.17], [0.24, 0.12], [0.37, 0.002]], 8]]) {
      const rows = spec.map(([d, r]) => ringAt(head, d, r));
      sheet(mesh, rows, inward(rows), material, 31);
    }
    for (const [depth, r, fat, material] of [[0.005, 0.22, 0.045, 6], [0.09, 0.165, 0.022, 6]]) {
      C.loft(mesh, ringAt(head, depth, r, 22).map((p, i) => { const w = fat * (1 + 0.45 * Math.sin(i * 2.7 + depth * 40)); return [...add(p, scale(head.out, 0.018 * Math.sin(i * 1.9 + depth * 60))), w, w]; }), { segments: 8, material, u0: 0.02 });
    }
  }

  /* the two feeler threads: the only colour it has */
  function threads(mesh, head, t_s) {
    for (const z of [-1, 1]) {
      const on = (d, x, y) => sum(head.at, scale(head.out, d), scale(head.side, x * z), scale(head.up, y));
      const w = Math.sin(t_s * 1.7 + z), v = Math.cos(t_s * 1.3 + 2 * z);
      /* they part to either side and curl up at the tip, so they never read as one tongue */
      const end = on(0.5 + 0.03 * v, 0.36 + 0.05 * w, 0.17 + 0.06 * v);
      tube(mesh, [[...on(-0.2, 0.05, -0.03), 0.024, 0.024], [...on(0.12, 0.09, -0.05), 0.021, 0.021],
        [...on(0.36, 0.2 + 0.03 * w, -0.06 + 0.03 * v), 0.017, 0.017], [...on(0.47, 0.32 + 0.04 * w, 0.04 + 0.06 * v), 0.014, 0.014],
        [...end, 0.012, 0.012]], 16, 7, 5);
      C.blob(mesh, end, head.out, 0.03, 0.027, 0.027, 5, 8);
    }
  }

  /* tail stub to throat in one skin: [x, y, half height, half width] */
  const TRUNK = [[-1.04, 1.14, 0.02, 0.02], [-1.0, 1.14, 0.14, 0.12], [-0.88, 1.12, 0.25, 0.21], [-0.55, 1.08, 0.41, 0.33], [-0.05, 1.14, 0.53, 0.45],
    [0.38, 1.33, 0.55, 0.47], [0.74, 1.66, 0.43, 0.37]];
  const BELLY_m = Math.min(...TRUNK.map(([, y, h]) => y - h)), TRUNK_top_m = Math.max(...TRUNK.map(([, y, h]) => y + h));

  function trunk(mesh, head, move, breath) {
    const body = TRUNK.map(([x, y, h, w]) => [...add([x, y, 0], move), h * (1 + breath), w * (1 + breath)]);
    const behind = (d, drop) => add(head.at, sub(scale(head.out, -d), [0, drop, 0]));
    const chest = add([0.74, 1.66, 0], move), low = behind(0.62, 0.16);
    const neck = [[...C.v.add(scale(chest, 0.55), scale(low, 0.45)).map((c, i) => c + [0.06, -0.08, 0][i]), 0.23, 0.21],
      [...low, 0.18, 0.17], [...behind(0.34, 0.03), 0.25, 0.25], [...behind(0.14, 0), 0.28, 0.28], [...behind(0, 0), 0.23, 0.23]];
    const from = mesh.v.length / 10;
    tube(mesh, [...body, ...neck], 54, 28, 6, 1);
    C.sculpt(mesh, from, [[0.42, 1.55, 0.42], [0.42, 1.55, -0.42], [-0.5, 1.45, 0]].map((at) => ({ at: add(at, move), r: 0.6, push: 0.13 })));
  }

  /* turns the far leg's hide across the light, keeping a quarter of its modelling: a step back in tone, and the
     shadow the body throws on it has little light to take away */
  const ACROSS = 0.05;
  function turnAway(mesh, from) {
    const v = mesh.v;
    for (let at = from * 10; at < v.length; at += 10) {
      const n = [v[at + 3], v[at + 4], v[at + 5]], lit = dot(n, LIGHT);
      const facing = ACROSS + 0.25 * lit, round = norm(sub(n, scale(LIGHT, lit)));
      v.splice(at + 3, 3, ...add(scale(round, Math.sqrt(1 - facing * facing)), scale(LIGHT, facing)));
    }
  }

  /* thigh, knee, shin and a three-toed foot */
  function limb(mesh, { hip, knee, ankle, foot, planted, k }, out, move, far, joint = out) {
    const mid = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
    const bow = (p, by) => add(p, scale(out, by));
    /* the hip is the body's: its top follows the sling, the knee the step. It starts small, inside the body */
    const top = mid(hip, add(hip, move), 0.6);
    const start = mesh.v.length / 10;
    tube(mesh, [[...top, 0.27, 0.16], [...bow(mid(top, knee, 0.2), 0.02), THIGH_radius_m, 0.18], [...bow(mid(top, knee, 0.45), 0.04), 0.24, 0.18],
      [...mid(top, knee, 0.72), 0.16, 0.14], [...knee, 0.11, 0.105]], 18, 16, 6, 20);
    if (!far) C.merge(mesh, start, 1.3, 1.3, 2.05);
    /* the knee runs on into a blunt spur, so it is a joint of bone and not a pin */
    const up = norm([joint[0] * 0.45, 1, joint[2] * 0.45]), /* the spur leads the way the knee points */ on = (d, r) => [...add(knee, scale(up, d)), r, r * 0.95];
    tube(mesh, [on(-0.14, 0.1), on(-0.02, 0.118), on(0.08, 0.098), on(0.14, 0.07), on(0.175, 0.004)], 9, 12, 6, 20);
    tube(mesh, [[...knee, 0.11, 0.1], [...bow(mid(knee, ankle, 0.14), 0.09), 0.105, 0.098], [...bow(mid(knee, ankle, 0.3), 0.17), SHIN_radius_m, 0.115],
      [...bow(mid(knee, ankle, 0.55), 0.09), 0.068, 0.064], [...bow(mid(knee, ankle, 0.82), 0), 0.05, 0.05], [...ankle, 0.094, 0.092],
      [...add(foot, [0, 0.09, 0]), 0.085, 0.1]], 28, 12, 6, 20);
    /* toes hang while the foot is in the air and spread when it takes the weight */
    const droop = planted ? 0 : Math.sin(Math.PI * k), heading = Math.atan2(out[2], out[0]);
    const claws = [];
    for (const [spread, long] of [[-0.85, 0.4], [0.05, 0.5], [0.95, 0.37]]) {
      const a = heading + spread, on = (d, y) => add(foot, [Math.cos(a) * d, y + droop * (0.2 - d * 0.45), Math.sin(a) * d]);
      tube(mesh, [[...add(foot, [0, 0.1, 0]), 0.085, 0.085], [...on(long * 0.45, 0.085), 0.065, 0.07], [...on(long * 0.75, 0.07), 0.06, 0.06], [...on(long, 0.045), 0.04, 0.042]], 8, 9, 6, 24);
      claws.push([[...on(long * 0.97, 0.048), 0.032, 0.028], [...on(long + 0.08, 0.04), 0.02, 0.016], [...on(long + 0.14, 0.012), 0.003, 0.003]]);
    }
    if (far) turnAway(mesh, start);
    for (const claw of claws) tube(mesh, claw, 5, 6, 8);
  }

  /* grit carried past at the ground's speed, so a planted foot can be seen to stay with it */
  const PEBBLES = Array.from({ length: 24 }, (_, i) => {
    const r = 0.018 + 0.06 * rand(i * 3 + 2) ** 3, mesh = C.createMesh();
    C.blob(mesh, [0, r * 0.45, -0.65 + rand(i * 3 + 1) * 2.5], [1, 0, rand(i) - 0.5], r * 1.5, r * 0.6, r, 6, 6);
    return mesh;
  });
  function grit(mesh, ground) {
    PEBBLES.forEach((pebble, i) => {
      const x = -4.2 + wrap(rand(i * 3) - ground / 8.4) * 8.4, base = mesh.v.length / 10, v = pebble.v;
      for (let at = 0; at < v.length; at += 10) mesh.v.push(v[at] + x, v[at + 1], v[at + 2], v[at + 3], v[at + 4], v[at + 5], v[at + 6], v[at + 7], v[at + 8], v[at + 9]);
      for (const n of pebble.i) mesh.i.push(n + base);
    });
  }

  function build(mesh, state) {
    const head = mouth(state), move = hang(state), breath = 0.025 * Math.sin(TAU * state.t_s / 5);
    trunk(mesh, head, move, breath);
    legs(state.phase).forEach((l, i) => limb(mesh, l, norm([LEGS[i].out[0], 0, LEGS[i].out[1]]), move, LEGS[i].home[1] < 0, LEGS[i].knee && norm([LEGS[i].knee[0], 0, LEGS[i].knee[1]])));
    gullet(mesh, head);
    for (const p of petals(head, head.open)) petal(mesh, head, p);
    threads(mesh, head, state.t_s);
    grit(mesh, ground_m(state.phase));
    /* it has no eyes: the thread roots stand in for them, so a helmet still knows where the head is */
    const centre = sub(head.at, scale(head.out, 0.22)), root = (z) => sum(head.at, scale(head.out, -0.1), scale(head.side, 0.08 * z));
    C.mark(mesh, { centre, crown: add(centre, scale(head.up, 0.42)), snout: add(head.at, scale(head.out, 0.26)), eyeL: root(-1), eyeR: root(1) });
    /* stand it (and the runtime's ground, already in the mesh) at STAND_z_m */
    for (let at = 2; at < mesh.v.length; at += 10) mesh.v[at] += STAND_z_m;
  }

  C.slingStrider = { STAND_z_m, LIGHT, SPEED_m_s, CYCLE_s, VIEW, TRUNK, TRUNK_top_m, BELLY_m, THIGH_radius_m, SHIN_radius_m, LAG,
    legs, ground_m, hub, sag, advance, rest, still, act, throat, petals, build };
  if (!C.AtelierCreature) return;

  class CreatureSlingStrider extends C.AtelierCreature {
    get animal() { return 'Sling strider'; }
    get action() { return 'Walk on'; }
    get helmetFit() { return { r: 1.75, at: [0.35, 0], neck: [-0.35, -1], collar: 46, zoom: 0.95 }; }
    get view() { return VIEW; }

    reset() { this.now = rest(); }
    pose() { this.now = still(); }
    get busy() { return this.now.look > 0; }
    step(dt_s, held) { this.now = act(this.now, dt_s, held); }

    build(mesh) {
      build(mesh, this.now);
      return { scroll: ground_m(this.now.phase) };
    }

    describe() {
      const { look, phase } = this.now, raised = legs(phase).some((l) => !l.planted);
      const mouth = look > 0.6 ? 'its three-petal throat open toward you' : 'its three-petal throat held forward, half open';
      return raised ? `A sling strider with one foot raised, ${mouth}: ${SPEED_m_s.toFixed(2)} m/s in a sixth of Earth's gravity.`
        : `A sling strider standing on three feet, ${mouth}.`;
    }
  }
  C.AtelierCreature.define('creature-sling-strider', CreatureSlingStrider);
})();
