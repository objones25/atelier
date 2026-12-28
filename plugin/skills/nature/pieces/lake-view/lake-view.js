/* <lake-view>: a far shore of trees with a peak behind, their reflection, reeds near, and wind on the water.
   Needs atelier.js, then creature-geom.js, machine-geom.js and creature-base.js from ../../../creatures/assets/,
   then ../../assets/tree-geom.js, then this.
   The one reading is wind (m/s), which sets how broken the reflection is. The view is built as stage flats on an
   orthographic camera: distances and the reeds' size are not to scale with each other, the peak is nowhere real.
   Sources: see README.md. Shape, wind and camera numbers are design values. Metres, y up, +x downwind. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, len, norm } = C.v;
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const BARK = 32, LEAVES = 36, ROCK = 37, WATER = 30, INK = 11;
  const PITCH = 10, FAR = 0.45 * 0.6; /* the peak's distance, d = 0.6 */
  const GUST_MPS = 4, GUST_S = 5, WIND_FULL_MPS = 14;

  /* the skyline, hand set and broken at several scales: (x, height) */
  const PEAK = [[-66, 0], [-55, 1.5], [-50, 3.6], [-46, 3], [-41, 7], [-37, 8], [-34, 11.6], [-31, 10.4], [-27, 14.4], [-24.5, 13.2], [-21, 16.8], [-19, 20.8], [-17.2, 20], [-14.5, 23.8], [-12, 22.6], [-9.5, 26.4], [-7, 29.8], [-5.5, 29], [-3, 33.4], [-1.2, 34.9], [0.8, 32], [2.5, 32.9], [4, 30.2], [6, 27.6], [8, 28.6], [10, 24.6], [12.5, 23], [15, 26.2], [17, 27.4], [19, 25.2], [21, 26], [23.5, 21.8], [26, 20.2], [29, 16.4], [32, 17.4], [35, 14.2], [38, 13.2], [42, 9], [45, 9.8], [49, 5.4], [53, 4.4], [58, 1], [66, 0]];
  /* lines running down from the skyline: [skyline point, how far its middle comes forward, drift at the foot].
     Far forward is a subsidiary ridge, hardly at all a gully; they take turns. */
  const RIBS = [[0, 0, -4], [6, 12, -10], [8, 1, -8], [13, 14, -10], [15, 2, -7], [19, 18, -3], [26, 1, 6], [28, 15, 6], [33, 2, 9], [35, 11, 8], [40, 1, 7], [42, 0, 4]];
  /* light comes from the left: a ridge's left flank is lit and its right one shaded */
  const LIT = [-0.45, 0.55, 0.7], SHADED = [0.88, 0.45, 0.16];
  const PEAK_Z = -40, SKY_X0 = -60, SKY_DX = 120 / 199;

  function plan({ wind, exposure } = {}) {
    const given = (v) => v !== undefined && v !== null && v !== '';
    const number = (name, v, hi) => {
      const n = Number(v);
      if (!(Number.isFinite(n) && n >= 0 && n <= hi)) throw new RangeError(`<lake-view> ${name} is a number from 0 to ${hi}, not "${v}"`);
      return n;
    };
    return { wind: given(wind) ? number('wind', wind, 200) : null, exposure: given(exposure) ? number('exposure', exposure, 1) : 1 };
  }

  const ripple = (U, exposure = 1) => U === null || U <= 1 ? 0 : exposure * Math.min(1, Math.log(U) / Math.log(WIND_FULL_MPS));
  const word = (rip) => rip === 0 ? 'glassy' : rip < ripple(3) ? 'lightly broken' : rip < ripple(10) ? 'reflection broken' : 'reflection mostly gone';

  /* 0..1: up over 0.5 s, held to 4 s, settled by 5 s */
  const envelope = (age_s) => age_s === null ? 0 : Math.max(0, Math.min(1, age_s / 0.5, GUST_S - age_s));
  const gustWind = (U, age_s) => (U ?? 0) + (Math.max(U ?? 0, GUST_MPS) - (U ?? 0)) * envelope(age_s);

  function describe({ wind, exposure }, { gusting = false } = {}) {
    const base = 'A mountain lake with trees along the far shore';
    const reading = wind === null ? 'no wind reading' : `wind ${wind}\u00a0m/s, ${word(ripple(wind, exposure))}`;
    return `${base}; ${reading}${gusting ? '; a gust is crossing' : ''}.`;
  }

  function view(pitch_deg = PITCH) {
    if (!(pitch_deg >= 5 && pitch_deg <= 20)) throw new RangeError(`lake-view pitch is 5 to 20 degrees, not ${pitch_deg}`);
    const p = pitch_deg * RAD, mid_m = 370 / 7.5 - 40; /* the waterline sits 370 of 600 px down */
    return { yaw: 0, pitch: pitch_deg, at: [0, mid_m * Math.cos(p), -mid_m * Math.sin(p)], span: [120, 80], radius: 90, ground: false, outlineMin: 0.0012 };
  }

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

  /* [form, height, x]: clumps of tall and small with open bank between, not a row */
  const SHORE = [
    ['spruce', 14, -57], ['spruce', 20.5, -53], ['spruce', 8, -49.5], ['spruce', 5, -46.5],
    ['oak', 10.5, -35], ['spruce', 13, -29.5], ['spruce', 18, -26.5], ['spruce', 6, -23],
    ['snag', 15, -13], ['spruce', 4.5, -10],
    ['oak', 8, 0.5], ['spruce', 5.5, 5.5],
    ['spruce', 12, 15], ['spruce', 19.5, 18.5], ['spruce', 15.5, 22], ['spruce', 7, 25.5],
    ['oak', 12, 36], ['spruce', 8.5, 42],
    ['spruce', 11, 50], ['spruce', 17, 53], ['spruce', 21, 56], ['spruce', 7.5, 59.5],
  ];
  const layout = () => SHORE.map(([form, height_m, x], i) => ({ form, height_m, x, z: -((i * 0.618) % 1) }));

  /* 200 heights: what a flat standing at the shore would need to cover each triangle's place in the water */
  function skyline(mesh, discs, tanp) {
    const sky = new Float32Array(400), x = (i) => SKY_X0 + SKY_DX * i;
    for (let k = 0; k < mesh.i.length; k += 3) {
      const pts = [0, 1, 2].map((j) => { const o = mesh.i[k + j] * 10; return Math.round(mesh.v[o + 9]) === LEAVES ? null : [mesh.v[o], mesh.v[o + 1] - mesh.v[o + 2] * tanp]; });
      if (pts.includes(null)) continue;
      for (let a = 0; a < 3; a++) {
        const [x1, y1] = pts[a], [x2, y2] = pts[(a + 1) % 3];
        if (x1 === x2) continue;
        const last = Math.min(199, Math.floor((Math.max(x1, x2) - SKY_X0) / SKY_DX));
        for (let i = Math.max(0, Math.ceil((Math.min(x1, x2) - SKY_X0) / SKY_DX)); i <= last; i++) sky[i] = Math.max(sky[i], y1 + (y2 - y1) * (x(i) - x1) / (x2 - x1));
      }
    }
    for (const [c, r] of discs) for (let i = 0; i < 200; i++) {
      const dx = x(i) - c[0];
      if (Math.abs(dx) < r) sky[i] = Math.max(sky[i], c[1] - c[2] * tanp + Math.sqrt(r * r - dx * dx));
    }
    for (let i = 0; i < 200; i++) {
      const k = Math.max(1, PEAK.findIndex(([px]) => px >= x(i))), [a, ay] = PEAK[k - 1], [b, by] = PEAK[k];
      sky[200 + i] = Math.max(0, ay + (by - ay) * (x(i) - a) / (b - a));
    }
    return sky;
  }

  const push = (mesh, p, n, u, v, w, mat) => mesh.v.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, w, mat) / 10 - 1;
  function quad(mesh, pts, uvw, mat, n) {
    const [a, b, c, d] = pts.map((p, i) => push(mesh, p, n, ...uvw[i], mat));
    mesh.i.push(a, b, c, a, c, d);
  }

  /* wood as one tube a chain: follow the thickest child, start another tube at each other child */
  function wood(mesh, sk, at, least_m, fat_m) {
    const t = sk.nodes, kids = t.map(() => []);
    t.forEach((n, i) => i && kids[n.parent].push(i));
    for (const k of kids) k.sort((a, b) => t[b].r - t[a].r);
    const chains = [[0]];
    while (chains.length) {
      const ids = chains.pop();
      for (let i = ids.at(-1); kids[i].length; i = ids.at(-1)) {
        const [main, ...rest] = kids[i];
        for (const c of rest) if (t[c].r >= least_m) chains.push([i, c]);
        if (t[main].r < least_m) break;
        ids.push(main);
      }
      if (ids.length < 2) continue;
      const path = ids.map((id, k) => { const r = Math.max(fat_m, t[k === 0 && ids[0] ? ids[1] : id].r); return [...add(at, t[id].p), r, r]; });
      const from = mesh.v.length / 10, round = TAU * path.reduce((s, q) => s + q[3], 0) / path.length;
      C.loft(mesh, path, { segments: 5, up: [0, 0, 1], material: BARK });
      for (let k = from * 10; k < mesh.v.length; k += 10) { mesh.v[k + 7] = (mesh.v[k + 7] - 0.5) * round; mesh.v[k + 8] = -round / TAU; }
    }
  }

  function tree(mesh, discs, { form, height_m, x, z }) {
    const sk = C.skeleton(form, { height_m, seed: { spruce: 3, oak: 7, snag: 11 }[form] + Math.round(x) + 60 }), at = [x, 0, z];
    if (form === 'snag') {
      wood(mesh, sk, at, 0.02, 0.14);
      const s = sk.splinters.map((q) => add(at, q));
      for (let i = 1; i + 1 < s.length; i++) {
        const ids = [s[0], s[i], s[i + 1]].map((q) => push(mesh, q, [0, 0, 1], q[1], q[0] - x, -1, BARK));
        mesh.i.push(...ids);
      }
      return;
    }
    if (form === 'spruce') {
      /* only the foot of the trunk shows; higher up it drew a pale seam down the middle */
      wood(mesh, { nodes: [sk.nodes[0], { p: [0, 0.14 * height_m, 0], parent: 0, r: sk.nodes[0].r }] }, at, 0, 0);
      /* a dark heart behind the teeth, so the mountain does not show through the crown */
      const heart = [[0, 0.93], [-0.13, 0.12], [0.13, 0.12]].map(([u, v]) => push(mesh, add(at, [u * height_m, v * height_m, -0.6]), norm([0.4, -0.5, 0.7]), (1 - v) * height_m, u * height_m, -251, BARK));
      mesh.i.push(...heart);
      /* every other limb and every third tooth: the whole tree is under 160 px tall */
      for (const b of C.needles(sk)) {
        if (b.limb % 2 === 1) continue;
        const first = mesh.v.length / 10, last = b.top.length - 1;
        const picks = [...b.top.keys()].filter((k) => k === last || k % 3 === 0 || last < 4);
        /* the teeth of the limbs kept hang longer, to close the gaps of the ones left out */
        for (const k of picks) for (const [q, down] of [[b.top[k], 0], [add(b.top[k], scale(sub(b.low[k], b.top[k]), 1.7)), 1.7 * b.down_m[k]]]) {
          /* the normal turns smoothly from the lit side of the crown to the far one */
          const across = Math.max(-1, Math.min(1, q[0] / (0.2 * height_m)));
          push(mesh, add(at, [q[0], down ? Math.max(q[1], 0.7) : q[1], q[2]]), norm([0.3 + 0.6 * across, -0.45, 0.75]), down, b.along_m[k], -201, BARK); /* foliage: no line ruled round each tooth */
        }
        for (let k = 0; k + 1 < picks.length; k++) { const a = first + 2 * k; mesh.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      }
      return;
    }
    const from = mesh.v.length;
    wood(mesh, sk, at, 0.1, 0);
    /* limbs among leaves are not ruled round (100 off the third coordinate) and are turned from the light */
    for (let k = from; k < mesh.v.length; k += 10) {
      if (mesh.v[k + 1] <= 0.3 * height_m) continue;
      mesh.v.splice(k + 3, 3, 0.3, -0.35, 0.89);
      mesh.v[k + 8] -= 100;
    }
    const middle = [0, 0.55 * height_m, 0], toward = [0, Math.sin(PITCH * RAD), Math.cos(PITCH * RAD)], up = cross(toward, [1, 0, 0]);
    const r = rng(Math.round(x) + 90);
    for (const c of C.clumps(sk)) {
      /* two clumps in five are left out and the rest vary, so sky shows through and the edge breaks up */
      if (r() < 0.12) continue;
      const size = c.r_m * (0.55 + 0.3 * r()), centre = add(at, add(c.p, [(r() - 0.5) * size, (r() - 0.5) * size, 0])), d = sub(c.p, middle);
      const depth = Math.hypot(d[0] / (0.575 * height_m), d[1] / (0.42 * height_m), d[2] / (0.575 * height_m));
      const facing = scale(norm(d), Math.max(0.25, Math.min(1, 1.4 * depth - 0.15)));
      const [a, b, e, f] = [[-1.25, -1.25], [1.25, -1.25], [-1.25, 1.25], [1.25, 1.25]].map(([u, v]) => push(mesh, add(centre, add([u * size, 0, 0], scale(up, v * size))), facing, u, v, size, LEAVES + FAR * 0.5));
      mesh.i.push(a, b, e, b, f, e);
      discs.push([centre, 0.9 * size]); /* for the reflection: the leaf marks stop about here */
    }
  }

  function peak(mesh, pitch_deg) {
    const p = pitch_deg * RAD, screen = (q) => q[1] * Math.cos(p) - q[2] * Math.sin(p), r = rng(9);
    const at = (i) => [PEAK[i][0], PEAK[i][1], PEAK_Z];
    /* each line's points from the skyline to the water, kinked a little on the way */
    const ribs = RIBS.map(([i, forward, drift], k) => {
      const [x, y] = PEAK[i], near = PEAK.slice(RIBS[k - 1]?.[0] ?? i, (RIBS[k + 1]?.[0] ?? i) + 1);
      /* the first step down stays under every notch beside it, or a face would stick up over the skyline */
      const first = Math.max(0, Math.min(0.78 * y, Math.min(...near.map(([, h]) => h)) - 1.5));
      return [at(i), ...[[first, 0.2, 0.4], [0.74 * first, 0.4, 0.75], [0.5 * first, 0.6, 1], [0.26 * first, 0.8, 0.95], [-8, 1, 0.9]]
        .map(([h, t, out], j) => [x + drift * t + (j < 4 ? 2.4 * (r() - 0.5) : 0), h, PEAK_Z + forward * out])];
    });
    /* one stroke angle to a flank, the mean lean of the two lines that bound it: per step it broke into patches */
    const run = (a) => (a.at(-1)[0] - a[0][0]) / (screen(a.at(-1)) - screen(a[0]));
    for (let k = 0; k + 1 < ribs.length; k++) {
      const a = ribs[k], b = ribs[k + 1], from = RIBS[k][0], to = RIBS[k + 1][0], half = (from + to) >> 1;
      const n = norm(RIBS[k][1] < 5 ? LIT : SHADED), slant = (run(a) + run(b)) / 2 + (r() - 0.5) * 0.12;
      const face = (pts) => {
        const ids = pts.map((q) => push(mesh, q, n, screen(q), q[0] - slant * screen(q), -2, ROCK + FAR));
        for (let j = 2; j < ids.length; j++) mesh.i.push(ids[0], ids[j - 1], ids[j]);
      };
      for (let i = from; i < to; i++) face([at(i), i < half ? a[1] : b[1], at(i + 1)]);
      face([at(half), a[1], b[1]]);
      for (let j = 1; j < 5; j++) face([a[j], a[j + 1], b[j + 1], b[j]]);
    }
  }

  /* two clumps: [x from, x to, stems, foot in px on the 600 px plate] */
  const CLUMPS = [[-60, -36, 34, 510], [38, 57, 24, 530]];
  const PARTS = 8;
  /* heights, m, left out of every reed's image alike, so the breaks run level across a clump */
  const GAPS = [[1.8, 2.3], [4.3, 4.9], [7.3, 7.9], [8.8, Infinity]]; /* the last keeps images inside the plate */
  function reeds(mesh, pitch_deg) {
    const p = pitch_deg * RAD, tanp = Math.tan(p), r = rng(4), pairs = [];
    /* a blade and, clear of the gaps, its image on the water: a point h up lands h / tan p nearer */
    const blade = (pts, z0, shares) => {
      const from = mesh.v.length / 10, ys = pts.map((q) => q[1]);
      const imaged = GAPS.every(([a, b]) => Math.max(...ys) <= a || Math.min(...ys) >= b);
      quad(mesh, pts, Array(4).fill([0, 0, 0]), INK, [0, 0, 1]);
      if (imaged) quad(mesh, pts.map(([x, y]) => [x, 0.02, z0 + y / tanp]), Array(4).fill([0, 0, 0]), INK, [0, 1, 0]);
      shares.forEach((s, i) => pairs.push({ from: from + i, to: imaged ? from + 4 + i : null, z0, bend: s * s }));
    };
    for (const [x0, x1, n, foot_px] of CLUMPS) for (let i = 0; i < n; i++) {
      const z0 = (foot_px - 370) / (7.5 * Math.sin(p)) + 3 * r() - 1.5, h = 2.5 * (1.5 + 2.5 * r()), x = x0 + (x1 - x0) * r(), lean = 0.8 + 1.6 * r();
      const bend = (s) => x + lean * s * s;
      for (let k = 0; k < PARTS; k++) {
        /* cut again at the gap edges, so each piece is wholly in a gap or wholly clear of them */
        const lo = h * k / PARTS, hi = h * (k + 1) / PARTS, cuts = [lo, ...GAPS.flat().filter((y) => y > lo && y < hi), hi];
        for (let c = 0; c + 1 < cuts.length; c++) {
          const a = cuts[c] / h, b = cuts[c + 1] / h, wa = 0.24 - 0.1 * a, wb = 0.24 - 0.1 * b;
          blade([[bend(a) - wa, cuts[c], z0], [bend(a) + wa, cuts[c], z0], [bend(b) + wb, cuts[c + 1], z0], [bend(b) - wb, cuts[c + 1], z0]], z0, [a, a, b, b]);
        }
      }
      if (r() < 0.55) {
        /* a panicle: three thin plumes drooping downwind from the tip, never one solid flag */
        for (let j = 0; j < 3; j++) {
          const y = h - 0.45 * j, ax = x + lean * (y / h) ** 2, long = 1 + 0.7 * r(), drop = 0.15 + 0.35 * j + 0.3 * r();
          blade([[ax, y + 0.05, z0], [ax + 0.55 * long, y + 0.22 - 0.3 * drop, z0], [ax + long, y - drop, z0], [ax + 0.45 * long, y - 0.12 - 0.5 * drop, z0]], z0, [1, 1, 1, 1]);
        }
      } else {
        /* one long narrow leaf, arching over downwind */
        const t = 0.3 + 0.3 * r(), y = h * t, long = 2 + 2.5 * r();
        /* split along the leaf's waist, or its two halves fill one fat triangle */
        blade([[bend(t) + 0.45 * long, y + 0.37 * long, z0], [bend(t) + long, y + 0.22 * long, z0], [bend(t) + 0.48 * long, y + 0.29 * long, z0], [bend(t), y, z0]], z0, [t, t, t, t]);
      }
    }
    return pairs;
  }

  function build(pitch_deg = PITCH) {
    view(pitch_deg);
    const p = pitch_deg * RAD, tanp = Math.tan(p), mesh = C.createMesh(), discs = [];
    const oaks = [];
    for (const t of layout()) {
      const from = mesh.i.length;
      tree(mesh, discs, t);
      if (t.form === 'oak') oaks.push([from, mesh.i.length]);
    }
    /* the bank: a pale lip of earth along the waterline */
    const h = (x) => Math.max(0.4, 0.6 + 0.5 * Math.sin(x * 0.23) * Math.sin(x * 0.071 + 1) + 0.3 * Math.sin(x * 0.83 + 2) + 0.2 * Math.sin(x * 2.1));
    for (let x = -60; x < 60; x++) quad(mesh, [[x, h(x), 0.2], [x, 0, 0.2], [x + 1, 0, 0.2], [x + 1, h(x + 1), 0.2]],
      [[x, h(x), -1], [x, 0, -1], [x + 1, 0, -1], [x + 1, h(x + 1), -1]], BARK, norm([0, 1, 0.6]));
    /* a third row for the peak's gap: without the oaks, whose leaf cards are opaque and hide it to their own edge */
    const sky = new Float32Array(600), bare = mesh.i.filter((_, k) => !oaks.some(([a, b]) => k >= a && k < b));
    sky.set(skyline(mesh, discs, tanp));
    sky.set(skyline({ v: mesh.v, i: bare }, [], tanp).subarray(0, 200), 400);
    peak(mesh, pitch_deg);
    const pairs = reeds(mesh, pitch_deg);
    quad(mesh, [[-60, 0, 0], [-60, 0, 190], [60, 0, 190], [60, 0, 0]], [[-60, 0, 0], [-60, 190, 0], [60, 190, 0], [60, 0, 0]], WATER, [0, 1, 0]);
    return {
      v: Float32Array.from(mesh.v), i: Uint32Array.from(mesh.i), reeds: pairs,
      water: { sinp: Math.sin(p), tanp, shore: 0, peakz: PEAK_Z, wx0: SKY_X0, wdx: SKY_DX, rip: 0, sky },
    };
  }

  /* writes the reeds, as the wind has them at t_s, into out (10 numbers a vertex, from `at`). Nothing else moves. */
  function move(built, out, { t_s, kick_s = null, wind }, at = 0) {
    const age = kick_s === null ? null : t_s - kick_s, g = envelope(age), rip = ripple(gustWind(wind, age));
    const lean_m = 1.5 * rip + 3 * g;
    for (const { from, to, z0, bend } of built.reeds) {
      const rest = built.v[from * 10], phase = z0 * 2.1 + rest * 0.4;
      const x = rest + bend * (lean_m + 0.35 * Math.sin(TAU * 0.3 * t_s + phase) + 0.45 * g * Math.sin(TAU * 1.3 * t_s + phase));
      out[at + from * 10] = x;
      /* the image also wavers where the water is ruffled, which a clean copy would not */
      if (to !== null) out[at + to * 10] = x + 1.6 * rip * Math.sin(built.v[to * 10 + 2] * 0.14 - TAU * 0.5 * t_s + rest);
    }
  }

  C.lakeView = { ridge: PEAK, plan, ripple, word, gustWind, describe, view, layout, skyline, build, move };
  if (!C.AtelierCreature) return;

  const ATTRS = ['wind', 'exposure'];
  let shared = null; /* the scene has no options, so one mesh serves every plate */

  class LakeView extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, ...ATTRS];

    get animal() { return 'Lake'; }
    get action() { return 'Send a gust'; }
    /* in white line a ruled edge glows and the trees turn to fuzz, so dark themes get the finest one there is */
    get view() { return { ...view(), ...this.flip && { outlineMin: 0 } }; }
    get plan() { return plan(Object.fromEntries(ATTRS.map((a) => [a, this.getAttribute(a)]))); }

    attributeChangedCallback(name) {
      if (!ATTRS.includes(name)) return super.attributeChangedCallback(name);
      if (this.abort) this.draw();
    }

    reset() { this.air = { t_s: 0, kick_s: null, held: false, drift: 0 }; }
    pose() { this.reset(); }
    step(dt_s, held) {
      const a = this.air;
      a.t_s += dt_s;
      if (held && !a.held) a.kick_s = a.t_s;
      a.held = held;
      /* the breaks in the water drift downwind, faster as it blows */
      a.drift += dt_s * (0.12 + 0.6 * ripple(gustWind(this.plan.wind, this.age)));
    }
    get age() { const a = this.air; return a.kick_s === null || a.t_s - a.kick_s > GUST_S ? null : a.t_s - a.kick_s; }

    build(mesh) {
      shared ??= build();
      if (!this.out) this.out = Float32Array.from(shared.v);
      const { wind, exposure } = this.plan;
      move(shared, this.out, { ...this.air, wind });
      mesh.v = this.out;
      mesh.i = shared.i;
      return { scroll: -this.air.drift, water: { ...shared.water, rip: ripple(gustWind(wind, this.age), exposure) } };
    }

    describe() { return describe(this.plan, { gusting: this.age !== null }); }
  }
  C.AtelierCreature.define('lake-view', LakeView);
})();
