/* <creature-stegosaurus>: a Stegosaurus grazing, its plates catching a drifting light.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Limb and plate lengths in femurs from Maidment et al. 2015 (NHMUK PV R36730); the outline, gait-free timing
   and the thagomizer are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, scale, norm } = C.v;

  const FEMUR_mm = 868, TAU = Math.PI * 2;
  const HUMERUS = 0.52, ULNA = 0.47, TIBIA = 0.57;
  const BROWSE_s = 7, TAIL_s = 9, LIGHT_s = 12;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };

  /* plate height x length in mm, front to back. 1 and 14 and the lengths of 13 and 16 are interpolated:
     the paper has them poorly preserved. */
  const PLATES_mm = [[90, 40], [103, 45], [112, 54], [126, 57], [107, 167], [127, 181], [258, 200], [352, 280], [463, 368],
    [490, 465], [445, 447], [535, 460], [785, 540], [640, 470], [536, 440], [382, 330], [175, 193]];
  const FRONT_x = 2.55, BACK_x = -2.75;
  function plates() {
    /* spaced by their own lengths, so big plates get big gaps and the two rows overlap */
    const gaps = PLATES_mm.slice(1).map(([, l], i) => 0.09 + (l + PLATES_mm[i][1]) / 2 / FEMUR_mm);
    const fit = (FRONT_x - BACK_x) / gaps.reduce((s, g) => s + g, 0);
    let x = FRONT_x;
    return PLATES_mm.map(([h, l], i) => {
      if (i) x -= gaps[i - 1] * fit;
      return { x, high: h / FEMUR_mm, long: l / FEMUR_mm, side: i % 2 ? 1 : -1 };
    });
  }

  /* what the animal is doing at t_s: held is 0 grazing to 1 watching */
  function pose(t_s, held) {
    const k = smooth(held);
    return { t_s, held, head_y: lerp(0.6 + 0.07 * Math.sin(TAU * t_s / 3.5), 1.75, k), sweep: Math.sin(TAU * t_s / BROWSE_s) * (1 - k),
      swing: lerp(0.16 * Math.sin(TAU * t_s / TAIL_s), 0.75 * Math.sin(TAU * t_s / 2.6), k) };
  }
  const STILL = { t_s: 1.2, held: 0 };

  /* trunk from tail tip to the back of the skull: [x, y, half height, half width] */
  const TAIL = [[-4.3, 1.45, 0.025, 0.025], [-3.5, 1.56, 0.08, 0.065], [-2.6, 1.72, 0.15, 0.12], [-1.7, 1.9, 0.28, 0.22], [-0.85, 2.02, 0.47, 0.35]];
  const trunk = (p) => [...TAIL, [0, 2.06, 0.62, 0.48], [0.7, 1.86, 0.68, 0.55], [1.35, 1.52, 0.55, 0.45], [1.85, 1.2, 0.34, 0.28],
    [2.3, lerp(1.02, p.head_y, 0.55), 0.21, 0.18], [2.7, p.head_y, 0.15, 0.14]];
  const sampled = (p, n) => C.resample(trunk(p).map(([x, y, h, w]) => [x, y, 0, h, w]), n);
  const tail = (p) => sampled(p, 120).filter((q) => q[0] < -0.5).map(([x, y, z, h, w]) => [x, y, z, h, w]);

  function legs() {
    return [[true, 0.05, 1.68, -1], [true, 0.05, 1.68, 1], [false, 1.42, 1.14, -1], [false, 1.42, 1.14, 1]].map(([hind, x, y, side]) => {
      const out = side * (hind ? 0.42 : 0.4), stagger = side * (hind ? 0.2 : -0.14);
      const top = [x, y, out], want = [x + stagger, 0.27, out * 1.08];
      const { joint, end } = C.twoBone(top, want, hind ? 1 : HUMERUS, hind ? TIBIA : ULNA, [hind ? 1 : -1, 0, 0]);
      return { hind, side, top, knee: joint, ankle: end, toe: [end[0] + (hind ? 0.12 : 0.06), end[1] - 0.17, end[2]] };
    });
  }

  function leg(mesh, { hind, side, top, knee, ankle, toe }) {
    const at = (p, q, t, dx = 0) => [lerp(p[0], q[0], t) + dx, lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
    const [thigh, mid, shin] = hind ? [0.37, 0.2, 0.13] : [0.22, 0.15, 0.11];
    C.tube(mesh, [[...at(top, knee, -0.25), thigh * 0.45, 0.08], [...at(top, knee, 0.15, -0.05), thigh, hind ? 0.22 : 0.16], [...at(top, knee, 0.55), thigh * 0.8, 0.19],
      [...at(top, knee, 0.96), mid, mid * 0.85], [...at(knee, ankle, 0.35, -0.02), shin * 1.2, shin], [...at(knee, ankle, 0.85), shin, shin * 0.95],
      [...at(ankle, toe, 0.45), shin * 1.12, shin * 1.15], [...at(ankle, toe, 0.95, 0.02), shin * 1.3, shin * 1.32], [...at(ankle, toe, 1.3, 0.02), shin * 0.5, shin * 0.6]],
    60, { segments: 22, material: 6, up: [1, 0, 0], u0: 20 });
    for (const a of [-0.75, 0, 0.75]) { /* blunt hooves */
      const nail = [toe[0] + Math.cos(a) * shin * 1.25, toe[1] - 0.05, toe[2] + Math.sin(a) * shin * 1.25 * side];
      C.blob(mesh, nail, [1, -0.6, 0], 0.05, 0.028, 0.036, 2, 8);
    }
  }

  function head(mesh, y) {
    const HEAD = [[2.62, 0, 0.14, 0.13], [2.82, 0.0, 0.165, 0.155], [3.02, -0.015, 0.14, 0.12], [3.22, -0.04, 0.09, 0.07], [3.38, -0.06, 0.062, 0.046], [3.46, -0.075, 0.006, 0.006]];
    C.tube(mesh, HEAD.map(([x, dy, h, w]) => [x, y + dy, 0, h, w]), 34, { segments: 28, material: 6, u0: 10 });
    for (const z of [-1, 1]) {
      C.blob(mesh, [2.93, y + 0.055, z * 0.128], [0.3, 0, z], 0.022, 0.034, 0.04, 8, 14);
      C.blob(mesh, [2.945, y + 0.067, z * 0.15], [0.3, 0, z], 0.006, 0.01, 0.01, 9);
      C.tube(mesh, [[2.85, y + 0.09, z * 0.11, 0.018, 0.03], [2.94, y + 0.105, z * 0.13, 0.03, 0.038], [3.03, y + 0.08, z * 0.095, 0.015, 0.02]], 8, { segments: 8, material: 6 });
      C.tube(mesh, [[3.0, y - 0.07, z * 0.122, 0.008, 0.008], [3.22, y - 0.085, z * 0.075, 0.008, 0.008], [3.4, y - 0.08, z * 0.04, 0.005, 0.005]], 10, { segments: 5, material: 8 }); /* beak line */
      C.blob(mesh, [3.34, y - 0.025, z * 0.052], [1, 0, z], 0.008, 0.016, 0.022, 8);  /* nostril */
    }
    C.mark(mesh, { centre: [2.93, y, 0], crown: [2.93, y + 0.16, 0], snout: [3.46, y - 0.075, 0], eyeL: [2.93, y + 0.055, -0.15], eyeR: [2.93, y + 0.055, 0.15] });
  }

  /* height of the back at x */
  function topOf(path, x) {
    const q = path.reduce((best, r) => (Math.abs(r[0] - x) < Math.abs(best[0] - x) ? r : best));
    return q[1] + q[3];
  }

  /* a thin pointed slab standing on the back, leaning out to its own side */
  function plate(mesh, path, { x, high, long, side }) {
    const base = [x, topOf(path, x) - 0.09, side * 0.11], lean = [-0.16 * high, high + 0.05, side * 0.2 * high];
    const profile = [[0, 0.3, 0.05], [0.16, 0.4, 0.036], [0.42, 0.55, 0.026], [0.72, 0.38, 0.02], [0.9, 0.19, 0.014], [1.02, 0.015, 0.006]];
    /* small neck plates are narrow knobs, the big ones broad */
    const wide = Math.max(long, high * 0.45);
    C.loft(mesh, C.resample(profile.map(([k, w, t]) => [...add(base, scale(lean, k)), w * wide, t]), 16), { segments: 20, material: 12, up: [1, 0, 0] });
  }

  function spikes(mesh, path) {
    for (const [x, len] of [[-3.55, 0.78], [-4.0, 0.68]]) {
      for (const side of [-1, 1]) {
        const at = [x, topOf(path, x) - 0.1, side * 0.04], dir = norm([-0.55, 0.62, side * 0.62]);
        const p = (k, fat) => [...add(at, scale(dir, k * len)), fat, fat];
        C.tube(mesh, [p(0, 0.07), p(0.4, 0.048), p(0.75, 0.026), p(1, 0.003)], 12, { segments: 12, material: 2 });
      }
    }
  }

  /* the legs stand still and the shear passes them by, so they are built once */
  let standing;
  function stance() {
    if (standing) return standing;
    const mesh = C.createMesh();
    for (const l of legs()) leg(mesh, l);
    return (standing = mesh);
  }

  C.stegosaurus = { plates, pose, tail, legs, STILL };
  if (!C.AtelierCreature) return;

  const PLATES = plates();

  class CreatureStegosaurus extends C.AtelierCreature {
    get animal() { return 'Stegosaurus'; }
    get action() { return 'Disturb it'; }
    get helmetFit() { return { r: 1.45, at: [.2, 0], neck: [-1, -.15], collar: 34, zoom: .96 }; }
    get view() { return { yaw: 20, pitch: 9, at: [-0.4, 1.6, 0], span: [8.6, 4.15], radius: 4.6 }; }

    reset() { this.t_s = 0; this.watch = 0; }
    pose() { this.t_s = STILL.t_s; this.watch = STILL.held; }

    get busy() { return this.watch > 0; }
    step(dt_s, held) {
      this.t_s += dt_s;
      this.watch += clamp(Number(held) - this.watch, -dt_s / 1.6, dt_s / 1.1);
    }

    build(mesh) {
      const p = pose(this.t_s, this.watch), path = sampled(p, 150);
      C.loft(mesh, path, { segments: 40, material: 6 });
      head(mesh, p.head_y);
      for (const one of PLATES) plate(mesh, path, one);
      spikes(mesh, path);
      /* the tail swings behind the hips and the neck browses ahead of the shoulders */
      C.shear(mesh, (x) => p.swing * 1.5 * (Math.max(0, -0.6 - x) / 3.7) ** 1.6 + p.sweep * 0.45 * (Math.max(0, x - 1.6) / 1.8) ** 2);
      C.append(mesh, stance());
      return { light: 34 * Math.sin(TAU * this.t_s / LIGHT_s) };
    }

    describe() {
      if (this.watch > 0.5) return 'Stegosaurus with its head up, swinging the spikes on its tail.';
      return 'Stegosaurus grazing, seventeen plates along its back.';
    }
  }
  C.AtelierCreature.define('creature-stegosaurus', CreatureStegosaurus);
})();
