/* <creature-eagle>: a bald eagle soaring on flat wings, now and then flapping.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Span 2.4 and tail 0.35 of length (Wikipedia, Bald_eagle). The 2.5 Hz flap is a golden eagle's (Gupta et al. 2024):
   no bald eagle figure was found. The soar-and-flap cycle, the downstroke share and the outline are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, cross, norm } = C.v;

  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const LENGTH_m = 2, SPAN_m = 2.4 * LENGTH_m, TAIL_m = 0.35 * LENGTH_m;
  const SOAR_s = 8, FLAPS = 4, CALL_FLAPS = 3, BEAT_Hz = 2.5, DOWN = 0.55, DIHEDRAL_deg = 6;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;

  /* one beat from the top: down for 0.55 of it, up for the rest with the wrist folded */
  function beat(phase) {
    const p = wrap(phase);
    if (p < DOWN) return { elevation: DIHEDRAL_deg + 36 * Math.cos(Math.PI * p / DOWN), fold: 0 };
    const q = (p - DOWN) / (1 - DOWN);
    return { elevation: DIHEDRAL_deg - 36 * Math.cos(Math.PI * q), fold: Math.sin(Math.PI * q) };
  }

  const rest = () => ({ mode: 'soar', t_s: 0, beats: 0, count: FLAPS, deep: 1, legs: 0, clock_s: 0, attended: false });
  function advance(now, dt_s, held) {
    const next = { ...now, clock_s: now.clock_s + dt_s, attended: held };
    if (held && !now.attended) Object.assign(next, { mode: 'flap', beats: 0, count: CALL_FLAPS, deep: 1.25 });
    if (next.mode === 'flap') {
      next.beats += dt_s * BEAT_Hz;
      if (next.beats >= next.count - 1e-9) Object.assign(next, { mode: 'soar', t_s: 0 });
    } else {
      next.t_s += dt_s;
      if (next.t_s >= SOAR_s) Object.assign(next, { mode: 'flap', beats: 0, count: FLAPS, deep: 1 });
    }
    /* the legs come down as for a catch once the calling flaps are done */
    next.legs = clamp(now.legs + (held && next.mode === 'soar' ? 1 : -1) * dt_s * 2.2, 0, 1);
    return next;
  }
  /* what the wings are doing; a bout eases in and out of the soar */
  function flight(now) {
    const clock = now.clock_s ?? 0;
    const soar = { flapping: false, elevation: DIHEDRAL_deg + 1.8 * Math.sin(clock * 1.3), fold: 0, deep: 1, flex: Math.sin(clock * 2.1) };
    if (now.mode !== 'flap') return soar;
    const b = beat(now.beats), env = smooth(now.beats * 5);
    /* the last upstroke of a bout settles straight into the soar instead of rising to another top */
    const q = (now.beats - (now.count - 1 + DOWN)) / (1 - DOWN);
    if (q > 0) return { flapping: true, elevation: lerp(DIHEDRAL_deg + (beat(DOWN).elevation - DIHEDRAL_deg) * now.deep, soar.elevation, smooth(q)), fold: b.fold, deep: now.deep, flex: soar.flex };
    return { flapping: true, elevation: lerp(soar.elevation, DIHEDRAL_deg + (b.elevation - DIHEDRAL_deg) * now.deep, env), fold: b.fold * env, deep: now.deep, flex: soar.flex };
  }
  const STILL = { mode: 'soar', t_s: 2, beats: 0, count: FLAPS, deep: 1, legs: 0, clock_s: 2, bank_deg: 15, attended: false };

  /* one wing, side -1 or 1, built flat (x forward, z outward) then raised about the shoulder.
     Returns the arm, the flight feathers as shafts and the sheet of coverts over their roots. */
  function wing({ elevation, fold, flex = 0 }, side) {
    const shoulder = [0.24, 0.1, 0.17];
    const elbow = [0.12 - 0.12 * fold, 0.12, 0.66 - 0.06 * fold];
    const wrist = [0.36 - 0.14 * fold, 0.12, 1.24 - 0.2 * fold];
    const hand = [wrist[0] - 0.06 - 0.14 * fold, 0.12, wrist[2] + 0.38 - 0.08 * fold];
    /* raise a point: the further out, the more it lags and bends */
    const lift = (p) => {
      const out = p[2] - shoulder[2], e = (elevation * (0.8 + 0.2 * smooth(out / 1.6)) + 4 * smooth((out - 1.1) / 1.2)) * RAD;
      return [p[0], p[1] + out * Math.sin(e), side * (shoulder[2] + out * Math.cos(e))];
    };
    const vanes = [];
    const feather = (from, deg, length, width, curl, extra = {}) => {
      const dir = [-Math.sin(deg * RAD), 0, Math.cos(deg * RAD)];
      const points = [0, 0.5, 1].map((s) => lift(add(add(from, scale(dir, length * s)), [0, curl * s * s - 0.012, 0])));
      vanes.push({ points, width, ...extra });
    };
    /* six splayed fingers */
    [[2, 0.78], [14, 0.87], [27, 0.87], [40, 0.82], [53, 0.75], [66, 0.69]].forEach(([deg, length], i) => {
      const root = mix(hand, wrist, i / 9);
      feather(root, deg + 44 * fold, length, 0.1, (0.16 - 0.022 * i) * (1 + 0.25 * flex) * (1 - fold), { finger: true, y: i });
    });
    /* the inner primaries, then the long row of secondaries along the forearm and upper arm */
    for (let i = 0; i < 4; i++) feather(mix(hand, wrist, 0.6 + i * 0.13), 72 + i * 6 + 24 * fold, 0.64 - 0.02 * i, 0.15, 0.015);
    for (let i = 0; i < 13; i++) {
      const t = i / 12, root = t < 0.6 ? mix(wrist, elbow, t / 0.6) : mix(elbow, shoulder, (t - 0.6) / 0.4);
      feather(root, 93 - 3 * t + 10 * fold + (i % 3) * 1.5, 0.58 + 0.05 * Math.sin(Math.PI * t) - 0.1 * t * t, 0.14, -0.02 * (i % 2));
    }
    /* coverts: two sheets of small feathers from the leading edge back over the roots of the flight feathers */
    const edge = C.resample([shoulder, [0.33, 0.12, 0.55], [0.44, 0.13, 1.16], [hand[0] + 0.07, 0.13, hand[2] + 0.04]].map((p, i) => (i === 1 ? [p[0] - 0.08 * fold, p[1], p[2]] : p)), 24);
    const bone = C.resample([shoulder, elbow, wrist, hand], 24);
    const coverts = edge.map((lead, i) => {
      const f = i / 23, chord = 0.36 * (1 - 0.5 * f * f);
      const back = add(bone[i], [-chord, -0.004, 0]);
      return Array.from({ length: 6 }, (_, j) => { const k = j / 5; return lift(add(mix(lead, back, k), [0, 0.045 * Math.sin(Math.PI * Math.min(1, k * 1.2)) * (1 - 0.6 * f), 0])); });
    });
    return { side, vanes, coverts, arm: [shoulder, elbow, wrist, hand].map(lift) };
  }

  const VIEW = { yaw: 52, pitch: 27, at: [0.04, 0.34, 0], span: [4.5, 4.05], radius: 2.8, ground: false };
  const TO_CAM = [Math.sin(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD), Math.sin(VIEW.pitch * RAD), Math.cos(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD)];

  function sheet(mesh, rows, uvw) {
    const n = rows.length, m = rows[0].length, base = mesh.v.length / 10;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = sub(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]);
      const b = sub(rows[i][Math.min(m - 1, j + 1)], rows[i][Math.max(0, j - 1)]);
      let nrm = norm(cross(a, b));
      if (C.v.dot(nrm, TO_CAM) < 0) nrm = scale(nrm, -1);
      mesh.v.push(...rows[i][j], ...nrm, ...uvw(i, j), C.FEATHER);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  function wings(mesh, now, side) {
    const w = wing(now, side), up = [0, Math.cos(now.elevation * RAD), -side * Math.sin(now.elevation * RAD)];
    for (const v of w.vanes) C.vane(mesh, v.points, v.width, { normal: up, toCam: TO_CAM, pale: 0 });
    sheet(mesh, w.coverts, (i, j) => [j * 0.95, i * 1.1, 0.06]);
    /* the rounded leading edge */
    const from = mesh.v.length / 10, lead = w.coverts.map((row) => row[0]);
    C.loft(mesh, lead.map((p, i) => { const r = 0.034 * (1 - 0.6 * i / 23); return [...p, r, r]; }), { segments: 10 });
    C.paint(mesh, from, C.FEATHER, (x, y, z, u, v, circ) => [u / 0.07, v * circ / 0.05, 0.06]);
  }

  /* [x, y, half height, half width] from the tail coverts to the face */
  const BODY = [[-0.52, 0, 0.035, 0.07], [-0.36, -0.005, 0.11, 0.14], [-0.12, -0.02, 0.21, 0.21], [0.16, -0.01, 0.25, 0.23],
    [0.38, 0.05, 0.2, 0.18], [0.54, 0.12, 0.13, 0.12], [0.68, 0.155, 0.135, 0.12], [0.79, 0.15, 0.11, 0.092], [0.86, 0.14, 0.072, 0.06]];

  function body(mesh, legs) {
    const from = mesh.v.length / 10;
    C.tube(mesh, BODY.map(([x, y, h, w]) => [x, y, 0, h, w]), 64, { segments: 40 });
    C.paint(mesh, from, C.FEATHER, (x, y, z, u, v, circ) => {
      const jag = 0.035 * Math.sin(v * TAU * 11) + 0.02 * Math.sin(v * TAU * 23);
      const white = x > 0.44 + jag || x < -0.4 + jag ? 1 : 0.03;
      return [-x / (x > 0.44 ? 0.075 : 0.095), Math.min(v, 1 - v) * circ / 0.055, white];
    });
    /* tail: a dozen white feathers in a shallow wedge */
    for (let i = 0; i < 12; i++) {
      const k = (i - 5.5) / 5.5, long = TAIL_m * (1 - 0.2 * Math.abs(k) ** 1.5), y = -0.012 * Math.abs(k) * 3 + (i % 2) * 0.006;
      C.vane(mesh, [[-0.32, y, k * 0.07], [-0.32 - long * 0.5, y, k * 0.19], [-0.32 - long - 0.03, y - 0.01, k * 0.33]], 0.14, { toCam: TO_CAM, pale: 1 });
    }
    /* the hooked bill, deep at the root, the tip curving down past the lower jaw */
    C.tube(mesh, [[0.82, 0.145, 0, 0.082, 0.058], [0.9, 0.152, 0, 0.076, 0.045], [0.98, 0.145, 0, 0.056, 0.03], [1.035, 0.105, 0, 0.034, 0.018], [1.04, 0.045, 0, 0.004, 0.004]], 22, { segments: 16, material: 2 });
    C.tube(mesh, [[0.82, 0.075, 0, 0.028, 0.045], [0.91, 0.07, 0, 0.018, 0.026], [0.98, 0.075, 0, 0.004, 0.006]], 10, { segments: 10, material: 2 });
    for (const z of [-1, 1]) {
      C.tube(mesh, [[0.98, 0.092, z * 0.022, 0.006, 0.006], [0.9, 0.096, z * 0.046, 0.008, 0.008], [0.8, 0.095, z * 0.076, 0.006, 0.006], [0.72, 0.1, z * 0.113, 0.002, 0.002]], 12, { segments: 5, material: 8 }); /* gape */
      C.blob(mesh, [0.9, 0.175, z * 0.042], [1, 0, 0], 0.016, 0.006, 0.007, 8, 8);                          /* nostril */
      C.blob(mesh, [0.752, 0.178, z * 0.108], [1, 0, z * 0.25], 0.028, 0.023, 0.016, 8, 12);                  /* eye */
      /* the brow ridge that hoods it */
      C.tube(mesh, [[0.8, 0.198, z * 0.094, 0.007, 0.007], [0.755, 0.212, z * 0.12, 0.008, 0.008], [0.69, 0.203, z * 0.122, 0.004, 0.004]], 10, { segments: 6, material: 11 });
    }
    /* legs: tucked back under the tail in flight, swung down and forward for a catch */
    for (const z of [-1, 1]) {
      const hip = [-0.12, -0.14, z * 0.11], knee = add(hip, mix([-0.16, -0.06, 0], [0.06, -0.2, z * 0.02], legs));
      const foot = add(knee, mix([-0.22, -0.01, 0], [0.14, -0.22, z * 0.02], legs));
      const start = mesh.v.length / 10;
      C.tube(mesh, [[...hip, 0.08, 0.08], [...mix(hip, knee, 0.6), 0.07, 0.065], [...knee, 0.038, 0.038]], 8, { segments: 12 });
      C.paint(mesh, start, C.FEATHER, (x, y, zz, u, v, circ) => [u / 0.07, v * circ / 0.05, 0.1]);
      C.tube(mesh, [[...knee, 0.033, 0.033], [...foot, 0.028, 0.028]], 4, { segments: 8, material: 2 });
      for (const [dx, dz] of [[0.11, -0.055], [0.13, 0], [0.11, 0.055], [-0.08, 0]]) {
        const tip = add(foot, mix([dx * 0.6 - 0.07, -0.02, dz * 0.4], [dx, -0.045, dz], legs));
        const claw = add(tip, mix([-0.03, -0.01, 0], [Math.sign(dx) * 0.015, -0.065, 0], legs));
        C.tube(mesh, [[...foot, 0.022, 0.022], [...tip, 0.016, 0.016]], 4, { segments: 6, material: 2 });
        C.tube(mesh, [[...tip, 0.014, 0.014], [...add(mix(tip, claw, 0.6), [Math.sign(dx) * 0.02, 0, 0]), 0.009, 0.009], [...claw, 0.002, 0.002]], 6, { segments: 6, material: 8 });
      }
    }
    C.mark(mesh, { centre: [0.72, 0.16, 0], crown: [0.72, 0.29, 0], snout: [1.04, 0.07, 0], eyeL: [0.752, 0.178, -0.12], eyeR: [0.752, 0.178, 0.12] });
  }

  function model(mesh, now) {
    const f = flight(now), from = mesh.v.length / 10;
    for (const side of [-1, 1]) wings(mesh, f, side);
    body(mesh, smooth(now.legs));
    /* banking in the soar; the body lifts on each downstroke */
    const bank = (now.bank_deg ?? 13 + 5 * Math.sin((now.clock_s ?? 0) * 0.45)) * (f.flapping ? 0.4 : 1) * RAD;
    const rise = f.flapping ? -0.0022 * (f.elevation - DIHEDRAL_deg) : 0;
    const c = Math.cos(bank), s = Math.sin(bank), v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      for (const k of [i + 1, i + 4]) { const y = v[k], z = v[k + 1]; v[k] = y * c - z * s; v[k + 1] = y * s + z * c; }
      v[i + 1] += rise;
    }
    return mesh;
  }

  C.eagle = { LENGTH_m, SPAN_m, TAIL_m, SOAR_s, FLAPS, BEAT_Hz, STILL, VIEW, beat, rest, advance, flight, wing, model };
  if (!C.AtelierCreature) return;

  class CreatureEagle extends C.AtelierCreature {
    get animal() { return 'Bald eagle'; }
    get action() { return 'Call it in'; }
    get helmetFit() { return { r: 1.4, at: [.15, 0], neck: [-1, -.2], collar: 40 }; }
    get view() { return VIEW; }

    reset() { this.air = rest(); }
    pose() { this.air = { ...STILL }; }
    get busy() { return this.air.legs > 0 || this.air.deep > 1 && this.air.mode === 'flap'; }
    step(dt_s, held) { this.air = advance(this.air, dt_s, held); }
    build(mesh) { model(mesh, this.air); return {}; }

    describe() {
      if (this.air.mode === 'flap') return `Bald eagle flapping, ${BEAT_Hz} beats a second (a golden eagle's measured rate).`;
      if (this.air.legs > 0.5) return 'Bald eagle gliding with its legs swung down, as for a catch.';
      return 'Bald eagle soaring on flat wings, fingertips spread.';
    }
  }
  C.AtelierCreature.define('creature-eagle', CreatureEagle);
})();
