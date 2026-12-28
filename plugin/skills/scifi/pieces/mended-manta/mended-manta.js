/* <mended-manta>: a manta ray with one living wing and one rebuilt as an open fin-ray frame, both on one travelling wave.
   Needs atelier.js, then ../../../creatures/assets/creature-geom.js, machine-geom.js and creature-base.js, loaded first.
   Stroke frequency, tip travel, size and the 30 degree twist are Fish et al. 2016
   (https://wordpress.lehigh.edu/kwm213/files/2017/01/Fish_2016-1smh7sk.pdf); lags, turn beats, outline and frame
   layout are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, norm } = C.v;

  const TAU = Math.PI * 2, RAD = Math.PI / 180, BY = [0, 1, 0];
  const BL = 1.85, HALF = 3.5 / 2, U = 0.36;
  const beatHz = (u) => 0.189 + 0.223 * u;
  const BEAT_Hz = beatHz(U);
  const TIP_m = 0.824 * BL / 2;                 /* half of the peak to peak travel */
  const LAG_span = 0.15, LAG_aft = 0.17;        /* cycles: at the tip, and per metre aft of the leading edge (tuned to the twist) */
  const ROOT_z = 0.3, TURN_s = 4.5, EYE_r = 0.054;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
  const range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

  /* Catmull-Rom through values at even steps of 0..1 */
  function curve(keys, s) {
    const n = keys.length - 1, x = clamp(s, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i;
    const a = keys[i], b = keys[i + 1], p = i ? keys[i - 1] : 2 * a - b, q = i + 2 <= n ? keys[i + 2] : 2 * b - a;
    return a + 0.5 * t * (b - p + t * (2 * p - 5 * a + 4 * b - q + t * (3 * (a - b) + q - p)));
  }
  /* x of the leading and trailing edge from the root (s 0) to the pointed tip (s 1) */
  const LEAD = [0.47, 0.4, 0.21, -0.07, -0.55], TRAIL = [-0.68, -0.48, -0.4, -0.42, -0.55];

  /* the one wing surface both sides are built on. side +1 is the frame, -1 living; s out along the half span,
     c from leading to trailing edge; `amp` scales the stroke */
  function wing(side, s, c, phase, amp = 1) {
    const lead = curve(LEAD, s), x = lerp(lead, curve(TRAIL, s), c);
    const y = TIP_m * amp * s ** 1.6 * Math.sin(TAU * (phase - LAG_span * s * s - LAG_aft * (lead - x)));
    /* a bent wing reaches less far out, so it never stretches */
    const z = ROOT_z + (HALF - ROOT_z) * s - y * y / (2 * (HALF - ROOT_z) * Math.max(s, 0.3));
    return [x, y, side * z];
  }

  /* ---- the banked turn (design beats) ---- */
  function turnAt(t) {
    if (!(t > 0 && t < TURN_s)) return { close: 0, amp: 1, roll_rad: 0, yaw_rad: 0 };
    const bank = smooth((t - 0.6) / 1.2) - smooth((t - 3.6) / 0.6);
    return {
      close: smooth(t / 0.6) - smooth((t - 3.6) / 0.9),
      amp: 1 - 0.5 * (smooth((t - 0.6) / 1.2) - smooth((t - 3.6) / 0.9)),
      roll_rad: RAD * (25 * bank - 3 * Math.sin(Math.PI * clamp((t - 4) / 0.5, 0, 1))),
      yaw_rad: RAD * 18 * (smooth((t - 1.2) / 2) - smooth((t - 3.6) / 0.9)),
    };
  }
  /* the tail follows the heading this much later, so a turn is only over once the tail is too */
  const TAIL_LAG_s = 0.45, SETTLED_s = TURN_s + TAIL_LAG_s;
  const rest = () => ({ phase: 0, t_s: SETTLED_s, attended: false });
  /* a new hover, focus or press asks for a turn; one under way finishes first */
  function advance(now, dt_s, held, pressed = false) {
    const asked = pressed || (held && !now.attended);
    const t_s = asked && now.t_s >= SETTLED_s ? dt_s : Math.min(SETTLED_s, now.t_s + dt_s);
    return { phase: now.phase + dt_s * BEAT_Hz, t_s, attended: held };
  }
  const STILL = { phase: 0.25 + LAG_span, t_s: SETTLED_s, attended: false };

  /* ---- the frame: a leading spar, a trailing beam and five fin rays between them ---- */
  const RAY_s = C.row ? C.row(5, { jitter: 0.5, seed: 7 }).map((p) => 0.02 + 0.9 * p) : [];
  /* a point of the frame's own surface. Steering slides the trailing beam aft, but not at either end where it is pinned */
  function framePoint(s, c, phase, turn) {
    const p = wing(1, s, c, phase, turn.amp);
    p[0] -= 0.09 * turn.close * c * Math.sin(Math.PI * s);
    return p;
  }
  function frame(phase, turn) {
    const point = (s, c) => framePoint(s, c, phase, turn);
    const spar = range(24).map((s) => point(s, 0)), trail = range(24).map((s) => point(s, 1));
    const rays = RAY_s.map((s0, i) => {
      const s1 = Math.min(0.98, s0 + 0.075), half = 0.16 * (1 - s0) + 0.025;
      /* two beams bowed apart, meeting on the spar and again on the trailing beam: the fin ray */
      const beam = (up) => range(14).map((c) => {
        const open = half * Math.sin(Math.PI * c ** 0.65);
        /* splayed along the span too, so the two still part when seen from above */
        return add(point(lerp(s0, s1, c), c), [0, up * open, -up * 0.45 * open]);
      });
      /* the two outer bays stay open: one rung a ray and no braces */
      return { s0, s1, half, rungs: i < 3 ? [2, 5, 8, 11] : [6], braced: i < 2, top: beam(1), bottom: beam(-1), at: (c) => point(lerp(s0, s1, c), c) };
    });
    return { spar, trail, rays };
  }

  /* a round member along `points`, radius from r0 to r1, hatched along its length */
  function rod(mesh, points, r0, r1 = r0, material = C.METAL, segments = 8) {
    const from = mesh.v.length / 10, n = points.length - 1;
    C.loft(mesh, points.map((p, i) => { const r = lerp(r0, r1, i / n); return [...p, r, r]; }), { segments, material });
    if (material === C.METAL) C.paint(mesh, from, material, (x, y, z, u, v, circ) => [u, v * circ, circ / 6]);
  }
  const pin = (mesh, at, r, long) => C.lathe(mesh, [[0, -long / 2], [r, -long / 2, 1], [r, long / 2, 1], [0, long / 2]], { at, axis: 'x', segments: 16 });

  /* a sheet through rows of points, normals turned toward `out` */
  function sheet(mesh, rows, material, uvw, out) {
    const n = rows.length, m = rows[0].length, base = mesh.v.length / 10;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = sub(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]);
      const b = sub(rows[i][Math.min(m - 1, j + 1)], rows[i][Math.max(0, j - 1)]);
      let nrm = norm(cross(a, b));
      /* at the pointed tip the rows close up and have no surface of their own */
      if (!(nrm[0] || nrm[1] || nrm[2])) nrm = out;
      else if (dot(nrm, out) < 0) nrm = scale(nrm, -1);
      mesh.v.push(...rows[i][j], ...nrm, ...uvw(rows[i][j], i, j), material);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  /* ---- skin: dark back, white markings, pale belly ----
     Painted as large scales (material 19), the one surface whose paleness runs smoothly from 0 to 1 */
  const BACK = 0.1, WHITE = 0.9;
  /* strokes run out along the span, so they cross the back and close up as the wing narrows. The coordinate is
     metres aft of the leading edge at the root, finer toward the trailing edge; x, s as on the wing */
  function strokeAt(x, s) {
    const lead = curve(LEAD, s), d = (lead - x) / (lead - curve(TRAIL, s) || 1) * lerp(1.15, 0.45, clamp(s, 0, 1));
    /* coarse enough that the strokes stay strokes at a few hundred pixels */
    return 0.62 * (d > 0 ? d * (1 + 0.25 * d) : d);
  }
  const stroked = (x, s) => [-(10 + strokeAt(x, s)), 1];
  /* light over the muscle behind the leading edge, dark in the trailing edge and in the crease at the root */
  function skinPale(x, a) {
    const s = Math.max(0, (a - ROOT_z) / (HALF - ROOT_z)), lead = curve(LEAD, s), c = clamp((lead - x) / (lead - curve(TRAIL, s) || 1), 0, 1);
    const muscle = 0.4 * Math.exp(-(((c - 0.22) / 0.17) ** 2) - (((a - 0.55) / 0.42) ** 2));
    const crease = 0.2 * Math.exp(-(((a - 0.3) / 0.07) ** 2));
    return clamp(BACK + muscle - 0.2 * smooth((c - 0.5) / 0.5) - crease, 0, 0.65);
  }
  function hidePaint(mesh, from, pale) {
    C.paint(mesh, from, C.SCUTE, (x, y, z) => [...stroked(x, 0), pale(x, y, z)]);
  }

  /* half the living wing's thickness: it swells at the shoulder and dies to nothing behind and at the tip */
  const thickness = (s, c) => (0.1 * (1 - s) ** 1.3 + 0.09 * Math.exp(-(((s - 0.17) / 0.14) ** 2)) + 0.014 * (1 - s))
    * 2.6 * Math.sqrt(c) * (1 - c);

  /* the living wing: two skins about the shared surface */
  function livingWing(mesh, phase) {
    for (const up of [1, -1]) {
      const at = (k) => k * k * 0.5 + k * 0.5; /* closer rows at the round leading edge */
      const rows = range(48).map((s) => range(22).map((k) => add(wing(-1, s, at(k), phase), [0, up * thickness(s, at(k)), 0])));
      sheet(mesh, rows, C.SCUTE, (p, i, j) => {
        const s = i / 48, a = ROOT_z + (HALF - ROOT_z) * s; /* metres out on the flat wing */
        return [...stroked(p[0], s), up < 0 ? 1 : skinPale(p[0], a)];
      }, [0, up, 0]);
    }
  }

  /* White markings, as [metres from the midline, x] along the front and rear edges: a shoulder patch that starts
     beside the midline and sweeps out and aft, its rear edge ragged, and a crescent at the wingtip.
     Shape by eye from https://commons.wikimedia.org/wiki/File:Manta_birostris-Thailand3.jpg */
  const SHOULDER = {
    front: [[0.06, 0.4], [0.13, 0.455], [0.25, 0.46], [0.37, 0.415], [0.49, 0.345], [0.62, 0.25], [0.73, 0.14], [0.84, 0.0]],
    back: [[0.06, 0.24], [0.11, 0.2], [0.17, 0.215], [0.23, 0.18], [0.29, 0.195], [0.35, 0.165], [0.41, 0.19], [0.47, 0.17], [0.54, 0.165], [0.6, 0.12], [0.66, 0.115], [0.75, 0.04], [0.84, 0.0]],
  };
  let edges; /* the two outlines rounded off: skin has no corners */
  const SPOTS = [[0.25, 0.105, 0.024], [0.41, 0.095, 0.014]];
  const edge = (pts, a) => {
    const at = pts.findIndex((q) => q[0] >= a), i = at < 0 ? pts.length - 1 : Math.max(1, at), [a0, x0] = pts[i - 1], [a1, x1] = pts[i];
    return lerp(x0, x1, clamp((a - a0) / (a1 - a0), 0, 1));
  };
  /* the skin of the living side at x and `a` metres from the midline, just proud of it */
  function onSkin(x, a, phase) {
    const lift = 0.007;
    if (a < 0.22) return [x, top(x, a) + lift, -a];
    const s = Math.max(0, (a - ROOT_z) / (HALF - ROOT_z)), lead = curve(LEAD, s), c = clamp((lead - x) / (lead - curve(TRAIL, s) || 1), 0, 1);
    const p = wing(-1, s, c, phase), skin = p[1] + thickness(s, c);
    /* over the join the wing root and the back both stand: lie on whichever is higher */
    return [x, Math.max(skin, a < 0.37 ? top(x, a) : -9) + lift, a < ROOT_z ? -a : p[2]];
  }
  /* each marking is its own thin piece of skin, so its edge is as sharp as its outline */
  function marking(mesh, rows) {
    sheet(mesh, rows.map((r) => r.map((q) => q[0])), C.SCUTE, (p, i, j) => [...stroked(p[0], rows[i][j][1]), WHITE], [0, 1, 0]);
  }
  function markings(mesh, phase) {
    const cell = (x, a) => [onSkin(x, a, phase), Math.max(0, (a - ROOT_z) / (HALF - ROOT_z))];
    edges ??= [SHOULDER.front, SHOULDER.back].map((p) => C.resample(p.map(([a, x]) => [a, x, 0]), 90));
    const [front, back] = edges, a0 = front[0][0], a1 = front.at(-1)[0];
    marking(mesh, range(68).map((t) => {
      const a = lerp(a0, a1, t);
      return range(5).map((k) => cell(lerp(edge(front, a), edge(back, a), k), a));
    }));
    for (const [a, x, r] of SPOTS) marking(mesh, range(3).map((k) => range(10).map((t) => cell(x + r * k * Math.cos(t * TAU), a + r * k * Math.sin(t * TAU)))));
    /* the wingtip: along the leading edge, thinning inboard */
    marking(mesh, range(16).map((t) => {
      const s = lerp(0.8, 0.985, t), deep = smooth(t * 1.6) * (0.5 + 0.09 * Math.sin(t * 29) + 0.05 * Math.sin(t * 67));
      return range(4).map((k) => [add(wing(-1, s, 0.02 + deep * k, phase), [0, thickness(s, 0.02 + deep * k) + 0.007, 0]), s]);
    }));
  }

  /* [x, half height, half width] from the pelvis to the broad blunt front of the head */
  const BODY = [[-0.84, 0.012, 0.03], [-0.72, 0.045, 0.12], [-0.45, 0.11, 0.27], [-0.1, 0.165, 0.35], [0.25, 0.165, 0.37],
    [0.48, 0.125, 0.31], [0.63, 0.095, 0.255], [0.74, 0.072, 0.215], [0.765, 0.04, 0.18], [0.768, 0.002, 0.15]];
  const at_x = (x, j) => {
    const i = clamp(BODY.findIndex((r) => r[0] >= x), 1, BODY.length - 1), a = BODY[i - 1], b = BODY[i];
    return lerp(a[j], b[j], clamp((x - a[0]) / (b[0] - a[0]), 0, 1));
  };
  const top = (x, z) => at_x(x, 1) * Math.sqrt(Math.max(0, 1 - (z / at_x(x, 2)) ** 2));

  const MOUTH = [[0.772, 0.022, -0.15], [0.772, 0.022, 0.15]];
  /* the right head fin: [x, y, z, half width]. A flat blade from the corner of the mouth, rolled a little and
     turned down at its round end (https://commons.wikimedia.org/wiki/File:Giant_oceanic_manta_ray.jpg) */
  const LOBE = { thick: 0.018, points: [[0.66, -0.006, 0.19, 0.068], [0.79, -0.012, 0.218, 0.068], [0.9, -0.028, 0.224, 0.07], [0.99, -0.055, 0.216, 0.07], [1.045, -0.09, 0.2, 0.062]] };
  LOBE.tip = LOBE.points.at(-1).slice(0, 3);
  function headFin(mesh, side) {
    const spine = C.resample(LOBE.points, 22), n = spine.length;
    for (const face of [1, -1]) {
      const rows = spine.map((p, i) => {
        const t = i / (n - 1), ahead = norm(sub(spine[Math.min(n - 1, i + 1)].slice(0, 3), spine[Math.max(0, i - 1)].slice(0, 3)));
        const out = norm(cross(ahead, BY)), over = cross(out, ahead), round = Math.sqrt(Math.max(0.01, 1 - t ** 16));
        const twist = 0.25 + 0.45 * t; /* the outer edge lifts toward the tip, the inner one rolls under */
        return range(10).map((k) => {
          const v = 2 * k - 1, turn = twist + v * 0.9, half = LOBE.thick / 2 * Math.sqrt(Math.max(0.08, 1 - v * v));
          /* an arc of 1.8 radians across the blade */
          const r = p[3] * round / 0.9;
          const across = r * (Math.sin(turn) - Math.sin(twist)), up = r * (Math.cos(turn) - Math.cos(twist)) + face * half;
          const q = add(add(p.slice(0, 3), scale(out, across)), scale(over, up));
          return [q[0], q[1], side * q[2]];
        });
      });
      sheet(mesh, rows, C.SCUTE, (q, i, k) => [-(10 + 0.0085 * k), 1, face < 0 ? 0.85 : k < 3 ? 0.75 : BACK + 0.12], [0, face, 0]);
    }
  }
  const EYE_at = [0.645, 0.042, 0.256];

  /* body, head, fins and collar never change shape: built once */
  let still;
  function trunk() {
    if (still) return still;
    const mesh = C.createMesh();
    C.tube(mesh, BODY.map(([x, h, w]) => [x, 0, 0, h, w]), 60, { segments: 40 });
    hidePaint(mesh, 0, (x, y, z) => (y < -0.005 ? 1 : x > 0.75 ? 0 : skinPale(x, Math.abs(z))));
    /* the machine side of the body ends in a flat face, under the collar */
    for (let i = 0; i < mesh.v.length; i += 10) if (mesh.v[i + 2] > ROOT_z) { mesh.v[i + 2] = ROOT_z; mesh.v.splice(i + 3, 3, 0, 0, 1); }
    for (const side of [-1, 1]) headFin(mesh, side);
    /* a wide straight mouth between the lobes */
    C.tube(mesh, [MOUTH[0], [0.782, 0.022, 0], MOUTH[1]].map((p, i) => [...p, i === 1 ? 0.018 : 0.01, i === 1 ? 0.01 : 0.007]), 14, { segments: 8, material: 8 });
    const eyes = [-1, 1].map((side) => [EYE_at[0], EYE_at[1], side * EYE_at[2]]);
        /* a small dark eye under its lids, sunk in the side of the head: the lids' strokes run round it */
    [-1, 1].forEach((side, i) => C.eye(mesh, { at: eyes[i], out: [0, 0.75, side], r: EYE_r, tone: 0.3, lid: 0.24, under: 0.12, glint: false,
      skin: (m, from) => C.paint(m, from, C.SCUTE, (x, y, z, u, v, circ) => [-(10 + v * circ * 0.7), 1, 0.5]) }));
    /* the little fin at the root of the tail, and the pelvic lobes */
    const fin = mesh.v.length / 10;
    C.loft(mesh, [[-0.64, 0.04, 0, 0.08, 0.018], [-0.72, 0.1, 0, 0.045, 0.012], [-0.79, 0.14, 0, 0.004, 0.003]], { segments: 12, up: [1, 0, 0] });
    for (const side of [-1, 1]) C.blob(mesh, [-0.77, 0, side * 0.08], [-1, 0, side * 0.3], 0.1, 0.014, 0.045, 0, 10);
    hidePaint(mesh, fin, () => BACK);

    /* the collar: a rail bolted along the seam, a hinge at each end of the frame */
    const front = curve(LEAD, 0), back = curve(TRAIL, 0);
    const rail = range(20).map((t) => { const x = lerp(back, front, t); return [x, Math.max(0.012, top(x, ROOT_z - 0.07)) , ROOT_z]; });
    const from = mesh.v.length / 10;
    C.loft(mesh, rail.map((p, i) => { const end = i === 0 || i === rail.length - 1; return [...p, end ? 0.03 : 0.052, end ? 0.04 : 0.072]; }), { segments: 16 });
    C.paint(mesh, from, C.METAL, (x, y, z, u, v, circ) => [u, v * circ, 0.05]);
    for (const p of C.row(7, { jitter: 0.4, seed: 3 })) {
      const [x, y] = rail[Math.round(p * 20)];
      C.blob(mesh, [x, y + 0.05, ROOT_z - 0.03], [0, 1, 0], 0.014, 0.018, 0.018, 8, 8);
    }
    pin(mesh, [front, 0, ROOT_z], 0.085, 0.13);
    pin(mesh, [back, 0, ROOT_z], 0.055, 0.1);
    /* the transponder, the one spot of accent */
    const dome = [0.06, top(0.06, ROOT_z - 0.07) + 0.062, ROOT_z];
    C.lathe(mesh, [[0.066, -0.02], [0.06, 0.012, 1], [0.04, 0.014]], { at: dome, segments: 16 });
    C.blob(mesh, add(dome, [0, 0.022, 0]), [0, 1, 0], 0.032, 0.042, 0.042, 4, 12);

    C.mark(mesh, { centre: [0.57, 0, 0], crown: [0.57, top(0.57, 0), 0], snout: [MOUTH[0][0], 0, 0], eyeL: eyes[0], eyeR: eyes[1] });
    return (still = mesh);
  }

  function machineWing(mesh, phase, turn) {
    const { spar, trail, rays } = frame(phase, turn);
    rod(mesh, spar, 0.075, 0.014, C.METAL, 12);
    rod(mesh, trail, 0.032, 0.01);
    rays.forEach((ray, i) => {
      const r = 0.026 - 0.011 * ray.s0;
      rod(mesh, ray.top, r, r * 0.6);
      rod(mesh, ray.bottom, r, r * 0.6);
      for (const k of ray.rungs) rod(mesh, [ray.top[k], ray.bottom[k]], r * 0.5, r * 0.5, C.METAL, 6);
      /* hinge pins where the ray is bolted to the two beams */
      pin(mesh, ray.top[0], (i < 3 ? 0.058 : 0.046) - 0.03 * ray.s0, 0.07 - 0.03 * ray.s0);
      pin(mesh, ray.top.at(-1), 0.032 - 0.014 * ray.s0, 0.045);
      /* braces, turn about, in the plane of the wing */
      const next = rays[i + 1];
      if (ray.braced) rod(mesh, i % 2 ? [ray.at(0.68), next.at(0.14)] : [ray.at(0.14), next.at(0.68)], r * 0.62, r * 0.62, C.METAL, 6);
    });
    rod(mesh, [rays[0].at(0.5), [-0.2, 0.03, ROOT_z]], 0.015, 0.015, C.METAL, 6);
  }

  /* the whip tail: a thick root inside the pelvis, then a fine lash lying in a slight curve, trailing a little
     behind the body's bob and its turn */
  function tailPath(phase, swing) {
    const long = 1.11 + 0.1; /* 0.6 body lengths aft of the pelvis */
    return range(20).map((t) => [-0.7 - long * t,
      0.012 + 0.06 * t * t * Math.sin(TAU * (phase - 0.45 - 0.2 * t)),
      swing * t * t + 0.17 * t * t + 0.055 * t * Math.sin(TAU * (phase - 0.8 * t)),
      0.005 + 0.047 * (1 - t) ** 3]);
  }
  function tail(mesh, phase, swing) {
    const from = mesh.v.length / 10;
    C.loft(mesh, tailPath(phase, swing).map(([x, y, z, r]) => [x, y, z, r, r * (1 + 14 * Math.max(0, r - 0.02))]), { segments: 10 });
    /* strokes run the length of the lash: rings made it read as a cable */
    C.paint(mesh, from, C.SCUTE, (x, y, z, u, v, circ) => [-(10 + v * circ * 0.6), 1, BACK]);
  }

  function model(mesh, now) {
    const turn = turnAt(now.t_s), body = C.createMesh();
    C.append(body, trunk());
    livingWing(body, now.phase);
    markings(body, now.phase);
    machineWing(body, now.phase, turn);
    tail(body, now.phase, turnAt(now.t_s - TAIL_LAG_s).yaw_rad - turn.yaw_rad);
    /* the body rides opposite the wings, rolls toward the frame's side and swings its head round */
    const bob = -0.045 * Math.sin(TAU * (now.phase - LAG_span));
    const cr = Math.cos(turn.roll_rad), sr = Math.sin(turn.roll_rad), cy = Math.cos(turn.yaw_rad), sy = Math.sin(turn.yaw_rad);
    const v = body.v;
    for (let i = 0; i < v.length; i += 10) {
      for (const k of [i, i + 3]) {
        const x = v[k], y = v[k + 1] * cr - v[k + 2] * sr, z = v[k + 1] * sr + v[k + 2] * cr;
        v[k] = x * cy - z * sy; v[k + 1] = y; v[k + 2] = x * sy + z * cy;
      }
      v[i + 1] += bob;
    }
    C.append(mesh, body);
    return mesh;
  }

  const VIEW = { yaw: -72, pitch: 58, at: [-0.31, -0.17, -0.07], span: [3.57, 2.76], radius: 2.4, ground: false };

  C.manta = { SHOULDER, strokeAt, tailPath, BL, U, BEAT_Hz, ROOT_z, TURN_s, RAY_s, EYE_r, MOUTH, LOBE, STILL, VIEW, beatHz, wing, turnAt, frame, rest, advance, model };
  if (!C.AtelierCreature) return;

  class MendedManta extends C.AtelierCreature {
    get animal() { return 'Manta ray with a mended wing'; }
    get action() { return 'Bank right'; }
    get view() { return VIEW; }

    reset() { this.swim = rest(); this.pressed_s = 0; this.posed = false; }
    pose() { this.swim = { ...STILL }; this.posed = true; }

    /* leaving the still, a pointer already there or a press made on it asks for nothing */
    refresh() {
      super.refresh(); // first: it is what reads whether the theme holds motion still
      if (this.posed && !this.motionless) {
        this.posed = false;
        this.swim.attended = this.held;
        this.pressed_s = this.burst_s;
      }
    }

    step(dt_s, held) {
      /* a press raises burst_s again, so the button works while it still has focus */
      const pressed = this.burst_s > this.pressed_s;
      this.pressed_s = this.burst_s;
      this.swim = advance(this.swim, dt_s, held, pressed);
    }
    build(mesh) { model(mesh, this.swim); return {}; }

    describe() {
      const every = `once every ${(1 / BEAT_Hz).toFixed(1)} seconds`;
      if (this.swim.t_s < TURN_s) return `Manta ray banking right: the frame's struts close up and its stroke shrinks, while the living wing keeps beating ${every}.`;
      return `Manta ray cruising, left wing living and right wing an open frame, both beating ${every}.`;
    }
  }
  C.AtelierCreature.define('mended-manta', MendedManta);
})();
