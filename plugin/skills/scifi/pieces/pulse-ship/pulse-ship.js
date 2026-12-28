/* <pulse-ship>: a nuclear-pulse ship, after General Atomic's Project Orion study. Small charges burst behind a
   thick plate; gas-filled tori and then pistons turn each blow into a soft push on the ship.
   Needs atelier.js, ../../../creatures/assets/creature-geom.js, machine-geom.js and creature-base.js, loaded first.
   Sizes and rates marked "study" are from
   https://www.classe.cornell.edu/~seb/celestia/orion/files/19770085619_1977085619.pdf (vol. III); the rest is design. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, norm, cross } = C.v;
  const TAU = Math.PI * 2;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const smooth = (k) => { const t = clamp(k); return t * t * (3 - 2 * t); };

  /* metres. plate and body from the study; height of the tori and the widths estimated from its Fig. 2.15 (about 1 m) */
  const DIMS = { plate_m: 10, plate_rim_m: 0.5, torus_m: 2.3, ring_m: 0.45, piston_m: 7.75, cylinder_m: 3.65, body_m: 10, body_wide_m: 7.8, pistons: 6 };
  const PERIOD_s = 0.86;                                  /* study */
  const TORUS_CYCLES = 4.5, PISTON_CYCLES = 0.5;          /* study */
  const TORUS_TRAVEL_m = 0.4 * DIMS.torus_m, FLAT = 1 / 3; /* study */
  const PISTON_STROKE_m = 2, HULL_HEAVE_m = 0.6, HULL_LAG_s = 0.18, CAP_LAG_s = 0.08;
  const TORUS_DECAY_s = 0.3, PISTON_DECAY_s = 0.6, BURST_SHOWN_s = 0.4;
  /* engine start, seconds from the press */
  const PULSES = 6, FILL_s = 2.5, FIRST_s = 3.3;
  const QUIET_s = FIRST_s + PULSES * PERIOD_s, DEFLATE_s = QUIET_s + 0.6, END_s = DEFLATE_s + 2.4;
  const STILL_s = FIRST_s + 3 * PERIOD_s + 0.235;
  const TUBE_OUT_m = 2.1, BURST_y = -4; /* where a charge goes off, below the resting plate */

  const ring = (t) => Math.exp(-t / TORUS_DECAY_s) * Math.sin(TAU * TORUS_CYCLES * t / PERIOD_s);
  const RING_PEAK = Math.max(...Array.from({ length: 431 }, (_, i) => ring(i / 2000)));
  /* the first oscillator: the tori, one blow at t = 0, metres of squash */
  const torusRing = (t_s) => (t_s < 0 ? 0 : TORUS_TRAVEL_m / RING_PEAK * ring(t_s));
  const pulseTimes = Array.from({ length: PULSES }, (_, k) => FIRST_s + k * PERIOD_s);

  /* the second: the pistons. Half a cycle a pulse, so each blow finds them on the way out and turns them back;
     after the last one they ring down */
  function pistonAt(s) {
    const t = s - FIRST_s, w = TAU * PISTON_CYCLES / PERIOD_s;
    if (t < 0) return 0;
    if (s < QUIET_s) return PISTON_STROKE_m * Math.abs(Math.sin(w * t));
    const u = s - QUIET_s;
    return -PISTON_STROKE_m * Math.exp(-u / PISTON_DECAY_s) * Math.sin(w * u) * (1 - smooth((u - 2) / 1));
  }

  /* the hull's own slow heave, late after each blow */
  const heave = (s) => pulseTimes.reduce((sum, at) => {
    const k = (s - at - HULL_LAG_s) / PERIOD_s;
    return k > 0 && k < 1 ? sum + HULL_HEAVE_m * Math.sin(Math.PI * k) ** 2 : sum;
  }, 0);

  /* everything the ship is doing `s` seconds into an engine start; null is coasting */
  function state(s) {
    if (s !== null && !(s >= 0)) throw new RangeError(`engine time is null or at least 0, not ${s}`);
    const t = s === null || s >= END_s ? null : s;
    const fill = t === null ? FLAT : FLAT + (1 - FLAT) * smooth(t / FILL_s) * (1 - smooth((t - DEFLATE_s) / (END_s - DEFLATE_s)));
    let torus_m = 0, piston_m = 0, hull_m = 0, cap_m = 0, burst = null, charge = null, oil = null, fired = 0;
    if (t !== null) {
      for (const [k, at] of pulseTimes.entries()) {
        torus_m += torusRing(t - at);
        if (t >= at) { fired = k + 1; if (t - at < BURST_SHOWN_s) burst = { age: (t - at) / BURST_SHOWN_s, k }; }
        if (t >= at - 0.3 && t < at) charge = (t - at + 0.3) / 0.3;
        const [from, to] = k ? [at - 0.4, at - 0.1] : [at - 0.8, at - 0.3];
        if (t >= from && t < to) oil = (t - from) / (to - from);
      }
      torus_m = Math.min(torus_m, DIMS.torus_m * fill * 0.6);
      piston_m = pistonAt(t);
      hull_m = heave(t);
      cap_m = heave(Math.max(0, t - CAP_LAG_s)) - hull_m;
    }
    const plate_m = hull_m + torus_m + piston_m;
    const hull_bottom_m = hull_m + DIMS.plate_rim_m + DIMS.torus_m * fill + DIMS.ring_m + DIMS.piston_m;
    return { s: t, fill, torus_m, piston_m, hull_m, cap_m, plate_m, hull_bottom_m, burst, charge, oil, fired };
  }

  /* The true squash and stroke are a few percent of the ship, so the drawing enlarges every movement by one scale.
     state() stays as sourced; 1.6 rather than 2 keeps the bags from flattening away (tested) */
  const DRAW_SCALE = 1.6;
  function drawn(st) {
    const k = DRAW_SCALE, hull_m = k * st.hull_m;
    return { ...st, torus_m: k * st.torus_m, piston_m: k * st.piston_m, hull_m, cap_m: k * st.cap_m,
      plate_m: k * st.plate_m, hull_bottom_m: st.hull_bottom_m - st.hull_m + hull_m };
  }

  /* ---- geometry, in the ship's own frame (y along the ship, the resting plate at 0), then tipped over ---- */
  const PIVOT_y = 14, ROLL = 30, TIP = 16, LEAN = -48;
  const rad = (d) => d * Math.PI / 180;
  const rotX = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  const rotZ = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  /* the nose is up and to the right, and leans away, so the underside of the plate shows */
  const turn = (p) => rotZ(rotX(p, rad(-TIP)), rad(LEAN));
  const place = (p) => turn([p[0], p[1] - PIVOT_y, p[2]]);
  const CAM = { yaw: 0, pitch: 6 };
  const toCam = [0, Math.sin(rad(CAM.pitch)), Math.cos(rad(CAM.pitch))];
  const right = [1, 0, 0], up = cross(toCam, right);
  const project = (p) => [dot(p, right), dot(p, up)];
  const VIEW = { ...CAM, at: [-0.2, -0.3, 0], span: [36.2, 34.2], radius: 22, ground: false };

  /* the runtime's default light (-38 degrees, 48 up), taken back into the ship's frame */
  const az = rad(-38), el = rad(48);
  const TOWARD_LIGHT = rotX(rotZ(norm([Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]), rad(-LEAN)), rad(TIP));

  /* a lathe whose strokes ring the axis on the walls, where machine-geom runs them along it */
  function ringed(mesh, profile, opts) {
    const from = mesh.v.length;
    C.lathe(mesh, profile, opts);
    const v = mesh.v;
    for (let i = from; i < v.length; i += 10) if (Math.abs(v[i + 4]) < 0.75) [v[i + 6], v[i + 7]] = [v[i + 7], v[i + 6]];
    return mesh;
  }

  /* a torus of gas: tube radius `a` across, `b` up, its corners filled out like a bag under pressure */
  const bag = (R, y, a, b) => Array.from({ length: 17 }, (_, i) => {
    const t = i / 16 * TAU - Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
    return [R + a * Math.sign(c) * Math.abs(c) ** 0.7, y + b * Math.sign(s) * Math.abs(s) ** 0.7];
  });

  const around = (n, r, offset = ROLL) => Array.from({ length: n }, (_, i) => {
    const a = rad(offset + i * 360 / n);
    return [r * Math.cos(a), r * Math.sin(a)];
  });

  function plateAndTori(mesh, st) {
    const y = st.plate_m, R = DIMS.plate_m / 2;
    /* thick in the middle, thin at the rim, a hole for the charges */
    const from = mesh.v.length;
    ringed(mesh, [[0.75, y, 1], [R - 0.3, y, 1], [R, y + 0.2], [R, y + 0.34], [R - 0.35, y + DIMS.plate_rim_m, 1], [2, y + 0.8, 1], [0.75, y + 0.9, 1], [0.75, y, 1]], { segments: 48 });
    const v = mesh.v;
    /* The underside faces away from the light and as metal would be the darkest patch. It takes the runtime's
       scale material (19) instead, which rules straight across at a set paleness, and is shaded as if lit. */
    for (let i = from; i < v.length; i += 10) if (v[i + 4] < -0.75) {
      [v[i + 3], v[i + 4], v[i + 5]] = TOWARD_LIGHT;
      [v[i + 6], v[i + 7], v[i + 8], v[i + 9]] = [-(10 + 0.6 * v[i]), 1, 0.72, C.SCUTE];
    }
    const base = y + DIMS.plate_rim_m, high = DIMS.torus_m * st.fill - st.torus_m, b = high / 4, a = 0.62 + 0.22 * (1 - st.fill) + 0.16 * st.torus_m;
    for (const R_m of [R - 1.15, 2.1]) for (const k of [1, 3]) ringed(mesh, bag(R_m, base + k * b, a, b * 0.96), { segments: 40 });
    /* the intermediate platform on top of the tori, and the skirt they flatten into */
    const top = base + high;
    ringed(mesh, [[0.75, top, 1], [R - 0.5, top, 1], [R - 0.5, top + DIMS.ring_m, 1], [0.75, top + DIMS.ring_m, 1]], { segments: 40 });
    ringed(mesh, [[R - 0.28, top - 0.62, 1], [R - 0.1, top - 0.62, 1], [R - 0.42, top + 0.3, 1], [R - 0.6, top + 0.3, 1], [R - 0.28, top - 0.62, 1]], { segments: 48 });
    for (const [x, z] of around(12, R - 0.3, 8)) C.bar(mesh, [x, top - 0.55, z], [x * 0.93, top + 0.3, z * 0.93], 0.07);
  }

  function pistons(mesh, st) {
    const foot = st.plate_m + DIMS.plate_rim_m + DIMS.torus_m * st.fill - st.torus_m + DIMS.ring_m, head = st.hull_bottom_m;
    const long = head - foot;
    for (const [x, z] of around(DIMS.pistons, 3.25)) {
      /* a cylinder standing on the platform, a rod running up out of it into the hull */
      C.lathe(mesh, [[0, 0], [0.5, 0, 1], [0.5, 0.35, 1], [0.27, 0.45, 1], [0.27, 1.8, 1], [0.5, 1.9, 1], [0.5, 3.5, 1], [0.34, 3.65, 1], [0, 3.65]], { at: [x, foot, z], segments: 14 });
      C.lathe(mesh, [[0.17, 3.5], [0.17, long - 0.35, 1], [0.45, long - 0.3, 1], [0.45, long, 1], [0, long]], { at: [x, foot, z], segments: 12 });
    }
    /* the tube the charges drop through, telescoping from the hull to below the plate */
    const tip = st.plate_m - TUBE_OUT_m;
    C.lathe(mesh, [[0, tip], [0.55, tip, 1], [0.55, tip + 0.3, 1], [0.34, tip + 0.45, 1], [0.34, head, 1], [0, head]], { segments: 14 });
  }

  /* hoops, as [share of the hull's length, thickness m]: crowded aft, one broad belt, a long bare bay */
  const HOOPS = [[0.02, 0.5], [0.12, 0.12], [0.19, 0.12], [0.62, 0.3], [0.93, 0.16]];

  function hull(mesh, st, spin) {
    const y = st.hull_bottom_m, W = DIMS.body_wide_m / 2, H = DIMS.body_m;
    C.lathe(mesh, [[0, y], [W - 0.8, y, 1], [W, y + 1.3, 1], [W, y + H - 0.7, 1], [W - 0.35, y + H, 1], [1.2, y + H + 0.15, 1], [0, y + H + 0.15]], { segments: 36 });
    for (const [k, thick] of HOOPS) {
      const at = y + 1.4 + k * (H - 2.5);
      ringed(mesh, [[W, at, 1], [W + 0.16, at, 1], [W + 0.16, at + thick, 1], [W, at + thick, 1]], { segments: 36 });
    }
    /* longerons in the long bare bay only, unevenly round it */
    for (const [i, k] of C.row(9, { jitter: 0.9, seed: 3 }).entries()) {
      const a = k * TAU, [x, z] = [(W + 0.05) * Math.cos(a), (W + 0.05) * Math.sin(a)];
      C.bar(mesh, [x, y + 3.2 + (i % 3) * 0.4, z], [x, y + 6.3 - (i % 2) * 0.9, z], 0.09);
    }
    /* the magazines: six drums of charges round a spine, turning slowly */
    const low = y + H, high = low + 9;
    C.lathe(mesh, [[0.9, low], [0.9, high + 0.2]], { segments: 14 });
    for (const [i, [x, z]] of around(6, 3.1, ROLL + spin).entries()) {
      const a = low + 0.9 + (i % 2) * 0.25, b = high - 1.1 - (i % 3) * 0.3;
      C.lathe(mesh, [[0, a], [0.6, a + 0.15], [1.12, a + 0.8, 1], [1.12, a + 2.7, 1], [0.95, a + 2.8, 1], [1.12, a + 2.9, 1], [1.12, b - 0.8, 1], [0.6, b - 0.15], [0, b]], { at: [x, 0, z], segments: 18 });
      C.bar(mesh, [0, a + 1.5, 0], [x * 0.7, a + 1.5, z * 0.7], 0.12);
      C.bar(mesh, [0, b - 1.5, 0], [x * 0.7, b - 1.5, z * 0.7], 0.12);
    }
    ringed(mesh, [[0.9, high - 0.55, 1], [2.3, high - 0.55, 1], [2.3, high, 1], [0.9, high, 1]], { segments: 28 });
    /* the crew cap, a moment behind the rest */
    const c = high + st.cap_m;
    C.lathe(mesh, [[0, c], [1.25, c, 1], [1.8, c + 0.7, 1], [1.8, c + 3.1, 1], [1.95, c + 3.15, 1], [1.95, c + 3.4, 1], [1.7, c + 3.45, 1], [0.55, c + 5.8, 1], [0.3, c + 6, 1], [0, c + 6]], { segments: 28 });
    for (const [x, z] of around(5, 1.82, ROLL + 6)) C.blob(mesh, [x, c + 2, z], [x, 0, z], 0.1, 0.24, 0.24, 8, 8);
    C.bar(mesh, [0, c + 6, 0], [0, c + 7.4, 0], 0.08);
  }

  /* the anti-ablation oil: jets from the tube's tip up and out onto the underside of the plate, [from, to] each */
  const JETS = C.row(8, { jitter: 0.5, seed: 9 }).map((k, i) => ({ a: k * TAU, r: 3.2 + (i % 3) * 0.8 }));
  /* a fountain: out from the tube first, then up to the plate */
  function oilPath({ a, r }, plate_m, k) {
    const tip = plate_m - TUBE_OUT_m, out = 0.5 + (r - 0.5) * Math.sin(k * Math.PI / 2);
    return [Math.cos(a) * out, tip + (plate_m - tip) * k ** 2.2, Math.sin(a) * out];
  }
  /* how far along its path the head and the tail of every jet are */
  const oilSpan = (st) => [clamp(st.oil * 1.5 - 0.5, 0, 0.9), clamp(st.oil * 1.5)];
  function oilJets(st) {
    if (st.oil === null) return [];
    const [tail, head] = oilSpan(st);
    return JETS.map((jet) => [oilPath(jet, st.plate_m, tail), oilPath(jet, st.plate_m, head)]);
  }

  /* a ruled star, flat to the viewer and round a bare centre: straight strokes, the longest down and across the
     ship, each starting and ending somewhere else */
  const RAYS = C.row(20, { jitter: 0.9, seed: 7 }).map((k, i) => ({ a: k * TAU, long: [6.4, 3.4, 5, 2.8, 4.4][i % 5], from: 1 + ((i * 7) % 5) * 0.22 }));
  function burstStar(solid, vapour, age) {
    const at = place([0, BURST_y, 0]), down = sub(place([0, BURST_y - 1, 0]), at);
    const d = norm([dot(down, right), dot(down, up), 0]), ahead = add(scale(right, d[0]), scale(up, d[1])), side = cross(toCam, ahead);
    const grow = 0.75 + 0.3 * smooth(age * 2.5), fade = 1 - age;
    const push = (mesh, p, u, v, w, material) => mesh.v.push(...p, ...toCam, u, v, w, material) / 10 - 1;
    for (const [i, ray] of RAYS.entries()) {
      const way = add(scale(ahead, Math.cos(ray.a)), scale(side, Math.sin(ray.a))), over = cross(toCam, way);
      /* rays toward the plate are cut shorter */
      const far = ray.long * grow * (0.75 + 0.25 * Math.cos(ray.a)), near = ray.from * (0.8 + age);
      if (far - near < 0.5) continue;
      const point = (r, off) => add(add(at, scale(way, r)), add(scale(over, off), scale(toCam, 0.3)));
      /* most rays are wedges of broken vapour strokes; every third has one fine ruled line, to hold its shape */
      const wide = (0.85 + (i % 3) * 0.3) * (0.55 + 0.45 * fade);
      /* the vapour shader breaks its strokes by u and spaces them by v: a slow u makes them long, a fast v fine */
      const slow = 0.08, fine = 2.4;
      /* narrow at the root, widest past the middle, closed at the tip, so the ruled strokes end raggedly */
      const belly = near + (far - near) * 0.65;
      const ids = [[near, -0.2], [near, 0.2], [belly, 1], [far, 0], [belly, -1]].map(([r, k]) =>
        push(vapour, point(r, k * wide), slow * r, k * wide * fine, 0.3 * (r - near) / (far - near), C.VAPOUR));
      for (let n = 1; n < 4; n++) vapour.i.push(ids[0], ids[n], ids[n + 1]);
      if (i % 3) continue;
      const thin = 0.02 + 0.045 * fade, peak = near + (far - near) * 0.3;
      const line = [push(solid, point(near, 0), 0, 0, 0, 11), push(solid, point(peak, -thin), 0, 0, 0, 11),
        push(solid, point(far, 0), 0, 0, 0, 11), push(solid, point(peak, thin), 0, 0, 0, 11)];
      solid.i.push(line[0], line[1], line[2], line[0], line[2], line[3]);
    }
  }

  /* the frame's meshes, already tipped over; `spin` is the magazines' angle in degrees */
  function build(truth, spin) {
    const st = drawn(truth);
    const mesh = C.createMesh(), ghost = C.createMesh();
    plateAndTori(mesh, st);
    pistons(mesh, st);
    hull(mesh, st, spin);
    if (st.oil !== null) {
      const [tail, head] = oilSpan(st);
      for (const jet of JETS) {
        if (head - tail < 0.02) continue;
        const at = (f) => oilPath(jet, st.plate_m, tail + (head - tail) * f);
        C.tube(mesh, [0, 0.33, 0.66, 1].map((f) => [...at(f), 0.04 + 0.11 * f, 0.04 + 0.11 * f]), 9, { segments: 5, material: 11 });
        C.blob(mesh, at(1), [0, 1, 0], 0.24, 0.22, 0.22, 11, 8);
      }
    }
    /* the charge in flight, the one thing in the accent: down the tube and out to where it will go off */
    if (st.charge !== null) {
      const from = st.plate_m - TUBE_OUT_m - 0.2, y = from + (BURST_y - from) * st.charge;
      C.blob(mesh, [0, y, 0], [0, 1, 0], 0.75, 0.55, 0.55, 4, 14);
      C.tube(mesh, [[0, y + 0.8, 0, 0.06, 0.06], [0, Math.min(from, y + 2.2), 0, 0.01, 0.01]], 4, { segments: 5, material: 11 });
    }
    const v = mesh.v;
    for (let i = 0; i < v.length; i += 10) {
      const p = place([v[i], v[i + 1], v[i + 2]]), n = turn([v[i + 3], v[i + 4], v[i + 5]]);
      for (let j = 0; j < 3; j++) { v[i + j] = p[j]; v[i + 3 + j] = n[j]; }
    }
    if (st.burst) burstStar(mesh, ghost, st.burst.age);
    return { mesh, ghost };
  }

  const CREDIT = 'a nuclear-pulse ship after the Project Orion study';
  const LARGER = `Shock absorber movement is drawn ${DRAW_SCALE} times larger than life.`;
  const describe = (st) => `${doing(st)} ${LARGER}`;
  function doing(st) {
    if (st.s === null) return `Coasting, shock absorbers folded: ${CREDIT}.`;
    if (st.fired === 0) return st.oil !== null ? `Spraying oil on the plate of ${CREDIT}, before the first charge.` : `Engine start on ${CREDIT}: the tori are filling and the ship stands up.`;
    if (st.s < QUIET_s) return `Under way: ${CREDIT}, ${st.fired} of ${PULSES} charges fired, one every ${PERIOD_s} s.`;
    return `All ${PULSES} charges fired on ${CREDIT}; the shock absorbers are folding away.`;
  }

  C.pulseShip = { DRAW_SCALE, drawn, DIMS, PERIOD_s, PULSES, FIRST_s, END_s, STILL_s, VIEW, torusRing, state, oilJets, build, project, describe };
  if (!C.AtelierCreature) return;

  class PulseShip extends C.AtelierCreature {
    get animal() { return 'Pulse ship'; }
    get action() { return 'Start the engine'; }
    get view() { return VIEW; }
    /* engine time of the frame on show, or null while coasting, and how many charges have gone off */
    get engine_s() { return this.s; }
    get fired() { return state(this.s).fired; }

    reset() { this.spin = 0; this.rest(); }
    /* coasting, waiting for a new hover, focus or press */
    rest() { this.s = null; this.told = 0; this.posed = false; this.was = this.held; this.pressed_s = this.burst_s; }
    pose() { this.s = STILL_s; this.spin = 0; this.posed = true; }

    /* the still is mid-launch, so leaving it must not run on from there. Done here, not in step(), so a paused
       ship is at rest too */
    refresh() {
      if (this.posed) this.rest();
      super.refresh();
    }

    step(dt_s, held) {
      /* a press raises burst_s again, so the button works while it still has focus */
      const pressed = this.burst_s > this.pressed_s;
      this.pressed_s = this.burst_s;
      this.spin = (this.spin + 2 * dt_s) % 360;
      if (this.s !== null) this.s += dt_s;
      else if (pressed || (held && !this.was)) { this.s = 0; this.told = 0; }
      this.was = held;
      if (this.s === null) return;
      /* a long frame, or a high --creature-speed, can pass several charges or the whole end of the run: report each */
      const { fired } = state(Math.min(this.s, END_s - 1e-6));
      while (this.told < fired) this.dispatchEvent(new CustomEvent('pulse', { detail: { fired: ++this.told, of: PULSES } }));
      if (this.s >= END_s) this.s = null;
    }

    build(mesh) {
      const out = build(state(this.s), this.spin);
      C.append(mesh, out.mesh);
      /* drawn three times: each ghost pass dithers out a different half of the pixels, and three together leave none out */
      return { ghosts: out.ghost.i.length ? [out.ghost, out.ghost, out.ghost] : [] };
    }

    describe() { return describe(state(this.s)); }
  }
  C.AtelierCreature.define('pulse-ship', PulseShip);
})();
