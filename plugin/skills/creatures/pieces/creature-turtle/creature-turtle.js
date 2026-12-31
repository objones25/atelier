/* <creature-turtle>: a green sea turtle flying under water on its front flippers.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   The 4.2 s beat, its five stages, the flipper's twist and the elbow are van der Geest et al. 2022. Proportions are
   estimated from a Borowski plate of a young animal; the flipper path between those numbers is drawn by eye. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, norm } = C.v;

  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const CL = 2, HEIGHT_m = 0.4, FORE_m = 0.6 * CL, HIND_m = 0.27 * CL, HEAD_m = 0.3 * CL, BEAT_s = 4.2;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;
  /* value at p from [at, value] keys, eased between them */
  function keyed(keys, p) {
    const i = Math.max(1, keys.findIndex((k) => k[0] >= p)), [a, va] = keys[i - 1], [b, vb] = keys[i];
    return lerp(va, vb, smooth((p - a) / (b - a)));
  }

  const STAGES = [['downstroke', 0.2], ['sweep', 0.19], ['first recovery', 0.19], ['upstroke', 0.28], ['second recovery', 0.14]]
    .map(([name, share]) => ({ name, share }));
  function stageAt(phase) {
    let to = 0;
    return STAGES.find((s) => wrap(phase) < (to += s.share)) .name;
  }
  /* degrees: elevation above level, sweep forward of straight out, twist (leading edge up), elbow flex */
  const ELEVATION = [[0, 34], [0.2, -35], [0.39, -30], [0.58, -10], [0.86, 34], [1, 34]];
  const SWEEP = [[0, 16], [0.2, 20], [0.39, -40], [0.58, -30], [0.86, 6], [1, 16]];
  const TWIST = [[0, -60], [0.1, -72], [0.2, -55], [0.39, -20], [0.58, 0], [0.72, 28], [0.86, 8], [1, -60]];
  const ELBOW = [[0, 0], [0.39, 3], [0.48, 28], [0.58, 9], [0.86, 0], [1, 0]];
  const stroke = (phase) => {
    const p = wrap(phase);
    return { elevation: keyed(ELEVATION, p), sweep: keyed(SWEEP, p), twist: keyed(TWIST, p), elbow: keyed(ELBOW, p) };
  };

  const rest = () => ({ phase: 0, breathe: 0, clock_s: 0 });
  function advance(now, dt_s, held) {
    return { phase: now.phase + dt_s / BEAT_s, clock_s: now.clock_s + dt_s, breathe: now.breathe + clamp(Number(held) - now.breathe, -dt_s / 1.4, dt_s / 1.2) };
  }
  const STILL = { phase: 0, breathe: 0.25, clock_s: 0 };

  /* the shell's outline: half width at x, tail at -1, nape at +1 */
  const OUTLINE = [[-1, 0.02], [-0.93, 0.18], [-0.8, 0.35], [-0.55, 0.54], [-0.2, 0.66], [0.1, 0.67], [0.4, 0.64], [0.68, 0.54], [0.88, 0.39], [1, 0.16]];
  const halfWidth = (x) => {
    const i = clamp(OUTLINE.findIndex((r) => r[0] >= x), 1, OUTLINE.length - 1), a = OUTLINE[i - 1], b = OUTLINE[i];
    return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1));
  };
  const RIM = 0.8; /* share of the half width where the costal shields end and the marginals begin */
  const SEEDS = [
    ...[0.68, 0.37, 0.03, -0.32, -0.66].map((x) => [x, 0, 'vertebral']),
    ...[-1, 1].flatMap((z) => [0.55, 0.2, -0.17, -0.52].map((x) => [x, z * 0.36, 'costal'])),
    ...[-1, 1].flatMap((z) => [0.98, 0.85, 0.69, 0.52, 0.33, 0.14, -0.06, -0.25, -0.44, -0.62, -0.78, -0.92].map((x) => [x, z * 0.9 * halfWidth(x), 'marginal'])),
  ];
  const INNER = SEEDS.filter((s) => s[2] !== 'marginal'), OUTER = SEEDS.filter((s) => s[2] === 'marginal');
  const shade = (i) => (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1;
  /* what a point of the shell carries to the rayed material: x and z from its plate's centre, from its seam, and the plate's shade */
  function shellAt(x, t) {
    const w = halfWidth(x), z = t * w, rim = Math.abs(t) > RIM, seeds = rim ? OUTER : INNER;
    const hit = C.plate(seeds, x, z), [sx, sz] = seeds[hit.id];
    return [x - sx, z - sz, Math.max(0, Math.min(hit.edge, Math.abs(Math.abs(t) - RIM) * w)), 0.3 + 0.3 * shade(hit.id + (rim ? 20 : 0))];
  }

  /* a sheet through rows of points, normals turned to face `out` */
  function sheet(mesh, rows, material, uvw, out) {
    const n = rows.length, m = rows[0].length, base = mesh.v.length / 10;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = sub(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]);
      const b = sub(rows[i][Math.min(m - 1, j + 1)], rows[i][Math.max(0, j - 1)]);
      let nrm = norm(cross(a, b));
      if (dot(nrm, out) < 0) nrm = scale(nrm, -1);
      const [a0, b0, c0, frac = 0] = uvw(i, j);
      mesh.v.push(...rows[i][j], ...nrm, a0, b0, c0, material + 0.45 * frac);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  /* the shell never changes shape, so it is built once */
  let shell;
  function carapace() {
    if (shell) return shell;
    const mesh = C.createMesh(), NX = 150, NT = 100;
    const x = (i) => -1 + 2 * i / NX, t = (j) => -1 + 2 * j / NT;
    const top = (i, j) => [x(i), 0.015 + HEIGHT_m * (1 - Math.abs(t(j)) ** 2.3) ** 0.75 * (1 - 0.5 * (x(i) - 0.08) ** 2), t(j) * halfWidth(x(i))];
    sheet(mesh, Array.from({ length: NX + 1 }, (_, i) => Array.from({ length: NT + 1 }, (_, j) => top(i, j))), C.RAYED, (i, j) => shellAt(x(i), t(j)), [0, 1, 0]);
    const under = (i, j) => [x(i * 5), 0.015 - 0.17 * (1 - t(j * 5) ** 4) * (1 - 0.6 * x(i * 5) ** 2), t(j * 5) * halfWidth(x(i * 5))];
    sheet(mesh, Array.from({ length: 31 }, (_, i) => Array.from({ length: 21 }, (_, j) => under(i, j))), C.TWO_TONE, (i, j) => [i * 0.07, j * 0.06, 1], [0, -1, 0]);
    return (shell = mesh);
  }

  /* polygonal plates, sizes in metres: small on the flippers, a little larger on the neck */
  const FLIPPER_PLATE_m = 0.062, NECK_PLATE_m = 0.064;
  /* across is mirrored over the midline; dark plates above, pale underneath */
  function plates(mesh, from, size) {
    C.paint(mesh, from, C.SKIN_PLATE, (x, y, z, u, v, circ) => [u / size, Math.cos(v * TAU) * circ / 3.6 / size, v > 0.3 && v < 0.7 ? 0.85 : 0.3]);
  }

  /* a flipper's shaft from its root: `length` metres along the curve, bending back toward the tip */
  function shaft(root, side, length, pose, curve_deg) {
    const n = 10, path = [root];
    for (let i = 1; i < n; i++) {
      const f = (i - 0.5) / (n - 1);
      /* swept back, the blade straightens, so it never folds in under itself */
      const curve = curve_deg * clamp(1 + pose.sweep / 55, 0.25, 1);
      const s = (pose.sweep - curve * f - pose.elbow * smooth((f - 0.3) / 0.35)) * RAD, e = pose.elevation * (0.75 + 0.45 * f) * RAD;
      path.push(add(path[i - 1], scale([Math.sin(s) * Math.cos(e), Math.sin(e), side * Math.cos(s) * Math.cos(e)], length / (n - 1))));
    }
    return path;
  }
  function blade(mesh, path, chords, thick, twist_deg) {
    const n = 56, spine = C.resample(path, n);
    const widths = C.resample(chords.map((c, i) => [i / (chords.length - 1), c, 0]), n);
    const ups = spine.map((p, i) => {
      const t = norm(sub(spine[Math.min(n - 1, i + 1)], spine[Math.max(0, i - 1)]));
      const fwd = norm(sub([1, 0, 0], scale(t, t[0]))), up = norm(sub([0, 1, 0], scale(t, t[1])));
      const a = twist_deg * RAD * (0.25 + 0.6 * smooth(i / n * 2));
      return norm(add(scale(fwd, Math.cos(a)), scale(up, Math.sin(a))));
    });
    const from = mesh.v.length / 10;
    C.loft(mesh, spine.map((p, i) => [...p, Math.max(0.008, widths[i][1] / 2), thick * (1 - 0.75 * i / n)]), { segments: 36, up: ups });
    plates(mesh, from, FLIPPER_PLATE_m);
  }

  /* a front flipper's shaft, shoulder to tip */
  const foreShaft = (phase, side) => shaft([0.68, -0.02, side * 0.34], side, FORE_m + 0.08, stroke(phase), 44);

  function flippers(mesh, phase) {
    const now = stroke(phase);
    for (const side of [-1, 1]) {
      blade(mesh, foreShaft(phase, side), [0.24, 0.34, 0.35, 0.3, 0.23, 0.14, 0.03], 0.06, now.twist);
      /* the hind pair trail and steer */
      const steer = { sweep: -62 + 8 * Math.sin(TAU * phase + side), elevation: -6 + 6 * Math.sin(TAU * phase - 1), elbow: 0 };
      blade(mesh, shaft([-0.72, -0.03, side * 0.28], side, HIND_m + 0.06, steer, 14), [0.17, 0.25, 0.28, 0.24, 0.05], 0.04, 0);
    }
  }

  /* [along from the nape, height, half height, half width]: a blunt wedge, deepest behind the eyes, ending in a short round beak */
  const HEAD = [[0, 0.02, 0.15, 0.19], [0.22, 0.03, 0.12, 0.13], [0.4, 0.055, 0.148, 0.158], [0.52, 0.068, 0.168, 0.178], [0.62, 0.064, 0.148, 0.152], [0.7, 0.05, 0.118, 0.115], [0.755, 0.036, 0.094, 0.088], [0.795, 0.026, 0.064, 0.062], [0.815, 0.022, 0.012, 0.012]];
  /* the skull runs from SKULL_d to the beak's tip; the eye sits back along it on creature-geom SKULLS, low on the side */
  const BEAK_d = 0.815, SKULL_d = 0.38, EYE = { d: BEAK_d - C.SKULLS.turtle.eye * (BEAK_d - SKULL_d), y: 0.082, r: 0.05 };
  /* the horny cutting edge, [along, height]: from the tip back and down to the corner under the eye */
  const TOMIUM = C.gapeLine([0.808, 0.018], [EYE.d - 0.02, -0.008], { bow: 0.01 });
  const station = (d, j) => {
    const i = clamp(HEAD.findIndex((r) => r[0] >= d), 1, HEAD.length - 1), a = HEAD[i - 1], b = HEAD[i];
    return lerp(a[j], b[j], clamp((d - a[0]) / (b[0] - a[0]), 0, 1));
  };
  /* the cross section squares off from the neck to the forehead: flat crown, flat cheeks */
  const square = (d) => lerp(1, 0.74, smooth((d - 0.36) / 0.2));
  /* the skin at d along and `turn` radians round from the midline of the crown, toward +z */
  function skin(d, turn) {
    const e = square(d), c = Math.cos(turn), s = Math.sin(turn);
    return [d, station(d, 1) + station(d, 2) * Math.sign(c) * Math.abs(c) ** e, station(d, 3) * Math.sign(s) * Math.abs(s) ** e];
  }
  /* half width of the skin at d and height y */
  const wide = (d, y) => {
    const e = square(d), up = Math.min(0.98, Math.abs(y - station(d, 1)) / station(d, 2));
    return station(d, 3) * (1 - up ** (2 / e)) ** (e / 2);
  };

  /* The head's shields, one side of it: [name, along, degrees round from the crown]. A seed on the midline is one plate;
     the rest are mirrored. Each plate is the part of the head nearer its seed than any other, measured in metres
     with a degree taken at the head's mean radius. Layout read off the Commons drawing of the scutes. */
  const R_m = 0.14, SHIELD = 24, SHIELD_from = 0.385, SHIELD_to = 0.752;
  const SEEDS_head = [
    ['prefrontal', 0.716, 11], ['frontal', 0.54, 0], ['supraocular', 0.668, 30], ['supraocular', 0.62, 40],
    ['frontoparietal', 0.522, 30], ['parietal', 0.44, 0], ['parietal', 0.438, 36],
    ['postocular', 0.596, 66], ['postocular', 0.59, 91], ['postocular', 0.596, 117],
    ['temporal', 0.54, 58], ['temporal', 0.538, 82], ['temporal', 0.545, 108], ['temporal', 0.478, 62], ['temporal', 0.472, 87], ['temporal', 0.482, 112],
    ['temporal', 0.405, 62], ['temporal', 0.408, 88], ['temporal', 0.402, 112],
    ['loreal', 0.722, 33], ['loreal', 0.737, 56], ['loreal', 0.734, 78],
    /* the lids, many small scales, and the cheek scales round them */
    ...[['lid', 0.028, 80], ['lid', 0.03, 61], ['lid', 0.02, 100], ['lid', -0.002, 52], ['lid', -0.028, 62], ['lid', -0.036, 80], ['lid', -0.03, 99], ['lid', -0.006, 108], ['lid', 0.018, 112],
      ['cheek', 0.045, 98], ['cheek', -0.026, 120], ['cheek', 0.05, 73], ['cheek', 0.047, 118], ['cheek', -0.048, 68], ['cheek', -0.052, 93]].map(([name, along, deg]) => [name, EYE.d + along, deg]),
    ['jaw', 0.716, 112], ['jaw', 0.695, 138], ['jaw', 0.62, 146], ['jaw', 0.535, 140], ['jaw', 0.45, 139], ['jaw', 0.71, 180], ['jaw', 0.6, 180], ['jaw', 0.49, 180],
  ];
  /* what of polygon `poly` is nearer to p than to q */
  function nearer(poly, p, q) {
    const nx = q[0] - p[0], ny = q[1] - p[1], at = ((p[0] + q[0]) * nx + (p[1] + q[1]) * ny) / 2, out = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], da = a[0] * nx + a[1] * ny - at, db = b[0] * nx + b[1] * ny - at;
      if (da <= 0) out.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) out.push([a[0] + (b[0] - a[0]) * da / (da - db), a[1] + (b[1] - a[1]) * da / (da - db)]);
    });
    return out;
  }
  const SHIELDS = (() => {
    const half = Math.PI * R_m;
    const seeds = SEEDS_head.flatMap(([name, d, deg]) => (deg % 180 ? [1, -1] : [1]).map((side) => ({ name, at: [d, side * deg * RAD * R_m] })));
    return seeds.map(({ name, at }) => ({ name, at, poly: seeds.reduce((poly, o) => (o.at === at ? poly : nearer(poly, at, o.at)),
      [[SHIELD_from, -half], [SHIELD_to, -half], [SHIELD_to, half], [SHIELD_from, half]]) })).filter((c) => c.poly.length > 2);
  })();

  /* each shield is its own piece of skin: fanned from its middle, so the distance to its seam is exact at any size,
     slightly domed, and hatched in a direction of its own */
  function shield(mesh, cell, k) {
    const { poly } = cell, n = poly.length;
    const mid = [0, 1].map((j) => poly.reduce((a, p) => a + p[j], 0) / n);
    const lean = (shade(k + 3) - 0.5) * 1.3, cos = Math.cos(lean), sin = Math.sin(lean);
    const turn = Math.abs(mid[1]) / R_m / RAD;
    const pale = turn > 118 ? 0.85 : cell.name === 'lid' ? 0.24 : 0.13 + 0.17 * shade(k);
    const at = (d, a) => skin(d, a / R_m);
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % n], ex = q[0] - p[0], ey = q[1] - p[1], long = Math.hypot(ex, ey);
      if (long < 1e-4) return;
      const inward = Math.abs(ex * (mid[1] - p[1]) - ey * (mid[0] - p[0])) / long; /* from this seam to the middle */
      const STEPS = cell.name === 'lid' ? 3 : 5, base = mesh.v.length / 10, rows = [];
      for (let r = 0; r <= STEPS; r++) { /* r = 0 is the seam, STEPS the middle */
        const t = r / STEPS, row = [];
        for (let c = 0; c <= STEPS - r; c++) {
          const f = STEPS === r ? 0 : c / (STEPS - r);
          const d = lerp(lerp(p[0], q[0], f), mid[0], t), a = lerp(lerp(p[1], q[1], f), mid[1], t);
          const here = at(d, a), along = sub(at(d + 0.002, a), at(d - 0.002, a)), round = sub(at(d, a + 0.002), at(d, a - 0.002));
          let nrm = norm(cross(along, round));
          if (dot(nrm, [0, here[1] - station(d, 1), here[2]]) < 0) nrm = scale(nrm, -1);
          /* domed: the normal tips out toward the seam */
          const away = sub(here, at(mid[0], mid[1])), tipped = norm(add(nrm, scale(away, 5 * (1 - t))));
          row.push(mesh.v.length / 10);
          mesh.v.push(...add(here, scale(nrm, 0.0035 * smooth(t * 2))), ...tipped, (d - mid[0]) * cos + (a - mid[1]) * sin, t * inward * (cell.name === 'lid' ? 3.5 : 1), pale, SHIELD);
        }
        rows.push(row);
      }
      for (let r = 0; r < STEPS; r++) for (let c = 0; c < STEPS - r; c++) {
        mesh.i.push(rows[r][c], rows[r][c + 1], rows[r + 1][c]);
        if (c < STEPS - r - 1) mesh.i.push(rows[r][c + 1], rows[r + 1][c + 1], rows[r + 1][c]);
      }
    });
  }

  /* a scaly fold: a tube cut into small scales. Its strokes are asked for far finer than a pixel, so they average to a
     flat tone: along the lid they ringed the eye, across it they read as eyelashes */
  function fold(mesh, points, pale, step) {
    const from = mesh.v.length / 10;
    C.tube(mesh, points, 24, { segments: 10 });
    C.paint(mesh, from, SHIELD, (x, y, z, u, v, circ) => [u * 40, Math.min(Math.abs(wrap(u / step) - 0.5), Math.abs(wrap(v * circ / step / 1.3) - 0.5)) * step * 1.3, pale]);
  }

  /* the head at rest, without its breath: built once, then posed every frame */
  let headAtRest;
  function skull() {
    if (headAtRest) return headAtRest;
    const mesh = C.createMesh();
    const at = (d, y, z = 0) => [0.82 + d, y, z];
    const on = (d, y, z, out = 1.02) => at(d, y, z * wide(d, y) * out);
    /* the neck, in soft small scales */
    C.tube(mesh, HEAD.filter((r) => r[0] <= 0.4).concat([[0.42, station(0.42, 1), station(0.42, 2) * 0.97, station(0.42, 3) * 0.97]]).map(([d, y, h, w]) => [...at(d, y), h, w]), 24, { segments: 32 });
    plates(mesh, 0, NECK_PLATE_m);
    const from = mesh.v.length / 10;
    SHIELDS.forEach((cell, k) => shield(mesh, cell, k));
    for (let i = from * 10; i < mesh.v.length; i += 10) mesh.v[i] += 0.82;
    /* the horny sheath of the beak: smooth, dark on its upper half, pale below */
    const beak = mesh.v.length / 10;
    const NT = 36, ND = 10;
    for (let i = 0; i <= ND; i++) for (let j = 0; j <= NT; j++) {
      const d = lerp(SHIELD_to - 0.004, BEAK_d, i / ND), turn = (j / NT - 0.5) * TAU, here = skin(d, turn);
      const along = sub(skin(Math.min(BEAK_d, d + 0.002), turn), skin(d - 0.002, turn)), round = sub(skin(d, turn + 0.01), skin(d, turn - 0.01));
      let nrm = norm(cross(along, round));
      if (dot(nrm, [0.4, here[1] - station(d, 1), here[2]]) < 0) nrm = scale(nrm, -1);
      mesh.v.push(here[0] + 0.82, here[1], here[2], ...nrm, here[1] * 1.7, i === 0 ? 0 : 1, here[1] > lerp(0.022, 0.012, i / ND) ? 0.5 : 0.85, SHIELD);
    }
    for (let i = 0; i < ND; i++) for (let j = 0; j < NT; j++) {
      const a = beak + i * (NT + 1) + j, b = a + NT + 1;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
    /* the socket, the heavy scaled shelf over it and the cheek */
    const eyeAt = (z) => at(EYE.d, EYE.y, z * (wide(EYE.d, EYE.y) - 0.002));
    C.sculpt(mesh, from, [-1, 1].flatMap((z) => [
      { at: on(EYE.d, EYE.y, z, 1), r: 0.085, push: -0.018 },
      { at: on(EYE.d, EYE.y + 0.066, z, 1), r: 0.082, push: 0.018 },
      { at: on(EYE.d - 0.08, 0.05, z, 1), r: 0.11, push: 0.01 },
    ]));
    for (const z of [-1, 1]) {
      const out = norm([0.34, 0.16, z]), across = norm(cross([0, 1, 0], out)), over = cross(out, across);
      const centre = eyeAt(z), r = EYE.r;
      const rim = (x, y, out_) => add(centre, add(add(scale(across, x * r * z), scale(over, y * r)), scale(out, out_ * r)));
      /* the eyeball: large, all but all iris in a mid-dark hatching round a wide pupil */
      const ball = mesh.v.length / 10;
      C.blob(mesh, centre, out, r * 0.42, r * 0.92, r * 1.06, 8, 24);
      C.paint(mesh, ball, SHIELD, (x, y) => [y * 1.6, 1, 0.12]);
      C.blob(mesh, rim(0.08, 0.06, 0.42), across, r * 0.68, r * 0.68, r * 0.1, 8, 16);
      /* the supraocular shelf: one heavy level ledge, longer than the eye, so its shadow lies on the eye and no ring
         closes round it; below, the thick scaly lower lid */
      fold(mesh, [[...rim(-1.7, 0.6, -0.25), 0.006, 0.006], [...rim(-0.9, 1.14, 0.3), 0.019, 0.019], [...rim(0.1, 1.24, 0.44), 0.023, 0.023], [...rim(0.95, 1.04, 0.28), 0.017, 0.017], [...rim(1.6, 0.45, -0.3), 0.005, 0.005]], 0.24, 0.034);
      fold(mesh, [[...rim(-1.1, -0.3, -0.14), 0.003, 0.003], [...rim(-0.6, -1.02, 0.08), 0.01, 0.01], [...rim(0.15, -1.22, 0.12), 0.012, 0.012], [...rim(0.85, -0.92, 0.04), 0.009, 0.009], [...rim(1.15, -0.3, -0.14), 0.003, 0.003]], 0.42, 0.027);
      /* the mouth, saw-edged: a turtle that grazes has serrations along its jaw */
      const edge = C.resample(TOMIUM.map(([d, y]) => [d, y, 0]), 21).map(([d, y], i) => {
        const k = i && i < 20 ? 0.0052 : 0.002;
        return [...on(d, y + (i % 2 ? 0.0036 : -0.0036), z, 1.04), k, k];
      });
      C.loft(mesh, edge, { segments: 5, material: 8 });
      C.blob(mesh, at(0.798, 0.056, z * 0.02), [1, 0.3, z * 0.3], 0.007, 0.006, 0.009, 8, 8); /* nostril */
    }
    C.mark(mesh, { centre: at(0.57, 0.06), crown: at(0.53, 0.236), snout: at(BEAK_d, 0.022), eyeL: eyeAt(-1), eyeR: eyeAt(1) });
    return (headAtRest = mesh);
  }

  /* the breath lifts the head, and it is carried a little rolled and turned, so the near eye shows from above */
  const ROLL = 0.2, TURN = 0.12;
  function head(mesh, breathe) {
    const lift = smooth(breathe), from = mesh.v.length / 10;
    C.append(mesh, skull());
    const v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      const d = v[i] - 0.82, k = smooth(d / 0.45), kept = v[i + 9] === 10; /* a landmark has no normal to turn */
      const cr = Math.cos(ROLL * k), sr = -Math.sin(ROLL * k), ct = Math.cos(TURN * k), st = Math.sin(TURN * k);
      for (const at of kept ? [i] : [i, i + 3]) {
        const y0 = at === i ? 0.05 : 0, y = v[at + 1] - y0, z = v[at + 2], x = v[at] - (at === i ? 1.22 : 0);
        const y1 = y * cr - z * sr, z1 = y * sr + z * cr;
        v[at] = x * ct + z1 * st + (at === i ? 1.22 : 0);
        v[at + 1] = y1 + y0;
        v[at + 2] = -x * st + z1 * ct;
      }
      v[i + 1] += lift * 0.42 * clamp(d / 0.7, 0, 1) ** 1.3;
    }
    C.tube(mesh, [[-0.95, -0.02, 0, 0.05, 0.07], [-1.09, -0.035, 0, 0.022, 0.03], [-1.17, -0.04, 0, 0.003, 0.003]], 10, { segments: 10, material: 6 });
  }

  function model(mesh, now) {
    const from = mesh.v.length / 10;
    C.append(mesh, carapace());
    flippers(mesh, now.phase);
    head(mesh, now.breathe);
    /* it rises as the flippers come down, and lifts its front to breathe */
    const rise = -0.0012 * stroke(now.phase).elevation, pitch = 0.16 * smooth(now.breathe);
    const c = Math.cos(pitch), s = Math.sin(pitch), v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      for (const k of [i, i + 3]) { const x = v[k], y = v[k + 1]; v[k] = x * c - y * s; v[k + 1] = x * s + y * c; }
      v[i + 1] += rise;
    }
    return mesh;
  }

  const VIEW = { yaw: 34, pitch: 44, at: [0, -0.27, 0], span: [3.2, 2.9], radius: 2.3, ground: false };

  C.turtle = { SHIELD, SHIELDS, BEAK_d, SKULL_d, EYE, TOMIUM, FLIPPER_PLATE_m, CL, HEIGHT_m, FORE_m, HIND_m, HEAD_m, BEAT_s, STAGES, SEEDS, STILL, VIEW, foreShaft, halfWidth, stageAt, stroke, shellAt, rest, advance, model };
  if (!C.AtelierCreature) return;

  class CreatureTurtle extends C.AtelierCreature {
    get animal() { return 'Green sea turtle'; }
    get action() { return 'Come up for air'; }
    get helmetFit() { return { r: 1.3, at: [.3, .05], neck: [-1, -.15], collar: 33 }; }
    get view() { return VIEW; }

    reset() { this.swim = rest(); }
    pose() { this.swim = { ...STILL }; }
    get busy() { return this.swim.breathe > 0; }
    step(dt_s, held) { this.swim = advance(this.swim, dt_s, held); }
    build(mesh) { model(mesh, this.swim); return {}; }

    describe() {
      if (this.swim.breathe > 0.5) return `Green sea turtle lifting its head to breathe, one flipper beat every ${BEAT_s} seconds.`;
      return `Green sea turtle flying under water: ${stageAt(this.swim.phase)} of a ${BEAT_s} second flipper beat.`;
    }
  }
  C.AtelierCreature.define('creature-turtle', CreatureTurtle);
})();
