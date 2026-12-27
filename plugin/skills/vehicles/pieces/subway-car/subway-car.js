/* <subway-car>: a New York R160 A car running over its track; hover, focus or "Stop at platform" brings it into a
   station, cycles the doors and sends it off again.
   Needs atelier.js, then ../../../creatures/assets/creature-geom.js, machine-geom.js and creature-base.js.
   Dimensions from the NYCT car data sheet (https://www.nycsubway.org/img/cars/sheet-r160.jpg). Positions along the car,
   the roof section, windows, trucks and underfloor boxes are read off its drawing by eye; door timing, running speed,
   third rail, track and station are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});

  const TAU = Math.PI * 2, IN = 0.0254;
  const L = 722.5 * IN, HEIGHT = 144.03 * IN, FLOOR = 45.5 * IN, WHEEL_d = 34 * IN;
  const PIVOTS = 535 * IN, WHEELBASE = 82 * IN, HALF_W = 1.49, NEXT_GAP = 3.5 * IN;
  const DOOR = { width: 50 * IN, height: 75 * IN, x: [3.2, 7.5, 11.8, 16.1].map((d) => L / 2 - d) }; /* the cab leads, toward +x */
  const LEAF = DOOR.width / 2;
  const WINDOWS = [[5.28, 1.28], [9.62, 1.3], [13.93, 1.32]].map(([d, width]) => ({ x: L / 2 - d, width }));
  const TRUCK_x = [-PIVOTS / 2, PIVOTS / 2];
  const WHEEL_x = TRUCK_x.flatMap((x) => [x - WHEELBASE / 2, x + WHEELBASE / 2]);
  const RAIL = 0.25; /* top of rail above the ground the shadow falls on */

  /* 2.5 mph/s and 3.2 mph/s from the sheet (the second is its emergency rate, the only braking it gives); 55 mph top */
  const ACC = 1.12, BRAKE = 1.43, KMH_MAX = 88.5, KMH = 20;
  const OPEN_s = 2, HOLD_s = 3, WARN_s = 1, CLOSE_s = 2.5, DWELL_s = OPEN_s + HOLD_s + WARN_s + CLOSE_s;

  const speed = (kmh) => {
    if (!(kmh >= 0 && kmh <= KMH_MAX)) throw new RangeError(`<subway-car> kmh: ${kmh} is not a speed from 0 to ${KMH_MAX}`);
    return kmh / 3.6;
  };
  /* wheel turns a second, and what the three-bolt cap is drawn at */
  function rates(v) {
    const true_rps = v / (Math.PI * WHEEL_d);
    return { true_rps, drawn_rps: C.displayRate(true_rps, 3) };
  }
  /* each truck's angle to the body on a curve: the body is a chord between the two pivots */
  function bogieYaw_rad(radius_m) {
    if (!(radius_m >= 42.7)) throw new RangeError('no car of this kind takes a curve under 42.7 m');
    return Math.asin(PIVOTS / 2 / radius_m);
  }

  const rest = (kmh = KMH) => ({ mode: 'run', v: speed(kmh), s: 0, cap: 0, t: 0, stop_s: null, attended: false });
  /* reduced motion: stopped with the doors half open, the one pose that shows both what it is and what it does */
  const still = () => ({ ...rest(0), mode: 'dwell', t: OPEN_s / 2, stop_s: 0 });

  function advance(now, dt_s, held, kmh = KMH) {
    const cruise = speed(kmh);
    let { mode, v, t, stop_s } = now;
    const was = v;
    if (mode === 'run') {
      v = cruise;
      stop_s = stop_s !== null && now.s - stop_s < 40 ? stop_s : null;
      if (held && !now.attended) { mode = 'brake'; stop_s = now.s + v * v / (2 * BRAKE); }
    }
    let ds = mode === 'run' ? v * dt_s : 0;
    if (mode === 'brake') {
      v = Math.max(0, was - BRAKE * dt_s);
      ds = Math.min((was + v) / 2 * dt_s, stop_s - now.s);
      if (v === 0 || now.s + ds >= stop_s) { ds = stop_s - now.s; v = 0; mode = 'dwell'; t = 0; }
    } else if (mode === 'dwell') {
      t += dt_s;
      if (t >= DWELL_s) { mode = 'depart'; t = 0; }
    } else if (mode === 'depart') {
      v = Math.min(cruise, was + ACC * dt_s);
      t += dt_s;
      ds = (was + v) / 2 * dt_s;
      if (v >= cruise) mode = 'run';
    }
    let cap = now.cap;
    if (ds > 0) {
      const r = rates(ds / dt_s);
      cap = (cap + C.wheelAngle(ds, WHEEL_d) * r.drawn_rps / r.true_rps) % TAU;
    }
    return { mode, v, s: now.s + ds, cap, t, stop_s, attended: held };
  }

  function doorOpen({ mode, t }) {
    if (mode !== 'dwell') return 0;
    if (t < OPEN_s) return t / OPEN_s;
    return Math.max(0, Math.min(1, (DWELL_s - t) / CLOSE_s));
  }
  const warning = ({ mode, t }) => mode === 'dwell' && t >= OPEN_s + HOLD_s;

  function describe(now) {
    if (now.mode === 'brake') return 'R160 subway car braking into the platform.';
    if (now.mode === 'depart') return 'R160 subway car leaving the platform.';
    if (now.mode === 'dwell') {
      const o = doorOpen(now);
      const doors = warning(now) ? (now.t < OPEN_s + HOLD_s + WARN_s ? 'doors open, about to close: stand clear' : 'doors closing')
        : o >= 1 ? 'doors open' : o >= 0.5 ? 'doors half open' : 'doors opening';
      return `R160 subway car stopped at the platform, ${doors}.`;
    }
    if (!now.v) return 'R160 subway car standing, doors closed.';
    const { true_rps, drawn_rps } = rates(now.v), drawn = drawn_rps < true_rps ? `, drawn at ${drawn_rps.toFixed(1)}` : '';
    return `R160 subway car running at ${Math.round(now.v * 3.6)} km/h; wheels turn ${true_rps.toFixed(1)} times a second${drawn}.`;
  }

  /* ---- drawing ------------------------------------------------------------------------------------------------ */

  const METAL = 25, GLASS = 26, BLACK = 27, ACCENT = 5, DARK = 8, PALE = 9, INK = 11;
  const up = (h) => RAIL + h;
  const box = (mesh, x0, x1, h0, h1, z0, z1, material = METAL) => C.box(mesh, { at: [(x0 + x1) / 2, up((h0 + h1) / 2), (z0 + z1) / 2], size: [x1 - x0, h1 - h0, z1 - z0], material });
  /* a ruled line between two points [x, h] on a face at depth z */
  const rule = (mesh, [x0, h0], [x1, h1], z, r = 0.012, material = INK) => C.bar(mesh, [x0, up(h0), z - r], [x1, up(h1), z - r], r, material);
  const frame = (mesh, x0, x1, h0, h1, z, r, material) => [[[x0, h0], [x1, h0]], [[x1, h0], [x1, h1]], [[x1, h1], [x0, h1]], [[x0, h1], [x0, h0]]].forEach(([a, b]) => rule(mesh, a, b, z, r, material));
  const rounded = (x0, x1, y0, y1, r) => {
    const k = Math.min(r, (x1 - x0) / 2.2, (y1 - y0) / 2.2);
    return [[x1 - k, y0 + k, -90], [x1 - k, y1 - k, 0], [x0 + k, y1 - k, 90], [x0 + k, y0 + k, 180]]
      .flatMap(([cx, cy, from]) => [0, 30, 60, 90].map((a) => [cx + k * Math.cos((from + a) * Math.PI / 180), cy + k * Math.sin((from + a) * Math.PI / 180)]));
  };
  /* a pane proud of a side wall, its face at z, with rounded corners and an ink gasket */
  const GLINTS = C.row(12, { jitter: 0.95, seed: 11 }).map((k, i) => ((k * 12 - i - 0.5) * 2 + (i % 3 - 1) * 0.45));
  function pane(mesh, x0, x1, h0, h1, z, gasket = 0.016, glint = 0) {
    const from = mesh.v.length;
    C.prism(mesh, rounded(x0, x1, up(h0), up(h1), 0.11), 0.008, { at: [0, 0, z - 0.004], material: GLASS });
    /* slides this pane's three strokes along it, by a share of its half width */
    for (let i = from; i < mesh.v.length; i += 10) mesh.v[i + 6] += GLINTS[glint] * mesh.v[i + 8];
    const edge = rounded(x0, x1, up(h0), up(h1), 0.11);
    edge.forEach((p, i) => { const q = edge[(i + 1) % edge.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-3) C.bar(mesh, [...p, z - gasket], [...q, z - gasket], gasket, INK); });
  }
  const disc = (mesh, at, r, material, axis = 'z', thick = 0.01) => C.lathe(mesh, [[0, 0], [r, 0, 1], [r, thick, 1], [0, thick]], { at, axis, material, segments: 24 });

  /* the body's cross section [z, height]: flat sides and a rounded roof */
  const SECTION = [[1.43, 1.03], [1.49, 1.1], [1.49, 3.02], [1.43, 3.22], [1.26, 3.4], [0.95, 3.52], [0.5, 3.59], [0, 3.61],
    [-0.5, 3.59], [-0.95, 3.52], [-1.26, 3.4], [-1.43, 3.22], [-1.49, 3.02], [-1.49, 1.1], [-1.43, 1.03]];
  function shell(mesh, x0, x1) {
    C.prism(mesh, SECTION.map(([z, h]) => [z, up(h)]), x1 - x0, { at: [(x0 + x1) / 2, 0, 0], axis: 'x' });
    box(mesh, x0 + 0.2, x1 - 0.2, 0.96, 1.05, -1.36, 1.36, DARK); /* side sill */
    rule(mesh, [x0, 1.16], [x1, 1.16], 1.506, 0.016);
    rule(mesh, [x0, 2.06], [x1, 2.06], 1.506, 0.016);
    rule(mesh, [x0, 3.1], [x1, 3.1], 1.506, 0.014);
    rule(mesh, [x0, 3.21], [x1, 3.21], 1.47, 0.03, DARK); /* the gutter */
    /* the belt rail and lower panel are a plane of their own: bare where the light lies along the belt, then
       flutes that grow heavier and closer toward the underframe, unevenly spaced */
    box(mesh, x0, x1, 1.16, 2.06, 1.488, 1.498, PALE);
    C.row(8, { jitter: 0.25, seed: 7 }).forEach((k) => rule(mesh, [x0, 1.17 + 0.7 * k ** 1.2], [x1, 1.17 + 0.7 * k ** 1.2], 1.502, 0.031 - 0.02 * k, DARK));
  }
  /* the fixed frame round a doorway, and the lit inside of the car behind the leaves: mostly bare paper, a few
     strokes for the ceiling light, the far side's doors and windows, a pole and a seat */
  function doorway(mesh, x) {
    const h1 = FLOOR + DOOR.height, line = (x0, h0, x1, h_, r = 0.012) => rule(mesh, [x + x0, h0], [x + x1, h_], 1.516, r, DARK);
    box(mesh, x - LEAF, x + LEAF, FLOOR, h1, 1.49, 1.51, PALE);
    frame(mesh, x - LEAF - 0.07, x + LEAF + 0.07, FLOOR - 0.04, h1 + 0.09, 1.525, 0.014);
    for (const h of [2.9, 2.98]) line(-LEAF, h, LEAF, h); /* the ceiling light band */
    for (const [a, b] of [[-0.3, -0.05], [0.05, 0.3]]) frame(mesh, x + a, x + b, 2.05, 2.72, 1.516, 0.01, DARK);
    line(0, FLOOR, 0, 2.8, 0.007);
    line(-LEAF, 1.62, -0.36, 1.62, 0.028); /* a seat and its back */
    line(-0.4, FLOOR, -0.4, 1.62);
    line(0.43, FLOOR, 0.43, h1, 0.024); /* the grab pole, nearer than the rest */
    box(mesh, x - LEAF, x + LEAF, FLOOR, FLOOR + 0.07, 1.505, 1.517, DARK);
  }
  /* each leaf slides into its pocket: what shows narrows from the middle outward */
  function leaves(mesh, x, open, glint) {
    const show = LEAF * (1 - open), h1 = FLOOR + DOOR.height;
    if (show < 0.02) return;
    for (const side of [-1, 1]) {
      const edge = x + side * LEAF, lead = edge - side * show, [x0, x1] = [edge, lead].sort((a, b) => a - b);
      box(mesh, x0, x1, FLOOR, h1, 1.49, 1.518);
      frame(mesh, x0, x1, FLOOR, h1, 1.525, 0.011);
      /* the leaf's own window, 0.1 to 0.54 m from its leading edge when shut, cut off by the pocket */
      const wide = Math.min(0.54, show) - 0.1;
      if (wide > 0.05) pane(mesh, ...[lead + side * 0.1, lead + side * (0.1 + wide)].sort((a, b) => a - b), 2.08, 2.98, 1.524, 0.012, glint + (side > 0));
    }
  }
  function lamp(mesh, x, lit) {
    box(mesh, x - 0.11, x + 0.11, 3.13, 3.2, 1.49, 1.518, INK);
    if (!lit) box(mesh, x - 0.085, x + 0.085, 3.145, 3.185, 1.51, 1.523, PALE);
  }

  /* a flat round face toward +z (or away), its strokes lying level rather than ringing it */
  const round = (mesh, x, h, r, z, material, thick = 0.02) => C.prism(mesh, rounded(x - r, x + r, up(h) - r, up(h) + r, r), thick, { at: [0, 0, z - thick / 2], material });
  const ring = (mesh, x, h, inner, outer, z, material) => C.lathe(mesh, [[inner, 0, 1], [outer, 0, 1], [outer, 0.012, 1], [inner, 0.012, 1], [inner, 0, 1]], { at: [x, up(h), z - 0.012], axis: 'z', material, segments: 20 });
  const AXLE = WHEEL_d / 2, R = WHEEL_d / 2, CAP_z = 1.13;
  /* one truck centred at x. The side frame stands in front of the wheels and covers their upper middle, so what
     shows of a wheel is its black face low down, the pale tread and the end cap on the axle box */
  const FRAME = [[-1.5, 0.7], [-1.28, 0.91], [-0.8, 0.91], [-0.5, 0.74], [0.5, 0.74], [0.8, 0.91], [1.28, 0.91], [1.5, 0.7],
    [1.5, 0.55], [1.22, 0.5], [0.82, 0.5], [0.52, 0.24], [-0.52, 0.24], [-0.82, 0.5], [-1.22, 0.5], [-1.5, 0.55]];
  function truck(mesh, x) {
    for (const z of [-0.78, 0.82]) for (const a of [-1, 1]) {
      round(mesh, x + a * WHEELBASE / 2, AXLE, R, z, BLACK, 0.1);
      ring(mesh, x + a * WHEELBASE / 2, AXLE, R - 0.045, R - 0.012, z + 0.006, PALE); /* the tread */
    }
    C.prism(mesh, FRAME.map(([a, h]) => [x + a, up(h)]), 0.12, { at: [0, 0, 0.99] });
    FRAME.forEach(([a, h], i) => { const [b, k] = FRAME[(i + 1) % FRAME.length]; rule(mesh, [x + a, h], [x + b, k], 1.07, 0.018); });
    for (const a of [-1, 1]) {
      const at = x + a * WHEELBASE / 2;
      box(mesh, at - 0.17, at + 0.17, 0.3, 0.6, 1.05, 1.1, PALE); /* axle box */
      frame(mesh, at - 0.17, at + 0.17, 0.3, 0.6, 1.11, 0.016);
      for (const h of [0.66, 0.74, 0.82]) rule(mesh, [at - 0.13, h], [at + 0.13, h], 1.075, 0.022); /* coil spring */
      /* brake unit: a lying cylinder on the frame and the rod that carries its shoe to the tread */
      const inboard = (from, to) => [x + a * from, x + a * to].sort((p, q) => p - q);
      box(mesh, ...inboard(0.24, 0.52), 0.38, 0.52, 1.05, 1.13, BLACK);
      box(mesh, ...inboard(0.52, 0.58), 0.35, 0.55, 1.05, 1.13, BLACK);
      rule(mesh, [x + a * 0.56, 0.42], [at - a * R, 0.36], 1.09, 0.025);
    }
    box(mesh, x - 0.34, x + 0.34, 0.73, 0.77, 0.95, 1.08, BLACK);
    C.lathe(mesh, [[0, 0], [0.25, 0, 1], [0.29, 0.04], [0.23, 0.085], [0.29, 0.13], [0.23, 0.175, 1], [0, 0.175]], { at: [x, up(0.77), 0.98], material: BLACK }); /* air spring */
    for (const h of [0.855, 0.945]) rule(mesh, [x - 0.25, h], [x + 0.25, h], 1.26, 0.009, PALE);
    C.bar(mesh, [x + 0.12, up(0.3), 1.05], [x + 0.12, up(0.17), 1.36], 0.025, BLACK);
    box(mesh, x - 0.08, x + 0.34, 0.14, 0.19, 1.31, 1.45, BLACK); /* third-rail shoe */
  }
  /* the end cap, the one part of a wheel seen to turn: three bolts and one dark mark, `angle` clockwise from the top */
  function caps(mesh, x, angle) {
    for (const a of [-1, 1]) {
      const at = x + a * WHEELBASE / 2, on = (turn, out) => [at + Math.sin(turn) * out, up(AXLE) + Math.cos(turn) * out, CAP_z];
      round(mesh, at, AXLE, 0.125, CAP_z - 0.01, INK);
      round(mesh, at, AXLE, 0.1, CAP_z, PALE);
      for (let k = 0; k < 3; k++) C.bar(mesh, on(angle + (k + 0.5) * TAU / 3, 0.052), on(angle + (k + 0.5) * TAU / 3, 0.078), 0.016, DARK);
      C.bar(mesh, on(angle, 0), on(angle, 0.098), 0.018, DARK);
    }
  }

  /* [from the cab-end anticlimber, to, bottom, top]: boxes slung under the floor, unequal */
  const BOXES = [[4.7, 5.35, 0.3, 0.97], [5.42, 6.32, 0.48, 0.97], [6.97, 7.51, 0.28, 0.9], [9.88, 10.36, 0.42, 0.95], [11.2, 12.5, 0.46, 0.9], [13.45, 13.85, 0.35, 0.93]];
  function underfloor(mesh) {
    const X = (d) => L / 2 - d;
    for (const [from, to, h0, h1] of BOXES) {
      box(mesh, X(to), X(from), h0, h1, 0.35, 1.3);
      frame(mesh, X(to) + 0.05, X(from) - 0.05, h0 + 0.05, h1 - 0.05, 1.312, 0.009);
    }
    C.lathe(mesh, [[0, 0], [0.19, 0], [0.22, 0.07, 1], [0.22, 1.16, 1], [0.19, 1.23], [0, 1.23]], { at: [X(8.89), up(0.62), 1.05], axis: 'x' }); /* air tank */
    box(mesh, X(9.65), X(8.93), 0.55, 0.97, 0.4, 1.2);
    disc(mesh, [X(13.0), up(0.62), 1.1], 0.25, METAL, 'z', 0.14);
    disc(mesh, [X(13.0), up(0.62), 1.24], 0.08, INK);
  }

  function cabEnd(mesh) {
    const F = L / 2 - 0.1;
    /* on the end face: a [z0, z1, h0, h1] rounded shape standing `proud` of it */
    const plate = (z0, z1, h0, h1, proud, material, r = 0.08) => C.prism(mesh, rounded(z0, z1, up(h0), up(h1), r), proud, { at: [F + proud / 2, 0, 0], axis: 'x', material });
    const line = (z0, h0, z1, h1, r = 0.014, material = INK, proud = 0.03) => C.bar(mesh, [F + proud, up(h0), z0], [F + proud, up(h1), z1], r, material);
    for (const [z0, z1, h0, h1] of [[0.54, 1.26, 2.02, 3.05], [-0.3, 0.3, 2.16, 3.01]]) {
      plate(z0 - 0.045, z1 + 0.045, h0 - 0.045, h1 + 0.045, 0.012, INK, 0.13);
      plate(z0, z1, h0, h1, 0.024, GLASS);
    }
    for (const z of [-0.47, 0.47]) line(z, FLOOR, z, 3.13);
    line(-0.47, 3.13, 0.47, 3.13);
    for (const h of [2.08, 1.8, 1.52]) for (const z of [-1, 1]) line(z * 0.42, h, 0, h - 0.34, 0.045); /* chevron */
    for (const z of [-1.07, -0.75, 0.75, 1.07]) {
      disc(mesh, [F, up(1.57), z], 0.12, INK, 'x', 0.02);
      disc(mesh, [F, up(1.57), z], 0.075, PALE, 'x', 0.03);
    }
    disc(mesh, [F, up(2.6), -0.88], 0.23, INK, 'x', 0.02);
    disc(mesh, [F, up(2.6), -0.88], 0.19, PALE, 'x', 0.03);
    plate(-0.26, 0.26, 3.22, 3.54, 0.015, INK); /* route sign */
    plate(-0.2, 0.2, 3.27, 3.49, 0.025, PALE);
    box(mesh, F, L / 2, 0.98, 1.13, -1.45, 1.45, DARK); /* anticlimber */
    rule(mesh, [F + 0.09, 1.055], [L / 2, 1.055], 1.462, 0.012, PALE);
    box(mesh, F, L / 2 + 0.12, 0.66, 0.84, -0.12, 0.12, BLACK); /* coupler */
    box(mesh, F - 0.4, F, 0.72, 0.8, -0.08, 0.08, BLACK);
  }

  /* car A: everything of it that never moves */
  function body(mesh) {
    shell(mesh, -L / 2 + 0.1, L / 2 - 0.1);
    box(mesh, -L / 2, -L / 2 + 0.1, 0.98, 1.13, -1.45, 1.45, DARK);
    for (const x of DOOR.x) doorway(mesh, x);
    const X = (d) => L / 2 - d;
    WINDOWS.forEach(({ x, width }, i) => {
      pane(mesh, x - width / 2, x + width / 2, 2.1, 3.0, 1.52, 0.016, i * 2 + 1);
      if (i === 0) { /* the route sign in the glass */
        box(mesh, x - 0.02, x + 0.36, 2.72, 2.9, 1.515, 1.524, PALE);
        frame(mesh, x - 0.02, x + 0.36, 2.72, 2.9, 1.528, 0.008);
      } else rule(mesh, [x - width / 2, 2.72 + i * 0.025], [x + width / 2, 2.72 + i * 0.025], 1.525, 0.009);
    });
    pane(mesh, X(1.72), X(1.05), 2.1, 3.0, 1.52, 0.016, 8);
    rule(mesh, [X(1.72), 2.52], [X(1.05), 2.52], 1.525, 0.016);
    /* the line roundel, the one accent; a flat prism, since a turned disc strokes itself like a starburst */
    for (const [r, material, proud] of [[0.25, INK, 0.012], [0.215, ACCENT, 0.022]]) {
      C.prism(mesh, rounded(X(2.08) - r, X(2.08) + r, up(2.42) - r, up(2.42) + r, r), proud, { at: [0, 0, 1.49 + proud / 2], material });
    }
    for (const d of [4.35, 17.25]) { box(mesh, X(d) - 0.19, X(d) + 0.19, 2.72, 2.92, 1.49, 1.505, INK); box(mesh, X(d) - 0.16, X(d) + 0.16, 2.75, 2.89, 1.49, 1.51, PALE); }
    /* roof: two air-conditioning pods and the dark louvred run between them */
    for (const [from, to] of [[1.13, 5.09], [13.5, 17.3]]) {
      box(mesh, X(to), X(from), 3.5, HEIGHT, -0.85, 0.85);
      for (const k of C.row(5, { seed: from * 10 | 0 })) rule(mesh, [X(to) + k * (to - from), 3.56], [X(to) + k * (to - from), 3.65], 0.862, 0.012);
    }
    box(mesh, X(13.33), X(5.09), 3.53, 3.64, -1.0, 1.0, BLACK);
    for (const x of TRUCK_x) truck(mesh, x);
    underfloor(mesh);
    cabEnd(mesh);
  }

  /* the end of the next car, behind the gap: it runs off the plate, so this reads as a train */
  function neighbour(mesh) {
    const end = -L / 2 - NEXT_GAP, x1 = end - 0.1, door = end - 2.25;
    shell(mesh, end - 5, x1);
    box(mesh, x1, end, 0.98, 1.13, -1.45, 1.45, DARK);
    doorway(mesh, door);
    truck(mesh, end - 2.38);
    for (const h of [1.6, 2.15, 2.7]) rule(mesh, [x1, h], [-L / 2 + 0.1, h - 0.08], 1.35, 0.018); /* safety chains */
    box(mesh, x1, -L / 2 + 0.1, 1.2, 2.9, -0.55, 0.55, BLACK); /* gangway */
    return door;
  }

  let fixed, moving;
  function parts() {
    if (fixed) return fixed;
    const car = C.createMesh(), next = C.createMesh();
    body(car);
    const next_door = neighbour(next);
    return (fixed = { car, next, next_door });
  }

  const REACH = 13;
  const wrap = (x, period) => ((x % period) + period) % period;
  const SLEEPERS = () => C.row(12, { jitter: 0.25, seed: 3 }).map((k) => k * 7.2);
  function track(mesh, s) {
    for (const z of [-0.75, 0.75]) C.box(mesh, { at: [0, RAIL - 0.06, z], size: [2 * REACH, 0.12, 0.07], material: METAL });
    box(mesh, -REACH, REACH, 0.06, 0.13, 1.36, 1.44, METAL); /* third rail */
    for (const at of SLEEPERS()) for (let x = wrap(at - s, 7.2) - 2 * 7.2; x < REACH; x += 7.2) {
      if (x > -REACH) C.box(mesh, { at: [x, 0.05, 0.12], size: [0.23, 0.1, 2.9], material: METAL });
    }
    for (let x = wrap(-s, 3.1) - 5 * 3.1; x < REACH; x += 3.1) if (x > -REACH) box(mesh, x - 0.05, x + 0.05, -0.15, 0.06, 1.35, 1.45, BLACK); /* insulators */
  }
  /* the far platform, its columns and the girder over them; X is how far ahead of its stopping place it is */
  const COLUMNS = [-9.1, -4.55, 0.25, 4.5, 8.8];
  function station(mesh, X) {
    const x0 = Math.max(-REACH, X - 11), x1 = Math.min(REACH, X + 11);
    if (x1 - x0 < 0.1) return;
    box(mesh, x0, x1, FLOOR - 0.2, FLOOR, -3.4, -1.8);
    rule(mesh, [x0, FLOOR - 0.04], [x1, FLOOR - 0.04], -1.78, 0.02);
    box(mesh, x0, x1, 4.3, 4.52, -2.5, -2.3);
    rule(mesh, [x0, 4.36], [x1, 4.36], -2.28, 0.015);
    for (const at of COLUMNS) {
      const x = X + at;
      if (x < x0 || x > x1) continue;
      box(mesh, x - 0.07, x + 0.07, -RAIL, 4.3, -2.46, -2.34);
      for (const side of [-0.13, 0.13]) box(mesh, x + side - 0.025, x + side + 0.025, -RAIL, 4.3, -2.52, -2.28); /* flanges */
    }
    const sign = X + 6.6;
    if (sign > x0 + 1 && sign < x1 - 1) { box(mesh, sign - 0.9, sign + 0.9, 3.86, 4.24, -2.3, -2.26, DARK); rule(mesh, [sign - 0.7, 4.05], [sign + 0.45, 4.05], -2.24, 0.035, PALE); }
  }

  function model(mesh, now) {
    const { car, next, next_door } = parts(), open = doorOpen(now), lit = warning(now);
    C.append(mesh, car);
    C.append(mesh, next);
    /* the doors only move in a station, so their mesh is kept until they do */
    const key = `${open} ${lit}`;
    if (moving?.key !== key) {
      moving = { key, mesh: C.createMesh() };
      [...DOOR.x, next_door].forEach((x, i) => { leaves(moving.mesh, x, open, i * 2); lamp(moving.mesh, x, lit); });
    }
    C.append(mesh, moving.mesh);
    for (const x of [...TRUCK_x, -L / 2 - NEXT_GAP - 2.38]) caps(mesh, x, now.cap);
    track(mesh, now.s);
    if (now.stop_s !== null) station(mesh, now.stop_s - now.s);
    return mesh;
  }

  const NARROW = { yaw: 28, pitch: 9, at: [4.9, 1.75, 0], span: [9.8, 5.4], radius: 10 }; /* the cab end and two doors */
  const VIEW = { yaw: 28, pitch: 9, at: [-0.75, 1.81, 0], span: [19.2, 5.68], radius: 10 };

  C.subwayCar = { RAIL, FLOOR, WHEEL_x, WHEEL_d, DOOR, WINDOWS, VIEW, NARROW, car: () => parts().car, model, rest, still, advance, rates, doorOpen, warning, bogieYaw_rad, describe };
  if (!C.AtelierCreature) return;

  class SubwayCar extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'kmh'];
    get animal() { return 'R160 subway car'; }
    get action() { return 'Stop at platform'; }
    get view() { return this.narrow ? NARROW : VIEW; }
    /* under 560 px the whole car is too small to read, so the plate closes in on the cab end */
    fit() {
      const w = this.stage.clientWidth;
      if (w) {
        this.narrow = w < 560;
        this.stage.style.setProperty('--_creature-aspect', `${this.view.span[0]} / ${this.view.span[1]}`);
      }
      super.fit();
    }
    get kmh() { return Number(this.getAttribute('kmh') ?? KMH); }

    reset() { this.ride = rest(this.kmh); }
    pose() { this.ride = still(); }
    step(dt_s, held) { this.ride = advance(this.ride, dt_s, held, this.kmh); }
    build(mesh) { model(mesh, this.ride); return { scroll: this.ride.s % 1000 }; }
    describe() { return describe(this.ride); }
  }
  C.AtelierCreature.define('subway-car', SubwayCar);
})();
