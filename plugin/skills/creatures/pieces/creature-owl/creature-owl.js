/* <creature-owl>: a barn owl on a post. It looks about, turns its face to the pointer, and on its button lifts off.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Length 34 cm and span 80 to 95 cm (Wikipedia, Western_barn_owl); the head turns 270 degrees in all (Wikipedia, Owl).
   The 6 Hz beat is an Australian boobook's (Lawley et al. 2019): no barn owl figure was found.
   The outline, the facial disc, the looking, the turning speed and the flight path are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, cross, norm, dot } = C.v;

  const RAD = Math.PI / 180;
  const LENGTH = 2;                                  /* 34 cm in world units */
  const BEAT_Hz = 6, DOWN = 0.55, TURN_deg_s = 220, YAW_MAX_deg = 135;
  const LIFT_s = 0.2, AIR_s = 2, FLIGHT_s = 2.9, RISE = 0.56;
  const VIEW = { yaw: 35, pitch: 9, radius: 3, ground: false };
  const VIEWER_deg = 90 - VIEW.yaw;                  /* the head yaw that faces the camera */
  const LAMP = [-0.05, 0.5, 0.86];                   /* toward the default light, up and left of the viewer */
  const DIM = [0.75, -0.45, -0.49];                  /* side on to that light: where the disc is shaded */
  const SIT = -0.27;                                 /* how far it settles onto its legs */

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;
  const rand = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

  /* left alone: [from this second, look this way], round and round */
  const LOOKS = [[0, VIEWER_deg], [3, 5], [5.5, -45], [8, VIEWER_deg], [11, 128], [13.5, VIEWER_deg]], LOOK_s = 16;
  const idle = (t_s) => LOOKS.findLast(([at]) => at <= t_s % LOOK_s)[1];

  const rest = () => ({ t_s: 0, yaw_deg: VIEWER_deg, flight_s: null, attended: false });
  function advance(now, dt_s, { launch = false, pointer_deg = null } = {}) {
    let { flight_s } = now;
    if (launch && !now.attended && flight_s === null) flight_s = 0;
    else if (flight_s !== null) { flight_s += dt_s; if (flight_s >= FLIGHT_s) flight_s = null; }
    const t_s = now.t_s + dt_s;
    /* in the air it watches where it is going */
    const want = clamp(flight_s !== null ? 15 : pointer_deg ?? idle(t_s), -YAW_MAX_deg, YAW_MAX_deg);
    const most = TURN_deg_s * dt_s;
    return { t_s, yaw_deg: now.yaw_deg + clamp(want - now.yaw_deg, -most, most), flight_s, attended: launch };
  }

  /* what the body is doing. `open` is the wings (0 folded), `far` how far the camera has drawn back */
  function pose(now) {
    const shut = ((now.t_s + 2.6) % 5.3) / 0.18, blink = shut < 1 ? Math.sin(Math.PI * shut) : 0;
    const s = now.flight_s;
    if (s === null) return { open: 0, far: 0, rise: 0, elevation: 8, fold: 0, yaw_deg: now.yaw_deg, blink };
    const phase = (s - LIFT_s) * BEAT_Hz, k = clamp((s - LIFT_s) / (FLIGHT_s - LIFT_s - 0.35), 0, 1);
    const p = wrap(Math.max(0, phase)), down = p < DOWN;
    const q = down ? p / DOWN : (p - DOWN) / (1 - DOWN);
    const env = smooth(phase * 4);
    return {
      open: smooth((s - 0.1) / 0.3) * (1 - smooth((s - LIFT_s - AIR_s) / 0.35)),
      far: smooth(s / 0.3) * (1 - smooth((s - FLIGHT_s + 0.45) / 0.45)),
      rise: RISE * Math.sin(Math.PI * k) ** 0.7 * (k < 1 ? 1 : 0),
      elevation: lerp(30, 8 + (down ? 39 : -39) * Math.cos(Math.PI * q), env),
      fold: down ? 0 : env * Math.sin(Math.PI * q),
      yaw_deg: now.yaw_deg, blink: 0,
    };
  }
  const STILL = { t_s: 2, yaw_deg: VIEWER_deg, flight_s: null, attended: false };

  /* in the air the camera also climbs, so the wings show as surfaces and not as two lines */
  const view = (far) => ({ ...VIEW, pitch: lerp(VIEW.pitch, 32, far), at: mix([-0.14, 0.82, 0], [0.05, 1.43, 0], far), span: mix([2.75, 2.6, 0], [2.75 * 1.77, 2.6 * 1.77, 0], far).slice(0, 2) });

  /* the body leans forward over the hips as it takes off */
  const HIP = [-0.1, 0.62, 0];
  const leaner = (open, rise) => {
    const a = 32 * RAD * open, c = Math.cos(a), s = Math.sin(a);
    return (p) => [HIP[0] + (p[0] - HIP[0]) * c + (p[1] - HIP[1]) * s, HIP[1] - (p[0] - HIP[0]) * s + (p[1] - HIP[1]) * c + rise, p[2]];
  };
  const feet = (p) => [-1, 1].map((z) => mix([0.04, 0.045, z * 0.12], [-0.28, 0.1 + p.rise, z * 0.13], p.open));

  /* one spread wing, side -1 or 1, built flat from the shoulder (x forward, z out) then raised about it */
  function wing({ elevation, fold }, side, shoulder = [0.22, 1.36, 0.22]) {
    const elbow = [-0.1 - 0.1 * fold, 0, 0.55 - 0.05 * fold];
    const wrist = [0.12 - 0.16 * fold, 0, 1.08 - 0.18 * fold];
    const hand = [wrist[0] - 0.08 - 0.12 * fold, 0, wrist[2] + 0.42 - 0.1 * fold];
    const lift = (p) => {
      const e = elevation * (0.75 + 0.35 * smooth(p[2] / 2)) * RAD;
      return [shoulder[0] + p[0], shoulder[1] + p[1] + p[2] * Math.sin(e), side * (shoulder[2] + p[2] * Math.cos(e))];
    };
    const vanes = [];
    const feather = (from, deg, length, width, y, pale) => {
      const dir = [-Math.sin(deg * RAD), 0, Math.cos(deg * RAD)];
      vanes.push({ points: [0, 0.5, 1].map((s) => lift(add(add(from, scale(dir, length * s)), [0, y - 0.012 - 0.03 * s * s, 0]))), width, pale });
    };
    /* broad rounded primaries, then the secondaries along the arm; every other one a shade darker, for the barring */
    [[6, 0.82], [17, 0.9], [29, 0.9], [41, 0.85], [53, 0.78], [65, 0.72], [76, 0.66], [84, 0.62]].forEach(([deg, length], i) =>
      feather(mix(hand, wrist, i / 9), deg + 42 * fold, length, 0.21, i * 0.002, i % 2 ? 0.75 : 0.5));
    for (let i = 0; i < 11; i++) {
      const t = i / 10, root = t < 0.55 ? mix(wrist, elbow, t / 0.55) : mix(elbow, [0, 0, 0], (t - 0.55) / 0.45);
      feather(root, 91 + 9 * fold + (i % 3) * 1.5, 0.62 + 0.04 * Math.sin(Math.PI * t) - 0.08 * t * t, 0.19, -0.002 * (i % 2), i % 2 ? 0.8 : 0.6);
    }
    const edge = C.resample([[0.08, 0, 0], [0.14, 0.01, 0.4], [0.24 - 0.1 * fold, 0.01, 1.02], [hand[0] + 0.1, 0.01, hand[2] + 0.05]], 22);
    const bone = C.resample([[0, 0, 0], elbow, wrist, hand], 22);
    const coverts = edge.map((lead, i) => {
      const f = i / 21, back = add(bone[i], [-0.4 * (1 - 0.45 * f * f), -0.004, 0]);
      return Array.from({ length: 6 }, (_, j) => lift(add(mix(lead, back, j / 5), [0, 0.05 * Math.sin(Math.PI * Math.min(1, j / 4)) * (1 - 0.6 * f), 0])));
    });
    return { vanes, coverts };
  }

  /* gives the vertices from `from` another place; `dir` turns their normals */
  function move(mesh, from, place, dir) {
    const v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      const p = place([v[i], v[i + 1], v[i + 2]]), n = dir([v[i + 3], v[i + 4], v[i + 5]]);
      v[i] = p[0]; v[i + 1] = p[1]; v[i + 2] = p[2]; v[i + 3] = n[0]; v[i + 4] = n[1]; v[i + 5] = n[2];
    }
  }

  /* a grid of points as a surface, facing `toward` */
  function sheet(mesh, rows, toward, material, uvw) {
    const n = rows.length, m = rows[0].length, base = mesh.v.length / 10;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = sub(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]);
      const b = sub(rows[i][Math.min(m - 1, j + 1)], rows[i][Math.max(0, j - 1)]);
      let nrm = norm(cross(a, b));
      if (dot(nrm, toward) < 0) nrm = scale(nrm, -1);
      mesh.v.push(...rows[i][j], ...nrm, ...uvw(i, j), material);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  const tube = (mesh, points, rings, options) => C.loft(mesh, C.resample(points, rings), options);
  /* contour feathers on whatever was built from `from`, `pale(x, y, z, v)` 0 dark to 1 white. A fixed number go `round` it,
     narrowing with the form: feathers of one width would close into rings, a bullseye, where the form is widest */
  const plumage = (mesh, from, pale, round, size = 0.075) => C.paint(mesh, from, C.FEATHER, (x, y, z, u, v) => [u / size, v * round, pale(x, y, z, v)]);

  /* the upperparts: buff, clouded with grey patches */
  const mottle = (x, y) => clamp(0.55 + 0.42 * Math.sin(x * 15 + y * 8 + 1.3 * Math.sin(y * 17)) * Math.sin(y * 19 - x * 9), 0.06, 0.95);

  /* ---- the head, built at the origin facing +x, in head radii ---- */
  const R = 0.32, HEAD = [0.49, 1.68, 0];
  /* the right half of the heart-shaped disc: [across, up], from the notch at the brow to the chin */
  const RIM = [[0, 0.6], [0.2, 0.7], [0.48, 0.74], [0.75, 0.6], [0.9, 0.3], [0.89, -0.1], [0.73, -0.52], [0.42, -0.84], [0, -0.98]];
  const HALF = C.resample(RIM.map(([s, t]) => [s, t, 0]), 24);
  const OUTLINE = HALF.concat(HALF.slice(1, -1).reverse().map(([s, t]) => [-s, t, 0]), [HALF[0]]);
  const EYE = [0.37, 0.1], BUMP = (d2, w) => Math.exp(-d2 / w);
  /* how far forward the face is at (across, up): a flat dish over the skull, hollowed round each eye,
     with the ridge of feathers down the middle that stands for a nose */
  function depth(s, t, k) {
    const skull = -0.1 + 0.85 * Math.sqrt(Math.max(0, 1 - (t / 0.98) ** 2 - (s / 1.02) ** 2));
    return Math.max(skull + 0.08, 0.42) - 0.09 * BUMP((Math.abs(s) - EYE[0]) ** 2 + (t - EYE[1]) ** 2, 0.05)
      + 0.14 * BUMP(s * s, 0.014) * smooth((0.6 - t) / 0.5) + 0.02 * k ** 4;
  }
  const at = (s, t, forward = 0, k = 0) => [R * (depth(s, t, k) + forward), R * t, R * s];

  /* the parts that never change shape are built once */
  let face = null;
  function buildFace() {
    const mesh = C.createMesh();
    let from = 0;
    const skull = Array.from({ length: 15 }, (_, i) => {
      const a = i / 14 * Math.PI, x = -0.1 - 0.85 * Math.cos(a), r = Math.sin(a);
      return [R * x, 0, 0, R * 0.99 * r, R * 1.05 * r];
    });
    C.loft(mesh, skull, { segments: 36 });
    plumage(mesh, from, (x, y, z) => (y < -0.45 * R ? 1 : mottle(x * 1.6, y * 1.6 + 0.3 * Math.abs(z))), 52, 0.05);
    /* the disc: rings out from between the eyes; its strokes arch over each eye and only show where it is shaded */
    const centre = [0, -0.1];
    const rows = OUTLINE.map(([s, t]) => Array.from({ length: 12 }, (_, j) => {
      const k = j / 11, a = lerp(centre[0], s, k), b = lerp(centre[1], t, k);
      return at(a, b, 0, k);
    }));
    sheet(mesh, rows, [1, 0, 0], C.TWO_TONE, (i, j) => {
      const [, y, z] = rows[i][j];
      return [z, y - 1.6 * (Math.abs(z) - R * EYE[0]) ** 2, 1];
    });
    /* how deep in shadow each point of the disc is drawn: the rim, and the wedge from each eye down to the bill */
    mesh.shade = rows.flatMap((row) => row.map(([, y, z], j) => {
      const across = Math.abs(z) / R, up = y / R;
      return clamp(0.55 * smooth((j / 11 - 0.65) / 0.35) + 0.8 * BUMP((across - 0.17) ** 2 + ((up + 0.08) * 0.6) ** 2, 0.014), 0, 1);
    }));
    mesh.disc = mesh.v.length / 10 - mesh.shade.length;
    /* behind the rim the head rounds back into the skull, feathered like it, with no edge of its own */
    from = mesh.v.length / 10;
    sheet(mesh, OUTLINE.map(([s, t]) => [at(s, t, 0, 1), [R * 0.34, R * t * 1.0, R * s * 1.04], [R * 0.04, R * t * 0.95, R * s * 1.0], [-R * 0.34, R * t * 0.75, R * s * 0.8]]),
      [1, 0, 0], C.FEATHER, (i, j) => [j * 3 + 0.4 * rand(i), i * 1.9, OUTLINE[i][1] < -0.45 ? 0.95 : 0.3 + 0.45 * rand(i * 5 + j)]);
    for (let o = from * 10; o < mesh.v.length; o += 10) {
      const n = norm([mesh.v[o] + R * 0.15, mesh.v[o + 1], mesh.v[o + 2]]);
      mesh.v[o + 3] = n[0]; mesh.v[o + 4] = n[1]; mesh.v[o + 5] = n[2];
    }
    /* the ruff: a narrow dark rim of stiff feathers round the whole disc */
    from = mesh.v.length / 10;
    /* heavier toward the chin, as the real one is */
    C.loft(mesh, OUTLINE.map(([s, t]) => { const r = R * (0.022 + 0.014 * smooth((0.3 - t) / 1.1)); return [...at(s, t, 0.02, 1), r, r]; }), { segments: 8, up: [1, 0, 0] });
    C.paint(mesh, from, C.FEATHER, (x, y, z, u, v) => [u / 0.018, v * 3, 0.12]);
    for (const side of [-1, 1]) {
      /* the dark tear line from the eye's inner corner down beside the bill */
      tube(mesh, [[...at(side * 0.27, 0.07, 0.012), 0.004, 0.004], [...at(side * 0.14, -0.14, 0.012), 0.0035, 0.0035], [...at(side * 0.07, -0.42, 0.012), 0.002, 0.002]], 10, { segments: 5, material: 11 });
    }
    /* the bill: pale, narrow, pointing down out of the ridge */
    tube(mesh, [[...at(0, -0.14, 0.01), R * 0.075, R * 0.085], [...at(0, -0.3, 0.055), R * 0.075, R * 0.07], [...at(0, -0.46, 0.055), R * 0.045, R * 0.04], [...at(0, -0.57, 0.02), 0.002, 0.002]], 14, { segments: 10, material: 2, up: [1, 0, 0] });
    for (const side of [-1, 1]) tube(mesh, [[...at(side * 0.05, -0.18, 0.08), 0.003, 0.003], [...at(side * 0.05, -0.34, 0.115), 0.004, 0.004], [...at(side * 0.012, -0.54, 0.035), 0.002, 0.002]], 10, { segments: 4, material: 8 });
    for (const side of [-1, 1]) C.blob(mesh, at(side * 0.045, -0.24, 0.07), [1, 0, 0], 0.006, 0.006, 0.006, 8, 6);
    return mesh;
  }

  function head(mesh, centre, p) {
    const from = mesh.v.length / 10;
    face ??= buildFace();
    C.append(mesh, face);
    const disc = from + face.disc;
    const eyes = [-1, 1].map((side) => {
      const spot = at(side * EYE[0], EYE[1], 0.015);
      C.eye(mesh, { at: spot, out: [1, 0, side * 0.22], r: R * 0.125, lid: 0.12 + 0.86 * p.blink, under: 0, iris: (m, f) => C.paint(m, f, 8, () => [0, 0, 0]),
        skin: (m, f) => C.paint(m, f, C.TWO_TONE, (x, y, z) => [z, y, 1]) });
      return spot;
    });
    C.mark(mesh, { centre: [0, 0, 0], crown: [0, R * 0.98, 0], snout: at(0, -0.57, 0.02), eyeL: eyes[0], eyeR: eyes[1] });
    const h = p.yaw_deg * RAD, c = Math.cos(h), s = Math.sin(h);
    const turn = (v) => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c];
    move(mesh, from, (v) => add(turn(v), centre), turn);
    /* the disc's stiff white feathers catch the light however the head is turned, so it stays the palest thing here */
    const v = mesh.v;
    face.shade.forEach((q, i) => {
      const o = (disc + i) * 10 + 3, n = norm(mix(LAMP, DIM, q));
      v[o] = n[0]; v[o + 1] = n[1]; v[o + 2] = n[2];
    });
  }

  /* [x, y, half height, half width], tail coverts to the nape, as it sits */
  const BODY = [[-0.56, 0.54, 0.07, 0.09], [-0.4, 0.66, 0.17, 0.18], [-0.18, 0.84, 0.29, 0.27], [0.06, 1.05, 0.36, 0.32], [0.24, 1.26, 0.34, 0.31], [0.34, 1.45, 0.27, 0.29], [0.38, 1.6, 0.2, 0.25]];
  /* the folded wing: [x, y, half height, how far out, half thickness] from the shoulder to the hand */
  const FOLDED = [[0.3, 1.4, 0.05, 0.25, 0.03], [0.18, 1.27, 0.17, 0.31, 0.06], [-0.04, 1.05, 0.23, 0.31, 0.065], [-0.3, 0.83, 0.2, 0.25, 0.055], [-0.55, 0.65, 0.12, 0.18, 0.04], [-0.72, 0.55, 0.03, 0.13, 0.015]];

  /* small marks on a surface: dark drops on the breast, pale pearls on the back and wing */
  function speckle(mesh, from, to, material, count, radius, where = () => true) {
    const v = mesh.v, pool = [];
    for (let i = from; i < to; i++) if (where(v[i * 10 + 6], v[i * 10 + 7])) pool.push(i);
    const spots = Array.from({ length: pool.length ? count : 0 }, (_, i) => pool[Math.floor(rand(i + material * 31 + from) * pool.length)])
      .map((i) => ({ p: v.slice(i * 10, i * 10 + 3), n: v.slice(i * 10 + 3, i * 10 + 6) }));
    spots.forEach(({ p, n }, i) => C.blob(mesh, add(p, scale(n, 0.004)), n, 0.004, radius * (0.6 + 0.8 * rand(i)), radius * (0.6 + 0.8 * rand(i + 5)), material, 6));
  }

  /* breast and back, folded wings or tail roots: in the body's own frame, before it leans */
  let torso = null, wingsShut = null;
  function buildBody() {
    const mesh = C.createMesh();
    C.tube(mesh, BODY.map(([x, y, h, w]) => [x, y, 0, h, w]), 34, { segments: 36 });
    const end = mesh.v.length / 10;
    /* v is 0 on the back and 0.5 on the breast */
    speckle(mesh, 0, end, 8, 60, 0.0075, (u, v) => u > 0.2 && v > 0.3 && v < 0.7);
    /* the breast is smooth and white; the back takes its own copy of each triangle, feathered. v is 0 on the back */
    const v = mesh.v, twin = new Map();
    const back = (i) => Math.cos(v[i * 10 + 7] * Math.PI * 2) > 0.15 + 0.1 * Math.sin(v[i * 10 + 1] * 31);
    for (let t = 0; t < mesh.i.length; t += 3) {
      const ids = mesh.i.slice(t, t + 3);
      if (ids[0] >= end || ids.filter(back).length < 2) continue;
      ids.forEach((id, k) => {
        if (!twin.has(id)) {
          twin.set(id, v.length / 10);
          const [x, y, z, a, b, c, u, w] = v.slice(id * 10, id * 10 + 8);
          v.push(x, y, z, a, b, c, u / 0.085, w * 36, mottle(x, y + z), C.FEATHER);
        }
        mesh.i[t + k] = twin.get(id);
      });
    }
    for (let i = 0; i < end; i++) { v[i * 10 + 7] = Math.min(v[i * 10 + 7], 1 - v[i * 10 + 7]) * 1.95; v[i * 10 + 8] = 1; v[i * 10 + 9] = C.TWO_TONE; }
    return mesh;
  }
  function buildFolded() {
    const mesh = C.createMesh();
    for (const side of [-1, 1]) {
      const from = mesh.v.length / 10;
      tube(mesh, FOLDED.map(([x, y, h, z, w]) => [x, y, side * z, h, w]), 26, { segments: 24 });
      const end = mesh.v.length / 10;
      plumage(mesh, from, mottle, 18);
      speckle(mesh, from, end, 9, 40, 0.009, (u) => u > 0.1);
      /* the primaries crossed over the tail, barred */
      for (let i = 0; i < 5; i++) {
        const root = [-0.3 - 0.05 * i, 0.9 - 0.075 * i, side * (0.3 - 0.022 * i)];
        const tip = [-0.96 - 0.055 * i, 0.5 - 0.055 * i, side * (0.1 - 0.012 * i)];
        C.vane(mesh, [root, mix(root, tip, 0.5), tip], 0.12, { normal: [0, 0.35, side], pale: i % 2 ? 0.8 : 0.45 });
      }
    }
    return mesh;
  }

  function tail(mesh, open) {
    /* short and square, fanned a little in the air */
    for (let i = 0; i < 8; i++) {
      const k = (i - 3.5) / 3.5, y = 0.006 * (i % 2);
      C.vane(mesh, [[-0.42, 0.66 + y, k * 0.07], [-0.63, 0.5 + y, k * (0.1 + 0.14 * open)], [-0.84, 0.35 + y, k * (0.13 + 0.27 * open)]], 0.11, { normal: [-0.55, 0.83, 0], pale: i % 2 ? 0.9 : 0.65 });
    }
  }

  function legs(mesh, p, lean) {
    feet(p).forEach((foot, i) => {
      const side = i ? 1 : -1, hip = lean([HIP[0], HIP[1] + 0.14, side * 0.1]);
      const shin = mix(hip, foot, 0.5), from = mesh.v.length / 10;
      /* long, and feathered white to the toes */
      tube(mesh, [[...hip, 0.13, 0.08], [...add(shin, [0.02, 0.02, 0]), 0.1, 0.085], [...add(foot, [-0.01, 0.08, 0]), 0.044, 0.042], [...foot, 0.032, 0.032]], 14, { segments: 12 });
      C.paint(mesh, from, C.TWO_TONE, (x, y, z, u, v, circ) => [u, v * circ, 1]);
      for (const [dx, dz] of [[0.17, -0.055], [0.18, 0.05], [0.07, 0.14], [-0.15, 0.04]]) {
        const tip = add(foot, [dx, lerp(-0.012, -0.08, p.open), side * dz]);
        tube(mesh, [[...foot, 0.028, 0.028], [...add(mix(foot, tip, 0.55), [0, 0.02, 0]), 0.024, 0.024], [...tip, 0.016, 0.016]], 7, { segments: 7, material: 2 });
        tube(mesh, [[...tip, 0.012, 0.012], [...add(tip, [Math.sign(dx) * 0.045, -0.012, side * dz * 0.2]), 0.008, 0.008], [...add(tip, [Math.sign(dx) * 0.055, -0.07, side * dz * 0.25]), 0.001, 0.001]], 6, { segments: 5, material: 8 });
      }
    });
  }

  function post(mesh) {
    const from = mesh.v.length / 10;
    const rings = [[-1.7, 0.21], [-0.9, 0.195], [-0.35, 0.2], [-0.05, 0.19], [-0.025, 0.175], [-0.022, 0.001]];
    C.loft(mesh, rings.map(([y, r]) => [0, y, 0, r, r]), { segments: 20, up: [1, 0, 0] });
    C.paint(mesh, from, C.TWO_TONE, (x, y, z, u, v) => [y, v * 1.25 + 0.012 * Math.sin(y * 9 + v * 25), -1]);
    /* two splits in the weathered wood */
    for (const [a, top, long] of [[1.15, -0.05, 0.5], [0.35, -0.3, 0.3]]) {
      tube(mesh, [0, 1, 2].map((i) => [0.202 * Math.sin(a + 0.06 * i), top - long * i / 2, 0.202 * Math.cos(a + 0.06 * i), i === 1 ? 0.01 : 0.002, i === 1 ? 0.01 : 0.002]), 8, { segments: 5, material: 11 });
    }
  }

  function model(mesh, now) {
    const p = pose(now), bob = -0.0012 * (p.elevation - 8) * p.open;
    const lean = leaner(p.open, p.rise + bob + SIT * (1 - p.open));
    const tilt = leaner(p.open, 0), turned = (n) => sub(tilt(add(HIP, n)), HIP);
    post(mesh);
    let from = mesh.v.length / 10;
    torso ??= buildBody();
    C.append(mesh, torso);
    tail(mesh, p.open);
    const folding = p.open < 0.4;
    if (folding) C.append(mesh, (wingsShut ??= buildFolded()));
    move(mesh, from, lean, turned);
    if (!folding) {
      const k = (p.open - 0.4) / 0.6;
      for (const side of [-1, 1]) {
        const shoulder = lean([0.2, 1.3, 0]);
        const w = wing({ elevation: lerp(20, p.elevation, k), fold: lerp(0.85, p.fold, k) }, side, [shoulder[0], shoulder[1], 0.2]);
        const up = [0, Math.cos(p.elevation * RAD), -side * Math.sin(p.elevation * RAD)];
        for (const v of w.vanes) C.vane(mesh, v.points, v.width, { normal: up, pale: v.pale });
        sheet(mesh, w.coverts, up, C.FEATHER, (i, j) => [j * 0.95, i * 1.1, 0.55 + 0.2 * Math.sin(i * 1.7 + j * 2.3)]);
        from = mesh.v.length / 10;
        tube(mesh, w.coverts.map((row, i) => [...row[0], 0.035 * (1 - 0.6 * i / 21), 0.035 * (1 - 0.6 * i / 21)]), 22, { segments: 8 });
        plumage(mesh, from, () => 0.8, 5, 0.06);
      }
    }
    legs(mesh, p, lean);
    head(mesh, lean([HEAD[0], HEAD[1], 0]), p);
    return mesh;
  }

  C.owl = { LENGTH, BEAT_Hz, FLIGHT_s, TURN_deg_s, VIEWER_deg, STILL, LOOKS, rest, advance, pose, wing, view, feet, model };
  if (!C.AtelierCreature) return;

  class CreatureOwl extends C.AtelierCreature {
    get animal() { return 'Barn owl'; }
    get action() { return 'Flush it'; }
    get helmetFit() { return { r: 1.45, at: [0, 0], neck: [-.5, -1], collar: 42 }; }
    get view() { return view(this.now ? pose(this.now).far : 0); }

    connectedCallback() {
      this.pointer_deg = null;
      super.connectedCallback();
      const signal = this.abort.signal;
      this.stage.addEventListener('pointermove', (e) => {
        const r = this.stage.getBoundingClientRect(), v = this.view, unit = Math.min(r.width / v.span[0], r.height / v.span[1]);
        const yaw = v.yaw * RAD, head_x = dot(sub(HEAD, v.at), [Math.cos(yaw), 0, -Math.sin(yaw)]);
        /* head yaw 0 faces the bill end, screen right, so the yaw falls as the pointer goes right */
        this.pointer_deg = VIEWER_deg - 90 * ((e.clientX - r.left - r.width / 2) / unit - head_x);
      }, { signal });
      this.stage.addEventListener('pointerleave', () => { this.pointer_deg = null; }, { signal });
    }

    reset() { this.now = rest(); }
    pose() { this.now = { ...STILL }; }
    get busy() { return this.now.flight_s !== null; }
    /* the pointer over the drawing is only looked at; the button, or focus on it, puts the owl up */
    step(dt_s, held) { this.now = advance(this.now, dt_s, { launch: held && !this.hover, pointer_deg: this.pointer_deg }); }
    build(mesh) { model(mesh, this.now); return {}; }

    describe() {
      if (this.now.flight_s !== null) return `Barn owl up off its post, ${BEAT_Hz} beats a second (a boobook owl's measured rate).`;
      const yaw = this.now.yaw_deg;
      if (Math.abs(yaw - VIEWER_deg) < 20) return 'Barn owl perched on a post, its face turned to you.';
      if (yaw > 90) return 'Barn owl perched, looking back over its near shoulder.';
      if (yaw < -20) return 'Barn owl perched, looking away over its far shoulder.';
      return 'Barn owl perched, looking ahead.';
    }
  }
  C.AtelierCreature.define('creature-owl', CreatureOwl);
})();
