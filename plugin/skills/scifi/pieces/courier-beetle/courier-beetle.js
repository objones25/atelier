/* <courier-beetle>: a flower beetle carrying a radio backpack, which takes off and makes one steered turn.
   Needs atelier.js, creature-geom.js, machine-geom.js and creature-base.js (from the creatures kit's assets), loaded first.
   The animal, the backpack and the response to stimulation are from Sato et al. 2015
   (https://people.eecs.berkeley.edu/~pabbeel/papers/2015-CurrentBiology-Steering.pdf); the outline, angles and timing
   are design values drawn by eye. Head is +x, up +y, the animal's right +z. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, norm, len } = C.v;

  const BEETLE = { length_cm: 6, mass_g: 8, backpack_g: 1.2 };
  const BEAT_drawn_Hz = 8, FLIGHT_s = 3.5, BANK_deg = 20, PERCH_y = -0.98;
  const STROKE = { mid_deg: 4, amplitude_deg: 38, open_deg: 22, turn_cut: 0.55 };
  const TAU = Math.PI * 2, RAD = Math.PI / 180;

  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const smooth = (k) => { const t = clamp(k); return t * t * (3 - 2 * t); };
  const ramp = (t, from, to) => smooth((t - from) / (to - from));

  const rest = () => ({ t_s: 0, phase: 0, flight_s: null, attended: false });
  /* lift-off with the wings at the top of the stroke */
  const STILL = { t_s: 0, phase: 0, flight_s: 0.97, attended: false, still: true };

  /* held, it flies once from start to finish; it must be let go, or pressed again, before it will fly again.
     The still pose is a picture, not a flight under way: motion starts again from rest */
  function advance(now, dt_s, held, pressed = false) {
    let { flight_s, phase, attended } = now.still ? { ...rest(), attended: held } : now;
    if ((pressed || (held && !attended)) && flight_s === null) { flight_s = 0; phase = 0; }
    attended = held;
    if (flight_s !== null) {
      flight_s += dt_s;
      phase = (phase + dt_s * BEAT_drawn_Hz) % 1;
      if (flight_s >= FLIGHT_s) flight_s = null;
    }
    return { t_s: now.t_s + dt_s, phase, flight_s, attended };
  }

  /* where the body is and what is open, t_s into the flight (null: standing) */
  function pose({ flight_s }) {
    const t = flight_s ?? 0;
    /* the cases open one just after the other, the wings come out, then it rises; the cases shut last */
    const shut = 1 - ramp(t, 3.2, FLIGHT_s);
    const open = { right: ramp(t, 0, 0.36) * shut, left: ramp(t, 0.05, 0.4) * shut };
    const unfold = ramp(t, 0.4, 0.7) * (1 - ramp(t, 2.85, 3.15));
    const lift = ramp(t, 0.7, 1.2) * (1 - ramp(t, 2.35, 2.9));
    const bank_deg = BANK_deg * ramp(t, 1.25, 1.75) * (1 - ramp(t, 2.2, 2.6));
    return {
      t, open, unfold, lift, bank_deg,
      yaw_deg: 28 * ramp(t, 1.35, 2.1) * (1 - ramp(t, 2.3, 2.9)),
      pitch_deg: 11 * lift,
      /* a little sag under the backpack as it leaves the twig */
      ahead: 0.6 * lift, rise: 0.6 * lift - 0.09 * Math.sin(Math.PI * clamp((t - 0.75) / 0.8)) * lift,
      steer: ramp(t, 1.2, 1.5) * (1 - ramp(t, 2.2, 2.45)),
      flap: ramp(t, 0.7, 0.86) * (1 - ramp(t, 2.7, 2.84)),
    };
  }

  /* each hind wing's stroke: the stimulated (right) side's shrinks, the other is left alone */
  function strokes(now) {
    const p = pose(now);
    const one = (side) => {
      const amplitude_deg = STROKE.amplitude_deg * (1 - (side > 0 ? STROKE.turn_cut * p.steer : 0));
      const beat = STROKE.mid_deg + amplitude_deg * Math.cos(TAU * now.phase);
      return { amplitude_deg, top_deg: STROKE.mid_deg + amplitude_deg, elevation_deg: lerp(STROKE.open_deg, beat, p.flap) };
    };
    return { left: one(-1), right: one(1), at: (side) => one(side).elevation_deg };
  }

  /* a direction in the body turned into the world: roll, then nose up, then heading (positive is to the right) */
  function turn({ bank_deg, pitch_deg, yaw_deg }, [x, y, z]) {
    const r = bank_deg * RAD, a = pitch_deg * RAD, h = yaw_deg * RAD;
    const y1 = y * Math.cos(r) - z * Math.sin(r), z1 = y * Math.sin(r) + z * Math.cos(r);
    const x2 = x * Math.cos(a) - y1 * Math.sin(a), y2 = x * Math.sin(a) + y1 * Math.cos(a);
    return [x2 * Math.cos(h) - z1 * Math.sin(h), y2, x2 * Math.sin(h) + z1 * Math.cos(h)];
  }
  const place = (p, q) => add(turn(p, q), [p.ahead, p.rise, 0]);

  /* ---- the legs ---- */
  /* [name, root in the body, femur, tibia, knee's bend, foot on the twig, ankle from the foot, foot in the air] */
  const LEGS = [
    ['fore', [0.86, -0.2, 0.34], 0.74, 0.68, [0.3, 1, 1.1], [1.82, PERCH_y, 0.46], [-0.36, 0.17, 0.02], [2.0, -0.72, 0.9]],
    ['mid', [0.34, -0.3, 0.4], 0.66, 0.62, [-0.1, 1, 1.3], [0.5, PERCH_y, 0.52], [-0.14, 0.17, -0.06], [-0.2, -0.82, 1.1]],
    ['hind', [-0.12, -0.3, 0.42], 0.8, 0.76, [-0.4, 1, 1.1], [-1.2, PERCH_y, 0.48], [0.38, 0.17, 0], [-1.8, -0.66, 0.75]],
  ];
  const BOUGH = { ry: 0.36, rz: 0.62 };
  /* the height of the bough's upper side at z */
  const boughTop = (z) => PERCH_y - BOUGH.ry * (1 - Math.sqrt(Math.max(0, 1 - (z / BOUGH.rz) ** 2)));
  function legs(now) {
    const p = pose(now), out = ramp(p.t, 0.75, 1.2) * (1 - ramp(p.t, 2.45, 2.9)), trail = p.steer;
    return LEGS.flatMap(([name, root, femur, tibia, pole, perch_near, back, air]) => [-1, 1].map((side) => {
      const perch = name === 'fore' && side < 0 ? [1.08, PERCH_y, 0.5] : perch_near;
      const m = (q) => [q[0], q[1], q[2] * side];
      /* one forefoot resettles now and then while it waits */
      const lifts = name === 'fore' && side > 0 && now.flight_s === null ? Math.max(0, Math.sin(now.t_s * TAU / 4.5)) ** 12 : 0;
      const fidget = lifts > 0.01 ? lifts : 0;
      const stand = add(m([perch[0], boughTop(perch[2]), perch[2]]), [0.1 * fidget, 0.14 * fidget, 0]);
      const flown = place(p, add(m(air), [-0.25 * trail * (name === 'fore' ? 0.3 : 1), 0, 0]));
      const hip = place(p, m(root)), tip = mix(stand, flown, out);
      const heel = add(tip, mix(m(back), m([-0.34, 0.1, -0.12]), out));
      const { joint, end } = C.twoBone(hip, heel, femur, tibia, m(pole));
      return { name, side, hip, knee: joint, ankle: end, tip: add(end, sub(tip, heel)), planted: !out && !fidget };
    }));
  }

  /* ---- the mesh ---- */
  /* one framing for standing and flight: a zoom in the middle of a take-off is what gets noticed */
  const view = () => ({ yaw: 30, pitch: 20, at: [-0.01, 0.89, 0], span: [5.97, 5.98], radius: 4.2, ground: false });
  const TO_CAM = [Math.sin(30 * RAD) * Math.cos(20 * RAD), Math.sin(20 * RAD), Math.cos(30 * RAD) * Math.cos(20 * RAD)];

  const tube = (mesh, points, rings, segments = 10, material = 40, up) => C.loft(mesh, C.resample(points, rings), { segments, material, up });
  const wire = (mesh, points, r, material = 11, rings = points.length * 3) => tube(mesh, points.map((q) => [...q, r, r]), rings, 5, material);

  /* a sheet through rows[i][j] with its own surface coordinates; lit on whichever face is seen */
  function sheet(mesh, rows, toCam, attr) {
    const n = rows.length, m = rows[0].length, base = mesh.v.length / 10;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = sub(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]);
      const b = sub(rows[i][Math.min(m - 1, j + 1)], rows[i][Math.max(0, j - 1)]);
      let nrm = cross(a, b);
      nrm = len(nrm) < 1e-9 ? [0, 1, 0] : norm(nrm);
      if (dot(nrm, toCam) < 0) nrm = scale(nrm, -1);
      mesh.v.push(...rows[i][j], ...nrm, ...attr(i, j));
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const grid = (n, m, at) => Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => at(i / (n - 1), j / (m - 1))));

  /* ---- wing cases ---- */
  /* Flower chafers fly with the cases shut, lifted only enough to let the hind wings out past a notch in each side
     (https://en.wikipedia.org/wiki/Cetoniinae). The angles are design values */
  const CASE_LIFT = { pitch_deg: 5, roll_deg: 3 };
  const hingeOf = (side) => [0.3, 0.56, side * 0.14];
  function lifted(side, o, [x, y, z]) {
    const roll = -side * CASE_LIFT.roll_deg * RAD * o, pitch = -CASE_LIFT.pitch_deg * RAD * o;
    const y1 = y * Math.cos(roll) - z * Math.sin(roll), z1 = y * Math.sin(roll) + z * Math.cos(roll);
    return [x * Math.cos(pitch) - y1 * Math.sin(pitch), x * Math.sin(pitch) + y1 * Math.cos(pitch), z1];
  }
  const swung = (side, o, q) => add(hingeOf(side), lifted(side, o, sub(q, hingeOf(side))));
  /* a point of one case: s from shoulder to tail, t from the seam down to the outer edge; `o` how far lifted */
  function caseAt(side, s, t, o) {
    const x = 0.3 - 2.08 * s;
    const w = (0.8 + 0.1 * Math.sin(Math.PI * clamp(s * 1.6)) - 0.42 * s * s) * Math.sqrt(Math.max(0.03, 1 - s ** 7));
    const h = (0.7 - 0.34 * s * s) * Math.sqrt(Math.max(0.05, 1 - s ** 9));
    const notch = Math.sin(Math.PI * clamp((s - 0.02) / 0.36));
    /* the notch cuts the outer edge only, so the ridges run straight past it */
    const a = (t * 104 - 9 * notch * t ** 6) * RAD + 0.02;
    const q = [x, -0.04 + h * Math.cos(a), side * (0.012 + w * Math.sin(a))];
    return o ? swung(side, o, q) : q;
  }
  function wingCase(mesh, side) {
    const at = (s, t) => caseAt(side, s, t, 0);
    /* lit from outside the body */
    const rows = grid(30, 16, at), from = mesh.v.length / 10;
    sheet(mesh, rows, [0, 0.35, side], (i, j) => [i / 29 * 2.1, j / 15 * 1.25, j > 14 || j < 1 ? 0 : -0.86, C.TWO_TONE]);
    const v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) if (v[i + 4] * v[i + 1] + v[i + 5] * v[i + 2] < 0) for (let k = 3; k < 6; k++) v[i + k] = -v[i + k];
    const edge = (along, r, material = 8) => wire(mesh, Array.from({ length: 12 }, (_, i) => along(i / 11)), r, material, 18);
    edge((s) => at(s, 0), 0.016);
    edge((s) => at(s, 1), 0.018);
    edge((t) => at(0.995, t), 0.022);
    /* raised ridges, shoulder to tail, unevenly spaced */
    for (const t of [0.27, 0.5, 0.79]) edge((s) => add(at(0.05 + 0.88 * s, t), [0, 0.006, side * 0.006]), 0.009, 11);
  }

  /* ---- hind wings ---- */
  /* [share of the span, leading edge, trailing edge], forward positive */
  const PLAN = [[0, 0.1, -0.16], [0.14, 0.2, -0.56], [0.34, 0.27, -0.9], [0.52, 0.3, -1.08], [0.64, 0.34, -1.1], [0.8, 0.22, -0.98], [0.93, 0.0, -0.68], [1, -0.28, -0.4]];
  const SPAN = 2.85, CREASE = 0.64;
  /* rows along the span, with one exactly on the crease */
  const SPANWISE = [...Array.from({ length: 16 }, (_, i) => CREASE * i / 15), ...Array.from({ length: 9 }, (_, i) => CREASE + (1 - CREASE) * (i + 1) / 9)];
  function planAt(f, across) {
    let i = 1;
    while (i < PLAN.length - 1 && PLAN[i][0] < f) i++;
    const a = PLAN[i - 1], b = PLAN[i], k = (f - a[0]) / (b[0] - a[0]);
    /* a curve through the points, not straight runs between them, or the outline shows corners */
    const edge = (j) => {
      const slope = (n) => { const p = PLAN[Math.max(0, n - 1)], q = PLAN[Math.min(PLAN.length - 1, n + 1)]; return (q[j] - p[j]) / (q[0] - p[0]); };
      const d = b[0] - a[0], k2 = k * k, k3 = k2 * k;
      return (2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * d * slope(i - 1) + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * d * slope(i);
    };
    return lerp(edge(1), edge(2), across);
  }
  /* A point of one hind wing: f out along the span, c from leading to trailing edge. `u` 0 stowed, 1 spread.
     Stowed it lies back under the case with the tip tucked beneath; it swings out sideways still folded, then
     the tip opens about one straight crease */
  function wingAt(side, f, c, u, now, st) {
    const slide = smooth(u / 0.55), shut = 1 - smooth((u - 0.5) / 0.5), p = pose(now);
    const e = st.at(side) * slide * RAD, sweep = lerp(90, 30, slide) * RAD;
    const s = [-Math.sin(sweep) * Math.cos(e), Math.sin(e), side * Math.cos(sweep) * Math.cos(e)];
    /* ahead and up are square to the span at any sweep, so the sheet can never twist inside out */
    const ahead = [Math.cos(sweep), 0, side * Math.sin(sweep)], above = scale(cross(s, ahead), side);
    /* leading edge down, more at the top of the stroke: from this view neither wing thins to a blade */
    const tilt = (-45 - 30 * p.flap * Math.cos(TAU * (now.phase - 0.03 * f))) * slide * RAD;
    const chord = add(scale(ahead, Math.cos(tilt)), scale(above, Math.sin(tilt)));
    const normal = add(scale(above, Math.cos(tilt)), scale(ahead, -Math.sin(tilt)));
    let b = f * SPAN, h = 0.09 * slide * Math.sin(Math.PI * c) * Math.sin(Math.PI * Math.min(f, CREASE) / CREASE);
    if (f > CREASE) {
      const past = (f - CREASE) * SPAN, fold = 168 * shut * RAD;
      b = CREASE * SPAN + past * Math.cos(fold);
      h -= past * Math.sin(fold) + 0.04 * shut;
    }
    const root = mix([0.2, 0.08, side * 0.42], [0.1, 0.14, side * 0.72], slide);
    return add(root, add(add(scale(s, b), scale(chord, planAt(f, c))), scale(normal, h)));
  }

  /* a line drawn on the wing through [f, c] points, sampled finely and on the crease, so it bends only there */
  function onWing(at, points) {
    const out = [points[0]];
    for (let k = 1; k < points.length; k++) {
      const [f0, c0] = points[k - 1], [f1, c1] = points[k], n = Math.ceil(Math.hypot(f1 - f0, (c1 - c0) * 0.3) / 0.09);
      const stops = Array.from({ length: n }, (_, i) => (i + 1) / n);
      if (f0 < CREASE && f1 > CREASE) stops.push((CREASE - f0) / (f1 - f0));
      for (const t of stops.sort((a, b) => a - b)) out.push([lerp(f0, f1, t), lerp(c0, c1, t)]);
    }
    return out.map(([f, c]) => at(f, c));
  }
  /* radius runs from r0 at the first point to r1 at the last */
  const taper = (path, r0, r1) => path.map((q, i) => { const r = lerp(r0, r1, i / (path.length - 1)); return [...q, r, r]; });
  const LEADING = [[0, 0.05], [0.3, 0.06], [CREASE, 0.03], [0.85, 0.06], [0.93, 0.14], [0.995, 0.5]];
  const costa = (side, now) => {
    const u = pose(now).unfold, st = strokes(now);
    return taper(onWing((f, c) => wingAt(side, f, c, u, now, st), LEADING), 0.042, 0.009).map(([x, y, z, r]) => [x, y, z, r]);
  };

  function hindWing(mesh, side, u, now, st, toCam) {
    const at = (f, c) => wingAt(side, f, c, u, now, st);
    const rows = SPANWISE.map((f) => Array.from({ length: 8 }, (_, j) => at(f, j / 7))), taut = C.tension(rows, 0.08);
    /* clear paper, the veins do the drawing: glass with every point off the pane, where it has no glints */
    sheet(mesh, rows, toCam, (i) => [taut[i][0][0], 1, 1, C.GLASS]);
    const vein = (points, r0, r1) => {
      const from = mesh.v.length / 10;
      C.loft(mesh, taper(onWing(at, points), r0, r1), { segments: 6, material: C.BONE });
      /* strokes run the length of the vein, never across it like a ladder */
      for (let i = from * 10; i < mesh.v.length; i += 10) mesh.v[i + 6] = mesh.v[i + 7] * mesh.v[i + 8];
    };
    vein(LEADING, 0.042, 0.009);
    vein([[0.04, 0.2], [0.3, 0.24], [0.55, 0.22], [0.64, 0.08]], 0.026, 0.012);
    vein([[0.08, 0.4], [0.35, 0.55], [0.58, 0.7], [0.74, 0.92]], 0.019, 0.006);
    vein([[0.06, 0.55], [0.22, 0.75], [0.36, 0.97]], 0.016, 0.005);
    vein([[0.66, 0.2], [0.8, 0.45], [0.88, 0.85]], 0.016, 0.005);
    /* a few fine cross veins, unevenly set */
    for (const points of [[[0.2, 0.06], [0.24, 0.23]], [[0.43, 0.05], [0.47, 0.22], [0.45, 0.45]], [[0.3, 0.5], [0.24, 0.74]], [[0.58, 0.7], [0.52, 0.99]], [[0.8, 0.05], [0.8, 0.45]], [[0.83, 0.6], [0.76, 0.96]]]) {
      C.loft(mesh, taper(onWing(at, points), 0.006, 0.004), { segments: 4, material: 11 });
    }
    C.loft(mesh, taper(onWing(at, Array.from({ length: 8 }, (_, i) => [i / 7, 1])), 0.008, 0.008), { segments: 5, material: 11 });
  }

  /* ---- the living body ---- */
  const ringed = (rows) => rows.map(([x, y, h, w]) => [x, y, 0, h, w]);

  function abdomen(mesh) {
    const path = C.resample(ringed([[-1.7, -0.06, 0.03, 0.04], [-1.52, -0.09, 0.3, 0.42], [-1.12, -0.1, 0.46, 0.66], [-0.6, -0.09, 0.54, 0.74], [-0.05, -0.07, 0.52, 0.7], [0.3, -0.02, 0.42, 0.56]]), 44);
    /* each segment stands a step proud of the one behind, so the plates are ruled apart */
    for (const q of path) { const k = 1 + 0.07 * ((q[0] * 3.4 + 10) % 1); q[3] *= k; q[4] *= k; }
    C.loft(mesh, path, { segments: 24, material: 40 });
    /* the underside of the thorax, where the legs root */
    C.tube(mesh, ringed([[-0.2, -0.22, 0.03, 0.05], [0.05, -0.22, 0.3, 0.52], [0.55, -0.2, 0.32, 0.5], [0.95, -0.14, 0.22, 0.34], [1.15, -0.08, 0.02, 0.03]]), 16, { segments: 18, material: 40 });
  }

  function pronotum(mesh) {
    const from = mesh.v.length / 10;
    tube(mesh, ringed([[0.17, 0.12, 0.02, 0.03], [0.26, 0.17, 0.5, 0.72], [0.5, 0.21, 0.58, 0.76], [0.8, 0.17, 0.49, 0.6], [1.02, 0.11, 0.35, 0.43], [1.2, 0.06, 0.2, 0.27], [1.25, 0.05, 0.02, 0.03]]), 30, 40);
    /* v runs round from the back: the white margin and two broken white lines of the species */
    C.paint(mesh, from, C.TWO_TONE, (x, y, z, u, v, circ) => {
      const off = Math.min(v, 1 - v);
      const white = (off > 0.2 && off < 0.265) || (off > 0.065 && off < 0.11 && x < 0.95) || (off < 0.016 && x > 0.66);
      return [x, v * circ, white ? 1 : off > 0.33 ? 0 : -0.9];
    });
    /* the little triangle between the shoulders */
    C.blob(mesh, [0.24, 0.6, 0], [1, 0.25, 0], 0.17, 0.07, 0.14, 8, 10);
  }

  const EYE = [1.4, 0.015, 0.245], EYE_r = 0.078;
  /* [x, y, z, half height, half width] down the head, and along the ledge over each eye. The near one juts out past
     the eye and hoods it; the far one stays inside the head's outline, or it shows as a knob on top */
  const HEAD = [[1.1, 0.06, 0.2, 0.26], [1.3, 0.05, 0.22, 0.27], [1.48, 0.0, 0.17, 0.23], [1.66, -0.04, 0.085, 0.19], [1.76, -0.05, 0.015, 0.13]];
  const BROW = [[1.57, 0.05, 0.2, 0.012, 0.02], [1.49, 0.098, 0.3, 0.034, 0.07], [1.35, 0.102, 0.31, 0.034, 0.076], [1.21, 0.08, 0.25, 0.012, 0.02]];
  const FAR_BROW = [[1.57, 0.04, 0.18, 0.008, 0.012], [1.48, 0.085, 0.22, 0.016, 0.025], [1.34, 0.09, 0.22, 0.016, 0.025], [1.2, 0.06, 0.2, 0.008, 0.012]];
  const SNOUT = [1.74, -0.05, 0], CROWN = [1.36, 0.3, 0];
  const sides = (q) => [-1, 1].map((side) => [q[0], q[1], q[2] * side]);
  function head(mesh) {
    const from = mesh.v.length / 10;
    tube(mesh, ringed(HEAD), 28, 28);
    /* grey and black as the pronotum is, one pale line down the middle, and the socket in shadow */
    C.paint(mesh, from, C.TWO_TONE, (x, y, z, u, v, circ) => {
      const off = Math.min(v, 1 - v), socket = Math.hypot(x - EYE[0], y - EYE[1], Math.abs(z) - EYE[2]) < 0.14;
      return [x, v * circ, socket ? -0.9 : off < 0.035 ? 1 : off > 0.2 ? 0 : -0.9];
    });
    C.sculpt(mesh, from, sides(EYE).map((at) => ({ at, r: 0.2, push: -0.06 })));
    /* the horn: a flat blade off the front of the head, turned up, ending in a fork */
    const horn = mesh.v.length / 10;
    const blade = (points, rings) => {
      const at = mesh.v.length / 10;
      tube(mesh, points, rings, 12);
      C.paint(mesh, at, C.TWO_TONE, (x, y, z, u, v, circ) => [x, v * circ, x > 2.0 || y > 0.3 ? 0 : -0.9]);
    };
    blade([[1.62, 0.02, 0, 0.075, 0.12], [1.9, 0.08, 0, 0.065, 0.08], [2.12, 0.22, 0, 0.065, 0.085], [2.22, 0.36, 0, 0.06, 0.1]], 16);
    blade([[2.18, 0.31, -0.03, 0.05, 0.05], [2.2, 0.55, -0.2, 0.04, 0.04], [2.14, 0.8, -0.34, 0.006, 0.006]], 10);
    blade([[2.18, 0.31, 0.03, 0.05, 0.05], [2.4, 0.42, 0.2, 0.04, 0.04], [2.6, 0.62, 0.3, 0.006, 0.006]], 10);
    C.headgear(mesh, horn);
    for (const side of [-1, 1]) {
      const m = ([x, y, z]) => [x, y, z * side];
      /* a small dark compound eye sunk in a shaded socket, a rim of skin under it and the ledge of the head over it */
      C.blob(mesh, m(EYE), [0.4, 0, side], 0.066, EYE_r, 0.09, 8, 14);
      C.blob(mesh, m([EYE[0] + 0.032, EYE[1] - 0.006, EYE[2] + 0.078]), [0, 0, side], 0.003, 0.011, 0.014, 9, 5);
      const ledge = side > 0 ? BROW : FAR_BROW;
      const brow = mesh.v.length / 10;
      tube(mesh, ledge.map(([x, y, z, ry, rx]) => [...m([x, y, z]), ry, rx]), 14, 12);
      /* hatched as the head is, with a hard black line along its lower edge: an overhang */
      C.paint(mesh, brow, C.TWO_TONE, (x, y, z, u, v, circ) => [u, v * circ, -0.9]);
      /* the edge of the socket, under and behind the eye */
      wire(mesh, Array.from({ length: 7 }, (_, i) => { const a = (165 + i * 30) * RAD; return m([EYE[0] + 0.108 * Math.cos(a), EYE[1] + 0.098 * Math.sin(a), EYE[2] + 0.04]); }), 0.007, 6, 10);
      wire(mesh, ledge.map(([x, y, z, ry, rx]) => m([x, y - ry * 0.75, z + rx * 0.65])), 0.018, 6, 12);
    }
    C.mark(mesh, { centre: [1.32, 0.04, 0], crown: CROWN, snout: SNOUT, eyeL: [EYE[0], EYE[1], -EYE[2]], eyeR: EYE });
  }
  /* the living antennae: an elbowed stalk and a club of three leaves that fan open and shut */
  function antennae(mesh, t_s) {
    for (const side of [-1, 1]) {
      const m = ([x, y, z]) => [x, y, z * side];
      const fan = 0.34 + 0.22 * Math.sin(t_s * 2.1 + side);
      const sway = 0.035 * Math.sin(t_s * 1.4 + 2 * side);
      const elbow = m([1.7, -0.1 + sway, 0.38]), tip = m([1.9, -0.17 + sway, 0.46]);
      wire(mesh, [m([1.54, -0.05, 0.19]), m([1.62, -0.09, 0.29]), elbow], 0.017, 8, 8);
      wire(mesh, [elbow, m([1.82, -0.12 + sway, 0.44]), tip], 0.012, 8, 8);
      for (const k of [-1, 0, 1]) {
        const dir = norm([0.85, -0.2 + k * fan, side * 0.3]);
        C.blob(mesh, add(tip, scale(dir, 0.065)), dir, 0.07, 0.01, 0.026, 8, 8);
      }
    }
  }

  /* ---- the backpack: a board on two posts over a wax pad, a cell under it, a lamp, a whip and two fine wires ---- */
  const DECK_y = 1.06, LAMP_in_body = [0.02, 1.15, 0.22];
  function backpack(mesh) {
    const b = (at, size, material) => C.box(mesh, { at, size, material });
    for (const x of [0.12, 0.82]) {
      /* wax: what joins the two, standing proud of the shell so a line is ruled round it */
      C.blob(mesh, [x, 0.77 - 0.05 * (x > 0.5), 0], [0, 1, 0], 0.06, 0.15, 0.2, 9, 12);
      b([x, 0.9, 0], [0.085, 0.3, 0.3]);
    }
    const cell = mesh.v.length / 10;
    C.lathe(mesh, [[0, -0.27], [0.1, -0.27, 1], [0.13, -0.24, 1], [0.13, 0.24, 1], [0.1, 0.27, 1], [0, 0.27]], { at: [0.47, 0.9, 0], axis: 'z', segments: 18 });
    /* straight strokes across its ends: ringed ones read as a loudspeaker */
    for (let i = cell * 10; i < mesh.v.length; i += 10) if (Math.abs(mesh.v[i + 5]) > 0.9) { mesh.v[i + 6] = mesh.v[i] - 0.47; mesh.v[i + 7] = mesh.v[i + 1] - 0.9; }
    b([0.47, DECK_y, 0], [1.06, 0.06, 0.62]);
    b([0.6, DECK_y + 0.075, -0.03], [0.3, 0.09, 0.28], 8);
    b([0.27, DECK_y + 0.06, -0.12], [0.16, 0.06, 0.18]);
    b([0.27, DECK_y + 0.07, 0.17], [0.11, 0.08, 0.09]);
    /* pins and ruled traces */
    for (let k = 0; k < 6; k++) for (const z of [-0.195, 0.135]) b([0.49 + k * 0.044, DECK_y + 0.042, z], [0.018, 0.02, 0.05], 9);
    for (const [z, x0, x1] of [[0.245, 0.34, 0.92], [0.19, 0.5, 0.85], [-0.255, 0.03, 0.55]]) b([(x0 + x1) / 2, DECK_y + 0.034, z], [x1 - x0, 0.008, 0.016], 11);
    C.lathe(mesh, [[0, 0], [0.075, 0, 1], [0.075, 0.06, 1], [0, 0.06]], { at: [0.02, DECK_y + 0.03, 0.22], segments: 14 });
    C.lathe(mesh, [[0, 0], [0.05, 0, 1], [0.05, 0.1, 1], [0, 0.1]], { at: [0.86, DECK_y + 0.03, -0.16], segments: 10 });
    /* into the thorax behind each wing's root, where the steering muscle is */
    for (const side of [-1, 1]) {
      const end = [0.5, 0.42, side * 0.71];
      wire(mesh, [[0.3, DECK_y, side * 0.3], [0.36, 1.0, side * 0.55], [0.46, 0.72, side * 0.72], end], 0.014, 11, 18);
      C.blob(mesh, end, [0, 0, 1], 0.05, 0.07, 0.07, 9, 10);
    }
  }

  function lampAndWhip(mesh, now, lit) {
    C.blob(mesh, LAMP_in_body, [0, 1, 0], 0.05, 0.062, 0.062, lit ? 5 : 9, 10);
    const sway = 0.06 * Math.sin(now.t_s * 1.7) + (now.flight_s === null ? 0 : 0.07 * Math.sin(TAU * now.t_s * 3));
    const tip = [1.72 + sway, 2.38, -0.2];
    wire(mesh, [[0.86, DECK_y + 0.12, -0.16], [0.9, 1.62, -0.17], [1.2 + sway * 0.4, 2.1, -0.19], tip], 0.018, 11, 22);
    C.blob(mesh, tip, [1, 1, 0], 0.055, 0.05, 0.05, 8, 8);
  }

  function leg(mesh, l) {
    const r = (q, s) => [...q, s, s], from = mesh.v.length / 10;
    tube(mesh, [r(l.hip, 0.11), r(mix(l.hip, l.knee, 0.4), 0.14), r(mix(l.hip, l.knee, 0.82), 0.095), r(l.knee, 0.062)], 12, 10);
    tube(mesh, [r(l.knee, 0.062), r(mix(l.knee, l.ankle, 0.45), 0.05), r(mix(l.knee, l.ankle, 0.93), 0.074), r(l.ankle, 0.045)], 12, 9);
    C.paint(mesh, from, C.TWO_TONE, (x, y, z, u, v, circ) => [u, v * circ, -0.85]);
    /* teeth down the outer edge of the shin: strong on the forelegs, spurs on the rest */
    const out = norm([0.2, 0.55, l.side]);
    for (const [k, long] of l.name === 'fore' ? [[0.38, 0.12], [0.62, 0.17], [0.88, 0.2]] : [[0.93, 0.13]]) {
      const root = mix(l.knee, l.ankle, k), point = add(root, add(scale(out, long), scale(norm(sub(l.ankle, l.knee)), long * 0.6)));
      tube(mesh, [r(root, 0.04), r(point, 0.003)], 3, 6, 8);
    }
    /* the foot: five short joints, each swelling toward its end, and two hooked claws */
    const bow = (k) => add(mix(l.ankle, l.tip, k), [0, 0.07 * Math.sin(Math.PI * k), 0]);
    for (let k = 0; k < 5; k++) tube(mesh, [r(bow(k / 5), 0.022), r(bow((k + 0.72) / 5), 0.04), r(bow((k + 1) / 5), 0.018)], 5, 7, 8);
    const way = norm(sub(l.tip, l.ankle)), across = norm(cross(way, [0, 1, 0]));
    for (const s of [-1, 1]) {
      const mid = add(l.tip, add(scale(way, 0.1), add(scale(across, s * 0.07), [0, 0.055, 0])));
      const end = add(l.tip, add(scale(way, 0.14), add(scale(across, s * 0.11), [0, -0.035, 0])));
      tube(mesh, [r(l.tip, 0.022), r(mid, 0.015), r(end, 0.002)], 7, 5, 8);
    }
  }

  /* what it stands on: a short round bough, bark grain and furrows following it */
  function twig(mesh) {
    const from = mesh.v.length / 10, top = PERCH_y - 0.02;
    const lumpAt = (x) => 1 + 0.05 * Math.sin(x * 4.1) + 0.04 * Math.sin(x * 9.3 + 1);
    const axis = (x) => top - BOUGH.ry + 0.015 * Math.sin(x * 2);
    const path = Array.from({ length: 40 }, (_, i) => {
      const x = -2.4 + i * 0.12, k = lumpAt(x) * (i === 0 || i === 39 ? 0.7 : 1);
      return [x, axis(x), 0, BOUGH.ry * k, BOUGH.rz * k];
    });
    C.loft(mesh, path, { segments: 22, material: C.TWO_TONE });
    C.paint(mesh, from, C.TWO_TONE, (x, y, z, u, v) => [x, 0.45 * Math.acos(Math.cos(v * TAU)) + 0.03 * Math.sin(x * 2.3 + v * 19), -1]);
    /* [degrees round from the top, from x, to x]: broken furrows that wander round the curve of it */
    for (const [deg, x0, x1] of [[-30, -1.9, -0.2], [-8, -0.6, 1.9], [20, -2.1, -0.9], [38, 0.3, 1.7], [68, -1.2, 0.5], [92, 0.6, 2.0], [105, -1.9, -0.5]]) {
      wire(mesh, Array.from({ length: 8 }, (_, i) => {
        const x = lerp(x0, x1, i / 7), a = (deg + 7 * Math.sin(x * 4.7 + deg)) * RAD, k = lumpAt(x) * 1.005;
        return [x, axis(x) + BOUGH.ry * k * Math.cos(a), BOUGH.rz * k * Math.sin(a)];
      }), 0.011, 8, 16);
    }
    const shoot = mesh.v.length / 10;
    tube(mesh, [[-1.3, top - 0.4, 0.3, 0.09, 0.09], [-1.65, top - 0.72, 0.62, 0.06, 0.06], [-2.0, top - 0.8, 0.8, 0.035, 0.035]], 8, 10);
    C.paint(mesh, shoot, C.TWO_TONE, (x, y, z, u, v, circ) => [u, v * circ, -1]);
    C.blob(mesh, [-2.03, top - 0.8, 0.81], [-1, -0.15, 0.5], 0.09, 0.05, 0.05, 8, 8);
  }

  /* place() over every body vertex, in plain numbers: thousands of short-lived arrays cost more than the maths */
  function move(mesh, from, p) {
    if (!(p.bank_deg || p.pitch_deg || p.yaw_deg || p.rise || p.ahead)) return;
    const [ex, ey, ez] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => turn(p, axis)), v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) for (let at = i; at < i + 6; at += 3) {
      const x = v[at], y = v[at + 1], z = v[at + 2];
      v[at] = x * ex[0] + y * ey[0] + z * ez[0] + (at === i ? p.ahead : 0);
      v[at + 1] = x * ex[1] + y * ey[1] + z * ez[1] + (at === i ? p.rise : 0);
      v[at + 2] = x * ex[2] + y * ey[2] + z * ez[2];
    }
  }

  const built = (make) => { const m = C.createMesh(); make(m); return m; };
  let fixed = null;
  /* a planted leg is the same every time it stands */
  const planted = new Map();
  function parts() {
    return fixed ??= {
      bough: built(twig),
      body: built((m) => { abdomen(m); pronotum(m); head(m); backpack(m); }),
      cases: [-1, 1].map((side) => built((m) => wingCase(m, side))),
    };
  }

  function model(mesh, now) {
    const p = pose(now), st = strokes(now), still = parts();
    const lit = p.steer > 0.5 || (now.t_s % 2) < 0.16;
    C.append(mesh, still.bough);
    const from = mesh.v.length / 10;
    C.append(mesh, still.body);
    for (const [k, side] of [-1, 1].entries()) {
      const at = mesh.v.length, o = side > 0 ? p.open.right : p.open.left;
      C.append(mesh, still.cases[k]);
      if (!o) continue;
      const v = mesh.v;
      for (let i = at; i < v.length; i += 10) {
        const q = swung(side, o, [v[i], v[i + 1], v[i + 2]]), n = lifted(side, o, [v[i + 3], v[i + 4], v[i + 5]]);
        for (let j = 0; j < 3; j++) { v[i + j] = q[j]; v[i + 3 + j] = n[j]; }
      }
    }
    antennae(mesh, now.t_s);
    lampAndWhip(mesh, now, lit);
    /* the view direction as the body sees it, so a sheet's lit face is the one seen */
    const toCam = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => dot(turn(p, axis), TO_CAM));
    if (p.unfold > 0.02) for (const side of [-1, 1]) hindWing(mesh, side, p.unfold, now, st, toCam);
    move(mesh, from, p);
    for (const l of legs(now)) {
      if (!l.planted) { leg(mesh, l); continue; }
      const key = `${l.name}${l.side}`;
      if (!planted.has(key)) planted.set(key, built((m) => leg(m, l)));
      C.append(mesh, planted.get(key));
    }
    return mesh;
  }

  const SLOWED = `wings drawn slowed, at ${BEAT_drawn_Hz} beats a second`;
  function describe(now) {
    const p = pose(now);
    if (now.flight_s === null) return `Flower beetle waiting on a bough, a radio backpack on its back. In flight, ${SLOWED}.`;
    if (p.steer > 0.5) return `Beetle banking right in flight, radio backpack stimulating its right steering muscle; ${SLOWED}.`;
    const doing = p.t < 0.7 ? 'lifting its wing cases and unfolding its wings' : p.t < 1.25 ? 'taking off' : p.t < 2.9 ? 'coming back down to the bough' : 'folding its wings away';
    return `Beetle ${doing}; ${SLOWED}.`;
  }

  const LAMP = place(pose(rest()), LAMP_in_body);
  C.courierBeetle = { BEETLE, BEAT_drawn_Hz, FLIGHT_s, PERCH_y, STILL, LAMP, rest, advance, pose, strokes, place, legs, view, model, describe,
    EYE, EYE_r, BROW,
    boughTop, BOUGH, HEAD, FAR_BROW,
    CREASE, caseAt, wingAt: (side, f, c, now) => wingAt(side, f, c, pose(now).unfold, now, strokes(now)), costa };
  if (!C.AtelierCreature) return;

  class CourierBeetle extends C.AtelierCreature {
    get animal() { return 'Courier beetle'; }
    get action() { return 'Take off and turn'; }
    get view() { return view(this.now ?? rest()); }
    reset() { this.now = rest(); this.pressed_s = 0; }
    pose() { this.now = { ...STILL }; }
    /* the still is mid lift-off, so leaving it puts the beetle back on the bough. Done here, not in step(), so a
       paused beetle is back too; a pointer already resting on it is not a new visit */
    refresh() {
      if (this.now.still) this.now = { ...rest(), attended: this.held };
      super.refresh();
    }
    step(dt_s, held) {
      /* a press raises burst_s again, so the button works while it still has focus */
      const pressed = this.burst_s > this.pressed_s;
      this.pressed_s = this.burst_s;
      this.now = advance(this.now, dt_s, held, pressed);
    }
    build(mesh) { model(mesh, this.now); return {}; }
    describe() { return describe(this.now); }
  }
  C.AtelierCreature.define('courier-beetle', CourierBeetle);
})();
