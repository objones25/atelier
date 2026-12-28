/* <crawler-excavator>: a 20 t crawler excavator digging a trench and piling the spoil. Three cylinder lengths, the swing
   angle and the travel distance are its state; every joint angle is worked out from the lengths through the pins.
   Hover, focus or "Track back" tucks the arm and tracks away from the trench. `progress` (0 to 1) sets the job.
   Needs atelier.js, then ../../../creatures/assets/creature-geom.js, machine-geom.js, vehicle-geom.js and creature-base.js.
   Dimensions from Cat's 320 technical specifications
   (https://www.zeppelin.cz/fileadmin/helios_files/JPG/ToM/HEXMD/320/320-07E_AEXQ2214-05_Tech_Specs.pdf); pins and
   outlines are estimated from its side view (p.4). Widths across the machine, ram closed lengths, the boom ram's
   base pin, the dig path and all timing inside the cycle are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});

  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const BOOM_m = 5.7, STICK_m = 2.9, TIP_m = 1.57, GAUGE_m = 2.38, SHOE_m = 0.6, WHEELBASE_m = 3.65, SHOES = 49;
  const F = [0.24, 1.35], BOOM_BASE = [0.8, 1.1];
  /* pins in their member's own frame, u along the member: boom v is up, stick and bucket v is clockwise-positive */
  const BOOM_PIN = [2.34, 1.3], STICK_BASE = [3.27, 1.39], STICK_PIN = [-0.79, -0.27];
  const BUCKET_BASE = [0.344, -0.668], GUIDE = [2.501, -0.062], C_PIN = 0.44, C_ON_BUCKET = 105, GD = 0.63, DC = 0.59;
  const RAMS = {
    boom: { closed_m: 1.9, stroke_m: 1.26, bore_m: 0.12 },
    stick: { closed_m: 2.096, stroke_m: 1.504, bore_m: 0.14 },
    bucket: { closed_m: 1.65, stroke_m: 1.104, bore_m: 0.12 },
  };
  const LIMITS = { boom: [-39, 68], stick: [-155, -41], bucket: [-136, 37] };
  const CYCLE_s = 20, SWING_RPM = 11.3, TRAVEL_ms = 5.7 / 3.6;
  const ROLL_w = 0.2; /* how far the arm is tucked before the tracks start */
  const STOW_s = 1.6, BACK_m = 3, ACCEL = 2, LOADS = 12;
  const DUG = 0.5; /* the depth dug when the page sets no progress, so the cycle repeats exactly */
  const Z = { arm: 0.05, boomRam: -0.3 };

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
  const dir = (deg) => [Math.cos(deg * RAD), Math.sin(deg * RAD)];
  const up_frame = (O, deg, [u, v]) => { const [c, s] = dir(deg); return [O[0] + u * c - v * s, O[1] + u * s + v * c]; };
  const cw_frame = (O, deg, [u, v]) => up_frame(O, deg, [u, -v]);
  const len2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const polar = ([u, v]) => ({ r: Math.hypot(u, v), deg: Math.atan2(v, u) / RAD });

  /* ---- cylinders and joints ------------------------------------------------------------------------------- */

  /* boom: the angle at F between the base pin and the rod pin is the chord angle plus this */
  const boomArm = polar([BOOM_BASE[0] - F[0], BOOM_BASE[1] - F[1]]), boomPin = polar(BOOM_PIN);
  const BOOM_ZERO = boomPin.deg - boomArm.deg;
  /* stick: the angle at S between the two arms is this minus the stick's angle to the boom */
  const stickArm = polar([STICK_BASE[0] - BOOM_m, STICK_BASE[1]]), stickPin = polar([STICK_PIN[0], -STICK_PIN[1]]);
  const STICK_ZERO = stickArm.deg - stickPin.deg;

  /* the bucket four-bar in the stick's frame (v clockwise), for the tip at `beta` degrees from the stick */
  function linkage(beta) {
    const T = [STICK_m, 0];
    const at = dir(beta + C_ON_BUCKET), Cp = [T[0] + C_PIN * at[0], -C_PIN * at[1]];
    const G = GUIDE, d = len2(G, Cp), a = (GD * GD - DC * DC + d * d) / (2 * d), h2 = GD * GD - a * a;
    if (!(h2 >= 0)) throw new RangeError(`the bucket links cannot reach ${beta} degrees`);
    const ex = (Cp[0] - G[0]) / d, ey = (Cp[1] - G[1]) / d, h = Math.sqrt(h2);
    /* the side of G-C the drawing has D on (in this v-clockwise frame) */
    const D = [G[0] + a * ex + h * ey, G[1] + a * ey - h * ex];
    return { T, G, C: Cp, D, base: BUCKET_BASE };
  }
  const bucketLength = (beta) => { const l = linkage(beta); return len2(l.base, l.D); };
  const BUCKET_RISES = bucketLength(LIMITS.bucket[1]) > bucketLength(LIMITS.bucket[0]);

  const lengthOf = (joint, deg) => joint === 'boom' ? C.ramLength(boomArm.r, boomPin.r, deg + BOOM_ZERO)
    : joint === 'stick' ? C.ramLength(stickArm.r, stickPin.r, STICK_ZERO - deg) : bucketLength(deg);
  function angleOf(joint, length) {
    if (joint === 'boom') return C.ramAngle(boomArm.r, boomPin.r, length) - BOOM_ZERO;
    if (joint === 'stick') return STICK_ZERO - C.ramAngle(stickArm.r, stickPin.r, length);
    let lo = LIMITS.bucket[0] - 4, hi = LIMITS.bucket[1] + 4;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (bucketLength(mid) < length === BUCKET_RISES) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /* the stick's end pin and the tooth tip, from the joint angles */
  const stickTip = (theta, rel) => { const S = up_frame(F, 0, [BOOM_m * dir(theta)[0], BOOM_m * dir(theta)[1]]); return up_frame(S, theta + rel, [STICK_m, 0]); };
  const tipAt = (theta, rel, beta) => up_frame(stickTip(theta, rel), theta + rel + beta, [TIP_m, 0]);

  /* every pin in the house's frame [x, y], from the three lengths alone */
  function pins(now) {
    const theta = angleOf('boom', now.boom), rel = angleOf('stick', now.stick), beta = angleOf('bucket', now.bucket);
    const phi = theta + rel, S = up_frame(F, theta, [BOOM_m, 0]), link = linkage(beta);
    const onStick = (p) => cw_frame(S, phi, p);
    const T = onStick(link.T);
    return {
      theta, rel, beta, phi, F, S, T, boomBase: BOOM_BASE, boomRod: up_frame(F, theta, BOOM_PIN),
      stickBase: up_frame(F, theta, STICK_BASE), stickRod: onStick(STICK_PIN),
      bucketBase: onStick(link.base), G: onStick(link.G), C: onStick(link.C), D: onStick(link.D),
      tip: up_frame(T, phi + beta, [TIP_m, 0]),
    };
  }

  /* lengths that put the tooth tip at [x, y] with the bucket pointing at `gamma` degrees from level */
  function reach(x, y, gamma) {
    const T = [x - TIP_m * dir(gamma)[0], y - TIP_m * dir(gamma)[1]];
    const d = len2(F, T), aim = Math.atan2(T[1] - F[1], T[0] - F[0]) / RAD;
    const theta = aim + C.ramAngle(BOOM_m, d, STICK_m);
    const S = up_frame(F, theta, [BOOM_m, 0]);
    const rel = ((Math.atan2(T[1] - S[1], T[0] - S[0]) / RAD - theta + 540) % 360) - 180;
    const beta = gamma - theta - rel, turns = Math.round((beta + 50) / 360);
    return joints(theta, rel, beta - turns * 360);
  }
  function joints(theta, rel, beta) {
    for (const [joint, deg] of [['boom', theta], ['stick', rel], ['bucket', beta]]) {
      const [lo, hi] = LIMITS[joint];
      if (!(deg >= lo - 0.5 && deg <= hi + 0.5) && !(joint === 'stick' && deg >= -166 && deg < lo)) throw new RangeError(`${joint} at ${deg.toFixed(0)} degrees is outside ${lo} to ${hi}`);
    }
    return { boom: lengthOf('boom', theta), stick: lengthOf('stick', rel), bucket: lengthOf('bucket', beta) };
  }

  /* ---- the cycle ------------------------------------------------------------------------------------------ */

  const DUMP_deg = -60, DUMP_x = 6.5;
  /* [time s, tip x, tip y as a share of the depth (negative) or height m, bucket angle, swing]:
     load 8 s, swing 5 s, dump 3 s, return 4 s */
  const PATH = [
    [0, 7.6, 0.5, -95, 0], [2, 7.1, -0.85, -115, 0], [4.5, 5.7, -1, -150, 0], [6.5, 4.6, -0.5, -188, 0],
    [8, 5.2, 0.9, -176, 0], [10, 6, 2, -150, -22], [13, DUMP_x, 2.2, -142, DUMP_deg], [15.5, DUMP_x + 0.3, 2.1, -62, DUMP_deg],
    [16.4, DUMP_x + 0.4, 2.1, -62, DUMP_deg], [18, 7.2, 1.5, -80, -30],
  ];
  const depth = (p) => 0.3 + 0.7 * p;
  function keys(p) {
    const d = depth(p);
    return PATH.map(([t, x, y, gamma, swing]) => ({ t, swing, ...reach(x, y < 0 ? y * d : y, gamma) }));
  }
  /* periodic monotone cubic: eased where a value turns or rests, and never past a key, so never past a stroke */
  function track(k, name, t) {
    const n = k.length, at = (i) => k[(i + n) % n];
    let i = n - 1;
    while (k[i].t > t) i--;
    const time = (j) => at(j).t + CYCLE_s * Math.floor(j / n);
    const slope = (j) => (at(j + 1)[name] - at(j)[name]) / (time(j + 1) - time(j));
    const tangent = (j) => { const a = slope(j - 1), b = slope(j); return a * b > 0 ? 2 * a * b / (a + b) : 0; };
    const h = time(i + 1) - time(i), u = (t - time(i)) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * at(i)[name] + (u3 - 2 * u2 + u) * h * tangent(i)
      + (-2 * u3 + 3 * u2) * at(i + 1)[name] + (u3 - u2) * h * tangent(i + 1);
  }
  const NAMES = ['boom', 'stick', 'bucket', 'swing'];
  const digging = (t, p) => { const k = keys(p), at = ((t % CYCLE_s) + CYCLE_s) % CYCLE_s; return Object.fromEntries(NAMES.map((n) => [n, track(k, n, at)])); };

  /* how much of the job is dug and piled: the page's value, or a load a cycle */
  const piled = (t) => Math.min(1, (2 + Math.floor(t / CYCLE_s) + smooth((t % CYCLE_s - 14.4) / 1.8)) / LOADS);
  const done = (now, progress) => progress ?? piled(now.t);

  function parseProgress(raw) {
    if (raw === null) return null;
    const n = raw.trim() === '' ? NaN : Number(raw);
    if (!(n >= 0 && n <= 1)) throw new RangeError(`<crawler-excavator> progress: "${raw}" is not a number from 0 to 1`);
    return n;
  }

  /* carried high and tucked, for travelling */
  const TUCKED = { ...joints(27, -100, -125), swing: 0 };
  const posed = (t, w, p) => {
    const dig = digging(t, p), k = smooth(w);
    return Object.fromEntries(NAMES.map((n) => [n, dig[n] + (TUCKED[n] - dig[n]) * k]));
  };

  const rest = (progress = null) => ({ t: 0, w: 0, s: 0, v: 0, way: -1, still: false, ...posed(0, 0, progress ?? DUG) });
  /* reduced motion: swinging the full bucket round, two crumbs leaving the teeth */
  const still = (progress = null) => ({ ...rest(), t: 10, still: true, ...posed(10, 0, progress ?? DUG) });
  /* the drawing's transport pose, for measuring */
  const transport = () => ({ ...rest(), ...joints(1.6, -165.7, -73.3), swing: 0, bare: true });

  function advance(now, dt_s, held, progress = null) {
    let { t, w, s, v, way } = now;
    if (held) {
      w = Math.min(1, w + dt_s / STOW_s);
      if (way < 0 && s <= -BACK_m + 0.02) way = 1;
      else if (way > 0 && s >= -0.02) way = -1;
    } else way = -1;
    if (w >= ROLL_w || s !== 0) {
      const goal = held && way < 0 ? -BACK_m : 0, gap = goal - s;
      const want = Math.sign(gap) * Math.min(TRAVEL_ms, Math.sqrt(2 * ACCEL * Math.abs(gap)));
      v += clamp(want - v, -ACCEL * dt_s * 1.5, ACCEL * dt_s * 1.5);
      s = clamp(s + v * dt_s, -BACK_m, 0);
      if (!held && Math.abs(s) < 0.004) { s = 0; v = 0; }
    }
    if (!held && s === 0) {
      if (w > 0) w = Math.max(0, w - dt_s / STOW_s);
      else t += dt_s;
    }
    return { t, w, s, v, way, still: false, ...posed(t, w, progress ?? DUG) };
  }

  /* ---- soil ------------------------------------------------------------------------------------------------ */

  const load = (now) => { if (now.bare) return 0; const at = now.t % CYCLE_s; return smooth((at - 3.5) / 3) * (1 - smooth((at - 13.8) / 2)); };
  const world = ({ swing }, [x, y, z]) => { const [c, s] = dir(swing); return [x * c - z * s, y, x * s + z * c]; };
  const HEAP = world({ swing: DUMP_deg }, [DUMP_x + 0.05, 0, Z.arm]);
  const heapSize = (p) => { const r = 1.95 * Math.cbrt(Math.max(p, 0.03)); return { r, h: r * 0.66 }; };

  /* the lumps in the air: each a function of the clock, so nothing is stored */
  function falling(now, progress) {
    const at = now.t % CYCLE_s, out = [];
    if (now.still) {
      const { tip } = pins(now);
      return [[0.45, -0.12], [1.15, 0.18]].map(([drop, z]) => ({ at: world(now, [tip[0] + 0.05, tip[1] - drop, Z.arm + z]), r: 0.09 }));
    }
    if (now.w > 0 || at < 13.9 || at > 17) return out;
    const p = done(now, progress), { r, h } = heapSize(p), mid = DUMP_x + 0.05;
    const part = (k) => k - Math.floor(k); /* golden-ratio steps: mixed, and the same every time */
    for (let i = 0; i < 150; i++) {
      const born = 13.9 + i * 0.0117 + 0.07 * part(i * 0.414), age = at - born;
      if (age < 0) continue;
      const then = { ...posed(born, 0, progress ?? DUG), t: born }, { tip, T } = pins(then);
      const k = 0.65 + 0.35 * part(i * 0.732), x = T[0] + (tip[0] - T[0]) * k + (part(i * 0.271) - 0.5) * 0.35;
      const z = Z.arm + (part(i * 0.618) - 0.5) * 0.8, y = T[1] + (tip[1] - T[1]) * k - 0.15 - 4.9 * age * age;
      if (y < h * Math.max(0.05, 1 - Math.hypot(x - mid, z - Z.arm) / r)) continue;
      out.push({ at: world(then, [x, y, z]), r: 0.026 + 0.12 * part(i * 0.618 + 0.1) ** 3 });
    }
    return out;
  }

  /* ---- tracks ---------------------------------------------------------------------------------------------- */

  const HALF = 1.825, AXLE = 0.41, PATH_r = 0.37;
  const LOOP = 4 * HALF + TAU * PATH_r, PITCH = LOOP / SHOES;
  /* shoe i after the machine has travelled s: centre and the way it lies, in the x-y plane */
  function shoe(i, s) {
    let u = (((i * PITCH + s) % LOOP) + LOOP) % LOOP;
    const run = 2 * HALF, arc = Math.PI * PATH_r;
    if (u < run) return { x: HALF - u, y: AXLE - PATH_r, deg: 180 };
    u -= run;
    if (u < arc) { const a = -90 - u / PATH_r / RAD; return { x: -HALF + PATH_r * dir(a)[0], y: AXLE + PATH_r * dir(a)[1], deg: a - 90 }; }
    u -= arc;
    if (u < run) return { x: -HALF + u, y: AXLE + PATH_r, deg: 0 };
    const a = 90 - (u - run) / PATH_r / RAD;
    return { x: HALF + PATH_r * dir(a)[0], y: AXLE + PATH_r * dir(a)[1], deg: a - 90 };
  }

  /* ---- drawing --------------------------------------------------------------------------------------------- */

  const METAL = 25, GLASS = 26, CLODS = 23, ACCENT = 5, DARK = 8, PALE = 9, INK = 11;
  /* soil borrows the polygonal plates: their coordinates are in plate widths, the third is how pale */
  const soil = (mesh, from, size_m, pale) => C.paint(mesh, from / 10, CLODS, (x, y, z) => [(x + y * 0.7) / size_m, (z + y * 0.7) / size_m, pale]);
  const ROLLERS = [1.39, 1.09, 0.66, 0.24, -0.18, -0.59, -1.0, -1.31], CARRIERS = [0.53, -0.5];

  const shift = (mesh, from, [dx, dy, dz]) => { for (let i = from; i < mesh.v.length; i += 10) { mesh.v[i] += dx; mesh.v[i + 1] += dy; mesh.v[i + 2] += dz; } };
  /* appends a copy of `from`, turned `deg` about its own z and then moved (C.append copies the whole of `to`) */
  function stamp(to, from, dx = 0, dy = 0, dz = 0, deg = 0) {
    const base = to.v.length / 10, [c, s] = dir(deg), v = from.v;
    for (let i = 0; i < v.length; i += 10) {
      to.v.push(v[i] * c - v[i + 1] * s + dx, v[i] * s + v[i + 1] * c + dy, v[i + 2] + dz,
        v[i + 3] * c - v[i + 4] * s, v[i + 3] * s + v[i + 4] * c, v[i + 5], v[i + 6], v[i + 7], v[i + 8], v[i + 9]);
    }
    for (const n of from.i) to.i.push(n + base);
  }
  const kept = new Map();
  function once(name, key, build) {
    let k = kept.get(name);
    if (!k || k.key !== key) { k = { key, mesh: C.createMesh() }; build(k.mesh); kept.set(name, k); }
    return k.mesh;
  }
  /* an outline in a member's own frame, extruded across, then laid at `deg` from `at`: strokes follow the member */
  function member(mesh, at, deg, outline, width, z, material = METAL) {
    const from = mesh.v.length;
    C.prism(mesh, outline, width, { at: [0, 0, z], material, smooth_deg: 40 });
    C.turn(mesh, [0, 0, 0], [0, 0, 1], deg, from / 10);
    shift(mesh, from, [at[0], at[1], 0]);
  }
  const slab = (mesh, outline, z0, z1, material = METAL) => C.prism(mesh, outline, z1 - z0, { at: [0, 0, (z0 + z1) / 2], material });
  const box = (mesh, x0, x1, y0, y1, z0, z1, material = METAL) => C.box(mesh, { at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0], material });
  const rod = (mesh, p, q, r = 0.012, material = INK) => C.bar(mesh, p, q, r, material);
  const trace = (mesh, pts, z, r, material, closed) => pts.forEach(([x, y], i) => {
    if (!closed && i === pts.length - 1) return;
    const [a, b] = pts[(i + 1) % pts.length];
    rod(mesh, [x, y, z], [a, b, z], r, material);
  });
  /* a pin seen end on: a boss, a dark ring and a pale head */
  function pin(mesh, [x, y], z0, z1, r) {
    C.spar(mesh, [x, y, z0], [x, y, z1], r, r, METAL);
    C.spar(mesh, [x, y, z0 - 0.02], [x, y, z1 + 0.02], r * 0.58, r * 0.58, DARK);
    C.spar(mesh, [x, y, z0 - 0.035], [x, y, z1 + 0.035], r * 0.26, r * 0.26, PALE);
  }
  const hose = (mesh, pts, z, r = 0.03) => pts.slice(1).forEach(([x, y], i) => C.spar(mesh, [pts[i][0], pts[i][1], z], [x, y, z], r, r, DARK));

  const disc = (mesh, x, y, z, r, thick, material) => C.prism(mesh, Array.from({ length: 18 }, (_, i) => [x + r * Math.cos(i * TAU / 18), y + r * Math.sin(i * TAU / 18)]), thick, { at: [0, 0, z], material });

  const shoeShape = (mesh) => {
    /* plate, then grouser; local -y is out of the loop's left, so turning by deg puts it outward */
    box(mesh, -PITCH * 0.43, PITCH * 0.43, -0.022, 0.012, -SHOE_m / 2, SHOE_m / 2, DARK);
    box(mesh, -0.022, 0.022, 0.012, 0.04, -SHOE_m / 2, SHOE_m / 2, METAL);
  };
  /* the sprocket's teeth and bolts, about its own axle */
  const sprocket = (side) => (mesh) => {
    const z = side * GAUGE_m / 2, face = z + side * 0.2;
    for (let k = 0; k < 16; k++) {
      const [c, s] = dir(k * 22.5);
      rod(mesh, [0.27 * c, 0.27 * s, face - side * 0.11], [0.34 * c, 0.34 * s, face - side * 0.11], 0.03, METAL);
    }
    disc(mesh, 0, 0, z + side * 0.13, 0.19, 0.06, METAL);
    for (let k = 0; k < 6; k++) disc(mesh, 0.135 * dir(k * 60)[0], 0.135 * dir(k * 60)[1], z + side * 0.165, k ? 0.022 : 0.04, 0.02, INK);
  };
  function undercarriage(mesh) {
    for (const side of [-1, 1]) {
      const z = side * GAUGE_m / 2, face = z + side * 0.2;
      slab(mesh, [[-1.45, 0.3], [-1.3, 0.62], [1.3, 0.62], [1.5, 0.52], [1.5, 0.3]], z - 0.17, z + 0.17);
      rod(mesh, [-1.3, 0.55, face - side * 0.02], [1.4, 0.55, face - side * 0.02], 0.014);
      for (const x of [-0.8, 0.05, 0.85]) box(mesh, x - 0.23, x + 0.23, 0.4, 0.47, face - side * 0.04 - 0.005, face - side * 0.04 + 0.005, DARK);
      for (const x of ROLLERS) { disc(mesh, x, 0.2, z, 0.135, 0.34, METAL); disc(mesh, x, 0.2, face - side * 0.02, 0.05, 0.03, DARK); }
      for (const x of CARRIERS) { disc(mesh, x, 0.69, z, 0.09, 0.3, METAL); disc(mesh, x, 0.69, face - side * 0.03, 0.035, 0.03, DARK); }
      disc(mesh, HALF, AXLE, z, 0.33, 0.18, METAL);
      disc(mesh, HALF, AXLE, z + side * 0.1, 0.2, 0.03, DARK);
      disc(mesh, HALF, AXLE, z + side * 0.12, 0.15, 0.03, METAL);
      disc(mesh, HALF, AXLE, z + side * 0.14, 0.05, 0.03, DARK);
      disc(mesh, -HALF, AXLE, z, 0.29, 0.14, DARK);
    }
    box(mesh, -0.75, 0.75, 0.47, 0.72, -1.0, 1.0); /* car body between the side frames */
    C.lathe(mesh, [[0, 0], [0.56, 0, 1], [0.56, 0.1, 1], [0.66, 0.1, 1], [0.66, 0.33, 1], [0, 0.33]], { at: [0, 0.72, 0], segments: 28 });
  }
  function tracks(mesh, s) {
    stamp(mesh, once('undercarriage', 0, undercarriage));
    const shape = once('shoe', 0, shoeShape);
    for (const side of [-1, 1]) {
      const z = side * GAUGE_m / 2;
      for (let i = 0; i < SHOES; i++) { const q = shoe(i, s); stamp(mesh, shape, q.x, q.y, z, q.deg); }
      stamp(mesh, once(`sprocket${side}`, 0, sprocket(side)), -HALF, AXLE, 0, s / PATH_r / RAD);
    }
  }

  const CW = 1.36; /* half width of the upperworks */
  /* the counterweight's plan is an arc of the tail swing radius about the swing axis */
  const rearArc = () => Array.from({ length: 13 }, (_, i) => { const z = -CW + i * CW / 6; return [-Math.sqrt(2.81 ** 2 - z * z), z]; });
  /* a plan outline [x, z] extruded upward from y0 to y1 */
  const storey = (mesh, outline, y0, y1, material = METAL) => C.prism(mesh, outline, y1 - y0, { at: [0, (y0 + y1) / 2, 0], axis: 'y', material, smooth_deg: 35 });
  /* a shell following the counterweight's curve, `out` metres proud of it: thin, so its strokes stand upright */
  function shell(mesh, y0, y1, out, thick, material) {
    const face = [[-2.23, -CW - out], ...rearArc().map(([x, z]) => [x - out, z * (1 + out / CW)]), [-2.23, CW + out]];
    const back = face.map(([x, z]) => [x === -2.23 ? x : x + thick, x === -2.23 ? z - Math.sign(z) * thick : z * (1 - thick / CW)]);
    storey(mesh, [...face, ...back.reverse()], y0, y1, material);
  }
  /* a plate standing on the near side, with a ruled gap round it: strokes run along its longer side */
  function panel(mesh, x0, x1, y0, y1, weight) {
    box(mesh, x0, x1, y0, y1, -CW - 0.022, -CW);
    trace(mesh, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], -CW - 0.026, weight, INK, true);
  }
  function rail(mesh, z, posts, top) {
    for (const [x, y] of posts) rod(mesh, [x, y, z], [x, top, z], 0.014);
    for (const y of [top, top - 0.24]) rod(mesh, [posts[0][0], y, z], [posts.at(-1)[0], y, z], y === top ? 0.02 : 0.011);
  }
  function house(mesh) {
    box(mesh, -2.23, 1.32, 1.05, 1.24, -CW, CW); /* deck skirt */
    rod(mesh, [-2.2, 1.12, -CW - 0.008], [1.3, 1.12, -CW - 0.008], 0.01);
    /* the counterweight: a casting of its own, upright strokes, a dark undercut and a bare shoulder */
    storey(mesh, [[-2.23, -CW + 0.05], ...rearArc().map(([x, z]) => [x + 0.1, z * 0.96]), [-2.23, CW - 0.05]], 1.05, 2.3);
    shell(mesh, 1.05, 1.15, 0.004, 0.12, DARK);
    shell(mesh, 1.15, 2.14, 0, 0.14, METAL);
    shell(mesh, 2.14, 2.27, 0.004, 0.14, PALE);
    storey(mesh, [[-2.23, -CW + 0.13], ...rearArc().map(([x, z]) => [x + 0.2, z * 0.9]), [-2.23, CW - 0.13]], 2.3, 2.43);
    rod(mesh, [-2.235, 1.06, -CW - 0.03], [-2.235, 2.3, -CW - 0.03], 0.03, DARK);
    /* engine bay: its roof steps down behind the cab, and the hood over the engine steps up */
    slab(mesh, [[-2.23, 1.24], [-0.49, 1.24], [-0.49, 2.16], [-0.81, 2.18], [-1.03, 2.43], [-2.23, 2.44]], -CW, CW);
    box(mesh, -2.14, -1.2, 2.43, 2.56, -0.95, 0.8);
    box(mesh, -2.04, -1.72, 2.56, 2.62, -0.7, 0.2);
    rod(mesh, [-2.14, 2.44, -0.96], [-1.2, 2.44, -0.96], 0.018, DARK);
    box(mesh, -2.2, -1.06, 2.34, 2.42, -CW - 0.01, -CW, PALE); /* the bare highlight on the upper shoulder */
    panel(mesh, -1.02, -0.55, 1.3, 2.08, 0.022);
    panel(mesh, -1.42, -1.1, 1.3, 2.3, 0.009);
    panel(mesh, -2.17, -1.48, 1.3, 1.6, 0.016);
    panel(mesh, -2.17, -1.48, 1.66, 2.3, 0.012);
    for (const [y, tall, from, to] of [[2.2, 0.045, -2.11, -1.56], [2.08, 0.075, -2.11, -1.53], [1.98, 0.035, -2.06, -1.53], [1.84, 0.085, -2.11, -1.62], [1.73, 0.03, -2.11, -1.53]]) box(mesh, from, to, y - tall / 2, y + tall / 2, -CW - 0.032, -CW - 0.02, DARK);
    for (const [x, y] of [[-0.64, 1.7], [-1.17, 1.72], [-1.55, 1.45]]) box(mesh, x - 0.035, x + 0.035, y - 0.07, y + 0.07, -CW - 0.036, -CW - 0.02, DARK);
    /* right side, beside the boom: tank and tool box */
    slab(mesh, [[-0.49, 1.24], [1.2, 1.24], [1.2, 1.7], [0.9, 2.02], [-0.49, 2.02]], 0.36, CW);
    /* handrails on their posts, the mirror, stack and the one accent: the beacon */
    rail(mesh, -CW + 0.06, [[-0.58, 2.16], [-0.84, 2.19], [-1.1, 2.43]], 2.9);
    rail(mesh, CW - 0.06, [[0.86, 2.02], [0.2, 2.02], [-0.5, 2.02], [-1.12, 2.43], [-1.7, 2.43], [-2.2, 2.43]], 2.84);
    rod(mesh, [-1.1, 2.7, -CW + 0.06], [-1.02, 2.72, -CW - 0.14], 0.018, DARK);
    box(mesh, -1.06, -0.98, 2.54, 2.84, -CW - 0.24, -CW - 0.12, DARK);
    box(mesh, -0.98, -0.965, 2.58, 2.8, -CW - 0.22, -CW - 0.14, PALE);
    C.spar(mesh, [-1.81, 2.6, 0.55], [-1.81, 2.8, 0.55], 0.11, 0.09, DARK);
    C.spar(mesh, [-1.81, 2.78, 0.55], [-1.66, 2.83, 0.55], 0.08, 0.08, DARK);
    C.spar(mesh, [-0.3, 2.95, -0.62], [-0.3, 2.99, -0.62], 0.1, 0.1, DARK);
    C.spar(mesh, [-0.3, 2.99, -0.62], [-0.3, 3.07, -0.62], 0.075, 0.05, ACCENT);
  }

  const CAB = [[1.31, 1.24], [1.36, 1.63], [1.26, 2.37], [1.13, 2.89], [0.4, 2.95], [-0.41, 2.95], [-0.48, 2.57], [-0.43, 2.33], [-0.49, 2.16], [-0.49, 1.24]];
  function cab(mesh) {
    slab(mesh, CAB, -CW, -0.4);
    const face = -CW - 0.012;
    for (const pane of [[[1.17, 2.12], [1.02, 2.82], [0.28, 2.82], [0.28, 2.09]], [[1.22, 1.5], [1.18, 2.04], [0.28, 2.01], [0.28, 1.5]], [[0.18, 1.62], [0.18, 2.82], [-0.3, 2.82], [-0.34, 2.3]]]) {
      slab(mesh, pane, face, -CW, GLASS);
      trace(mesh, pane, face - 0.006, 0.024, DARK, true);
    }
    box(mesh, 0.3, 0.42, 2.02, 2.06, face - 0.03, face, DARK); /* door handle */
    rod(mesh, [1.39, 1.45, -CW], [1.19, 2.8, -CW], 0.018, DARK); /* grab rail */
    /* front windows: a frame on the sloping face */
    const [z0, z1] = [-CW + 0.08, -0.48];
    for (const [a, b] of [[[1.374, 1.68], [1.287, 2.33]], [[1.274, 2.42], [1.157, 2.84]]]) {
      for (const z of [z0, z1]) rod(mesh, [a[0], a[1], z], [b[0], b[1], z], 0.022, DARK);
      for (const [x, y] of [a, b]) rod(mesh, [x, y, z0], [x, y, z1], 0.022, DARK);
    }
    trace(mesh, CAB, -CW - 0.004, 0.014, INK, false);
    box(mesh, 1.0, 1.2, 2.93, 2.99, -1.2, -1.0, DARK); /* work light */
  }

  const BOOM_TOP = [[0, 0.2], [0.55, 0.75], [1.06, 1.16], [1.39, 1.35], [1.72, 1.48], [2.3, 1.54], [2.66, 1.51], [3.07, 1.36], [3.43, 1.17], [4.28, 0.81], [5.21, 0.39], [5.68, 0.2], [5.9, 0]];
  const BOOM_BOTTOM = [[5.7, -0.2], [5.08, 0.02], [4.27, 0.28], [3.34, 0.58], [2.81, 0.74], [2.3, 0.86], [1.95, 0.86], [1.68, 0.82], [0.9, 0.42], [0.1, -0.22], [-0.22, 0]];
  function boom(mesh, p) {
    const z = Z.arm, at = (q) => up_frame(F, p.theta, q);
    member(mesh, F, p.theta, [...BOOM_TOP, ...BOOM_BOTTOM], 0.42, z);
    /* flange edges and the welded seams */
    for (const side of [z - 0.214, z + 0.214]) {
      trace(mesh, BOOM_TOP.slice(1, -1).map(([u, v]) => at([u, v - 0.09])), side, 0.012, INK, false);
      trace(mesh, BOOM_BOTTOM.slice(1, -1).map(([u, v]) => at([u, v + 0.06])), side, 0.01, INK, false);
    }
    for (const [u, a, b] of [[1.62, 0.86, 1.4], [3.55, 0.55, 1.05]]) rod(mesh, [...at([u, a]), z - 0.216], [...at([u + 0.1, b]), z - 0.216], 0.011);
    member(mesh, at(STICK_BASE), p.theta, [[-0.34, -0.27], [0.2, -0.33], [0.13, 0.08], [-0.06, 0.1]], 0.24, z);
    for (const side of [z - 0.14, z + 0.14]) hose(mesh, [[1.0, 1.2], [1.75, 1.58], [2.5, 1.62], [3.1, 1.52], [3.45, 1.37]].map(at), side);
    pin(mesh, F, z - 0.3, z + 0.3, 0.17);
    pin(mesh, at(BOOM_PIN), Z.boomRam - 0.09, 2 * z - Z.boomRam + 0.09, 0.15);
    pin(mesh, at(STICK_BASE), z - 0.17, z + 0.17, 0.09);
  }

  const STICK = [[-0.81, -0.2], [-0.63, -0.27], [-0.38, -0.06], [-0.01, 0.16], [0.55, 0.15], [1.7, 0.11], [2.9, 0.1], [3.02, 0], [2.93, -0.11], [2.46, -0.18], [1.41, -0.39], [0.36, -0.62], [-0.02, -0.62], [-0.58, -0.42]];
  function stick(mesh, p) {
    const z = Z.arm, at = (q) => cw_frame(p.S, p.phi, q), flip = (o) => o.map(([u, v]) => [u, -v]);
    member(mesh, p.S, p.phi, flip(STICK).reverse(), 0.32, z);
    for (const side of [z - 0.164, z + 0.164]) trace(mesh, [[-0.5, -0.36], [-0.02, -0.52], [0.36, -0.51], [1.4, -0.31], [2.6, -0.1]].map(at), side, 0.011, INK, false);
    rod(mesh, [...at([1.15, -0.4]), z - 0.166], [...at([1.0, 0.1]), z - 0.166], 0.01);
    member(mesh, at(BUCKET_BASE), p.phi, [[-0.14, -0.07], [0.02, -0.11], [0.3, 0.12], [-0.12, 0.14]], 0.22, z);
    member(mesh, p.G, p.phi, [[-0.14, 0.03], [0.14, 0.03], [0.05, -0.1], [-0.05, -0.1]], 0.34, z);
    /* the bucket ram's hoses: a slack loop from the boom's nose, then clipped along the stick */
    const nose = up_frame(F, p.theta, [4.7, 0.62]), a = at([0.05, 0.19]), mid = [(nose[0] + a[0]) / 2, Math.max(nose[1], a[1]) + 0.16];
    const curve = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => [0, 1].map((i) => (1 - t) ** 2 * nose[i] + 2 * t * (1 - t) * mid[i] + t * t * a[i]));
    for (const side of [z - 0.18, z + 0.18]) hose(mesh, [...curve, at([0.4, 0.02]), at([0.56, -0.3]), at([0.62, -0.6])], side, 0.017);
    pin(mesh, p.S, z - 0.27, z + 0.27, 0.14);
    pin(mesh, p.stickRod, z - 0.19, z + 0.19, 0.09);
    pin(mesh, p.bucketBase, z - 0.15, z + 0.15, 0.08);
    pin(mesh, p.G, z - 0.25, z + 0.25, 0.085);
  }

  const BUCKET = [[1.4, 0], [1.43, -0.2], [1.27, -0.4], [1.13, -0.52], [0.97, -0.73], [0.85, -0.88], [0.7, -1], [0.51, -1.1], [0.34, -1.12], [0.15, -1.03], [-0.03, -0.93], [0.01, -0.74], [0.04, -0.52], [-0.12, -0.53], [-0.22, -0.37], [-0.13, -0.2], [-0.09, 0.01], [-0.06, 0.12], [0.06, 0.11], [0.2, -0.13], [0.52, -0.2], [0.88, -0.24], [0.89, -0.16]];
  function bucket(mesh, p) {
    const z = Z.arm, deg = p.phi + p.beta, at = (q) => cw_frame(p.T, deg, q), flip = (o) => o.map(([u, v]) => [u, -v]);
    for (const side of [-0.55, 0.55]) member(mesh, p.T, deg, flip(BUCKET).reverse(), 0.07, z + side);
    /* the shell between the side plates: the curved back and the floor to the lip */
    const shell = BUCKET.slice(0, 12);
    shell.slice(1).forEach((q, i) => member(mesh, p.T, deg, flip([shell[i], q, [q[0] - 0.035, q[1] + 0.05], [shell[i][0] - 0.035, shell[i][1] + 0.05]]), 1.1, z));
    member(mesh, p.T, deg, flip([[1.43, -0.12], [1.42, 0], [0.95, -0.12], [0.95, -0.24]]), 1.1, z);
    /* side cutter, wear strip and four teeth worn unequally */
    for (const side of [z - 0.592, z + 0.592]) {
      trace(mesh, BUCKET.slice(1, 11).map(([u, v]) => at([u * 0.88 + 0.04, v * 0.88 - 0.02])), side, 0.014, INK, false);
      trace(mesh, [at([1.4, -0.02]), at([0.89, -0.15]), at([0.2, -0.13])], side, 0.02, DARK, false);
    }
    [[-0.48, 1.57], [-0.17, 1.52], [0.17, 1.57], [0.46, 1.49]].forEach(([dz, long]) => member(mesh, p.T, deg, [[1.33, -0.02], [1.36, 0.11], [long, 0], [long, -0.02]], 0.1, z + dz, DARK));
    pin(mesh, p.T, z - 0.63, z + 0.63, 0.11);
    pin(mesh, p.C, z - 0.63, z + 0.63, 0.09);
  }

  /* guide link and power link, a pair of plates each side */
  function links(mesh, p) {
    for (const dz of [-0.21, 0.21]) {
      for (const [a, b] of [[p.G, p.D], [p.D, p.C]]) {
        const d = polar([b[0] - a[0], b[1] - a[1]]);
        member(mesh, a, d.deg, [[-0.07, -0.05], [0, -0.075], [d.r, -0.075], [d.r + 0.07, -0.05], [d.r + 0.07, 0.05], [d.r, 0.075], [0, 0.075], [-0.07, 0.05]], 0.06, Z.arm + dz);
      }
    }
    pin(mesh, p.D, Z.arm - 0.26, Z.arm + 0.26, 0.085);
  }

  /* the shared ram in black, with the chrome rod drawn over its own between barrel and eye */
  function cylinder(mesh, base, end, z, shape) {
    const p = [base[0], base[1], z], q = [end[0], end[1], z], long = len2(base, end);
    C.ram(mesh, p, q, { ...shape, material: DARK });
    const at = (m) => [p[0] + (q[0] - p[0]) * m / long, p[1] + (q[1] - p[1]) * m / long, z];
    C.spar(mesh, at(shape.closed_m - shape.bore_m), at(long - shape.bore_m * 0.5), shape.bore_m * 0.36, shape.bore_m * 0.36, METAL);
  }
  /* a broken clod: a turned lump pushed out of true; the smallest are dark crumbs */
  function lump(mesh, at, r, i = 0) {
    const from = mesh.v.length, odd = (k) => Math.sin(i * 12.9898 + k * 78.233);
    C.lathe(mesh, [[0, 0], [r, r * (0.5 + 0.3 * odd(1)), 1], [r * (0.55 + 0.2 * odd(2)), r * 1.4, 1], [0, r * 1.6]], { segments: r < 0.075 ? 4 : 6, material: r < 0.075 ? DARK : METAL });
    for (let k = from; k < mesh.v.length; k += 10) {
      const bend = 1 + 0.34 * Math.sin(mesh.v[k] * 37 / r * 0.13 + mesh.v[k + 2] * 53 / r * 0.11 + i);
      mesh.v[k] *= bend * (1 + 0.4 * odd(3)); mesh.v[k + 2] *= bend; mesh.v[k + 1] *= 0.75 + 0.2 * odd(4);
    }
    if (r >= 0.075) soil(mesh, from, r * 0.9, 0.12);
    C.turn(mesh, [0, 0, 0], [0, 1, 0], i * 137, from / 10);
    C.turn(mesh, [0, 0, 0], [1, 0, 0], 25 * odd(5), from / 10);
    shift(mesh, from, [at[0], at[1] - r, at[2]]);
  }
  function heap(mesh, p) {
    const { r, h } = heapSize(p), from = mesh.v.length;
    C.lathe(mesh, [[r, 0], [r * 0.7, h * 0.36], [r * 0.4, h * 0.73], [r * 0.14, h * 0.96], [0, h]], { segments: 22 });
    /* slumped, not turned: every ring pushed in and out */
    for (let i = from; i < mesh.v.length; i += 10) {
      const x = mesh.v[i], y = mesh.v[i + 1], z = mesh.v[i + 2], a = Math.atan2(z, x);
      const k = 1 + 0.09 * Math.sin(3 * a + y * 2) + 0.06 * Math.sin(7 * a - y * 5);
      mesh.v[i] = x * k; mesh.v[i + 2] = z * k;
    }
    soil(mesh, from, 0.2, 0.55);
    shift(mesh, from, [HEAP[0], 0, HEAP[2]]);
    C.row(16, { jitter: 0.7, seed: 7 }).forEach((k, i) => {
      const a = k * TAU * 5, out = r * (0.92 + 0.3 * ((i * 7) % 5) / 5);
      lump(mesh, [HEAP[0] + Math.cos(a) * out, 0.07, HEAP[2] + Math.sin(a) * out], 0.04 + 0.11 * ((i * 0.618) % 1) ** 2, i);
    });
  }
  /* the cut's two lips as [x, z], from the near end to the far one */
  function lips(p) {
    const x0 = 4.1, x1 = 7.7 + 0.4 * p, w = 1.12, n = 12;
    const jag = (i) => 0.1 * Math.sin(i * 12.9898) + 0.06 * Math.sin(i * 4.1);
    const along = C.row(n, { jitter: 0.6, seed: 11 }).map((k, i) => x0 + (i ? i === n - 1 ? 1 : k : 0) * (x1 - x0));
    return { near: along.map((x, i) => [x, -w + jag(i + 20)]), far: along.map((x, i) => [x, w + jag(i)]) };
  }
  /* four corners facing `n`, drawn in one material */
  function quad(mesh, corners, n, material) {
    const base = mesh.v.length / 10;
    for (const [x, y, z] of corners) mesh.v.push(x, y, z, n[0], n[1], n[2], x, y, 0, material);
    mesh.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  /* a wall from lip point a down to lip point b: engraved strokes running down it, then ink that thickens
     toward the foot until it is solid */
  function wall(mesh, a, b, n, deep, seed) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), count = Math.max(1, Math.round(long / 0.1));
    const at = (t, y, off = 0) => [a[0] + (b[0] - a[0]) * t + n[0] * off, y, a[1] + (b[1] - a[1]) * t + n[2] * off];
    const base = mesh.v.length / 10;
    for (const [t, y] of [[0, 0], [1, 0], [1, -1], [0, -1]]) mesh.v.push(...at(t, y), ...n, y, t * long, 0, METAL);
    mesh.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    quad(mesh, [at(0, -1), at(1, -1), at(1, -deep), at(0, -deep)], n, DARK);
    const odd = (i, k) => Math.abs(Math.sin(seed * 12.9898 + i * 78.233 + k * 37.719));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.3 + 0.4 * odd(i, 1)) / count, top = -0.12 - 0.42 * odd(i, 2), wide = (0.022 + 0.03 * odd(i, 3)) / long;
      quad(mesh, [at(t, top, 0.012), at(t, top, 0.012), at(t + wide, -1, 0.012), at(t - wide, -1, 0.012)], n, DARK);
    }
  }
  function trench(mesh, p) {
    const { near, far } = lips(p), deep = depth(p) + 0.55, last = far.length - 1;
    for (let i = 0; i < last; i++) {
      wall(mesh, far[i], far[i + 1], [0, 0, -1], deep, i);
      quad(mesh, [[near[i][0], -deep, near[i][1]], [near[i + 1][0], -deep, near[i + 1][1]], [far[i + 1][0], -deep, far[i + 1][1]], [far[i][0], -deep, far[i][1]]], [0, 1, 0], DARK);
      rod(mesh, [far[i][0], 0, far[i][1]], [far[i + 1][0], 0, far[i + 1][1]], 0.022, INK);
      rod(mesh, [near[i][0], 0, near[i][1]], [near[i + 1][0], 0, near[i + 1][1]], 0.032, INK);
    }
    for (const [i, way] of [[0, 1], [last, -1]]) {
      wall(mesh, near[i], far[i], [way, 0, 0], deep, i + 3);
      rod(mesh, [near[i][0], 0, near[i][1]], [far[i][0], 0, far[i][1]], 0.026, INK);
    }
    /* clods thrown out in heaps of their own, mostly on the far lip */
    C.row(9, { jitter: 0.95, seed: 14 }).forEach((k, g) => {
      const side = g % 3 === 1 ? -1 : 1, x = near[0][0] - 0.2 + k * (far[last][0] - near[0][0] + 0.4);
      for (let j = 0, many = 1 + ((g * 5) % 6); j < many; j++) {
        const odd = (g * 7 + j * 3) * 0.618, r = 0.05 + 0.11 * (odd % 1) ** 1.4 / (1 + j * 0.3);
        lump(mesh, [x + (j ? Math.sin(g + j * 2.4) * 0.34 : 0), r * 0.8, side * (1.34 + r + (j ? Math.abs(Math.sin(j * 1.7 + g)) * 0.3 : 0))], r, g * 8 + j);
      }
    });
  }

  /* the ground: two strips either side of the cut and a sheet beyond each end. Its uv drives the shader's fade,
     laid across the screen so that the drawing and the shadow are gone before the canvas edge */
  function ground(mesh, now, progress = null) {
    const { near, far } = lips(done(now, progress)), s = now.s, [c, sn] = dir(VIEW.yaw);
    const vertex = ([x, z]) => mesh.v.push(x, 0, z, 0, 1, 0, 0.86 * ((x - VIEW.at[0]) * c - (z - VIEW.at[2]) * sn) / (VIEW.span[0] / 2), z / 9, 0, 10) / 10 - 1;
    const sheet = (a, b, d, e) => { const [i, j, k, l] = [a, b, d, e].map(vertex); mesh.i.push(i, j, k, i, k, l); };
    const X0 = -12, X1 = 18, Zf = 9, move = ([x, z]) => [x - s, z], N = near.map(move), F_ = far.map(move), last = N.length - 1;
    sheet([X0, -Zf], [N[0][0], -Zf], [N[0][0], Zf], [X0, Zf]);
    for (let i = 0; i < last; i++) {
      sheet([N[i][0], -Zf], [N[i + 1][0], -Zf], N[i + 1], N[i]);
      sheet(F_[i], F_[i + 1], [F_[i + 1][0], Zf], [F_[i][0], Zf]);
    }
    sheet([N[last][0], -Zf], [X1, -Zf], [X1, Zf], [N[last][0], Zf]);
    return mesh;
  }
  function bucketSoil(mesh, p, full) {
    if (full < 0.05) return;
    const k = 0.35 + 0.65 * full, deg = p.phi + p.beta;
    const from = mesh.v.length;
    member(mesh, p.T, deg, [[0.12, 0.14], [0.2, -0.1 * k], [0.42, -0.3 * k], [0.62, -0.24 * k], [0.82, -0.36 * k], [1.02, -0.25 * k], [1.2, -0.2 * k], [1.38, -0.01], [0.8, 0.3]].reverse(), 0.98, Z.arm);
    soil(mesh, from, 0.17, 0.3);
  }

  /* the machine, its rams and the site; `marks` gets each part's range of vertices */
  function model(mesh, now, progress = null, marks = {}) {
    const p = pins(now), amount = done(now, progress), full = load(now);
    const part = (name, build) => { const from = mesh.v.length / 10; build(); marks[name] = [from, mesh.v.length / 10]; };
    /* the arm only changes with its lengths and load: none of it while the tucked machine tracks */
    const arm = (name, build) => part(name, () => stamp(mesh, once(name, `${now.boom} ${now.stick} ${now.bucket} ${full}`, build)));
    part('tracks', () => stamp(mesh, once('tracks', now.s, (m) => tracks(m, now.s))));
    const top = mesh.v.length / 10;
    part('house', () => stamp(mesh, once('house', 0, house)));
    part('cab', () => stamp(mesh, once('cab', 0, cab)));
    arm('boom', (m) => boom(m, p));
    arm('pinS', (m) => pin(m, p.S, Z.arm - 0.3, Z.arm + 0.3, 0.13));
    arm('stick', (m) => stick(m, p));
    arm('bucket', (m) => { bucket(m, p); links(m, p); });
    arm('ramBoom', (m) => { for (const z of [Z.boomRam, 2 * Z.arm - Z.boomRam]) cylinder(m, p.boomBase, p.boomRod, z, RAMS.boom); });
    arm('ramStick', (m) => cylinder(m, p.stickBase, p.stickRod, Z.arm, RAMS.stick));
    arm('ramBucket', (m) => cylinder(m, p.bucketBase, p.D, Z.arm, RAMS.bucket));
    arm('load', (m) => bucketSoil(m, p, full));
    if (now.swing) C.turn(mesh, [0, 0, 0], [0, 1, 0], -now.swing, top);
    if (now.bare) return mesh;
    part('soil', () => falling(now, progress).forEach((l, i) => lump(mesh, l.at, l.r, i)));
    part('heap', () => stamp(mesh, once('heap', amount, (m) => heap(m, amount)), -now.s));
    part('trench', () => stamp(mesh, once('trench', amount, (m) => trench(m, amount)), -now.s));
    return mesh;
  }

  function describe(now, progress = null) {
    const pct = `${Math.round(done(now, progress) * 100)} percent of the job dug and piled`;
    const boom_deg = Math.round(angleOf('boom', now.boom));
    if (Math.abs(now.v) > 0.05) return `Excavator tracking ${now.v < 0 ? 'back from' : 'up to'} its trench at ${(Math.abs(now.v) * 3.6).toFixed(1)} km/h, arm tucked; ${pct}.`;
    if (now.w > 0) return `Excavator ${now.w < 1 ? 'moving its arm' : 'standing with its arm tucked'}, boom at ${boom_deg} degrees; ${pct}.`;
    const at = now.t % CYCLE_s;
    const doing = at < 8 ? 'digging its trench' : at < 13.4 ? 'swinging a full bucket' : at < 16.4 ? 'dumping onto the spoil heap' : 'swinging back with an empty bucket';
    return `Excavator ${doing}, boom at ${boom_deg} degrees; ${pct}.`;
  }

  const VIEW = { yaw: 196, pitch: 17, at: [3.02, 1.56, 0], span: [11.9, 7.6], radius: 11, ground: false };

  C.excavator = {
    BOOM_m, STICK_m, TIP_m, GAUGE_m, SHOE_m, WHEELBASE_m, SHOES, ROLLERS, CARRIERS, RAMS, LIMITS, CYCLE_s, SWING_RPM, TRAVEL_ms, Z, VIEW,
    HEAP, ground, lengthOf, angleOf, stickTip, tipAt, pins, rest, still, transport, advance, load, done, falling, shoe, world, model, describe, parseProgress,
  };
  if (!C.AtelierCreature) return;

  class Excavator extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'progress'];
    get animal() { return '20 tonne crawler excavator'; }
    get action() { return 'Track back'; }
    get view() { return VIEW; }
    get progress() { return parseProgress(this.getAttribute('progress')); }

    reset() { this.work = rest(this.progress); }
    pose() { this.work = still(this.progress); }
    step(dt_s, held) { this.work = advance(this.work, dt_s, held, this.progress); }
    build(mesh) {
      const p = this.progress;
      /* a changed attribute moves the arm and the site at once, even when paused */
      if (p !== this.drawn) { this.drawn = p; Object.assign(this.work, posed(this.work.t, this.work.w, p ?? DUG)); }
      ground(mesh, this.work, p);
      model(mesh, this.work, p);
      return { scroll: this.work.s };
    }
    describe() { return describe(this.work, this.progress); }
  }
  C.AtelierCreature.define('crawler-excavator', Excavator);
})();
