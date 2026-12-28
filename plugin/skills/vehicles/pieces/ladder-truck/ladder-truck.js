/* <ladder-truck>: a rear-mount aerial ladder. It sets its outriggers, raises four nested sections on two lift
   cylinders, turns them on the turntable and slides them out together. `progress` (0 to 1) sets the extension.
   Needs atelier.js, then creature-geom.js, machine-geom.js, vehicle-geom.js, creature-base.js and turntable.js from
   ../../../creatures/assets/.
   Main dimensions from Sutphen's SLR 108 literature
   (https://dealers.sutphen.com/wp-content/uploads/sutphen-slr-108-literature.pdf p.2, sizes off the drawing are
   estimates); section widths, handrail heights and elevation range from a Pierce proposal
   (https://metrofire.ca.gov/files/64e75b3d5/7.25.2024+Board+Attachment+Item+3+-+Ladder+Truck+Aerial+Proposal+Package+-+17+July+24.pdf).
   Section lengths, how the move time splits, the angles it stops at, rung pitch, truss layout and the body's
   details are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});

  const RAD = Math.PI / 180;
  const METAL = 25, GLASS = 26, ACCENT = 5, DARK = 8, PALE = 9, INK = 11;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const smooth = (k) => { const t = clamp(k); return t * t * (3 - 2 * t); };
  const lerp = (a, b, k) => a + (b - a) * k;

  /* ---- the ladder's numbers ------------------------------------------------------------------------------- */

  /* start and length along the ladder from the heel pin, so the bedded front ends land where the drawing has them */
  const SECTIONS = [
    { start_m: 0, length_m: 10.3, width_m: 1.064, rail_m: 0.667, r: 0.05 },
    { start_m: 0.07, length_m: 10.3, width_m: 0.886, rail_m: 0.576, r: 0.045 },
    { start_m: 0.13, length_m: 10.3, width_m: 0.708, rail_m: 0.51, r: 0.04 },
    { start_m: 0.07, length_m: 11.7, width_m: 0.549, rail_m: 0.44, r: 0.035 },
  ];
  const HEEL = [-1.1, 2.95], STEP_y = 0.045, RUNG_m = 0.36, PANEL_m = 1.03;
  const BEDDED_m = SECTIONS[3].start_m + SECTIONS[3].length_m, FULL_m = 31.2;
  const TRAVEL_m = (FULL_m - BEDDED_m) / 3; /* each section on its parent: a cable reeving moves them all together */
  const sectionStarts = (ext) => SECTIONS.map((s, i) => s.start_m + i * ext * TRAVEL_m);
  const ladderLength = (ext) => BEDDED_m + 3 * ext * TRAVEL_m;
  const ELEV_RANGE = [-10, 77];
  /* [metres out from the turntable axis, metres up] of the fly's end */
  const tip = (elev_deg, ext) => [ladderLength(ext) * Math.cos(elev_deg * RAD) + HEEL[0], HEEL[1] + ladderLength(ext) * Math.sin(elev_deg * RAD)];

  /* lift cylinders: the turntable pin and the ladder pin, seen from the heel */
  const FOOT = [-0.3, 2.43], HEAD = [0.92 - HEEL[0], 3.57 - HEEL[1]];
  const arm = (x, y) => ({ r: Math.hypot(x, y), deg: Math.atan2(y, x) / RAD });
  const footArm = arm(FOOT[0] - HEEL[0], FOOT[1] - HEEL[1]), headArm = arm(...HEAD);
  const LIFT = { closed_m: 1.5, stroke_m: 1.3, bore_m: 0.18 };
  const liftLength = (deg) => C.ramLength(footArm.r, headArm.r, deg + headArm.deg - footArm.deg);
  const liftAngle = (length) => C.ramAngle(footArm.r, headArm.r, length) - headArm.deg + footArm.deg;

  /* ---- the move ------------------------------------------------------------------------------------------- */

  /* real seconds: jacks, then raise, turn and extend (100 s together, against NFPA 1901's 120) */
  const SEQUENCE_s = { jacks: 30, raise: 30, rotate: 25, extend: 45 };
  const RAISE_at = SEQUENCE_s.jacks, ROTATE_at = RAISE_at + SEQUENCE_s.raise, EXTEND_at = ROTATE_at + SEQUENCE_s.rotate;
  const END_s = EXTEND_at + SEQUENCE_s.extend;
  const SPEEDUP = 3, HOLD_s = 8, RAISED_deg = 40, SWUNG_deg = -90, STILL_ext = 2 / 3;

  /* the pose of every mechanism `at_s` real seconds into the deployment; stowing runs it backwards */
  function at(at_s) {
    const jack = clamp(at_s / RAISE_at), up = (at_s - RAISE_at) / SEQUENCE_s.raise;
    const elev_deg = up <= 0 ? 0 : up >= 1 ? RAISED_deg : liftAngle(lerp(liftLength(0), liftLength(RAISED_deg), smooth(up)));
    return { at_s, jack, elev_deg, swing_deg: SWUNG_deg * smooth((at_s - ROTATE_at) / SEQUENCE_s.rotate), ext: clamp((at_s - EXTEND_at) / SEQUENCE_s.extend) };
  }

  const goal = (progress) => EXTEND_at + progress * SEQUENCE_s.extend;
  const posed = (at_s, way = -1, hold_s = HOLD_s) => ({ ...at(at_s), way, hold_s });
  /* `bedded`: on its wheels, holding a moment before it sets out */
  const rest = (progress = null, bedded = false) => posed(bedded ? 0 : progress === null ? END_s : goal(progress));
  const still = (progress = null, bedded = false) => posed(bedded ? 0 : goal(progress ?? STILL_ext));

  /* `replay` beds it at once and sets out again. With a progress value it goes there and stays; without, it sets
     out, waits, stows, waits */
  function advance(now, dt_s, replay, progress = null) {
    let { at_s, way, hold_s } = replay ? { at_s: 0, way: 1, hold_s: HOLD_s } : now;
    const step = SPEEDUP * dt_s;
    if (progress !== null) at_s += clamp(goal(progress) - at_s, -step, step);
    else if (at_s === (way > 0 ? END_s : 0)) {
      hold_s -= dt_s;
      if (hold_s <= 0) { way = -way; hold_s = HOLD_s; at_s += way * step; }
    } else at_s = clamp(at_s + way * step, 0, END_s);
    return posed(at_s, way, hold_s);
  }

  function parseProgress(raw) {
    if (raw === null) return null;
    const n = raw.trim() === '' ? NaN : Number(raw);
    if (!(n >= 0 && n <= 1)) throw new RangeError(`<ladder-truck> progress: "${raw}" is not a number from 0 to 1`);
    return n;
  }

  function parseStart(raw) {
    if (raw !== null && raw !== 'bedded') throw new RangeError(`<ladder-truck> start: "${raw}" is not "bedded"`);
    return raw === 'bedded';
  }

  /* ---- placing --------------------------------------------------------------------------------------------- */

  const LIFTED_m = 0.06; /* how far the jacks take it off its tyres */
  const liftOf = (jack) => LIFTED_m * smooth((jack - 0.8) / 0.2);

  /* pitches a point `deg` about `origin` (x along the ladder, or truck x with no pitch), swings it about the
     turntable axis and lifts it. The default leaves it where it is */
  function placer({ off = 0, deg = 0, origin = [0, 0], swing = 0, lift = 0 } = {}) {
    const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), cw = Math.cos(swing * RAD), sw = Math.sin(swing * RAD);
    return (x, y, z, ox = origin[0], oy = origin[1] + lift) => {
      const x1 = (x + off) * c - y * s + ox;
      return [x1 * cw - z * sw, (x + off) * s + y * c + oy, x1 * sw + z * cw];
    };
  }
  /* appends a copy of `from`, placed the same way */
  function stamp(to, from, how) {
    const base = to.v.length / 10, turn = placer(how), dir = placer({ deg: how.deg, swing: how.swing }), v = from.v;
    for (let i = 0; i < v.length; i += 10) to.v.push(...turn(v[i], v[i + 1], v[i + 2]), ...dir(v[i + 3], v[i + 4], v[i + 5]), v[i + 6], v[i + 7], v[i + 8], v[i + 9]);
    for (const n of from.i) to.i.push(n + base);
  }

  const tipWorld = (now) => placer({ deg: now.elev_deg, origin: HEEL, swing: now.swing_deg, lift: liftOf(now.jack) })(ladderLength(now.ext), 3 * STEP_y, 0);

  /* ---- shapes ---------------------------------------------------------------------------------------------- */

  const slab = (mesh, outline, z0, z1, material = METAL) => C.prism(mesh, outline, z1 - z0, { at: [0, 0, (z0 + z1) / 2], material });
  const box = (mesh, x0, x1, y0, y1, z0, z1, material = METAL) => C.box(mesh, { at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0], material });
  /* a plate proud of a side wall by `out`; `side` is -1 or 1 */
  const plate = (mesh, side, x0, x1, y0, y1, out, material = METAL) => box(mesh, x0, x1, y0, y1, Math.min(side * W, side * (W + out)), Math.max(side * W, side * (W + out)), material);
  /* never thinner than about a screen pixel, or it breaks into dashes */
  const rod = (mesh, p, q, r, px, material = INK) => C.bar(mesh, p, q, Math.max(r, px * 0.55), material);
  const trace = (mesh, pts, z, r, px, material = INK) => pts.forEach(([x, y], i) => {
    const [a, b] = pts[(i + 1) % pts.length];
    rod(mesh, [x, y, z], [a, b, z], r, px, material);
  });
  const corners = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const disc = (mesh, x, y, z, r, thick, material) => C.prism(mesh, Array.from({ length: 16 }, (_, i) => [x + r * Math.cos(i * Math.PI / 8), y + r * Math.sin(i * Math.PI / 8)]), thick, { at: [0, 0, z], material });

  /* ---- the ladder ------------------------------------------------------------------------------------------ */

  /* every which rung to draw at `ppm` screen pixels a metre: closer than 9 px they close up and turn to moire */
  const rungEvery = (ppm) => Math.max(1, Math.ceil(9 / (RUNG_m * ppm)));

  /* one section as it is seen. `near` is the side (-1 or 1 in z) whose truss is drawn in full, 0 for both: the
     far one is its rails only, or the two webs cross into a tangle. Short of `from_m` the section lies inside
     the one around it and shows rails only. Even sections are solid ink and odd ones ruled metal, so that the
     four read apart */
  function section(mesh, i, px, near, from_m) {
    const S = SECTIONS[i], y0 = i * STEP_y, y1 = y0 + S.rail_m, x0 = S.start_m, x1 = x0 + S.length_m;
    const metal = i % 2 === 1, tone = metal ? METAL : INK, heavy = metal ? 1.5 : 1;
    const bar = (p, q, r, min_px, material = tone) => C.bar(mesh, p, q, Math.max(r, px * min_px) * (material === METAL ? heavy : 1), material);
    const panel = Math.max(PANEL_m * (1 - i * 0.07), 28 * px), bays = Math.max(1, Math.round((S.length_m - 0.3) / panel)), step = (S.length_m - 0.3) / bays, first = x0 + 0.15;
    const from = Math.max(0, Math.floor((from_m - first) / step));
    for (const side of [-1, 1]) {
      const z = side * S.width_m / 2, far = near !== 0 && side !== near, thin = far ? 0.6 : 1;
      bar([x0, y1, z], [x1, y1, z], S.r * thin, 0.9 * thin);
      bar([x0, y0, z], [x1, y0, z], S.r * 1.3 * thin, 1.0 * thin);
      if (far) continue;
      for (let k = from; k < bays; k++) {
        const x = first + k * step;
        bar([x, k % 2 ? y1 : y0, z], [x + step, k % 2 ? y0 : y1, z], 0.022, 0.6);
        if (px < 0.02) bar([x, y0, z], [x, y1, z], 0.016, 0.45);
      }
      /* a solid end plate, which shows how far each section has slid */
      slab(mesh, [[x1 - 0.45, y0], [x1, y0], [x1, y1], [x1 - 0.16, y1]], z - 0.015, z + 0.015, metal ? METAL : DARK);
      bar([x0, y0, z], [x0, y1, z], 0.03, 0.8);
    }
    const pitch = RUNG_m * rungEvery(1 / px);
    for (let x = x0 + 0.2; x < x1 - 0.05; x += pitch) if (x >= from_m) bar([x, y0, -S.width_m / 2], [x, y0, S.width_m / 2], 0.022, 0.65);
    if (i < 3) return;
    const y = 3 * STEP_y;
    box(mesh, x1 - 0.5, x1 - 0.2, y - 0.16, y - 0.03, -0.14, 0.14, DARK); /* monitor at the tip */
    C.spar(mesh, [x1 - 0.22, y - 0.09, 0], [x1 - 0.04, y - 0.06, 0], 0.06, 0.035, METAL);
  }
  const sections = new Map();
  function sectionMesh(...key) {
    const id = key.join(' ');
    let mesh = sections.get(id);
    if (!mesh) {
      if (sections.size >= 200) sections.clear(); /* extension adds one a panel; turning and zooming add more */
      section((mesh = C.createMesh()), ...key);
      sections.set(id, mesh);
    }
    return mesh;
  }

  /* the turntable and what stands on it, turned as one; x, y as in the drawing */
  function turntable(mesh, px) {
    /* a flat polygon, not a lathe: a turned face rules itself in rings */
    C.prism(mesh, Array.from({ length: 24 }, (_, i) => [1.18 * Math.cos(i * Math.PI / 12), 1.18 * Math.sin(i * Math.PI / 12)]), 0.13, { at: [0, 2.365, 0], axis: 'y', smooth_deg: 20 });
    for (const side of [-1, 1]) {
      slab(mesh, [[-1.5, 2.43], [0.3, 2.43], [-0.75, 3.14], [-1.3, 3.14]], side * 0.66 - 0.04, side * 0.66 + 0.04);
      disc(mesh, -0.62, 2.68, side * 0.71, 0.13, 0.02, DARK);
    }
    C.spar(mesh, [HEEL[0], HEEL[1], -0.76], [HEEL[0], HEEL[1], 0.76], 0.11, 0.11, METAL);
    C.spar(mesh, [FOOT[0], FOOT[1], -0.5], [FOOT[0], FOOT[1], 0.5], 0.09, 0.09, DARK);
    /* the operator's console, on the left */
    box(mesh, -0.89, -0.48, 2.43, 3.14, -1.12, -0.86);
    slab(mesh, [[-0.89, 3.14], [-0.48, 3.14], [-0.53, 3.45], [-0.89, 3.51]], -1.14, -0.84, DARK);
    for (const side of [-1, 1]) {
      const z = side * 1.02;
      for (const x of [-1.71, -1.36, -1.0]) rod(mesh, [x, 2.43, z], [x, 3.42, z], 0.022, px, DARK);
      for (const y of [3.42, 2.95]) rod(mesh, [-1.71, y, z], [-1.0, y, z], 0.022, px, DARK);
    }
    rod(mesh, [-1.71, 3.42, -1.02], [-1.71, 3.42, 1.02], 0.022, px, DARK);
  }

  /* ---- the truck ------------------------------------------------------------------------------------------- */

  const W = 1.245; /* half width, 98 in */
  const AXLES = { front: { x: 7.69, d: 1.12, at: [1.02], width: 0.42 }, mid: { x: 2.37, d: 1.07, at: [1.08, 0.74], width: 0.3 }, rear: { x: 1.02, d: 1.07, at: [1.08, 0.74], width: 0.3 } };
  const ARCHES = [[AXLES.rear.x, 0.63], [AXLES.mid.x, 0.63], [AXLES.front.x, 0.68]];

  const arch = (cx, r) => Array.from({ length: 9 }, (_, i) => [cx - r * Math.cos(i * Math.PI / 8), 0.55 + r * Math.sin(i * Math.PI / 8)]);
  /* the bottom edge of a side wall, left to right, rising over each wheel */
  const bottom = (x0, x1, y, arches) => [[x0, y], ...arches.flatMap(([cx, r]) => [[cx - r, y], ...arch(cx, r), [cx + r, y]]), [x1, y]];

  /* a roll-up shutter: the drum it winds on, horizontal courses with a shadow line between, and the lift bar */
  function door(mesh, side, x0, x1, y0, y1, px) {
    const z = side * (W + 0.02), top = y1 - 0.11, courses = Math.max(2, Math.floor((top - y0) / Math.max(0.24, 9 * px))), tall = (top - y0) / courses;
    for (let k = 0; k < courses; k++) {
      plate(mesh, side, x0, x1, y0 + k * tall, y0 + (k + 1) * tall - 0.025, 0.02, PALE); /* bare aluminium */
      rod(mesh, [x0, y0 + (k + 1) * tall - 0.012, z], [x1, y0 + (k + 1) * tall - 0.012, z], 0.01, px * 0.7);
    }
    plate(mesh, side, x0, x1, top, y1, 0.04, DARK);
    trace(mesh, corners(x0, x1, y0, y1), z + side * 0.008, 0.02, px);
    plate(mesh, side, x0 + 0.1, x1 - 0.1, y0 + 0.08, y0 + 0.13, 0.05, DARK);
  }
  /* bare body between the doors: narrow upright sheets, so it is ruled up and down against the doors' courses */
  function sheets(mesh, side, x0, x1, y0, y1) {
    const n = Math.max(1, Math.ceil((x1 - x0) / ((y1 - y0) * 0.7))), wide = (x1 - x0) / n;
    for (let k = 0; k < n; k++) plate(mesh, side, x0 + k * wide + 0.008, x0 + (k + 1) * wide - 0.008, y0, y1, 0.008);
  }

  function body(mesh) {
    slab(mesh, [...bottom(-1.69, 3.09, 0.51, ARCHES.slice(0, 2)), [3.09, 2.3], [-1.69, 2.3]], -W, W);
    slab(mesh, corners(3.09, 5.03, 0.59, 2.53), -W, W);
    slab(mesh, corners(5.06, 6.05, 0.56, 2.74), -W, W);
  }
  function bodywork(mesh, px) {
    for (const side of [-1, 1]) {
      const z = side * (W + 0.004);
      for (const [x0, x1, y0, y1] of [[-1.62, -0.72, 1.47, 2.1], [-0.62, 0.45, 1.47, 2.1], [1.72, 2.98, 1.47, 2.1],
        [-1.55, -0.55, 0.6, 1.24], [3.16, 4.02, 0.68, 2.44], [4.12, 4.96, 0.68, 1.24], [4.12, 4.96, 1.47, 2.44]]) door(mesh, side, x0, x1, y0, y1, px);
      for (const [x0, x1, y0, y1] of [[0.53, 1.64, 1.45, 2.11], [-0.47, 0.35, 0.56, 1.24], [-1.69, -1.6, 0.56, 1.24]]) sheets(mesh, side, x0, x1, y0, y1);
      /* the one accent: a reflective band from the tail to the cab */
      plate(mesh, side, -1.69, 6.05, 1.29, 1.42, 0.045, ACCENT);
      /* the bare upper body, where the light falls */
      plate(mesh, side, -1.69, 3.09, 2.14, 2.29, 0.026, PALE);
      plate(mesh, side, 6.14, 9.02, 2.57, 2.7, 0.012, PALE);
      slab(mesh, [[6.14, 1.44], [9.46, 1.44], [9.19, 2.7], [6.14, 2.7]], Math.min(side * W, side * (W + 0.006)), Math.max(side * W, side * (W + 0.006)), PALE); /* bare above the belt line */
      for (const [cx, r] of ARCHES) {
        const trim = arch(cx, r).map(([x, y]) => [x, y, z + side * 0.012]);
        trim.slice(1).forEach((q, i) => rod(mesh, trim[i], q, 0.035, px, DARK));
      }
      /* the pump panel: a black board, pale gauges with their needles, the big intake, discharges and levers */
      plate(mesh, side, 5.1, 6.01, 0.66, 2.22, 0.012, DARK);
      for (const [x, y, r] of [[5.8, 2.02, 0.11], [5.53, 2.02, 0.11], [5.25, 2.06, 0.07], [5.55, 1.18, 0.2], [5.83, 1.63, 0.11], [5.3, 1.57, 0.11]]) {
        disc(mesh, x, y, z + side * 0.02, r, 0.03, PALE);
        disc(mesh, x, y, z + side * 0.04, r * 0.45, 0.02, r > 0.15 ? METAL : DARK);
        rod(mesh, [x, y, z + side * 0.055], [x + r * 0.55, y + r * 0.5, z + side * 0.055], 0.008, px * 0.5);
      }
      for (const x of [5.22, 5.4, 5.58, 5.76, 5.94]) rod(mesh, [x, 0.74, z + side * 0.05], [x + 0.04, 0.95, z + side * 0.05], 0.028, px, PALE);
      box(mesh, 5.06, 6.05, 0.47, 0.56, Math.min(side * 0.9, side * (W + 0.09)), Math.max(side * 0.9, side * (W + 0.09)), DARK); /* running board */
      for (const x of JACK_x) trace(mesh, corners(x - 0.26, x + 0.26, 0.4, 0.66), z + side * 0.03, 0.02, px, DARK); /* jack housings */
    }
    /* crosslays: folded hose across the top of the pump house */
    for (const [i, x] of [5.14, 5.34, 5.62, 5.82].entries()) box(mesh, x, x + 0.16, 2.74, 2.84, -W + 0.03, W - 0.03, i % 2 ? PALE : METAL);
    /* side-stacker hose bed along the left, forward of the turntable: three layers of flat hose lying fold on
       fold above the body, a dark line between them and a coupling where each ends */
    box(mesh, 1.25, 3.05, 2.3, 2.32, -W, -0.62, DARK);
    for (let k = 0; k < 3; k++) for (const [j, z] of [-1.13, -0.93, -0.73].entries()) {
      const y = 2.39 + k * 0.12, x0 = 1.3 + 0.12 * ((j + k) % 3), x1 = 2.98 - 0.1 * ((j * 2 + k) % 3);
      C.spar(mesh, [x0, y, z], [x1, y, z], 0.052, 0.052, PALE);
      C.spar(mesh, [x1 - 0.09, y, z], [x1 + 0.03, y, z], 0.068, 0.068, k === 1 ? METAL : DARK);
    }
    /* tail: step, lamps, rear door and the access ladder on the right */
    box(mesh, -2.01, -1.69, 0.46, 0.58, -W, W, DARK);
    for (const z of [-1.0, 1.0]) for (const y of [1.0, 1.22]) box(mesh, -1.71, -1.69, y, y + 0.16, z - 0.12, z + 0.12, DARK);
    box(mesh, -1.72, -1.69, 0.72, 1.9, -0.7, 0.55);
    for (let y = 0.86; y < 1.85; y += Math.max(0.16, 6 * px)) rod(mesh, [-1.73, y, -0.66], [-1.73, y, 0.51], 0.008, px * 0.6);
    for (const z of [0.72, 1.12]) rod(mesh, [-1.92, 0.58, z], [-1.76, 2.55, z], 0.026, px, DARK);
    for (let k = 1; k < 7; k++) rod(mesh, [-1.92 + 0.023 * k, 0.58 + 0.28 * k, 0.72], [-1.92 + 0.023 * k, 0.58 + 0.28 * k, 1.12], 0.022, px, DARK);
    /* frame rails, axles and tank, seen under the body and between the wheels */
    for (const z of [-0.45, 0.45]) box(mesh, -1.7, 9.3, 0.5, 0.78, z - 0.07, z + 0.07, DARK);
    for (const a of Object.values(AXLES)) C.spar(mesh, [a.x, a.d / 2, -1], [a.x, a.d / 2, 1], 0.09, 0.09, DARK);
    C.spar(mesh, [3.2, 0.5, -0.9], [5.0, 0.5, -0.9], 0.2, 0.2, METAL);
  }

  const CAB = [...bottom(6.12, 9.51, 0.51, ARCHES.slice(2)), [9.51, 1.27], [9.49, 1.69], [9.2, 2.74], [6.12, 2.74]];
  function cab(mesh, px) {
    for (const side of [-1, 1]) {
      const z = side * (W + 0.012);
      for (const pane of [[[9.19, 1.82], [9.01, 2.45], [8.3, 2.45], [8.3, 1.82]], corners(7.38, 7.95, 1.8, 2.48), corners(6.35, 7.19, 1.82, 2.45)]) {
        slab(mesh, pane, Math.min(side * W, z), Math.max(side * W, z), GLASS);
        trace(mesh, pane, z + side * 0.006, 0.03, px, DARK);
      }
      trace(mesh, [[9.26, 0.62], [9.3, 1.72], [9.07, 2.55], [8.18, 2.55], [8.18, 1.25], [8.42, 0.62]], z, 0.012, px);
      trace(mesh, corners(6.25, 7.3, 0.62, 2.55), z, 0.012, px);
      for (const x of [8.34, 7.16]) plate(mesh, side, x - 0.02, x + 0.12, 1.58, 1.66, 0.032, DARK);
      for (const x of [8.1, 7.36]) rod(mesh, [x, 1.15, z + side * 0.05], [x, 2.3, z + side * 0.05], 0.022, px, DARK);
      rod(mesh, [6.2, 1.05, z], [7.0, 1.05, z], 0.014, px);
      /* mirror on its arm */
      for (const y of [2.3, 1.75]) rod(mesh, [9.18, y, side * W], [9.42, y, side * (W + 0.2)], 0.022, px, DARK);
      box(mesh, 9.4, 9.5, 1.68, 2.36, Math.min(side * (W + 0.14), side * (W + 0.28)), Math.max(side * (W + 0.14), side * (W + 0.28)), DARK);
    }
    /* windscreen on the sloping face: two wide panes and a thin post */
    const face = (y) => 9.49 - (y - 1.69) * 0.276;
    for (const [z0, z1] of [[-1.14, -0.03], [0.03, 1.14]]) {
      slab(mesh, [[face(1.8), 1.8], [face(1.8) + 0.02, 1.8], [face(2.6) + 0.02, 2.6], [face(2.6), 2.6]], z0, z1, GLASS);
      for (const z of [z0, z1]) rod(mesh, [face(1.8) + 0.025, 1.8, z], [face(2.6) + 0.025, 2.6, z], 0.028, px, DARK);
      for (const y of [1.8, 2.6]) rod(mesh, [face(y) + 0.025, y, z0], [face(y) + 0.025, y, z1], 0.028, px, DARK);
    }
    /* grille, lamps, and the siren set to one side as the drawing has it */
    for (let y = 0.98; y < 1.5; y += Math.max(0.1, 5 * px)) rod(mesh, [9.53, y, -0.72], [9.53, y, 0.72], 0.016, px, DARK);
    for (const side of [-1, 1]) {
      box(mesh, 9.5, 9.54, 0.93, 1.13, side * 1.0 - 0.17, side * 1.0 + 0.17, DARK);
      box(mesh, 9.54, 9.555, 0.97, 1.09, side * 0.93 - 0.06, side * 0.93 + 0.06, PALE);
    }
    C.spar(mesh, [9.9, 0.94, -0.62], [10.06, 0.94, -0.62], 0.14, 0.17, METAL);
    /* roof: air conditioner and a light bar in unequal blocks */
    box(mesh, 7.06, 8.28, 2.74, 2.84, -0.75, 0.75);
    for (const [z0, z1, m] of [[-1.15, -0.72, DARK], [-0.72, -0.5, PALE], [-0.5, 0.18, DARK], [0.18, 0.55, PALE], [0.55, 1.15, DARK]]) box(mesh, 8.86, 9.1, 2.74, 2.84, z0, z1, m);
  }
  function bumper(mesh) {
    slab(mesh, [[9.31, 0.49], [10.0, 0.49], [10.11, 0.6], [10.11, 0.79], [9.31, 0.79]], -W, W);
  }

  /* parked, so not the runtime's turning wheel, whose ruled faces read as targets: a black tyre, a pale rim with
     its hand holes set unevenly, a dark hub */
  const wheels = (mesh, a) => {
    for (const side of [-1, 1]) for (const [i, z] of a.at.entries()) {
      const R = a.d / 2, hw = a.width / 2;
      C.lathe(mesh, [[0, -hw], [R * 0.82, -hw, 1], [R, -hw * 0.55], [R, hw * 0.55], [R * 0.82, hw, 1], [0, hw]], { at: [a.x, R, side * z], axis: 'z', segments: i ? 16 : 28, material: DARK });
      if (i) continue;
      const face = side * (z + hw);
      disc(mesh, a.x, R, face, 0.3, 0.04, PALE);
      for (let k = 0; k < 6; k++) disc(mesh, a.x + 0.2 * Math.cos(k * Math.PI / 3 + a.x), R + 0.2 * Math.sin(k * Math.PI / 3 + a.x), face + side * 0.025, 0.045, 0.02, DARK);
      disc(mesh, a.x, R, face + side * 0.05, 0.11, 0.06, DARK);
    }
  };

  /* everything that only moves with the jacks, swing and ladder, built once for each line weight */
  const PARTS = {
    body, bodywork, cabShell: (mesh) => slab(mesh, CAB, -W, W), cab, bumper,
    wheelFront: (mesh) => wheels(mesh, AXLES.front), wheelMid: (mesh) => wheels(mesh, AXLES.mid), wheelRear: (mesh) => wheels(mesh, AXLES.rear),
    turntable,
  };
  const kept = new Map();
  function parts(px) {
    let built = kept.get(px);
    if (!built) {
      if (kept.size >= 16) kept.clear(); /* more than there are steps */
      built = Object.fromEntries(Object.entries(PARTS).map(([name, build]) => { const mesh = C.createMesh(); build(mesh, px); return [name, mesh]; }));
      kept.set(px, built);
    }
    return built;
  }
  /* line weights in steps, so a pulling-back camera does not rebuild every frame */
  const stepped = (pixel_m) => 0.008 * 1.35 ** Math.round(Math.log(clamp(pixel_m, 0.004, 0.2) / 0.008) / Math.log(1.35));

  const PAD_r = 0.3, JACK_x = [4.39, -1.2];
  /* beams slide out to the 16 ft spread, then the cylinders drive the pads to the road */
  function jacks(mesh, jack, marks) {
    const out = smooth(jack / 0.4), down = smooth((jack - 0.4) / 0.4), lift = liftOf(jack);
    const reach = lerp(1.0, 2.44, out), foot = 0.41 * (1 - down);
    for (const x of JACK_x) for (const side of [-1, 1]) {
      const z = side * reach;
      box(mesh, x - 0.14, x + 0.14, 0.43 + lift, 0.61 + lift, Math.min(side * 0.3, z), Math.max(side * 0.3, z), METAL);
      C.spar(mesh, [x, 0.36 + lift, z], [x, 0.66 + lift, z], 0.13, 0.13, METAL);
      C.spar(mesh, [x, foot + 0.05, z], [x, 0.42 + lift, z], 0.07, 0.07, DARK);
    }
    const from = mesh.v.length / 10;
    for (const x of JACK_x) for (const side of [-1, 1]) C.lathe(mesh, [[0, 0], [PAD_r, 0, 1], [PAD_r * 0.85, 0.07, 1], [0, 0.07]], { at: [x, foot, side * reach], segments: 16 });
    marks.pads = [from, mesh.v.length / 10];
  }

  /* the truck in the pose `now`, seen from the direction `toward`; `pixel_m` is what one screen pixel covers,
     `marks` gets each part's vertices */
  function model(mesh, now, { pixel_m = 0.02, toward = towardOf(0), marks = {} } = {}) {
    const px = stepped(pixel_m), built = parts(px), lift = liftOf(now.jack), swing = now.swing_deg, deg = now.elev_deg;
    const part = (name, make) => { const from = mesh.v.length / 10; make(); marks[name] = [from, mesh.v.length / 10]; };
    for (const name of ['body', 'bodywork', 'cabShell', 'cab', 'bumper', 'wheelFront', 'wheelMid', 'wheelRear']) part(name, () => stamp(mesh, built[name], { lift }));
    jacks(mesh, now.jack, marks);
    part('turntable', () => stamp(mesh, built.turntable, { swing, lift }));
    const starts = sectionStarts(now.ext), lay = { deg, origin: HEEL, swing, lift };
    /* how square the camera is to the ladder's side: +z of the ladder, swung */
    const facing = -Math.sin(swing * RAD) * toward[0] + Math.cos(swing * RAD) * toward[2];
    const near = Math.abs(facing) < 0.2 ? 0 : Math.sign(facing);
    SECTIONS.forEach((s, i) => part(`section${i}`, () => {
      const off = starts[i] - s.start_m, covered = i ? starts[i - 1] + SECTIONS[i - 1].length_m - off : 0;
      stamp(mesh, sectionMesh(i, px, near, Math.round(covered * 4) / 4), { ...lay, off });
    }));
    part('gear', () => {
      const gear = C.createMesh();
      /* one long cylinder pushes the first section; wire ropes carry the other two along */
      C.ram(gear, [0.7, -0.09, 0], [7.9 + now.ext * TRAVEL_m, -0.09, 0], { closed_m: 7.2, stroke_m: 6.5, bore_m: 0.16 });
      for (const [i, z] of [[0, 0.3], [1, 0.22]]) rod(gear, [starts[i] + SECTIONS[i].length_m - 0.2, i * STEP_y - 0.02, z], [starts[i + 2] + 0.15, (i + 2) * STEP_y, z], 0.012, px);
      stamp(mesh, gear, lay);
    });
    part('lift', () => {
      const rams = C.createMesh(), head = placer({ deg, origin: HEEL })(HEAD[0], HEAD[1], 0);
      for (const z of [-0.4, 0.4]) C.ram(rams, [FOOT[0], FOOT[1], z], [head[0], head[1], z], { ...LIFT, material: DARK });
      stamp(mesh, rams, { swing, lift });
    });
    return mesh;
  }

  /* ---- framing --------------------------------------------------------------------------------------------- */

  /* the ladder swings out toward the near side and the eye is high: that foreshortens its 31 m, so truck and
     lattice are drawn large enough to read */
  const VIEW = { yaw: 146, pitch: 26 }, ASPECT = 1.35;
  const towardOf = (turn_deg) => {
    const yaw = (VIEW.yaw + turn_deg) * RAD, pitch = VIEW.pitch * RAD;
    return [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  };
  const corner = (x, y, z) => x.flatMap((a) => y.flatMap((b) => z.map((c) => [a, b, c])));
  /* the camera that holds the truck and the ladder, seen from `turn_deg` round: it pulls back while the ladder is
     raised, to the room the whole ladder needs, and then stays, so the extension reads */
  function frame(now, turn_deg = 0, aspect = ASPECT) {
    const yaw = (VIEW.yaw + turn_deg) * RAD, toward = towardOf(turn_deg);
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = C.v.cross(toward, right);
    const lift = liftOf(now.jack), jackZ = lerp(1.0, 2.44, smooth(now.jack / 0.4)) + PAD_r;
    const long = ladderLength(Math.max(now.ext, now.elev_deg / RAISED_deg));
    const onTable = placer({ swing: now.swing_deg, lift }), onLadder = placer({ deg: now.elev_deg, origin: HEEL, swing: now.swing_deg, lift });
    const points = [
      ...corner([-2.02, 10.13], [0, 2.9], [-1.55, 1.55]),
      ...corner([-1.55, 4.75], [0, 0.75], [-jackZ, jackZ]),
      ...corner([-1.75, 0.6], [2.3, 3.6], [-1.2, 1.2]).map((p) => onTable(...p)),
      ...corner([0, long + 0.05], [-0.3, 0.75], [-0.62, 0.62]).map((p) => onLadder(...p)),
    ];
    const span = (axis) => points.reduce(([lo, hi], p) => { const k = C.v.dot(p, axis); return [Math.min(lo, k), Math.max(hi, k)]; }, [Infinity, -Infinity]);
    const [x0, x1] = span(right), [y0, y1] = span(up);
    const tall = Math.max((y1 - y0) * 1.05, (x1 - x0) * 1.04 / aspect);
    const centre = [2, 3, 0], mx = (x0 + x1) / 2 - C.v.dot(centre, right), my = (y0 + y1) / 2 - C.v.dot(centre, up);
    const middle = [0, 1, 2].map((i) => centre[i] + right[i] * mx + up[i] * my);
    return { ...VIEW, at: middle, span: [tall * aspect, tall], radius: Math.max(7, tall * aspect * 0.55), ground: false };
  }

  /* the road, faded out before the picture's edge so no shadow is cut off. Its strokes run along the truck, so
     seen end-on they stand up like rain: there the sheet shrinks away and dashes lying across the view stay */
  function ground(mesh, view, turn_deg) {
    const yaw = (view.yaw + turn_deg) * RAD, c = Math.cos(yaw), s = Math.sin(yaw), far = view.span[0];
    const k = smooth((Math.abs(c) - 0.3) / 0.35), [cx, , cz] = view.at;
    if (k > 0.05) {
      const base = mesh.v.length / 10;
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = cx + dx * far, z = cz + dz * far;
        mesh.v.push(x, 0, z, 0, 1, 0, 0.9 * ((x - cx) * c - (z - cz) * s) / (far / 2) / k, ((x - cx) * s + (z - cz) * c) / (far * 0.4) / k, 0, 10);
      }
      mesh.i.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
    if (k >= 1) return mesh;
    const under = [[AXLES.front.x, W], [AXLES.mid.x, 2.6], [AXLES.rear.x, W], [-1.8, 3.4], [4.4, 3.1], [9.6, 2.2], [6, 4.3], [0, 4.6]];
    for (const [i, [x, z]] of under.entries()) for (const side of [-1, 1]) {
      const long = (1 - k) * (0.5 + 0.13 * (i % 3)), at = (m, up) => [x + c * m, up, side * z - s * m];
      C.bar(mesh, at(-long, 0.008), at(long * (0.6 + 0.2 * (i % 2)), 0.008), 0.007 + 0.003 * (i % 2), INK);
    }
    return mesh;
  }

  /* ---- words ----------------------------------------------------------------------------------------------- */

  const SIDES = ['right', 'front right', 'front', 'front left', 'left', 'rear left', 'rear', 'rear right'];
  const nb = (n, unit) => `${n}\u00a0${unit}`;
  const PACE = `Shown at 3 times real speed: ${nb(END_s, 's')} of work in ${nb(Math.round(END_s / SPEEDUP), 's')}.`;
  function describe(now, turn_deg = 0) {
    const side = `Seen from the ${C.turntable.viewedFrom(SIDES, VIEW.yaw + turn_deg)}.`;
    const elev = Math.round(now.elev_deg), turned = Math.round(Math.abs(now.swing_deg));
    let doing;
    if (now.at_s <= 0) doing = 'on its wheels with the ladder bedded';
    else if (now.at_s < RAISE_at) doing = 'setting its outriggers, ladder bedded';
    else if (now.at_s < ROTATE_at) doing = `outriggers set, raising the ladder, now at ${nb(elev, 'degrees')}`;
    else if (now.at_s < EXTEND_at) doing = `outriggers set, turning the raised ladder, ${nb(turned, 'degrees')} round`;
    else doing = `outriggers set, ladder raised ${nb(elev, 'degrees')}, turned ${nb(turned, 'degrees')} to the left and extended ${nb(Math.round(now.ext * 100), 'percent')}, ${nb(Math.round(ladderLength(now.ext)), 'metres')} from its heel`;
    return `Aerial ladder truck, ${doing}. ${side} ${PACE}`;
  }

  C.ladderTruck = {
    SECTIONS, RUNG_m, PAD_r, LIFT, ELEV_RANGE, SEQUENCE_s, END_s, SPEEDUP, RAISED_deg, SWUNG_deg,
    ladderLength, tip, tipWorld, sectionStarts, liftLength, liftAngle, at, rest, still, advance, parseProgress, parseStart,
    rungEvery, model, frame, ground, describe,
  };
  if (!C.AtelierCreature) return;

  class LadderTruck extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'progress', 'start'];
    get animal() { return 'Aerial ladder truck'; }
    get action() { return 'Replay deployment'; }
    get view() { return frame(this.work ?? rest(), this.turn, this.w && this.h ? this.w / this.h : ASPECT); }
    get progress() { return parseProgress(this.getAttribute('progress')); }

    get bedded() { return parseStart(this.getAttribute('start')); }

    reset() { this.work = rest(this.progress, this.bedded); this.was_held = false; this.seen_burst_s = 0; }
    pose() { this.work = still(this.progress, this.bedded); }
    step(dt_s, held) {
      /* once, when attention arrives or the button is pressed again, not for as long as it stays */
      const replay = (held && !this.was_held) || this.burst_s > this.seen_burst_s;
      this.was_held = held;
      this.seen_burst_s = this.burst_s;
      this.work = advance(this.work, dt_s, replay, this.progress);
    }
    build(mesh) {
      const view = this.view;
      ground(mesh, view, this.turn);
      model(mesh, this.work, { pixel_m: view.span[0] / (this.w || 720), toward: towardOf(this.turn) });
      return {};
    }
    describe() { return describe(this.work, this.turn); }

    attributeChangedCallback(name, was, value) {
      if (name === 'progress' && this.work) {
        const p = this.progress; /* throws on a bad value, moving or not */
        if (this.motionless) this.pose();
        else if (this.paused) this.work = rest(p);
      }
      super.attributeChangedCallback(name, was, value);
    }
  }
  C.AtelierCreature.define('ladder-truck', C.turntable(LadderTruck, { sides: SIDES, reset: 'Front view' }));
})();
