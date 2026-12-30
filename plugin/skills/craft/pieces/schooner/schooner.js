/* <lumber-schooner>: the three-masted lumber schooner C.A. Thayer (1895) under sail.
   Needs atelier.js, then creature-geom.js, machine-geom.js, vehicle-geom.js and creature-base.js from
   ../../../creatures/assets/. Offsets and profiles: HAER CA-61 sheets 4 to 6,
   https://www.loc.gov/resource/hhh.ca1506.sheet/?sp=4 (and sp=5, sp=6). Heel, speed, wind, sea, boom angles,
   the transom's breadth and every spar's thickness are design values.
   Metres; x forward from midway between the perpendiculars, y up from the design waterline, +z starboard,
   which is the lee side: the wind is from port. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, len, norm } = C.v;
  const RAD = Math.PI / 180, TAU = Math.PI * 2, KNOT = 1.944;
  const DARK = 8, INK = 11, ACCENT = 4;
  const LIGHT_deg = -38; /* the runtime's default --creature-light */
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  /* a smooth curve through [x, y] points that never overshoots them (Fritsch and Carlson's monotone cubic) */
  function curve(points) {
    const n = points.length;
    const d = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
    const m = points.map((_, i) => {
      if (i === 0) return d[0];
      if (i === n - 1) return d[n - 2];
      if (d[i - 1] * d[i] <= 0) return 0;
      const h0 = points[i][0] - points[i - 1][0], h1 = points[i + 1][0] - points[i][0], w0 = 2 * h1 + h0, w1 = h1 + 2 * h0;
      return (w0 + w1) / (w0 / d[i - 1] + w1 / d[i]);
    });
    return (x) => {
      if (x <= points[0][0]) return points[0][1];
      if (x >= points[n - 1][0]) return points[n - 1][1];
      let i = 1;
      while (points[i][0] < x) i++;
      const [x0, y0] = points[i - 1], [x1, y1] = points[i], h = x1 - x0, t = (x - x0) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i - 1] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m[i];
    };
  }

  /* a natural cubic spline: the hull is faired with one, so its curvature does not jump at a station */
  function spline(points) {
    const n = points.length, z = Array(n).fill(0), mu = Array(n).fill(0);
    for (let i = 1; i < n - 1; i++) {
      const h0 = points[i][0] - points[i - 1][0], h1 = points[i + 1][0] - points[i][0];
      const rhs = 6 * ((points[i + 1][1] - points[i][1]) / h1 - (points[i][1] - points[i - 1][1]) / h0);
      const d = 2 * (h0 + h1) - h0 * mu[i - 1];
      mu[i] = h1 / d; z[i] = (rhs - h0 * z[i - 1]) / d;
    }
    for (let i = n - 2; i > 0; i--) z[i] -= mu[i] * z[i + 1];
    return (x) => {
      let i = 1;
      while (i < n - 1 && points[i][0] < x) i++;
      const [x0, y0] = points[i - 1], [x1, y1] = points[i], h = x1 - x0, a = x1 - x, b = x - x0;
      return (z[i - 1] * a ** 3 + z[i] * b ** 3) / (6 * h) + (y0 / h - z[i - 1] * h / 6) * a + (y1 / h - z[i] * h / 6) * b;
    };
  }

  /* ---- hull ---- */

  const LBP_m = 47.55, KEEL_y = -2.92;
  /* sheet 4's table of offsets: x, rabbet y, sheer y, half-breadths at the waterlines WL, half-breadth at the
     sheer. Station 22's low point at y 1.2 is a design value, to carry the counter below its tabled waterlines. */
  const WL = [-1.83, -0.61, 0, 1.22, 2.44];
  const STATIONS = [
    [23.32, 2.41, 4.14, [null, null, null, null, 0.26], 0.69],
    [21.79, -0.77, 3.87, [null, 0.25, 0.44, 0.88, 1.34], 1.79],
    [20.27, -1.97, 3.62, [0.28, 0.86, 1.17, 1.84, 2.30], 2.66],
    [17.22, -2.37, 3.17, [0.82, 2.23, 2.73, 3.43, 3.78], 3.91],
    [14.17, -2.35, 2.82, [1.54, 3.53, 4.01, 4.52, 4.74], 4.78],
    [8.08, -2.28, 2.53, [2.34, 5.04, 5.30, 5.43, 5.42], 5.42],
    [1.98, -2.27, 2.46, [2.80, 5.39, 5.59, 5.51, 5.57], 5.56],
    [-4.11, -2.29, 2.36, [2.39, 5.36, 5.55, 5.65, null], 5.66],
    [-10.21, -2.29, 2.35, [1.92, 5.15, 5.37, 5.51, null], 5.50],
    [-16.31, -2.29, 2.39, [1.05, 3.83, 4.74, 5.26, null], 5.27],
    [-19.35, -2.29, 2.49, [0.50, 2.18, 3.49, 4.87, 5.05], 5.05],
    [-22.40, -2.29, 2.71, [null, null, 0.29, 3.10, 4.51], 4.59],
    [-23.93, 1.2, 2.79, [null, null, null, null, 4.17], 4.32],
  ].map(([x, rabbet, sheer, wl, top]) => {
    const points = [[rabbet, rabbet === 1.2 ? 1.5 : 0.15], ...wl.map((b, i) => (b === null ? null : [WL[i], b])).filter(Boolean), [sheer, top]];
    return { x, at: curve(points.sort((a, b) => a[0] - b[0])) };
  }).sort((a, b) => a.x - b.x);

  /* the stem and the stern as x against height, sheets 3, 5 and 6 */
  const STEM = curve([[-2.92, 19.4], [-2.59, 20.2], [-2.22, 21.3], [-1.81, 21.8], [-1.18, 22.3], [0.03, 22.9], [1.25, 23.4], [3.08, 24.25], [4.5, 24.7], [5.5, 25.05]]);
  const AFT = curve([[-2.92, -23.6], [-2.6, -23.3], [0.67, -23.3], [1.2, -23.75], [1.78, -24.7], [3.72, -26.3], [4.6, -26.7]]);
  const TRANSOM = curve([[0.67, 0.13], [1.2, 0.7], [1.78, 1.8], [2.6, 2.9], [3.72, 3.6], [4.6, 3.75]]);

  /* top of the bulwark or taffrail (sheets 5, 6, hog removed), the top of the planking and the deck inside it */
  const RAIL = curve([[-26.7, 4.56], [-20.5, 4.25], [-14.6, 4.11], [-12.8, 2.98], [0.6, 2.83], [6.1, 3.08], [16.3, 3.88], [19.7, 4.56], [25, 5.46]]);
  const POOP_x = -13.7;
  const topAt = (x) => RAIL(x) - 0.62 * clamp((-13 - x) / 1.6, 0, 1);
  const mainDeck = curve([[-13.7, 1.75], [0, 1.65], [8, 1.8], [16, 2.5], [18.5, 3.6], [25, 4.75]]);
  const deckAt = (x) => (x < POOP_x ? topAt(x) - 0.05 : mainDeck(x));
  const FOREFOOT = curve([[19.4, KEEL_y], [20.2, -2.59], [21.3, -2.22], [22.3, -1.18], [22.9, 0.03], [23.4, 1.25], [24.25, 3.08], [25, 5.2]]);
  const KEEL = (x) => (x > 19.4 ? Math.min(topAt(x) - 0.2, FOREFOOT(x)) : KEEL_y);

  /* half-breadth of the planking at (x, y): through the table along each station, then fair between stations,
     from the transom to the stem */
  function halfAt(x, y) {
    const aft = AFT(y), fore = STEM(y);
    const points = [[aft, y > 0.67 ? TRANSOM(y) : 0.13]];
    for (const s of STATIONS) if (s.x > aft + 0.9 && s.x < fore - 0.6) points.push([s.x, s.at(y)]);
    points.push([fore, 0.13]);
    return Math.max(0.13, spline(points)(clamp(x, aft, fore)));
  }

  /* an ink line as a flat ribbon facing the plate's camera, `r` half its width: a sixth of a strut's vertices,
     and the ship has hundreds of ropes */
  let eyeward;
  function ribbon(mesh, p, q, r, material = INK, r_q = r) {
    /* in plain numbers: a frame lays thousands of these, and an array for every vector costs more than the sums */
    const eye = (eyeward ??= toward()), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
    let x = dy * eye[2] - dz * eye[1], y = dz * eye[0] - dx * eye[2], z = dx * eye[1] - dy * eye[0];
    const long = Math.sqrt(x * x + y * y + z * z);
    if (!(long > 1e-9)) return;
    const unit = 1 / long;
    x *= unit; y *= unit; z *= unit;
    const v = mesh.v, base = v.length / 10, [ex, ey, ez] = eye;
    const corner = (at, half) => v.push(at[0] + x * half, at[1] + y * half, at[2] + z * half, ex, ey, ez, 0, 0, r, material);
    corner(p, -r); corner(p, r); corner(q, r_q); corner(q, -r_q);
    mesh.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const toward = () => [Math.sin(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD), Math.sin(VIEW.pitch * RAD), Math.cos(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD)];

  /* a skin over rows[i][j] = { p, u, v }, normals from the neighbours, turned outward along `out` */
  function skin(mesh, rows, out, { material = C.METAL, w = 3, lift = () => 0 } = {}) {
    const n = rows.length, m = rows[0].length, base = mesh.v.length / 10;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = rows[Math.max(0, i - 1)][j].p, b = rows[Math.min(n - 1, i + 1)][j].p, c = rows[i][Math.max(0, j - 1)].p, d = rows[i][Math.min(m - 1, j + 1)].p;
      let normal = cross(sub(b, a), sub(d, c));
      if (!(len(normal) > 1e-9)) normal = out;
      normal = norm(normal);
      if (dot(normal, out) < 0) normal = scale(normal, -1);
      const { p, u, v } = rows[i][j], up = lift(v);
      if (up) normal = norm(add(normal, [0, up, 0]));
      mesh.v.push(...p, ...normal, u, v, w, material);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      mesh.i.push(a, b, b + 1, a, b + 1, a + 1);
    }
    return mesh;
  }

  /* shares of the depth from keel to planking top, closer where the form turns and under the rail */
  const LEVELS = [0, 0.04, 0.09, 0.15, 0.22, 0.3, 0.39, 0.47, 0.54, 0.6, 0.66, 0.72, 0.78, 0.84, 0.89, 0.93, 0.97, 1];
  const COLUMNS = 56;
  /* one line of the hull surface from stern to stem, at share f of the depth; its ends lie on the profiles */
  function hullRow(f) {
    const y = (x) => lerp(KEEL_y, topAt(x), f);
    let a = -25, b = 23;
    for (let k = 0; k < 12; k++) { a = AFT(y(a)); b = STEM(y(b)); }
    return Array.from({ length: COLUMNS + 1 }, (_, i) => {
      const t = i / COLUMNS, x = lerp(a, b, 0.35 * (1 - Math.cos(Math.PI * t)) + 0.3 * t);
      const at = Math.max(KEEL(x), y(x));
      return { x, y: at, hb: halfAt(x, at) };
    });
  }

  let hullBuilt;
  function hull() {
    if (hullBuilt) return hullBuilt;
    const mesh = C.createMesh(), rows = LEVELS.map(hullRow);
    for (const side of [1, -1]) {
      /* v is the depth under the sheer, so the plank strokes follow it */
      skin(mesh, rows.map((row) => row.map((q) => ({ p: [q.x, q.y, side * q.hb], u: q.x, v: topAt(q.x) - q.y }))), [0, 0, side],
        { lift: (v) => (v < 0.3 ? 0.9 : 0) });
    }
    /* the transom and counter, and the stem, close the two sides */
    for (const [j, out] of [[0, [-1, -0.3, 0]], [COLUMNS, [1, 0.1, 0]]]) {
      skin(mesh, rows.map((row) => [-1, -0.5, 0, 0.5, 1].map((s) => ({ p: [row[j].x, row[j].y, s * row[j].hb], u: s * row[j].hb, v: row[j].y }))), out);
    }
    return (hullBuilt = mesh);
  }

  /* a line or a painted band lying along the planking */
  function along(mesh, side, x0, x1, y, r, material = INK, out = 0.05, n = 32) {
    const at = (i) => { const x = lerp(x0, x1, i / n); return [x, y(x), side * (halfAt(x, y(x)) + out)]; };
    for (let i = 0; i < n; i++) ribbon(mesh, at(i), at(i + 1), r, material);
  }
  function band(mesh, side, x0, x1, low, high, material, out = 0.04) {
    skin(mesh, [low, high].map((y) => Array.from({ length: 49 }, (_, i) => {
      const x = lerp(x0, x1, i / 48);
      return { p: [x, y, side * (halfAt(x, y) + out)], u: x, v: y };
    })), [0, 0, side], { material });
  }

  let deckBuilt;
  function deck() {
    if (deckBuilt) return deckBuilt;
    const mesh = C.createMesh(), xs = Array.from({ length: 70 }, (_, i) => lerp(-26.5, 24.6, i / 69));
    skin(mesh, [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((s) => xs.map((x) => {
      const y = deckAt(x), hb = Math.max(0.05, halfAt(x, y) - 0.04);
      return { p: [x, y + 0.08 * (1 - s * s), s * hb], u: x, v: s * hb * 0.6 }; /* v coarsened: planks, not an even grey */
    })), [0, 1, 0]);
    for (const side of [1, -1]) {
      /* the inside of the bulwark */
      skin(mesh, [deckAt, (x) => Math.max(deckAt(x) + 0.02, topAt(x))].map((y) => xs.filter((x) => x > POOP_x).map((x) => ({ p: [x, y(x), side * Math.max(0.03, halfAt(x, y(x)) - 0.22)], u: x, v: topAt(x) - y(x) }))), [0, 0, -side]);
    }
    return (deckBuilt = mesh);
  }

  /* cap rails, boot-top, wale, and the poop rail on turned stanchions */
  function trim(mesh) {
    for (const side of [1, -1]) {
      along(mesh, side, POOP_x, 24.9, topAt, 0.09, INK, -0.02);
      along(mesh, side, -26.3, POOP_x, topAt, 0.07, INK, 0);
      along(mesh, side, -25.8, 24.4, (x) => topAt(x) - 0.62, 0.035);
      along(mesh, side, -24.6, 23.6, (x) => topAt(x) - 1.05, 0.02);
      /* high enough to stay dry as she heels: the estimated load waterline is y 1.19 (sheet 6) */
      band(mesh, side, -23.8, 23.3, 0.85, 1.3, INK, 0.07);
      const inset = (x) => side * (halfAt(x, RAIL(x)) - 0.08);
      for (const s of C.row(16, { jitter: 0.25, seed: side + 3 })) {
        const x = lerp(-26.4, -13.6, s);
        C.bar(mesh, [x, topAt(x), side * (halfAt(x, topAt(x)) - 0.08)], [x, RAIL(x), inset(x)], 0.05);
      }
      for (let i = 0; i < 24; i++) {
        const x = lerp(-26.7, -13.6, i / 24), to = lerp(-26.7, -13.6, (i + 1) / 24);
        ribbon(mesh, [x, RAIL(x), inset(x)], [to, RAIL(to), inset(to)], 0.085, C.METAL);
      }
    }
    const w = TRANSOM(3.72);
    C.bar(mesh, [-26.3, 3.72, -w], [-26.3, 3.72, w], 0.07, INK);
    const stern = halfAt(-26.7, 4.5) - 0.08;
    C.bar(mesh, [-26.7, RAIL(-26.7), -stern], [-26.7, RAIL(-26.7), stern], 0.085);
  }

  /* a house: walls, an overhanging roof with an ink eave, and windows of unequal spacing down each side */
  function house(mesh, x0, x1, half, y0, y1, seed, panes) {
    C.box(mesh, { at: [(x0 + x1) / 2, (y0 + y1) / 2, 0], size: [x1 - x0, y1 - y0, 2 * half] });
    C.box(mesh, { at: [(x0 + x1) / 2, y1 + 0.07, 0], size: [x1 - x0 + 0.4, 0.14, 2 * half + 0.4] });
    for (const side of [1, -1]) {
      C.bar(mesh, [x0 - 0.2, y1, side * (half + 0.22)], [x1 + 0.2, y1, side * (half + 0.22)], 0.035, INK);
      for (const x of [x0, x1]) C.bar(mesh, [x, y0, side * half], [x, y1, side * half], 0.03, INK);
      for (const s of C.row(panes, { jitter: 0.4, seed: seed + side })) C.box(mesh, { at: [lerp(x0 + 0.3, x1 - 0.3, s), y1 - 0.55, side * (half + 0.01)], size: [0.48, 0.5, 0.04], material: DARK });
    }
  }

  function furniture(mesh) {
    house(mesh, -21.6, -14.8, 2.7, 3.2, 4.75, 7, 6);
    house(mesh, -19.8, -17.6, 0.8, 4.75, 5.15, 11, 3);
    house(mesh, 5.7, 15.9, 2.4, 1.75, 4.25, 17, 6);
    /* the 15 ft boat on the forward house, to starboard */
    const boat = [8.5, 9.3, 10.9, 12.5, 13.3].map((x, i) => ({ x, y: 4.85, ry: [0.25, 0.42, 0.48, 0.3, 0][i], rz: [0.45, 0.75, 0.82, 0.5, 0][i] }));
    const own = C.loftHull(C.createMesh(), boat, { rows: 9 });
    for (let i = 2; i < own.v.length; i += 10) own.v[i] += 0.9;
    C.append(mesh, own);
    C.bar(mesh, [8.5, 5.1, 0.9], [13.3, 4.85, 0.9], 0.05, INK);
    /* galley stack, capstan, windlass crosshead */
    C.lathe(mesh, [[0.2, 4.3, 1], [0.2, 5.65, 1], [0.27, 5.7, 1], [0, 5.72]], { at: [17.3, 0, -0.6], segments: 10, material: DARK });
    C.lathe(mesh, [[0.5, 3.9], [0.28, 4.6], [0.42, 5.1, 1], [0.45, 5.45, 1], [0, 5.55]], { at: [21.4, 0, 0], segments: 12 });
    C.box(mesh, { at: [19.4, 4.55, 0], size: [0.35, 0.9, 2.2] });
    /* the steering wheel, about 1.05 m across with ten spokes, ahead of its box (sheet 15) */
    C.box(mesh, { at: [-23.9, 3.95, 0], size: [1.2, 0.8, 1.1] });
    const hub = [-23.1, 4.2, 0], rim = (k) => [hub[0], hub[1] + 0.52 * Math.cos(k * TAU / 10), 0.52 * Math.sin(k * TAU / 10)];
    for (let k = 0; k < 10; k++) { ribbon(mesh, hub, rim(k), 0.025); ribbon(mesh, rim(k), rim(k + 1), 0.035); }
  }

  /* ---- spars ---- */

  /* read off the edges drawn on sheets 5 and 6 */
  const MASTS = {
    mizzen: { step: [-13.54, -0.5], truck: [-13.99, 31.2] },
    main: { step: [0.11, -0.5], truck: [-0.13, 31.3] },
    fore: { step: [13.61, -0.6], truck: [13.5, 31.45] },
  };
  const HOUNDS_y = 24.2;
  const mastAt = (name, y) => { const { step, truck } = MASTS[name]; return [lerp(step[0], truck[0], (y - step[1]) / (truck[1] - step[1])), y, 0]; };

  const BOWSPRIT = [[22.4, 4.7, 0], [30.8, 6.3, 0]], JIBBOOM = [[27.6, 6.12, 0], [36.8, 7.72, 0]], STRIKER = [[30.8, 6.15, 0], [31, 3.9, 0]];
  const onSpar = ([p, q], x) => mix(p, q, (x - p[0]) / (q[0] - p[0]));

  /* hung from the cathead with its ring at the top, heavy enough to take the light. Stock and arms
     cross at right angles, each half turned to the eye, or the thing reads as a sign painted on the bow */
  function anchor(mesh, cat, side) {
    const foot = [21.8, side * 3.25], stock = [0.97, 0.25], arms = [-0.25, 0.97];
    const at = (y, [x, z] = stock, far = 0) => [foot[0] + x * far, y, foot[1] + side * z * far];
    const iron = (a, b, r) => C.bar(mesh, a, b, r);
    C.bar(mesh, cat, at(4.25), 0.04, INK);
    iron(at(4.3), at(2.2), 0.19);
    iron(at(3.75, stock, -1.15), at(3.75, stock, 1.15), 0.15);
    for (const end of [-1, 1]) {
      iron(at(2.25), at(2.42, arms, 0.55 * end), 0.2);
      iron(at(2.42, arms, 0.55 * end), at(2.9, arms, 0.9 * end), 0.17);
      C.spar(mesh, at(2.75, arms, 0.8 * end), at(3.3, arms, 0.95 * end), 0.34, 0.02);
    }
  }

  let sparsBuilt;
  function fixedSpars() {
    if (sparsBuilt) return sparsBuilt;
    const mesh = C.createMesh();
    for (const name of Object.keys(MASTS)) {
      const { step, truck } = MASTS[name];
      C.spar(mesh, [step[0], step[1], 0], mastAt(name, HOUNDS_y + 1.2), 0.27, 0.21);
      C.spar(mesh, mastAt(name, HOUNDS_y + 1.2), [truck[0], truck[1], 0], 0.17, 0.09);
      C.lathe(mesh, [[0, 0], [0.16, 0.02, 1], [0.16, 0.12, 1], [0, 0.14]], { at: [truck[0], truck[1] - 0.1, 0], segments: 10 });
      /* trestletrees and crosstrees at the hounds, and the cap */
      const h = mastAt(name, HOUNDS_y);
      C.box(mesh, { at: h, size: [1.2, 0.16, 0.5] });
      C.bar(mesh, add(h, [0, 0.1, -1.1]), add(h, [0, 0.1, 1.1]), 0.07);
      C.box(mesh, { at: mastAt(name, HOUNDS_y + 1.1), size: [0.65, 0.22, 0.55] });
      C.box(mesh, { at: mastAt(name, HOUNDS_y + 0.55), size: [0.5, 0.9, 0.5] });
    }
    C.spar(mesh, BOWSPRIT[0], BOWSPRIT[1], 0.36, 0.22);
    C.spar(mesh, JIBBOOM[0], JIBBOOM[1], 0.2, 0.09);
    C.spar(mesh, STRIKER[0], STRIKER[1], 0.09, 0.05);
    /* the trailboard and billethead under the bowsprit (sheet 6): the board sweeps up into a carved scroll */
    C.prism(mesh, [[23.7, 2.5], [24.6, 3.4], [25.6, 4.05], [26.5, 4.3], [26.5, 4.62], [25.7, 4.95], [24.4, 4.9]], 0.3);
    const curl = (i) => { const k = i / 18, turn = -1.6 - k * 9.4, r = 0.52 * (1 - 0.8 * k); return [26.5 + r * Math.cos(-turn - 3.2), 4.82 + r * Math.sin(-turn - 3.2), 0]; };
    for (let i = 0; i < 18; i++) C.spar(mesh, curl(i), curl(i + 1), 0.15 - 0.005 * i, 0.145 - 0.005 * i);
    for (const side of [1, -1]) {
      for (const [lift, to] of [[0.3, 4.38], [0.75, 4.6]]) C.bar(mesh, [23.9, 2.5 + lift, side * 0.16], [26.45, to, side * 0.16], 0.03, INK);
    }
    /* the rudder */
    C.prism(mesh, [[-23.4, -2.9], [-24.55, -2.75], [-24.75, -1], [-24.2, 1.2], [-23.4, 1.2]], 0.22);
    for (const side of [1, -1]) {
      /* catheads, with an anchor hung from each */
      const cat = [21.6, 4.95, side * 3.6];
      C.spar(mesh, [20.6, 4.6, side * 1.8], cat, 0.16, 0.13);
      anchor(mesh, cat, side);
    }
    return (sparsBuilt = mesh);
  }

  /* ---- sails ---- */

  /* tack height, clew, peak, throat height, boom and gaff length and elevation: sheets 5 and 6 */
  const GAFF = [
    { name: 'foresail', mast: 'fore', tack: 5.9, clew: [1.9, 6.3], peak: [3.2, 25.3], throat: 21.8, boom: [12.8, 1.5], gaff: [11.5, 19] },
    { name: 'mainsail', mast: 'main', tack: 3.6, clew: [-12.6, 4.1], peak: [-11.5, 25.7], throat: 21.7, boom: [12.8, 2], gaff: [12.5, 20] },
    { name: 'mizzen', mast: 'mizzen', tack: 5.7, clew: [-29.5, 6.8], peak: [-21.7, 24.7], throat: 22, boom: [16.5, 3.5], gaff: [8.5, 22] },
  ];
  /* jibs: the stay the luff is hanked to, tack x, clew, head x */
  const STAYS = {
    outer: [mastAt('fore', 27.2), onSpar(JIBBOOM, 34.9)],
    inner: [mastAt('fore', 26.2), onSpar(BOWSPRIT, 30.2)],
    fore: [mastAt('fore', 25.2), [23.8, topAt(23.8), 0]],
    top: [mastAt('fore', 28.4), JIBBOOM[1]],
  };
  const stayAt = (stay, x) => mix(STAYS[stay][0], STAYS[stay][1], (x - STAYS[stay][0][0]) / (STAYS[stay][1][0] - STAYS[stay][0][0]));
  const JIBS = [
    { name: 'fore staysail', stay: 'fore', tack: 23.2, clew: [15.7, 6.3], head: 15.3, boomed: true },
    { name: 'inner jib', stay: 'inner', tack: 29.6, clew: [20.9, 9.3], head: 16.3 },
    { name: 'outer jib', stay: 'outer', tack: 34.4, clew: [24.6, 11.4], head: 17.8 },
  ];

  /* how far each sail is up, in the order they are hoisted */
  const hoistOf = (progress) => Array.from({ length: 6 }, (_, k) => clamp(progress * 6 - k, 0, 1));

  /* turns a point about the upright line through `axis`, so that a point aft of it goes to leeward */
  const swing = (p, axis, deg) => {
    const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), x = p[0] - axis[0], z = p[2] - axis[2];
    return [axis[0] + x * c + z * s, p[1], axis[2] - x * s + z * c];
  };
  /* turns a point about the line a to b (Rodrigues) */
  const around = (p, a, b, deg) => {
    const k = norm(sub(b, a)), c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), d = sub(p, a);
    return add(a, add(add(scale(d, c), scale(cross(k, d), s)), scale(k, dot(k, d) * (1 - c))));
  };
  function fromSegment(p, a, b) {
    const d = sub(b, a), t = clamp(dot(sub(p, a), d) / (dot(d, d) || 1), 0, 1);
    return len(sub(p, add(a, scale(d, t))));
  }

  /* the six sails in the ship's frame. `at(s, t)` is the cloth, s from luff to leech, t from foot to head;
     `corners` says which spar or stay each corner is on */
  function sails(set, boom_deg, full = 1, breathe = 0) {
    const up = Array.isArray(set) ? set : Array(6).fill(set);
    const gaffs = GAFF.map((g, k) => {
      const h = up[k], goose = mastAt(g.mast, g.tack), out = (from, deg, d) => add(from, [-Math.cos(deg * RAD) * d, Math.sin(deg * RAD) * d, 0]);
      const share = (from, deg, [x, y]) => (from[0] - x) * Math.cos(deg * RAD) + (y - from[1]) * Math.sin(deg * RAD);
      const heel = mastAt(g.mast, lerp(g.tack + 0.75, g.throat, h)), lift = lerp(g.boom[1] + 0.3, g.gaff[1], h);
      const boomEnd = swing(out(goose, g.boom[1], g.boom[0]), goose, boom_deg);
      const clew = swing(out(goose, g.boom[1], share(goose, g.boom[1], g.clew)), goose, boom_deg);
      const twist = boom_deg + 7 * h;
      const gaffEnd = swing(out(heel, lift, g.gaff[0]), heel, twist);
      const peak = swing(out(heel, lift, share(mastAt(g.mast, g.throat), g.gaff[1], g.peak)), heel, twist);
      const flat = (s, t) => mix(mix(goose, clew, s), mix(heel, peak, s), t);
      const lee = [Math.sin((boom_deg + 3) * RAD), 0, Math.cos((boom_deg + 3) * RAD)];
      const chord = len(sub(clew, goose)), belly = chord * (0.11 * full + 0.01 * breathe) * h;
      const luff = [[goose, mastAt(g.mast, g.throat)]];
      return {
        name: g.name, h, mast: g.mast, goose, boomEnd, heel, gaffEnd, chord, flat,
        at: (s, t) => add(flat(s, t), scale(lee, belly * Math.sin(Math.PI * s ** 0.75) * Math.sin(Math.PI * t) ** 0.6)),
        corners: [[0, 0, luff], [1, 0, [[goose, boomEnd]]], [0, 1, luff], [1, 1, [[heel, gaffEnd]]]],
      };
    });
    const jibs = JIBS.map((j, k) => {
      const h = up[3 + k], tack = stayAt(j.stay, j.tack), top = stayAt(j.stay, j.head), head = mix(tack, top, Math.max(0.05, h));
      const [a, b] = STAYS[j.stay];
      /* lowered, the clew lies along the foot; set, it swings to leeward about the stay */
      const full_clew = [j.clew[0], j.clew[1], 0];
      const furled = [lerp(tack[0], full_clew[0], 0.75), lerp(tack[1], full_clew[1], 0.1) + 0.25, 0];
      const lay = mix(furled, full_clew, h), deg = boom_deg * (j.boomed ? 0.6 : 0.85);
      const one = around(lay, a, b, deg), clew = one[2] >= 0 ? one : around(lay, a, b, -deg);
      const flat = (s, t) => mix(mix(tack, head, t), mix(clew, head, t), s);
      let lee = norm(cross(sub(clew, tack), sub(head, tack)));
      if (lee[2] < 0) lee = scale(lee, -1);
      const belly = len(sub(clew, tack)) * (0.12 * full + 0.01 * breathe) * h;
      return {
        name: j.name, h, mast: 'fore', boomed: j.boomed, tack, clew, head, top, chord: len(sub(clew, tack)), flat,
        at: (s, t) => add(flat(s, t), scale(lee, belly * Math.sin(Math.PI * s ** 0.8) * Math.sin(Math.PI * t ** 0.8) * (1 - t * 0.3))),
        corners: [[0, 0, [[a, b]]], [0, 1, [[a, b]]], [1, 0, [[clew, j.boomed ? tack : head]]]],
      };
    });
    return [...gaffs, ...jibs];
  }

  const CUT = 12, CLOTH_m = 1.25;

  /* the runtime's lamp for this plate: `light_deg` round from the eye, 48 degrees up */
  const lamp = (light_deg) => {
    const az = light_deg * RAD, el = 48 * RAD, right = [Math.cos(VIEW.yaw * RAD), 0, -Math.sin(VIEW.yaw * RAD)];
    return norm(add(add(scale(right, Math.sin(az) * Math.cos(el)), [0, Math.sin(el), 0]), scale(toward(), Math.cos(az) * Math.cos(el))));
  };
  const ease = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
  /* how deep the shadow lies on the cloth at (s, t), 0 to 1: from the luff, widest where the belly is deepest,
     under a gaff, and faintly down the hollow */
  const shadow = (sail, s, t) => Math.max(1 - ease(s / (0.14 + 0.22 * Math.sin(Math.PI * t))),
    sail.boomEnd ? 0.9 * ease((t - 0.7) / 0.3) : 0, 0.22 * Math.sin(Math.PI * t) * Math.exp(-(((s - 0.36) / 0.14) ** 2)));
  /* metres the seams and strokes bow toward the luff at (s, t). The belly leans almost straight at the eye,
     so only the lines on it can show the camber */
  const camber = (sail, s, t) => 0.11 * sail.chord * sail.h * Math.sin(Math.PI * t ** 0.8) * 4 * s * (1 - s);
  /* metres of cloth between a point and the leech */
  function fromLeech(sail) {
    const foot = sail.flat(1, 0), leech = norm(sub(sail.flat(1, 1), foot));
    return (p) => { const rel = sub(p, foot); return len(sub(rel, scale(leech, dot(rel, leech)))); };
  }

  /* In white line the strokes are packed closer than the pixels, so the shader lays a flat dimmed tone: cream
     strokes read as a striped shirt.

     The cloth. Its normals are drawn, not measured: the runtime turns each into the strokes wanted there, and
     its own shadow map then lays one sail's shadow on the next. In white line ink is light, so the whole sail
     is held lower. The second direction is picked to stay clear of the runtime's highlight and edge tone. */
  function sailcloth(mesh, sail, flip, light_deg) {
    const L = lamp(light_deg), eye = toward(), flat_on = norm(sub(eye, scale(L, dot(eye, L))));
    const P = add(scale(flat_on, 0.56), scale(norm(cross(L, eye)), 0.83));
    const off = fromLeech(sail), base = mesh.v.length / 10, n = CUT + 1;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const s = i / CUT, t = j / CUT, deep = shadow(sail, s, t);
      const bright = flip ? Math.sqrt((0.57 - 0.5 * deep) / 0.75) : 0.97 - 0.5 * deep;
      const cos = clamp((Math.max(0, (bright - 0.18) / 0.8) ** (1 / 1.2) - 0.42) / 0.6, 0.05, 1), sin = Math.sqrt(1 - cos * cos);
      mesh.v.push(...sail.at(s, t), L[0] * cos + P[0] * sin, L[1] * cos + P[1] * sin, L[2] * cos + P[2] * sin,
        t * sail.chord, flip ? (s + 0.61 * t) * 400 : off(sail.flat(s, t)) - camber(sail, s, t), 1, C.METAL);
    }
    for (let i = 0; i < CUT; i++) for (let j = 0; j < CUT; j++) {
      const a = base + i * n + j, b = a + n;
      mesh.i.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }

  /* seams parallel to the leech, one cloth's width apart, bowed by the camber. Dark in every theme */
  function engrave(mesh, sail, pixel_m) {
    const lifted = scale(toward(), 0.09), on = (s, t) => add(sail.at(s, t), lifted);
    const fine = Math.max(0.014, pixel_m * 0.24), off = fromLeech(sail);
    const widest = Math.max(off(sail.flat(0, 0)), off(sail.flat(0, 1)));
    for (let d = CLOTH_m; d < widest && d < 40; d += CLOTH_m * Math.max(1, pixel_m / 0.09)) {
      let last = null;
      for (let j = 0; j <= 14; j++) {
        const t = j / 14, deep = off(sail.flat(0, t)), flat = 1 - d / deep, s = flat > 0.015 ? 1 - (d + camber(sail, flat, t)) / deep : 0;
        const p = s > 0.015 ? on(s, t) : null;
        if (p && last) ribbon(mesh, last, p, fine, DARK);
        last = p;
      }
    }
  }
  /* the cloth, its bolt ropes, the booms and gaffs, and a furled roll where a sail is not up */
  function canvas(mesh, spars, list, pixel_m, flip, light_deg) {
    const edge = Math.max(0.025, pixel_m * 0.42);
    for (const sail of list) {
      if (sail.boomEnd) {
        C.spar(spars, sail.goose, sail.boomEnd, 0.2, 0.14);
        C.spar(spars, sail.heel, sail.gaffEnd, 0.17, 0.11);
      } else if (sail.boomed) C.spar(spars, sail.tack, add(sail.tack, scale(sub(sail.clew, sail.tack), 1.04)), 0.13, 0.11);
      if (sail.h < 0.999) {
        /* what is not yet up lies gathered on the boom or along the foot, in uneven folds */
        const from = sail.boomEnd ? add(sail.goose, [0, 0.35, 0]) : add(sail.tack, [0, 0.25, 0]);
        const to = sail.boomEnd ? add(mix(sail.goose, sail.boomEnd, 0.9), [0, 0.3, 0]) : add(sail.clew, [0, 0.2, 0]);
        const thick = (sail.boomEnd ? 0.55 : 0.34) * (1 - sail.h) + 0.06, folds = [0, ...C.row(5, { seed: sail.chord | 0 }), 1];
        for (let i = 0; i < folds.length - 1; i++) {
          const a = mix(from, to, folds[i]), b = mix(from, to, folds[i + 1]), mid = add(mix(a, b, 0.5), [0, -0.05, 0]);
          C.spar(mesh, a, mid, thick * 0.55, thick);
          C.spar(mesh, mid, b, thick, thick * 0.55);
        }
      }
      if (sail.h < 0.02) continue;
      sailcloth(mesh, sail, flip, light_deg);
      const rope = (f) => { for (let i = 0; i < CUT; i++) { const p = f(i / CUT), q = f((i + 1) / CUT); if (len(sub(q, p)) > 1e-4) ribbon(mesh, add(p, scale(toward(), 0.11)), add(q, scale(toward(), 0.11)), edge, DARK); } };
      rope((k) => sail.at(1, k));
      rope((k) => sail.at(0, k));
      rope((k) => sail.at(k, 0));
      if (sail.boomEnd) rope((k) => sail.at(k, 1));
      engrave(mesh, sail, pixel_m);
      /* two rows of reef points across the foot of the gaff sails */
      if (sail.boomEnd && sail.h > 0.6 && pixel_m <= 0.13) for (const t of [0.13, 0.25]) for (const s of C.row(14, { jitter: 0.3, seed: (t * 100) | 0 })) {
        const p = add(sail.at(s, t), scale(toward(), 0.12));
        ribbon(mesh, p, add(p, [0, -0.36, 0]), edge * 0.8, DARK);
      }
    }
  }

  /* ---- rigging ---- */

  const SHROUDS = { mizzen: [-15.9, -15.7, -14.6, -13.7], main: [-2.7, -2.5, -1.8, -0.8, 0.1], fore: [11.3, 11.5, 12.5, 13.3, 14.2] };
  const DEADEYE_y = 4.75;
  const line = (name, from, to) => ({ name, from, to });

  /* everything that holds the masts: it never moves against the hull */
  function standing(small) {
    const out = [];
    for (const [mast, xs] of Object.entries(SHROUDS)) {
      for (const side of [1, -1]) {
        const legs = xs.map((x, i) => ({
          eye: [x, DEADEYE_y, side * (halfAt(x, 2.4) + 0.22)], top: mastAt(mast, HOUNDS_y - 0.05 * i),
          foot: [x + 0.1, 0.75, side * (halfAt(x + 0.1, 0.75) + 0.08)],
        }));
        legs.forEach((leg, i) => {
          if (small && (i === 1 || i === 3)) return;
          out.push(line('shroud', leg.top, leg.eye), line('chainplate', leg.eye, leg.foot));
        });
        if (small) continue;
        /* ratlines, rung by uneven rung between neighbouring shrouds */
        const on = (leg, y) => mix(leg.eye, leg.top, (y - leg.eye[1]) / (leg.top[1] - leg.eye[1]));
        for (const r of C.row(22, { jitter: 0.3, seed: xs.length + side })) {
          const y = lerp(5.6, HOUNDS_y - 1.8, r);
          for (let i = 0; i < legs.length - 1; i++) out.push(line('ratline', on(legs[i], y), on(legs[i + 1], y)));
        }
      }
    }
    out.push(
      line('jibboom stay', ...STAYS.top), line('outer jib stay', ...STAYS.outer), line('inner jib stay', ...STAYS.inner), line('forestay', ...STAYS.fore),
      line('triatic', mastAt('mizzen', 27.1), mastAt('main', 27.1)), line('triatic', mastAt('main', 28.5), mastAt('fore', 28.5)), line('triatic', mastAt('main', 27.2), mastAt('fore', 27.2)),
      line('bobstay', BOWSPRIT[1], [STEM(1.6), 1.6, 0]), line('bobstay', onSpar(BOWSPRIT, 29.6), [STEM(2.3), 2.3, 0]),
      line('martingale', JIBBOOM[1], STRIKER[1]), line('martingale', onSpar(JIBBOOM, 34.9), STRIKER[1]),
    );
    for (const side of [1, -1]) {
      out.push(line('martingale', STRIKER[1], [STEM(3.6) - 0.5, 3.6, side * halfAt(STEM(3.6) - 0.5, 3.6)]),
        line('jibboom guy', onSpar(JIBBOOM, 34.9), [22.2, 4.1, side * halfAt(22.2, 4.1)]));
    }
    return out;
  }
  const standingBuilt = [];
  const standingFor = (pixel_m) => {
    const small = pixel_m > 0.13 ? 1 : 0;
    return (standingBuilt[small] ??= standing(small));
  };

  /* halyards, lifts and sheets: they follow the sails */
  function running(list) {
    const out = [], rail = (x, side) => [x, topAt(x), side * (halfAt(x, topAt(x)) - 0.1)];
    for (const sail of list) {
      if (sail.boomEnd) {
        const gaff = (k) => mix(sail.heel, sail.gaffEnd, k);
        out.push(line('throat halyard', gaff(0.04), mastAt(sail.mast, 24.9)), line('peak halyard', gaff(0.52), mastAt(sail.mast, 27.4)),
          line('peak halyard', gaff(0.9), mastAt(sail.mast, 28.2)), line('topping lift', sail.boomEnd, mastAt(sail.mast, 26.8)));
        const end = mix(sail.goose, sail.boomEnd, 0.9), x = clamp(end[0], -25.6, 20);
        const down = sail.name === 'mizzen' ? rail(-25.4, 1) : [x, deckAt(x), clamp(end[2] * 0.8, -4.5, 4.5)];
        out.push(line('sheet', end, down), line('sheet', mix(sail.goose, sail.boomEnd, 0.8), down));
      } else {
        out.push(line('jib halyard', sail.at(0, 1), sail.top));
        if (sail.boomed) out.push(line('staysail sheet', sail.clew, [sail.clew[0] - 0.4, deckAt(sail.clew[0] - 0.4), 1.5]));
        else out.push(line('jib sheet', sail.clew, rail(sail.clew[0] - 5.5, 1)));
        if (!sail.boomed && sail.h < 0.999) out.push(line('jib downhaul', sail.at(0, 1), sail.tack));
      }
    }
    return out;
  }

  /* draws the lines; a width is [metres of half thickness, the same as a share of a pixel], and it is never
     thinner than the second, so it does not break up when the drawing is small. The triatics sag. */
  function cords(mesh, list, pixel_m, width) {
    for (const l of list) {
      if (!(len(sub(l.to, l.from)) > 0.02)) continue;
      const k = width[l.name] ?? width.other, r = Math.max(k[0], pixel_m * k[1] / 2);
      const sag = l.name === 'triatic' ? 0.25 : 0, n = sag ? 8 : 1;
      const at = (t) => add(mix(l.from, l.to, t), [0, -sag * 4 * t * (1 - t), 0]);
      for (let i = 0; i < n; i++) ribbon(mesh, at(i / n), at((i + 1) / n), r);
    }
    return mesh;
  }
  const STANDING_W = { ratline: [0.008, 0.55], chainplate: [0.03, 1.2], shroud: [0.022, 0.95], other: [0.025, 0.95] };
  const RUNNING_W = { other: [0.02, 1.1] };
  const copy = (m) => ({ v: m.v.slice(), i: m.i.slice() });

  /* ---- the whole ship, in her own frame ---- */

  let deckFittedBuilt;
  function deckFitted() {
    if (deckFittedBuilt) return deckFittedBuilt;
    const mesh = copy(deck());
    trim(mesh);
    furniture(mesh);
    return (deckFittedBuilt = mesh);
  }

  function ship({ set = 1, boom_deg = 20, full = 1, breathe = 0, pixel_m = 0.07, flip = 0, light_deg = LIGHT_deg } = {}) {
    const cloth = C.createMesh(), spars = copy(fixedSpars()), list = sails(set, boom_deg, full, breathe);
    canvas(cloth, spars, list, pixel_m, flip, light_deg);
    return { hull: copy(hull()), deck: copy(deckFitted()), spars, sails: cloth, standing: standingFor(pixel_m), running: running(list) };
  }

  /* the pennant at the main truck, streaming down the apparent wind: aft and to leeward */
  function pennant(mesh, t, apparent_deg, wind) {
    const top = [MASTS.main.truck[0], MASTS.main.truck[1] - 0.2, 0];
    const way = [-Math.cos(apparent_deg * RAD), 0, Math.sin(apparent_deg * RAD)], side = cross(way, [0, 1, 0]);
    const rows = Array.from({ length: 13 }, (_, i) => {
      const f = i / 12, wave = Math.sin(f * 9 - t * (3 + wind * 0.5)) * 0.55 * f;
      const mid = add(top, add(scale(way, 6 * f), add(scale(side, wave), [0, -f * f * 1.1 * (9 / wind), 0])));
      const half = 0.42 * (1 - f) + 0.03;
      return [{ p: add(mid, [0, half, 0]), u: f * 6, v: 0 }, { p: add(mid, [0, -half, 0]), u: f * 6, v: 1 }];
    });
    skin(mesh, rows, side, { material: ACCENT });
  }

  /* ---- wind, sail and sea ---- */

  const WIND = 8, GUST = 13.4, GUST_s = 6, HEEL = 5.2, SPEED = 4.12, ROLL_s = 8.4, DAMP = 0.55, SEA_s = 6, SWELL_m = 0.9;
  const HULL = { stern: -23.6, bow: 22.9, half: 5.5 };

  const apparent = (state) => {
    /* the true wind comes from port, a little abaft the beam; the ship's own way brings it forward */
    const from = (100 + 6 * Math.sin(state.t * 0.13)) * RAD;
    return Math.atan2(state.wind * Math.sin(from), state.speed + state.wind * Math.cos(from)) / RAD;
  };
  /* sheets set for the wind abeam, eased when it blows: the booms stand to leeward */
  const boomDeg = (state) => clamp(apparent(state) * 0.27 + (state.wind - WIND) * 1.5, 6, 42);

  function water(state, { swell_m = SWELL_m } = {}) {
    return C.sea({ T_s: SEA_s, height_m: swell_m, heading_deg: 72, speed_ms: state.speed, run_m: state.run, hull: HULL });
  }

  const rest = (progress = 1) => ({
    t: 0, gust_s: 0, held: false, wind: WIND, force: HEEL * progress, heel: HEEL * progress, heel_rate: 0,
    speed: SPEED * Math.sqrt(progress), run: 0, heave: 0, pitch: 0, hoist: hoistOf(progress),
  });
  const STILL = (progress = 1) => {
    const wind = WIND * Math.sqrt(8 / HEEL);
    return { ...rest(progress), t: 3.3, wind, force: 8 * progress, heel: 8 * progress, speed: SPEED * Math.sqrt(wind / WIND * progress), run: 3.3 * SPEED, pitch: 1.2 };
  };

  function step(state, dt_s, held, progress) {
    const t = state.t + dt_s;
    const gust_s = held && !state.held ? GUST_s : Math.max(held ? 0.5 : 0, state.gust_s - dt_s);
    const want = (gust_s > 0 ? GUST : WIND) * (1 + 0.05 * Math.sin(t * 0.7) * Math.sin(t * 0.23 + 1));
    const wind = state.wind + (want - state.wind) * (1 - Math.exp(-dt_s / (want > state.wind ? 0.6 : 2)));
    const target = hoistOf(progress);
    /* a sail takes about two seconds to go up */
    const hoist = state.hoist.map((h, k) => h + clamp(target[k] - h, -dt_s / 2, dt_s / 2));
    const area = hoist.reduce((s, h) => s + h, 0) / 6;
    /* force goes with the wind's speed squared, reaches the hull about a second late, and works a damped roll */
    const force = state.force + (HEEL * (wind / WIND) ** 2 * area - state.force) * (1 - Math.exp(-dt_s));
    const omega = TAU / ROLL_s;
    const heel_rate = state.heel_rate + (omega * omega * (force - state.heel) - 2 * DAMP * omega * state.heel_rate) * dt_s;
    const heel = state.heel + heel_rate * dt_s;
    const speed = state.speed + (SPEED * Math.sqrt(wind / WIND * area) - state.speed) * (1 - Math.exp(-dt_s / 4));
    const next = { t, gust_s, held, wind, force, heel, heel_rate, speed, run: state.run + speed * dt_s, hoist };
    const ride = water(next).ride(t), k = 1 - Math.exp(-dt_s / 0.7);
    next.heave = state.heave + (ride.heave_m * 0.6 - state.heave) * k;
    next.pitch = state.pitch + (ride.pitch_deg - state.pitch) * k;
    return next;
  }
  function advance(state, dt_s, held, progress = 1) {
    const n = Math.min(12, Math.max(1, Math.ceil(dt_s * 40)));
    for (let i = 0; i < n; i++) state = step(state, dt_s / n, held, progress);
    return state;
  }

  /* heel about the keel's line, then trim (bow up), then heave, in one pass over the vertices */
  function afloat(mesh, state) {
    const roll = (state.heel + 1.1 * Math.sin(state.t * TAU / 6.3) * Math.min(1, state.speed / 2)) * RAD, trim = state.pitch * RAD;
    const cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(trim), sp = Math.sin(trim), v = mesh.v;
    for (let i = 0; i < v.length; i += 10) {
      for (let k = i; k < i + 6; k += 3) {
        const x = v[k], y = v[k + 1] * cr - v[k + 2] * sr;
        v[k + 2] = v[k + 1] * sr + v[k + 2] * cr;
        v[k] = x * cp - y * sp;
        v[k + 1] = x * sp + y * cp;
      }
      v[i + 1] += state.heave;
    }
    return mesh;
  }

  const VIEW = { yaw: 31, pitch: 15, at: [-5, 13, 0], span: [80, 43], radius: 90, ground: false };

  const drawnStanding = [];
  /* in white line a rope is pale and would be lost over a pale sail, so a dark line is laid beside it */
  const standingMesh = (list, pixel_m, flip) => {
    const key = `${Math.round(pixel_m * 500)} ${flip}`;
    if (drawnStanding[0] !== key) {
      /* in paper the ratlines go with the half tone, or they and the shading on the sails make one hatch */
      const light = (l) => !flip && l.name === 'ratline';
      const mesh = cords(C.createMesh(), list.filter((l) => !light(l)), pixel_m, STANDING_W);
      const rungs = cords(C.createMesh(), list.filter(light), pixel_m, STANDING_W);
      if (flip) {
        const beside = scale(norm([Math.cos(VIEW.yaw * RAD), 0, -Math.sin(VIEW.yaw * RAD)]), pixel_m * 0.9);
        const shade = list.filter((l) => l.name !== 'ratline').map((l) => ({ name: 'other', from: add(l.from, beside), to: add(l.to, beside) }));
        const from = mesh.v.length / 10;
        cords(mesh, shade, pixel_m, { other: [0.02, 0.9] });
        for (let i = from * 10 + 9; i < mesh.v.length; i += 10) mesh.v[i] = DARK;
      }
      drawnStanding.splice(0, 2, key, { mesh, rungs });
    }
    return drawnStanding[1];
  };

  /* many meshes as one, written over `into`. The element hands the same one back every frame, because arrays grown
     from empty, here and again when the runtime appends the ghosts, bring a garbage collection every few frames */
  function joined(meshes, into) {
    const { v, i } = into;
    let n = 0, k = 0, base = 0;
    for (const m of meshes) {
      for (let j = 0; j < m.v.length; j++) v[n++] = m.v[j];
      for (let j = 0; j < m.i.length; j++) i[k++] = m.i[j] + base;
      base += m.v.length / 10;
    }
    v.length = n; i.length = k;
    return into;
  }

  /* one frame: the ship afloat and cut at the water, and the water itself. The rigging goes as ghosts, which the
     runtime never rules an outline round (an outline trebles a rope's width over a sail). A ghost covers half the
     dither, so a mesh is listed twice for full ink: in paper the standing rigging alone, so that the running
     rigging and ratlines read lighter; in white line every rope, or the pale cloth breaks them up */
  function scene(state, pixel_m = 0.07, flip = 0, into = C.createMesh(), light_deg = LIGHT_deg) {
    const area = state.hoist.reduce((s, h) => s + h, 0) / 6;
    const own = ship({ set: state.hoist, boom_deg: boomDeg(state), full: clamp(state.wind / 10, 0.6, 1.4), breathe: Math.sin(state.t * 1.3), pixel_m, flip, light_deg });
    const sea = water(state), held = standingMesh(own.standing, pixel_m, flip);
    const parts = { hull: own.hull, deck: own.deck, spars: own.spars, sails: own.sails, pennant: C.createMesh(), standing: copy(held.mesh), running: cords(copy(held.rungs), own.running, pixel_m, RUNNING_W) };
    pennant(parts.pennant, state.t, apparent(state), state.wind);
    for (const [name, part] of Object.entries(parts)) {
      afloat(part, state);
      /* sails, pennant and halyards stand well above the highest water */
      if (name !== 'sails' && name !== 'pennant' && name !== 'running') sea.cut(part, state.t);
    }
    const mesh = joined([parts.hull, parts.deck, parts.spars, parts.sails, parts.pennant, sea.draw(state.t, { view: VIEW, pixel_m, foam: clamp(area * 4, 0, 1), arms: 1, weight: clamp(0.11 / pixel_m, 0.55, 1) })], into);
    const ropes = [parts.standing, parts.running, parts.standing];
    return { mesh, ghosts: flip ? [...ropes, parts.running] : ropes, parts };
  }

  function progressOf(raw) {
    if (raw === null || raw === undefined) return 1;
    const n = Number(raw);
    if (!(String(raw).trim() !== '' && n >= 0 && n <= 1)) throw new RangeError(`<lumber-schooner> progress: "${raw}" is not a number from 0 to 1`);
    return n;
  }

  const NAMES = ['foresail', 'mainsail', 'mizzen', 'fore staysail', 'inner jib', 'outer jib'];
  const words = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);
  function describe(state) {
    const up = NAMES.filter((_, k) => state.hoist[k] > 0.98);
    const hoisting = NAMES.filter((_, k) => state.hoist[k] > 0.02 && state.hoist[k] <= 0.98);
    const rising = hoisting.length ? `the ${words(hoisting)} part way up` : '';
    const set = up.length === 6 ? 'under all six sails'
      : up.length ? `with ${up.length} of 6 sails set (${words(up)})${rising && ` and ${rising}`}`
        : rising ? `with ${rising}` : 'under bare poles';
    const heel = Math.round(state.heel), knots = Math.round(state.speed * KNOT);
    const lean = heel < 1 ? 'upright' : `heeled ${heel}\u00a0${heel === 1 ? 'degree' : 'degrees'} to leeward`;
    return `${state.gust_s > 0 ? 'A gust: the' : 'The'} schooner C.A. Thayer ${set}, ${lean}, ${knots ? `making ${knots}\u00a0knots` : 'riding to the swell'}.`;
  }

  C.schooner = { lamp, LBP_m, STATIONS, MASTS, SHROUDS, VIEW, halfAt, hoistOf, sails, fromSegment, ship, scene, water, boomDeg, rest, STILL, advance, progressOf, describe };
  if (!C.AtelierCreature) return;

  class LumberSchooner extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'progress'];
    get animal() { return 'Schooner'; }
    get action() { return 'Send a gust'; }
    get view() { return VIEW; }
    get progress() { return progressOf(this.getAttribute('progress')); }
    set progress(n) { this.setAttribute('progress', n); }

    reset() { this.sailing = rest(this.progress); this.drawn = this.progress; }
    pose() { this.sailing = STILL(this.progress); }
    step(dt_s, held) { this.sailing = advance(this.sailing, dt_s, held, this.progress); }
    build(mesh) {
      /* a still drawing has no hoist to watch: a changed progress shows at once, in the picture and the words */
      const progress = this.progress;
      if (this.motionless) this.sailing = STILL(progress);
      else if (this.paused && progress !== this.drawn) {
        const { t, run, heave, pitch } = this.sailing; /* the water and her ride on it stay where they were */
        this.sailing = { ...rest(progress), t, run, heave, pitch };
      }
      this.drawn = progress;
      const drawn = scene(this.sailing, VIEW.span[0] / (this.w || 1000) / (this.knobs?.scale || 1), this.flip, (this.frame ??= C.createMesh()), this.knobs?.light);
      mesh.v = drawn.mesh.v; mesh.i = drawn.mesh.i; /* empty so far: the view has no ground */
      return { ghosts: drawn.ghosts };
    }
    describe() { return describe(this.sailing); }
  }
  C.AtelierCreature.define('lumber-schooner', LumberSchooner);
})();
