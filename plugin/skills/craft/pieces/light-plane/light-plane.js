/* <light-plane>: a Cessna 172R in flight, moved by its control surfaces.
   Needs atelier.js, then creature-geom.js, machine-geom.js, vehicle-geom.js and creature-base.js from
   ../../../creatures/assets/.
   Shape: Figure 1-1 of the 172R handbook, side view levelled, read in pixels (estimated, not measured):
   https://kerrville.cap.gov/media/cms/Cessna_172R_POH_712F3D6CCB3C7.pdf. Surface ranges: type certificate data
   sheet, https://www.caa.co.uk/Documents/Download/3934/ca692457-336e-4190-840e-cd26cf498935/3660. Turn sequence:
   FAA-H-8083-3C chapter 3,
   https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/airplane_handbook/04_afh_ch3.pdf.
   Deflections used, roll rate, rates of the surfaces and flaps, the camera and the air are design values.
   Units are metres. x forward, y up, z to the right wing; the origin is at hub height on the centreline, at the
   leading edge of the straight part of the wing. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, norm, cross, dot, len } = C.v;
  const RAD = Math.PI / 180, TAU = Math.PI * 2, G = 9.81, DARK = 8, INK = 11, ACCENT = 4;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const toward = (from, to, most) => from + clamp(to - from, -most, most);
  /* y at x along a polyline [[x, y], ...], x rising */
  const keyed = (keys, x) => {
    let i = 1;
    while (i < keys.length - 1 && keys[i][0] < x) i++;
    const [a, va] = keys[i - 1], [b, vb] = keys[i];
    return lerp(va, vb, clamp((x - a) / (b - a), 0, 1));
  };
  const join = (to, ...from) => { for (const part of from) C.append(to, part); return to; };

  /* ---- flight ---- */

  const SPEED_ms = 122 * 0.514444, BANK_deg = 18.5, HOLD_s = 7, REST_s = 4;
  /* data sheet; positive is trailing edge up for ailerons and elevator, down for flaps, right for the rudder */
  const RANGE = { aileron: [-15, 20], elevator: [-23, 28], rudder: [-16.17, 16.17], flaps: [0, 30] };
  /* drawn near full travel, far more than the research's design values (6 up, 5 down, 5 rudder, 3 elevator), so
     the surfaces read at this size; still inside RANGE */
  const ROLL = { up: 18, down: 13, rudder: 14 }, HOLD = { aileron: 3, rudder: 6, elevator: 10 };
  const ROLL_dps = 6, AIL_dps = ROLL_dps / ((ROLL.up + ROLL.down) / 2), LAG_s = 0.35;
  /* in a shallow bank the aircraft rights itself a little; the held aileron is what stops it */
  const RIGHTING = AIL_dps * HOLD.aileron / BANK_deg;
  const RUDDER_YAW = 0.3, ADVERSE_YAW = RUDDER_YAW * ROLL.rudder / ((ROLL.up + ROLL.down) / 2);
  const SERVO_dps = 40, FLAP_dps = 6, GUST_deg = 2, GUST_Hz = 0.4, FOLLOW_s = 4;
  const STILL_FLAPS_deg = 20;

  const turnRate_dps = (bank_deg, speed_ms = SPEED_ms) => G * Math.tan(bank_deg * RAD) / speed_ms / RAD;
  /* how fast the nose yaws off the flight path: the rudder against the drag of the deflected ailerons */
  const slipRate_dps = (c) => RUDDER_YAW * c.rudder_deg - ADVERSE_YAW * (c.ail_right_deg - c.ail_left_deg) / 2;

  function flapsOf(value) {
    const n = value === '' ? NaN : Number(value);
    if (!(n >= RANGE.flaps[0] && n <= RANGE.flaps[1])) throw new RangeError(`<light-plane> flaps: "${value}" is not a number of degrees from 0 to 30`);
    return n;
  }

  const rest = (flaps_deg = 0) => ({
    mode: 'cruise', t_s: 0, clock_s: 0, wait_s: 0, bank_deg: 0, roll_dps: 0, heading_deg: 0, slip_deg: 0, camera_deg: 0, pitch_deg: 0,
    ail_left_deg: 0, ail_right_deg: 0, rudder_deg: 0, elevator_deg: 0, flaps_deg,
  });
  const still = (flaps) => ({ ...rest(flaps ?? STILL_FLAPS_deg), still: true });

  /* what the pilot asks of the surfaces in each phase of a left turn, and in the light air between turns */
  function pilot(s) {
    const bank = Math.abs(s.bank_deg);
    if (s.mode === 'roll-in') return { left: ROLL.up, right: -ROLL.down, rudder: -ROLL.rudder, elevator: Math.min(HOLD.elevator, 2 + 0.5 * bank) };
    if (s.mode === 'hold') {
      const into = clamp(HOLD.aileron + 1.2 * (BANK_deg - bank), -9, 9);
      return { left: into, right: -into, rudder: -HOLD.rudder, elevator: HOLD.elevator };
    }
    if (s.mode === 'roll-out') return { left: -ROLL.down, right: ROLL.up, rudder: ROLL.rudder, elevator: Math.min(HOLD.elevator, 0.55 * bank) };
    const w = TAU * GUST_Hz, target = GUST_deg * Math.sin(w * s.clock_s), rate = GUST_deg * w * Math.cos(w * s.clock_s);
    const right = clamp((rate + RIGHTING * s.bank_deg + 2 * (target - s.bank_deg)) / AIL_dps, -13, 13);
    return { left: -right, right, rudder: right * ADVERSE_YAW / RUDDER_YAW, elevator: 0.8 * Math.sin(1.7 * s.clock_s) };
  }

  function advance(now, dt_s, held, flaps_deg = 0) {
    const s = { ...now, still: false, clock_s: now.clock_s + dt_s, t_s: now.t_s + dt_s, wait_s: Math.max(0, now.wait_s - dt_s) };
    const bank = Math.abs(s.bank_deg), lead = Math.abs(s.roll_dps) * 0.55;
    const enter = (mode) => { s.mode = mode; s.t_s = 0; };
    if (s.mode === 'cruise' && held && !s.wait_s) enter('roll-in');
    else if (s.mode === 'roll-in' && (bank >= BANK_deg - lead || s.t_s > 8)) enter('hold');
    else if (s.mode === 'hold' && s.t_s >= HOLD_s) enter('roll-out');
    else if (s.mode === 'roll-out' && (bank <= lead + 0.3 || s.t_s > 8)) { enter('cruise'); s.wait_s = REST_s; }

    const want = pilot(s), servo = SERVO_dps * dt_s;
    s.ail_left_deg = toward(s.ail_left_deg, want.left, servo);
    s.ail_right_deg = toward(s.ail_right_deg, want.right, servo);
    s.rudder_deg = toward(s.rudder_deg, want.rudder, servo);
    s.elevator_deg = toward(s.elevator_deg, want.elevator, servo);
    s.flaps_deg = toward(s.flaps_deg, flaps_deg, FLAP_dps * dt_s);

    const roll = AIL_dps * (s.ail_right_deg - s.ail_left_deg) / 2 - RIGHTING * s.bank_deg;
    s.roll_dps += (roll - s.roll_dps) * Math.min(1, dt_s / LAG_s);
    s.bank_deg += s.roll_dps * dt_s;
    s.pitch_deg += (0.15 * s.elevator_deg - s.pitch_deg) * Math.min(1, dt_s);
    s.heading_deg += turnRate_dps(s.bank_deg) * dt_s;
    s.slip_deg += (slipRate_dps(s) - s.slip_deg / 0.6) * dt_s;
    s.camera_deg += (s.heading_deg - s.camera_deg) * Math.min(1, dt_s / FOLLOW_s);
    return s;
  }

  /* ---- view and light ---- */

  /* one framing that holds the aircraft and its air from every side, so turning it never zooms or crops */
  const VIEW = { yaw: 136, pitch: 13, at: [-1.2, 0.62, 0], span: [11.5, 6.2], radius: 8, ground: false };
  const SIDES = ['right', 'front right', 'front', 'front left', 'left', 'rear left', 'rear', 'rear right'];
  const wrap = (deg) => ((deg + 180) % 360 + 360) % 360 - 180;
  const viewedFrom = (turn_deg) => SIDES[Math.round((((VIEW.yaw + turn_deg) % 360 + 360) % 360) / 45) % 8];
  /* a drag across the whole picture is one full turn; rightwards brings the near side round to the right */
  const draggedTo = (turn_deg, dx_px, width_px) => wrap(turn_deg - dx_px / width_px * 360);
  /* the camera's screen axes at a turn, and the runtime's light at its default --creature-light of -38 degrees,
     which goes round with the camera */
  function eyeAt(turn_deg) {
    const yaw = (VIEW.yaw + turn_deg) * RAD, pitch = VIEW.pitch * RAD, az = -38 * RAD, el = 48 * RAD;
    const to = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const light = norm(add(add(scale(right, Math.sin(az) * Math.cos(el)), [0, Math.sin(el), 0]), scale(to, Math.cos(az) * Math.cos(el))));
    return { toward: to, right, up: cross(to, right), light };
  }
  /* marks a metal vertex for the band of bare paper: `w` from 0 to 1, where 1 lays no stroke */
  const lit = (mesh, i, w) => { if (w > 0) (mesh.lit ??= []).push([i, Math.min(1, w)]); };
  /* what depends on the side it is seen from: the marked normals bend toward that view's light, mirrored so both
     sides of the aircraft have the band, and the glass is mapped in the plane of the picture, straight strokes */
  function faced(mesh, turn_deg) {
    const out = { v: mesh.v.slice(), i: mesh.i }, v = out.v, { right, up, light } = eyeAt(turn_deg);
    for (const [i, w] of mesh.lit ?? []) {
      const l = [light[0], light[1], (v[i + 2] < 0 ? -1 : 1) * Math.abs(light[2])];
      const n = norm([0, 1, 2].map((k) => lerp(v[i + 3 + k], l[k], w)));
      v[i + 3] = n[0]; v[i + 4] = n[1]; v[i + 5] = n[2];
    }
    for (const [i, centre] of mesh.planar ?? []) {
      const d = [v[i] - centre[0], v[i + 1] - centre[1], v[i + 2] - centre[2]];
      v[i + 6] = dot(d, right); v[i + 7] = dot(d, up);
    }
    return out;
  }
  /* join() that keeps the marks, moved on by where each part lands */
  function gather(meshes) {
    const out = C.createMesh();
    out.lit = []; out.planar = [];
    for (const mesh of meshes) {
      const at = out.v.length;
      for (const key of ['lit', 'planar']) for (const [i, x] of mesh[key] ?? []) out[key].push([i + at, x]);
      C.append(out, mesh);
    }
    return out;
  }

  /* ---- aerofoils ---- */

  /* a skin over rows[i][j] = { p, n, u, v } */
  function skin(mesh, rows, material, w) {
    const base = mesh.v.length / 10, cols = rows[0].length;
    for (const row of rows) for (const { p, n, u, v } of row) mesh.v.push(...p, ...n, u, v, w, material);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols - 1; j++) {
      const a = base + i * cols + j, b = a + cols;
      mesh.i.push(a, b, b + 1, a, b + 1, a + 1);
    }
    return mesh;
  }

  /* share `x` along a rib = { le, te, thick (share of chord), camber }: the point on the skin above (`side` 1),
     below (-1) or the camber line (0), `lift` proud of it. NACA four-digit thickness, trailing edge closed. */
  function onRib(rib, x, up, side, lift = 0.006) {
    const chord = sub(rib.te, rib.le), c = len(chord);
    const half = 5 * (rib.thick ?? 0.1) * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    return add(add(rib.le, scale(chord, x)), scale(up, (4 * (rib.camber ?? 0) * x * (1 - x) + side * half) * c + side * lift));
  }
  const ribAt = (a, b, t) => ({ le: add(a.le, scale(sub(b.le, a.le), t)), te: add(a.te, scale(sub(b.te, a.te), t)), thick: lerp(a.thick, b.thick, t), camber: a.camber, from: lerp(a.from ?? 0, b.from ?? 0, t), to: lerp(a.to ?? 1, b.to ?? 1, t) });

  /* an aerofoil from rib to rib, each rib keeping the shares `from`..`to` of its chord, so a hinge line can lie at
     any angle. Away from the nose of the section each panel takes one flat normal, so a wing seen nearly edge-on
     keeps one light tint and a deflected surface changes tone as a whole. */
  function aerofoil(mesh, ribs, up, material = C.METAL) {
    const POINTS = 8;
    const share = (rib, k) => lerp(rib.from ?? 0, rib.to ?? 1, (1 - Math.cos(Math.PI * k / POINTS)) / 2);
    let run = 0;
    for (let i = 0; i < ribs.length - 1; i++) {
      const pair = [ribs[i], ribs[i + 1]], [a, b] = pair, long = len(sub(b.le, a.le)), us = [run, run + long];
      run += long;
      let flat = norm(cross(sub(a.te, a.le), sub(add(b.le, b.te), add(a.le, a.te))));
      if (dot(flat, up) < 0) flat = scale(flat, -1);
      const ahead = norm(sub(a.le, a.te));
      for (const side of [1, -1]) {
        skin(mesh, pair.map((rib, r) => Array.from({ length: POINTS + 1 }, (_, k) => {
          const x = share(rib, k), nose = clamp(1 - x / 0.08, 0, 1);
          return { p: onRib(rib, x, up, side, 0), n: norm(add(scale(flat, side * (1 - nose)), scale(ahead, nose))), u: us[r], v: x * len(sub(rib.te, rib.le)) * 0.6 };
        })), material, 1);
      }
      /* the hinge face of a surface, or the back of the fixed part */
      for (const [k, way] of [[0, 1], [POINTS, -1]]) {
        if (pair.every((rib) => len(sub(onRib(rib, share(rib, k), up, 1, 0), onRib(rib, share(rib, k), up, -1, 0))) < 1e-4)) continue;
        skin(mesh, pair.map((rib, r) => [1, -1].map((side) => ({ p: onRib(rib, share(rib, k), up, side, 0), n: scale(ahead, way), u: us[r], v: side * 0.05 }))), material, 0.1);
      }
    }
    for (const [rib, way] of [[ribs[0], -1], [ribs.at(-1), 1]]) {
      const n = scale(norm(sub(ribs.at(-1).le, ribs[0].le)), way);
      skin(mesh, [1, -1].map((side) => Array.from({ length: POINTS + 1 }, (_, k) => ({ p: onRib(rib, share(rib, k), up, side, 0), n, u: share(rib, k), v: side * 0.05 }))), material, 0.1);
    }
    return mesh;
  }

  /* a ruled line: a four-sided tube with no caps. C.bar costs three times the vertices, and there are thousands of
     these; ink takes no light, so its faces need no normals of their own */
  function ink(mesh, points, r = 0.009) {
    for (let i = 1; i < points.length; i++) {
      const p = points[i - 1], d = sub(points[i], p);
      if (len(d) < 1e-4) continue;
      const t = norm(d), a = scale(norm(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), r * 1.4), b = scale(norm(cross(t, a)), r * 1.4);
      const base = mesh.v.length / 10;
      for (const end of [p, points[i]]) for (const o of [a, b, scale(a, -1), scale(b, -1)]) mesh.v.push(...add(end, o), 0, 1, 0, 0, 0, r, INK);
      for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; mesh.i.push(base + k, base + n, base + 4 + n, base + k, base + 4 + n, base + 4 + k); }
    }
    return mesh;
  }
  /* a line along the chord, over both skins */
  const chordLine = (mesh, rib, up, from, to, r = 0.006) => {
    for (const side of [1, -1]) ink(mesh, Array.from({ length: 4 }, (_, k) => onRib(rib, lerp(from, to, k / 3), up, side)), r);
  };
  function mirrored(mesh) {
    const out = { v: mesh.v.slice(), i: [] };
    for (let k = 0; k < out.v.length; k += 10) { out.v[k + 2] = -out.v[k + 2]; out.v[k + 5] = -out.v[k + 5]; }
    for (let k = 0; k < mesh.i.length; k += 3) out.i.push(mesh.i[k], mesh.i[k + 2], mesh.i[k + 1]);
    return out;
  }
  const both = (right) => join(right, mirrored(right));

  /* ---- wing ---- */

  const UP = [0, 1, 0];
  const rib = (z, lx, ly, tx, ty) => ({ le: [lx, ly, z], te: [tx, ty, z], thick: 0.12, camber: 0.02 });
  const W0 = rib(0, 0, 0.73, -1.61, 0.69), W1 = rib(0.52, 0, 0.73, -1.61, 0.69), W2 = rib(2.55, 0, 0.79, -1.61, 0.75);
  const W3 = rib(5.28, -0.13, 0.87, -1.25, 0.84), W4 = rib(5.49, -0.45, 0.87, -1.25, 0.84);
  /* shares of the chord at which each hinge lies: the flap's is straight at x -1.28, the aileron's runs from
     -1.35 inboard to -1.00 outboard */
  const FLAP_AT = 1.28 / 1.61, AIL_IN = 1.35 / 1.61, AIL_OUT = (1.00 - 0.13) / (1.25 - 0.13);
  const FLAP = [{ ...W1, from: FLAP_AT }, { ...W2, from: FLAP_AT }], AILERON = [{ ...W2, from: AIL_IN }, { ...W3, from: AIL_OUT }];

  function wingRight() {
    const mesh = C.createMesh();
    aerofoil(mesh, [W0, W1], UP);
    aerofoil(mesh, [{ ...W1, to: FLAP_AT }, { ...W2, to: FLAP_AT }], UP);
    aerofoil(mesh, [{ ...W2, to: AIL_IN }, { ...W3, to: AIL_OUT }], UP);
    aerofoil(mesh, [W3, W4], UP);
    /* skin joints, unevenly spaced, and the spar's line of rivets */
    for (const [a, b, to_a, to_b, n, seed] of [[W1, W2, FLAP_AT, FLAP_AT, 3, 5], [W2, W3, AIL_IN, AIL_OUT, 4, 11]]) {
      for (const t of C.row(n, { seed, jitter: 0.6 })) chordLine(mesh, ribAt(a, b, t), UP, 0.09, lerp(to_a, to_b, t), 0.004);
      ink(mesh, [onRib(a, 0.3, UP, 1), onRib(b, 0.3, UP, 1)], 0.004);
    }
    for (const [a, s] of [[W1, FLAP_AT], [W2, AIL_IN], [W3, AIL_OUT]]) chordLine(mesh, a, UP, 0, s, 0.007);
    ink(mesh, [onRib(W1, FLAP_AT, UP, 1), onRib(W2, FLAP_AT, UP, 1)]);
    ink(mesh, [onRib(W2, AIL_IN, UP, 1), onRib(W3, AIL_OUT, UP, 1)]);
    return mesh;
  }

  /* a surface: its wedge, its two ends and its corrugations, turned `deg` about the hinge line. `way` is the sign
     of the turn about the line from its first rib to its last */
  function surface(ribs, up, deg, way, lines) {
    const mesh = aerofoil(C.createMesh(), ribs, up);
    const [a, b] = [ribs[0], ribs.at(-1)];
    for (const end of [a, b]) chordLine(mesh, end, up, end.from ?? 0, 1, 0.009);
    if (lines) for (const t of C.row(lines, { jitter: 0.2, seed: lines })) {
      const r = ribAt(a, b, t);
      chordLine(mesh, r, up, r.from + 0.02, 0.97, 0.0045);
    }
    for (const side of [1, -1]) ink(mesh, [onRib(a, a.from ?? 0, up, side), onRib(b, b.from ?? 0, up, side)], 0.009);
    const hinge = onRib(a, a.from ?? 0, up, 0, 0);
    return C.turn(mesh, hinge, sub(onRib(b, b.from ?? 0, up, 0, 0), hinge), way * deg);
  }

  /* ---- tail ---- */

  const tail = (z, lx, tx) => ({ le: [lx, 0.26, z], te: [tx, 0.26, z], thick: 0.09 });
  const HINGE_x = -5.13;
  const elevTE = (z) => keyed([[0.06, -5.135], [0.23, -5.64], [1.62, -5.45], [1.72, -5.33]], z);
  /* the fixed tailplane, per side; beyond z 1.52 the elevator's horn balance takes the corner */
  const STAB = [[0, -4.38, HINGE_x], [0.15, -4.41, HINGE_x], [1.52, -4.675, HINGE_x], [1.53, -4.68, -4.93], [1.6, -4.69, -4.93], [1.72, -4.84, -4.93]];
  const ELEVATOR = [0.06, 0.23, 0.8, 1.52].map((z) => tail(z, HINGE_x, elevTE(z)));
  const HORN = [1.53, 1.62, 1.72].map((z) => tail(z, -4.93, elevTE(z)));

  const FIN_UP = [0, 0, 1];
  const fin = (y, lx, tx) => ({ le: [lx, y, 0], te: [tx, y, 0], thick: 0.08 });
  const rudderHinge = (y) => -5.21 - (y - 0.37) * 0.61 / 1.32;
  const RUDDER = [fin(0.37, -5.21, -5.63), fin(1.69, -5.82, -6.06)];
  RUDDER[0].te[1] = 0.23; /* the foot of the trailing edge hangs below the hinge's */
  const RUDDER_HORN = [fin(1.695, -5.66, -6.06), fin(1.805, -5.66, -5.98)];
  const FIN = [[0.3, -4.14], [0.9, -4.65], [1.67, -5.31]].map(([y, x]) => fin(y, x, rudderHinge(y)));

  function empennage() {
    const flat = C.createMesh(), fins = C.createMesh();
    for (let i = 1; i < STAB.length; i++) {
      const [z0, l0, t0] = STAB[i - 1], [z1, l1, t1] = STAB[i];
      if (z1 - z0 > 0.02) aerofoil(flat, [tail(z0, l0, t0), tail(z1, l1, t1)], UP);
    }
    ink(flat, [onRib(tail(0.15, -4.41, HINGE_x), 1, UP, 1), onRib(tail(1.52, -4.675, HINGE_x), 1, UP, 1)]);
    for (const t of [0.34, 0.71]) chordLine(flat, tail(lerp(0.15, 1.52, t), lerp(-4.41, -4.675, t), HINGE_x), UP, 0.1, 1, 0.004);
    both(flat);
    aerofoil(fins, FIN, FIN_UP);
    aerofoil(fins, [fin(1.67, -5.31, -5.82), fin(1.81, -5.47, -5.66)], FIN_UP);
    /* the dorsal fillet, a thin plate from the spine to the fin */
    C.prism(fins, [[-2.49, 0.41], [-3.4, 0.55], [-4.3, 0.74], [-4.65, 0.9], [-4.9, 0.43]], 0.035);
    for (const z of [0.02, -0.02]) ink(fins, [[-2.49, 0.44, z], [-3.4, 0.56, z], [-4.3, 0.75, z], [-4.65, 0.91, z]], 0.007);
    for (const t of [0.3, 0.62]) chordLine(fins, ribAt(FIN[1], FIN[2], t), FIN_UP, 0.1, 0.98, 0.004);
    for (const z of [0.05, -0.05]) ink(fins, [[-5.21, 0.37, z], [-5.82, 1.69, z * 0.8]]);
    /* beacon, tail light and the two navigation aerials on the fin */
    C.lathe(fins, [[0.07, 1.79, 1], [0.062, 1.835], [0.035, 1.862], [0, 1.87]], { at: [-5.54, 0, 0], segments: 14, material: ACCENT });
    C.lathe(fins, [[0, -0.04], [0.035, 0], [0, 0.04]], { axis: 'x', at: [-5.72, 0.27, 0], segments: 8 });
    for (const z of [1, -1]) C.bar(fins, [-5.42, 1.62, z * 0.03], [-5.78, 1.86, z * 0.34], 0.008, INK);
    /* bare paper behind the leading edge, the strokes closing up toward the rudder */
    for (let i = 0; i < fins.v.length; i += 10) {
      if (fins.v[i + 9] !== C.METAL) continue;
      const y = fins.v[i + 1], le = keyed([[0.3, -4.14], [0.9, -4.65], [1.67, -5.31], [1.81, -5.47]], y);
      lit(fins, i, 1.4 - 2 * (le - fins.v[i]) / Math.max(0.2, le - rudderHinge(y)));
    }
    return { tail: flat, fin: fins };
  }

  /* ---- surfaces ---- */

  const AXIS_z = [0, 0, 1];
  function surfaces(c) {
    const flap = surface(FLAP, UP, c.flaps_deg, 1, 20);
    const aileron = (deg) => surface(AILERON, UP, deg, -1, 26);
    const elevator = surface(ELEVATOR, UP, c.elevator_deg, -1, 14);
    join(elevator, C.turn(surface(HORN, UP, 0, 1, 0), [HINGE_x, 0.26, 0], AXIS_z, -c.elevator_deg));
    /* the trim tab, on the right elevator only */
    const tab = C.createMesh(), on = (z, x) => [x, 0.268 + 0.045 * clamp((x - elevTE(z)) / 0.5, 0, 1), z];
    ink(tab, [on(0.34, -5.4), on(1.19, -5.47), on(1.19, elevTE(1.19)), on(0.34, elevTE(0.34)), on(0.34, -5.4)], 0.007);
    C.turn(tab, [HINGE_x, 0.26, 0], AXIS_z, -c.elevator_deg);
    const rudder = join(surface(RUDDER, FIN_UP, 0, 1, 10), surface(RUDDER_HORN, FIN_UP, 0, 1, 0));
    C.turn(rudder, RUDDER[0].le, sub(RUDDER[1].le, RUDDER[0].le), c.rudder_deg);
    /* the left side is the right side mirrored, which keeps trailing edge up as up */
    const left = mirrored(elevator);
    return {
      flap_left: mirrored(flap), flap_right: flap, aileron_left: mirrored(aileron(c.ail_left_deg)), aileron_right: aileron(c.ail_right_deg),
      elevator: join(elevator, tab, left), rudder,
    };
  }

  /* ---- fuselage ---- */

  /* x, top, bottom, half-width: the research's table, plus the dome of the cowl's nose (a design value) */
  const ROWS = [[-5.7, 0.29, 0.22, 0.015], [-5.16, 0.40, 0.08, 0.08], [-4.42, 0.43, -0.04, 0.17], [-3.65, 0.44, -0.19, 0.25], [-2.88, 0.44, -0.30, 0.33], [-2.17, 0.44, -0.39, 0.43],
    [-1.71, 0.63, -0.45, 0.50], [-1.00, 0.78, -0.57, 0.55], [0.00, 0.71, -0.65, 0.55], [0.24, 0.58, -0.65, 0.54], [0.62, 0.32, -0.64, 0.52],
    [1.00, 0.27, -0.61, 0.47], [1.25, 0.23, -0.49, 0.45], [1.43, 0.17, -0.30, 0.42], [1.5, 0.155, -0.24, 0.40]];
  /* monotone cubic through the rows (Fritsch and Carlson), so no line of the fuselage kinks or overshoots */
  function smoothed(col) {
    const x = ROWS.map((r) => r[0]), y = ROWS.map((r) => r[col]);
    const d = x.slice(1).map((xi, i) => (y[i + 1] - y[i]) / (xi - x[i]));
    const m = y.map((_, i) => i === 0 ? d[0] : i === y.length - 1 ? d.at(-1) : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
    return (at) => {
      let i = 0;
      while (i < x.length - 2 && x[i + 1] < at) i++;
      const h = x[i + 1] - x[i], t = clamp((at - x[i]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }
  const topAt = smoothed(1), bottomAt = smoothed(2), widthAt = smoothed(3);
  /* near-square at cowl and cabin, an oval tail cone */
  const section = (x) => {
    const top = topAt(x), bottom = bottomAt(x);
    return { yc: (top + bottom) / 2, ry: (top - bottom) / 2, hw: widthAt(x), n: lerp(2.5, 4, clamp((x + 2.2) / 1.2, 0, 1)) };
  };
  /* the point of the skin seen side-on at (x, y), on the `side` (1 right, -1 left), `lift` proud of it */
  function onSkin(x, y, side, lift = 0.012) {
    const { yc, ry, hw, n } = section(x), t = clamp((y - yc) / ry, -1, 1), b = hw * Math.max(0, 1 - Math.abs(t) ** n) ** (1 / n);
    const dy = t * ry, r = Math.hypot(dy, b) || 1, k = 1 + lift / r;
    const gy = Math.sign(t) * Math.abs(t) ** (n - 1) / ry, gz = (b / hw) ** (n - 1) / hw, g = Math.hypot(gy, gz) || 1;
    return { p: [x, yc + dy * k, side * b * k], n: [0, gy / g, side * gz / g] };
  }

  /* tips the normals of a metal part toward the sky, which leaves the band of bare paper along its upper side */
  function polish(mesh, by) {
    for (let i = 0; i < mesh.v.length; i += 10) {
      const n = norm([mesh.v[i + 3], mesh.v[i + 4] + by, mesh.v[i + 5]]);
      mesh.v[i + 3] = n[0]; mesh.v[i + 4] = n[1]; mesh.v[i + 5] = n[2];
    }
    return mesh;
  }

  /* glass in one piece, wrapped round the section over the top from the lower edge of one side to the other:
     the windscreen, and the rear window. `low` is that edge as [x, y]; `rake` tips the normals along x */
  const SCREEN_LOW = [[-0.16, 0.57], [-0.07, 0.23], [0.17, 0.21], [0.44, 0.22], [0.56, 0.23]];
  const REAR_LOW = [[-2.17, 0.41], [-1.98, 0.35], [-1.76, 0.44]];
  function wrapped(low, rake, centre, half) {
    const mesh = C.createMesh(), ALONG = 16, ROUND = 16, edges = [[], []], [x0, x1] = [low[0][0], low.at(-1)[0]];
    const rows = Array.from({ length: ALONG + 1 }, (_, i) => {
      const x = lerp(x0, x1 - 0.005, i / ALONG), { yc, ry, hw, n } = section(x), t = clamp((keyed(low, x) - yc) / ry, -1, 0.999);
      const from = Math.acos(-Math.sign(t) * Math.abs(t) ** (n / 2));
      return Array.from({ length: ROUND + 1 }, (_, j) => {
        const a = lerp(from, TAU - from, j / ROUND), c = Math.cos(a), sn = Math.sin(a);
        const dy = -ry * Math.sign(c) * Math.abs(c) ** (2 / n), dz = hw * Math.sign(sn) * Math.abs(sn) ** (2 / n), r = Math.hypot(dy, dz) || 1;
        const normal = norm([rake(i / ALONG), Math.sign(dy) * Math.abs(dy / ry) ** (n - 1) / ry, Math.sign(dz) * Math.abs(dz / hw) ** (n - 1) / hw]);
        const point = [x, yc + dy * (1 + 0.034 / r), dz * (1 + 0.034 / r)]; /* proud enough that the chords of the hull never poke through */
        if (j === 0 || j === ROUND) edges[j ? 1 : 0].push(point);
        return { p: point, n: normal, u: 0, v: 0 };
      });
    });
    skin(mesh, rows, C.GLASS, half); /* one piece: the drawing has no centre post */
    mesh.planar = Array.from({ length: mesh.v.length / 10 }, (_, k) => [k * 10, centre]);
    for (const edge of [...edges, rows[0].map((q) => q.p), rows.at(-1).map((q) => q.p)]) ink(mesh, edge, 0.012);
    return mesh;
  }
  function windscreen() {
    const mesh = wrapped(SCREEN_LOW, (f) => 0.5 * f, [0.22, 0.5, -0.3], 0.36);
    /* the dark of the cabin along the foot of the glass, under the instrument coaming */
    for (const side of [1, -1]) {
      skin(mesh, Array.from({ length: 11 }, (_, i) => {
        const x = lerp(-0.06, 0.48, i / 10), low = keyed(SCREEN_LOW, x), high = 0.025 + 0.03 * Math.sin(Math.PI * (0.1 + 0.8 * i / 10));
        return [0.01, high].map((rise) => { const q = onSkin(x, Math.min(low + rise, topAt(x) - 0.01), side, 0.042); return { p: q.p, n: q.n, u: x, v: rise }; });
      }), DARK, 0.1);
    }
    return mesh;
  }

  const rearWindow = () => wrapped(REAR_LOW, () => -0.35, [-1.96, 0.5, 0], 0.3);

  const NOSE_x = 1.5;
  /* the inlet on the right of the spinner as [z, y], read off the handbook's front view; concave round the spinner */
  const INLET = [[0.16, 0.065], [0.21, 0.085], [0.29, 0.072], [0.355, 0.025], [0.36, -0.01], [0.31, -0.065], [0.21, -0.08], [0.16, -0.07], [0.175, 0]];
  const INLET_DEPTH_m = 0.15;
  /* the flat face of the cowl, laid in bands so the two inlets are left open, with their walls and floors behind */
  function nose() {
    const mesh = C.createMesh(), { yc, ry, hw, n } = section(NOSE_x);
    const half = (y) => hw * Math.max(0, 1 - Math.abs((y - yc) / ry) ** n) ** (1 / n);
    const spanAt = (y) => {
      const at = INLET.flatMap((p, i) => {
        const q = INLET[(i + 1) % INLET.length], t = (y - p[1]) / (q[1] - p[1]);
        return t >= -1e-9 && t <= 1 + 1e-9 ? [lerp(p[0], q[0], t)] : [];
      });
      return [Math.min(...at), Math.max(...at)];
    };
    const low = Math.min(...INLET.map((p) => p[1])), high = Math.max(...INLET.map((p) => p[1]));
    const ys = [...new Set([...Array.from({ length: 17 }, (_, i) => yc - ry * Math.cos(Math.PI * i / 16)), ...INLET.map((p) => p[1])])].sort((a, b) => a - b);
    const band = (y0, y1, a0, b0, a1, b1) => skin(mesh, [[y0, a0, b0], [y1, a1, b1]].map(([y, a, b]) => [a, b].map((z) => ({ p: [NOSE_x, y, z], n: [1, 0, 0], u: z, v: y }))), C.METAL, hw);
    for (let i = 1; i < ys.length; i++) {
      const [y0, y1] = [ys[i - 1], ys[i]];
      if (y0 < low - 1e-9 || y1 > high + 1e-9) { band(y0, y1, -half(y0), half(y0), -half(y1), half(y1)); continue; }
      const [in0, out0] = spanAt(y0), [in1, out1] = spanAt(y1);
      band(y0, y1, -half(y0), -out0, -half(y1), -out1);
      band(y0, y1, -in0, in0, -in1, in1);
      band(y0, y1, out0, half(y0), out1, half(y1));
    }
    const deep = NOSE_x - INLET_DEPTH_m, middle = [0.26, 0];
    for (const side of [1, -1]) {
      INLET.forEach((a, i) => {
        const b = INLET[(i + 1) % INLET.length], into = norm([0, a[0] - b[0], side * (b[1] - a[1])]);
        const facing = into[1] * (middle[1] - a[1]) + into[2] * side * (middle[0] - a[0]) < 0 ? scale(into, -1) : into;
        skin(mesh, [a, b].map(([z, y]) => [NOSE_x, deep].map((x) => ({ p: [x, y, side * z], n: facing, u: x, v: y }))), C.METAL, 0.05);
        skin(mesh, [a, b].map(([z, y]) => [[z, y], middle].map(([fz, fy]) => ({ p: [deep, fy, side * fz], n: [1, 0, 0], u: fz, v: fy }))), DARK, 0.05);
      });
      ink(mesh, [...INLET, INLET[0]].map(([z, y]) => [NOSE_x + 0.004, y, side * z]), 0.009);
    }
    return mesh;
  }

  function hull() {
    const stations = [];
    for (let i = 0; i < ROWS.length - 1; i++) {
      const [a] = ROWS[i], [b] = ROWS[i + 1], steps = Math.max(1, Math.round((b - a) / 0.13));
      for (let k = i ? 1 : 0; k <= steps; k++) stations.push(lerp(a, b, k / steps));
    }
    const mesh = polish(C.loftHull(C.createMesh(), stations.map((x) => {
      const { yc, ry, hw, n } = section(x);
      return {
        x, half: Array.from({ length: 21 }, (_, j) => {
          const a = Math.PI * j / 20, c = Math.cos(a);
          return [yc - ry * Math.sign(c) * Math.abs(c) ** (2 / n), j % 20 ? hw * Math.sin(a) ** (2 / n) : 0];
        }),
      };
    })), 0.45);
    mesh.i.length -= 120; /* loftHull's flat cap on the nose, its last 40 triangles: nose() replaces it */
    for (let i = 0; i < mesh.v.length; i += 10) {
      const { yc, ry } = section(mesh.v[i]), t = (mesh.v[i + 1] - yc) / ry;
      lit(mesh, i, 1.6 * (1 - ((t - 0.55) / 0.42) ** 2)); /* the band of bare paper along the upper side */
      mesh.v[i + 7] += 0.02 * Math.sin(11 * mesh.v[i + 7]); /* no two strokes the same distance apart */
    }
    return mesh;
  }

  /* corners of an outline rounded off, and its sides cut fine enough to follow the skin */
  function rounded(points) {
    const at = (p, q, d) => { const k = d / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; };
    const corner = (p, q) => Math.min(0.2 * Math.hypot(q[0] - p[0], q[1] - p[1]), 0.07);
    return points.flatMap((p, i) => {
      const before = points[(i + points.length - 1) % points.length], next = points[(i + 1) % points.length];
      const a = at(p, before, corner(p, before)), b = at(p, next, corner(p, next)), end = at(next, p, corner(p, next));
      const curve = [0, 0.5, 1].map((t) => [0, 1].map((j) => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * p[j] + t * t * b[j]));
      const steps = Math.min(16, Math.ceil(Math.hypot(end[0] - b[0], end[1] - b[1]) / 0.07));
      return [...curve, ...Array.from({ length: Math.max(0, steps - 1) }, (_, s) => at(b, end, Math.hypot(end[0] - b[0], end[1] - b[1]) * (s + 1) / steps))];
    });
  }
  /* a pane on the skin, given by its side-on outline */
  function patch(mesh, outline, side) {
    const pts = rounded(outline), mid = [0, 1].map((j) => pts.reduce((s, p) => s + p[j], 0) / pts.length);
    const half = Math.max(...[0, 1].flatMap((j) => pts.map((p) => Math.abs(p[j] - mid[j]))));
    const RINGS = 5;
    return skin(mesh, Array.from({ length: RINGS + 1 }, (_, k) => [...pts, pts[0]].map((p) => {
      const x = lerp(mid[0], p[0], k / RINGS), y = lerp(mid[1], p[1], k / RINGS), q = onSkin(x, y, side);
      return { p: q.p, n: q.n, u: x - mid[0], v: y - mid[1] };
    })), C.GLASS, half);
  }
  /* a ruled line on the skin along a side-on path */
  function seam(mesh, path, side, r = 0.009) {
    const fine = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1));
      for (let s = 1; s <= steps; s++) fine.push([lerp(a[0], b[0], s / steps), lerp(a[1], b[1], s / steps)]);
    }
    for (let i = 1; i < fine.length; i++) {
      ink(mesh, [onSkin(...fine[i - 1], side, 0.016).p, onSkin(...fine[i], side, 0.016).p], r);
    }
  }

  const PANES = [
    [[-0.29, 0.56], [-0.99, 0.56], [-1.01, 0.20], [-0.23, 0.20]], /* door */
    [[-1.09, 0.54], [-1.61, 0.53], [-1.77, 0.36], [-1.73, 0.26], [-1.09, 0.21]], /* rear side */
  ];
  const DOOR = [[-0.31, 0.60], [-1.04, 0.60], [-1.04, -0.33], [-0.96, -0.41], [-0.14, -0.46], [-0.31, 0.60]];
  const BAGGAGE = [[-1.67, 0.22], [-2.08, 0.2], [-2.08, -0.32], [-1.67, -0.34], [-1.67, 0.22]];

  function fuselage() {
    const mesh = hull();
    for (const side of [1, -1]) {
      for (const pane of PANES) {
        patch(mesh, pane, side);
        const around = rounded(pane);
        seam(mesh, [...around, around[0]], side, 0.013);
      }
      seam(mesh, DOOR, side);
      seam(mesh, [[-0.86, 0.08], [-0.98, 0.08]], side, 0.018); /* door handle */
      seam(mesh, [[0.62, topAt(0.62)], [0.62, bottomAt(0.62) + 0.03]], side); /* cowl to cabin */
      seam(mesh, [[1.38, -0.08], [1.0, -0.12], [0.64, -0.16]], side, 0.007); /* cowl split */
      seam(mesh, [[1.38, topAt(1.38)], [1.38, bottomAt(1.38)]], side, 0.007);
      seam(mesh, [[-2.4, -0.06], [-4.9, 0.2]], side, 0.004); /* a skin lap down the tail cone */
      for (const x of [-2.6, -3.5, -4.3]) seam(mesh, [[x, topAt(x) - 0.03], [x, bottomAt(x) + 0.03]], side, 0.0035);
    }
    seam(mesh, BAGGAGE, -1);
    /* the intake under the chin: a framed opening with louvres, dark only under its upper lip */
    const chin = (y, z) => [keyed([[-0.49, 1.25], [-0.30, 1.43], [-0.24, 1.5]], y) + 0.015, y, z];
    skin(mesh, [-0.385, -0.36].map((y) => [-0.11, 0, 0.11].map((z) => ({ p: chin(y, z), n: norm([1, -0.9, 0]), u: z, v: y }))), DARK, 0.11);
    ink(mesh, [chin(-0.36, -0.12), chin(-0.36, 0.12), chin(-0.47, 0.11), chin(-0.47, -0.11), chin(-0.36, -0.12)], 0.009);
    for (const y of [-0.42, -0.447]) ink(mesh, [chin(y, -0.1), chin(y, 0.1)], 0.005);
    /* the one exhaust pipe, right side */
    C.spar(mesh, [0.82, -0.56, 0.28], [0.7, -0.73, 0.28], 0.04, 0.04, DARK);
    /* aerials on the roof and spine */
    C.bar(mesh, [-1.0, 0.82, 0], [-1.18, 1.0, 0], 0.006, INK);
    C.bar(mesh, [-2.35, 0.44, 0], [-2.5, 0.68, 0], 0.01, INK);
    return mesh;
  }

  const spinner = () => C.lathe(C.createMesh(), [[0.138, 1.505, 1], [0.135, 1.56], [0.105, 1.7], [0.062, 1.83], [0.022, 1.91], [0, 1.93]], { axis: 'x', segments: 20 });

  /* ---- struts and gear ---- */

  const WHEELS = { main: [-0.85, -0.85, 1.275], nose: [0.801, -1.05, 0] };
  function strutRight() {
    const end = (x, y, z) => ({ le: [x + 0.055, y, z], te: [x - 0.055, y, z], thick: 0.3 });
    return aerofoil(C.createMesh(), [end(-0.08, -0.51, 0.53), end(-0.24, 0.67, 2.45)], norm([0, -1.92, 1.18]));
  }

  function tyre(mesh, at, d, width) {
    const R = d / 2, h = width / 2;
    C.lathe(mesh, [[R * 0.5, -h, 1], [R * 0.85, -h], [R, -h * 0.55], [R, h * 0.55], [R * 0.85, h], [R * 0.5, h, 1]], { axis: 'z', at, material: C.RUBBER, segments: 24 });
    C.lathe(mesh, [[0, -h * 0.6], [R * 0.5, -h * 0.6, 1], [R * 0.5, h * 0.6, 1], [0, h * 0.6]], { axis: 'z', at, segments: 16 });
  }
  /* a wheel fairing: a teardrop through [x, top, bottom, half-width], the tyre showing under it */
  function fairing(mesh, rows, z) {
    const part = C.loftHull(C.createMesh(), rows.map(([x, top, bottom, b]) => ({ x, y: (top + bottom) / 2, ry: (top - bottom) / 2, rz: b })), { rows: 15 });
    for (let i = 2; i < part.v.length; i += 10) part.v[i] += z;
    C.append(mesh, polish(part, 0.5));
  }

  function gearRight() {
    const mesh = C.createMesh(), [x, y, z] = WHEELS.main;
    C.spar(mesh, [-0.95, -0.5, 0.45], [x - 0.02, y + 0.06, z - 0.08], 0.06, 0.035);
    tyre(mesh, WHEELS.main, 0.45, 0.165);
    fairing(mesh, [[-1.38, -0.73, -0.77, 0.012], [-1.24, -0.66, -0.9, 0.08], [-1.02, -0.62, -0.965, 0.115], [-0.76, -0.615, -0.97, 0.125], [-0.57, -0.66, -0.93, 0.1], [-0.48, -0.77, -0.83, 0.025]], z);
    return mesh;
  }
  function gearNose() {
    const mesh = C.createMesh();
    C.spar(mesh, [0.67, -0.56, 0], [0.75, -0.89, 0], 0.045, 0.035);
    C.bar(mesh, [0.66, -0.68, 0], [0.55, -0.8, 0], 0.018); /* torque link */
    C.bar(mesh, [0.55, -0.8, 0], [0.73, -0.9, 0], 0.018);
    tyre(mesh, WHEELS.nose, 0.37, 0.14);
    fairing(mesh, [[0.28, -0.98, -1.02, 0.012], [0.42, -0.91, -1.12, 0.07], [0.62, -0.87, -1.17, 0.1], [0.86, -0.86, -1.18, 0.105], [1.02, -0.91, -1.14, 0.08], [1.09, -1.0, -1.05, 0.02]], 0);
    return mesh;
  }

  let built, airframe, seen;
  function raw() {
    if (built) return built;
    const { tail: flat, fin: fins } = empennage();
    return (built = { fuselage: fuselage(), nose: nose(), windscreen: windscreen(), rearWindow: rearWindow(), spinner: spinner(), wing: both(wingRight()), tail: flat, fin: fins, strut: both(strutRight()), gear: join(both(gearRight()), gearNose()) });
  }
  const parts = (turn_deg = 0) => Object.fromEntries(Object.entries(raw()).map(([name, mesh]) => [name, faced(mesh, turn_deg)]));
  /* everything that does not move, faced once per turn: it changes only while the view is being turned */
  function fixed(turn_deg) {
    airframe ??= gather(Object.values(raw()));
    if (seen?.turn_deg !== turn_deg) seen = { turn_deg, mesh: faced(airframe, turn_deg) };
    return seen.mesh;
  }

  /* ---- propeller ---- */

  const PROP = { rpm: 2400, shown_rps: C.displayRate(2400 / 60, 2, { limit: 6 }), d_m: 1.905 };
  function propeller(t_s) {
    const mesh = C.propeller(C.createMesh(), { at: [1.605, 0, 0], n: 2, d: PROP.d_m, chord: 0.19, rps: PROP.rpm / 60, t_s, limit: 6, root_deg: 26, tip_deg: 16, material: DARK });
    /* one blade's tip is pale, so the way it turns reads */
    for (let i = 0; i < mesh.v.length / 2; i += 10) if (Math.hypot(mesh.v[i + 1], mesh.v[i + 2]) > 0.82) mesh.v[i + 9] = 9;
    return mesh;
  }

  /* ---- the air ---- */

  const AIR_ms = 9; /* far slower than the true 63 m/s, which would strobe */
  /* x of the front, height, out to the side, length; all inside the cylinder the framing holds */
  const STREAKS = [[2.0, 1.55, 2.6, 4.2], [1.2, 0.95, -4.4, 3.4], [0.0, 0.8, 4.8, 3.0], [2.4, -0.95, -2.1, 3.4], [0.6, -1.15, 1.7, 4.4], [-1.4, 1.5, -1.4, 3.0], [-0.6, -0.6, -3.0, 2.6]];
  /* ribbons along the flight path, their width always across the view. Seen end-on they would be stubs that read
     as rain, so they fade out there */
  function air(clock_s, turn_deg) {
    const mesh = C.createMesh(), { toward: to } = eyeAt(turn_deg);
    const head = clamp((Math.abs(to[0]) - 0.8) / 0.17, 0, 1), across = scale(norm(cross([1, 0, 0], to)), 0.035 * (1 - 0.98 * head));
    STREAKS.forEach(([x, y, z, long], k) => {
      const base = mesh.v.length / 10;
      for (let i = 0; i <= 8; i++) {
        const f = i / 8, px = x - f * long, far = lerp(0.9 - 0.8 * Math.sin(Math.PI * (0.05 + 0.9 * f)), 1, head);
        for (const e of [0, 1]) mesh.v.push(...add([px, y, z], scale(across, 2 * e - 1)), ...to, (px + clock_s * AIR_ms) * 0.3 + k * 2.7, e * 0.07 + k, far, C.VAPOUR);
      }
      for (let i = 0; i < 8; i++) { const a = base + 2 * i; mesh.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    });
    return mesh;
  }

  /* ---- a frame ---- */

  const PIVOT = [-0.9, 0, 0];

  /* banked about the aircraft's own axis, then pitched, then swung off the camera's heading. One matrix in one
     pass: three calls of C.turn cost more than the whole rest of a frame */
  function attitude(mesh, bank_deg, pitch_deg, right_deg) {
    const cb = Math.cos(bank_deg * RAD), sb = Math.sin(bank_deg * RAD), cp = Math.cos(pitch_deg * RAD), sp = Math.sin(pitch_deg * RAD);
    const cy = Math.cos(-right_deg * RAD), sy = Math.sin(-right_deg * RAD), v = mesh.v;
    for (let i = 0; i < v.length; i += 10) {
      for (let k = i; k <= i + 3; k += 3) {
        const at = k === i, x = v[k] - (at ? PIVOT[0] : 0), y = v[k + 1], z = v[k + 2];
        const y1 = y * cb - z * sb, z1 = y * sb + z * cb, x2 = x * cp - y1 * sp, y2 = x * sp + y1 * cp;
        v[k] = x2 * cy + z1 * sy + (at ? PIVOT[0] : 0); v[k + 1] = y2; v[k + 2] = z1 * cy - x2 * sy;
      }
    }
    return mesh;
  }

  function scene(state, turn_deg = 0) {
    const moving = join(C.createMesh(), ...Object.values(surfaces(state)), propeller(state.clock_s));
    const mesh = join(C.createMesh(), fixed(turn_deg), moving); /* the big copy once: every append copies what came before */
    attitude(mesh, state.bank_deg, state.pitch_deg, state.heading_deg - state.camera_deg + state.slip_deg);
    return { mesh, ghosts: [air(state.clock_s, turn_deg)], view: VIEW };
  }

  /* ---- words ---- */

  const degrees = (n) => `${Math.round(Math.abs(n))}\u00a0degrees`;
  const RATES = `Propeller ${PROP.rpm}\u00a0rpm, drawn at ${PROP.shown_rps * 60}\u00a0rpm.`;
  const NAMES = { 'roll-in': 'Rolling into a left turn', hold: 'Holding a left turn', 'roll-out': 'Rolling out of a left turn' };
  function describe(state, turn_deg = 0) {
    const side = `Seen from the ${viewedFrom(turn_deg)}.`;
    const flaps = state.flaps_deg < 0.5 ? 'Flaps up.' : `Flaps at ${degrees(state.flaps_deg)}.`;
    if (state.mode === 'cruise') {
      const how = state.still ? 'in level flight, ailerons, rudder and elevator neutral' : 'cruising, wings level within 2\u00a0degrees, small corrections on the controls';
      return `Cessna 172 ${how}. ${side} ${flaps} ${RATES}`;
    }
    const say = (v, plus, minus) => Math.abs(v) < 0.75 ? 'neutral' : v > 0 ? plus : minus;
    const controls = `left aileron ${say(state.ail_left_deg, 'up', 'down')}, right aileron ${say(state.ail_right_deg, 'up', 'down')}, rudder ${say(state.rudder_deg, 'right', 'left')}, elevator ${say(state.elevator_deg, 'up', 'down')}`;
    const bank = Math.round(state.bank_deg) === 0 ? 'wings level' : `bank ${degrees(state.bank_deg)} ${state.bank_deg < 0 ? 'left' : 'right'}`;
    return `${NAMES[state.mode]}: ${bank}; ${controls}. ${side} ${flaps} ${RATES}`;
  }

  C.lightPlane = { viewedFrom, draggedTo, RANGE, PROP, WHEELS, VIEW, parts, surfaces, propeller, rest, still, advance, scene, describe, flapsOf, slipRate_dps, turnRate_dps };
  if (!C.AtelierCreature) return;

  class LightPlane extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'flaps'];
    get animal() { return 'Cessna 172'; }
    get action() { return 'Fly a turn'; }
    get view() { return VIEW; }
    /* degrees, or null when the page gives none */
    get flaps() { const raw = this.getAttribute('flaps'); return raw === null ? null : flapsOf(raw); }
    set flaps(value) { this.setAttribute('flaps', value); }

    reset() { this.flight = rest(this.flaps ?? 0); }
    pose() { this.flight = still(this.flaps); }
    /* a pointer that is dragging, or has dragged and not left, is turning the view and does not fly */
    step(dt_s) {
      this.rested_s = this.hover && !this.press && !this.spent ? this.rested_s + dt_s : 0;
      const fly = this.focused || this.burst_s > 0 || this.rested_s >= DWELL_s;
      this.flight = advance(this.flight, dt_s, fly, this.flaps ?? 0);
    }
    build(mesh) {
      const drawn = scene(this.flight, this.turn);
      C.append(mesh, drawn.mesh);
      return { ghosts: drawn.ghosts };
    }
    describe() { return describe(this.flight, this.turn); }

    markup() {
      super.markup();
      const view = this.appendChild(document.createElement('div'));
      view.className = 'creature__bar light-plane__view';
      view.innerHTML = '<label>Turn <input type="range" min="-180" max="180" step="5"></label><button type="button">Front view</button><span>or drag the picture sideways</span>';
      [this.slider, this.front] = view.querySelectorAll('input, button');
    }

    connectedCallback() {
      super.connectedCallback();
      const signal = this.abort.signal, on = (el, type, fn) => el.addEventListener(type, fn, { signal });
      this.press = null;
      this.spent = false;
      this.rested_s = 0;
      on(this.stage, 'pointerdown', (e) => {
        if (e.button) return;
        this.press = { x: e.clientX, y: e.clientY, turn: this.turn, moved: false };
      });
      on(this.stage, 'pointermove', (e) => {
        const press = this.press;
        if (!press) return;
        const dx = e.clientX - press.x;
        if (!press.moved) {
          if (Math.abs(dx) < SLOP_px || Math.abs(dx) < Math.abs(e.clientY - press.y)) return;
          press.moved = this.spent = true;
          this.stage.setPointerCapture(e.pointerId);
          this.classList.add('light-plane--dragging');
        }
        this.setAttribute('turn', Math.round(draggedTo(press.turn, dx, this.stage.clientWidth)));
      });
      const release = (e) => {
        /* a tap flies, as it did before the picture could be dragged */
        if (e.type === 'pointerup' && e.pointerType === 'touch' && this.press && !this.press.moved) this.burst_s = 0.2;
        this.press = null;
        this.classList.remove('light-plane--dragging');
      };
      on(this.stage, 'pointerup', release);
      on(this.stage, 'pointercancel', release);
      on(this.stage, 'pointerleave', () => { this.spent = false; });
      on(this.slider, 'input', () => this.setAttribute('turn', -this.slider.value));
      on(this.front, 'click', () => this.setAttribute('turn', 0));
      this.showView();
    }

    showView() {
      this.slider.value = -wrap(this.turn);
      this.slider.setAttribute('aria-valuetext', `seen from the ${viewedFrom(this.turn)}`);
    }

    attributeChangedCallback(name, was, value) {
      if (name === 'turn' && this.abort) this.showView();
      if (name === 'flaps' && this.flight) {
        const set = this.flaps ?? 0; /* throws on a bad value, moving or not */
        if (this.motionless) this.pose();
        else if (this.paused) this.flight = { ...this.flight, flaps_deg: set };
      }
      super.attributeChangedCallback(name, was, value);
    }
  }
  /* how long the pointer rests on the picture before it flies: long enough that reaching in to drag does not */
  const DWELL_s = 0.4, SLOP_px = 4;
  const style = document.createElement('style');
  style.textContent = `
    light-plane .creature__stage { cursor: grab; touch-action: pan-y; user-select: none; }
    light-plane.light-plane--dragging .creature__stage { cursor: grabbing; }
    .light-plane__view { margin-top: var(--space-2); font-size: var(--text-xs); color: var(--ink-2); }
    .light-plane__view label { display: flex; align-items: center; gap: var(--space-2); }
    .light-plane__view input { width: 10rem; min-height: 28px; margin: 0; accent-color: var(--accent); }
    .light-plane__view input:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }`;
  document.head.append(style);

  C.AtelierCreature.define('light-plane', LightPlane);
})();
