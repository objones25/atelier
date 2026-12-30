/* <fleet-submarine>: a US Balao-class fleet submarine of the Second World War, diving and surfacing in a side section
   of the sea. Needs atelier.js, then creature-geom.js, machine-geom.js, vehicle-geom.js and creature-base.js from
   ../../../creatures/assets/. Lines and fittings are estimated from the Booklet of General Plans of USS Sand Lance
   SS-381, https://legacy.maritime.org/doc/plans/ss381.pdf, which has no body plan: the section shape is a design
   value. Dive order: https://web.archive.org/web/2022id_/https://maritime.org/doc/fleetsub/chap18.htm
   Metres; x forward from mid length, y up from the surfaced waterline, +z starboard, which faces the viewer. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const PALE = 9, DARK = 8, INK = 11, ACCENT = 4, RUBBER = 27;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const toward_value = (now, goal, by) => now + clamp(goal - now, -by, by);
  const nb = (n, unit) => `${n}\u00a0${unit}`;

  /* ---- values ---- */

  const DRAUGHT_m = 4.65, PERISCOPE_m = 19, TEST_m = 120, VENT_SHUT_m = 13.72, BLOW_SHORT_m = 4.6;
  const TIME_x = 4;                 /* her mechanism runs this much faster than life */
  const DOWN_deg = 7, UP_deg = 5, PLANE_deg = 27;
  const RPM_FULL = 280, KNOTS_FULL = 21, BLADES = 4;
  const KNOTS = { cruise: 15, leaving: 9, changing: 6, dived: 3 };
  const COMPRESS = 0.267;           /* below periscope depth a metre of water is drawn as this many */
  const drawnKeel = (k) => -(Math.min(k, PERISCOPE_m) + Math.max(0, k - PERISCOPE_m) * COMPRESS);
  const shownRpm = (rpm) => 60 * C.displayRate(rpm / 60, BLADES);

  const VIEW = { yaw: 24, pitch: 14, at: [0, -18, 0], span: [112, 71], radius: 60, ground: false };
  const WHITE_LINE_x = [2, 3.4]; /* packing of her strokes in white line: full drawing, small plate */
  const COARSE_m = 0.2;             /* a pixel wider than this (a phone) takes fewer, bolder lines */
  const SCALE_x = -50.5;            /* the depth scale, in metres right of the middle of the picture */
  const LABELS = [[0, '0\u00a0m'], [PERISCOPE_m, '19'], [60, '60'], [TEST_m, '120']];
  const TOWARD = [Math.sin(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD), Math.sin(VIEW.pitch * RAD), Math.cos(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD)];
  const RIGHT = [Math.cos(VIEW.yaw * RAD), 0, -Math.sin(VIEW.yaw * RAD)];
  const UP = [TOWARD[1] * RIGHT[2] - TOWARD[2] * RIGHT[1], TOWARD[2] * RIGHT[0] - TOWARD[0] * RIGHT[2], TOWARD[0] * RIGHT[1] - TOWARD[1] * RIGHT[0]];
  /* the point `sx` right and `sy` up of the middle of the picture, `back` metres behind it */
  const onScreen = (sx, sy, back = 0) => [0, 1, 2].map((j) => VIEW.at[j] + RIGHT[j] * sx + UP[j] * sy - TOWARD[j] * back);
  /* a camera turned and raised would tilt her length on the picture: shear it back, so level water stays level */
  const LEVEL = Math.sin(VIEW.yaw * RAD) * Math.tan(VIEW.pitch * RAD);
  function shear(mesh) {
    for (let i = 0; i < mesh.v.length; i += 10) mesh.v[i + 1] += mesh.v[i] * LEVEL;
    return mesh;
  }
  const noise = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
  /* how high on the picture the point (0, y, 0) falls */
  const screenY = (y) => (y - VIEW.at[1]) * UP[1] - VIEW.at[0] * UP[0] - VIEW.at[2] * UP[2];

  /* ---- hull: x, keel, deck, half-breadth, half-breadth of the casing deck (plates 4 and 5) ---- */

  const STATIONS = [
    [-47.5, 0.2, 0.8, 0.12, 0.05], [-46.6, -0.45, 1.85, 0.45, 0.2], [-45.7, -0.87, 2.05, 0.73, 0.35],
    [-41.1, -2.09, 2.2, 1.46, 0.7], [-35.1, -2.7, 2.65, 2.1, 1.34], [-27.4, -4.04, 2.42, 2.8, 1.5],
    [-18.3, -4.65, 2.42, 3.51, 1.71], [-9.1, -4.65, 2.42, 4.02, 2.16], [0, -4.65, 2.42, 4.155, 2.16],
    [9.1, -4.65, 2.64, 3.93, 2.47], [18.3, -4.65, 2.64, 3.35, 2.56], [27.4, -4.56, 3.03, 2.53, 1.8],
    [35.1, -4.04, 3.12, 1.98, 1.46], [41.1, -3.52, 3.31, 1.31, 0.85], [43.5, -2.4, 3.37, 0.95, 0.55],
    [45.7, -0.2, 3.43, 0.58, 0.3], [46.6, 1.6, 3.48, 0.35, 0.18], [47.5, 3.3, 3.55, 0.06, 0.04],
  ];
  /* a section: a round saddle tank, widest low down, and a narrow casing with a flat deck over it (design) */
  function section([, keel, deck, b, db]) {
    const h = deck - keel, ym = Math.min(Math.max(-1.5, keel + 0.3 * h), keel + 0.55 * h);
    const yj = Math.min(Math.max(0.6, ym + 0.15 * h), keel + 0.85 * h), casing = Math.min(b, db + 0.22);
    return [[keel, 0], [lerp(keel, ym, 0.13), 0.52 * b], [lerp(keel, ym, 0.5), 0.9 * b], [ym, b], [lerp(ym, yj, 0.6), lerp(b, casing, 0.3)],
      [yj, casing, true], [deck - 0.05 * h, db + 0.03], [deck, db, true]];
  }
  /* the station table read between its rows */
  function at(x) {
    let i = 1;
    while (i < STATIONS.length - 1 && STATIONS[i][0] < x) i++;
    const a = STATIONS[i - 1], b = STATIONS[i], t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
    return a.map((n, j) => lerp(n, b[j], t));
  }
  function halfAt(x, y) {
    const s = section(at(x));
    let i = 1;
    while (i < s.length - 1 && s[i][0] < y) i++;
    return lerp(s[i - 1][1], s[i][1], clamp((y - s[i - 1][0]) / (s[i][0] - s[i - 1][0]), 0, 1));
  }
  const deckAt = (x) => at(x)[2];

  /* ---- fittings ---- */

  const bar = (mesh, p, q, r, material) => C.bar(mesh, p, q, r, material);
  const slab = (mesh, outline, width, axis = 'z', at_ = [0, 0, 0]) => C.prism(mesh, outline, width, { at: at_, axis, smooth_deg: 35 });

  /* a flat line turned to the viewer: a sixth of the vertices of C.bar, for the many thin marks on her */
  function mark(mesh, p, q, r, material) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const n = [d[1] * TOWARD[2] - d[2] * TOWARD[1], d[2] * TOWARD[0] - d[0] * TOWARD[2], d[0] * TOWARD[1] - d[1] * TOWARD[0]];
    const k = r / (Math.hypot(...n) || 1), base = mesh.v.length / 10;
    for (const [at_, side] of [[p, -1], [q, -1], [q, 1], [p, 1]]) mesh.v.push(at_[0] + n[0] * k * side, at_[1] + n[1] * k * side, at_[2] + n[2] * k * side, ...TOWARD, 0, 0, r, material);
    mesh.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  /* her plating in panels, each with its own strokes: the dark lower hull along her length, a bare band on the
     shoulder of the saddle tank, the tank in frames across it, the casing side wide ruled, the deck planked across */
  function buildHull(mesh, coarse, flip) {
    const lofted = C.loftHull(C.createMesh(), STATIONS.map((s) => ({ x: s[0], half: section(s) })));
    /* in white line, cream strokes at her spacing read as a striped shirt: packed this fine they shade her form */
    const wide = (coarse ? 0.55 : 1) * (flip ? WHITE_LINE_x[coarse ? 1 : 0] : 1);
    const made = new Map();
    for (let t = 0; t < lofted.i.length; t += 3) {
      const corners = [0, 1, 2].map((k) => lofted.i[t + k] * 10);
      const mean = (j) => (lofted.v[corners[0] + j] + lofted.v[corners[1] + j] + lofted.v[corners[2] + j]) / 3;
      const s = section(at(mean(0))), y = mean(1), ym = s[3][0], yj = s[5][0];
      const deck = y > yj && lofted.v[corners[0] + 4] + lofted.v[corners[1] + 4] + lofted.v[corners[2] + 4] > 2.4;
      const band = deck ? 'deck' : y > yj ? 'casing' : y > lerp(ym, yj, 0.45) && !flip ? 'bare' : y > ym ? 'tank' : 'lower';
      for (const k of corners) {
        const key = `${k} ${band}`;
        if (made.has(key)) { mesh.i.push(made.get(key)); continue; }
        made.set(key, mesh.v.length / 10);
        const v = lofted.v.slice(k, k + 10), along = v[0], round = v[7];
        v[9] = { lower: RUBBER, bare: PALE, tank: C.METAL, casing: C.METAL, deck: C.METAL }[band];
        v[7] = wide * { lower: round * 0.7, bare: round, tank: coarse || flip ? round : (along + round * 0.6) * 0.55, casing: round * 1.2, deck: along }[band];
        v[6] = (band === 'tank' && !coarse && !flip) || band === 'deck' ? round : along;
        mesh.i.push(mesh.v.length / 10);
        mesh.v.push(...v);
      }
    }
    if (coarse) return;
    /* plating breaks, unevenly spaced */
    for (const x of [-33, -23.5, -14, -2.5, 5, 16, 26.5, 36]) {
      const s = section(at(x));
      for (const side of [1, -1]) for (let i = 3; i < 5; i++) mark(mesh, [x, s[i][0], side * (s[i][1] + 0.02)], [x + 0.25, s[i + 1][0], side * (s[i + 1][1] + 0.02)], 0.035, DARK);
    }
  }
  /* torpedo tube muzzle doors, six forward and four aft (plate 3 shows them dashed, three rows forward and two aft) */
  function buildDoors(mesh, coarse) {
    if (coarse) return;
    for (const [x0, x1, y0, y1] of [[40, 43.7, -0.3, 0.4], [40, 43.3, -1.2, -0.5], [40.1, 42.4, -2.15, -1.45], [-47, -44.8, 0.7, 1.35], [-46.6, -44.8, -0.3, 0.45]]) {
      for (const side of [1, -1]) {
        const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, y, side * (halfAt(x, y) + 0.05)]);
        c.forEach((q, i) => mark(mesh, q, c[(i + 1) % 4], 0.06, DARK));
      }
    }
  }
  const FAIRWATER = [[8, 2.4], [13.7, 2.6], [13.9, 4.3], [13.5, 5.5], [12.2, 5.75], [10, 5.75], [9.5, 4.7], [8.2, 4.6]];
  const SHEARS = [[9.8, 5.7], [11.8, 5.7], [11.4, 9.77], [10, 9.77]];
  /* ink along the profile and the deck edge, which hold her shape where the water takes the outline */
  function buildEdges(mesh, coarse) {
    const bold = coarse ? 1.8 : 1;
    for (let i = 1; i < STATIONS.length; i++) {
      const a = STATIONS[i - 1], b = STATIONS[i], sa = section(a), sb = section(b);
      mark(mesh, [a[0], a[1], 0], [b[0], b[1], 0], 0.09 * bold, INK);
      for (const side of [1, -1]) {
        mark(mesh, [a[0], a[2], side * a[4]], [b[0], b[2], side * b[4]], 0.09 * bold, INK);
        if (!coarse) mark(mesh, [a[0], sa[5][0], side * sa[5][1]], [b[0], sb[5][0], side * sb[5][1]], 0.045, INK);
      }
    }
    for (const [outline, z] of [[FAIRWATER, 1.27], [SHEARS, 0.47]]) outline.forEach(([x, y], i) => {
      const [x2, y2] = outline[(i + 1) % outline.length];
      mark(mesh, [x, y, z], [x2, y2, z], 0.11 * bold, INK);
    });
    if (coarse) return;
    /* limber holes: slots that let the casing flood, doubled forward, and the domed row at the bow */
    const slots = (from, to, drop, n, seed) => {
      for (const s of C.row(n, { jitter: 0.25, seed })) {
        const x = lerp(from, to, s), y = deckAt(x) - drop;
        for (const side of [1, -1]) mark(mesh, [x - 0.26, y, side * (halfAt(x - 0.26, y) + 0.03)], [x + 0.26, y, side * (halfAt(x + 0.26, y) + 0.03)], 0.08, DARK);
      }
    };
    slots(-35, 30, 1.15, 46, 3);
    slots(17, 30, 1.6, 11, 5);
    slots(40.6, 44.9, 2.45, 8, 9);
  }

  /* the fairwater: open platforms fore and aft of the bridge, the periscope shears above it */
  function buildFairwater(mesh, coarse, flip) {
    const bold = coarse ? 1.7 : 1, gun = flip ? PALE : DARK; /* in white line a dark gun is lost in the water */
    slab(mesh, FAIRWATER, 2.5);
    slab(mesh, SHEARS, 0.9);
    /* the bridge's dark ports and the lip over them */
    for (const side of [1, -1]) {
      bar(mesh, [9.6, 4.95, side * 1.28], [13.4, 4.95, side * 1.28], 0.2 * bold, DARK);
      bar(mesh, [8.2, 4.55, side * 1.3], [13.9, 4.55, side * 1.3], 0.09 * bold, INK);
    }
    for (const y of [7.1, 8.4, 9.75]) bar(mesh, [9.5, y, 0.5], [12, y, 0.5], 0.14 * bold, DARK);
    for (const x of [9.75, 11.45]) bar(mesh, [x, 5.7, 0.5], [x < 10 ? 10.1 : 11.3, 9.75, 0.5], 0.16 * bold, DARK);
    for (const [x0, x1, half] of [[5.4, 8.6, 1.9], [13.4, 16.4, 1.6]]) {
      C.box(mesh, { at: [(x0 + x1) / 2, 4.2, 0], size: [x1 - x0, 0.34, 2 * half] });
      for (const side of [1, -1]) {
        bar(mesh, [x0, 4.05, side * half], [x1, 4.05, side * half], 0.1 * bold, DARK);
        bar(mesh, [x0, 5.35, side * half], [x1, 5.35, side * half], 0.08 * bold, INK);
        for (let i = 0; i <= 3; i += coarse ? 3 : 1) bar(mesh, [lerp(x0, x1, i / 3), 4.3, side * half], [lerp(x0, x1, i / 3), 5.35, side * half], 0.07 * bold, INK);
        bar(mesh, [(x0 + x1) / 2, deckAt((x0 + x1) / 2), side * 1.1], [(x0 + x1) / 2, 4.2, side * (half - 0.2)], 0.18, C.METAL);
      }
    }
    /* radio mast and the two 20 mm guns, one trained aft and one forward */
    C.spar(mesh, [9.1, 4.4, 0], [8.2, 12.6, 0], 0.15 * bold, 0.08 * bold);
    for (const [x, way] of [[6.3, -1], [14.7, 1]]) {
      C.spar(mesh, [x, 4.3, 0], [x, 5.45, 0], 0.34, 0.2);
      C.box(mesh, { at: [x, 5.65, 0], size: [1, 0.55, 0.6], material: gun });
      bar(mesh, [x, 5.7, 0], [x + way * 2, 5.85, 0], 0.13 * bold, gun);
    }
  }
  /* the 4 inch deck gun, forward of the fairwater */
  function buildGun(mesh, coarse, flip) {
    const bold = coarse ? 1.4 : 1, dark = flip ? PALE : DARK;
    C.lathe(mesh, [[0, 0], [1.05, 0, 1], [0.95, 0.18, 1], [0.6, 0.4, 1], [0.42, 1.05, 1], [0, 1.1]], { at: [19, 2.6, 0], segments: 14 });
    C.box(mesh, { at: [18.4, 4.05, 0], size: [2.8, 0.85, 0.9] });
    C.box(mesh, { at: [17.25, 4, 0], size: [0.5, 1.05, 1.05], material: dark });
    C.spar(mesh, [19.8, 4.05, 0], [22.6, 4.15, 0], 0.34 * bold, 0.24 * bold, dark);
    C.lathe(mesh, [[0, 0], [0.5, 0.02, 1], [0.5, 0.14, 1], [0, 0.16]], { at: [18.8, 4.05, 0.47], axis: 'z', segments: 12, material: dark });
  }
  function buildRails(mesh, pixel_m) {
    const coarse = pixel_m > COARSE_m;
    if (!coarse) for (const [from, to, n] of [[-30, 5, 9], [16.5, 33, 5]]) {
      const post = (i) => { const x = lerp(from, to, i / n); return [x, deckAt(x) + 1.05, at(x)[4] - 0.1]; };
      for (let i = 0; i <= n; i++) {
        const [x, y, z] = post(i);
        bar(mesh, [x, deckAt(x), z], [x, y, z], Math.max(0.05, pixel_m * 0.3), INK);
        if (i) C.line(mesh, post(i - 1), post(i), { r: 0.03, pixel_m: pixel_m * 0.5 });
      }
    }
    /* staffs on the stern casing, abaft the fairwater and at the bow; the radio wire sags from the mast to the
       middle one and a second runs level back to the after platform (plate 3) */
    for (const [x, y] of [[-37.8, 3.2], [-23.3, 5.6], [39.4, 4.5]]) bar(mesh, [x, deckAt(x), 0], [x, y, 0], coarse ? 0.16 : 0.08, INK);
    const wire = { r: coarse ? 0.04 : 0.025, pixel_m: pixel_m * 0.55 };
    C.line(mesh, [8.2, 11.4, 0], [-23.3, 5.6, 0], { ...wire, sag_m: 1.3 });
    if (!coarse) C.line(mesh, [-23.3, 5.6, 0], [5.4, 5.1, 0], wire);
  }
  /* ink round a flat blade's outline, so it does not melt into the hull behind it */
  const rim = (mesh, points, r) => points.forEach((p, i) => bar(mesh, p, points[(i + 1) % points.length], r, INK));
  function buildRudder(mesh) {
    const blade = [[-41.8, -1.1], [-42.6, -3.3], [-43.6, -4.1], [-45.3, -4.1], [-45.9, -3.4], [-45.9, -1.5], [-44.8, -1.1]];
    slab(mesh, blade, 0.26);
    rim(mesh, blade.map(([x, y]) => [x, y, 0.15]), 0.1);
    bar(mesh, [-44.3, -1.1, 0], [-44.3, -0.3, 0], 0.16, C.METAL);
  }
  function buildShafts(mesh) {
    for (const side of [1, -1]) {
      C.spar(mesh, [-33, -2.35, side * 1.2], [-41.6, -2.59, side * 2.15], 0.2, 0.18);
      C.spar(mesh, [-40.6, -1.3, side * 0.9], [-40.9, -2.57, side * 2.08], 0.16, 0.16);
    }
  }

  const kept = new Map();
  function once(name, build) {
    let mesh = kept.get(name);
    if (!mesh) { mesh = C.createMesh(); build(mesh); kept.set(name, mesh); }
    return mesh;
  }
  const copy = (m) => ({ v: m.v.slice(), i: m.i.slice() });
  /* a part that moves is rebuilt only when what moves it does */
  const latest = new Map();
  function memo(name, key, build) {
    let was = latest.get(name);
    if (was?.[0] !== key) { const mesh = C.createMesh(); build(mesh); latest.set(name, was = [key, mesh]); }
    return was[1];
  }
  /* one pass over the boat that parts her at the still water line. A flat cut, where C.sea's follows the waves: it
     is a third of the work, and her waterline is under the surface strokes anyway */
  function part(mesh) {
    const v = mesh.v;
    let dry = false;
    for (let j = 1; j < v.length && !dry; j += 10) dry = v[j] >= 0;
    if (!dry) return [{ v: [], i: [] }, mesh]; /* right under, as she is for most of her time there */
    const halves = [0, 1].map(() => ({ v: [], i: [], map: new Int32Array(v.length / 10).fill(-1) }));
    const own = (h, k) => {
      if (h.map[k] < 0) {
        h.map[k] = h.v.length / 10;
        const j = k * 10; /* one push of ten: a loop of pushes was the frame's largest cost */
        h.v.push(v[j], v[j + 1], v[j + 2], v[j + 3], v[j + 4], v[j + 5], v[j + 6], v[j + 7], v[j + 8], v[j + 9]);
      }
      return h.map[k];
    };
    for (let t = 0; t < mesh.i.length; t += 3) {
      const tri = [mesh.i[t], mesh.i[t + 1], mesh.i[t + 2]], y = tri.map((k) => v[k * 10 + 1]);
      if (y[0] >= 0 && y[1] >= 0 && y[2] >= 0) { const h = halves[0]; h.i.push(own(h, tri[0]), own(h, tri[1]), own(h, tri[2])); continue; }
      if (y[0] < 0 && y[1] < 0 && y[2] < 0) { const h = halves[1]; h.i.push(own(h, tri[0]), own(h, tri[1]), own(h, tri[2])); continue; }
      for (const [n, h] of halves.entries()) {
        const inside = (e) => (n === 0 ? y[e] >= 0 : y[e] < 0), poly = [];
        for (let e = 0; e < 3; e++) {
          const next = (e + 1) % 3;
          if (inside(e)) poly.push(own(h, tri[e]));
          if (inside(e) !== inside(next)) {
            const a = tri[e] * 10, b = tri[next] * 10, f = y[e] / (y[e] - y[next]);
            poly.push(h.v.length / 10);
            for (let j = 0; j < 10; j++) h.v.push(j === 9 ? v[a + j] : v[a + j] + (v[b + j] - v[a + j]) * f);
          }
        }
        for (let k = 2; k < poly.length; k++) h.i.push(poly[0], poly[k - 1], poly[k]);
      }
    }
    return halves.map((h) => ({ v: h.v, i: h.i }));
  }
  /* C.append copies the whole target each call, which a frame of many parts cannot afford: join them in one go */
  function glue(meshes) {
    const i = [];
    let base = 0;
    for (const m of meshes) { for (const n of m.i) i.push(n + base); base += m.v.length / 10; }
    return { v: [].concat(...meshes.map((m) => m.v)), i };
  }

  /* the boat in her own frame, level and at surfaced height */
  function boat(state, pixel_m = 0.11, flip = 0) {
    const coarse = pixel_m > COARSE_m ? 1 : 0;
    const periscopes = memo('periscopes', `${state.scope1} ${state.scope2} ${pixel_m}`, (mesh) => {
      for (const [x, up] of [[10.2, state.scope1], [11, state.scope2]]) {
        const top = lerp(10.2, 15.7, up), r = Math.max(0.24, pixel_m * 1.3);
        C.spar(mesh, [x, 9.5, 0], [x, top - 1.6, 0], r, r * 0.9);
        C.spar(mesh, [x, top - 1.6, 0], [x, top - 0.35, 0], r * 0.65, r * 0.65);
        C.spar(mesh, [x, top - 0.35, 0], [x + 0.12, top, 0], r * 0.95, r * 0.8, DARK);
      }
    });
    const bowPlanes = memo('bowPlanes', `${state.bow_deg} ${state.rig} ${coarse}`, (mesh) => {
      for (const side of [1, -1]) {
        const root = halfAt(34.4, 0.9) + 0.12, from = mesh.v.length / 10;
        const bow = [[33.1, side * root], [35.7, side * root], [35.3, side * 4.0], [33.6, side * 4.0]];
        slab(mesh, bow, 0.2, 'y', [0, 0.9, 0]);
        rim(mesh, bow.map(([x, z]) => [x, 0.9, z]), coarse ? 0.18 : 0.1);
        /* tilted about its own axis (+ leading edge down), then folded up against the casing as it rigs in */
        C.turn(mesh, [34.4, 0.9, 0], [0, 0, 1], -state.bow_deg, from);
        C.turn(mesh, [34.4, 0.9, side * root], [1, 0, 0], -side * 90 * (1 - state.rig), from);
      }
    });
    const sternPlanes = memo('sternPlanes', `${state.stern_deg} ${coarse}`, (mesh) => {
      for (const side of [1, -1]) {
        const aft = [[-44.8, side * 0.1], [-42.1, side * 0.1], [-42.6, side * 3.3], [-44.4, side * 3.3]];
        slab(mesh, aft, 0.2, 'y', [0, -2.2, 0]);
        rim(mesh, aft.map(([x, z]) => [x, -2.2, z]), coarse ? 0.16 : 0.09);
      }
      C.turn(mesh, [-43.2, -2.2, 0], [0, 0, 1], -state.stern_deg);
    });
    const screws = C.createMesh();
    for (const side of [1, -1]) {
      C.propeller(screws, { at: [-41.8, -2.59, side * 2.15], axis: [1, 0, 0], n: BLADES, d: 2.4, chord: 0.6, rps: side, t_s: state.turns });
      C.spar(screws, [-41.4, -2.58, side * 2.13], [-42.3, -2.6, side * 2.17], 0.28, 0.1);
    }
    return {
      hull: once(`hull${coarse}${flip}`, (m) => buildHull(m, coarse, flip)), edges: once(`edges${coarse}`, (m) => buildEdges(m, coarse)),
      doors: once(`doors${coarse}`, (m) => buildDoors(m, coarse)), fairwater: once(`fairwater${coarse}${flip}`, (m) => buildFairwater(m, coarse, flip)),
      gun: once(`gun${coarse}${flip}`, (m) => buildGun(m, coarse, flip)), rails: once(`rails${Math.round(pixel_m * 100)}`, (m) => buildRails(m, pixel_m)),
      rudder: once('rudder', buildRudder), shafts: once('shafts', buildShafts), periscopes, bowPlanes, sternPlanes, screws,
    };
  }

  /* ---- what she does ---- */

  function depthOf(raw) {
    if (raw === null || raw === undefined) return 0;
    const n = Number(raw);
    if (!(String(raw).trim() !== '' && n >= 0 && n <= TEST_m)) throw new RangeError(`<fleet-submarine> depth: "${raw}" is not a number of metres from 0 to ${TEST_m}`);
    return n;
  }
  const orderOf = (depth) => Math.max(DRAUGHT_m, depth);
  const onSurface = (s) => s.order_m <= DRAUGHT_m;

  function rest(depth = 0) {
    const k = orderOf(depth), up = k <= DRAUGHT_m;
    return {
      t: 0, order_m: k, keel_m: k, pitch_deg: 0, drill: null, vents: 0, rig: up ? 0 : 1, ballast: up ? 0 : 1, heavy: up ? 1 : 0, bow_deg: 0, stern_deg: 0,
      speed_kn: up ? KNOTS.cruise : KNOTS.dived, rpm: RPM_FULL * (up ? KNOTS.cruise : KNOTS.dived) / KNOTS_FULL,
      turns: 0, run: 0, air: 0, scope1: k <= 21.5 ? 1 : 0, scope2: up ? 1 : 0,
    };
  }
  /* reduced motion: a set depth shown level; with none, mid-dive with the decks awash */
  const still = (depth = 0, set = depth > DRAUGHT_m) => (set ? { ...rest(depth), turns: 0.04 } : {
    ...rest(), t: 3.1, order_m: PERISCOPE_m, keel_m: 7.8, pitch_deg: -5, vents: 1, rig: 1, ballast: 0.7, bow_deg: 20, stern_deg: -6,
    speed_kn: KNOTS.leaving, rpm: RPM_FULL * KNOTS.leaving / KNOTS_FULL, air: 1, scope2: 0, turns: 0.04,
  });

  /* one step of her own time, h seconds: the order of the manual's dive, then the planes and ballast move her */
  function mechanism(s, h) {
    const err = s.order_m - s.keel_m, surface = onSurface(s), diving = err > 0.25, surfacing = err < -0.25;
    s.vents = toward_value(s.vents, diving && s.keel_m < VENT_SHUT_m ? 1 : 0, h / 2);
    s.rig = toward_value(s.rig, surface ? 0 : 1, h / 5);
    if (s.vents > 0.5) s.ballast = Math.min(1, s.ballast + h / 10);
    else if (surface) s.ballast = Math.max(0, s.ballast - h / 18);
    /* the negative tank makes her heavy; it is blown short of the ordered depth */
    s.heavy = surface && !surfacing ? 1 : toward_value(s.heavy, diving && err > BLOW_SHORT_m ? 1 : 0, h / 2);
    s.air = Math.max(s.vents, s.air - h / 8);

    const ready = s.rig > 0.98;
    const want_deg = diving ? (ready ? -DOWN_deg * clamp(err / 9, 0, 1) : 0) : surfacing ? UP_deg * clamp(-err / 9, 0, 1) : 0;
    s.stern_deg = toward_value(s.stern_deg, clamp(4 * (want_deg - s.pitch_deg), -PLANE_deg, PLANE_deg), 12 * h);
    const bow = surface && surfacing ? 10 : diving && ready ? 25 * clamp(err / 8, 0, 1) : 0;
    s.bow_deg = toward_value(s.bow_deg, bow, 8 * h);

    const goal = surface && s.keel_m < 8 ? KNOTS.cruise : diving && s.keel_m < VENT_SHUT_m ? KNOTS.leaving : diving || surfacing ? KNOTS.changing : KNOTS.dived;
    s.speed_kn = toward_value(s.speed_kn, goal, 0.8 * h);
    const U = s.speed_kn * 0.5144;
    s.pitch_deg = clamp(s.pitch_deg + 0.03 * U * s.stern_deg * h, -DOWN_deg, UP_deg);
    const heavy_ms = diving ? 0.25 * s.ballast * s.heavy : surface && surfacing ? -0.35 * (1 - s.ballast) : 0;
    /* trim tanks take up the last metres, where the planes have too little angle to */
    const trim_ms = Math.abs(err) < 2 ? 0.15 * clamp(err, -1, 1) : 0;
    s.keel_m = clamp(s.keel_m - U * Math.sin(s.pitch_deg * RAD) * h + (heavy_ms + trim_ms) * h, DRAUGHT_m, TEST_m);
    if (surface && s.keel_m < DRAUGHT_m + 0.02) s.keel_m = DRAUGHT_m;

    s.scope1 = toward_value(s.scope1, s.keel_m <= 21.5 ? 1 : 0, h / 3);
    s.scope2 = toward_value(s.scope2, s.keel_m < 6 ? 1 : 0, h / 3);
  }

  function advance(state, dt_s, held, depth = 0) {
    const s = { ...state };
    if (held && !s.drill) s.drill = { hold_s: 2 };
    if (s.drill && Math.abs(s.keel_m - PERISCOPE_m) < 0.5 && Math.abs(s.pitch_deg) < 1) {
      s.drill = { hold_s: s.drill.hold_s - dt_s };
      if (s.drill.hold_s <= 0 && !held) s.drill = null;
    }
    s.order_m = s.drill ? PERISCOPE_m : orderOf(depth);
    const sim_s = dt_s * TIME_x, n = clamp(Math.ceil(sim_s / 0.05), 1, 40);
    for (let i = 0; i < n; i++) mechanism(s, sim_s / n);
    s.t += dt_s;
    s.rpm = RPM_FULL * s.speed_kn / KNOTS_FULL;
    s.turns += shownRpm(s.rpm) / 60 * dt_s;
    s.run += s.speed_kn * 0.5144 * dt_s;
    return s;
  }

  /* ---- the sea ---- */

  const HULL = { stern: -45, bow: 46, half: 4.155 };
  const water = (state) => {
    const awash = clamp((9 - state.keel_m) / 4, 0, 1);
    return C.sea({ T_s: 6, height_m: 0.35, heading_deg: 30, speed_ms: state.speed_kn * 0.5144 * awash, run_m: state.run, hull: HULL });
  };

  /* a tapered stroke across the picture from screen point a to b, `ha` and `hb` its half widths */
  function stroke(mesh, a, b, back, ha, hb, material = INK) {
    const dx = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dx, dy);
    if (!(long > 0)) return;
    const nx = -dy / long, ny = dx / long, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], hm = (ha + hb) / 2 + Math.max(ha, hb) * 0.3;
    const base = mesh.v.length / 10;
    for (const [p, h] of [[a, ha * 0.2], [mid, hm], [b, hb * 0.2]]) for (const side of [1, -1]) mesh.v.push(...onScreen(p[0] + nx * h * side, p[1] + ny * h * side, back), ...TOWARD, 0, 0, h, material);
    for (let k = 0; k < 2; k++) { const i = base + 2 * k; mesh.i.push(i, i + 1, i + 3, i, i + 3, i + 2); }
  }

  const reach = () => VIEW.span[0] / 2 - 1;
  /* the surface itself: broken, rolling lines right across the picture, ragged at their ends */
  function surface(mesh, t, pixel_m) {
    const y0 = screenY(0), bold = Math.max(1, pixel_m * 6);
    for (let k = 0; k < 3; k++) {
      let x = SCALE_x + 2.5 + 4 * noise(k, 1);
      const end = reach() - 7 * noise(k, 2);
      for (let i = 0; x < end && i < 40; i++) {
        const long = Math.min(end - x, 4 + 9 * noise(i, k + 3)), y = y0 - k * 1.25 * bold + 0.3 * Math.sin(x * 0.23 + t * 1.3 + k * 2);
        const h = (k ? 0.14 : 0.22) * bold;
        stroke(mesh, [x, y], [x + long, y + 0.4 * Math.sin(x * 0.4 + t)], 46, h, h * 0.7);
        x += long + (k ? 1.5 + 4 * noise(i, k + 9) : 0.6 + noise(i, k + 9));
      }
    }
  }
  /* light falling through the water: broad shafts that fan from the surface, widen and die out, 0 to 1 at a point
     `a` metres down. [x at the surface, lean, half width there, reach] */
  const SHAFTS = [[-30, -0.45, 4.5, 46], [-3, -0.1, 6, 58], [29, 0.34, 5, 50]];
  const shaftAt = (x, a) => Math.max(...SHAFTS.map(([x0, lean, w, reach]) => clamp(1.7 * (1 - Math.abs(x - x0 - lean * a) / (w + 0.1 * a)), 0, 1) * clamp(1.4 * (1 - a / reach), 0, 1)));
  /* the water below: short level strokes scattered evenly but in no rows (a low-discrepancy sequence). In the light
     theme they are its shade, which gathers with depth and is cleared away where a shaft falls. In white line, where
     ink is light, they are the light itself: one glow right across, a little brighter in the shafts, that dies under her.
     Shafts bright enough to stand alone read as separate columns of dashes. Every stroke ends where it likes, so
     nothing is squared off by the frame */
  function depths(mesh, flip, pixel_m) {
    const y0 = screenY(0) - 2.6, floor = -VIEW.span[1] / 2 + 1.5, bold = Math.max(1, pixel_m * 6), deep = y0 - floor;
    const left = SCALE_x + 3, right = reach();
    for (let k = 1, n = Math.round(1500 / bold / bold); k <= n; k++) {
      const x = lerp(left, right, (k * 0.7548776662) % 1) + (noise(k, 1) - 0.5) * 3, a = ((k * 0.5698402909) % 1) * deep + (noise(k, 2) - 0.5) * 1.6;
      const long = (2.5 + 5.5 * noise(k, 3) ** 2) * bold, x0 = Math.max(left + 5 * noise(k, 4), x - long / 2), x1 = Math.min(right - 12 * noise(k, 5), x + long / 2);
      if (!(x1 - x0 > 2) || a < 0 || a > deep) continue;
      const d = a / deep, tone = (at_x) => {
        const light = shaftAt(at_x, a);
        return flip ? (0.68 + 0.16 * light) * Math.max(0, 1 - d / 0.85) ** 1.3 : (0.42 + 0.58 * d ** 1.5) * (1 - light);
      };
      /* judged at its middle, so a stroke never bridges a shaft */
      const t = tone((x0 + x1) / 2), t0 = Math.min(tone(x0), t), t1 = Math.min(tone(x1), t);
      /* fainter water takes fewer strokes as well as finer ones */
      if (t < 0.12 || noise(k, 6) > 0.2 + t) continue;
      const half = (v) => (0.035 + 0.11 * v) * bold * (0.75 + 0.5 * noise(k, 7)), y = y0 - a;
      stroke(mesh, [x0, y], [x1, y + (noise(k, 8) - 0.5) * 0.5], 45, half(t0), half(t1));
    }
  }

  /* the depth scale: a tick every 10 m, longer where a number stands, and the marker at her keel. The line is one
     width to its ends and never under a pixel: tapered like the other strokes, it broke up on a phone */
  function scale(mesh, pixel_m) {
    const half = Math.max(0.08, pixel_m * 0.6), base = mesh.v.length / 10;
    for (const d of [0, TEST_m]) for (const side of [1, -1]) mesh.v.push(...onScreen(SCALE_x + side * half, screenY(drawnKeel(d))), ...TOWARD, 0, 0, half, INK);
    mesh.i.push(base, base + 1, base + 3, base, base + 3, base + 2);
    const tick = (d, long, half) => stroke(mesh, [SCALE_x - long, screenY(drawnKeel(d))], [SCALE_x + 0.1, screenY(drawnKeel(d))], 0, half, half);
    for (let d = 10; d < TEST_m; d += 10) tick(d, 0.9, 0.09);
    for (const [d] of LABELS) tick(d, 1.8, 0.18);
  }
  /* a flat mark takes no strokes when it faces the light (dark themes: faces away), so the accent stays clean */
  const LIGHT = [0, 1, 2].map((j) => RIGHT[j] * Math.sin(-38 * RAD) * Math.cos(48 * RAD) + (j === 1 ? Math.sin(48 * RAD) : 0) + TOWARD[j] * Math.cos(-38 * RAD) * Math.cos(48 * RAD));
  function marker(mesh, keel_m, flip) {
    const y = screenY(drawnKeel(keel_m)), base = mesh.v.length / 10, normal = flip ? UP.map((n) => -n) : LIGHT; /* faces down, out of the light and its rim */
    for (const [sx, sy] of [[SCALE_x + 0.3, y], [SCALE_x + 3, y + 1.35], [SCALE_x + 3, y - 1.35]]) mesh.v.push(...onScreen(sx, sy, -2), ...normal, sy, 0, 1, ACCENT); /* u must vary: a constant stroke coordinate inks the whole face */
    mesh.i.push(base, base + 1, base + 2);
  }

  /* rings of air from the vents, climbing from the casing to the surface */
  function bubbles(mesh, state, pose) {
    if (state.air <= 0.02) return mesh;
    const spots = once('spots', (m) => { m.v.push(...C.row(60, { jitter: 0.9, seed: 21 })); });
    for (let i = 0; i < spots.v.length; i++) {
      const u = (i * 0.618) % 1;
      if (u > state.air) continue;
      const x = lerp(-32, 32, spots.v[i]), from = pose([x, deckAt(x) - 0.4, halfAt(x, deckAt(x) - 0.4) + 0.5]);
      const low = Math.min(from[1], -1.5 - 3 * ((i * 0.273) % 1)), rise = (state.t * (0.5 + 0.3 * u) + i * 0.381) % 1;
      const cx = from[0] + Math.sin(state.t * 3 + i) * 0.5 - rise * 3 * u, cy = lerp(low, 0.6 * u * u, rise), r = 0.16 + 0.45 * ((i * 0.414) % 1) ** 2 * (0.5 + rise);
      const p = (k) => [cx + r * Math.cos(k * TAU / 7), cy + r * Math.sin(k * TAU / 7), from[2]];
      for (let k = 0; k < 7; k++) bar(mesh, p(k), p(k + 1), 0.07, INK);
    }
    return mesh;
  }

  /* the feather a raised periscope draws on the water when nothing else shows */
  function feather(mesh, state, tip) {
    if (tip[1] < 0.15 || state.keel_m < 14 || state.speed_kn < 1) return;
    for (let k = 0; k < 9; k++) {
      const d = ((k * 1.1 + state.run) % 9.9), long = 3 * (1 - d / 10.5), side = k % 2 ? 1 : -1;
      bar(mesh, [tip[0] - d, 0.12 + 0.5 * Math.max(0, 1 - d / 4), side * d * 0.16], [tip[0] - d - long, 0.1, side * (d + long) * 0.16], 0.24 * (1 - d / 12), INK);
    }
  }

  const PARTS = ['hull', 'edges', 'doors', 'fairwater', 'gun', 'rails', 'rudder', 'shafts', 'periscopes', 'bowPlanes', 'sternPlanes', 'screws'];
  function scene(state, pixel_m = 0.11, flip = 0, faint = false) {
    const own = boat(state, pixel_m, flip), sea = water(state);
    const surfaced = clamp((8 - state.keel_m) / 3, 0, 1);
    const roll = 1.2 * Math.sin(state.t * TAU / 9) * surfaced * RAD, heave = 0.12 * Math.sin(state.t * TAU / 6) * surfaced;
    const p = state.pitch_deg * RAD, cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(roll), sr = Math.sin(roll), dy = drawnKeel(state.keel_m) + DRAUGHT_m + heave;
    const pose = ([x, y, z]) => { const h = y * cr - z * sr; return [x * cp - h * sp, x * sp + h * cp + dy, y * sr + z * cr]; };
    const placed = {};
    for (const name of PARTS) {
      const m = copy(own[name]);
      for (let i = 0; i < m.v.length; i += 10) {
        /* pose(), written out: an array a vertex is work for the collector */
        const h0 = m.v[i + 1] * cr - m.v[i + 2] * sr, z = m.v[i + 1] * sr + m.v[i + 2] * cr, x = m.v[i] * cp - h0 * sp, y = m.v[i] * sp + h0 * cp + dy;
        const ny = m.v[i + 4] * cr - m.v[i + 5] * sr, nz = m.v[i + 4] * sr + m.v[i + 5] * cr;
        m.v[i + 4] = m.v[i + 3] * sp + ny * cp; m.v[i + 3] = m.v[i + 3] * cp - ny * sp; m.v[i + 5] = nz;
        m.v[i] = x; m.v[i + 1] = y; m.v[i + 2] = z;
      }
      placed[name] = m;
    }
    /* above the water she is solid with an outline; below it, ink with none */
    const [above, under_water] = part(glue(PARTS.filter((name) => name !== 'edges').map((name) => placed[name])));
    const below = shear(under_water);
    /* faint, she keeps no inked edge under water */
    const edges = faint ? part(placed.edges)[0] : copy(placed.edges);

    const band = { yaw: VIEW.yaw, pitch: VIEW.pitch, at: [0, 0, 0], span: [100, 6] };
    /* drawn in hard toward the waterline, or the far arm of her wake climbs the picture like a stray line */
    /* its rows already run level on the screen, so it is not sheared */
    const wake = sea.draw(state.t, { view: band, pixel_m, image: 0, foam: surfaced }), press = clamp(1.5 / (48 * pixel_m), 0.2, 0.35);
    for (let i = 0; i < wake.v.length; i += 10) {
      const off = (wake.v[i] * UP[0] + wake.v[i + 1] * UP[1] + wake.v[i + 2] * UP[2]) * (1 - press);
      wake.v[i] -= UP[0] * off; wake.v[i + 1] -= UP[1] * off; wake.v[i + 2] -= UP[2] * off;
    }
    const top = C.createMesh();
    surface(top, state.t, pixel_m);
    const sign = C.createMesh();
    feather(sign, state, pose([10.2, lerp(10.2, 15.7, state.scope1), 0]));
    const deep = once(`depths${flip}${Math.round(Math.max(1, pixel_m * 5) * 10)}`, (m) => depths(m, flip, pixel_m));
    const mesh = glue([shear(above), shear(edges), shear(sign), ...(flip ? [] : [wake, top]), once(`scale${pixel_m.toFixed(2)}`, (m) => scale(m, pixel_m))]);
    const sea_tone = flip ? glue([deep, wake, top]) : deep;
    marker(mesh, state.keel_m, flip);
    const air = shear(bubbles(C.createMesh(), state, pose));
    /* she is drawn twice, on complementary halves of the dither (passes 0 and 2), so no water shows through her;
       the water takes one pass, half tone, so that she carries more weight than it does */
    const ghosts = faint ? [glue([below, air]), sea_tone, C.createMesh()] : [glue([below, air]), sea_tone, below];
    return { mesh, ghosts, boat: placed, bubbles: air, water: deep, surface: top };
  }

  /* ---- words ---- */

  /* what a press does from where she is: it takes her to periscope depth and holds her there a moment */
  const actionLabel = (state) => `${state.keel_m > PERISCOPE_m + 0.5 ? 'Rise to' : state.keel_m < PERISCOPE_m - 0.5 ? 'Dive to' : 'Hold at'} periscope depth`;

  /* the plate's scale is uneven, so its words say so */
  const describe = (state) => `${doing(state)} Below ${nb(PERISCOPE_m, 'm')} the depth scale is compressed.`;
  function doing(state) {
    const k = Math.round(state.keel_m), angle = Math.round(Math.abs(state.pitch_deg)), err = state.order_m - state.keel_m;
    const rpm = Math.round(state.rpm / 5) * 5, shown = Math.round(shownRpm(rpm));
    const screws = `screws ${nb(rpm, 'rpm')}${shown < rpm ? `, drawn at ${shown}` : ''}`;
    const who = 'Balao-class submarine';
    if (Math.abs(err) > 0.4) {
      const down = err > 0;
      const planes = down ? `vents ${state.vents > 0.5 ? 'open' : 'shut'}, bow planes ${state.rig > 0.9 ? 'out' : 'rigging out'}`
        : onSurface(state) ? `bow planes rigging in, ballast ${state.ballast > 0.02 ? 'blowing' : 'blown'}` : 'coming up on the planes';
      const trim = angle ? `${nb(angle, angle === 1 ? 'degree' : 'degrees')} ${state.pitch_deg < 0 ? 'down' : 'up'}` : 'level';
      return `${who} ${down ? 'diving' : 'surfacing'}: ${planes}, ${trim}, ${nb(k, 'm')} keel depth; ${screws}. Shown ${TIME_x} times faster.`;
    }
    if (onSurface(state)) return `${who} surfaced, making ${nb(Math.round(state.speed_kn), 'knots')}; ${screws}.`;
    const where = Math.abs(state.keel_m - PERISCOPE_m) < 0.6 ? `at periscope depth, ${nb(k, 'm')} to the keel` : `at ${nb(k, 'm')} keel depth${k >= TEST_m ? ', her test depth' : ''}`;
    return `${who} ${where}; ${screws}.`;
  }

  C.submarine = { actionLabel, TEST_m, PERISCOPE_m, TIME_x, VIEW, STATIONS, halfAt, drawnKeel, shownRpm, depthOf, boat, rest, still, advance, scene, describe };
  if (!C.AtelierCreature) return;

  const style = document.createElement('style');
  style.textContent = `.fleet-submarine__depth { position: absolute; z-index: 1; transform: translate(-100%, -50%); pointer-events: none; white-space: nowrap;
    font: var(--text-xs)/1 var(--font-body); font-variant-numeric: tabular-nums; color: var(--ink-2); }
    /* on a narrow plate the numbers need more room left of the scale than the picture has */
    fleet-submarine .creature__stage { width: auto; margin-inline-start: max(0px, calc(var(--text-xs) * 2.2 - 2.7%)); }`;
  document.head.append(style);

  class FleetSubmarine extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'depth', 'faint'];
    get animal() { return 'Submarine'; }
    get action() { return actionLabel(this.sub ?? rest(this.depth)); }
    get view() { return VIEW; }
    get depth() { return depthOf(this.getAttribute('depth')); }
    set depth(m) { this.setAttribute('depth', depthOf(m)); }

    markup() {
      super.markup();
      this.ticks = LABELS.map(([, text]) => {
        const e = this.stage.appendChild(document.createElement('span'));
        e.className = 'fleet-submarine__depth';
        e.setAttribute('aria-hidden', 'true');
        e.textContent = text;
        return e;
      });
    }
    /* the numbers stand beside their ticks, in percent of the stage, so a scaled page keeps them there */
    place() {
      const k = this.knobs?.scale ?? 1;
      if (this.placed === k) return;
      this.placed = k;
      this.ticks.forEach((e, i) => {
        e.style.left = `${50 + (SCALE_x - 2.4) * k / VIEW.span[0] * 100}%`;
        e.style.top = `${50 - screenY(drawnKeel(LABELS[i][0])) * k / VIEW.span[1] * 100}%`;
      });
    }
    reset() { this.sub = rest(this.depth); this.drawn = this.depth; }
    pose() { this.sub = still(this.depth, this.hasAttribute('depth')); }
    step(dt_s, held) { this.sub = advance(this.sub, dt_s, held, this.depth); }
    build(mesh) {
      const depth = this.depth;
      /* a still drawing has no dive to watch: a changed depth shows at once, in the picture and the words */
      if (this.motionless) this.pose();
      else if (this.paused && depth !== this.drawn) this.sub = rest(depth);
      this.drawn = depth;
      this.place();
      const drawn = scene(this.sub, VIEW.span[0] / (this.w || 1000) / (this.knobs?.scale || 1), this.flip, this.hasAttribute('faint'));
      mesh.v = drawn.mesh.v; mesh.i = drawn.mesh.i; /* empty so far: the view has no ground */
      return { ghosts: drawn.ghosts };
    }
    describe() { return describe(this.sub); }
    /* the runtime names the button once; hers follows her depth, frame by frame */
    say() {
      super.say();
      if (this.act.textContent !== this.action) this.act.textContent = this.action;
    }
  }
  C.AtelierCreature.define('fleet-submarine', FleetSubmarine);
})();
