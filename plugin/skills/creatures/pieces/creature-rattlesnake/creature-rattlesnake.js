/* <creature-rattlesnake>: a coiled rattlesnake that raises its head and rattles.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Proportions are design values, drawn by eye. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, scale, sub, norm, cross } = C.v;

  /* 50 a second is the average the research cites, up to about 90 when warm */
  const RATTLE_HZ = 50;
  /* 50 Hz on a 60 fps screen aliases to a lazy 10 Hz wobble, and copies of the rattle read as a smear. So the
     whip is shown slower: 12 a second is five frames a cycle, each one crisp. */
  const SHOWN_HZ = 12;
  const PERIOD_s = 10, RISE_AT_s = 6, RATTLE_AT_s = 6.8, SETTLE_AT_s = 8.8, TAU = Math.PI * 2;

  const smooth = (k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* the tail's true sideways position, -1..1 */
  const rattleOffset = (t_s) => Math.sin(TAU * RATTLE_HZ * t_s);
  /* the drawn shiver, `d` of body length down from the tail tip: it fades and lags as it runs back */
  const shake = (d, t_s) => 0.03 * Math.exp(-d / 0.28) * Math.sin(TAU * SHOWN_HZ * t_s - 12 * d);

  /* rattle beads from the tail outward: short, tapering */
  const SEGMENTS = [[0.031, 0.019], [0.028, 0.018], [0.025, 0.017], [0.022, 0.016], [0.018, 0.015], [0.013, 0.013]].map(([r, long]) => ({ r, long }));
  const TAIL_TOP = [0.47, 0.36, -0.2];
  /* joints of the rattle, base to tip; each bead trails the one before, so the whole thing whips */
  function rattlePath(t_s, level) {
    let at = [TAIL_TOP[0] + level * shake(0, t_s), TAIL_TOP[1], TAIL_TOP[2]];
    const out = [at];
    SEGMENTS.forEach(({ long }, i) => {
      const lean = -0.12 + level * 0.42 * Math.sin(TAU * SHOWN_HZ * t_s - 0.22 * i);
      at = add(at, [Math.sin(lean) * long, Math.cos(lean) * long, 0]);
      out.push(at);
    });
    return out;
  }

  /* the idle display: breathe, raise, rattle, settle */
  function cycle(t_s) {
    const t = ((t_s % PERIOD_s) + PERIOD_s) % PERIOD_s;
    return {
      raise: t < SETTLE_AT_s ? smooth((t - RISE_AT_s) / (RATTLE_AT_s - RISE_AT_s)) : 1 - smooth((t - SETTLE_AT_s) / (PERIOD_s - SETTLE_AT_s)),
      rattle: t >= RATTLE_AT_s && t < SETTLE_AT_s ? 1 : 0,
    };
  }

  /* body radius along the neck end of the spine, and the head's height off the ground */
  const R = 0.078;
  /* control points [x, y, z, radius], tail tip to neck: erect tail, 1.6 turns of coil, then the S of the forequarter */
  function controls(raise, breath) {
    const pts = [[...TAIL_TOP, 0.027], [0.485, 0.21, -0.21, 0.036], [0.49, 0.07, -0.17, 0.043]];
    const TURNS = 1.6, STEPS = 13;
    for (let i = 0; i <= STEPS; i++) {
      const k = i / STEPS, a = -0.45 + k * TURNS * TAU, r = lerp(0.47, 0.235, k);
      const thick = lerp(0.052, R, smooth(k * 2.4)) * (1 + breath * 0.035);
      pts.push([Math.cos(a) * r, thick * 0.9 + 0.035 * smooth(k * 1.6 - 0.5), Math.sin(a) * r * 0.82, thick]);
    }
    const low = [[-0.18, 0.17, -0.17, R], [0.0, 0.29, -0.15, 0.064], [0.0, 0.39, -0.02, 0.053], [-0.14, 0.4, 0.11, 0.044], [-0.28, 0.375, 0.2, 0.042]];
    const high = [[-0.14, 0.22, -0.17, R], [0.04, 0.42, -0.13, 0.064], [0.03, 0.6, -0.02, 0.052], [-0.13, 0.66, 0.09, 0.043], [-0.27, 0.66, 0.18, 0.042]];
    return pts.concat(low.map((p, i) => p.map((v, j) => lerp(v, high[i][j], raise))));
  }

  const HEAD_DIR = norm([-0.8, -0.04, 0.6]);
  const spine = (raise, breath) => C.resample(controls(raise, breath), 230).map((p) => [p[0], p[1], p[2], p[3] * 0.9, p[3]]);

  /* head stations: [along 0..1, half height, half width, lift] */
  const HEAD = [[0, 0.042, 0.044, 0], [0.16, 0.05, 0.076, 0.002], [0.36, 0.055, 0.104, 0.008], [0.55, 0.05, 0.088, 0.01],
    [0.72, 0.043, 0.064, 0.008], [0.88, 0.037, 0.049, 0.003], [0.97, 0.027, 0.034, 0], [1, 0.005, 0.008, 0]];
  const HEAD_LEN = 0.265;

  function head(mesh, neck, tongue) {
    const f = HEAD_DIR, side = norm(cross(f, [0, 1, 0])), up = cross(side, f);
    const at = (along, high = 0, wide = 0) => add(neck, add(scale(f, along * HEAD_LEN - 0.012), add(scale(up, high), scale(side, wide))));
    C.tube(mesh, HEAD.map(([s, h, w, lift]) => [...at(s, lift), h, w]), 34, { segments: 32, material: 3 });
    for (const e of [-1, 1]) {
      const eye = at(0.66, 0.024, e * 0.061), out = norm(add(scale(side, e), add(scale(f, 0.4), scale(up, 0.3))));
      C.blob(mesh, eye, out, 0.011, 0.021, 0.023, 4, 14);
      C.blob(mesh, add(eye, scale(out, 0.01)), out, 0.004, 0.02, 0.0055, 8);                             /* slit pupil */
      C.blob(mesh, add(add(eye, scale(out, 0.015)), scale(up, 0.009)), out, 0.002, 0.005, 0.005, 9);     /* catch light */
      C.blob(mesh, at(0.65, 0.043, e * 0.05), f, 0.034, 0.008, 0.019, 3);                               /* brow scale */
      C.blob(mesh, at(0.82, -0.004, e * 0.053), norm(add(scale(side, e), f)), 0.003, 0.009, 0.01, 8);    /* heat pit */
      C.blob(mesh, at(0.95, 0.01, e * 0.031), norm(add(scale(side, e), f)), 0.002, 0.007, 0.007, 8);     /* nostril */
    }
    if (tongue > 0.02) {
      const tip = (k, wide) => at(1 + k * 0.55 * tongue, -0.004 - 0.06 * k * k * tongue, wide);
      C.tube(mesh, [[...at(0.96, -0.008), 0.005, 0.009], [...tip(0.4, 0), 0.0045, 0.0075], [...tip(0.68, 0), 0.004, 0.0065]], 8, { segments: 6, material: 5 });
      for (const e of [-1, 1]) C.tube(mesh, [[...tip(0.66, 0), 0.004, 0.0045], [...tip(1, e * 0.034), 0.0008, 0.0008]], 4, { segments: 5, material: 5 });
    }
    C.mark(mesh, { centre: at(0.45), crown: at(0.45, 0.06), snout: at(1), eyeL: at(0.66, 0.024, -0.061), eyeR: at(0.66, 0.024, 0.061) });
  }

  /* nested hollow beads of keratin, flattened, pinched between so each reads on its own */
  function rattle(mesh, joints) {
    SEGMENTS.forEach(({ r, long }, i) => {
      const from = joints[i], way = scale(sub(joints[i + 1], from), 1 / long);
      const mid = (t) => add(from, scale(way, t * long));
      C.tube(mesh, [[...mid(-0.12), r * 0.4, r * 0.55], [...mid(0.34), r * 0.68, r], [...mid(0.7), r * 0.6, r * 0.88], [...mid(1.05), r * 0.36, r * 0.5]], 9, { segments: 14, material: 2, up: [0, 0, 1] });
    });
  }

  /* what a fast shutter would leave: thin arcs around the sweep, drawn half-tone */
  function arcs(mesh, joints) {
    const pivot = TAIL_TOP, reach = joints.length && SEGMENTS.reduce((s, x) => s + x.long, 0);
    for (const [out, from, to] of [[0.03, -0.72, 0.5], [0.056, -0.5, 0.28]]) {
      const points = Array.from({ length: 7 }, (_, i) => {
        const a = lerp(from, to, i / 6), thin = 0.0006 + 0.0026 * Math.sin(Math.PI * i / 6);
        return [pivot[0] + Math.sin(a) * (reach + out), pivot[1] + Math.cos(a) * (reach + out), pivot[2], thin, thin];
      });
      C.tube(mesh, points, 24, { segments: 5, material: 11 });
    }
  }

  const BANDS = 24; /* path points in the banded tail */

  /* The back stays up in the coil and on the head. Carrying the frame from either end alone turns the
     belly to the sky at the other, so the neck rolls from one to the other, as a snake's does.
     The coil's frame starts where the tail lies down, since "up" means nothing on the erect tail. */
  function ups(path) {
    const fromTail = [...C.frames(path.slice(0, BANDS + 1).reverse(), [0, 1, 0]).reverse()
      .map((f) => ({ ...f, side: scale(f.side, -1) })), ...C.frames(path.slice(BANDS), [0, 1, 0]).slice(1)], fromHead = C.frames([...path].reverse(), [0, 1, 0]).reverse();
    const from = Math.round(path.length * 0.66), to = path.length - 1;
    const h = fromHead[to], a = fromTail[to];
    // h was built looking backward, so only its up vector is comparable
    const roll = Math.atan2(C.v.dot(h.up, a.side), C.v.dot(h.up, a.up));
    return fromTail.map(({ up, side }, i) => {
      const angle = roll * smooth((i - from) / (to - from));
      return add(scale(up, Math.cos(angle)), scale(side, Math.sin(angle)));
    });
  }

  /* the shiver runs from the tail tip back down the body */
  function body(mesh, path, t_s, level) {
    let d = 0;
    const moved = path.map((p, i) => {
      if (i) d += Math.hypot(...sub(p, path[i - 1]).slice(0, 3));
      return [p[0] + level * shake(d, t_s), p[1], p[2], p[3], p[4]];
    });
    let u = 0;
    for (let i = 1; i <= BANDS; i++) u += Math.hypot(...sub(moved[i], moved[i - 1]));
    const up = ups(moved);
    C.loft(mesh, moved.slice(0, BANDS + 1), { segments: 20, material: 1, up: up.slice(0, BANDS + 1) });
    C.loft(mesh, moved.slice(BANDS), { segments: 30, material: 0, u0: u, up: up.slice(BANDS) });
  }

  const STILL = { raise: 1, rattle: 1, tongue: 1, breath: 0.5, shake_s: 1 / (4 * SHOWN_HZ) };

  C.rattlesnake = { RATTLE_HZ, SHOWN_HZ, SEGMENTS, PERIOD_s, rattleOffset, shake, rattlePath, cycle, spine: (raise, breath) => spine(raise, breath), STILL };
  if (!C.AtelierCreature) return;

  class CreatureRattlesnake extends C.AtelierCreature {
    get animal() { return 'Rattlesnake'; }
    get action() { return 'Rattle'; }
    get helmetFit() { return { r: 1.5, at: [.2, .05], neck: [-1, -.15], collar: 34 }; }
    get view() { return { yaw: 8, pitch: 27, at: [-0.02, 0.29, 0.02], span: [1.34, 1.0], radius: 0.8 }; }

    reset() { this.t_s = 0; this.pose_ = { raise: 0, rattle: 0, tongue: 0, breath: 0, shake_s: 0 }; }
    pose() { this.pose_ = { ...STILL }; }

    get busy() { return this.pose_.raise > cycle(this.t_s).raise + 1e-6; }
    step(dt_s, held) {
      this.t_s += dt_s;
      const auto = cycle(this.t_s), now = this.pose_;
      // held: the head comes up at once, and the rattle starts when it is most of the way there
      const want = held ? 1 : auto.raise;
      now.raise += Math.max(-dt_s / 1.2, Math.min(dt_s / 0.45, want - now.raise));
      now.rattle = held ? Number(now.raise > 0.35) : auto.rattle;
      now.breath = Math.sin(this.t_s * TAU / 6);
      const flick = this.t_s % 3.1;
      now.shake_s = this.t_s;
      now.tongue = flick < 0.45 ? Math.sin(flick / 0.45 * Math.PI) : 0;
    }

    build(mesh) {
      const now = this.pose_, path = spine(now.raise, now.breath);
      body(mesh, path, now.shake_s, now.rattle);
      head(mesh, path.at(-1).slice(0, 3), now.tongue);
      const joints = rattlePath(now.shake_s, now.rattle);
      rattle(mesh, joints);
      if (!now.rattle) return {};
      const trail = C.createMesh();
      arcs(trail, joints);
      return { ghosts: [trail] };
    }

    describe() {
      const now = this.pose_;
      if (now.rattle) return `Rattlesnake, head raised, rattling about ${RATTLE_HZ} times a second (drawn at ${SHOWN_HZ}, so the eye can follow it).`;
      if (now.raise > 0.05) return 'Rattlesnake, coiled, raising its head.';
      return 'Rattlesnake, coiled and breathing.';
    }
  }
  C.AtelierCreature.define('creature-rattlesnake', CreatureRattlesnake);
})();
