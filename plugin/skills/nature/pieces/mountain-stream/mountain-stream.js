/* <mountain-stream>: one 20 m reach, a boulder run, a ledge with a narrow tongue, foam, a pool and standing waves.
   Needs atelier.js, then creature-geom.js, machine-geom.js and creature-base.js from ../../../creatures/assets/,
   then ../../assets/tree-geom.js, then this.
   It carries no data. x runs downstream (0 to 20 m), z across, y up; the water comes toward the viewer.
   Hydraulic sources: see README.md. The plan shape, rocks, trees and camera are design values.
   Nothing in the mesh moves but the leaf: the water travels in the shader (material 38). */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, norm } = C.v;
  const ROCK = 37, WATER = 38, BARK = 32, INK = 11, LEAF = 5;
  const G = 9.81, Q = 1; /* discharge per metre of width, m2/s */
  const PITCH = 30, P = PITCH * Math.PI / 180, AT_UP_m = 1.35;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const fract = (x) => x - Math.floor(x);
  const hash = (x, y) => { x = fract(x * 123.34); y = fract(y * 456.21); const d = x * (x + 45.32) + y * (y + 45.32); return fract((x + d) * (y + d)); };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), mix = (a, b, t) => a + (b - a) * t;
    let f = x - i, g = y - j;
    f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g);
  };
  /* mulberry32 */
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---- hydraulics ---- */
  function froude(h) {
    if (!(h > 0)) throw new RangeError(`mountain-stream: depth must be positive, not ${h}`);
    return Q / h / Math.sqrt(G * h);
  }
  /* [x, bed, depth], m. The jump's far depth is its conjugate depth */
  const JUMP = 0.25 / 2 * (Math.sqrt(1 + 8 * froude(0.25) ** 2) - 1);
  const PROFILE = [[0, 0, 0.6], [5, 0, 0.6], [6.5, 0, Math.cbrt(Q * Q / G)], [8, -0.45, 0.25], [11.2, -0.45, JUMP], [12, -1.1, 1.29], [13.5, -1.1, 1.29], [15, -0.75, 0.55], [20, -0.75, 0.55]];
  const stretch = (x) => {
    let i = 1;
    while (i < PROFILE.length - 1 && PROFILE[i][0] < x) i++;
    const a = PROFILE[i - 1], b = PROFILE[i];
    return [a, b, clamp((x - a[0]) / (b[0] - a[0]))];
  };
  const depth = (x) => { const [a, b, t] = stretch(x); return a[2] + (b[2] - a[2]) * t; };
  const head = ([, bed, h]) => bed + h + (Q / h) ** 2 / (2 * G);
  /* the water's surface: total head is linear between rows, except in the jump, where the bed is flat */
  function surface(x) {
    const [a, b, t] = stretch(x), h = depth(x);
    if (x > 8 && x < 11.2) return a[1] + (b[1] - a[1]) * t + h;
    return head(a) + (head(b) - head(a)) * t - (Q / h) ** 2 / (2 * G);
  }
  /* a standing wave: V^2 = (g / k) tanh(k h). No solution, so no wave, where the flow is supercritical */
  function wavelength(h) {
    const fr2 = froude(h) ** 2;
    if (fr2 >= 1) return null;
    let lo = 1e-6, hi = 100; /* kh: tanh(kh) / kh falls from 1 to 0 */
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Math.tanh(m) / m > fr2) lo = m; else hi = m; }
    return 2 * Math.PI * h / lo;
  }
  const LAMBDA = wavelength(0.55);
  /* travel time down the reach, s: the sum of dx / V, V = q / depth */
  const TAU_X0 = -8, TAU_STEP = 0.01, TIMES = [0];
  for (let i = 1; i <= 3000; i++) TIMES[i] = TIMES[i - 1] + TAU_STEP * depth(TAU_X0 + (i - 0.5) * TAU_STEP) / Q;
  const tau = (x) => {
    const k = clamp((x - TAU_X0) / TAU_STEP, 0, 2999.999), i = Math.floor(k);
    return TIMES[i] + (TIMES[i + 1] - TIMES[i]) * (k - i);
  };
  const xAt = (t) => {
    let lo = 0, hi = 3000;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TIMES[m] <= t) lo = m; else hi = m; }
    return TAU_X0 + (lo + (t - TIMES[lo]) / (TIMES[hi] - TIMES[lo])) * TAU_STEP;
  };

  /* ---- plan ---- */
  const half = (x) => 1.9 + 4.4 * clamp(x / 20, 0, 1.2) ** 1.3;
  /* one swing, and above the reach the stream turns away behind the trees */
  const mid = (x) => 1.7 * Math.sin((x - 3) * 0.27) * (1 - x / 26) + 0.09 * Math.min(0, x) ** 2;
  const world = (x, z, y) => [mid(x) + z, y, x - 10];
  /* [x, z, diameter] */
  const LONE = [[2.9, -0.6, 1.0], [15.4, 2.4, 1.7], [17.8, -3.0, 1.6]];
  const LEDGE = [[6.8, -3.1, 1.6], [6.6, 3.0, 1.7], [7.0, -2.05, 1.35], [6.8, 1.95, 1.75], [7.3, -1.3, 0.75], [7.2, 1.15, 0.65]];
  const ROCKS = [...LONE, ...LEDGE];
  /* streamlines round each rock (potential flow round a disc). Ledge rocks push less, or the falling strokes wiggle */
  const flowZ = (x, z0) => ROCKS.reduce((z, [bx, bz, d], n) => {
    const R = d / 2 * (n < LONE.length ? 1 : 0.45), r2 = Math.max((x - bx) ** 2 + (z0 - bz) ** 2, R * R);
    return z + (z0 - bz) * R * R / r2;
  }, z0);

  /* ---- fields on the water ---- */
  const tongueHalf = (x) => x < 5.4 ? 1.15 * ramp(4.4, 5.4, x) + 0.1 : 0.45 + 0.8 * clamp((8.6 - x) / 3.2);
  const lip = (z) => 6.75 - 0.22 * (z / 1.6) ** 2 + 0.1 * Math.sin(z * 4.3);
  function wave(x, z) {
    if (x < 13.4) return { dy: 0, phase: 0, env: 0 };
    const env = ramp(13.4, 14.2, x) * (1 - 0.5 * ramp(16.5, 20, x)) * Math.exp(-((z / 2.2) ** 4));
    const phase = (x + 0.55 * (z / 2.3) ** 2 - 14.4) / LAMBDA; /* crests bowed like a crescent */
    return { dy: 0.11 * env * Math.cos(2 * Math.PI * phase), phase, env };
  }

  function dark(x, z, z0) {
    const e = Math.abs(z0) / half(x);
    /* the banks' reflections, ragged, reaching far out in the quiet pool */
    const reach = 0.2 * ramp(11, 12, x) * (1 - ramp(14, 15.5, x));
    let D = 0.6 * ramp(0.62 - reach, 0.95 - reach / 2, e + 0.3 * (noise(x * 1.3, Math.sign(z0) * 3) - 0.5));
    /* broken reflections all down the upper run, or on a light page it reads as a path */
    D = Math.max(D, (0.2 + 0.4 * noise(x * 0.55, z0 * 1.7)) * ramp(7, 5, x));
    const th = tongueHalf(x);
    if (x > 4.4 && x < 8.7) {
      const slick = Math.max(0, 1 - Math.abs(Math.abs(z) - th * 0.36) / 0.1) * ramp(5.2, 6, x);
      D = Math.max(D, 0.97 * ramp(th, th * 0.8, Math.abs(z)) * (1 - slick) * (x < lip(z) ? 0.28 : 1));
    }
    if (x > lip(z) && x < 8.3 && Math.abs(z) < 2.1) D = Math.max(D, 0.58);
    D = Math.max(D, 0.3 * ramp(3, 5.5, x) * (1 - ramp(5.5, 6.5, x)) * ramp(2, 0.8, Math.abs(z0)));
    for (const [bx, bz, d] of ROCKS) {
      const R = d / 2, dx = x - bx, dz = z - bz;
      D = Math.max(D, 0.9 * ramp(R * 1.75, R * 1.1, Math.hypot(dx / 1.15, dz)) * ramp(-R * 0.3, R * 0.4, dx)); /* the dark under the rock */
      if (dx > 0 && x > 12) D = Math.max(D, 0.62 * ramp(R * 1.1, R * 0.5, Math.abs(dz)) * ramp(d * 2.6, R, dx)); /* its wake */
    }
    /* patches of broken water leaving the jump */
    return Math.max(D, 0.5 * ramp(11.4, 12.2, x) * (1 - ramp(13, 13.8, x)) * ramp(0.62, 0.8, noise(z0 * 1.6, x * 0.5)));
  }

  /* above 0.5 is white water; between 0.05 and 0.45 the shader sheds flecks that travel downstream */
  function foam(x, z0, z = flowZ(x, z0)) {
    const lobe = 0.14 * Math.sin(z0 * 4.1 + 1) + 0.1 * Math.sin(z0 * 9.7);
    const xc = 9.35 - 0.75 * (z0 / 2) ** 2;
    let f = clamp(1 - 0.5 * Math.hypot((x - xc) / (x < xc ? 0.95 + lobe : 1.35 + lobe * 2), z0 / 2.35));
    for (const [fx, fz, rx, rz] of [[11, -0.9, 0.55, 0.55], [11.3, 0.6, 0.45, 0.5], [12.1, -0.1, 0.35, 0.35], [8.1, -2.6, 0.6, 0.3], [8.0, 2.5, 0.7, 0.3]])
      f = Math.max(f, clamp(1 - 0.5 * Math.hypot((x - fx) / rx, (z0 - fz) / rz)));
    /* the tail of flecks the current draws out of the pile */
    if (x > 9.5) f = Math.max(f, 0.42 * ramp(13.8, 10.5, x) * ramp(2.4, 0.4, Math.abs(z0 - 0.5 * Math.sin(x * 1.7))));
    for (const [bx, bz, d] of LONE) {
      const R = d / 2, rr = Math.hypot((x - bx) / 1.1, z - bz) - R;
      if (x < bx + R * 0.2) f = Math.max(f, 0.66 - Math.abs(rr - R * 0.28) * 1.1); /* the pillow */
    }
    return f;
  }

  /* ---- mesh ---- */
  const vert = (m, p, n, u, v, w, mat) => m.v.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, w, mat) / 10 - 1;
  const quad = (m, pts, mat, n) => { const [a, b, c, d] = pts.map((p) => vert(m, p, n, 0, 0, 0, mat)); m.i.push(a, b, c, a, c, d); };
  const toward = [0, Math.sin(P), Math.cos(P)], right = [1, 0, 0], up = cross(toward, right);

  function water(mesh, thin) {
    const NX = 210, NZ = 72, base = mesh.v.length / 10;
    for (let i = 0; i <= NX; i++) {
      const x = -7 + 28.5 * i / NX, h = half(x);
      for (let k = 0; k <= NZ; k++) {
        const z0 = (2 * k / NZ - 1) * (h + 0.7), z = flowZ(x, z0), f = foam(x, z0, z), wv = wave(x, z0);
        let y = surface(x) + wv.dy + 0.22 * ramp(0.5, 0.85, f) * (x < 11 ? 1 : 0.2);
        for (const [bx, bz, d] of LONE) y += 0.14 * Math.exp(-(((x - bx + d * 0.6) / 0.35) ** 2 + ((z - bz) / (d * 0.55)) ** 2));
        vert(mesh, world(x, z, y), [f, wv.phase, wv.env], tau(x), thin * z0 / Math.sqrt(h / 4), dark(x, z, z0), WATER);
      }
    }
    for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) {
      const a = base + i * (NZ + 1) + k;
      mesh.i.push(a, a + NZ + 1, a + 1, a + 1, a + NZ + 1, a + NZ + 2);
    }
  }

  /* a polytope cut from side planes that never face down, so it cannot overhang like a mushroom */
  function rockFaces(r, c, rx, ry, rz) {
    const planes = [[[0, -1, 0], 0.55]], sides = 5 + Math.floor(r() * 4);
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * (i + r() * 0.8) / sides, tilt = i % 3 === 0 ? 0.75 + r() * 0.5 : 0.1 + r() * 0.6;
      planes.push([norm([Math.cos(a), tilt, Math.sin(a)]), 0.72 + r() * 0.38]);
    }
    planes.push([norm([(r() - 0.5) * 1.4, 2, (r() - 0.5) * 1.4]), 0.62 + r() * 0.3]);
    const pts = [], n = planes.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
      const [a, da] = planes[i], [b, db] = planes[j], [cc, dc] = planes[k], det = dot(a, cross(b, cc));
      if (Math.abs(det) < 1e-6) continue;
      const p = scale(add(add(scale(cross(b, cc), da), scale(cross(cc, a), db)), scale(cross(a, b), dc)), 1 / det);
      if (planes.every(([m, d]) => dot(m, p) <= d + 1e-6)) pts.push(p);
    }
    const out = [];
    for (const [m, d] of planes) {
      const on = pts.filter((p) => Math.abs(dot(m, p) - d) < 1e-5);
      if (on.length < 3) continue;
      const g = scale(on.reduce(add), 1 / on.length), e1 = norm(sub(on[0], g)), e2 = cross(m, e1);
      const angle = (p) => Math.atan2(dot(sub(p, g), e2), dot(sub(p, g), e1));
      on.sort((p, s) => angle(p) - angle(s));
      out.push(on.map((p) => [c[0] + p[0] * rx, c[1] + p[1] * ry, c[2] + p[2] * rz]));
    }
    return out;
  }

  /* a flat face's outward normal and its own stroke coordinates: down its fall line, turned by jitter */
  function facet(pts, centre, jitter, thin, flip) {
    const g = scale(pts.reduce(add), 1 / pts.length);
    let n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    if (dot(n, sub(g, centre)) < 0) n = scale(n, -1);
    let fall = sub([0, -1, 0], scale(n, -n[1]));
    if (Math.hypot(...fall) < 0.05) fall = sub([1, 0, 0], scale(n, n[0]));
    fall = norm(fall);
    fall = norm(add(scale(fall, Math.cos(jitter)), scale(norm(cross(n, fall)), Math.sin(jitter))));
    const across = norm(cross(n, fall));
    const pf = [dot(fall, right), dot(fall, up)], pa = [dot(across, right), dot(across, up)], l = Math.hypot(...pf) || 1;
    const t = (pa[0] * pf[0] + pa[1] * pf[1]) / l / l, k = Math.hypot(pa[0] - t * pf[0], pa[1] - t * pf[1]);
    /* shaded as if turned a little from the light, or every lit face is bare and a boulder is only its outline */
    const shade = norm(add(n, flip ? [0.24, -0.26, -0.08] : [0.34, -0.37, -0.11]));
    return { g, shade, uv: (p) => [dot(p, fall), thin * (dot(p, across) * k + jitter * 3)] };
  }

  /* a water-worn boulder: broad flat faces, every edge and corner ground off into a band whose normal turns
     from one face to the next */
  function rock(mesh, flip, r, c, rx, ry, rz, far, thin) {
    const faces = rockFaces(r, c, rx, ry, rz), mat = ROCK + 0.45 * Math.min(1, far);
    const worn = 0.3 + 0.16 * r(), corners = new Map(), edges = new Map();
    const key = (p) => p.map((x) => x.toFixed(4)).join();
    const put = (p, shade, f) => vert(mesh, p, shade, ...f.uv(p), -1, mat);
    const fan = (ids) => { for (let i = 1; i + 1 < ids.length; i++) mesh.i.push(ids[0], ids[i], ids[i + 1]); };
    for (const pts of faces) {
      const f = facet(pts, c, 1.6 * (r() - 0.5), thin, flip);
      const inner = pts.map((p) => add(scale(p, 1 - worn), scale(f.g, worn)));
      fan(inner.map((p) => put(p, f.shade, f)));
      pts.forEach((p, i) => {
        const k = key(p), j = (i + 1) % pts.length, ek = [k, key(pts[j])].sort().join('|');
        if (!corners.has(k)) corners.set(k, []);
        corners.get(k).push({ p: inner[i], f });
        if (!edges.has(ek)) edges.set(ek, []);
        edges.get(ek).push({ f, ends: { [k]: inner[i], [key(pts[j])]: inner[j] } });
      });
    }
    for (const [ek, sides] of edges) {
      if (sides.length !== 2) continue;
      const [a, b] = ek.split('|'), [one, two] = sides;
      fan([put(one.ends[a], one.f.shade, one.f), put(one.ends[b], one.f.shade, one.f), put(two.ends[b], two.f.shade, one.f), put(two.ends[a], two.f.shade, one.f)]);
    }
    for (const at of corners.values()) {
      if (at.length < 3) continue;
      const g = scale(at.reduce((t, q) => add(t, q.p), [0, 0, 0]), 1 / at.length), out = norm(sub(g, c)), e1 = norm(sub(at[0].p, g)), e2 = cross(out, e1);
      const angle = (q) => Math.atan2(dot(sub(q.p, g), e2), dot(sub(q.p, g), e1));
      at.sort((p, q) => angle(p) - angle(q));
      fan(at.map((q) => put(q.p, q.f.shade, at[0].f)));
    }
  }

  /* boulders along both banks: a few big ones, clusters of small, gaps of bare shingle; then strays up the slope */
  function bankRocks() {
    const out = [], r = rng(12);
    for (const side of [-1, 1]) {
      for (let x = -5.5 + r(), k = 0; x < 20.8 && k < 60; k++) {
        const size = r(), d = size < 0.22 ? 2.0 + 0.9 * r() : size < 0.55 ? 1.0 + 0.7 * r() : 0.35 + 0.35 * r();
        out.push({ side, x, d: d * (0.65 + 0.35 * clamp((x + 5) / 20)), off: (d > 1.9 ? 0.55 : 0.1) + (r() - 0.45) * 0.8, edge: true });
        x += r() < 0.16 ? 1.5 + 1.2 * r() : d * (0.25 + 0.55 * r());
      }
      for (let i = 0; i < 26; i++) out.push({ side, x: -4 + 25 * r(), d: 0.25 + 1.3 * r() ** 3, off: 0.9 + 4.5 * r() ** 1.5, edge: false });
    }
    return out;
  }

  /* the ground climbs from under the water in hummocks: [metres out from the water's edge, rise] */
  const SLOPE = [[-0.15, -0.5], [0.5, 0.35], [1.7, 1.0], [3.6, 1.6], [7, 2.5], [13, 3.7]];
  const rise = (off) => {
    let i = 1;
    while (i < SLOPE.length - 1 && SLOPE[i][0] < off) i++;
    const [a, ay] = SLOPE[i - 1], [b, by] = SLOPE[i];
    return ay + (by - ay) * clamp((off - a) / (b - a));
  };
  const lie = (x, side, off) => surface(x) + rise(off) + 0.22 * Math.sin(x * 0.7 + off * 0.9 + side * 2) * Math.sin(x * 0.29 - off * 0.55) * clamp(off / 1.6);
  const OFFS = [-0.15, 0.15, 0.5, 0.9, 1.3, 1.8, 2.4, 3.1, 3.9, 4.8, 6, 7.4, 9.5, 13];

  /* a few calm strokes along the contours with open paper between, so the water keeps the strongest contrast.
     A small plate takes level strokes of one heavier tone, so bank and water stay two things.
     Drawn as soft timber (32, under -100), so no line is ruled along the folds or round a tree on it */
  function ground(mesh, flip, small) {
    const NX = 92;
    const wet = norm([0.8, 0.1, 0.55]), dry = norm([-0.35, 0.8, 0.5]), dim = norm([0.9, -0.05, 0.45]);
    for (const side of [-1, 1]) {
      const grid = [];
      for (let i = 0; i <= NX; i++) {
        const x = -8 + 31 * i / NX;
        grid.push(OFFS.map((off, k) => {
          /* a ragged water's edge only: any jitter up the slope zigzags the contours */
          const o = off + (k ? 0 : (noise(x * 0.9, side) - 0.5) * 0.9);
          return { x, off, p: world(x, side * (half(x) + o), lie(x, side, o)) };
        }));
      }
      grid.forEach((col, i) => col.forEach((q, k) => {
        const along = sub(grid[Math.min(NX, i + 1)][k].p, grid[Math.max(0, i - 1)][k].p);
        const out = sub(col[Math.min(OFFS.length - 1, k + 1)].p, col[Math.max(0, k - 1)].p);
        let n = norm(cross(out, along));
        if (n[1] < 0) n = scale(n, -1);
        const t = clamp((q.off - 0.3) / 2.8 + (noise(q.x * 0.35, k * 0.25 + side * 5) - 0.5) * 0.7);
        const even = flip ? dry : norm(add(wet, scale(dry, 0.8)));
        const calm = flip ? norm(add(scale(dim, 1 - 0.2 * t), scale(dry, 0.2 * t))) : norm(add(scale(wet, 0.25 * (1 - t)), dry));
        const base = small ? even : calm;
        q.n = small ? base : norm(add(base, scale(sub(n, [0, 1, 0]), 0.45)));
        /* a small plate takes level strokes: contours of the hummocks turn to zebra stripes there */
        q.v = small ? q.p[2] + 0.2 * q.p[1] : 0.52 * (q.p[1] + 0.35 * q.off);
      }));
      for (let i = 0; i < NX; i++) for (let k = 0; k < OFFS.length - 1; k++) {
        const ids = [grid[i][k], grid[i + 1][k], grid[i + 1][k + 1], grid[i][k + 1]].map((q) => vert(mesh, q.p, q.n, small ? q.p[2] : 0.12 * q.p[2], q.v, -101, BARK + (flip ? 0.4 : 0)));
        mesh.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
      }
    }
  }

  /* a thin broken shadow where the bank meets the water */
  function waterline(mesh) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 130; i++) {
        if (hash(i, side + 7) < 0.4) continue;
        const x = -6 + 0.21 * i, w = 0.04 + 0.08 * hash(i, side + 11);
        const at = (px, off) => world(px, side * (half(px) + off), surface(px) + 0.06);
        quad(mesh, [at(x, 0.02), at(x + 0.2, 0.02), at(x + 0.2, 0.02 + w * 0.4), at(x, 0.02 + w)], INK, [0, 1, 0]);
      }
    }
  }

  /* tufts of sedge and low shrub, thick by the water and in patches up the slope */
  function undergrowth(mesh, flip, count) {
    const r = rng(17), mat = BARK + (flip ? 0.2 : 0), n = norm(flip ? [-0.1, 0.6, 0.8] : [0.8, -0.1, 0.55]);
    for (let t = 0; t < count; t++) {
      const side = t % 2 ? 1 : -1, x = -7 + 28 * r(), off = 0.35 + 5.5 * r() ** 1.7;
      if (noise(x * 0.6, off * 0.9 + side * 3) < 0.38) continue;
      const at = world(x, side * (half(x) + off), lie(x, side, off) - 0.04), h = 0.2 + 0.4 * r() ** 2;
      for (let b = 0; b < 6; b++) {
        const lean = (b / 5 - 0.5) * 1.5 + (r() - 0.5) * 0.3, tall = h * (0.55 + 0.5 * r()) * (1 - 0.35 * Math.abs(lean));
        const w = 0.02 + 0.02 * r(), foot = (b - 2.5) * 0.035;
        const ids = [[foot - w, 0], [foot + w, 0], [foot + lean * h, tall]].map(([px, py]) => vert(mesh, add(at, [px, py, 0]), n, px, py, -101, mat));
        mesh.i.push(...ids);
      }
    }
  }

  /* [side, x, metres out, trees]: clumps of unlike size, closing the far end */
  const WOODS = [[-1, -4.8, 1.0, 5], [1, -5.6, 0.6, 4], [1, -3.2, 3.4, 5], [-1, -1.0, 3.6, 4], [1, 1.2, 2.6, 6], [-1, 3.6, 4.6, 3], [1, 6.4, 5.0, 3], [-1, 8.6, 3.4, 2], [1, 11.5, 3.6, 2], [-1, 14.5, 3.3, 1], [-1, -5.5, 6.5, 5], [1, -1, 7, 4]];
  /* a spruce as drooping toothed skirts up a stem: shaded on the right, no two teeth alike, sky between the tiers */
  function spruce(mesh, h, at, r, far, flip) {
    const tiers = 8 + Math.floor(r() * 3), lean = (r() - 0.5) * 0.07, mat = BARK + 0.45 * Math.min(1, far);
    const sides = (flip ? [[0, 0.1, 1], [0.35, -0.25, 0.9]] : [[0.3, -0.25, 0.92], [0.7, -0.5, 0.5]]).map(norm);
    for (let t = 0; t < tiers; t++) {
      const k = t / (tiers - 1), foot = h * (0.12 + 0.74 * k), tall = h * (0.2 - 0.07 * k), reach = h * (0.25 * (1 - k) + 0.045);
      for (const [s, n] of [[-1, sides[0]], [1, sides[1]]]) {
        /* strokes lie along the droop of the boughs */
        const put = (x, y) => vert(mesh, add(at, [x + lean * y, y, 0.02 * t]), n, Math.abs(x), y + 0.55 * Math.abs(x), -101, mat);
        const wide = reach * (0.7 + 0.6 * r()), teeth = 4;
        const apex = put(0, Math.min(h, foot + tall));
        let last = put(0, foot + h * 0.035);
        for (let j = 1; j <= teeth; j++) {
          const x = s * wide * j / teeth, y = foot - reach * 0.42 * (j / teeth) ** 1.5;
          const notch = put(x - s * wide / teeth * (0.45 + 0.2 * r()), y + h * (0.04 + 0.025 * r()));
          const point = put(x, y - h * (0.012 + 0.03 * r()));
          mesh.i.push(apex, last, notch, apex, notch, point);
          last = point;
        }
      }
    }
  }
  function woods(mesh, flip, small) {
    const r = rng(8);
    for (const [side, x, off, count] of WOODS) {
      for (let i = 0; i < (small ? Math.ceil(count / 2) : count); i++) {
        const px = x + (r() - 0.5) * 2.6, o = off + (r() - 0.35) * 2.4;
        spruce(mesh, 1.5 + 3.0 * r() ** 0.8, world(px, side * (half(px) + Math.max(0.7, o)), lie(px, side, Math.max(0.7, o)) - 0.15), r, 0.05 + (flip ? 0.2 : 0), flip);
      }
    }
  }

  /* the leaf, along +x, about a metre with its stalk: drawn larger than life so the eye can follow it */
  const BIG = 1;
  const BLADE = [[-0.38, 0], [-0.2, 0.17], [0.05, 0.22], [0.24, 0.14], [0.42, 0], [0.22, -0.15], [0.02, -0.21], [-0.22, -0.15]];
  const RIB = [[-0.54, -0.022], [0.34, -0.01], [0.34, 0.01], [-0.54, 0.022]];
  const REST_LEAF = [[0, 0.04, 0], ...BLADE.map(([x, z]) => [x, 0, z]), ...RIB.map(([x, z]) => [x, 0.06, z])];
  function leaf(mesh) {
    const from = mesh.v.length / 10, n = [0, 1, 0];
    const [hub, ...rim] = REST_LEAF.slice(0, 1 + BLADE.length).map((p) => vert(mesh, p, n, 0, 0, 0, LEAF));
    rim.forEach((a, k) => mesh.i.push(hub, a, rim[(k + 1) % rim.length]));
    quad(mesh, REST_LEAF.slice(1 + BLADE.length), INK, n);
    return { from, to: mesh.v.length / 10 };
  }

  /* leaf vertices are built round the origin, so hiding it is putting it far under the plate */
  function hide(built, out, at = 0) {
    for (let n = built.leaf.from; n < built.leaf.to; n++) out[at + n * 10 + 1] = -200;
  }

  /* a small plate (a phone, a thumbnail) draws fewer rocks, trees and strokes */
  function build(flip, small = false) {
    const mesh = { v: [], i: [] }, r = rng(31), thin = small ? 0.6 : 1;
    const boulder = (x, z, d, far, tall = 1, y = surface(x)) => {
      const R = d / 2, c = world(x, z, y + R * 0.12);
      rock(mesh, flip, r, c, R * (0.9 + r() * 0.6), R * (0.55 + r() * 0.75) * tall, R * (0.8 + r() * 0.5), far + (flip ? 0.6 : 0), small ? 0.8 : 1);
    };
    const farness = (x) => 0.55 * clamp(1 - x / 16);
    /* rocks and trees before the water, so the depth test spares the shader what is covered */
    for (const [x, z, d] of LONE) boulder(x, z, d * 1.05, farness(x), 1.1);
    for (const [x, z, d] of LEDGE) boulder(x, z, d, farness(x), 0.9);
    for (const b of bankRocks()) {
      if (small && !(b.edge && b.d > 0.9)) continue;
      boulder(b.x, b.side * (half(b.x) + b.off), b.d, farness(b.x), b.edge ? 1 : 0.8, b.edge ? surface(b.x) : lie(b.x, b.side, b.off));
    }
    woods(mesh, flip, small);
    undergrowth(mesh, flip, small ? 90 : 170);
    if (!small) waterline(mesh);
    /* the lip: a broken dark line bowed across the gap */
    for (let i = 0; i < 40; i++) {
      if (hash(i, 3) < 0.18) continue;
      const z0 = -2 + i / 10, w = 0.05 + 0.08 * hash(i, 5);
      const at = (z, dx) => world(lip(z) + dx, z, surface(lip(z) + dx) + 0.05);
      quad(mesh, [at(z0, -w), at(z0, w * 0.3), at(z0 + 0.1, w * 0.3), at(z0 + 0.1, -w)], INK, [0, 1, 0]);
    }
    const afloat = leaf(mesh);
    water(mesh, thin);
    ground(mesh, flip, small);
    const built = { v: Float32Array.from(mesh.v), i: Uint32Array.from(mesh.i), leaf: afloat };
    hide(built, built.v);
    return built;
  }

  /* ---- the leaf's ride ---- */
  const LEAF_X0 = -1, LEAF_X1 = 19.6, LEAF_s = tau(LEAF_X1) - tau(LEAF_X0), REST_s = tau(12.8) - tau(LEAF_X0);
  const middle = (x) => 0.25 * Math.sin(x * 0.8);
  /* where the leaf is `age_s` after it was set down, at the water's own speed; null once it has left the plate */
  function leafAt(age_s) {
    if (!(age_s >= 0 && age_s <= LEAF_s + 1e-9)) return null;
    const x = xAt(tau(LEAF_X0) + age_s), z0 = middle(x), z = flowZ(x, z0);
    return { x, z, y: surface(x) + wave(x, z0).dy + 0.22 * ramp(0.5, 0.85, foam(x, z0, z)) + 0.14 };
  }

  /* writes the leaf, as it is at t_s, into out (10 numbers a vertex, from `at`). Nothing else ever moves. */
  function move(built, out, { t_s, leaf_s = null }, at = 0) {
    const p = leaf_s === null ? null : leafAt(leaf_s);
    if (!p) return hide(built, out, at);
    const c = world(p.x, p.z, p.y), ahead = leafAt(Math.min(LEAF_s, leaf_s + 0.2)), back = leafAt(Math.max(0, leaf_s - 0.2));
    const to = sub(world(ahead.x, ahead.z, ahead.y), world(back.x, back.z, back.y));
    /* it points downstream and swings, and tips down the face of the drop */
    const heading = Math.atan2(to[2], to[0]), yaw = heading + 0.7 * Math.sin(t_s * 1.3);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), tilt = Math.sin(Math.atan2(to[1], Math.hypot(to[0], to[2]))) * Math.cos(yaw - heading);
    REST_LEAF.forEach(([x, y, z], k) => {
      const o = at + (built.leaf.from + k) * 10;
      out[o] = c[0] + BIG * (x * cy - z * sy);
      out[o + 1] = c[1] + y + BIG * x * tilt;
      out[o + 2] = c[2] + BIG * (x * sy + z * cy);
    });
  }

  function describe({ leaf: where } = {}) {
    const base = 'A mountain stream: water runs between boulders, drops 0.8\u00a0m through a gap, foams, settles in a pool and leaves in standing waves.';
    return where === 'riding' ? `${base} A leaf is riding down.` : where === 'pool' ? `${base} A leaf rests in the pool.` : base;
  }

  /* the finest outline there is: a heavy edge round every boulder cuts them out like stickers */
  const view = () => ({ yaw: 0, pitch: PITCH, at: [0, AT_UP_m * Math.cos(P), -AT_UP_m * Math.sin(P)], span: [19, 12.67], radius: 16, ground: false, outlineMin: 0 });

  C.mountainStream = { froude, depth, surface, wavelength, wave, tau, foam, bankRocks, build, move, LEAF_s, leafAt, describe, view };
  if (!C.AtelierCreature) return;

  const shared = {}; /* no options, so one mesh per theme lightness and plate size serves every plate */
  const SMALL_px = 520;

  class MountainStream extends C.AtelierCreature {
    get animal() { return 'Stream'; }
    get action() { return 'Float a leaf'; }
    get view() { return view(); }

    reset() { this.run = { t_s: 0, from_s: null, held: false, resting: false }; }
    /* the still: the leaf in the pool */
    pose() { this.run = { t_s: 0, from_s: -REST_s, held: false, resting: true }; }
    step(dt_s, held) {
      const a = this.run;
      a.t_s += dt_s;
      if (a.resting) Object.assign(a, { resting: false, from_s: null });
      if (held && !a.held && a.from_s === null) a.from_s = a.t_s;
      a.held = held;
      if (a.from_s !== null && a.t_s - a.from_s > LEAF_s) a.from_s = null;
    }
    get age() { return this.run.from_s === null ? null : this.run.t_s - this.run.from_s; }

    build(mesh) {
      const small = this.stage.clientWidth < SMALL_px;
      const built = shared[`${this.flip}${small}`] ??= build(this.flip, small);
      if (this.built !== built) { this.built = built; this.out = Float32Array.from(built.v); }
      move(built, this.out, { t_s: this.run.t_s, leaf_s: this.age });
      mesh.v = this.out;
      mesh.i = built.i;
      /* shortcut: the clock wraps every 10 minutes, a one-frame jump, to keep the shader's noise sharp */
      return { clock: this.run.t_s % 600 };
    }

    describe() { return describe({ leaf: this.run.resting ? 'pool' : this.age === null ? undefined : 'riding' }); }
  }
  C.AtelierCreature.define('mountain-stream', MountainStream);
})();
