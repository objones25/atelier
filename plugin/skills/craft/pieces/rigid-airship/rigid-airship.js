/* <rigid-airship>: LZ 129, a Zeppelin, in flight, its cover opened to show the gas cells.
   Needs atelier.js, then creature-geom.js, machine-geom.js, vehicle-geom.js, creature-base.js and turntable.js
   from ../../../creatures/assets/.
   Shape: David Fowler's drawings of LZ 129, hull diameters as printed, the rest read off them (estimated):
   https://voyagerglobal.us/wp-content/uploads/2021/08/Hindenburg-LZ-129-Detailed-Technical-Drawings-High-Resolution-by-David-Fowler.pdf.
   16 cells numbered from the stern, propellers: https://www.airships.net/hindenburg/hindenburg-design-technology/.
   Turn rate, control speeds, pitch drift and camera are design values. No insignia, name or registration.
   Metres. x toward the bow, y up, z to starboard; x 0 is station 124.5, halfway along. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, norm, cross, dot, len } = C.v;
  const RAD = Math.PI / 180, TAU = Math.PI * 2, DARK = 8, INK = 11, ACCENT = 4;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const toward = (from, to, most) => from + clamp(to - from, -most, most);
  /* y at x along [[x, y], ...], x rising */
  const keyed = (keys, x) => {
    let i = 1;
    while (i < keys.length - 1 && keys[i][0] < x) i++;
    const [a, va] = keys[i - 1], [b, vb] = keys[i];
    return lerp(va, vb, clamp((x - a) / (b - a), 0, 1));
  };
  const join = (...meshes) => { const out = C.createMesh(); for (const part of meshes) C.append(out, part); return out; };

  /* ---- hull: [station m, diameter m] from the drawing's last sheet ---- */

  const DIAMETERS = [[2, 0], [2.5, 2.2], [3.5, 3.8], [9, 9.1], [14.5, 12.7], [20, 15.9], [24.5, 18.3], [29, 20.5], [33.5, 22.6], [38, 24.6],
    [42.5, 26.3], [47, 28], [52, 29.6], [57, 31.2], [62, 32.6], [67, 33.8], [72, 34.8], [77, 35.8], [82, 36.6], [87, 37.3], [92, 38], [97, 38.6],
    [102, 39.2], [107, 39.7], [112.5, 40.1], [118, 40.4], [123.5, 40.7], [129, 41], [134.5, 41.2], [140, 41.2], [145.5, 41.2], [151, 41.2],
    [156.5, 41.2], [162, 41.1], [167.5, 40.8], [173, 40.4], [178, 39.9], [183, 39.4], [188, 38.9], [193, 38.3], [198, 37.5], [203, 36.4],
    [208, 35.1], [213, 33.5], [218, 31.6], [223, 29.3], [228, 26.4], [233, 22.4], [237, 18.5], [241, 13], [244.5, 5.9], [246.5, 0.8], [247, 0]];
  const STATIONS = DIAMETERS.map((d) => d[0]);
  const MAIN_RINGS = [20, 33.5, 47, 62, 77, 92, 107, 123.5, 140, 156.5, 173, 188, 203, 218, 233];
  const xOf = (s) => s - 124.5;
  const radiusAt = (s) => keyed(DIAMETERS, s) / 2;
  const SECTORS = 36, STEP_deg = 360 / SECTORS;
  /* θ from the top, toward starboard */
  const around = (s, deg, r = radiusAt(s)) => [xOf(s), r * Math.cos(deg * RAD), r * Math.sin(deg * RAD)];

  /* ---- gas ---- */

  const GAS_m3 = 200000;
  const volume = (from, to) => {
    const at = [from, ...STATIONS.filter((s) => s > from && s < to), to];
    return at.slice(1).reduce((sum, b, i) => {
      const a = at[i], p = radiusAt(a), q = radiusAt(b);
      return sum + Math.PI * (b - a) * (p * p + p * q + q * q) / 3;
    }, 0);
  };
  const ENDS = [3.5, ...MAIN_RINGS, 244.5];
  const raw = ENDS.slice(1).map((to, i) => volume(ENDS[i], to)), total = raw.reduce((a, b) => a + b, 0);
  const CELLS = raw.map((v, i) => ({ from: ENDS[i], to: ENDS[i + 1], volume_m3: v * GAS_m3 / total }));
  function filledOf(value) {
    const n = value === '' ? NaN : Number(value);
    if (!(n >= 0 && n <= CELLS.length)) throw new RangeError(`<rigid-airship> filled: "${value}" is not a number of cells from 0 to 16`);
    return n;
  }
  const cellFill = (filled, n) => clamp(filled - n + 1, 0, 1);
  const share = (filled) => CELLS.reduce((sum, c, i) => sum + c.volume_m3 * cellFill(filled, i + 1), 0) / GAS_m3;
  /* the hero, with no value, is opened over these */
  const BAYS = [8, 9, 10];

  /* ---- view and light ---- */

  const VIEW = { yaw: 24, pitch: -3, at: [0.5, -0.4, 0], span: [254, 65], radius: 135, ground: false };
  /* bow and stern on, the ship is a disc: the frame draws in and the camera levels, both eased with the angle */
  const endOnness = (turn_deg) => { const t = clamp((Math.abs(Math.sin((VIEW.yaw + turn_deg) * RAD)) - 0.7) / 0.3, 0, 1); return t * t * (3 - 2 * t); };
  function viewAt(turn_deg) {
    const k = endOnness(turn_deg);
    return k === 0 ? VIEW : { ...VIEW, pitch: lerp(VIEW.pitch, 0, k), span: VIEW.span.map((v) => v * lerp(1, 0.78, k)) };
  }
  const SIDES = ['starboard', 'starboard bow', 'bow', 'port bow', 'port', 'port quarter', 'stern', 'starboard quarter'];
  /* +1 when the starboard side faces the viewer */
  const nearSide = (turn_deg) => Math.cos((VIEW.yaw + turn_deg) * RAD) >= 0 ? 1 : -1;
  const towardEye = (turn_deg) => {
    const yaw = (VIEW.yaw + turn_deg) * RAD, pitch = VIEW.pitch * RAD;
    return [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  };
  /* the runtime's light at its default --creature-light of -38 degrees, which goes round with the camera */
  function lightAt(turn_deg) {
    const yaw = (VIEW.yaw + turn_deg) * RAD, az = -38 * RAD, el = 48 * RAD, to = towardEye(turn_deg);
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
    return norm(add(add(scale(right, Math.sin(az) * Math.cos(el)), [0, Math.sin(el), 0]), scale(to, Math.cos(az) * Math.cos(el))));
  }

  /* the normal at which creature-base strokes unshadowed metal to the given share of foreground colour, on paper
     (flip 0: shade is ink) or in white line (flip 1: light is ink). How a tone holds in every theme */
  function toner(turn_deg, flip) {
    const light = lightAt(turn_deg), eye = towardEye(turn_deg), across = norm(sub(eye, scale(light, dot(light, eye))));
    return (cover) => {
      const bright = flip ? Math.sqrt(clamp(cover, 0, 0.75) / 0.75) : 1 - clamp(cover, 0, 0.9) / 0.95;
      const ndl = clamp((clamp((bright - 0.18) / 0.8, 0, 1) ** (1 / 1.2) - 0.42) / 0.6, -0.7, 0.96);
      return add(scale(light, ndl), scale(across, Math.sqrt(1 - ndl * ndl)));
    };
  }
  /* 0 seen near end-on, where the cover is closed, to 1 from the side */
  const openness = (turn_deg) => {
    const t = clamp((Math.abs(Math.cos((VIEW.yaw + turn_deg) * RAD)) - 0.15) / 0.6, 0, 1);
    return t * t * (3 - 2 * t);
  };
  /* the opened band of θ, the same on both sides, growing from a slit as the ship comes side on */
  const band = (turn_deg) => { const half = 45 * openness(turn_deg); return [85 - half, 85 + half]; };

  /* ---- mesh helpers ---- */

  const hash = (a, b) => { const t = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return t - Math.floor(t); };
  /* a flat quad with its own vertices: corners in order, `uv` per corner */
  function facet(mesh, p, n, uv, material, w = 8) {
    const base = mesh.v.length / 10;
    p.forEach((q, i) => mesh.v.push(...q, ...n, uv[i][0], uv[i][1], w, material));
    mesh.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const normalOf = (a, b, c, d, out) => {
    const n = cross(sub(c, a), sub(d, b));
    if (!(len(n) > 1e-9)) return out;
    const u = norm(n);
    return dot(u, out) < 0 ? scale(u, -1) : u;
  };
  /* a ruled line: a three-sided tube with no caps, a quarter the vertices of C.bar. Ink takes no light */
  function ink(mesh, points, r) {
    for (let i = 1; i < points.length; i++) {
      const p = points[i - 1], d = sub(points[i], p);
      if (len(d) < 1e-3) continue;
      const t = norm(d), a = norm(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = norm(cross(t, a));
      const base = mesh.v.length / 10;
      for (const end of [p, points[i]]) for (const [u, v] of [[1.6, 0], [-0.8, 1.39], [-0.8, -1.39]]) mesh.v.push(...add(end, add(scale(a, u * r), scale(b, v * r))), 0, 1, 0, 0, 0, r, INK);
      for (let k = 0; k < 3; k++) { const n = (k + 1) % 3; mesh.i.push(base + k, base + n, base + 3 + n, base + k, base + 3 + n, base + 3 + k); }
    }
    return mesh;
  }

  /* ---- cover ---- */

  /* which stations are opened */
  const opening = (filled) => filled === null ? [CELLS[BAYS[0] - 1].from, CELLS[BAYS.at(-1) - 1].to] : [3.5, 244.5];
  const signed = (deg) => ((deg + 180) % 360 + 360) % 360 - 180;
  /* what is left of the sector t0..t1 once the opening, on both sides, is taken out */
  const left = (t0, t1, [lo, hi]) => [[lo, hi], [360 - hi, 360 - lo]].reduce((pieces, [a, b]) => pieces.flatMap(([p, q]) =>
    q <= a || p >= b ? [[p, q]] : [[p, Math.min(q, a)], [Math.max(p, b), q]].filter(([x, y]) => y - x > 0.05)), [[t0, t1]]);

  function hull(filled = null, turn_deg = 0, fine = true, flip = 0) {
    const mesh = C.createMesh(), side = nearSide(turn_deg), light = lightAt(turn_deg), [from, to] = opening(filled);
    const opened = band(turn_deg), shut = opened[1] - opened[0] < 0.1;
    const crowd = endOnness(turn_deg), spread = 1 - 0.55 * crowd; /* seen end-on, fewer and fainter strokes */
    for (let i = 0; i < STATIONS.length - 1; i++) {
      const a = STATIONS[i], b = STATIONS[i + 1], mid = (a + b) / 2, cut = !shut && mid > from && mid < to;
      for (let k = 0; k < SECTORS; k++) {
        const t0 = k * STEP_deg, t1 = t0 + STEP_deg, tm = t0 + STEP_deg / 2;
        const pieces = cut ? left(t0, t1, opened) : [[t0, t1]];
        if (!pieces.length) continue;
        const p = [around(a, t0), around(b, t0), around(b, t1), around(a, t1)];
        const out = [0, Math.cos(tm * RAD), Math.sin(tm * RAD)];
        let n = normalOf(...p, out);
        const inside = cut && signed(tm) * side < 0; /* the far lining, seen through the opening */
        if (inside) n = scale(n, -1);
        /* every panel of fabric takes the light its own way; a band of bare paper runs above the middle, and the
           belly takes some light back from below so the cars stand off it, more where the drawing is small */
        const bare = inside ? 0.45 : clamp(1 - Math.abs(signed(tm) * side - 40) / 22, 0, 1) * 0.85 + clamp((Math.abs(signed(tm)) - 115) / 40, 0, 1) * (fine ? 0.3 : 0.8);
        n = norm(add(add(n, scale(light, bare)), scale([hash(i, k) - 0.5, hash(k, i) - 0.5, hash(i + 7, k) - 0.5], inside ? 0.04 : 0.17)));
        /* toward the light is paler on paper and whiter in white line, so end-on it leans the other way there */
        n = norm(add(n, scale(light, (flip ? -0.7 : 1.1) * crowd)));
        const v0 = ((inside ? k + 40 : k) * 3.6 + hash(3, k) * 0.7) * spread;
        for (const [from_deg, to_deg] of pieces) {
          const f = (from_deg - t0) / STEP_deg, g = (to_deg - t0) / STEP_deg;
          const on = (q, r, h) => add(q, scale(sub(r, q), h));
          const c = [on(p[0], p[3], f), on(p[1], p[2], f), on(p[1], p[2], g), on(p[0], p[3], g)];
          const v1 = v0 + 3.6 * f * spread, v2 = v0 + 3.6 * g * spread;
          facet(mesh, c, n, [[c[0][0], v1], [c[1][0], v1], [c[2][0], v2], [c[3][0], v2]], C.METAL);
        }
      }
    }
    return mesh;
  }

  /* the lines of the cover, and behind the opening the girders, rings and wires. Toward end-on they crowd into a
     disc, so they thin, and every other one goes; a small drawing has half the seams */
  function frame(filled, turn_deg = 0, fine = true) {
    const mesh = C.createMesh(), [from, to] = opening(filled), [lo, hi] = band(turn_deg), crowd = endOnness(turn_deg);
    const within = (deg) => hi - lo > 0.1 && Math.abs(signed(deg)) > lo && Math.abs(signed(deg)) < hi;
    const proud = (s) => radiusAt(s) * 1.001 + 0.03;
    const thin = 1 - 0.6 * crowd;
    for (let k = 0; k < SECTORS; k++) {
      if (k % 2 && (!fine || crowd > 0.5)) continue;
      const deg = k * STEP_deg;
      let run = [];
      const flush = (r) => { if (run.length > 1) ink(mesh, run, r * thin); run = []; };
      for (const s of STATIONS) {
        if (s >= from && s <= to && within(deg) && k % 2) { flush(0.075); continue; }
        if (k % 6 && radiusAt(s) < 14 * crowd) { flush(0.075); continue; }
        run.push(around(s, deg, proud(s)));
        if (run.length > 1 && radiusAt(s) < 12) flush(0.03), run.push(around(s, deg, proud(s)));
      }
      flush(0.075);
    }
    STATIONS.slice(1, -1).forEach((s, i) => {
      const main = MAIN_RINGS.includes(s), shown = s >= from && s <= to;
      if (!main && (!fine || (crowd > 0.5 && i % 2))) return;
      const r = (main ? 0.13 : 0.06) * thin;
      let run = [];
      for (let k = 0; k <= SECTORS; k++) {
        const deg = k * STEP_deg;
        /* across the opening only the main rings stay: they are the frame */
        if (shown && !main && within(deg - STEP_deg / 2)) { ink(mesh, run, r); run = []; }
        run.push(around(s, deg, proud(s)));
      }
      ink(mesh, run, r);
    });
    return mesh;
  }

  /* what stands inside: the wire bulkhead at each main ring, the shear wires and the two corridors */
  function inner(filled, turn_deg = 0, flip = 0) {
    const mesh = C.createMesh(), side = nearSide(turn_deg), [from, to] = opening(filled);
    const wire = flip ? 0.6 : 1; /* in white line the wires are the light, and would fill an empty bay */
    const full = (n) => filled === null ? BAYS.includes(n) : cellFill(filled, n) === 1;
    MAIN_RINGS.forEach((s, i) => {
      if (s < from || s > to) return;
      const r = radiusAt(s) * 0.97;
      ink(mesh, Array.from({ length: 19 }, (_, k) => around(s, k * 20, r)), 0.2);
      if (full(i + 1) && full(i + 2)) return;
      for (let k = 0; k < 12; k++) ink(mesh, [[xOf(s), 0, 0], around(s, k * 30, r)], 0.03 * wire);
    });
    CELLS.forEach((c, i) => {
      if (c.from < from || c.to > to || full(i + 1)) return;
      for (let k = 2; k < 18; k += 3) {
        const a = -side * k * 10, b = -side * (k + 3) * 10;
        ink(mesh, [around(c.from, a, radiusAt(c.from) * 0.99), around(c.to, b, radiusAt(c.to) * 0.99)], 0.035 * wire);
        ink(mesh, [around(c.from, b, radiusAt(c.from) * 0.99), around(c.to, a, radiusAt(c.to) * 0.99)], 0.035 * wire);
      }
    });
    const along = STATIONS.filter((s) => s >= Math.max(from, 9) && s <= Math.min(to, 241));
    for (const [y, z] of [[1.3, 0], [-0.7, 1.1], [-0.7, -1.1]]) ink(mesh, along.map((s) => [xOf(s), y, z]), 0.09);
    const keel = (s, y, z) => [xOf(s), -radiusAt(s) * 0.94 + y, z];
    for (const z of [1.4, -1.4]) ink(mesh, along.map((s) => keel(s, 0, z)), 0.11);
    ink(mesh, along.map((s) => keel(s, 1.7, 0)), 0.11);
    for (const s of along) ink(mesh, [keel(s, 0, 1.4), keel(s, 1.7, 0), keel(s, 0, -1.4), keel(s, 0, 1.4)], 0.07);
    return mesh;
  }

  /* one bag of gas, bulging between its rings, the slack of its belly hanging in folds. Gas gathers at the top,
     so a part-full cell is taut above and drawn up from below */
  const BAG_AT = [0, 0.03, 0.08, 0.14, 0.2, 0.26, 0.32, 0.38, 0.44, 0.5, 0.56, 0.62, 0.68, 0.74, 0.8, 0.86, 0.92, 0.97, 1], BAG_SIDES = 24;
  function cell(mesh, n, fill, material, { tone, side, flip, fine }) {
    const c = CELLS[n - 1], gap = Math.min(0.7, (c.to - c.from) * 0.08);
    /* the point of the bag at share `t` of its length and `a` radians from the top */
    const at = (t, a) => {
      const s = lerp(c.from + gap, c.to - gap, t), slack = clamp((Math.abs(a) / RAD - 100) / 50, 0, 1);
      const fold = slack * (0.5 + 0.5 * Math.sin(Math.abs(a) * 7 + t * 5 + n * 2.1));
      const r = radiusAt(s) * (0.78 + 0.17 * Math.sin(Math.PI * t) ** 0.6 - 0.07 * fold);
      return [xOf(s), r * Math.cos(a), r * Math.sin(a)];
    };
    /* on paper: a bare lit shoulder, lines thickening down and toward the ends, a few narrow dark pleats low in the
       slack. In white line the strokes are the light, and gather on the shoulder instead */
    const cover = (t, a) => {
      const shine = Math.exp(-(((a / RAD * side - 52) / 28) ** 2) - ((t - 0.46) / 0.3) ** 2);
      const deg = Math.abs(a) / RAD, slack = clamp((deg - 90) / 30, 0, 1), fold = TAU * (3 * t + 0.6 * t * t) + n * 2.1;
      if (flip) return 0.55 + 0.2 * shine - 0.1 * clamp((deg - 95) / 75, 0, 1) + slack * 0.11 * Math.sin(fold + Math.abs(a));
      const down = clamp((deg - 55) / 70, 0, 1), crease = slack * Math.max(0, Math.sin(fold + 2 * Math.abs(a))) ** 4;
      return 0.22 + 0.55 * down + 0.16 * (2 * t - 1) ** 2 - 0.18 * shine + 0.3 * crease;
    };
    const rows = BAG_AT.map((t) => {
      const mid = at(t, 0), half = Math.acos(clamp(1 - 2 * fill, -1, 1));
      return Array.from({ length: BAG_SIDES + 1 }, (_, j) => {
        const a = lerp(-half, half, j / BAG_SIDES), p = at(t, a), u = a * mid[1];
        /* strokes hang across the bay like loose cloth, deeper toward the belly, never two bags alike */
        const gore = Math.floor(j / 4), y = p[1] + (1.5 + 2 * hash(n, 1)) * (1.2 - 0.5 * Math.cos(a)) * 4 * t * (1 - t);
        /* on paper the lines are fine and evenly pitched, or they band like a pattern printed on the bag. In white line
           the spacing opens and closes */
        const v = flip ? y + 0.9 * Math.sin(y * 0.37 + n * 1.7) + 0.35 * Math.sin(y * 0.9 + t * 4 + n) + (hash(n, 2) - 0.5) * 5 * (t - 0.5)
          : 1.4 * (y + 0.25 * Math.sin(y * 0.37 + n * 1.7));
        return { p, n: tone(cover(t, a) + (hash(gore, n) - 0.5) * 0.1), u, v };
      });
    });
    const push = (a, b, d, e) => {
      const base = mesh.v.length / 10;
      for (const q of [a, b, d, e]) mesh.v.push(...q.p, ...q.n, q.u, q.v, 8, material);
      mesh.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const dull = tone(flip ? 0.45 : 0.7);
    /* the skin shares its vertices: the rows are close enough together that four a face would break the budget */
    const skin_at = mesh.v.length / 10, across = BAG_SIDES + 1;
    for (const q of rows.flat()) mesh.v.push(...q.p, ...q.n, q.u, q.v, 8, material);
    for (let i = 0; i < rows.length - 1; i++) {
      for (let j = 0; j < BAG_SIDES; j++) {
        const a = skin_at + i * across + j, b = a + across;
        mesh.i.push(a, b, b + 1, a, b + 1, a + 1);
      }
      if (fill < 1) { /* the slack underside */
        push(...[rows[i][0], rows[i + 1][0], rows[i + 1][BAG_SIDES], rows[i][BAG_SIDES]].map((q) => ({ p: q.p, n: dull, u: q.p[2], v: q.p[0] })));
      }
    }
    for (const row of [rows[0], rows.at(-1)]) {
      const y = row.reduce((sum, q) => sum + q.p[1], 0) / row.length, most = radiusAt(row[0].p[0] + 124.5);
      /* the end of a bag sags too: its strokes droop toward the rim, never ruled straight across */
      const hang = (p) => ({ p, n: dull, u: p[2], v: p[1] + 5 * (p[2] / most) ** 2 });
      const half_way = (q) => hang([q.p[0], (q.p[1] + y) / 2, q.p[2] / 2]), centre = hang([row[0].p[0], y, 0]);
      for (let j = 0; j < BAG_SIDES; j++) {
        const a = hang(row[j].p), b = hang(row[j + 1].p), c = half_way(row[j]), d = half_way(row[j + 1]);
        push(centre, c, d, d);
        push(c, a, b, d);
      }
    }
    if (!fine) return;
    /* creases: the loose cloth sags from ring to ring, lower in the middle of the bay */
    const half = Math.acos(clamp(1 - 2 * fill, -1, 1)) / RAD;
    C.row(3, { seed: n, jitter: 0.8 }).forEach((f, k) => {
      const start = half * lerp(0.56, 0.82, f), droop = half * (0.1 + 0.05 * hash(n, k));
      const from = 0.04 + 0.12 * hash(k, n), to = 0.96 - 0.12 * hash(n + k, 3);
      ink(mesh, Array.from({ length: 9 }, (_, i) => {
        const t = lerp(from, to, i / 8), p = at(t, side * (start + droop * Math.sin(Math.PI * i / 8)) * RAD), out = norm([0, p[1], p[2]]);
        return add(p, scale(out, 0.2));
      }), 0.07 + 0.03 * hash(k, n + 1));
    });
  }
  function gas(filled, turn_deg = 0, flip = 0, fine = true) {
    const mesh = C.createMesh(), how = { tone: toner(turn_deg, flip), side: nearSide(turn_deg), flip, fine };
    if (filled === null) { for (const n of BAYS) cell(mesh, n, 1, C.METAL, how); return mesh; }
    for (let n = 1; n <= Math.ceil(filled); n++) {
      const full = cellFill(filled, n);
      cell(mesh, n, full, full < 1 ? ACCENT : C.METAL, how);
    }
    return mesh;
  }

  /* ---- tail ---- */

  /* upper and lower fin as [station, height from the axis], from the drawing; the side fins repeat the upper one */
  const UPPER = {
    edge: [[20, 21.8], [34, 21.8], [38.8, 21.6], [42.4, 20.9], [46, 19.5], [49.3, 17.4], [52, 14.8]], hinge: [[19.5, 8.3], [20, 21.8]],
    rudder: [[[19.2, 8.3], [13.8, 6.9]], [[19.2, 15], [14.9, 13.6]], [[19.2, 20.8], [16.1, 20.8]], [[19.2, 21.8], [17.3, 21.8]]],
  };
  const LOWER = {
    edge: [[20, 20.4], [33.3, 21.5], [37.3, 21.6], [42.4, 21], [46, 19.8], [49.3, 17.9], [52, 14.8]], hinge: [[19.8, 7.7], [20, 20.4]],
    rudder: [[[19.2, 7.7], [13.8, 6.8]], [[19.2, 13.5], [14.8, 13]], [[19.2, 19.1], [15.8, 19.1]], [[19.2, 20.3], [17, 20.2]]],
  };
  /* (station, height, thickness) to the fin that stands up, down, to starboard or to port */
  const PLANES = {
    top: (s, h, t) => [xOf(s), h, t], bottom: (s, h, t) => [xOf(s), -h, t],
    starboard: (s, h, t) => [xOf(s), t, h], port: (s, h, t) => [xOf(s), -t, -h],
  };
  const thick = (s, h, root_h) => keyed([[20, 0.85], [40, 2], [47, 1.3], [52, 0.15]], s) * lerp(1, 0.22, clamp((h - root_h) / (21.8 - root_h), 0, 1));

  function skin(mesh, rows, out) {
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i].length - 1; j++) {
      const p = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]];
      facet(mesh, p, normalOf(...p, out), p.map((q) => [q[0], Math.hypot(q[1], q[2])]), C.METAL);
    }
  }

  function fin(mesh, plane, shape) {
    const at = PLANES[plane], stations = [20, 23, 27, 33.5, 38.8, 42.4, 46, 49.3, 52];
    const root = (s) => radiusAt(s) - 0.5, top = (s) => keyed(shape.edge, s);
    const point = (s, f, way) => { const h = lerp(root(s), Math.max(root(s), top(s)), f); return at(s, h, way * thick(s, h, root(s))); };
    for (const way of [1, -1]) {
      const out = sub(at(30, 15, way * 9), at(30, 15, 0));
      skin(mesh, stations.map((s) => [0, 0.34, 0.67, 1].map((f) => point(s, f, way))), norm(out));
      /* the girders under the fabric show as lines that close up toward the tip */
      for (const f of [0.24, 0.45, 0.66, 0.85]) ink(mesh, stations.map((s) => add(point(s, f, way), scale(norm(out), 0.08))), 0.05);
      for (const s of [27, 33.5, 40]) ink(mesh, [0, 0.34, 0.67, 0.97].map((f) => add(point(s, f, way), scale(norm(out), 0.09))), s === 33.5 ? 0.09 : 0.06);
    }
    skin(mesh, stations.map((s) => [point(s, 1, 1), point(s, 1, -1)]), norm(sub(at(30, 30, 0), at(30, 0, 0))));
    ink(mesh, stations.map((s) => at(s, Math.max(root(s), top(s)) - 0.16, 0)), 0.11);
    ink(mesh, [0, 0.5, 1].map((f) => at(20, lerp(root(20), top(20) - 0.6, f), 0)), 0.3); /* the fin's side of the hinge */
  }

  function fins() {
    const mesh = C.createMesh();
    fin(mesh, 'top', UPPER); fin(mesh, 'bottom', LOWER); fin(mesh, 'starboard', UPPER); fin(mesh, 'port', UPPER);
    return mesh;
  }

  /* a rudder or elevator: a wedge from the hinge to a sharp trailing edge, turned `deg` about its hinge line.
     Given a `tone`, it darkens as it is put over, so a small swing still reads against the fin */
  function surface(plane, shape, deg, positive, tone, flip) {
    const at = PLANES[plane], mesh = C.createMesh(), root_h = shape.hinge[0][1] - 1;
    const half = (h) => thick(20, h, root_h) * 0.95;
    for (const way of [1, -1]) {
      const out = norm(sub(at(17, 14, way * 9), at(17, 14, 0)));
      const rows = shape.rudder.map(([hinge, te]) => [at(hinge[0], hinge[1], way * half(hinge[1])), at(te[0], te[1], way * 0.04)]);
      const before = mesh.v.length;
      skin(mesh, rows, out);
      if (tone) {
        const n = tone(lerp(flip ? 0.12 : 0.08, flip ? 0.72 : 0.8, Math.abs(deg) / RUDDER_MAX));
        for (let i = before; i < mesh.v.length; i += 10) mesh.v.splice(i + 3, 3, ...n);
      }
      for (const f of [0.55]) ink(mesh, rows.map(([p, q]) => add(add(p, scale(sub(q, p), f)), scale(out, 0.07))), 0.045);
      const lengthwise = (i) => [rows[i][0], rows[i][1]].map((q) => add(q, scale(out, 0.07)));
      ink(mesh, lengthwise(1), 0.05); ink(mesh, lengthwise(2), 0.05);
    }
    ink(mesh, shape.rudder.map(([[s, h]]) => at(s, Math.min(h, 21.25), 0)), 0.3);
    for (const [i, in_m] of [[0, -0.3], [shape.rudder.length - 1, 0.3]]) ink(mesh, shape.rudder[i].map(([s, h], end) => at(s + end * 0.25, h - in_m, 0)), 0.18);
    ink(mesh, shape.rudder.map(([, te]) => at(te[0] + 0.2, Math.min(te[1], 21.5), 0)), 0.18);
    const [a, b] = shape.hinge.map(([s, h]) => at(s, h, 0));
    let axis = norm(sub(b, a));
    if (dot(axis, positive) < 0) axis = scale(axis, -1);
    return C.turn(mesh, a, axis, deg);
  }
  function surfaces({ rudder_deg, elevator_deg }, turn_deg = 0, flip = 0) {
    const tone = toner(turn_deg, flip);
    return {
      rudder_top: surface('top', UPPER, rudder_deg, [0, 1, 0], tone, flip), rudder_bottom: surface('bottom', LOWER, rudder_deg, [0, 1, 0], tone, flip),
      elevator_port: surface('port', UPPER, elevator_deg, [0, 0, -1]), elevator_starboard: surface('starboard', UPPER, elevator_deg, [0, 0, -1]),
    };
  }

  /* ---- cars ---- */

  /* `station` is the propeller's plane; the car reaches 6.6 m ahead of it */
  const CARS = [[138.9, -13.5, 20.1, 4], [138.9, -13.5, -20.1, 4], [90.8, -17.6, 14.9, 3], [90.8, -17.6, -14.9, 3]]
    .map(([station, h, z, toe_deg]) => ({ station, h, z, toe_deg }));
  const PROP = { n: 4, d_m: 6, rpm: 675, shown_rps: C.displayRate(675 / 60, 4, { limit: 8 }) };

  /* paints everything from vertex `from` solid foreground colour: what a small drawing can still show */
  const solid = (mesh, from = 0) => { for (let i = from; i < mesh.v.length; i += 10) { mesh.v[i + 8] = 0; mesh.v[i + 9] = INK; } };
  function car({ station, h, z, toe_deg }, fine) {
    const mesh = C.createMesh(), x = xOf(station), y = h + 0.45;
    C.lathe(mesh, [[0, 0.3], [0.28, 0.3, 1], [0.7, 1.1], [1.15, 2.2], [1.42, 3.4], [1.45, 4.4], [1.32, 5.4], [1.0, 6.15, 1], [0.55, 6.5], [0, 6.6]], { axis: 'x', segments: 18 });
    for (let i = 0; i < mesh.v.length; i += 10) { mesh.v[i] += x; mesh.v[i + 1] += y; mesh.v[i + 2] = mesh.v[i + 2] * 0.86 + z; }
    /* a small drawing shows the car as one solid mark, a third larger than life */
    if (!fine) { solid(mesh); for (let i = 0; i < mesh.v.length; i += 10) [x + 3.3, y, z].forEach((c, k) => { mesh.v[i + k] = c + (mesh.v[i + k] - c) * 1.35; }); }
    /* ruled along its top, belly and flanks so a pale car stands off the cover; one ring at the radiator doors */
    const LINE = [[0.3, 0.3], [1.1, 0.72], [2.2, 1.17], [3.4, 1.44], [4.4, 1.47], [5.4, 1.34], [6.15, 1.02], [6.6, 0.1]];
    if (fine) for (const [up, out] of [[1, 0], [-1, 0], [0, 0.86], [0, -0.86]]) ink(mesh, LINE.map(([dx, r]) => [x + dx, y + up * r, z + out * r]), 0.14);
    if (fine) ink(mesh, Array.from({ length: 19 }, (_, k) => [x + 5.4, y + 1.35 * Math.cos(k * TAU / 18), z + 1.17 * Math.sin(k * TAU / 18)]), 0.09);
    C.turn(mesh, [x + 3.3, y, z], [0, 1, 0], -Math.sign(z) * toe_deg);
    C.spar(mesh, [x + 0.35, h, z], [x - 0.2, h, z], 0.35, 0.1, DARK);
    /* three struts and two wires to the hull */
    const bearing = Math.atan2(z, h) / RAD;
    for (const [dx, deg, r] of [[1.8, 6, 0.36], [4.6, 4, 0.36], [3.2, -9, 0.28]]) C.bar(mesh, [x + dx, y + 0.5, z - Math.sign(z) * 0.6], around(station + dx, bearing + Math.sign(z) * deg, radiusAt(station + dx) - 0.1), r);
    for (const [dx, deg] of [[1.2, -18], [5.2, -18]]) ink(mesh, [[x + dx, y + 1.2, z], around(station + dx, bearing + Math.sign(z) * deg)], 0.1);
    return mesh;
  }
  const cars = (fine = true) => join(...CARS.map((c) => car(c, fine)));
  function propellers(t_s, fine = true) {
    const mesh = C.createMesh();
    for (const { station, h, z } of CARS) {
      C.propeller(mesh, { at: [xOf(station), h, z], axis: [1, 0, 0], n: PROP.n, d: PROP.d_m, chord: fine ? 1 : 1.8, rps: PROP.rpm / 60, t_s, limit: 8, root_deg: 50, tip_deg: 30, material: DARK });
      if (!fine) solid(mesh);
    }
    return mesh;
  }

  /* the control car: boat shaped, pointed aft, its sides flaring up into the hull */
  const CAR_ROWS = [[198.6, 0.05, -18.7], [200, 1.1, -19.9], [202, 1.7, -20.55], [205, 1.9, -20.7], [208, 1.8, -20.65], [209.6, 1.35, -20.2], [210.4, 0.55, -19.5]];
  const carTop = (s) => -radiusAt(s) + 0.3;
  function controlCar(fine = true) {
    const mesh = C.loftHull(C.createMesh(), CAR_ROWS.map(([s, b, low]) => ({
      x: xOf(s), half: [[low, 0], [low + 0.2, b * 0.62], [low + 0.9, b * 0.88], [carTop(s), b]],
    })));
    if (!fine) { solid(mesh); wheel(mesh, 203.4, -21.4, 0.9); return mesh; }
    /* one framed band of windows, mullions unevenly spaced */
    for (const w of [1, -1]) {
      const at = (s, y) => {
        const b = keyed(CAR_ROWS.map((r) => [r[0], r[1]]), s), low = keyed(CAR_ROWS.map((r) => [r[0], r[2]]), s);
        return [xOf(s), y, w * (keyed([[low + 0.2, b * 0.62], [low + 0.9, b * 0.88], [carTop(s), b]], y) + 0.06)];
      };
      const run = [200, 201.5, 203.5, 206, 208, 209.6];
      for (let i = 1; i < run.length; i++) {
        facet(mesh, [at(run[i - 1], -19.55), at(run[i], -19.55), at(run[i], -18.6), at(run[i - 1], -18.6)], [0, 0, w],
          [[0, -0.5], [2, -0.5], [2, 0.5], [0, 0.5]], C.GLASS, 1);
      }
      for (const y of [-19.55, -18.6]) ink(mesh, run.map((s) => at(s, y)), 0.08);
      for (const t of C.row(8, { seed: 3 })) ink(mesh, [at(lerp(200, 209.6, t), -19.55), at(lerp(200, 209.6, t), -18.6)], 0.06);
    }
    wheel(mesh, 203.4, -21.4, 0.7);
    return mesh;
  }
  function wheel(mesh, s, y, r) {
    C.lathe(mesh, [[r * 0.45, -0.25, 1], [r, -0.2], [r, 0.2], [r * 0.45, 0.25, 1]], { axis: 'z', at: [xOf(s), y, 0], material: C.RUBBER, segments: 16 });
    for (const dx of [-0.7, 0.7]) C.bar(mesh, [xOf(s), y, 0], [xOf(s) + dx, y + 1.3, 0], 0.09, INK);
  }

  /* passenger windows, the mooring cone, the gas vents along the top and the tail wheel */
  function details(fine = true) {
    const mesh = C.createMesh();
    const panes = (hi, lo, n, seed) => {
      const cuts = [0, ...C.row(n - 1, { seed, jitter: 0.25 }), 1];
      for (const w of [1, -1]) for (let i = 0; i < n; i++) {
        const at = (f, edge) => {
          const s = lerp(173.2, 187.8, f), y = lerp(edge[0], edge[1], f), r = radiusAt(s) + 0.08;
          return around(s, w * Math.acos(clamp(y / r, -1, 1)) / RAD, r);
        };
        const a = cuts[i] + 0.008, b = cuts[i + 1] - 0.008;
        const p = [at(a, lo), at(b, lo), at(b, hi), at(a, hi)];
        const from = mesh.v.length;
        facet(mesh, p, normalOf(...p, [0, -0.7, w * 0.7]), [[0, 0], [1, 0], [1, 1], [0, 1]], DARK);
        if (!fine) solid(mesh, from);
        else { ink(mesh, [p[3], p[2]], 0.08); ink(mesh, [p[0], p[1]], 0.08); }
      }
    };
    if (fine) {
      panes([-15, -14.3], [-16, -15.4], 10, 2);
      panes([-18.2, -18.1], [-18.9, -18.8], 8, 9);
    } else panes([-14.6, -13.9], [-16.8, -16.2], 4, 2); /* four bold lights, taller than life */
    C.lathe(mesh, [[0.7, 0], [0.45, 0.9, 1], [0.6, 1.1], [0, 1.8]], { axis: 'x', at: [xOf(246.4), 0, 0], segments: 10 });
    for (const s of [69, 180, 221]) C.lathe(mesh, [[1.5, -0.4], [1.2, 0.35], [0, 0.75]], { at: [xOf(s), radiusAt(s), 0], segments: 12 });
    wheel(mesh, 36.5, -22.2, 0.65);
    return mesh;
  }

  /* ---- flight ---- */

  const RUDDER_MAX = 20, RATE_MAX_dps = 1, ANSWER_s = 5, SERVO_dps = 8, DRIFT_deg = 0.45, DRIFT_Hz = 0.1;
  /* LEAD_s: the helm is over this long before the ship is seen to answer */
  const LEAD_s = 5, OUT_deg = 9, OUT_MAX_s = 22, REST_s = 6, FILL_ps = 4;
  const rest = (filled = null) => ({ mode: 'cruise', t_s: 0, clock_s: 0, wait_s: 0, rudder_deg: 0, elevator_deg: 0, rate_dps: 0, heading_deg: 0, pitch_deg: 0, filled });
  const still = (filled = null) => ({ ...rest(filled), still: true, mode: 'turn', rudder_deg: -18, rate_dps: -0.5, heading_deg: -5 });

  function advance(now, dt_s, held, filled = now.filled) {
    /* the still is posed mid-turn: when motion returns it cruises, and turns only when asked */
    const s = { ...now, mode: now.still ? 'cruise' : now.mode, still: false, clock_s: now.clock_s + dt_s, t_s: now.t_s + dt_s, wait_s: Math.max(0, now.wait_s - dt_s) };
    const enter = (mode) => { s.mode = mode; s.t_s = 0; };
    if (s.mode === 'cruise' && held && !s.wait_s) enter('turn');
    else if (s.mode === 'turn' && (s.heading_deg <= -OUT_deg || s.t_s > OUT_MAX_s)) enter('back');
    else if (s.mode === 'back' && Math.abs(s.heading_deg) < 0.6 && Math.abs(s.rate_dps) < 0.15) { enter('cruise'); s.wait_s = REST_s; }
    /* the helmsman holds the course, or puts the rudders hard over to port */
    const want = s.mode === 'turn' ? -RUDDER_MAX : clamp(-3 * s.heading_deg - 25 * s.rate_dps, -RUDDER_MAX, RUDDER_MAX);
    s.rudder_deg = toward(s.rudder_deg, want, SERVO_dps * dt_s);
    const answering = s.mode === 'turn' && s.t_s < LEAD_s ? 0 : s.rudder_deg / RUDDER_MAX * RATE_MAX_dps;
    s.rate_dps += (answering - s.rate_dps) * Math.min(1, dt_s / ANSWER_s);
    s.heading_deg += s.rate_dps * dt_s;
    s.pitch_deg = DRIFT_deg * Math.sin(TAU * DRIFT_Hz * s.clock_s);
    s.elevator_deg = toward(s.elevator_deg, clamp(-12 * s.pitch_deg, -RUDDER_MAX, RUDDER_MAX), SERVO_dps * dt_s);
    s.filled = filled === null || s.filled === null ? filled : toward(s.filled, filled, FILL_ps * dt_s);
    return s;
  }

  /* ---- a frame ---- */

  /* built once per drawing size and never written to, so every ship shares them */
  const fixed = {};
  const fixedParts = (fine) => fixed[fine] ??= join(fins(), cars(fine), controlCar(fine), details(fine));
  /* the cover, its lines and the inside change only with the side it is seen from, the opening and the gas. Kept on
     the ship's own `into`: one cache for the page made two ships rebuild each other every frame */
  function shell(into, filled, turn_deg, fine, flip) {
    const key = `${filled} ${turn_deg} ${fine} ${flip}`;
    if (into.key !== key) {
      into.key = key;
      into.shell = join(fixedParts(fine), hull(filled, turn_deg, fine, flip), frame(filled, turn_deg, fine), inner(filled, turn_deg, flip), gas(filled, turn_deg, flip, fine));
    }
    return into.shell;
  }

  const PIVOT_x = VIEW.at[0];
  /* pitched about the middle, then yawed: one pass over the frame's own vertices */
  function attitude(mesh, pitch_deg, heading_deg) {
    const cp = Math.cos(pitch_deg * RAD), sp = Math.sin(pitch_deg * RAD), cy = Math.cos(-heading_deg * RAD), sy = Math.sin(-heading_deg * RAD), v = mesh.v;
    for (let i = 0; i < v.length; i += 10) {
      for (let k = i; k <= i + 3; k += 3) {
        const o = k === i ? PIVOT_x : 0, x = v[k] - o, y = v[k + 1], z = v[k + 2];
        const x1 = x * cp - y * sp, y1 = x * sp + y * cp;
        v[k] = x1 * cy + z * sy + o; v[k + 1] = y1; v[k + 2] = z * cy - x1 * sy;
      }
    }
    return mesh;
  }

  /* copies the meshes one after another into `into`, whose arrays are kept from frame to frame: joining them in
     turn copied the hull once for every part after it, and left the collector a fresh megabyte each time */
  function assemble(into, meshes) {
    const { v, i } = into;
    let at = 0, index = 0;
    for (const mesh of meshes) {
      const base = at / 10, from = mesh.v, list = mesh.i;
      for (let k = 0; k < from.length; k++) v[at++] = from[k];
      for (let k = 0; k < list.length; k++) i[index++] = list[k] + base;
    }
    v.length = at; i.length = index;
    return into;
  }

  function scene(state, turn_deg = 0, fine = true, flip = 0, into = C.createMesh()) {
    const gauge = state.filled === null ? null : Math.round(state.filled * 20) / 20;
    const mesh = assemble(into, [shell(into, gauge, turn_deg, fine, flip), ...Object.values(surfaces(state, turn_deg, flip)), propellers(state.clock_s, fine)]);
    attitude(mesh, state.pitch_deg, state.heading_deg);
    return { mesh, view: viewAt(turn_deg) };
  }

  /* ---- words ---- */

  const RATES = `Propellers ${PROP.rpm}\u00a0rpm, drawn at ${PROP.shown_rps * 60}\u00a0rpm.`;
  function describe(state, turn_deg = 0) {
    const off = Math.round(Math.abs(state.heading_deg));
    const doing = state.mode === 'turn' ? (Math.abs(state.heading_deg) < 0.5 ? 'rudders to port, the ship not yet answering'
      : `rudders to port, the ship answering slowly, ${off}\u00a0degrees off its course`)
      : state.mode === 'back' ? `rudders turning it back to its course, ${off}\u00a0degrees to go` : 'cruising, the elevators holding it level';
    const n = state.filled === null ? null : Math.round(state.filled * 10) / 10;
    const [lo, hi] = band(turn_deg), shut = hi - lo < 0.1; /* as hull() decides it */
    const cells = n === null ? (shut ? 'Seen end-on, its cover shows no opening.' : 'Its cover is opened over three of the 16 gas cells.')
      : `${n} of 16 gas cells filled, from the stern forward, ${Math.round(share(n) * 100)}\u00a0percent of the gas.`;
    return `LZ 129 Zeppelin, ${doing}. ${cells} Seen from the ${C.turntable.viewedFrom(SIDES, VIEW.yaw + turn_deg)}. ${RATES}`;
  }

  C.rigidAirship = {
    MAIN_RINGS, CELLS, CARS, SIDES, PROP, VIEW, xOf, radiusAt, lightAt, filledOf, cellFill, share,
    hull, frame, fins, surfaces, cars, controlCar, gas, propellers, rest, still, advance, scene, describe,
  };
  if (!C.AtelierCreature) return;

  class RigidAirship extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'filled'];
    get animal() { return 'LZ 129 Zeppelin'; }
    get action() { return 'Steer to port'; }
    get view() { return viewAt(this.turn); }
    /* cells, or null when the page gives none */
    get filled() { const raw = this.getAttribute('filled'); return raw === null ? null : filledOf(raw); }
    set filled(value) { this.setAttribute('filled', value); }

    reset() { this.flight = rest(this.filled); }
    pose() { this.flight = still(this.filled); }
    step(dt_s, held) { this.flight = advance(this.flight, dt_s, held, this.filled); }
    build(mesh) {
      const built = scene(this.flight, this.turn, this.stage.clientWidth >= 600, this.flip, this.kept ??= C.createMesh()).mesh;
      mesh.v = built.v; mesh.i = built.i; /* the frame's mesh is empty here: there is no ground */
      return {};
    }
    describe() { return describe(this.flight, this.turn); }

    attributeChangedCallback(name, was, value) {
      if (name === 'filled' && this.flight) {
        const set = this.filled; /* throws on a bad value, moving or not */
        if (this.motionless) this.pose();
        else if (this.paused && value !== was) this.flight = { ...this.flight, filled: set };
      }
      super.attributeChangedCallback(name, was, value);
    }
  }

  C.AtelierCreature.define('rigid-airship', C.turntable(RigidAirship, { sides: SIDES, reset: 'Rest view' }));
})();
