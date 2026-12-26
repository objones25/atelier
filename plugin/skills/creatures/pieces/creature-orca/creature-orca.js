/* <creature-orca>: an adult male orca swimming, flukes going up and down, surfacing to blow.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Tail beat 0.55 Hz and 23 s under water (Spina et al. 2024); fluke sweep 0.2 of length (Fish 1998, smaller toothed
   whales). Dorsal 0.30, pectoral 0.2 and depth 0.22 of length are estimates; the outline is drawn by eye. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, scale } = C.v;

  const TL = 4, TAU = Math.PI * 2;
  const BEAT_Hz = 0.55, SWEEP = 0.2, BREATH_s = 23, SURFACE_s = 2, BLOW_AT_s = 0.55, BLOW_s = 1;
  const DORSAL_m = 0.3 * TL, PECTORAL_m = 0.2 * TL;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* up-down position at s (0 snout, 1 fluke tip): a wave running tailward, the front third nearly still */
  const envelope = (s) => 0.04 + 0.96 * Math.max(0, (s - 0.25) / 0.75) ** 2;
  const heave = (s, phase) => TL * SWEEP / 2 * envelope(s) * Math.sin(TAU * (phase - 0.8 * s));

  /* the flukes hang stiff from the tail stock: they ride its end and tip with it, a third as steeply */
  const ROOT_x = -1.55;
  function flukeHeave(x, phase) {
    const s = (TL / 2 - ROOT_x) / TL, E = 1e-3;
    const slope = (heave(s - E, phase) - heave(s + E, phase)) / (2 * E * TL);
    return heave(s, phase) + clamp(slope / 3, -0.28, 0.28) * (x - ROOT_x);
  }

  /* since_s counts from the start of the last surfacing */
  const rest = () => ({ phase: 0, since_s: 12, attended: false });
  function advance(now, dt_s, held) {
    const since_s = held && !now.attended ? dt_s : (now.since_s + dt_s) % BREATH_s;
    return { phase: now.phase + dt_s * BEAT_Hz, since_s, attended: held };
  }
  function breath(since_s) {
    const t = since_s / SURFACE_s, age = (since_s - BLOW_AT_s) / BLOW_s;
    return {
      rise: t < 1 ? Math.sin(Math.PI * t) ** 2 : 0,
      pitch_rad: t < 1 ? 0.17 * Math.sin(TAU * t) * Math.sin(Math.PI * t) : 0, /* nose first, then it rolls over */
      blow: age >= 0 && age <= 1 ? age : null,
    };
  }
  const STILL = { phase: 0.25 + 0.8, since_s: 12 };

  /* stations from the snout: [s, centre height, half height, half width] */
  /* a blunt cone: the melon fills the forehead */
  const BODY = [[0, -0.08, 0.008, 0.008], [0.006, -0.08, 0.085, 0.085], [0.028, -0.048, 0.175, 0.152], [0.07, -0.012, 0.275, 0.235], [0.15, 0, 0.36, 0.31],
    [0.27, 0, 0.43, 0.36], [0.4, 0, 0.44, 0.36], [0.52, 0, 0.39, 0.31], [0.64, 0, 0.28, 0.21], [0.75, 0.005, 0.16, 0.12],
    [0.84, 0.01, 0.09, 0.065], [0.91, 0.012, 0.055, 0.05]];
  const xOf = (s) => TL / 2 - s * TL;
  const sOf = (x) => (TL / 2 - x) / TL;
  const station = (s) => {
    const i = clamp(BODY.findIndex((r) => r[0] >= s), 1, BODY.length - 1), a = BODY[i - 1], b = BODY[i];
    return [1, 2, 3].map((j) => lerp(a[j], b[j], clamp((s - a[0]) / (b[0] - a[0]), 0, 1)));
  };
  /* a point on the skin: deg round the body from the back (90 the near side) */
  function skin(s, deg, out = 1.01) {
    const [y, h, w] = station(s);
    return [xOf(s), y + h * out * Math.cos(deg * Math.PI / 180), w * out * Math.sin(deg * Math.PI / 180)];
  }

  /* the pattern: +1 white, -1 grey saddle, 0 black */
  /* the eye small, just below and ahead of the patch; the mouth on the skull's ratios from it (creature-geom SKULLS) */
  const EYE = { s: 0.108, deg: 85, r: 0.034 }, PATCH = { s: 0.175, deg: 60 }, SADDLE = { s: 0.6, deg: 20 };
  /* [s, degrees from the back below which the belly is white] */
  const BELLY = [[0, 113], [0.087, 100], [0.14, 128], [0.3, 142], [0.5, 140], [0.58, 122], [0.64, 84], [0.7, 82], [0.76, 140], [0.86, 165], [1, 200]];
  function paintAt(s, deg) {
    const i = clamp(BELLY.findIndex((r) => r[0] >= s), 1, BELLY.length - 1), a = BELLY[i - 1], b = BELLY[i];
    const belly = 0.5 + (deg - lerp(a[1], b[1], (s - a[0]) / (b[0] - a[0]))) / 14;
    const patch = 0.5 + 2.4 * (1 - Math.hypot((s - PATCH.s) / 0.062, (deg - PATCH.deg + (s - PATCH.s) * 90) / 14));
    const white = clamp(Math.max(belly, patch), 0, 1);
    if (white > 0) return white;
    const saddle = 0.5 + 2 * (1 - Math.hypot((s - SADDLE.s + (deg - SADDLE.deg) * 0.0009) / 0.07, (deg - SADDLE.deg + 10) / 48));
    return saddle > 0 ? -Math.min(1, saddle) : 0;
  }

  /* [s, degrees from the back]: from the tip of the snout up to the corner, all but straight */
  const corner_s = EYE.s * C.SKULLS.orca.gape / C.SKULLS.orca.eye;
  const GAPE = C.gapeLine([0.016, -110], [corner_s, -99], { bow: 2.5 }).map(([s, up]) => [s, -up]);

  const line = (mesh, points, fat, material, rings = 14) =>
    C.tube(mesh, points.map((p, i) => { const r = i && i < points.length - 1 ? fat : fat * 0.35; return [...p, r, r]; }), rings, { segments: 6, material });

  /* one fluke's edges, [x, out from the midline]: a crescent swept back to a point */
  const FLUKE = {
    leading: [[-1.5, 0.02], [-1.58, 0.22], [-1.72, 0.43], [-1.92, 0.57], [-2.16, 0.65]],
    trailing: [[-1.84, 0], [-1.98, 0.14], [-1.97, 0.3], [-1.99, 0.46], [-2.16, 0.65]],
  };

  /* a flat blade between a leading and a trailing edge, root to tip, painted by colour(y) */
  function fin(mesh, leading, trailing, thick, colour = () => 0, grain) {
    const n = 18, a = C.resample(leading, n), b = C.resample(trailing, n);
    const ups = a.map((p, i) => C.v.sub(p, b[i]));
    ups[n - 1] = ups[n - 2]; /* the edges meet at the tip */
    const path = a.map((p, i) => {
      const chord = Math.hypot(...ups[i]), taper = 1 - 0.8 * i / (n - 1);
      return [...p.map((v, j) => (v + b[i][j]) / 2), i === n - 1 ? 0.004 : chord / 2, thick * taper];
    });
    const from = mesh.v.length / 10;
    C.loft(mesh, path, { segments: 20, up: ups });
    C.paint(mesh, from, C.TWO_TONE, (x, y, z, u, v, circ) => [u, grain ? grain(x, z) : Math.abs(v - 0.5) * circ, colour(y)]);
  }

  /* flukes lie flat: notched in the middle, white underneath */
  function flukes(mesh) {
    for (const z of [-1, 1]) {
      const at = ([x, out]) => [x, 0.012, z * out];
      fin(mesh, FLUKE.leading.map(at), FLUKE.trailing.map(at), 0.035, (y) => (y < 0.012 ? 1 : 0), (x, z) => 0.75 * x + 0.35 * Math.abs(z)); /* wide-set strokes across the blade, swept like its edge */
    }
  }

  function fins(mesh) {
    /* the male's tall straight dorsal */
    fin(mesh, [[0.56, 0.36, 0], [0.4, 0.8, 0], [0.24, 1.26, 0], [0.04, 1.62, 0]], [[-0.18, 0.32, 0], [-0.04, 0.72, 0], [0.01, 1.2, 0], [0.04, 1.62, 0]], 0.06);
    for (const z of [-1, 1]) {
      const at = (x, y, out) => [x, y, z * out];
      fin(mesh, [at(1.02, -0.2, 0.26), at(0.95, -0.42, 0.6), at(0.68, -0.57, 0.86), at(0.4, -0.6, 0.86)],
        [at(0.54, -0.24, 0.26), at(0.36, -0.38, 0.4), at(0.24, -0.53, 0.62), at(0.4, -0.6, 0.86)], 0.07);
    }
  }

  /* the melon, a brow and the socket the eye sits in, then the eye itself */
  function face(mesh) {
    const eyes = [-1, 1].map((z) => skin(EYE.s, EYE.deg * z, 1));
    C.sculpt(mesh, 0, [
      { at: skin(0.05, 0, 1), r: 0.27, push: 0.03 },
      ...eyes.flatMap((at, i) => [
        { at, r: 0.1, push: -0.022 },
        { at: add(at, [-0.01, 0.075, (2 * i - 1) * -0.02]), r: 0.095, push: 0.018 },
      ]),
    ]);
    const marks = [];
    [-1, 1].forEach((z, i) => {
      const at = skin(EYE.s, EYE.deg * z, 0.975);
      marks.push(at);
      C.eye(mesh, { at, out: [0.22, 0.08, z], r: EYE.r, tone: 0.45, lid: 0.28, under: 0.16, glint: false,
        skin: (m, from) => C.paint(m, from, C.TWO_TONE, (x, y, zz, u, v, circ) => [u, v * circ, 0]) });
      line(mesh, GAPE.map(([s, deg]) => skin(s, deg * z, 1.012)), 0.0065, 8, 16);
    });
    line(mesh, [skin(0.135, -6, 1.005), skin(0.145, 0, 1.01), skin(0.135, 6, 1.005)], 0.012, 8, 8); /* blowhole */
    C.mark(mesh, { centre: [xOf(0.115), 0, 0], crown: skin(0.115, 0), snout: [xOf(0), -0.08, 0], eyeL: marks[0], eyeR: marks[1] });
  }

  /* slides every vertex up by offset(x): built straight, then bent. Normals follow. */
  function bend(mesh, offset) {
    const v = mesh.v, E = 1e-3;
    for (let i = 0; i < v.length; i += 10) {
      const x = v[i], slope = (offset(x + E) - offset(x - E)) / (2 * E);
      v[i + 1] += offset(x);
      const nx = v[i + 3] - slope * v[i + 4], size = Math.sqrt(nx * nx + v[i + 4] ** 2 + v[i + 5] ** 2) || 1;
      v[i + 3] = nx / size; v[i + 4] /= size; v[i + 5] /= size;
    }
  }
  /* nose up by `pitch`, then lifted */
  function pose(mesh, pitch, lift) {
    const c = Math.cos(pitch), s = Math.sin(pitch), v = mesh.v;
    for (let i = 0; i < v.length; i += 10) {
      for (const k of [i, i + 3]) { const x = v[k], y = v[k + 1]; v[k] = x * c - y * s; v[k + 1] = x * s + y * c; }
      v[i + 1] += lift;
    }
  }

  const RISE = 0.42, WATER = 0.55;
  /* the sea's surface, only while it breaks through: a few broken strokes that draw out and back */
  function water(mesh, rise) {
    if (rise < 0.03) return;
    /* all behind the animal, so it stands through the line instead of being struck out by it */
    [[-2.2, 0.55], [-1.5, 0.3], [-0.7, 0.75], [0.75, 0.4], [1.7, 0.55], [2.05, 0.2]].forEach(([x, long], i) => {
      const half = long * rise / 2, y = WATER + (i % 2) * 0.035, z = -0.55 - (i % 3) * 0.12;
      line(mesh, [[x - half, y, z], [x, y + 0.012, z], [x + half, y, z]], 0.009, 11, 8);
    });
  }
  /* the blow as droplets [x, y, z, size] from the blowhole, at `age` 0..1: a column that climbs fast, then slows,
     spreads a little at the top, is carried aft and thins away */
  const DROPS = 180;
  const rand = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  function mist(age) {
    if (!(age >= 0 && age < 1)) return [];
    const top = 0.95 * (1 - (1 - age) ** 2.4) + 0.08, out = [];
    for (let i = 0; i < DROPS; i++) {
      if (rand(i, 0) < (age - 0.25) / 0.72) continue; /* each droplet has its own moment to vanish */
      const up = Math.sqrt(rand(i, 1)), spread = 0.025 + 0.13 * up * up * (0.5 + age), turn = TAU * rand(i, 2), r = Math.sqrt(rand(i, 3)) * spread;
      out.push([Math.cos(turn) * r - 0.34 * age * (0.3 + up), up * top + 0.03 * rand(i, 4), Math.sin(turn) * r, (0.03 + 0.04 * rand(i, 5)) * (1 - 0.6 * age)]);
    }
    return out;
  }
  /* each droplet a fine upright fleck of ink, turned to the viewer: two slivers, pointed at both ends */
  function blow(mesh, from, age) {
    const side = scale([Math.cos(VIEW.yaw * Math.PI / 180), 0, -Math.sin(VIEW.yaw * Math.PI / 180)], 0.22);
    for (const [x, y, z, size] of mist(age)) {
      const at = [from[0] + x, from[1] + y + 0.04, from[2] + z], base = mesh.v.length / 10;
      for (const p of [add(at, scale(side, size * 0.5)), add(at, scale(side, -size * 0.5)), add(at, [-0.25 * size, size, 0]), add(at, [0.25 * size, -size, 0])]) mesh.v.push(...p, 0, 0, 1, 0, 0, 0, C.HAIR);
      mesh.i.push(base, base + 1, base + 2, base + 1, base, base + 3);
    }
  }

  /* body and flukes as built straight: they never change, only how they are bent, so they are built once */
  let straight;
  function parts() {
    if (straight) return straight;
    const body = C.createMesh(), tail = C.createMesh();
    C.loft(body, C.resample(BODY.map(([s, y, h, w]) => [xOf(s), y, 0, h, w]), 100), { segments: 48 });
    C.paint(body, 0, C.TWO_TONE, (x, y, z, u, v, circ) => {
      const side = Math.min(v, 1 - v);
      return [u, side * circ, paintAt(sOf(x), side * 360)];
    });
    face(body);
    fins(body);
    flukes(tail);
    return (straight = { body, tail });
  }

  function model(mesh, now) {
    const b = breath(now.since_s), body = C.createMesh(), tail = C.createMesh();
    C.append(body, parts().body);
    C.append(tail, parts().tail);
    const flex = (x) => heave(clamp(sOf(x), 0, 1), now.phase);
    bend(body, flex);
    bend(tail, (x) => flukeHeave(x, now.phase));
    C.append(body, tail);
    pose(body, b.pitch_rad, RISE * b.rise);
    C.append(mesh, body);
    water(mesh, b.rise);
    if (b.blow !== null) {
      const hole = skin(0.145, 0, 1.02), c = Math.cos(b.pitch_rad), s = Math.sin(b.pitch_rad);
      hole[1] += flex(hole[0]);
      blow(mesh, [hole[0] * c - hole[1] * s, hole[0] * s + hole[1] * c + RISE * b.rise, 0], b.blow);
    }
    return mesh;
  }

  const VIEW = { yaw: 30, pitch: 11, at: [-0.06, 0.59, 0.05], span: [4.75, 3.05], radius: 2.6, ground: false };

  C.orca = { TL, BEAT_Hz, BREATH_s, SURFACE_s, DORSAL_m, PECTORAL_m, BODY, FLUKE, ROOT_x, flukeHeave, mist, GAPE, EYE, PATCH, SADDLE, STILL, VIEW, heave, breath, paintAt, rest, advance, model };
  if (!C.AtelierCreature) return;

  class CreatureOrca extends C.AtelierCreature {
    get animal() { return 'Orca'; }
    get action() { return 'Surface and blow'; }
    get helmetFit() { return { r: 1.35, at: [.15, 0], neck: [-1, 0], collar: 46 }; }
    get view() { return VIEW; }

    reset() { this.swim = rest(); }
    pose() { this.swim = { ...rest(), ...STILL }; }
    step(dt_s, held) { this.swim = advance(this.swim, dt_s, held); }
    build(mesh) { model(mesh, this.swim); return {}; }

    describe() {
      const b = breath(this.swim.since_s);
      if (b.blow !== null) return 'Orca at the surface, blowing.';
      if (b.rise > 0) return this.swim.since_s < BLOW_AT_s ? 'Orca rising to the surface.' : 'Orca rolling back under after its blow.';
      return `Orca cruising under water, flukes beating up and down ${BEAT_Hz} times a second, a blow every ${BREATH_s} seconds.`;
    }
  }
  C.AtelierCreature.define('creature-orca', CreatureOrca);
})();
