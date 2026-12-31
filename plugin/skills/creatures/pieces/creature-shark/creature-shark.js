/* <creature-shark>: a great white cruising, the tail sweeping and the body following.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Tail-beat 0.4 Hz (white sharks on ascents); the sweep of 0.2 of total length is a Caribbean reef shark's,
   not a white's. The outline and fins are drawn by eye. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add } = C.v;

  const TL = 4, TAU = Math.PI * 2;
  const BEAT_Hz = 0.4, BURST_Hz = 1.2, BURST_BEATS = 2, SWEEP = 0.2; /* peak to peak, share of TL */

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* sideways position at s (0 snout, 1 tail tip): a wave one body long running tailward, nearly still in front */
  const envelope = (s) => 0.05 + 0.95 * Math.max(0, (s - 0.2) / 0.8) ** 2;
  const lateral = (s, phase) => TL * SWEEP / 2 * envelope(s) * Math.sin(TAU * (phase - s));

  const rest = () => ({ phase: 0, turn: 0, burst: 0, attended: false });
  function advance(now, dt_s, held) {
    const burst = held && !now.attended ? BURST_BEATS : now.burst;
    const beats = dt_s * (burst > 0 ? BURST_Hz : BEAT_Hz);
    return { phase: now.phase + beats, burst: Math.max(0, burst - beats), attended: held,
      turn: now.turn + clamp(Number(held) - now.turn, -dt_s / 1.4, dt_s / 1.4) };
  }
  const STILL = { phase: 0.25, turn: 0.7, gape: 0.12 };
  const REST_gape = 0.06; /* all but shut until it is held */

  /* stations from the snout: [s, centre height, half height, half width] in world units */
  const BODY = [[0, -0.035, 0.012, 0.012], [0.035, -0.02, 0.105, 0.095], [0.09, -0.005, 0.2, 0.18], [0.17, 0, 0.3, 0.26],
    [0.27, 0, 0.385, 0.32], [0.37, 0, 0.4, 0.32], [0.48, 0, 0.36, 0.27], [0.6, 0, 0.27, 0.19], [0.7, 0, 0.18, 0.12],
    [0.79, 0.005, 0.09, 0.075], [0.85, 0.01, 0.052, 0.07], [0.89, 0.015, 0.05, 0.035]];
  const xOf = (s) => TL / 2 - s * TL;
  const sOf = (x) => (TL / 2 - x) / TL;

  /* a point on the skin: x along the body, deg round it (0 the back, 90 the near side), out from the surface */
  function skin(x, deg, out = 1.01) {
    const s = sOf(x), i = clamp(BODY.findIndex((r) => r[0] >= s), 1, BODY.length - 1), a = BODY[i - 1], b = BODY[i];
    const t = (s - a[0]) / (b[0] - a[0]), [y, h, w] = [1, 2, 3].map((j) => lerp(a[j], b[j], t));
    return [x, y + h * out * Math.cos(deg * Math.PI / 180), w * out * Math.sin(deg * Math.PI / 180)];
  }

  /* a flat blade between a leading and a trailing edge, root to tip */
  function fin(mesh, leading, trailing, thick) {
    const n = 14, a = C.resample(leading, n), b = C.resample(trailing, n);
    const ups = a.map((p, i) => C.v.sub(p, b[i]));
    ups[n - 1] = ups[n - 2]; /* the edges meet at the tip */
    const path = a.map((p, i) => {
      const chord = Math.hypot(...ups[i]), taper = 1 - 0.85 * i / (n - 1);
      return [...p.map((v, j) => (v + b[i][j]) / 2), i === n - 1 ? 0.004 : chord / 2, thick * taper];
    });
    C.loft(mesh, path, { segments: 20, material: 14, up: ups });
  }

  const line = (mesh, points, fat, material, rings = 16) =>
    C.tube(mesh, points.map((p, i) => [...p, i && i < points.length - 1 ? fat : fat * 0.4, i && i < points.length - 1 ? fat : fat * 0.4]), rings, { segments: 6, material });

  function fins(mesh) {
    /* crescent tail: the upper lobe a little the longer */
    fin(mesh, [[-1.33, 0.05, 0], [-1.62, 0.3, 0], [-1.86, 0.55, 0], [-2.02, 0.76, 0]], [[-1.56, -0.02, 0], [-1.72, 0.18, 0], [-1.86, 0.44, 0], [-2.02, 0.76, 0]], 0.04);
    fin(mesh, [[-1.33, -0.03, 0], [-1.58, -0.26, 0], [-1.78, -0.46, 0], [-1.93, -0.57, 0]], [[-1.56, 0.02, 0], [-1.66, -0.15, 0], [-1.76, -0.33, 0], [-1.93, -0.57, 0]], 0.035);
    fin(mesh, [[0.7, 0.34, 0], [0.5, 0.6, 0], [0.3, 0.8, 0], [0.12, 0.9, 0]], [[0.08, 0.3, 0], [0.18, 0.46, 0], [0.19, 0.66, 0], [0.12, 0.9, 0]], 0.045); /* first dorsal */
    fin(mesh, [[-0.76, 0.17, 0], [-0.88, 0.23, 0], [-0.97, 0.23, 0]], [[-0.96, 0.13, 0], [-0.93, 0.17, 0], [-0.97, 0.23, 0]], 0.015);
    fin(mesh, [[-0.84, -0.13, 0], [-0.95, -0.19, 0], [-1.04, -0.2, 0]], [[-1.02, -0.11, 0], [-1.0, -0.14, 0], [-1.04, -0.2, 0]], 0.015);
    for (const z of [-1, 1]) {
      const at = (x, y, out) => [x, y, z * out];
      fin(mesh, [at(1.0, -0.18, 0.22), at(0.72, -0.4, 0.55), at(0.4, -0.57, 0.83), at(0.04, -0.7, 1.02)],
        [at(0.48, -0.24, 0.2), at(0.34, -0.42, 0.48), at(0.2, -0.56, 0.73), at(0.04, -0.7, 1.02)], 0.045); /* pectorals */
      fin(mesh, [at(-0.12, -0.26, 0.1), at(-0.3, -0.38, 0.22), at(-0.48, -0.45, 0.3)], [at(-0.44, -0.24, 0.09), at(-0.43, -0.34, 0.18), at(-0.48, -0.45, 0.3)], 0.025);
    }
  }

  function face(mesh, gape) {
    for (const z of [-1, 1]) {
      const on = (x, deg, out) => skin(x, deg * z, out);
      for (let i = 0; i < 5; i++) { /* gill slits ahead of the pectoral */
        const x = 1.2 - i * 0.075;
        line(mesh, [on(x + 0.035, 68), on(x - 0.005, 92), on(x - 0.005, 112), on(x + 0.015, 126)], 0.008, 8);
      }
      /* a plain black eye sunk under a ridge: a white shark has no lid to close over it and shows no white */
      C.sculpt(mesh, 0, [{ at: on(1.64, 70, 1), r: 0.09, push: -0.016 }, { at: on(1.63, 56, 1), r: 0.09, push: 0.008 }]);
      C.blob(mesh, on(1.64, 70, 0.985), [1, 0, 0], 0.03, 0.028, 0.02, 8, 14);
      C.blob(mesh, on(1.652, 66, 1.075), [1, 0, 0], 0.005, 0.005, 0.004, 9);
      line(mesh, [on(1.87, 62), on(1.84, 82), on(1.82, 96)], 0.006, 8, 8);                  /* nostril */
      /* the mouth: a crescent under the snout, the jaw dropping round the body by the gape */
      /* a crescent under the snout whose corner drops again: level or rising, it reads as a grin */
      const upper = [[1.84, 160], [1.7, 134], [1.5, 120], [1.34, 126]];
      const drop = (k) => upper.map(([x, deg], i) => on(x - 0.04 * k * (i < 2), deg + k * gape * [20, 30, 20, 1][i], 1.012));
      for (let k = 0; k <= 5; k++) line(mesh, drop(k / 5), 0.012 + gape * 0.008, 8);
      const along = C.resample(drop(0), 13), under = C.resample(drop(1), 13);
      for (let i = 1; i < 11; i++) {
        const t = 0.55 + 0.45 * ((i * 7) % 3) / 2; /* uneven, in rows that keep replacing */
        const toward = (from, to, k, out) => from.map((v, j) => v + (to[j] - v) * k + (j === 2 ? out * z : 0));
        C.tube(mesh, [[...toward(along[i], under[i], 0, 0.014), 0.02, 0.012], [...toward(along[i], under[i], 0.62 * t, 0.024), 0.002, 0.002]], 3, { segments: 5, material: 7 });
        if (i % 2) C.tube(mesh, [[...toward(under[i], along[i], 0, 0.014), 0.013, 0.009], [...toward(under[i], along[i], 0.4 * t, 0.024), 0.002, 0.002]], 3, { segments: 5, material: 7 });
      }
    }
    const eye = (z) => skin(1.64, 70 * z, 0.99);
    C.mark(mesh, { centre: [1.45, 0, 0], crown: skin(1.45, 0, 1), snout: [xOf(0), -0.035, 0], eyeL: eye(-1), eyeR: eye(1) });
  }

  /* turn the whole animal: yaw toward the viewer, pitch nose up or down, about its middle */
  function swing(mesh, yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), v = mesh.v;
    for (let i = 0; i < v.length; i += 10) {
      for (const k of [i, i + 3]) {
        const x = v[k] * cp - v[k + 1] * sp, y = v[k] * sp + v[k + 1] * cp, z = v[k + 2];
        v[k] = x * cy - z * sy; v[k + 1] = y; v[k + 2] = x * sy + z * cy;
      }
    }
  }

  /* the trunk and fins as built straight never change, so they are built once */
  let straight;
  function parts() {
    if (straight) return straight;
    const trunk = C.createMesh(), fin_ = C.createMesh();
    C.loft(trunk, C.resample(BODY.map(([s, y, h, w]) => [xOf(s), y, 0, h, w]), 90), { segments: 40, material: 13 });
    fins(fin_);
    return (straight = { trunk, fins: fin_ });
  }

  C.shark = { TL, BEAT_Hz, BURST_Hz, envelope, lateral, rest, advance, STILL, REST_gape };
  if (!C.AtelierCreature) return;

  class CreatureShark extends C.AtelierCreature {
    get animal() { return 'Great white shark'; }
    get action() { return 'Make a pass'; }
    get helmetFit() { return { r: 1.3, at: [.2, 0], neck: [-1, 0], collar: 50 }; }
    get view() { return { yaw: 20, pitch: 15, at: [0, 0.14, 0], span: [4.8, 2.6], radius: 2.5, ground: false }; }

    connectedCallback() {
      this.aim = { x: 0, y: 0 };
      super.connectedCallback();
      const signal = this.abort.signal;
      this.stage.addEventListener('pointermove', (e) => {
        const r = this.stage.getBoundingClientRect();
        this.aim = { x: clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), y: clamp(1 - (e.clientY - r.top) / r.height * 2, -1, 1) };
      }, { signal });
      this.stage.addEventListener('pointerleave', () => { this.aim = { x: 0, y: 0 }; }, { signal });
    }

    reset() { this.swim = rest(); this.gape = REST_gape; this.facing = { x: 0, y: 0 }; }
    pose() { this.swim = { ...rest(), phase: STILL.phase, turn: STILL.turn }; this.gape = STILL.gape; this.facing = { x: 0, y: 0 }; }

    get busy() { return this.swim.burst > 0 || this.swim.turn > 0; }
    step(dt_s, held) {
      this.swim = advance(this.swim, dt_s, held);
      for (const k of ['x', 'y']) this.facing[k] += clamp(this.aim[k] - this.facing[k], -dt_s * 1.6, dt_s * 1.6);
      this.gape += clamp((held ? 0.75 : REST_gape) - this.gape, -dt_s, dt_s);
    }

    build(mesh) {
      const { phase, turn } = this.swim, eased = turn * turn * (3 - 2 * turn);
      /* loft the trunk from closely spaced rings, then bend everything at once */
      const built = parts();
      C.append(mesh, built.trunk);
      face(mesh, this.gape); /* the gape moves, and it shapes the trunk */
      C.append(mesh, built.fins);
      C.shear(mesh, (x) => lateral(clamp(sOf(x), 0, 1), phase) + eased * 0.35 * Math.max(0, 0.45 - sOf(x)) ** 2 * TL);
      swing(mesh, eased * (0.55 - 0.45 * this.facing.x), eased * 0.3 * this.facing.y);
      return {};
    }

    describe() {
      if (this.swim.burst > 0) return `Great white shark turning toward you, tail beating ${BURST_Hz} times a second.`;
      if (this.swim.turn > 0.5) return `Great white shark turned toward you, tail beating ${BEAT_Hz} times a second.`;
      return `Great white shark cruising, one tail beat every ${(1 / BEAT_Hz).toFixed(1)} seconds.`;
    }
  }
  C.AtelierCreature.define('creature-shark', CreatureShark);
})();
