/* <creature-chameleon>: a veiled chameleon walking a branch, its eyes aiming on their own, its tongue striking a fly.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Gait from Higham & Jayne 2004; tongue reach from Anderson 2016; the outline, footfall order and rocking are
   design values drawn by eye. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, norm, cross, len } = C.v;

  const SVL = 3, SVL_cm = 18.1;                       /* snout to vent: world units, and the animals filmed */
  const STRIDE_s = 1.6, SPEED_cm_s = 17, DUTY = 0.6;
  const STRIDE = SPEED_cm_s * STRIDE_s / SVL_cm * SVL;
  const PELVIS_deg = 57, PELVIS_HALF = 0.22;
  const FEMUR = 0.72, TIBIA = 0.66, LIFT = 0.34, TAU = Math.PI * 2;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;
  const rand = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

  /* gait position: two small surges a stride; more would bend the published duty factor */
  const surge = (phase) => phase + 0.2 * Math.sin(2 * TAU * phase) / (2 * TAU);

  /* [name, joint along the body, side, footfall offset in strides] */
  const FEET = [['hind-left', -1.12, -1, 0], ['fore-right', 0.42, 1, 0.3], ['hind-right', -1.12, 1, 0.5], ['fore-left', 0.42, -1, 0.8]];

  /* where the feet, joints and pelvis are t_s into the walk; grip y is measured from the top of the branch */
  function walk(t_s) {
    const p = surge(t_s / STRIDE_s), yaw = PELVIS_deg / 2 * Math.sin(TAU * p);
    const feet = FEET.map(([name, at, side, off]) => {
      const fore = name.startsWith('fore'), q = wrap(p - off), planted = q < DUTY;
      const half = STRIDE * DUTY / 2, k = planted ? q / DUTY : (q - DUTY) / (1 - DUTY);
      /* the swing starts and ends at the branch's speed, so the foot settles without a skid */
      const back = -STRIDE * (1 - DUTY);
      const x = planted ? half - STRIDE * q
        : -half * (2 * k ** 3 - 3 * k ** 2 + 1) + back * (k ** 3 - 2 * k ** 2 + k) + half * (-2 * k ** 3 + 3 * k ** 2) + back * (k ** 3 - k ** 2);
      const y = planted ? 0 : LIFT * Math.sin(Math.PI * k) ** 1.2;
      /* the hips yaw, carrying each hip socket forward and back; the shoulders counter it, less */
      const swing = PELVIS_HALF * Math.sin((fore ? -0.6 : 1) * yaw * Math.PI / 180);
      const hip = [at - side * swing, 0.8, side * (fore ? 0.14 : 0.13)];
      const grip = [at + x, y, side * 0.05];
      const want = [grip[0] - x * 0.1, y + 0.3, side * 0.2];
      const { joint, end } = C.twoBone(hip, want, FEMUR, TIBIA, fore ? [-1, 0.7, side] : [1, 0.9, side]);
      return { name, side, fore, planted, k, hip, knee: joint, ankle: end, grip };
    });
    return { dist: STRIDE * p, yaw_deg: yaw, feet };
  }

  /* the eyes: each has its own seeded list of places to look, a new one every 0.5 to 2 s, and jumps there */
  const TARGETS = [-1, 1].map((side) => {
    const list = [];
    for (let at_s = 0, i = 0; i < 48; i++) {
      const n = i * 3 + (side + 1) * 500;
      list.push({ at_s, az: (rand(n + 1) - 0.5) * 2, el: (rand(n + 2) - 0.45) * 1.1 });
      at_s += 0.5 + 1.5 * rand(n + 3);
    }
    return list;
  });
  /* az 0 is straight out to the side, positive toward the snout */
  const AHEAD = { az: 1.1, el: -0.05 };
  function gaze(side, t_s, converge) {
    const list = TARGETS[side < 0 ? 0 : 1], last = list.at(-1).at_s, t = ((t_s % last) + last) % last;
    let i = 0;
    while (i < list.length - 1 && list[i + 1].at_s <= t) i++;
    const to = list[i], from = list[(i || list.length - 1) - (i ? 1 : 0)], k = smooth((t - to.at_s) / 0.12);
    if (converge >= 1) return AHEAD;
    return { az: lerp(lerp(from.az, to.az, k), AHEAD.az, converge), el: lerp(lerp(from.el, to.el, k), AHEAD.el, converge) };
  }

  /* the strike: eyes forward, out, held on the fly, back. The real extension is about 50 ms (3 frames at 60 a second),
     too quick to read, so it is drawn over 0.18 s: eleven frames, the whole tongue sharp in each. */
  const TONGUE = { reach: 1.5, aim_s: 0.55, extend_s: 0.18, hold_s: 0.12, retract_s: 0.45, real_ms: 50, chew_s: 1.2 };
  const STRIKE_s = TONGUE.aim_s + TONGUE.extend_s + TONGUE.hold_s + TONGUE.retract_s + TONGUE.chew_s;
  function strike(s) {
    const { aim_s, extend_s, hold_s, retract_s } = TONGUE, out_at = aim_s, back_at = aim_s + extend_s + hold_s;
    let out = 0;
    if (s > out_at && s < back_at) out = clamp((s - out_at) / extend_s, 0, 1) ** 1.4;
    else if (s >= back_at) out = 1 - smooth((s - back_at) / retract_s);
    const done = back_at + retract_s;
    return {
      out,
      converge: s < done ? smooth(s / (aim_s * 0.7)) : 1 - smooth((s - done) / 0.4),
      mouth: smooth((s - aim_s + 0.2) / 0.2) * (1 - smooth((s - done) / 0.15)),
      chew: s > done ? Math.abs(Math.sin((s - done) * 9)) * (1 - smooth((s - done - 0.7) / 0.4)) : 0,
      caught: s >= out_at + extend_s,
      s,
    };
  }

  const rest = () => ({ t_s: 0, walk_s: 0, strike_s: null, attended: false });
  function advance(now, dt_s, held) {
    let { walk_s, strike_s, attended } = now;
    if (held && !attended && strike_s === null) strike_s = 0;
    attended = held;
    /* it freezes wherever it is in the step to shoot, which a chameleon is apt to do anyway */
    if (strike_s !== null) { strike_s += dt_s; if (strike_s >= STRIKE_s) strike_s = null; }
    else if (!held) walk_s += dt_s;
    return { t_s: now.t_s + dt_s, walk_s, strike_s, attended };
  }
  /* a forefoot up, one eye back and one ahead */
  const STILL = { walk_s: 0.015 * STRIDE_s, eyes: [{ az: 0.3, el: 0.2 }, { az: -0.95, el: 0.15 }] };

  /* a path that leaves `from` at angle `a0` and winds `turn` radians over `long`, tighter toward the end */
  function curl(from, long, a0, turn, r0, r1, n = 40) {
    const out = [[...from, r0, r0 * 0.8]];
    let at = from;
    for (let i = 1; i <= n; i++) {
      const k = i / n, a = a0 + turn * ((i - 0.5) / n) ** 1.9, r = lerp(r0, r1, k ** 0.8);
      at = add(at, [Math.cos(a) * long / n, Math.sin(a) * long / n, 0]);
      out.push([...at, r, r * 0.8]);
    }
    return out;
  }
  /* the tail: down and back from the pelvis, then coiled under itself */
  const tail = (t_s) => curl([-1.38, 0.92, 0], 3.1, Math.PI - 0.12, 3.1 * Math.PI + 0.25 * Math.sin(t_s * 1.3), 0.2, 0.025, 60);

  const BRANCH_R = 0.2;
  const PLAIN = 40;                                   /* countershaded skin with strokes across u */
  /* head stations [x, top, chin, half width] */
  const HEAD = [[0.55, 1.36, 0.66, 0.15], [0.78, 1.42, 0.62, 0.2], [0.98, 1.44, 0.74, 0.215], [1.16, 1.34, 0.77, 0.18], [1.34, 1.18, 0.8, 0.12], [1.47, 1.04, 0.84, 0.065], [1.52, 0.95, 0.89, 0.01]];
  const EYE = [1.06, 1.14, 0.16];
  const MOUTH = [1.45, 0.89, 0];
  /* where the fly is: 1.5 snout-vent lengths from the mouth */
  const PREY = add(MOUTH, scale(norm([1, 0.085, 0]), TONGUE.reach * SVL));

  C.chameleon = { SVL, STRIDE_s, DUTY, FEMUR, TIBIA, TONGUE, STRIKE_s, AHEAD, TARGETS, STILL, PREY, MOUTH, walk, gaze, strike, rest, advance, tail };
  if (!C.AtelierCreature) return;

  const tube = (mesh, points, rings, segments, material, u0 = 0, up) => C.loft(mesh, C.resample(points, rings), { segments, material, u0, up });

  /* a small blunt cone: scales that stand out of the skin, no two the same size */
  function spike(mesh, at, dir, long, fat, material = 6) {
    tube(mesh, [[...at, fat, fat * 0.7], [...add(at, scale(dir, long * 0.6)), fat * 0.55, fat * 0.4], [...add(at, scale(dir, long)), 0.004, 0.004]], 4, 6, material, 21);
  }

  /* plain skin in engraved strokes at coordinate q, `tone` 0 dark to 0.5 pale */
  const skin = (mesh, from, uv) => C.paint(mesh, from, PLAIN, (x, y, z) => { const [q, tone] = uv(x, y, z); return [q, tone, 1]; });

  const SEVEN = Array.from({ length: 7 }, (_, k) => [Math.cos(k * TAU / 7), Math.sin(k * TAU / 7)]);

  /* granular skin: a low ringed scale laid on the surface at every chosen vertex from `from` on the near side.
     Sizes and shades differ, and `shade` paints the bars down the flank */
  function scales(mesh, from, every, radius, shade = () => 0.25) {
    const v = mesh.v, to = v.length / 10;
    for (let i = from; i < to; i++) {
      const at = i * 10;
      if (v[at + 5] < -0.15 || rand(i - from) > 1 / every) continue;
      const p = [v[at], v[at + 1], v[at + 2]], n = [v[at + 3], v[at + 4], v[at + 5]];
      const r = radius * (0.65 + 0.75 * rand(i - from + 9) ** 2), tone = clamp(shade(p[0], p[1]) + 0.25 * (rand(i - from + 5) - 0.5), 0, 1);
      const a = norm(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(n, a), base = v.length / 10;
      v.push(...add(p, scale(n, r * 0.45)), ...n, -10, r, tone, 19);
      /* plain numbers: hundreds of scales a frame, and short-lived arrays cost more than the maths */
      for (let k = 0; k < 7; k++) {
        const c = SEVEN[k][0], w = SEVEN[k][1];
        const x = a[0] * c + b[0] * w, y = a[1] * c + b[1] * w, z = a[2] * c + b[2] * w;
        const nx = n[0] + x * 0.7, ny = n[1] + y * 0.7, nz = n[2] + z * 0.7, per = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        v.push(p[0] + (x * r + n[0] * 0.006), p[1] + (y * r + n[1] * 0.006), p[2] + (z * r + n[2] * 0.006), nx * per, ny * per, nz * per, -10 - (k % 2 ? r : -r), 0.007, tone, 19);
        mesh.i.push(base, base + 1 + k, base + 1 + (k + 1) % 7);
      }
    }
  }
  /* how pale: the dark bars that follow the ribs, slanting back, and the darker ridge of the back */
  const bars = (x, y) => (Math.sin((x + 0.55 * y) * 6.2) > 0.35 ? 0.4 : 0.85) - 0.25 * smooth((y - 1.05) / 0.45);

  function body(mesh, rock, breath) {
    const rows = [[-1.42, 0.91, 0.19, 0.11], [-1.1, 0.98, 0.3, 0.14], [-0.65, 1.07, 0.46, 0.17], [-0.15, 1.08, 0.52, 0.19], [0.3, 1.02, 0.47, 0.19], [0.68, 1.0, 0.36, 0.17], [0.92, 1.02, 0.26, 0.13]]
      .map(([x, y, h, w]) => [x + rock * smooth((x + 1.4) / 1.6), y, 0, h * (1 + 0.025 * breath), w * (1 + 0.06 * breath)]);
    const path = C.resample(rows, 46), from = mesh.v.length / 10;
    C.loft(mesh, path, { segments: 34 });
    /* strokes run down the ribs, and the bars are painted into them */
    skin(mesh, from, (x, y) => [(x + 0.45 * y) * 1.05, 0.5 * bars(x, y)]);
    scales(mesh, from, 3, 0.029, (x, y) => bars(x, y) - 0.2);
    /* the saw of the back and throat */
    path.forEach((p, i) => {
      if (i % 2 || i > 42 || i < 2) return;
      spike(mesh, [p[0], p[1] + p[3] * 0.96, 0], norm([-0.35, 1, 0]), 0.05 + 0.055 * rand(i), 0.035);
      if (p[0] > 0.3) spike(mesh, [p[0], p[1] - p[3] * 0.95, 0], norm([0.1, -1, 0]), 0.06 + 0.06 * rand(i + 40), 0.028);
    });
    /* a row of larger tubercles down the middle of the flank */
    for (let i = 4; i < 42; i += 2) {
      const p = path[i], r = 0.02 + 0.022 * rand(i * 5);
      C.blob(mesh, [p[0], p[1] - 0.04 + 0.03 * rand(i), p[4] * 0.99], [0, 0, 1], r * 0.55, r, r * 1.2, 6, 7);
    }
  }

  /* one turret: a cone of skin ringed like a lid, a pinhole at its tip */
  function eye(mesh, side, look) {
    const root = [EYE[0], EYE[1], side * EYE[2]];
    const g = norm([Math.sin(look.az) * Math.cos(look.el), Math.sin(look.el), side * Math.cos(look.az) * Math.cos(look.el)]);
    const out = norm(add(g, [0, 0, side * 0.7])); /* the cone leans out of the head even when it looks ahead */
    const at = (k, d = out) => add(root, scale(d, k));
    const ring = [[0, 0.225], [0.07, 0.21], [0.13, 0.155], [0.17, 0.095], [0.19, 0.062]].map(([k, r], i) => [...at(k, i > 2 ? norm(add(out, g)) : out), r, r]);
    tube(mesh, ring, 14, 22, 6, 23);
    /* two creases round the lid */
    for (const [k, r] of [[0.085, 0.212], [0.155, 0.135]]) {
      const c = at(k), a = norm(cross(out, [0, 1, 0])), b = cross(a, out);
      tube(mesh, Array.from({ length: 13 }, (_, i) => [...add(c, add(scale(a, r * Math.cos(i * TAU / 12)), scale(b, r * Math.sin(i * TAU / 12)))), 0.006, 0.006]), 22, 4, 8);
    }
    const tip = at(0.19, norm(add(out, g)));
    C.blob(mesh, tip, g, 0.028, 0.058, 0.058, 8, 14);
    C.blob(mesh, add(tip, add(scale(g, 0.027), [0, 0.018, 0.012])), g, 0.006, 0.014, 0.014, 9, 8);
    return tip;
  }

  function head(mesh, jaw, rock) {
    const move = (p) => [p[0] + rock, p[1], p[2]];
    const stations = HEAD.map(([x, top, chin, w]) => [...move([x, (top + chin) / 2 + jaw * 0.02, 0]), (top - chin) / 2, w]);
    let from = mesh.v.length / 10;
    tube(mesh, stations, 30, 30, 6, 4);
    scales(mesh, from, 4, 0.028, () => 0.6);
    /* the casque: a thin helmet standing high at the back of the skull */
    const casque = [[0.52, 1.3, 0.03], [0.62, 1.52, 0.2], [0.7, 1.66, 0.3], [0.82, 1.63, 0.27], [1.0, 1.48, 0.16], [1.18, 1.33, 0.07], [1.34, 1.18, 0.03]];
    from = mesh.v.length / 10;
    const crest = mesh.v.length / 10;
    tube(mesh, casque.map(([x, y, h]) => [...move([x, y, 0]), h, 0.05 + h * 0.12]), 26, 18, PLAIN);
    /* ridges fanning up the helmet from behind the eye */
    skin(mesh, from, (x, y) => [1.1 * Math.hypot(x - rock - 1.2, y - 0.6), 0.3]);
    scales(mesh, from, 4, 0.026, () => 0.5);
    for (const [i, [x, y]] of [[0.6, 1.66], [0.68, 1.94], [0.77, 1.94], [0.86, 1.85], [0.95, 1.71], [1.06, 1.56], [1.16, 1.42], [1.27, 1.29]].entries()) {
      spike(mesh, move([x, y - 0.04, 0]), norm([-0.55, 1, 0]), 0.05 + 0.04 * rand(i + 7), 0.028);
    }
    C.headgear(mesh, crest);
    /* lower jaw, hinged at the back */
    const hinge = move([0.72, 0.9, 0]), c = Math.cos(-jaw * 0.55), s = Math.sin(-jaw * 0.55);
    const drop = (x, y) => [hinge[0] + (x + rock - hinge[0]) * c - (y - hinge[1]) * s, hinge[1] + (x + rock - hinge[0]) * s + (y - hinge[1]) * c, 0];
    tube(mesh, [[...drop(0.72, 0.76), 0.13, 0.17], [...drop(1.0, 0.77), 0.09, 0.18], [...drop(1.28, 0.81), 0.06, 0.11], [...drop(1.48, 0.87), 0.012, 0.015]], 18, 20, 6, 8.5);
    for (const z of [-1, 1]) {
      /* the mouth line, drooping at the corner */
      tube(mesh, [[...move([1.49, 0.93, z * 0.035]), 0.008, 0.008], [...move([1.3, 0.885, z * 0.14]), 0.011, 0.011], [...move([1.05, 0.86, z * 0.208]), 0.011, 0.011], [...move([0.84, 0.8, z * 0.212]), 0.006, 0.006]], 12, 5, 8);
      C.blob(mesh, move([1.42, 1.04, z * 0.09]), [1, 0.3, z], 0.01, 0.016, 0.024, 8, 8); /* nostril */
    }
    if (jaw > 0.1) tube(mesh, [[...move([0.9, 0.87, 0]), 0.03, 0.12], [...move([1.3, 0.87 - jaw * 0.05, 0]), 0.02 + jaw * 0.05, 0.08], [...move([1.45, 0.89 - jaw * 0.07, 0]), 0.01, 0.03]], 6, 10, 8);
  }

  /* zygodactyl: toes bundled in two mitts that close round the branch from either side */
  function foot(mesh, f) {
    const [x, y, z] = f.grip, opening = y / LIFT, material = 6;
    const wrist = [x, y + 0.13, z];
    tube(mesh, [[...f.ankle, 0.075, 0.07], [...wrist, 0.085, 0.085]], 6, 10, material, 22);
    for (const way of [-1, 1]) {
      for (const [dx, far, fat] of way * f.side * (f.fore ? 1 : -1) > 0 ? [[0.07, 1.7, 0.072], [-0.04, 1.45, 0.066]] : [[0.02, 1.5, 0.082], [0.14, 1.15, 0.055], [-0.1, 1.2, 0.055]]) {
        const r = BRANCH_R + 0.045 + opening * 0.05;
        const on = (a, along) => [x + along, y - BRANCH_R + r * Math.cos(a), way * r * Math.sin(a)];
        const end = far * (1 - 0.55 * opening);
        tube(mesh, [[...wrist, fat, fat], [...on(end * 0.45, dx * 0.7), fat * 0.95, fat * 0.85], [...on(end * 0.8, dx), fat * 0.75, fat * 0.65], [...on(end, dx * 1.15), fat * 0.45, fat * 0.4]], 10, 8, material, 22);
        tube(mesh, [[...on(end, dx * 1.15), 0.018, 0.016], [...on(end + 0.09, dx * 1.22), 0.014, 0.013], [...on(end + 0.17, dx * 1.2), 0.002, 0.002]], 5, 5, 8);
      }
    }
  }

  function leg(mesh, f) {
    const mid = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), from = mesh.v.length / 10;
    tube(mesh, [[...f.hip, 0.22, 0.11], [...mid(f.hip, f.knee, 0.35), 0.165, 0.11], [...mid(f.hip, f.knee, 0.8), 0.105, 0.09], [...f.knee, 0.11, 0.095],
      [...mid(f.knee, f.ankle, 0.3), 0.12, 0.1], [...mid(f.knee, f.ankle, 0.8), 0.08, 0.075], [...f.ankle, 0.088, 0.082]], 26, 12, 6, 22);
    if (f.side > 0) scales(mesh, from, 7, 0.028, () => 0.6);
    spike(mesh, f.knee, norm([f.fore ? -1 : 1, 1, f.side * 0.3]), 0.1, 0.05);
    foot(mesh, f);
  }

  function branch(mesh, dist) {
    const path = Array.from({ length: 70 }, (_, i) => {
      const x = -3.4 + i * 0.165, at = x + dist;
      const lump = 1 + 0.07 * Math.sin(at * 3.1) + 0.05 * Math.sin(at * 7.9 + 1);
      return [x, -BRANCH_R, 0, BRANCH_R * lump * (x > 5.5 ? clamp(1 - (x - 5.5) / 2.4, 0.3, 1) : 1), BRANCH_R * lump];
    });
    const from = mesh.v.length / 10;
    C.loft(mesh, path, { segments: 18, material: C.TWO_TONE });
    /* bark: grain along the branch, wavering, carried with it; grey so that the animal stands forward */
    C.paint(mesh, from, C.TWO_TONE, (x, y, z, u, v) => [x + dist, BRANCH_R * Math.acos(Math.cos(v * TAU)) + 0.018 * Math.sin((x + dist) * 2.3 + v * 19), -1]);
    /* knots, twigs and a leaf or two ride along as the branch passes under */
    const SPAN = 10;
    for (const [i, [at, kind]] of [[0.4, 'leaf'], [1.9, 'knot'], [3.1, 'twig'], [4.8, 'knot'], [6.3, 'leaf'], [8.2, 'knot']].entries()) {
      const x = -2.9 + ((((at - dist + 2.9) % SPAN) + SPAN) % SPAN);
      if (kind === 'knot') { C.blob(mesh, [x, -BRANCH_R, BRANCH_R * 0.9], [0, 0, 1], 0.035, 0.07, 0.1, 8, 10); C.blob(mesh, [x, -BRANCH_R, BRANCH_R * 0.92], [0, 0, 1], 0.045, 0.035, 0.05, 2, 8); continue; }
      const side = i % 2 ? 1 : -1, tip = [x - 0.5, -0.95 - 0.1 * side, 0.3 * side];
      tube(mesh, [[x, -0.3, 0.05 * side, 0.06, 0.06], [x - 0.2, -0.62, 0.2 * side, 0.035, 0.035], [...tip, 0.018, 0.018]], 8, 8, 2, 1);
      if (kind === 'leaf') {
        const dir = norm([-0.75, -0.5, 0.2 * side]), mid = (k) => add(tip, add(scale(dir, k * 0.85), [0, -0.14 * k * k, 0]));
        tube(mesh, [[...tip, 0.015, 0.015], [...mid(0.3), 0.012, 0.19], [...mid(0.65), 0.012, 0.17], [...mid(1), 0.004, 0.008]], 16, 14, 40, 0, norm([0.1, 0.45, 1]));
        tube(mesh, Array.from({ length: 4 }, (_, k) => [...add(mid(k / 3), [0, 0.005, 0.016]), 0.008, 0.008]), 8, 5, 8);
      }
    }
  }

  /* a fly: hatched body, dark head and two veined wings held still, so each part stays sharp */
  function fly(mesh, at, t_s) {
    const p = add(at, [0.05 * Math.sin(t_s * 5.1), 0.06 * Math.sin(t_s * 3.3), 0]);
    /* thorax and abdomen hatched along their length: rings made it a bee */
    C.blob(mesh, add(p, [-0.03, 0, 0]), [1, 0.15, 0], 0.08, 0.075, 0.07, 13, 14);
    C.blob(mesh, add(p, [0.12, -0.02, 0]), [1, -0.2, 0], 0.12, 0.075, 0.07, 13, 14);
    C.blob(mesh, add(p, [-0.135, -0.005, 0]), [1, 0, 0], 0.045, 0.055, 0.055, 8, 12);
    for (const z of [-1, 1]) {
      const lift = 0.16 + 0.05 * Math.sin(t_s * 2.2 + z);
      /* one wing behind the other, and three veins fanning from the root of each */
      const root = add(p, [-0.03, 0.06, 0.02 * z]), tip = add(p, [0.2 + 0.06 * z, lift + 0.05 - 0.05 * z, 0.09 * z]), mid = scale(add(root, tip), 0.5);
      tube(mesh, [[...root, 0.004, 0.012], [...mid, 0.004, 0.062], [...add(mid, scale(sub(tip, mid), 0.6)), 0.004, 0.06], [...tip, 0.003, 0.012]], 10, 10, 9, 0, [0, 0, 1]);
      const across = norm(cross(sub(tip, root), [0, 0, 1]));
      for (const k of [-0.6, 0, 0.6]) tube(mesh, [[...add(root, [0, 0, 0.012]), 0.004, 0.004], [...add(add(mid, [0, 0, 0.012]), scale(across, k * 0.06)), 0.004, 0.004], [...add(add(mid, scale(sub(tip, mid), 0.75)), add([0, 0, 0.012], scale(across, k * 0.055))), 0.003, 0.003]], 6, 4, 8);
      for (const dx of [-0.08, 0, 0.08]) tube(mesh, [[...add(p, [dx, -0.04, 0.03 * z]), 0.008, 0.008], [...add(p, [dx * 1.6, -0.14, 0.09 * z]), 0.005, 0.005], [...add(p, [dx * 1.9, -0.21, 0.08 * z]), 0.003, 0.003]], 4, 4, 8);
    }
    return p;
  }

  function tongue(mesh, from, to, out) {
    const tip = add(from, scale(sub(to, from), out)), way = norm(sub(to, from));
    const sag = (k) => add(add(from, scale(sub(tip, from), k)), [0, -0.12 * out * Math.sin(Math.PI * k), 0.02]);
    tube(mesh, [[...from, 0.055, 0.075], [...sag(0.25), 0.042, 0.048], [...sag(0.6), 0.034, 0.038], [...sag(0.92), 0.045, 0.05], [...tip, 0.05, 0.055]], 26, 10, 5);
    C.blob(mesh, add(tip, scale(way, 0.05)), way, 0.15, 0.1, 0.11, 5, 14);
  }

  class CreatureChameleon extends C.AtelierCreature {
    get animal() { return 'Veiled chameleon'; }
    get action() { return 'Catch the fly'; }
    get helmetFit() { return { r: 1.6, at: [.3, .4], neck: [-1, -.45], collar: 30 }; }
    /* on a narrow drawing the whole tongue shot would leave the animal tiny, so it sits close and draws back to shoot */
    get view() {
      const s = this.now?.strike_s ?? null, far = this.w < 600 ? (s === null ? 0 : strike(s).converge) : 1;
      return { yaw: 11, pitch: 9, at: [lerp(-0.1, 2.0, far), lerp(0.85, 0.55, far), 0], span: [lerp(5.6, 9.5, far), lerp(2.3, 3.9, far)], radius: 4.9, ground: false };
    }

    connectedCallback() {
      this.pointer = null;
      super.connectedCallback();
      const signal = this.abort.signal;
      this.stage.addEventListener('pointermove', (e) => {
        const r = this.stage.getBoundingClientRect(), v = this.view, unit = Math.min(r.width / v.span[0], r.height / v.span[1]);
        /* the pointer in the drawing's plane */
        this.pointer = [v.at[0] + (e.clientX - r.left - r.width / 2) / unit, v.at[1] - (e.clientY - r.top - r.height / 2) / unit];
      }, { signal });
      this.stage.addEventListener('pointerleave', () => { this.pointer = null; }, { signal });
    }

    reset() { this.now = rest(); this.still = false; }
    pose() { this.now = { ...rest(), walk_s: STILL.walk_s }; this.still = true; }
    get busy() { return this.now.strike_s !== null; }
    step(dt_s, held) { this.still = false; this.now = advance(this.now, dt_s, held); }

    /* each eye: its own wandering, or the pointer while it is over the drawing, and both on the fly to shoot */
    looks() {
      if (this.still) return STILL.eyes;
      const at = this.now.strike_s === null ? null : strike(this.now.strike_s);
      return [-1, 1].map((side, i) => {
        if (at && at.s > 0.25) return gaze(side, this.now.t_s, at.converge);
        if (!this.pointer) return gaze(side, this.now.t_s, at ? at.converge : 0);
        const dx = this.pointer[0] - EYE[0], dy = this.pointer[1] - EYE[1];
        return { az: clamp(Math.atan2(dx, 2), -1.1, 1.1), el: clamp(Math.atan2(dy, Math.abs(dx) + 1), -0.6, 0.7) - 0.03 * i };
      });
    }

    build(mesh) {
      const w = walk(this.now.walk_s), at = this.now.strike_s === null ? null : strike(this.now.strike_s);
      /* the rocking of a leaf in a breeze, which stops while it takes aim */
      const rock = at || this.still ? 0 : 0.07 * Math.sin(TAU * 3 * this.now.walk_s / STRIDE_s);
      const jaw = at ? Math.max(at.mouth, at.chew * 0.25) : 0;
      branch(mesh, w.dist);
      body(mesh, rock, Math.sin(this.now.t_s * TAU / 4));
      head(mesh, jaw, rock);
      const looks = this.looks();
      const [eyeL, eyeR] = [-1, 1].map((side, i) => eye(mesh, side, looks[i]));
      C.mark(mesh, { centre: [0.93 + rock, 1.08, 0], crown: [0.93 + rock, 1.66, 0], snout: [1.52 + rock, 0.93, 0], eyeL, eyeR });
      for (const f of w.feet) leg(mesh, { ...f, hip: add(f.hip, [rock * (f.fore ? 1 : 0.15), 0, 0]) });
        const coil = mesh.v.length / 10;
      C.loft(mesh, tail(this.now.walk_s), { segments: 20, material: PLAIN });
      scales(mesh, coil, 4, 0.028, (x) => (Math.sin(x * 9) > 0.3 ? 0.35 : 0.8));
      /* the next fly comes in from the right once the last one has been swallowed */
      const eaten = at && at.caught;
      const arriving = at && at.s > STRIKE_s - 0.5 ? (STRIKE_s - at.s) / 0.5 : null;
      if (!eaten) fly(mesh, PREY, this.now.t_s);
      else if (arriving !== null) fly(mesh, add(PREY, [2.6 * arriving ** 2, 0.5 * arriving, 0]), this.now.t_s);
      const from = [MOUTH[0] - 0.05 + rock, MOUTH[1] - 0.02 - jaw * 0.03, 0];
      if (at && at.out > 0.02) {
        const aim = add(PREY, [-0.1, 0, 0]);
        tongue(mesh, from, aim, at.out);
        if (at.caught && at.out > 0.1) fly(mesh, add(add(from, scale(sub(aim, from), at.out)), [0.14, 0, 0]), this.now.t_s);
      }
      return {};
    }

    describe() {
      const s = this.now.strike_s;
      if (s !== null && s < TONGUE.aim_s) return 'Veiled chameleon, frozen, swinging both eyes onto the fly.';
      if (s !== null && s < STRIKE_s - TONGUE.chew_s) return `Veiled chameleon striking with its tongue, ${TONGUE.reach} body lengths: about ${TONGUE.real_ms} ms in life, drawn over ${Math.round(TONGUE.extend_s * 1000)} ms.`;
      if (s !== null) return 'Veiled chameleon swallowing the fly.';
      const [left, right] = this.looks().map((l) => (l.az < -0.3 ? 'back' : l.az > 0.3 ? 'ahead' : l.el > 0.2 ? 'up' : 'sideways'));
      return `Veiled chameleon walking a branch at ${SPEED_cm_s} cm/s, one stride every ${STRIDE_s} s. Left eye looking ${left}, right eye ${right}.`;
    }
  }
  C.AtelierCreature.define('creature-chameleon', CreatureChameleon);
})();
