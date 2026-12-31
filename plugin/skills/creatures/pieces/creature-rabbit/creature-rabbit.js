/* <creature-rabbit>: a European rabbit sitting on its haunches, nose twitching; held, its ears rise and it
   hops three times on the spot. Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js,
   loaded first. Ratios and rates are cited in the README; the outline and coat are drawn by eye.
   The unit is one head and body, about 37 cm. */
(function () {
  const C = (globalThis.atelierCreature ??= {});

  const HOP_Hz = 3.5, FORE_DUTY = 0.45, HIND_DUTY = 0.35, TWITCH_Hz = 2, ANKLE_OFF_deg = 137;
  const EAR_long = 0.21, TAIL_long = 0.18;
  const THIGH = 0.23, SHIN = 0.26, FOOT = 0.22, SOLE_y = 0.028, HIP = [-0.2, 0.25], TOE_x = 0.02;
  const HOPS = 3, RISE_s = 0.3, REST_s = 1.2, CYCLE_s = RISE_s + HOPS / HOP_Hz + REST_s, HOP_high = 0.2;
  const STILL = { t_s: 0.6, act_s: 0 };
  const RAD = Math.PI / 180, TAU = Math.PI * 2;

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;

  /* a half-bound over one stride: the hind feet together, then the forefeet one just after the other */
  const AT = { lh: 0, rh: 0.01, lf: 0.36, rf: 0.55 };
  const foot = (p, duty) => (p < duty ? { stance: true, k: p / duty } : { stance: false, k: (p - duty) / (1 - duty) });
  function hop(phase) {
    return Object.fromEntries(Object.entries(AT).map(([name, at]) => [name, foot(wrap(phase - at), name[1] === 'h' ? HIND_DUTY : FORE_DUTY)]));
  }

  /* what the body is doing: how far it is alert, how far through a hop, how high it is off its haunches */
  function posture({ t_s, act_s }) {
    const hopping = act_s > 0 ? act_s - RISE_s : -1, total = HOPS / HOP_Hz;
    const alert = act_s > 0 ? smooth(act_s / (RISE_s * 0.9)) * (1 - smooth((act_s - RISE_s - total - 0.6) / 0.5)) : 0;
    const on = hopping >= 0 && hopping < total;
    const phase = on ? wrap(hopping * HOP_Hz) : 0;
    /* the push comes from the hind feet; it is airborne from their leaving until the forefeet land, and again after */
    const air = on ? Math.max(0, Math.sin(Math.PI * Math.min(1, phase / 0.8))) : 0;
    const go = on ? smooth(hopping * HOP_Hz / 0.2) * smooth((total - hopping) * HOP_Hz / 0.2) : 0;
    return { alert, phase, go, lift: HOP_high * air * go, t_s };
  }

  /* held, the sequence plays through, and again while still held; let go, it finishes the one it is in */
  function advance({ t_s, act_s }, dt_s, held) {
    let act = act_s > 0 || held ? act_s + dt_s : 0;
    if (act >= CYCLE_s) act = held ? act - CYCLE_s : 0;
    return { t_s: t_s + dt_s, act_s: act };
  }

  /* bursts of twitching with quiet between: -1 to 1 */
  function twitch(t_s) {
    const q = wrap(t_s / 4.5);
    return q < 0.45 ? Math.sin(TAU * TWITCH_Hz * t_s) * Math.min(1, Math.sin(Math.PI * q / 0.45) * 3) : 0;
  }

  /* each ear swivels on its own, a new direction every few seconds: radians from facing forward */
  function ears(t_s, alert) {
    const at = (times, every_s) => {
      const i = Math.floor(t_s / every_s), k = smooth((t_s / every_s - i) * every_s / 0.4);
      return lerp(times[(i + times.length - 1) % times.length], times[i % times.length], k);
    };
    return [at([1.5, 0.3, 1.1, 0.1], 3.7), at([0.1, 0.5, 0.0, 1.3], 4.3)].map((v) => v * (1 - alert));
  }

  /* the hind legs. Down, the foot lies flat at rest; pushing off, the heel leaves first and the ankle opens to
     137 degrees with the toe still on the ground */
  function hindLegs(phase, go, lift = 0) {
    const g = hop(phase);
    return [['lh', -1], ['rh', 1]].map(([name, side]) => {
      const f = g[name], push = (f.stance ? smooth(f.k) : 1 - smooth(f.k / 0.5)) * go;
      const hip = [HIP[0], HIP[1] + lift + 0.07 * push, side * 0.135];
      const air = f.stance ? 0 : Math.sin(Math.PI * f.k) * go;
      const toe = [TOE_x - 0.14 * air, SOLE_y + lift * 0.75 + 0.03 * air, side * 0.135];
      /* ankle and foot together: at rest the foot is level; at toe-off the angle between shin and foot is set */
      let ankle = [toe[0] - FOOT, toe[1] + 0.01, toe[2]], knee;
      for (let i = 0; i < 24; i++) {
        const leg = C.twoBone(hip, ankle, THIGH, SHIN, [1, 0.25, 0]);
        knee = leg.joint;
        const shin = Math.atan2(knee[1] - leg.end[1], knee[0] - leg.end[0]);
        const a = lerp(Math.atan2(-0.01, FOOT), shin - ANKLE_OFF_deg * RAD, push); /* the foot, heel to toe */
        const want = [toe[0] - Math.cos(a) * FOOT, toe[1] - Math.sin(a) * FOOT, toe[2]];
        ankle = ankle.map((v, j) => lerp(v, want[j], 0.6));
      }
      const end = C.twoBone(hip, ankle, THIGH, SHIN, [1, 0.25, 0]);
      return { side, hip, knee: end.joint, ankle: end.end, toe };
    });
  }

  function foreLegs(phase, go, lift) {
    const g = hop(phase);
    return [['lf', -1], ['rf', 1]].map(([name, side]) => {
      const f = g[name], air = f.stance ? 0 : Math.sin(Math.PI * f.k) * go;
      const shoulder = [0.19, 0.29 + lift, side * 0.08];
      /* off the ground it tucks its forefeet under the chest, then reaches to land */
      const paw = [0.27 - 0.07 * air * Math.cos(Math.PI * f.k), SOLE_y + lift * 0.8 + 0.1 * air, side * 0.085];
      const { joint, end } = C.twoBone(shoulder, paw, 0.124, 0.153, [-1, 0, 0]);
      return { side, shoulder, elbow: joint, paw: end };
    });
  }

  /* ---- the mesh ---- */
  const VIEW = { yaw: 32, pitch: 9, at: [0.04, 0.56, 0], span: [1.46, 1.32], radius: 0.95 };
  const still = () => [0, 0, 0];

  /* fur runs from nose to tail, falling away low on the flank */
  const bodyFlow = (x, y) => [-1, -(0.15 + 0.7 * smooth((0.3 - y) / 0.2)), 0];
  const coat = (mesh, points, rings, o) => C.coat(mesh, points, rings, { flow: bodyFlow, pin: still, hair: 0.022, share: 0.4, ...o, yaw: VIEW.yaw, pitch: VIEW.pitch });
  const line = (mesh, points, r, material, rings = points.length + 3) => C.tube(mesh, points.map((p) => [...p, r, r]), rings, { segments: 5, material });

  /* [x, y of the middle, half height, half width]: an egg-shaped body, arched over the haunches */
  const BODY = [[-0.43, 0.22, 0.015, 0.015], [-0.38, 0.26, 0.14, 0.13], [-0.24, 0.3, 0.22, 0.19], [-0.07, 0.3, 0.215, 0.18], [0.09, 0.32, 0.18, 0.15], [0.21, 0.39, 0.14, 0.12], [0.31, 0.5, 0.095, 0.09]];
  /* head from the back of the skull to the nose, short and blunt */
  const HEAD = [[-0.085, 0.005, 0.03, 0.03], [-0.055, 0.008, 0.095, 0.085], [0.015, 0.01, 0.112, 0.095], [0.085, -0.008, 0.088, 0.072], [0.14, -0.028, 0.062, 0.05], [0.175, -0.038, 0.042, 0.036], [0.19, -0.044, 0.01, 0.01]];
  const HEAD_AT = [0.36, 0.56];

  /* paler chest, belly and ring round the eye; a darker back */
  const bodyTone = (x, y) => 0.42 + 0.3 * smooth((x - 0.05) / 0.25) * smooth((0.45 - y) / 0.2) + 0.45 * smooth((0.2 - y) / 0.14) - 0.1 * smooth((y - 0.42) / 0.12);

  function head(mesh, p, lift) {
    const t = twitch(p.t_s) * (1 - p.go);
    /* the head lifts when it listens, and dips into each hop */
    const a = 0.02 + 0.12 * p.alert - 0.12 * p.go * Math.sin(TAU * p.phase), c = Math.cos(a), s = Math.sin(a);
    const b = 0.16, cb = Math.cos(b), sb = Math.sin(b); /* turned a little to the viewer */
    const root = [HEAD_AT[0], HEAD_AT[1] + lift + 0.03 * p.alert, 0];
    const dir = (x, y, z) => [x * cb - z * sb, y, x * sb + z * cb];
    const at = (x, y, z = 0) => { const q = dir(x * c - y * s, x * s + y * c, z); return [root[0] + q[0], root[1] + q[1], root[2] + q[2]]; };
    const pin = () => root, local = (x, y) => [(x - root[0]) * c + (y - root[1]) * s, (y - root[1]) * c - (x - root[0]) * s];
    const nape = mesh.v.length / 10;
    coat(mesh, HEAD.map(([x, y, h, w]) => [...at(x, y), h, w]), 22, {
      /* no line where the skull leaves the neck, and it shades as the neck there: a ruled ring made it a ball */
      edge: (x, y) => local(x, y)[0] < 0.03 && 'blend',
      segments: 20, pin, hair: 0.012, share: 0.3, flow: () => dir(-c, -s - 0.3, 0),
      tone: (x, y) => { const [u, v] = local(x, y), ring = Math.exp(-(((u - 0.045) / 0.035) ** 2 + ((v - 0.03) / 0.032) ** 2)); return 0.42 + 0.4 * smooth((-v - 0.015) / 0.05) + 0.5 * ring; },
    });
    const axis = (x, y, z) => dir(x * c - y * s, x * s + y * c, z);
    C.neckBlend(mesh, nape, (x, y) => 1 - smooth((local(x, y)[0] + 0.07) / 0.09), () => at(-0.07, -0.05, 0));
    for (const z of [-1, 1]) {
      C.blob(mesh, at(0.048, 0.032, z * 0.082), axis(1, 0, z * 0.5), 0.023, 0.02, 0.014, 8, 12); /* the eye, on the side of the head */
      C.blob(mesh, at(0.059, 0.041, z * 0.096), axis(1, 0, z * 0.6), 0.005, 0.004, 0.003, 9, 6);
      /* the nostril and the split lip below it; both rise with a twitch */
      line(mesh, [at(0.186, -0.022 + 0.009 * t, z * 0.022), at(0.19, -0.042 + 0.006 * t, z * 0.006), at(0.182, -0.063 + 0.004 * t, 0)], 0.0042, 8);
      for (const [dy, reach] of [[0.004, 0.085], [-0.012, 0.1], [-0.028, 0.08]]) {
        line(mesh, [at(0.155, -0.045 + dy * 0.5, z * 0.04), at(0.175, -0.04 + dy + 0.008 * t, z * (0.04 + reach * 0.6)), at(0.14, -0.05 + dy * 1.7 + 0.014 * t, z * (0.04 + reach))], 0.0016, 11, 6);
      }
    }
    C.blob(mesh, at(0.187, -0.02 + 0.009 * t, 0), axis(1, -0.3, 0), 0.008, 0.011, 0.017, 8, 8);
    C.mark(mesh, { centre: at(0.04, 0), crown: at(0.02, 0.115), snout: at(0.19, -0.04), eyeL: at(0.048, 0.032, -0.096), eyeR: at(0.048, 0.032, 0.096) });

    /* ears: leaf-shaped, hollow toward where each one listens */
    const facing = ears(p.t_s, p.alert), from_ears = mesh.v.length / 10;
    [-1, 1].forEach((z, i) => {
      const turn = facing[i], open = [Math.cos(turn), 0, z * Math.sin(turn)], back = 0.5 * (1 - p.alert) + 0.2 * p.go;
      const rows = [[0, 0.015, 0.016], [0.22, 0.011, 0.029], [0.52, 0.009, 0.042], [0.8, 0.007, 0.033], [1, 0.003, 0.004]];
      const spine = (k, out) => at(-0.025 - back * EAR_long * k * 0.85 + open[0] * out, 0.095 + EAR_long * k * (1 - 0.18 * back) + 0.012, z * (0.04 + 0.055 * k) + open[2] * out);
      coat(mesh, rows.map(([k, h, w]) => [...spine(k, 0), h, w]), 12,
        { segments: 12, up: axis(...open), pin, hair: 0.008, share: 0.4, flow: () => dir(-0.2, 1, 0), tone: () => 0.34 });
      /* the smooth inside, with a rim and a couple of veins */
      C.tube(mesh, rows.slice(0, 5).map(([k, h, w]) => [...spine(k * 0.94 + 0.03, h * 0.9), h * 0.3, w * 0.66]), 10, { segments: 10, material: 9, up: axis(...open) });
      const side = C.v.norm(C.v.cross(axis(...open), [0, 1, 0]));
      for (const off of [1]) {
        line(mesh, [[0.1, 0.013, 0.004], [0.45, 0.014, 0.014 * off], [0.78, 0.012, 0.012 * off]].map(([k, h, w]) => C.v.add(spine(k, h), C.v.scale(side, w))), 0.0018, 8, 8);
      }
    });
    C.headgear(mesh, from_ears);
  }

  function model(mesh, state) {
    const p = posture(state), lift = p.lift;
    /* the body rocks: rump up in the push, chest down on landing */
    const tip = p.go * 0.09 * Math.sin(TAU * (p.phase + 0.1)), breath = 0.008 * Math.sin(state.t_s * TAU * 1.1);
    const rise = (x) => lift - tip * (x / 0.4) + p.alert * 0.035 * smooth((x + 0.1) / 0.4);
    coat(mesh, BODY.map(([x, y, h, w]) => [x, y + rise(x), 0, h + breath * smooth(h / 0.2), w + breath * smooth(h / 0.2)]), 30,
      { segments: 26, tone: bodyTone, pin: () => [0, lift, 0], share: 0.45, hair: 0.028 });
    head(mesh, p, rise(HEAD_AT[0]));

    for (const l of hindLegs(p.phase, p.go, lift)) {
      const out = l.side, dark = out < 0 ? 0.25 : 0.42;
      const mid = (a, b, t, z = 0) => a.map((v, j) => lerp(v, b[j], t) + (j === 2 ? z * out : 0));
      /* the haunch: a big rounded thigh lying proud of the flank, then the shin folded back along it */
      coat(mesh, [[...mid(l.hip, l.knee, -0.45, 0.01), 0.05, 0.03], [...mid(l.hip, l.knee, -0.05, 0.045), 0.17, 0.085], [...mid(l.hip, l.knee, 0.5, 0.055), 0.13, 0.075], [...mid(l.hip, l.knee, 0.92, 0.04), 0.095, 0.058], [...mid(l.knee, l.ankle, 0.35, 0.02), 0.048, 0.042], [...l.ankle, 0.034, 0.036]], 16,
        { segments: 16, up: [0, 1, 0], hair: 0.022, share: 0.3, pin: () => [0, lift, 0],
        /* a shaded crease round its front picks the haunch out of the flank: the runtime rules no line between furs */
        tone: (x, y) => { const c = mid(l.hip, l.knee, 0.3), r = Math.hypot(x - c[0], y - c[1]); return lerp(dark, bodyTone(x, y), 0.6) + 0.22 - 0.7 * smooth((r - 0.065) / 0.06) * smooth((x - c[0] + 0.05) / 0.09); } });
      /* the long hind foot, heel to toes */
      coat(mesh, [[...mid(l.ankle, l.toe, -0.08), 0.008, 0.012], [...mid(l.ankle, l.toe, 0.08), 0.034, 0.04], [...mid(l.ankle, l.toe, 0.5), 0.027, 0.038], [...mid(l.ankle, l.toe, 0.85), 0.026, 0.042], [...mid(l.ankle, l.toe, 1.05), 0.008, 0.02]], 9,
        { segments: 10, flow: () => [1, -0.35, 0], tone: () => (out < 0 ? 0.5 : 0.8), hair: 0.012, share: 0.4, pin: () => l.toe });
      for (const dz of [-0.022, 0.002, 0.026]) line(mesh, [mid(l.ankle, l.toe, 0.9).map((v, j) => v + (j === 2 ? dz : 0)), [l.toe[0] + 0.022, Math.max(0.006, l.toe[1] - 0.018), l.toe[2] + dz * 1.2]], 0.0022, 8, 4);
    }
    for (const l of foreLegs(p.phase, p.go, lift)) {
      coat(mesh, [[...l.shoulder, 0.04, 0.025], [...l.elbow, 0.04, 0.035], [...C.v.add(l.paw, [-0.012, 0.075, 0]), 0.028, 0.027], [...C.v.add(l.paw, [0, 0.012, 0]), 0.027, 0.03], [...C.v.add(l.paw, [0.045, -0.006, 0]), 0.012, 0.022]], 14,
        { segments: 10, up: [1, 0, 0], flow: () => [-0.2, -1, 0], tone: () => (l.side < 0 ? 0.45 : 0.72), hair: 0.014, share: 0.3, pin: () => [l.paw[0], lift, 0] });
      for (const dz of [-0.012, 0.004, 0.018]) line(mesh, [C.v.add(l.paw, [0.038, -0.002, dz * 0.8]), C.v.add(l.paw, [0.058, -0.02, dz])], 0.002, 8, 3);
    }
    /* the scut: a puff, white underneath, dark along the top */
    const scut = [-0.42, 0.24 + rise(-0.42), 0.02];
    coat(mesh, [[...scut, 0.03, 0.035], [scut[0] - 0.07, scut[1] + 0.02 + 0.05 * p.go, 0.025, 0.062, 0.058], [scut[0] - TAIL_long * 0.75, scut[1] + 0.07 + 0.08 * p.go, 0.03, 0.01, 0.01]], 9,
      { segments: 14, flow: () => [-1, -0.4, 0], tone: (x, y) => (y > scut[1] + 0.06 ? 0.2 : 1), hair: 0.035, share: 0.9 });
    return mesh;
  }

  C.rabbit = { HOP_Hz, FORE_DUTY, HIND_DUTY, TWITCH_Hz, EAR_long, TAIL_long, SOLE_y, STILL, VIEW, hop, posture, advance, twitch, ears, hindLegs, foreLegs, model };
  if (!C.AtelierCreature) return;

  class CreatureRabbit extends C.AtelierCreature {
    get animal() { return 'Rabbit'; }
    get action() { return 'Ears up and hop'; }
    get helmetFit() { return { r: 1.75, at: [-.24, .88], neck: [-.45, -1], collar: 34, zoom: .94 }; }
    get view() { return VIEW; }

    reset() { this.now = { t_s: 0, act_s: 0 }; }
    pose() { this.now = { ...STILL }; }
    get busy() { return this.now.act_s > 0; }
    step(dt_s, held) { this.now = advance(this.now, dt_s, held); }

    build(mesh) {
      model(mesh, this.now);
      return {};
    }

    describe() {
      const p = posture(this.now);
      if (p.go > 0) return `Rabbit hopping on the spot, ${HOP_Hz} hops a second, hind feet together and forefeet one after the other.`;
      if (p.alert > 0.5) return 'Rabbit sitting with both ears raised, listening.';
      return `Rabbit sitting on its haunches, ears turning, nose twitching in bursts at ${TWITCH_Hz} a second.`;
    }
  }
  C.AtelierCreature.define('creature-rabbit', CreatureRabbit);
})();
