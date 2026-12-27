/* <diesel-switcher>: an EMD GP38-2 at idle; hover, focus or "Open hood" ghosts the near hood skin to show the
   engine and generator. `kmh` runs it.
   Needs atelier.js, then ../../../creatures/assets/creature-geom.js, machine-geom.js and creature-base.js.
   Dimensions from EMD's brochure (specifications and the cutaway elevation on p.9,
   https://dieselshop.us/Motive%20Power%20Dependability%20from%20EMD%20%5Bca%201982%5D.pdf). Heights and positions of
   parts are read off that drawing by eye; widths across the hood and cab, fan blades and all timing are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});

  const TAU = Math.PI * 2, IN = 0.0254;
  const L = 710 * IN, HEIGHT = 184.375 * IN, WHEEL_d = 40 * IN, R = WHEEL_d / 2;
  const PIVOTS = 408 * IN, WHEELBASE = 108 * IN;
  const TRUCK_x = [-PIVOTS / 2, PIVOTS / 2];
  const WHEEL_x = TRUCK_x.flatMap((x) => [x - WHEELBASE / 2, x + WHEELBASE / 2]);
  const RAIL = 0.25; /* top of rail above the ground the shadow falls on */
  /* stations are metres from the left coupler face of the drawing, short hood end; that end leads here, toward +x */
  const X = (d) => L / 2 - d;
  const ENGINE = [X(11.9), X(8.2)], TANK = [X(10.1), X(7.3)];
  const DECK = 1.57, ROOF = 4.43, HOOD_z = 0.95, DECK_z = 1.52;

  /* 65 mph; 315 rpm idle (https://en.wikipedia.org/wiki/EMD_645) */
  const KMH_MAX = 104.6, IDLE_rpm = 315, SPIN_rps = 1, OPEN_s = 0.9, PLUME_s = 2.2;

  const speed = (kmh) => {
    if (!(kmh >= 0 && kmh <= KMH_MAX)) throw new RangeError(`<diesel-switcher> kmh: ${kmh} is not a speed from 0 to ${KMH_MAX}`);
    return kmh / 3.6;
  };
  /* wheel turns a second, and what the three-bolt cap is drawn at */
  function rates(v) {
    const true_rps = v / (Math.PI * WHEEL_d);
    return { true_rps, drawn_rps: C.displayRate(true_rps, 3) };
  }

  /* [rear end d, front end d] of each hood panel, and the order it opens in: the engine first, then outward */
  const PANEL = [[5.0, 6.0, 4], [6.0, 7.0, 3], [7.0, 8.2, 2], [8.2, 9.5, 0], [9.5, 10.7, 0], [10.7, 11.9, 1], [11.9, 13.5, 3], [13.5, 16.6, 5]];
  const PANELS = PANEL.length, STEPS = 6;
  const isOpen = (order, open) => open > order / STEPS;
  const ghosted = (now) => PANEL.filter(([, , order]) => isOpen(order, now.open)).length;

  const rest = (kmh = 0) => ({ v: speed(kmh), s: 0, cap: 0, spin: 0, t: 0, open: 0 });
  /* reduced motion: the engine and generator panels ghosted, the ends still skinned */
  const still = () => ({ ...rest(), open: 0.4 });

  function advance(now, dt_s, held, kmh = 0) {
    const v = speed(kmh), ds = v * dt_s;
    let { cap } = now;
    if (ds > 0) {
      const r = rates(v);
      cap = (cap + C.wheelAngle(ds, WHEEL_d) * r.drawn_rps / r.true_rps) % TAU;
    }
    const open = Math.min(1, Math.max(0, now.open + (held ? dt_s : -dt_s) / OPEN_s));
    return { v, s: now.s + ds, cap, spin: (now.spin + dt_s * SPIN_rps * TAU) % TAU, t: now.t + dt_s, open };
  }

  function describe(now) {
    const hood = !ghosted(now) ? 'hood closed' : 'hood open on the V16 and generator';
    const engine = `engine idling at ${IDLE_rpm} rpm (${(IDLE_rpm / 60).toFixed(2)} turns a second), crank mark and fans drawn at ${SPIN_rps} turn a second`;
    if (!now.v) return `GP38-2 diesel locomotive standing, ${hood}, ${engine}.`;
    const { true_rps, drawn_rps } = rates(now.v), drawn = drawn_rps < true_rps ? `, drawn at ${drawn_rps.toFixed(1)}` : '';
    return `GP38-2 diesel locomotive running at ${Math.round(now.v * 3.6)} km/h, ${hood}; wheels turn ${true_rps.toFixed(1)} times a second${drawn}; engine fans drawn at ${SPIN_rps} turn a second.`;
  }

  /* ---- drawing ------------------------------------------------------------------------------------------------ */

  const METAL = 25, BLACK = 27, GLASS = 26, VAPOUR = 28, ACCENT = 5, DARK = 8, PALE = 9, INK = 11;
  const up = (h) => RAIL + h;
  const box = (mesh, x0, x1, h0, h1, z0, z1, material = METAL) => C.box(mesh, { at: [(x0 + x1) / 2, up((h0 + h1) / 2), (z0 + z1) / 2], size: [x1 - x0, h1 - h0, z1 - z0], material });
  const rod = (mesh, [x0, h0, z0], [x1, h1, z1], r = 0.015, material = INK) => C.bar(mesh, [x0, up(h0), z0], [x1, up(h1), z1], r, material);
  /* a ruled line on a face at depth z */
  const rule = (mesh, x0, h0, x1, h1, z, r = 0.012, material = INK) => rod(mesh, [x0, h0, z - r], [x1, h1, z - r], r, material);
  const frame = (mesh, x0, x1, h0, h1, z, r, material) => {
    rule(mesh, x0, h0, x1, h0, z, r, material); rule(mesh, x1, h0, x1, h1, z, r, material);
    rule(mesh, x1, h1, x0, h1, z, r, material); rule(mesh, x0, h1, x0, h0, z, r, material);
  };
  /* an [x, height] outline extruded across the track */
  const side = (mesh, outline, z0, z1, material = METAL) => C.prism(mesh, outline.map(([x, h]) => [x, up(h)]), z1 - z0, { at: [0, 0, (z0 + z1) / 2], material });
  /* a [z, height] outline extruded along the track */
  const across = (mesh, outline, x0, x1, material = METAL) => C.prism(mesh, outline.map(([z, h]) => [z, up(h)]), x1 - x0, { at: [(x0 + x1) / 2, 0, 0], axis: 'x', material });
  const lying = (mesh, x0, x1, h, z, r, material = METAL) => C.lathe(mesh, [[0, 0], [r * 0.8, 0, 1], [r, r * 0.25, 1], [r, x1 - x0 - r * 0.25, 1], [r * 0.8, x1 - x0, 1], [0, x1 - x0]], { at: [x0, up(h), z], axis: 'x', material, segments: 20 });
  const disc = (mesh, x, h, z, r, material, thick = 0.02) => C.prism(mesh, Array.from({ length: 20 }, (_, i) => [x + r * Math.cos(i * TAU / 20), up(h) + r * Math.sin(i * TAU / 20)]), thick, { at: [0, 0, z - thick / 2], material });
  const upright = (mesh, x, z, h0, h1, r, material = METAL) => C.lathe(mesh, [[0, 0], [r, 0, 1], [r, h1 - h0, 1], [0, h1 - h0]], { at: [x, up(h0), z], material, segments: 16 });

  /* the side frame covers the upper middle of each wheel and opens at the middle for the bolster's leaf springs */
  const SIDEFRAME = [[-1.9, 0.7], [-1.62, 0.98], [-1.05, 1.02], [-0.55, 0.9], [0.55, 0.9], [1.05, 1.02], [1.62, 0.98], [1.9, 0.7],
    [1.72, 0.64], [1.05, 0.74], [0.68, 0.34], [0.46, 0.34], [0.4, 0.74], [-0.4, 0.74], [-0.46, 0.34], [-0.68, 0.34], [-1.05, 0.74], [-1.72, 0.64]];

  function truck(mesh, x) {
    for (const z of [-0.75, 0.75]) for (const a of [-1, 1]) {
      const at = x + a * WHEELBASE / 2;
      disc(mesh, at, R, z + 0.05, R, BLACK, 0.1);
      C.lathe(mesh, [[R - 0.06, 0, 1], [R - 0.012, 0, 1], [R - 0.012, 0.012, 1], [R - 0.06, 0.012, 1], [R - 0.06, 0, 1]], { at: [at, up(R), z + 0.05], axis: 'z', material: PALE, segments: 24 }); /* tread */
    }
    for (const z of [-1.09, 0.97]) side(mesh, SIDEFRAME.map(([a, h]) => [x + a, h]), z, z + 0.12);
    SIDEFRAME.forEach(([a, h], i) => { const [b, k] = SIDEFRAME[(i + 1) % SIDEFRAME.length]; rule(mesh, x + a, h, x + b, k, 1.115, 0.018); });
    for (const a of [-1, 1]) {
      const at = x + a * WHEELBASE / 2;
      box(mesh, at - 0.2, at + 0.2, 0.3, 0.72, 1.09, 1.16); /* journal box */
      frame(mesh, at - 0.2, at + 0.2, 0.3, 0.72, 1.17, 0.018);
      for (const h of [0.79, 0.86, 0.93]) rule(mesh, at - 0.13, h, at + 0.13, h + 0.02, 1.13, 0.022, DARK); /* coil spring */
      rod(mesh, [x + a * 1.82, 0.72, 1.14], [x + a * 1.95, 0.28, 1.14], 0.025, BLACK); /* pilot of the brake rigging */
      box(mesh, ...[x + a * 0.82, x + a * 0.9].sort((p, q) => p - q), 0.3, 0.7, 0.9, 1.0, BLACK); /* brake shoe */
      rod(mesh, [x + a * 0.55, 0.92, 1.14], [x + a * 0.5, 0.36, 1.14], 0.035, DARK); /* swing hanger */
    }
    box(mesh, x - 0.3, x + 0.3, 0.6, 1.0, 1.0, 1.15); /* bolster end */
    frame(mesh, x - 0.3, x + 0.3, 0.6, 1.0, 1.16, 0.016);
    for (const [h, half] of [[0.24, 0.3], [0.31, 0.37], [0.38, 0.41], [0.45, 0.43], [0.52, 0.41]]) rule(mesh, x - half, h, x + half, h, 1.15, 0.026, DARK); /* leaf springs */
    box(mesh, x - 0.62, x + 0.62, 0.13, 0.2, 0.95, 1.12, BLACK); /* spring plank */
    box(mesh, x - 0.22, x + 0.22, 1.0, 1.18, -0.6, 0.6, BLACK); /* centre plate */
  }

  /* the end cap on the journal box, the one part of a wheel seen to turn */
  function caps(mesh, angle) {
    for (const at of WHEEL_x) {
      const on = (turn, out) => [at + Math.sin(turn) * out, R + Math.cos(turn) * out, 1.215];
      disc(mesh, at, R, 1.19, 0.15, DARK);
      disc(mesh, at, R, 1.2, 0.122, PALE);
      for (let k = 0; k < 3; k++) rod(mesh, on(angle + (k + 0.5) * TAU / 3, 0.06), on(angle + (k + 0.5) * TAU / 3, 0.095), 0.018, DARK);
      rod(mesh, on(angle, 0), on(angle, 0.118), 0.022, DARK);
    }
  }

  function underframe(mesh) {
    const [front, back] = [X(0.55), X(17.6)];
    box(mesh, back, front, 1.48, DECK, -DECK_z, DECK_z); /* walkway plate */
    side(mesh, [[back, 1.5], [X(14.6), 1.5], [X(12.6), 1.18], [X(5.6), 1.18], [X(3.6), 1.5], [front, 1.5]], 1.2, 1.4); /* deep centre sill */
    box(mesh, back, front, 1.18, 1.5, -1.0, 1.0, DARK);
    rule(mesh, back, 1.49, front, 1.49, DECK_z + 0.015, 0.03);
    /* fuel tank with its rounded belly and end rings; the air reservoirs lie on its shoulders */
    across(mesh, [[1.25, 0.95], [1.25, 0.4], [1.05, 0.22], [0.7, 0.16], [-0.7, 0.16], [-1.05, 0.22], [-1.25, 0.4], [-1.25, 0.95]], TANK[0], TANK[1]);
    for (const x of [TANK[0] + 0.12, TANK[0] + 0.3, TANK[1] - 0.16]) rule(mesh, x, 0.2, x, 0.95, 1.27, 0.02);
    for (const z of [-1.05, 1.05]) lying(mesh, X(10.45), X(7.0), 1.07, z, 0.17);
    for (const d of [7.7, 9.3]) rule(mesh, X(d), 0.9, X(d), 1.24, 1.245, 0.025, DARK);
    for (const [dir, deck_end] of [[1, front], [-1, back]]) {
      const tip = dir * (L / 2), span = (a, b) => [a, b].sort((p, q) => p - q);
      box(mesh, ...span(deck_end, deck_end + dir * 0.1), 0.95, DECK, -DECK_z, DECK_z); /* end plate */
      box(mesh, ...span(deck_end + dir * 0.1, tip - dir * 0.14), 0.8, 0.95, -0.16, 0.16, BLACK); /* draft gear */
      box(mesh, ...span(tip - dir * 0.14, tip), 0.73, 1.01, -0.24, 0.14, BLACK); /* knuckle */
      rod(mesh, [deck_end + dir * 0.12, 1.25, 0.5], [deck_end + dir * 0.3, 0.7, 0.55], 0.03, BLACK); /* air hose */
      /* step well: a side plate and three treads, outboard of the frame */
      const x0 = deck_end, x1 = deck_end - dir * 0.75;
      for (const x of [x0 - dir * 0.02, x1]) rod(mesh, [x, 1.5, 1.46], [x, 0.3, 1.46], 0.03, METAL);
      for (const h of [0.34, 0.74, 1.14]) { box(mesh, ...span(x0, x1), h, h + 0.05, 1.1, DECK_z, METAL); rule(mesh, x0, h + 0.05, x1, h + 0.05, DECK_z + 0.012, 0.012); }
      /* end handrail */
      for (const z of [-1.5, -0.45, 0.45, 1.5]) rod(mesh, [deck_end, DECK, z], [deck_end, 2.65, z], 0.022);
      rod(mesh, [deck_end, 2.65, -1.5], [deck_end, 2.65, -0.45], 0.022); rod(mesh, [deck_end, 2.65, 0.45], [deck_end, 2.65, 1.5], 0.022);
    }
    for (const x of TRUCK_x) truck(mesh, x);
  }

  /* stanchions and one ink rail along each walkway, outside the narrow hood: what makes it a hood unit */
  function handrails(mesh) {
    for (const z of [-1.542, 1.542]) for (const [from, to, n, seed] of [[5.2, 16.9, 9, 5], [0.7, 2.9, 3, 9]]) {
      const xs = [from, ...C.row(n - 2, { jitter: 0.3, seed }).map((k) => from + k * (to - from)), to].map(X);
      for (const x of xs) rod(mesh, [x, 1.5, z], [x, 2.62, z], 0.015);
      rod(mesh, [xs[0], 2.62, z], [xs.at(-1), 2.62, z], 0.017);
    }
  }

  function cab(mesh) {
    const x0 = X(5.05), x1 = X(3.05);
    across(mesh, [[DECK_z - 0.02, DECK], [DECK_z - 0.02, 4.12], [1.1, 4.38], [0.4, 4.47], [-0.4, 4.47], [-1.1, 4.38], [-DECK_z + 0.02, 4.12], [-DECK_z + 0.02, DECK]], x0, x1);
    rule(mesh, x0 - 0.08, 4.12, x1 + 0.1, 4.12, DECK_z + 0.015, 0.035, DARK); /* roof gutter */
    rule(mesh, x0, 2.9, x1, 2.9, DECK_z, 0.012);
    /* side windows: two sliding panes and a narrow one by the door */
    for (const [a, b] of [[3.22, 3.56], [3.72, 4.32], [4.38, 4.92]]) {
      box(mesh, X(b), X(a), 3.02, 3.82, DECK_z - 0.04, DECK_z - 0.008, GLASS);
      frame(mesh, X(b), X(a), 3.02, 3.82, DECK_z + 0.012, 0.028);
    }
    frame(mesh, X(3.62), X(3.16), 1.62, 3.9, DECK_z, 0.012); /* door */
    /* front windows over the short hood */
    for (const [z0, z1] of [[0.38, 1.28], [-1.28, -0.38]]) {
      C.box(mesh, { at: [x1 + 0.005, up(3.7), (z0 + z1) / 2], size: [0.03, 0.55, z1 - z0], material: GLASS });
      for (const h of [3.42, 3.98]) rod(mesh, [x1 + 0.02, h, z0], [x1 + 0.02, h, z1], 0.025);
      for (const z of [z0, z1]) rod(mesh, [x1 + 0.02, 3.42, z], [x1 + 0.02, 3.98, z], 0.025);
    }
    /* headlight and number-board housing over the front windows: the one accent */
    box(mesh, x1, x1 + 0.34, 4.04, 4.42, -0.55, 0.55, ACCENT);
    frame(mesh, x1, x1 + 0.34, 4.04, 4.42, 0.565, 0.018);
    for (const z of [-0.16, 0.16]) C.lathe(mesh, [[0, 0], [0.1, 0, 1], [0.1, 0.03, 1], [0, 0.03]], { at: [x1 + 0.34, up(4.23), z], axis: 'x', material: PALE, segments: 14 });
    /* air horn */
    rod(mesh, [X(4.0), 4.4, 0], [X(4.0), 4.54, 0], 0.04);
    for (const [dir, z, len_m] of [[1, 0.12, 0.5], [1, -0.12, 0.36], [-1, 0, 0.3]]) {
      /* throat to flared bell; a backward trumpet is the same profile turned from its mouth */
      const profile = [[0, 0], [0.035, 0, 1], [0.04, len_m * 0.6], [0.11, len_m, 1], [0, len_m * 0.92, 1]];
      const turned = dir > 0 ? profile : profile.map(([r, h]) => [r, len_m - h, 1]).reverse();
      C.lathe(mesh, turned, { at: [X(4.0) - (dir > 0 ? 0 : len_m), up(HEIGHT - 0.11), z], axis: 'x', material: METAL, segments: 10 });
    }
    /* short low nose */
    const n0 = x1, n1 = X(1.1);
    across(mesh, [[0.9, DECK], [0.9, 3.12], [0.72, 3.3], [-0.72, 3.3], [-0.9, 3.12], [-0.9, DECK]], n0, n1);
    for (const d of [1.95, 2.55]) rule(mesh, X(d), 1.66, X(d), 3.05, 0.915, 0.012);
    for (const h of [2.62, 2.72, 2.82, 2.92]) rule(mesh, X(2.48), h, X(2.12), h, 0.918, 0.016);
    disc(mesh, X(1.45), 2.95, 0.93, 0.1, INK); disc(mesh, X(1.45), 2.95, 0.94, 0.055, PALE);
  }

  /* roof and far wall of the long hood, the pieces that stay when the near skin goes */
  function hood(mesh) {
    across(mesh, [[HOOD_z, 3.98], [0.72, ROOF - 0.06], [-0.72, ROOF - 0.06], [-HOOD_z, 3.98]], X(13.5), X(5.0));
    box(mesh, X(16.6), X(5.0), DECK, 3.98, -HOOD_z, -HOOD_z + 0.06);
    box(mesh, X(16.6), X(5.0), DECK, 3.98, -HOOD_z + 0.06, -HOOD_z + 0.08, DARK); /* dark behind the engine, so its lit faces stand out in light and dark themes alike */
    for (const k of C.row(9, { seed: 21 })) rule(mesh, X(5.0 + k * 11.6), DECK + 0.1, X(5.0 + k * 11.6), 3.9, -HOOD_z + 0.11, 0.012);
    /* dynamic brake blister with its grid louvres, and the fan on it */
    across(mesh, [[1.15, 3.67], [1.15, 4.25], [0.85, ROOF], [-0.85, ROOF], [-1.15, 4.25], [-1.15, 3.67]], X(7.15), X(5.3));
    for (const k of C.row(14, { jitter: 0.3, seed: 31 })) rule(mesh, X(5.4 + k * 1.65), 3.74, X(5.4 + k * 1.65), 4.22, 1.165, 0.014);
    upright(mesh, X(6.2), 0, ROOF, ROOF + 0.14, 0.62);
    upright(mesh, X(9.95), 0, ROOF - 0.06, ROOF + 0.1, 0.58); /* extra fan hatch between the stacks */
    for (const d of [8.45, 11.4]) { /* twin exhaust stacks of the Roots-blown 645 */
      box(mesh, X(d + 0.2), X(d - 0.2), ROOF - 0.1, 4.6, -0.42, 0.42);
      box(mesh, X(d + 0.14), X(d - 0.14), 4.6, 4.62, -0.34, 0.34, BLACK);
      rule(mesh, X(d + 0.2), 4.6, X(d - 0.2), 4.6, 0.44, 0.018);
    }
    /* radiator: wider than the hood below it, two fan shrouds on top, intake screen on the side */
    across(mesh, [[1.22, 3.62], [1.22, 4.3], [1.05, ROOF], [-1.05, ROOF], [-1.22, 4.3], [-1.22, 3.62], [-0.95, 3.45], [0.95, 3.45]], X(16.6), X(13.5));
    for (const k of C.row(17, { jitter: 0.25, seed: 41 })) rule(mesh, X(13.65 + k * 2.8), 3.68, X(13.65 + k * 2.8), 4.27, 1.235, 0.012);
    frame(mesh, X(16.45), X(13.65), 3.66, 4.29, 1.25, 0.025);
    rule(mesh, X(15.0), 3.66, X(15.0), 4.29, 1.26, 0.03);
    for (const d of [14.25, 15.69]) C.lathe(mesh, [[0.6, 0, 1], [0.67, 0, 1], [0.67, 0.13, 1], [0.6, 0.13, 1], [0.6, 0, 1]], { at: [X(d), up(ROOF), 0], material: METAL, segments: 24 });
    /* rear end of the hood */
    across(mesh, [[HOOD_z, DECK], [HOOD_z, 3.45], [-HOOD_z, 3.45], [-HOOD_z, DECK]], X(16.6), X(16.52));
    upright(mesh, X(16.68), 0.3, 3.7, 4.05, 0.09, PALE); /* rear headlight */
  }

  /* what the hood hides: blower, generator, V16, compressor */
  function machinery(mesh) {
    /* traction blower and electrical cabinet */
    C.lathe(mesh, [[0, 0], [0.42, 0, 1], [0.42, 0.45, 1], [0.27, 0.6, 1], [0.27, 1.5], [0.36, 1.95, 1], [0, 1.95]], { at: [X(5.75), up(DECK), 0.2], segments: 18 });
    for (const h of [2.05, 2.2, 3.1]) rule(mesh, X(6.02), h, X(5.48), h, 0.62, 0.02);
    box(mesh, X(7.0), X(6.35), DECK, 3.0, -0.3, 0.55);
    frame(mesh, X(7.0), X(6.35), DECK + 0.08, 2.9, 0.57, 0.018);
    rule(mesh, X(6.68), DECK + 0.08, X(6.68), 2.9, 0.57, 0.012);
    /* main generator: a drum with its terminal box, end rings ruled */
    box(mesh, X(7.9), X(7.1), DECK, 1.8, -0.5, 0.72, DARK);
    lying(mesh, X(7.93), X(7.05), 2.35, 0, 0.7);
    for (const d of [7.2, 7.78]) C.lathe(mesh, [[0.7, 0, 1], [0.73, 0, 1], [0.73, 0.06, 1], [0.7, 0.06, 1], [0.7, 0, 1]], { at: [X(d), up(2.35), 0], axis: 'x', material: INK, segments: 20 });
    box(mesh, X(7.7), X(7.25), 3.02, 3.35, -0.2, 0.45);
    /* V16: crankcase with two rows of round inspection covers, four and four, the two banks and the blowers */
    const [e0, e1] = ENGINE;
    box(mesh, e0, e1, DECK, 2.75, -0.62, 0.66);
    frame(mesh, e0, e1, DECK + 0.04, 2.75, 0.68, 0.02);
    rule(mesh, e0, 2.23, e1, 2.23, 0.68, 0.016);
    const covers = [8.41, 8.8, 9.22, 9.67, 10.3, 10.71, 11.07, 11.49];
    covers.forEach((d, i) => {
      for (const [h, r] of [[2.49, 0.135], [1.92, 0.16]]) {
        disc(mesh, X(d), h, 0.7, r, DARK); disc(mesh, X(d), h, 0.715, r * 0.72, PALE); disc(mesh, X(d), h, 0.725, 0.028 + 0.006 * (i % 3), DARK);
      }
    });
    for (const z of [-0.36, 0.36]) across(mesh, [[z - 0.3, 2.75], [z + 0.3, 2.75], [z + 0.24, 3.12], [z - 0.24, 3.12]], e0 + 0.06, e1 - 0.06);
    for (const [a, b] of [[8.3, 9.95], [10.05, 11.8]]) { frame(mesh, X(b), X(a), 2.82, 3.06, 0.67, 0.018); }
    for (const [a, b] of [[8.35, 9.45], [10.6, 11.75]]) { box(mesh, X(b), X(a), 3.12, 3.72, -0.42, 0.45); frame(mesh, X(b), X(a), 3.12, 3.72, 0.47, 0.02); }
    for (const d of [8.45, 11.4]) upright(mesh, X(d), 0, 3.72, ROOF, 0.2, DARK); /* exhaust risers */
    /* accessory end, compressor and its drive */
    box(mesh, X(12.45), X(11.9), 1.75, 3.0, -0.4, 0.5);
    frame(mesh, X(12.4), X(11.95), 1.8, 2.45, 0.52, 0.018);
    rod(mesh, [X(12.45), 2.2, 0.3], [X(13.0), 2.2, 0.3], 0.07, DARK);
    for (const [d, h, r] of [[13.25, 3.0, 0.3], [13.9, 2.5, 0.33]]) {
      C.lathe(mesh, [[0, 0], [r, 0, 1], [r, 0.9, 1], [0, 0.9]], { at: [X(d), up(h), -0.3], axis: 'z', segments: 20 });
      disc(mesh, X(d), h, 0.63, r * 0.45, INK);
    }
    rod(mesh, [X(13.0), 2.9, 0.4], [X(14.2), DECK, 0.4], 0.06, METAL);
    box(mesh, X(14.95), X(14.25), DECK, 1.95, -0.3, 0.5, DARK);
    lying(mesh, X(14.9), X(14.3), 2.25, 0.1, 0.3);
    for (const x of [X(5.0) - 0.05, X(16.6) + 0.1]) rod(mesh, [x, 3.55, -0.6], [x + (x > 0 ? -2.3 : 1.9), 3.55, -0.6], 0.07, DARK); /* ducts */
  }

  /* one near-side hood panel. The wall is laid in courses wider than they are tall, so its strokes run along the
     hood; ghosted, only its doors and louvres are left, or the half tone would hide the engine */
  function wall(mesh, [a, b]) {
    const top = a >= 13.5 ? 3.45 : 3.98, courses = 3, h = (top - DECK) / courses;
    for (let k = 0; k < courses; k++) box(mesh, X(b), X(a), DECK + k * h, DECK + (k + 1) * h, HOOD_z - 0.05, HOOD_z);
  }
  function skin(mesh, [a, b], i) {
    const x0 = X(b), x1 = X(a), top = a >= 13.5 ? 3.45 : 3.98;
    const doors = a >= 13.5 ? 4 : 2, w = (x1 - x0) / doors;
    for (let k = 0; k < doors; k++) {
      const c = x0 + k * w;
      frame(mesh, c + 0.04, c + w - 0.04, DECK + 0.1, 2.85, HOOD_z + 0.014, 0.01);
      /* louvres: short upright ruled groups of unequal count */
      const n = 3 + ((i * 3 + k * 5) % 4), h0 = (i + k) % 3 ? 3.05 : 2.45;
      for (let j = 0; j < n; j++) rule(mesh, c + 0.14 + j * 0.085, h0, c + 0.14 + j * 0.085, h0 + (h0 < 3 ? 0.3 : 0.55), HOOD_z + 0.014, 0.012);
      rule(mesh, c + w - 0.14, 2.2, c + w - 0.14, 2.42, HOOD_z + 0.018, 0.018); /* latch */
    }
  }
  /* the edges of a panel stay solid when its skin is ghosted, so the hood keeps its outline */
  function ribs(mesh, [a, b]) {
    const top = a >= 13.5 ? 3.45 : 3.98;
    for (const d of [a, b]) rule(mesh, X(d), DECK, X(d), top, HOOD_z + 0.01, 0.018);
    rule(mesh, X(b), top, X(a), top, HOOD_z + 0.01, 0.018);
  }

  /* the coupling between engine and generator turns about the crankshaft, which lies along the track: a dark
     lug and a smaller one opposite ride round its rim */
  const CRANK = { x: X(8.06), h: 2.2, r: 0.6 };
  function coupling(mesh, spin) {
    C.lathe(mesh, [[0, 0], [CRANK.r, 0, 1], [CRANK.r, 0.2, 1], [0, 0.2]], { at: [CRANK.x - 0.1, up(CRANK.h), 0.15], axis: 'x', segments: 24 });
    for (const [turn, wide] of [[spin, 0.12], [spin + Math.PI, 0.06]]) {
      const h = CRANK.h + Math.cos(turn) * CRANK.r, z = 0.15 + Math.sin(turn) * CRANK.r;
      rod(mesh, [CRANK.x - 0.15, h, z], [CRANK.x + 0.15, h, z], wide, DARK);
    }
  }
  const FAN_d = [14.25, 15.69];
  function fans(mesh, spin) {
    for (const [i, d] of FAN_d.entries()) {
      const at = [X(d), up(ROOF + 0.17), 0];
      for (let k = 0; k < 6; k++) {
        const a = spin * (i ? -1 : 1) + k * TAU / 6;
        C.bar(mesh, at, [at[0] + Math.cos(a) * 0.56, at[1], Math.sin(a) * 0.56], 0.035, k ? DARK : INK);
      }
      C.lathe(mesh, [[0, 0], [0.13, 0, 1], [0.1, 0.09, 1], [0, 0.09]], { at, material: PALE, segments: 14 });
    }
  }

  /* exhaust: rising tubes whose w runs from 0 at the stack to 1, which thins the vapour material */
  function plume(mesh, t) {
    for (const [i, d] of [8.45, 11.4].entries()) {
      const from = mesh.v.length;
      C.lathe(mesh, [[0.13, 0], [0.17, 0.25], [0.27, 0.55], [0.33, 0.85], [0.3, 1.05]], { at: [X(d), up(4.62), 0], material: VAPOUR, segments: 14 });
      for (let j = from; j < mesh.v.length; j += 10) {
        const k = (mesh.v[j + 1] - up(4.62)) / 1.05;
        mesh.v[j] -= 0.45 * k * k; /* drifts back over the hood */
        mesh.v[j + 6] -= (t / PLUME_s + i * 0.37) % 40;
        mesh.v[j + 8] = k;
      }
    }
  }

  function track(mesh, s) {
    const REACH = 12, wrap = (x, period) => ((x % period) + period) % period;
    for (const z of [-0.75, 0.75]) C.box(mesh, { at: [0, RAIL - 0.06, z], size: [2 * REACH, 0.12, 0.07], material: METAL });
    const sleepers = C.row(12, { jitter: 0.25, seed: 3 }).map((k) => k * 7.2);
    for (const at of sleepers) for (let x = wrap(at - s, 7.2) - 2 * 7.2; x < REACH; x += 7.2) {
      if (x > -10.2 && x < 10.2) C.box(mesh, { at: [x, 0.05, 0], size: [0.23, 0.1, 2.6], material: METAL });
    }
  }

  let fixed;
  function parts() {
    if (fixed) return fixed;
    const mesh = C.createMesh();
    underframe(mesh); handrails(mesh); cab(mesh); hood(mesh);
    const inner = C.createMesh();
    machinery(inner);
    return (fixed = { mesh, inner, panels: new Map() });
  }
  /* each panel's two states are built once */
  function panel(i) {
    const { panels } = parts();
    if (!panels.has(i)) {
      const shut = C.createMesh(), doors = C.createMesh(), edges = C.createMesh();
      skin(doors, PANEL[i], i);
      wall(shut, PANEL[i]);
      C.append(shut, doors);
      ribs(edges, PANEL[i]);
      panels.set(i, { shut, doors, edges });
    }
    return panels.get(i);
  }

  /* everything solid with the hood shut, for dimensions */
  function loco() {
    const mesh = C.createMesh();
    C.append(mesh, parts().mesh);
    PANEL.forEach((_, i) => C.append(mesh, panel(i).shut));
    fans(mesh, 0); caps(mesh, 0);
    return mesh;
  }

  /* all that holds still for a given set of open panels, joined once: C.append copies what it appends to */
  let joined;
  function assembled(open) {
    const key = PANEL.map(([, , order]) => +isOpen(order, open)).join('');
    if (joined?.key === key) return joined;
    const { mesh: body, inner } = parts(), solid = C.createMesh(), skins = C.createMesh();
    C.append(solid, body);
    PANEL.forEach((_, i) => {
      const { shut, doors, edges } = panel(i);
      if (key[i] === '0') return C.append(solid, shut);
      C.append(skins, doors);
      C.append(solid, edges);
    });
    /* nothing inside can be seen, or need be drawn, while the hood is shut */
    if (key.includes('1')) C.append(solid, inner);
    return (joined = { key, solid, skins });
  }

  function model(mesh, now) {
    const { solid, skins } = assembled(now.open), vapour = C.createMesh();
    C.append(mesh, solid);
    if (ghosted(now)) coupling(mesh, now.spin);
    fans(mesh, now.spin);
    caps(mesh, now.cap);
    track(mesh, now.s);
    plume(vapour, now.t);
    return { ghosts: [skins, vapour] };
  }

  const VIEW = { yaw: 24, pitch: 11, at: [0, 2.65, 0], span: [18.8, 7.2], radius: 11 };

  C.dieselSwitcher = { RAIL, WHEEL_x, WHEEL_d, ENGINE, TANK, PANELS, VIEW, loco, model, rest, still, advance, rates, ghosted, describe };
  if (!C.AtelierCreature) return;

  class DieselSwitcher extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'kmh'];
    get animal() { return 'GP38-2 diesel locomotive'; }
    get action() { return 'Open hood'; }
    get view() { return VIEW; }
    get kmh() { return Number(this.getAttribute('kmh') ?? 0); }

    reset() { this.ride = rest(this.kmh); }
    pose() { this.ride = still(); }
    step(dt_s, held) { this.ride = advance(this.ride, dt_s, held, this.kmh); }
    build(mesh) {
      const { ghosts } = model(mesh, this.ride);
      return { ghosts, scroll: this.ride.s % 1000 };
    }
    describe() { return describe(this.ride); }
  }
  C.AtelierCreature.define('diesel-switcher', DieselSwitcher);
})();
