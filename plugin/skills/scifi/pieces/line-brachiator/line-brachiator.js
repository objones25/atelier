/* <line-brachiator>: a progress bar with a maintenance robot under it, swinging hand over hand to the value.
   Needs atelier.js, creature-geom.js, machine-geom.js and creature-base.js (skills/creatures/assets), loaded first.
   The unit is one metre; the rule is y = 0, z = 0. Only the segment lengths, the masses and the half swing trace
   to sources (README); every other angle, beat and distance here is a design value. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, norm, len } = C.v;

  const ARM = { upper: 0.26, fore: 0.26, hand: 0.08 }, TORSO = 0.31, BOOM = 0.25;
  /* per side, from the gibbon table; `box` is the legs' 1.15 kg a side, moved into the boom and battery */
  const MASS_kg = { torso: 3.69, upper: 0.74, fore: 0.74, hand: 0.4, box: 2 * (0.37 + 0.31 + 0.47) };
  const G = 9.81, PENDULUM_m = 0.55, HALF_SWING_s = Math.PI * Math.sqrt(PENDULUM_m / G), SPACING_m = 0.7;
  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const SHOULDER_m = 0.11, AMP_MIN = 20 * RAD, SWAY = 4 * RAD, PUMP = 16 * RAD, TAP_s = 8, DRAW = 20 * RAD, CHEST_TURN = 0.5, LEAN_rate = 12, CARRY_s_m = 0.45, HOME = 0.5, H_s = 1 / 240, DT_MAX_s = 1;
  const LAG = { w: 9, zeta: 0.5 }; /* the box follows the torso about 0.1 s behind */
  const VIEW = { yaw: 28, pitch: 0, at: [0, -0.48, 0], tall: 1.5, radius: 2.2, ground: false };
  const MARGIN_m = 0.67; /* of the stage beyond each end of the rule: the swing and the box need it */

  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const smooth = (k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  const turnTo = (from, to, t) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;
  const finite = (x, what) => { if (!Number.isFinite(x)) throw new RangeError(`${what} is a finite number, not ${x}`); return x; };

  /* how long the rule is and how much of the world a stage `width_px` wide shows: the robot is drawn at 90 to 245 px a metre */
  function layout(width_px) {
    const px_m = Math.min(245, Math.max(90, width_px / 3.75)), wide = Math.min(4.6, Math.max(3.7, width_px / px_m));
    return { length_m: (wide - 2 * MARGIN_m) / Math.cos(VIEW.yaw * RAD), span: [wide, VIEW.tall] };
  }

  function parseValue(raw) {
    if (raw === null || raw === undefined || String(raw).trim() === '') return null;
    const n = Number(raw);
    if (!(n >= 0 && n <= 100)) throw new RangeError(`<line-brachiator> value: "${raw}" is not a number from 0 to 100`);
    return n;
  }

  /* ---- the motion ---- */
  /* the state: `pivot` is where the gripping hook is on the rule, `grip` which arm has it, `th` the body's angle
     under it (positive toward +x), `r` its distance, `psi` the shoulder line's heading, `phi` the box's angle,
     `free0` where the free hook started from (null: folded) */
  const place = (x) => ({ mode: 'hang', pivot: finite(x, 'a position'), target: x, grip: 0, dir: 1, th: 0, om: SWAY * Math.sqrt(G / PENDULUM_m), r: PENDULUM_m,
    psi: 0, lean: 0, phi: 0, dphi: 0, clock: 0, free0: null, reach: 0, a: 0, d: 0, boost: 0, from: null });

  const clamp01 = (t) => Math.max(0, Math.min(1, t));

  /* the whole percent a value has reached; 29/100*100 is 28.999999999999996 */
  const percent = (value) => Math.floor(value + 1e-9);
  const reachOf = (d) => Math.max(AMP_MIN, Math.asin(Math.min(1, d / (2 * PENDULUM_m))));
  const stepOf = (gap) => Math.abs(gap) / Math.ceil(Math.abs(gap) / SPACING_m - 1e-9);

  /* the gripping shoulder's heading when it is on the side of travel, as arm 0 or arm 1 sees it */
  const front = (s) => (s.dir > 0 ? 0 : Math.PI) - s.grip * Math.PI;

  /* the energy to add over a swing from `from` so that it tops out at `a`, spread evenly over its angle */
  const boostFrom = (from, a) => (G / PENDULUM_m) * (Math.cos(from) - Math.cos(a)) / (from + a);

  /* begins the next swing toward the target from wherever it hangs: straight on, or drawing back first */
  function begin(s) {
    const gap = s.target - s.pivot, free0 = rig(s).hooks[1 - s.grip];
    if (Math.abs(gap) < 1e-9) return { ...s, mode: 'hang', clock: 0, free0 };
    const dir = Math.sign(gap), d = stepOf(gap);
    /* released from a, the body swings to a on the far side; for a full handhold that is half of it either way */
    const a = reachOf(d);
    const next = { ...s, dir, d, a, clock: 0, free0, reach: 0 };
    const back = s.th * dir + a, twisted = Math.cos(s.psi - front(next)) < 1 - 1e-9;
    /* straight on from the angle it has: setting it to the turning point would move every joint at once */
    if (Math.abs(back) < 0.03 && !twisted) return { ...next, mode: 'swing', om: 0, boost: boostFrom(-s.th * dir, a), a0: -s.th * dir };
    /* a hand already out in front, reaching, goes back to its side by the front */
    const ahead = free0[2] - rig(s).shoulders[1 - s.grip][2] > 0.17;
    return { ...next, mode: 'windup', from: { ahead, th: s.th, psi: s.psi, to: -Math.min(a, DRAW) * dir, /* and long enough for the free hand to get from where it is to where it is carried */
        dur_s: Math.max(0.2 + 0.3 * Math.abs(s.th * dir + Math.min(a, DRAW)), CARRY_s_m * len(sub(free0, add(rig(s).shoulders[1 - s.grip], [0, -0.35, 0.2])))) } };
  }

  /* a new place to get to. A swing in hand finishes first, and so does a draw-back the same way: starting it
     again on every new value would leave a stream of values holding the robot still */
  function retarget(s, x) {
    if (finite(x, 'a target') === s.target) return s;
    const next = { ...s, target: x }, gap = x - s.pivot;
    if (s.mode === 'swing') return next;
    if (s.mode === 'windup' && Math.abs(gap) > 1e-9 && Math.sign(gap) === s.dir) return { ...next, d: stepOf(gap), a: reachOf(stepOf(gap)) };
    return Math.abs(gap) < 1e-9 && s.mode === 'hang' ? next : begin(next);
  }

  /* the rule is now k times as long: the robot keeps its place on it, as a share, and carries on */
  function relength(s, k) {
    const d = Math.min(SPACING_m, s.d * k), by = s.pivot * (k - 1); /* the free hand's path comes along */
    return { ...s, pivot: s.pivot * k, target: s.target * k, d, a: s.mode === 'windup' ? reachOf(d) : s.a, free0: s.free0 && add(s.free0, [by, 0, 0]) };
  }

  function caught(s) {
    const old = rig(s), far = s.pivot + s.dir * s.d, pivot = Math.abs(far - s.target) < 1e-6 ? s.target : far;
    const hand = [s.pivot, 0, 0], c = old.centre;
    const next = { ...s, pivot, grip: 1 - s.grip, th: Math.atan2(c[0] - pivot, -c[1]), r: Math.hypot(c[0] - pivot, c[1]), om: 0, clock: 0, free0: hand };
    if (Math.abs(next.target - pivot) < 1e-9) return { ...next, mode: 'hang' };
    /* carries on at once: hanging with free0 = the old hand, which is what begin() reads and releases from */
    return begin({ ...next, mode: 'hang' });
  }

  function tick(s, h, held) {
    const n = { ...s, clock: s.clock + h };
    const w2 = G / s.r;
    n.r = s.r + (PENDULUM_m - s.r) * Math.min(1, 5 * h);
    if (s.mode === 'swing') {
      /* the arm and waist pump the first swing: it starts shallower than it has to finish */
      n.om = s.om + (s.dir * s.boost - w2 * Math.sin(s.th)) * h;
      n.th = s.th + n.om * h;
      const k = smooth((n.th * s.dir + s.a0) / (s.a + s.a0));
      n.psi = front(s) + s.dir * Math.PI * k;
    } else if (s.mode === 'windup') {
      const t = n.clock / s.from.dur_s, k = smooth(t), to = s.from.to;
      n.th = lerp(s.from.th, to, k);
      n.om = t < 1 ? (to - s.from.th) * 6 * t * (1 - t) / s.from.dur_s : 0;
      /* a hand out in front comes back to its side before the chest turns, or the arm would cross it */
      n.psi = turnTo(s.from.psi, front(s), s.from.ahead ? smooth((t - HOME) / (1 - HOME)) : k);
    } else {
      n.om = s.om - w2 * Math.sin(s.th) * h;
      /* the swing's size: damped down to the idle sway, or pumped while held */
      const size = Math.hypot(s.th, s.om / Math.sqrt(w2)), want = held ? PUMP : SWAY;
      if (size < 0.2 * SWAY) n.om += 0.3 * h;
      n.om *= 1 + (size < want ? (held ? 1.2 : 0.4) : -1.8) * h;
      n.th = s.th + n.om * h;
      n.reach = s.reach + ((held ? 1 : 0) - s.reach) * Math.min(1, 4 * h);
    }
    /* the body's tilt goes after the pendulum's angle: at a catch that angle flips to the new pivot, the body cannot */
    n.lean = s.lean + (n.th - s.lean) * Math.min(1, LEAN_rate * h);
    n.dphi = s.dphi + (LAG.w * LAG.w * (n.lean - s.phi) - 2 * LAG.zeta * LAG.w * s.dphi) * h;
    n.phi = s.phi + n.dphi * h;
    if (s.mode === 'windup' && n.clock >= s.from.dur_s) {
      const from = -n.th * n.dir;
      return { ...n, mode: 'swing', clock: 0, om: 0, boost: boostFrom(from, n.a), a0: from, free0: rig(n).hooks[1 - n.grip] };
    }
    /* the catch: at the top of the swing, where it stops (or after 2 s, which no swing takes) */
    if (s.mode === 'swing' && ((n.om * s.dir <= 0 && n.clock > 0.1) || n.clock > 2)) {
      return caught({ ...n, th: s.a * s.dir, om: 0, psi: front(s) + s.dir * Math.PI });
    }
    return n;
  }

  function advance(s, dt_s, held = false) {
    if (!(dt_s >= 0)) throw new RangeError(`dt is 0 or more seconds, not ${dt_s}`);
    const dt = Math.min(dt_s, DT_MAX_s), steps = Math.ceil(dt / H_s);
    let now = s;
    for (let i = 0; i < steps; i++) now = tick(now, dt / steps, held);
    return now;
  }

  /* the still: late in a swing, both arms spread along the rule, one hooked. At 100 there is nowhere further, so it hangs */
  function still(x, value) {
    const rest = { ...place(x), om: 0, still: true };
    if (value === 100) return rest;
    return { ...rest, mode: 'swing', th: 0.27, lean: 0.27, phi: 0.05, a: 30 * RAD, a0: 30 * RAD, d: 0.5, psi: -Math.PI, clock: 1 };
  }

  /* ---- the figure ---- */
  /* where every joint is: arm 0 and arm 1 are equal, and either can hold */
  function rig(s) {
    const c = [s.pivot + s.r * Math.sin(s.th), -s.r * Math.cos(s.th), 0];
    const ex = [Math.cos(s.psi) * Math.cos(s.lean), Math.cos(s.psi) * Math.sin(s.lean), Math.sin(s.psi)];
    const shoulders = [1, -1].map((k) => add(c, scale(ex, k * SHOULDER_m)));
    const g = s.grip, f = 1 - g, on = [s.pivot, 0, 0], out = norm(sub(shoulders[f], c));
    /* at rest it hangs open, out to its own side; mid-turn it stays behind the chest */
    const folded = add(shoulders[f], [out[0] * 0.33, -0.3, out[2] * 0.12 + 0.1 * Math.abs(Math.cos(s.psi))]);

    /* the free hand goes round its shoulder, never through it: the direction turns and the distance changes.
       Through the shoulder the elbow has no side to bend to, and flips */
    const S = shoulders[f];
    /* which side of the body it goes round by is settled for a whole path, so it cannot change under the hand */
    const behind = norm([-s.dir * 0.2, -0.6, -0.8]), before = norm([-s.dir * 0.2, -1, 0.8]);
    const arc = (p, q, t, low = behind) => {
      if (t <= 0 || t >= 1) return t <= 0 ? p : q;
      const a = sub(p, S), b = sub(q, S), u = norm(a), v = norm(b), across = norm(sub(v, u));
      let by = sub(low, scale(across, C.v.dot(low, across)));
      /* two directions nearly opposed go round by way of low and behind or in front */
      const away = Math.max(0, -C.v.dot(u, v));
      const dir = norm(add(add(scale(u, 1 - t), scale(v, t)), scale(by, away * Math.sin(Math.PI * t) / Math.max(len(by), 0.3))));
      return add(S, scale(dir, len(a) + (len(b) - len(a)) * t));
    };

    let free = folded;
    if (s.mode === 'swing') {
      /* in step with the pendulum, which is itself still at both ends; easing it again would whip the hand */
      const k = clamp01((s.th * s.dir + s.a0) / (s.a + s.a0)), from = s.free0 ? arc(s.free0, folded, smooth(s.clock / 0.3)) : folded;
      free = arc(from, [s.pivot + s.dir * s.d, 0, 0], k);
    } else if (s.mode === 'windup') {
      const t = s.clock / s.from.dur_s;
      free = arc(s.free0, folded, smooth(s.from.ahead ? t / HOME : t), s.from.ahead ? before : behind);
      /* and a little further forward on the way, past where its elbow has no side to bend to */
      if (s.from.ahead) free = add(free, [0, 0, 0.15 * Math.sin(Math.PI * clamp01(t / HOME))]);
    } else {
      if (s.free0) free = arc(s.free0, folded, smooth((s.clock - 0.06) / 0.6));
      if (s.reach > 0) free = arc(free, add(S, [s.dir * 0.2, 0.1, 0.28]), s.reach, before);
      /* every few seconds it taps the rule behind it */
      const t = s.clock % TAP_s - (TAP_s - 1);
      if (s.clock > TAP_s - 1 && t > 0 && !s.still) free = arc(free, [s.pivot - s.dir * 0.27, -0.01, 0], Math.sin(Math.PI * t) ** 2 * (1 - s.reach));
    }

    /* an arm as three directions: upper arm, forearm and hand */
    const solve = (k, hook) => {
      const S = shoulders[k], wrist = add(hook, scale(norm(sub(S, hook)), ARM.hand));
      /* Where the elbow goes: a direction carried round with the reach, from a reach the arm never has (r0, turned
         about). Unlike a fixed pole it can never line up with the arm and flip the elbow */
      const side = norm(sub(S, c)), d = norm(sub(wrist, S)), r0 = norm([-0.5 * side[0], 0, -0.5 * side[2] - 1]);
      const up = add(side, [0, 0.7, 0]), p0 = norm(sub(up, scale(r0, C.v.dot(up, r0))));
      const pole = sub(p0, scale(add(r0, d), C.v.dot(p0, d) / (1 + C.v.dot(r0, d))));
      const ik = C.twoBone(S, wrist, ARM.upper, ARM.fore, pole);
      return [norm(sub(ik.joint, S)), norm(sub(ik.end, ik.joint)), norm(sub(hook, wrist))];
    };
    const hooks = [], wrists = [], elbows = [];
    for (const k of [0, 1]) {
      const [upper, fore, hand] = solve(k, k === g ? on : free);
      elbows[k] = add(shoulders[k], scale(upper, ARM.upper));
      wrists[k] = add(elbows[k], scale(fore, ARM.fore));
      hooks[k] = add(wrists[k], scale(hand, ARM.hand));
    }
    const hip = add(c, [TORSO * Math.sin(s.lean), -TORSO * Math.cos(s.lean), 0]);
    /* the shoulders ride round a collar; the chest only twists, toward the viewer, and the box hangs on a swivel */
    return { centre: c, shoulders, elbows, wrists, hooks, hip, chest_yaw: -CHEST_TURN * Math.abs(Math.sin(s.psi)), box_yaw: 0 };
  }

  /* moves what was built from `from` out of a part's own frame: x along the shoulders, y up, z out of its chest,
     turned to the heading `psi`, tipped `th` about z, then set at `at` */
  function set(mesh, from, at, psi, th) {
    const v = mesh.v, cp = Math.cos(psi), sp = Math.sin(psi), ct = Math.cos(th), st = Math.sin(th);
    for (let i = from * 10; i < v.length; i += 10) for (const [k, o] of [[i, at], [i + 3, [0, 0, 0]]]) {
      const x = v[k] * cp - v[k + 2] * sp, z = v[k] * sp + v[k + 2] * cp, y = v[k + 1];
      v[k] = x * ct - y * st + o[0]; v[k + 1] = x * st + y * ct + o[1]; v[k + 2] = z + o[2];
    }
  }
  const part = (mesh, at, psi, th, build) => { const from = mesh.v.length / 10; build(); set(mesh, from, at, psi, th); };

  /* a round link with strokes along it */
  function link(mesh, p, q, r, material = C.METAL) {
    const from = mesh.v.length / 10;
    C.tube(mesh, [p, mix(p, q, 0.5), q].map((x) => [...x, r, r]), 3, { segments: 10, material });
    if (material === C.METAL) C.paint(mesh, from, material, (x, y, z, u, v, circ) => [u, v * circ, r]);
  }
  /* a joint drum turned about z: a raised rim and a hub */
  const drum = (mesh, at, r, deep) => {
    C.lathe(mesh, [[0, -deep], [r, -deep, 1], [r, deep, 1], [r * 0.78, deep, 1], [r * 0.74, deep * 0.7, 1], [r * 0.36, deep * 0.7, 1], [r * 0.3, deep * 1.3, 1], [0, deep * 1.3]],
      { at, axis: 'z', segments: 18 });
  };

  /* a hook round the rule point `at`, its stem toward the wrist; `shut` closes it over the rule */
  function hook(mesh, at, wrist, shut) {
    const down = Math.atan2(wrist[1] - at[1], wrist[0] - at[0]), R = 0.052, sweep = (shut ? 310 : 235) * RAD;
    const point = (a, r = R) => [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, at[2]];
    C.tube(mesh, Array.from({ length: 9 }, (_, i) => {
      const t = i / 8, w = lerp(0.022, 0.011, t);
      return [...point(down + t * sweep), w, w];
    }), 14, { segments: 8, material: 11 });
    link(mesh, wrist, point(down), 0.024, 11);
  }

  const CHEST = [[-0.085, 0.05], [0.085, 0.05], [0.125, 0.01], [0.115, -0.15], [0.07, -0.2], [-0.07, -0.2], [-0.115, -0.15], [-0.125, 0.01]];
  const BOX = [[-0.165, -0.105], [0.165, -0.105], [0.19, -0.13], [0.19, -0.232], [0.165, -0.255], [-0.165, -0.255], [-0.19, -0.232], [-0.19, -0.13]];

  function model(mesh, s) {
    if (!s) return mesh;
    const r = rig(s), c = r.centre;
    part(mesh, c, r.chest_yaw, s.lean, () => {
      C.prism(mesh, CHEST, 0.15);
      for (const z of [-1, 1]) {
        C.box(mesh, { at: [0, -0.07, z * 0.078], size: [0.11, 0.09, 0.008] }); /* a hatch */
        for (const [x, y] of [[-0.085, 0.015], [0.09, 0.02], [-0.075, -0.155], [0.07, -0.16]]) C.box(mesh, { at: [x, y, z * 0.078], size: [0.014, 0.014, 0.006], material: 11 });
      }
      C.lathe(mesh, [[0, 0.05], [0.048, 0.05, 1], [0.04, 0.075, 1], [0, 0.075]], { axis: 'y', segments: 14 });
      C.lathe(mesh, [[0, -0.32], [0.05, -0.32, 1], [0.05, -0.29, 1], [0.03, -0.285, 1], [0.03, -0.235, 1], [0.052, -0.23, 1], [0.052, -0.2, 1], [0, -0.2]], { axis: 'y', segments: 14 });
    });
    part(mesh, r.hip, r.box_yaw, s.phi, () => {
      C.bar(mesh, [0, 0.01, 0], [0, -0.11, 0], 0.028);
      C.prism(mesh, BOX, 0.17);
      for (const z of [-1, 1]) {
        /* vents, unevenly spaced, and the charge strip: the one thing in the accent */
        for (const t of C.row(7, { jitter: 0.6, seed: 5 })) C.box(mesh, { at: [-0.14 + 0.19 * t, -0.19, z * 0.087], size: [0.009, 0.075, 0.006], material: 11 });
        C.box(mesh, { at: [0, -0.133, z * 0.089], size: [0.25, 0.024, 0.008], material: 4 });
        C.box(mesh, { at: [0.11, -0.192, z * 0.087], size: [0.07, 0.07, 0.008] });
      }
    });
    for (const k of [0, 1]) {
      const [S, E, W] = [r.shoulders[k], r.elbows[k], r.wrists[k]];
      part(mesh, S, r.chest_yaw, s.lean, () => drum(mesh, [0, 0, 0], 0.08, 0.062));
      link(mesh, S, E, 0.034);
      link(mesh, E, W, 0.044);
      link(mesh, mix(E, W, 0.72), mix(E, W, 0.86), 0.053); /* a cuff */
      drum(mesh, E, 0.058, 0.048);
      drum(mesh, W, 0.034, 0.034);
      hook(mesh, r.hooks[k], W, k === s.grip);
    }
    return mesh;
  }

  /* the text twin; `value` is null when there is none */
  function describe(s, value) {
    if (value === null || !s) return 'Maintenance robot: no value yet, so it is not on the line.';
    if (value === 100 && s.mode === 'hang') return 'Maintenance robot at the end of the line: 100 percent, complete.';
    const at = `${percent(value)} percent`;
    if (s.mode === 'hang' || s.still) return `Maintenance robot hanging from the line at ${at}.`;
    return `Maintenance robot swinging along the line to ${at}.`;
  }

  /* how far along the rule the gripping hand is, in percent */
  const filled = (s, length_m) => Math.min(100, Math.max(0, (s.pivot / length_m + 0.5) * 100));
  C.brachiator = { percent, relength, filled, ARM, TORSO, BOOM, MASS_kg, PENDULUM_m, HALF_SWING_s, SPACING_m, VIEW, layout, parseValue, place, retarget, advance, still, rig, model, describe };
  if (!C.AtelierCreature) return;

  const style = document.createElement('style');
  style.textContent = `
    .line-brachiator__head { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-3); max-width: none; margin: 0 0 var(--space-3); }
    .line-brachiator__label { min-width: 0; font-size: var(--text-m); color: var(--ink); }
    .line-brachiator__value { font: var(--text-xl) var(--font-mono); font-variant-numeric: tabular-nums; white-space: nowrap; color: var(--ink); }
    .line-brachiator__value[data-unset] { font-size: var(--text-s); color: var(--ink-2); }
    .line-brachiator__rule { position: absolute; height: 0; }
    .line-brachiator__rule > i { position: absolute; top: -1px; border-top: 2px solid var(--line-strong); height: 0; }
    .line-brachiator__rule > .line-brachiator__track { left: -12px; right: -12px; }
    .line-brachiator__rule > .line-brachiator__done { left: 0; top: -3px; border-top: 6px solid var(--_creature-ink); }
    .line-brachiator__rule > b { position: absolute; bottom: 4px; height: 7px; border-left: 1px solid var(--line-strong); }
    .line-brachiator__rule > b::after { content: attr(data-at); position: absolute; bottom: 11px; left: 0; translate: -50% 0; font: var(--text-xs) var(--font-mono); color: var(--ink-2); }
    @media (forced-colors: active) { .line-brachiator__rule > i, .line-brachiator__rule > b { border-color: CanvasText; } }`;
  document.head.append(style);

  class LineBrachiator extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, 'value', 'label'];

    get animal() { return 'Maintenance robot'; }
    get action() { return 'Give it a swing'; }
    get view() { return { ...VIEW, span: (this.lay ??= layout(800)).span }; }

    /* the last valid `value`. An invalid one throws where it is set, and never again from a frame or a redraw */
    last = null;

    get value() { return this.last; }
    set value(n) {
      const v = parseValue(n);
      if (v === null) this.removeAttribute('value');
      else this.setAttribute('value', String(v));
    }
    get label() { return this.getAttribute('label') || 'Progress'; }

    xOf(value) { return this.lay.length_m * (value / 100 - 0.5); }

    connectedCallback() {
      /* a `value` set before the element was upgraded sits on it as its own property, hiding the one above */
      if (Object.hasOwn(this, 'value')) {
        const early = this.value;
        delete this.value;
        this.value = early;
      }
      super.connectedCallback();
    }

    disconnectedCallback() {
      this.rule_ro?.disconnect();
      super.disconnectedCallback();
    }

    init() {
      /* the rule needs no WebGL2: it follows the stage whether or not the drawing can start */
      this.rule_ro = new ResizeObserver(() => this.ruled());
      this.rule_ro.observe(this.stage);
      this.ruled();
      super.init();
    }

    refresh() {
      super.refresh();
      if (!this.knobs) return;
      /* motion is back: hang at the value at once, not swing out of the still pose */
      if (this.now?.still && !this.motionless) {
        this.reset();
        this.draw();
      }
      this.ruled();
    }

    markup() {
      this.lay ??= layout(800);
      super.markup();
      const el = (parent, tag, part) => { const e = parent.appendChild(document.createElement(tag)); if (part) e.className = `line-brachiator__${part}`; return e; };
      const head = this.insertBefore(document.createElement('p'), this.stage);
      head.className = 'line-brachiator__head';
      head.setAttribute('aria-hidden', 'true'); /* the progressbar carries the same two */
      this.title_el = el(head, 'span', 'label');
      this.readout = el(head, 'span', 'value');
      this.rule = el(this.stage, 'div', 'rule');
      this.rule.dataset.qaOverflow = ''; /* the track and the "0" and "100" overhang its two ends, inside the stage */
      el(this.rule, 'i', 'track');
      this.done = el(this.rule, 'i', 'done');
      for (const at of [0, 25, 50, 75, 100]) {
        const mark = el(this.rule, 'b');
        mark.style.left = `${at}%`;
        mark.dataset.at = at;
      }
      this.stage.setAttribute('role', 'progressbar');
      this.stage.setAttribute('aria-valuemin', '0');
      this.stage.setAttribute('aria-valuemax', '100');
      this.show();
    }

    /* the value as text and on the rule; neither needs the drawing, so it holds without WebGL */
    show() {
      const v = this.value, set_ = (name, x) => (x === null ? this.stage.removeAttribute(name) : this.stage.setAttribute(name, x));
      this.title_el.textContent = this.label;
      this.readout.textContent = v === null ? 'No value yet' : `${percent(v)}%`;
      this.readout.toggleAttribute('data-unset', v === null);
      this.fill();
      set_('aria-label', this.label);
      set_('aria-valuenow', v);
      set_('aria-valuetext', describe(this.now ?? null, v));
    }

    /* the fill goes where the gripping hand is and arrives with it; paused, it shows the value itself */
    fill() {
      const v = this.value, at = v !== null && this.now && !this.paused ? filled(this.now, this.lay.length_m) : v;
      this.done.style.width = `${at ?? 0}%`;
      this.done.hidden = !at;
    }

    /* lays the rule over the drawing: the same orthographic view, so the hooks are on it */
    ruled() {
      const w = this.stage.clientWidth, h = this.stage.clientHeight, [wide, tall] = this.lay.span;
      const unit = Math.min(w / wide, h / tall) * (this.knobs?.scale ?? 1), across = Math.cos((VIEW.yaw + this.turn) * RAD) * unit;
      this.rule.style.left = `${w / 2 + this.xOf(0) * across}px`;
      this.rule.style.width = `${this.lay.length_m * across}px`;
      this.rule.style.top = `${h / 2 + VIEW.at[1] * unit}px`;
    }

    fit() {
      const w = this.stage.clientWidth;
      if (w) {
        const lay = layout(w);
        /* a rule of a new length: the robot keeps its place on it and carries on */
        if (this.now) this.now = relength(this.now, lay.length_m / this.lay.length_m);
        this.lay = lay;
        this.stage.style.setProperty('--_creature-aspect', `${lay.span[0]} / ${lay.span[1]}`);
      }
      super.fit();
      this.ruled();
    }

    reset() { const v = this.value; this.now = v === null ? null : place(this.xOf(v)); }
    pose() { const v = this.value; this.now = v === null ? null : still(this.xOf(v), v); }
    step(dt_s, held) { if (this.now) this.now = advance(this.now, dt_s, held); }
    build(mesh) { model(mesh, this.now); return {}; }
    describe() { return describe(this.now, this.value); }

    /* a progressbar, not a picture: the label names it and the line is its value's text */
    say() {
      this.fill();
      const line = this.describe();
      if (this.caption.textContent !== line) this.caption.textContent = line;
      if (this.stage.getAttribute('aria-valuetext') !== line) this.stage.setAttribute('aria-valuetext', line);
    }

    /* with no value there is no figure, so nothing to swing or pause */
    sync() {
      const had = [this.act, this.pauser].find((b) => b && b === document.activeElement);
      super.sync();
      if (this.rule) this.fill();
      if (this.abort && this.knobs && this.value === null) {
        this.act.hidden = this.pauser.hidden = true;
        this.stop();
      }
      /* a button that goes away under focus would drop it to the page; the progressbar is what is left */
      if (had?.hidden) {
        this.stage.tabIndex = -1;
        this.stage.focus();
      }
    }

    attributeChangedCallback(name, was, raw) {
      if (name === 'value') this.last = parseValue(raw); /* throws on anything that is not a value */
      if (name !== 'value' && name !== 'label') {
        super.attributeChangedCallback(name);
        if (this.rule && name === 'turn') this.ruled();
        return;
      }
      if (!this.rule) return;
      if (name === 'value' && this.abort) {
        const v = this.value;
        if (v === null) this.now = null;
        else if (this.motionless) this.pose();
        else if (!this.now || !this.raf) this.now = place(this.xOf(v)); /* nothing to watch: it is simply there */
        else this.now = retarget(this.now, this.xOf(v));
        this.draw();
      }
      this.show();
      if (this.abort && this.ready) { this.say(); this.sync(); }
    }
  }
  C.AtelierCreature.define('line-brachiator', LineBrachiator);
})();
