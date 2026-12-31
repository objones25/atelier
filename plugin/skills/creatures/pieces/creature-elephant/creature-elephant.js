/* <creature-elephant>: an African bush bull walking, its trunk swinging; held, it stands and raises the trunk.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Gait timing from elephant walking studies; outline and head read by eye off photographs. Metres. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, norm, cross, dot } = C.v;

  const SPEED_m_s = 1, STRIDE_s = 2.4, STRIDE_m = SPEED_m_s * STRIDE_s;
  const DUTY = { fore: 0.73, hind: 0.71 };
  /* lateral sequence: left hind, left fore, right hind, right fore */
  const BEAT = { lh: 0, lf: 0.25, rh: 0.5, rf: 0.75 };
  const LIFT = 0.17, STILL_PHASE = 0.34;
  /* upper and lower bone of each leg, and how far the shoulder or hip stands from a planted foot */
  const BONE = { upper: 1.02, lower: 0.95 }, REACH = 1.95, ANKLE = 0.3, ROOT_SHARE = 0.25;
  const TRUNK_m = 2.45, TRUNK_N = 18, CROWN_y = 3.34, TRUNK_ROOT = [2.1, 2.5, 0];

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;
  const TAU = Math.PI * 2, RAD = Math.PI / 180;

  /* one foot: x relative to its mid-stance spot, y off the ground, k its progress through stance or swing */
  function foot(q, duty) {
    const half = STRIDE_m * duty / 2;
    if (q < duty) { const k = q / duty; return { stance: true, k, x: half * (1 - 2 * k), y: 0 }; }
    const k = (q - duty) / (1 - duty), back = -STRIDE_m * (1 - duty); /* leaves and lands at ground speed: no skid */
    const h = [2 * k ** 3 - 3 * k ** 2 + 1, k ** 3 - 2 * k ** 2 + k, -2 * k ** 3 + 3 * k ** 2, k ** 3 - k ** 2];
    return { stance: false, k, x: -half * h[0] + back * h[1] + half * h[2] + back * h[3], y: LIFT * Math.sin(Math.PI * k) };
  }

  function gait(phase) {
    const g = {};
    for (const [name, at] of Object.entries(BEAT)) g[name] = foot(wrap(phase - at), name[1] === 'f' ? DUTY.fore : DUTY.hind);
    g.bob = 0.018 * Math.cos(2 * TAU * (phase - 0.1));
    return g;
  }

  function legs(phase, look) {
    const g = gait(phase);
    return Object.keys(BEAT).map((name) => {
      const f = { ...g[name], y: g[name].y * (1 - look) };
      const side = name[0] === 'l' ? -1 : 1, fore = name[1] === 'f', home = fore ? 0.75 : -1.22;
      /* the leg is a near-straight strut: the shoulder or hip rides up over the planted foot */
      const lean = (1 - ROOT_SHARE) * f.x;
      const root = [home + ROOT_SHARE * f.x, ANKLE + Math.sqrt(REACH ** 2 - lean ** 2), side * 0.44];
      const wanted = [home + f.x, ANKLE + f.y, side * 0.42];
      const { joint, end } = C.twoBone(root, wanted, BONE.upper, BONE.lower, [fore ? -1 : 1, 0, 0]);
      return { name, side, fore, home, root, joint, ankle: end, wanted, foot: f, upper: BONE.upper, lower: BONE.lower };
    });
  }

  /* The trunk as a chain of equal links, so it never stretches. `look` 0 hangs and swings, 1 is raised. */
  function trunk(phase, look, t_s) {
    const up = smooth(look), points = [TRUNK_ROOT.slice()], link = TRUNK_m / TRUNK_N;
    for (let i = 0; i < TRUNK_N; i++) {
      const s = (i + 0.5) / TRUNK_N;
      /* heading in degrees from straight ahead: down the face and curled at the tip, or forward, up and over */
      const hang = -62 - 36 * smooth(s / 0.5) + 95 * smooth((s - 0.7) / 0.3) + 7 * s * Math.sin(TAU * phase - 3 * s);
      const raised = -28 + 128 * smooth(s / 0.65) + 70 * smooth((s - 0.68) / 0.32) + 5 * s * Math.sin(t_s * 7 - 4 * s);
      /* the root leads and the tip follows, so the trunk curls up rather than poking straight out */
      const a = (lerp(hang, raised, smooth(1.7 * up - 0.7 * s)) - 75 * s * Math.sin(Math.PI * up)) * RAD;
      const aside = (1 - up) * 0.34 * s * Math.sin(TAU * phase - 1.4 * s);
      points.push(add(points[i], scale(norm([Math.cos(a), Math.sin(a), aside]), link)));
    }
    return points;
  }

  /* held, it slows to a stand and lifts the trunk */
  function advance({ phase, look, t_s }, dt_s, held) {
    const now = Math.min(1, Math.max(0, look + (held ? dt_s / 1.4 : -dt_s / 1.2)));
    return { phase: phase + dt_s / STRIDE_s * (1 - now), look: now, t_s: t_s + dt_s };
  }

  /* ---- the mesh ---- */
  const VIEW = { yaw: 27, pitch: 6, at: [0.75, 2.02, 0], span: [6.6, 4.4], radius: 3.4 };
  /* walking, it fills the frame; the camera draws back to make room for the raised trunk */
  const view = (look) => { const k = smooth(look * 2); return { ...VIEW, at: [lerp(0.62, 0.75, k), lerp(1.8, 2.02, k), 0], span: VIEW.span.map((n) => n * lerp(0.88, 1, k)) }; };
  const TO_CAM = [Math.sin(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD), Math.sin(VIEW.pitch * RAD), Math.cos(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD)];

  /* [x, top, belly, half width]: square hindquarters, the hollow of the back, the shoulder highest */
  const BODY = [[-1.98, 2.55, 2.2, 0.08], [-1.88, 2.84, 1.82, 0.56], [-1.6, 3.0, 1.58, 0.68], [-1.2, 3.02, 1.42, 0.78], [-0.7, 2.9, 1.2, 0.84],
    [-0.25, 2.86, 1.08, 0.87], [0.25, 3.0, 1.12, 0.82], [0.75, 3.2, 1.3, 0.72], [1.15, 3.14, 1.55, 0.6], [1.55, 3.02, 1.85, 0.42]];

  /* grey hide, on the theropod's material 6: broken strokes over a net of cracks. Its limb range (u from 19 to 29) is
     an even grey with no back or belly. Creases run round a part, `slant` leaning them along it; `round` is its girth in
     metres. `level` lays them across the
     head instead, which has no straight axis. `fold` tips the normals in soft waves `every` metres, the loose skin that hangs in them */
  const HIDE = 6, CREASE = 0.55; /* CREASE: cells drawn out along the crease */
  function hide(mesh, from, segments, { round, slant = 0, fold = 0, every = 0.3, level = false }) {
    C.paint(mesh, from, HIDE, (x, y, z, u, v) => {
      if (level) return [20 + (x + Math.abs(z)) * CREASE, 0.3, (0.85 * y - 0.6 * x + 0.05 * Math.sin(x * 9 + y * 6 + 4 * z)) * 1.4 / 0.3];
      const about = Math.min(v, 1 - v) * round;
      return [20 + about * CREASE, 0.3, (u + slant * about + 0.05 * Math.sin(about * 4 + u * 3)) / 0.3];
    });
    if (!fold) return;
    const v = mesh.v, row = (segments + 1) * 10;
    for (let i = from * 10; i + row < v.length; i += 10) {
      const along = norm([0, 1, 2].map((j) => v[i + row + j] - v[i + j]));
      const c = v[i + 8] * 0.3, tip = fold * Math.sin(c / every * TAU + 1.6 * Math.sin((v[i + 6] - 20) * 5));
      const n = norm([0, 1, 2].map((j) => v[i + 3 + j] - along[j] * tip));
      v[i + 3] = n[0]; v[i + 4] = n[1]; v[i + 5] = n[2];
    }
  }
  const tube = (mesh, points, rings, segments, skin, up) => {
    const from = mesh.v.length / 10;
    C.tube(mesh, points, rings, { segments, up });
    hide(mesh, from, segments, skin);
    return from;
  };

  /* the flank as numbers: how far out the body's side is at (x, y), and which way it faces there */
  const RINGS = C.resample(BODY.map(([x, top, belly, w]) => [x, (top + belly) / 2, 0, (top - belly) / 2, w]), 90);
  function flank(x, y, side) {
    let hi = 1;
    while (hi < RINGS.length - 1 && RINGS[hi][0] < x) hi++;
    const a = RINGS[hi - 1], b = RINGS[hi], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
    const [cy, h, w] = [1, 3, 4].map((j) => lerp(a[j], b[j], t)), k = 1 - ((y - cy) / h) ** 2;
    if (k <= 0.02 || x < RINGS[0][0]) return { z: 0, n: null };
    const z = w * Math.sqrt(k);
    return { z, n: norm([-(b[4] - a[4]) / (b[0] - a[0]) * Math.sqrt(k), (y - cy) / h ** 2 * w, side * z / w]) };
  }
  /* the body's creases as a function of place, so a leg can carry on the very same ones where it leaves the body */
  const about = (y) => (3.2 - y) * 1.1;
  const crease = (x, y) => x + 0.32 * about(y) + 0.05 * Math.sin(about(y) * 4 + x * 3);
  const sag = (x, y) => 0.24 * Math.sin(crease(x, y) / 0.42 * TAU + 1.6 * Math.sin(about(y) * 2.7));

  function body(mesh, bob) {
    const from = mesh.v.length / 10, v = mesh.v;
    C.tube(mesh, BODY.map(([x, top, belly, w]) => [x, (top + belly) / 2 + bob, 0, (top - belly) / 2, w]), 40, { segments: 28 });
    C.paint(mesh, from, HIDE, (x, y) => [20 + about(y - bob) * CREASE, 0.3, crease(x, y - bob) / 0.3]);
    for (let i = from * 10; i < v.length; i += 10) {
      const n = norm([v[i + 3] - sag(v[i], v[i + 1] - bob), v[i + 4], v[i + 5]]);
      v[i + 3] = n[0]; v[i + 4] = n[1]; v[i + 5] = n[2];
    }
  }

  function leg(mesh, bob, { side, fore, home, root, joint, ankle, foot: f }) {
    const on = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
    /* lifted, the wrist folds and the sole turns back; the hind foot barely does */
    const fold = f.stance ? 0 : Math.sin(Math.PI * f.k) * (fore ? 0.75 : 0.35);
    const down = [-Math.sin(fold), -Math.cos(fold), 0], ahead = [Math.cos(fold), -Math.sin(fold), 0];
    const sole = (k) => add(ankle, scale(down, k));
    const [top, mid, low] = fore ? [0.42, 0.25, 0.185] : [0.5, 0.3, 0.18];
    const hung = [home + (fore ? 0 : 0.08), root[1], root[2]]; /* the muscle's top stays put in the body while the leg swings */
    const from = mesh.v.length / 10, v = mesh.v;
    tube(mesh, [
      [...add(hung, [0, 0.5, -side * 0.2]), top * 0.6, 0.1], [...add(hung, [0, 0.2, -side * 0.08]), top * 0.95, 0.25], [...add(root, [0, -0.1, 0]), top, fore ? 0.265 : 0.31],
      [...on(root, joint, 0.55), (top + mid) / 2, 0.275], [...joint, mid, 0.225], [...on(joint, ankle, 0.5), low * 1.08, 0.185], [...ankle, low, 0.175],
      [...sole(0.14), low * 1.08, 0.192], [...sole(0.27), low * 1.16, 0.206],
    ], 28, 16, { round: 1.5, slant: 0.12, fold: 0.3, every: 0.2 }, [1, 0, 0]);
    /* No seam: above the knee the creases turn into the body's own, and wherever the leg stands less than a hand
       proud of the flank it is shaded as the flank. */
    /* the leg's own creases start level with the body's or ahead: behind, the two cancel in the blend and scramble */
    const shift = crease(home, 1.5) - v[from * 10 + 8] * 0.3 - 0.8;
    const axis = (y) => { const [a, b] = y > joint[1] ? [root, joint] : [joint, ankle]; return lerp(b[0], a[0], Math.min(1, Math.max(0, (y - b[1]) / (a[1] - b[1])))); };
    for (let i = from * 10; i < v.length; i += 10) {
      const x = v[i], y = v[i + 1] - bob, high = smooth((y - 0.7) / (fore ? 1 : 1.3)), own = v[i + 8] * 0.3 + shift;
      v[i + 8] = own / 0.3;
      if (!high) continue;
      const still = lerp(home + (x - axis(y)) * 0.5, x, smooth((y - 1.3) / 0.6)); /* where this skin is when the leg stands */
      v[i + 6] = lerp(v[i + 6], 20 + about(y) * CREASE, high);
      v[i + 8] = lerp(own, crease(still, y), high) / 0.3;
      const skin = flank(x, y, side), proud = skin.n ? 1 - smooth((v[i + 2] * side - skin.z - 0.01) / 0.13) : 0;
      if (!proud) continue;
      const n = norm([0, 1, 2].map((j) => lerp(v[i + 3 + j], skin.n[j] - (j ? 0 : sag(x, y)), proud)));
      v[i + 3] = n[0]; v[i + 4] = n[1]; v[i + 5] = n[2];
    }
    /* a flat sole: closed as part of the tube, the tube's even rings would make it a cone */
    const base = v.length / 10;
    C.loft(mesh, [[...sole(0.268), low * 1.16, 0.206], [...sole(0.288), low * 1.12, 0.2], [...sole(0.29), 0.01, 0.01]], { segments: 16, up: [1, 0, 0] });
    hide(mesh, base, 16, { round: 1.3 });
    for (const [a, wide] of [[-0.75, 0.05], [-0.2, 0.062], [0.4, 0.06], [0.95, 0.046]]) {
      const out = add(scale(ahead, Math.cos(a)), [0, 0, Math.sin(a) * side]), nail = v.length / 10;
      const nailAt = (k) => add(sole(k), [out[0] * low * 1.08, out[1] * low * 1.08, out[2] * 0.19]);
      C.tube(mesh, [[...nailAt(0.182), 0.004, wide * 0.5], [...nailAt(0.2), 0.024, wide * 0.85], [...nailAt(0.25), 0.032, wide], [...nailAt(0.284), 0.03, wide * 0.95]], 7, { segments: 12, up: out });
      C.paint(mesh, nail, C.TWO_TONE, (x, y, z) => [y, x + z, 1]);
    }
    for (let i = from * 10; i < v.length; i += 10) if (v[i + 1] < 0) v[i + 1] = 0;
  }

  /* One great ear: [x, y] of the line it hangs from and of its free edge, matched top to bottom. Both ends of the edge
     come back to the head, so it has no corner. Broadest at the top, it narrows to a lobe beside the jaw. */
  const EAR = {
    root: [[1.68, 3.0], [1.57, 2.8], [1.53, 2.5], [1.55, 2.2], [1.58, 1.98]],
    edge: [[1.6, 3.08], [1.36, 3.2], [1.02, 3.23], [0.7, 3.08], [0.5, 2.77], [0.48, 2.42], [0.55, 2.08], [0.72, 1.78], [0.98, 1.57], [1.26, 1.5], [1.47, 1.68]],
  };
  const EAR_ROWS = 26, EAR_COLS = 13;
  const [EAR_ROOT, EAR_EDGE] = [EAR.root, EAR.edge].map((line) => C.resample(line.map(([x, y]) => [x, y, 0]), EAR_ROWS));
  /* `spread` 0 lying back, 1 fanned out. A sheet with no bone in it: each step out from the head turns by its own angle,
     so it curves, and the edge follows the root late, as a wave running out through it. */
  function ear(mesh, side, spread, t_s, bob) {
    const held = side < 0 ? 0.55 : 1; /* the far ear is closer in and shorter, or bits of it show over the brow and under the chin */
    const beat = Math.sin(TAU * 0.16 * t_s) ** 2, step = 1 / (EAR_COLS - 1);
    const grid = EAR_ROOT.map((q, i) => {
      const t = i / (EAR_ROWS - 1), e = EAR_EDGE[i], nick = 1 + 0.018 * Math.sin(i * 2.6) + 0.02 * Math.sin(i * 1.1 + 2); /* a worn edge */
      const way = [(e[0] - q[0]) * nick, (e[1] - q[1]) * nick], long = Math.hypot(...way);
      let run = 0, z = 0.42;
      return Array.from({ length: EAR_COLS }, (_, j) => {
        const s = j * step;
        if (j) {
          const rest = 78 - 58 * s, wave = (5 + 9 * beat) * Math.sin(TAU * 0.55 * t_s - 2.2 * s - 0.9 * t) * s;
          const ribs = 12 * Math.sin(15 * t + 2.5 * s) * Math.sin(Math.PI * s), curl = -40 * (1 - 0.6 * spread) * smooth((s - 0.72) / 0.28) * (0.35 + 0.65 * smooth((0.4 - t) / 0.3));
          const a = (lerp(rest, 48, spread) * held + wave + ribs + curl) * RAD;
          run += Math.cos(a) * step * 1.3; z += Math.sin(a) * step * long;
        }
        return [q[0] + way[0] * run, (side < 0 ? lerp(2.6, q[1] + way[1] * run, 0.55) : q[1] + way[1] * run) + bob, side * z];
      });
    });
    const base = mesh.v.length / 10;
    grid.forEach((row, i) => row.forEach((p, j) => {
      const along = sub(grid[Math.min(i + 1, EAR_ROWS - 1)][j], grid[Math.max(i - 1, 0)][j]);
      const across = sub(row[Math.min(j + 1, EAR_COLS - 1)], row[Math.max(j - 1, 0)]);
      let n = norm(cross(along, across));
      if (dot(n, TO_CAM) < 0) n = scale(n, -1);
      /* evenly spaced strokes that run out from the head and droop toward the rim; fanned from the root they bunch into flat grey */
      const s = j * step, [q, e] = [EAR_ROOT[i], EAR_EDGE[i]], rest = lerp(q[1], e[1], s), long = Math.hypot(e[0] - q[0], e[1] - q[1]);
      mesh.v.push(...p, ...n, 20 + 0.4 * s * long, 0.3, (3.3 - rest - 0.14 * s * s * long + 0.02 * Math.sin(5 * s + i * 0.5)) / 0.3, HIDE);
    }));
    for (let i = 0; i < EAR_ROWS - 1; i++) for (let j = 0; j < EAR_COLS - 1; j++) {
      const a = base + i * EAR_COLS + j, b = a + EAR_COLS;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  /* turns what was built from `from` about an upright axis (yaw) and nods it (pitch), at the neck */
  const NECK = [1.35, 2.6, 0];
  function turn(mesh, from, yaw, pitch) {
    const c = Math.cos(yaw), s = Math.sin(yaw), nc = Math.cos(pitch), ns = Math.sin(pitch), v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) for (const [at, o] of [[i, NECK], [i + 3, [0, 0, 0]]]) {
      const px = v[at] - o[0], py = v[at + 1] - o[1], z = v[at + 2];
      const x = px * nc - py * ns;
      v[at] = o[0] + x * c - z * s; v[at + 1] = o[1] + px * ns + py * nc; v[at + 2] = x * s + z * c;
    }
  }

  function head(mesh, { phase, look, t_s }, bob) {
    const from = mesh.v.length / 10, up = smooth(look);
    const at = (x, y, z = 0) => [x, y + bob, z];
    /* a tall domed skull, a flat forehead running down into the trunk */
    const skull = tube(mesh, [[...at(1.2, 2.5), 0.5, 0.4], [...at(1.6, 2.76), 0.55, 0.46], [...at(1.88, 2.84), 0.48, 0.43],
      [...at(2.04, 2.7), 0.37, 0.38], [...at(2.1, 2.52), 0.27, 0.3], [...at(2.12, 2.36), 0.12, 0.18]], 30, 24, { level: true });
    C.sculpt(mesh, skull, [-1, 1].flatMap((z) => [
      { at: at(2.02, 2.63, z * 0.38), r: 0.15, push: -0.03 },
      { at: at(2.04, 2.8, z * 0.36), r: 0.22, push: 0.06 },
      { at: at(1.72, 2.62, z * 0.45), r: 0.24, push: -0.05 }, /* the hollow before the ear */
    ]));
    /* the chin and pointed lower lip, hung under the trunk */
    tube(mesh, [[...at(1.45, 2.25), 0.3, 0.3], [...at(1.75, 2.08), 0.22, 0.22], [...at(1.98, 1.93), 0.1, 0.11], [...at(2.06, 1.8), 0.02, 0.025]], 12, 14, { round: 1.4 });
    const chain = trunk(phase, look, t_s);
    tube(mesh, chain.map((p, i) => {
      const s = i / TRUNK_N, r = lerp(0.29, 0.075, smooth(s * 1.25) * 0.55 + s * 0.45);
      return [p[0], p[1] + bob, p[2], i === TRUNK_N ? r * 0.7 : r, i === TRUNK_N ? r * 0.8 : r];
    }), 50, 18, { round: 1.3, fold: 0.32, every: 0.16 });
    for (const z of [-1, 1]) {
      ear(mesh, z, up, t_s, bob);
      C.tube(mesh, [[...at(1.92, 2.3, z * 0.22), 0.105, 0.105], [...at(2.2, 1.86, z * 0.34), 0.095, 0.095], [...at(2.58, 1.58, z * 0.38), 0.07, 0.07],
        [...at(2.98, 1.6, z * 0.33), 0.03, 0.03], [...at(3.14, 1.72, z * 0.29), 0.004, 0.004]], 20, { segments: 10, material: 7 });
      /* a small round eye, dark all over, half hooded: the lids are folds of the same hide */
      const eye = at(2.03, 2.63, z * 0.35), out = norm([0.45, -0.08, z]);
      C.blob(mesh, eye, out, 0.036, 0.035, 0.05, 8, 16);
      C.blob(mesh, add(eye, add(scale(out, 0.034), [0.008, 0.006, 0])), out, 0.002, 0.006, 0.006, 9, 6);
      for (const [y, h, w, deep] of [[0.044, 0.032, 0.088, 0.048], [-0.046, 0.02, 0.08, 0.036]]) {
        const lid = mesh.v.length / 10;
        C.blob(mesh, add(eye, [0, y, 0]), out, deep, h, w, HIDE, 14);
        hide(mesh, lid, 14, { level: true });
        /* the lower lid faces the ground; lit like the cheek it reads as a white flake */
        if (y < 0) for (let i = lid * 10; i < mesh.v.length; i += 10) [mesh.v[i + 3], mesh.v[i + 4], mesh.v[i + 5]] = norm([mesh.v[i + 3], mesh.v[i + 4] - 0.7, mesh.v[i + 5]]);
      }
    }
    C.mark(mesh, { centre: at(1.82, 2.76), crown: at(1.85, CROWN_y), snout: at(2.36, 2.46), eyeL: at(2.04, 2.63, -0.36), eyeR: at(2.04, 2.63, 0.36) });
    turn(mesh, from, 0.2 - 0.06 * up, 0.13 * up);
  }

  function tail(mesh, phase, bob) {
    const sway = (k) => Math.sin(TAU * (phase - 0.2 * k)) * 0.13 * k;
    const points = [[-1.72, 2.74, 0.1], [-1.99, 2.56, 0.085], [-2.11, 2.1, 0.055], [-2.1, 1.45, 0.033]]
      .map(([x, y, r], i) => [x, y + bob, sway(i / 3), r, r]);
    tube(mesh, points, 16, 8, { round: 0.35 });
    const [x, y, z] = points.at(-1);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU, out = [0.055 * Math.cos(a), 0, 0.055 * Math.sin(a)];
      C.tube(mesh, [[x, y + 0.1, z, 0.012, 0.012], [x + out[0], y - 0.12, z + out[2], 0.01, 0.01], [x + out[0] * 1.3, y - 0.36 - 0.05 * (i % 3), z + out[2] * 1.3, 0.002, 0.002]], 5, { segments: 4, material: 8 });
    }
  }

  function model(mesh, state) {
    const g = gait(state.phase), bob = g.bob * (1 - state.look);
    body(mesh, bob);
    head(mesh, state, bob);
    for (const l of legs(state.phase, state.look)) leg(mesh, bob, l);
    tail(mesh, state.phase, bob);
    return mesh;
  }

  C.elephant = { SPEED_m_s, STRIDE_s, STRIDE_m, TRUNK_m, CROWN_y, STILL_PHASE, BODY, view, gait, legs, leg, flank, ear, turn, trunk, advance, model };
  if (!C.AtelierCreature) return;

  class CreatureElephant extends C.AtelierCreature {
    get animal() { return 'African bush elephant'; }
    get action() { return 'Raise the trunk'; }
    get helmetFit() { return { r: 2.1, at: [-0.1, -0.15], neck: [-0.75, -0.8], collar: 55, zoom: 0.8 }; }
    get view() { return view(this.now ? this.now.look : 0); }

    reset() { this.now = { phase: 0, look: 0, t_s: 0 }; }
    pose() { this.now = { phase: STILL_PHASE, look: 0, t_s: 0 }; }
    get busy() { return this.now.look > 0; }
    step(dt_s, held) { this.now = advance(this.now, dt_s, held); }

    build(mesh) {
      model(mesh, this.now);
      return { scroll: this.now.phase * STRIDE_m };
    }

    describe() {
      if (this.now.look > 0.5) return 'African bush elephant standing still, trunk raised, ears spread.';
      return `African bush elephant walking at ${SPEED_m_s}\u00a0m/s: one stride every ${STRIDE_s}\u00a0s, trunk swinging.`;
    }
  }
  C.AtelierCreature.define('creature-elephant', CreatureElephant);
})();
