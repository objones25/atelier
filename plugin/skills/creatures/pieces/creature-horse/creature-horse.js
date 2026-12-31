/* <creature-horse gait="walk|trot|canter">: a bay horse moving in place; held, it tosses its head.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Gait timings are cited in the README; the outline, the lead canter's offsets and the coat are drawn by eye. Metres. */
(function () {
  const C = (globalThis.atelierCreature ??= {});

  /* strides a second and the share of a stride each hoof is down (sensor study), speed (Wikipedia; the canter is a
     value inside its 16 to 27), how high a swinging hoof lifts, and when each hoof strikes */
  const GAITS = {
    walk: { Hz: 0.95, duty: 0.606, kmh: 7, lift: 0.11, at: { lh: 0, lf: 0.25, rh: 0.5, rf: 0.75 } },
    trot: { Hz: 1.64, duty: 0.442, kmh: 13, lift: 0.21, at: { lh: 0, lf: 0.5, rh: 0.5, rf: 0 } },
    canter: { Hz: 2.03, duty: 0.391, kmh: 18, lift: 0.22, at: { lh: 0.27, lf: 0.54, rh: 0, rf: 0.27 } },
  };
  const STILL = { walk: 0.075, trot: 0.221, canter: 0.36 };
  const FEET = ['lh', 'lf', 'rh', 'rf'];
  const TAU = Math.PI * 2, RAD = Math.PI / 180;

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;
  const hash = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;

  function gaitOf(name) {
    if (!Object.hasOwn(GAITS, name)) throw new RangeError(`unknown gait "${name}": walk, trot or canter`);
    return GAITS[name];
  }

  /* one hoof: x from its mid-stance spot, y off the ground, k its progress through stance or swing */
  function foot(G, q) {
    const stride = G.kmh / 3.6 / G.Hz, half = stride * G.duty / 2;
    if (q < G.duty) { const k = q / G.duty; return { stance: true, k, x: half * (1 - 2 * k), y: 0 }; }
    const k = (q - G.duty) / (1 - G.duty), back = -stride * (1 - G.duty); /* leave and land at ground speed: no skid */
    const h = [2 * k ** 3 - 3 * k ** 2 + 1, k ** 3 - 2 * k ** 2 + k, -2 * k ** 3 + 3 * k ** 2, k ** 3 - k ** 2];
    return { stance: false, k, x: -half * h[0] + back * h[1] + half * h[2] + back * h[3], y: G.lift * Math.sin(Math.PI * k) };
  }

  function gait(name, phase) {
    const G = gaitOf(name);
    return Object.fromEntries(FEET.map((f) => [f, foot(G, wrap(phase - G.at[f]))]));
  }

  /* how far the back is raised at x: a walk hardly moves it, a trot bounces twice a stride, a canter rocks once */
  function rise(name, phase, x) {
    const G = gaitOf(name), mid = phase - G.duty / 2;
    if (name === 'walk') return 0.012 * Math.cos(2 * TAU * mid);
    if (name === 'trot') return -0.035 * Math.cos(2 * TAU * mid);
    return -0.035 * Math.cos(TAU * (phase - 0.45)) + 0.055 * Math.cos(TAU * phase) * x;
  }

  /* ---- legs ---- */
  const FETLOCK_y = 0.17, FORE = { pivot: [0.52, 1.36], rest_x: 0.63, long: 0.71, forearm: 0.4205, cannon: 0.2902 };
  const HIND = { hip: [-0.52, 1.3], rest_x: -0.6, femur: 0.45, tibia: 0.52, cannon: 0.39 };

  function legs(name, phase) {
    const g = gait(name, phase);
    return FEET.map((n) => {
      const f = g[n], side = n[0] === 'l' ? -1 : 1, fore = n[1] === 'f', z = side * 0.14;
      /* the heel lifts and the hoof rolls over its toe before it leaves the ground, and trails after */
      const peel = f.stance ? smooth((f.k - 0.75) / 0.25) : 1 - smooth(f.k / 0.3);
      const rest = fore ? FORE.rest_x : HIND.rest_x;
      const fetlock = [rest + f.x + 0.05 * peel, FETLOCK_y + f.y + 0.07 * peel, z];
      const base = { name: n, side, fore, fetlock, foot: f, peel };
      if (fore) {
        /* a straight strut swinging from high on the shoulder blade: the elbow rides it, the knee folds only in swing */
        const pivot = [FORE.pivot[0], FORE.pivot[1] + rise(name, phase, FORE.pivot[0])];
        const dx = pivot[0] - rest - f.x, dy = pivot[1] - FETLOCK_y, long = Math.hypot(dx, dy);
        const root = [rest + f.x + dx / long * FORE.long, FETLOCK_y + dy / long * FORE.long, side * 0.16];
        const { joint, end } = C.twoBone(root, fetlock, FORE.forearm, FORE.cannon, [1, 0, 0]);
        return { ...base, pivot: [...pivot, side * 0.16], root, joint, end };
      }
      /* the cannon leans with the whole leg; in swing the hock folds it up and the hoof trails behind */
      const root = [HIND.hip[0], HIND.hip[1] + rise(name, phase, HIND.hip[0]), side * 0.16];
      const lean = -Math.atan(f.x / 1.13) - 0.04 + (f.stance ? 0 : 0.8 * Math.sin(Math.PI * f.k) ** 2);
      const hock = [fetlock[0] + HIND.cannon * Math.sin(lean), fetlock[1] + HIND.cannon * Math.cos(lean), side * 0.15];
      const ik = C.twoBone(root, hock, HIND.femur, HIND.tibia, [1, 0, 0]);
      return { ...base, root, stifle: ik.joint, joint: ik.end, end: C.v.add(ik.end, C.v.sub(fetlock, hock)) };
    });
  }

  function advance(name, { phase, toss, t_s }, dt_s, held) {
    return { phase: phase + dt_s * gaitOf(name).Hz, toss: Math.min(1, Math.max(0, toss + (held ? dt_s / 0.35 : -dt_s / 0.5))), t_s: t_s + dt_s };
  }

  /* ---- the mesh ---- */
  const VIEW = { yaw: 22, pitch: 6, at: [0.12, 1.04, 0], span: [3.3, 2.44], radius: 1.65 };
  /* [x, top, belly, half width], from the buttock to the root of the neck: estimated from a Quarter Horse side view,
     with the croup brought down level with the withers */
  const BODY = [[-0.77, 1.36, 1.16, 0.05], [-0.7, 1.47, 1.04, 0.18], [-0.52, 1.55, 0.98, 0.27], [-0.3, 1.555, 0.96, 0.275], [-0.06, 1.505, 0.86, 0.29],
    [0.16, 1.49, 0.79, 0.3], [0.36, 1.55, 0.765, 0.27], [0.54, 1.585, 0.8, 0.235], [0.74, 1.6, 0.95, 0.18]];
  /* [x, centre y, half height, half width] on up the neck to the poll */
  const NECK = [[0.9, 1.43, 0.25, 0.135], [1.03, 1.57, 0.2, 0.105], [1.14, 1.69, 0.15, 0.085], [1.22, 1.77, 0.1, 0.07]];
  const SPINE = [...BODY.map(([x, top, belly, w]) => [x, (top + belly) / 2, (top - belly) / 2, w]), ...NECK];
  const POLL = [1.24, 1.79];
  /* [x back from the poll toward the nose, forehead side, jaw side, half width]: a flat profile, a deep round jaw,
     a narrow face below it and a soft muzzle */
  const SKULL = [[-0.03, 0.05, -0.09, 0.07], [0.06, 0.082, -0.165, 0.1], [0.15, 0.092, -0.2, 0.108], [0.25, 0.07, -0.175, 0.084],
    [0.37, 0.056, -0.078, 0.057], [0.48, 0.054, -0.064, 0.05], [0.56, 0.058, -0.075, 0.056], [0.61, 0.038, -0.07, 0.046], [0.63, 0.008, -0.05, 0.02]];
  const EYE = { x: 0.17, y: 0.035, z: 0.09 };

  /* the coat: short hairs lying along the muscle under them. `tone` is how pale it is, 0 dark to 1 white; below 0 it is
     black, which the runtime's fur stops short of, so there the surface is also turned from the light */
  const FINE = 2.1, FROM_LIGHT = [0.3, -0.9, 0.3]; /* FINE: a sleek coat's strokes against the runtime's shaggy ones */
  const hash2 = (x, y) => hash(Math.round(x * 40) * 7 + Math.round(y * 40) * 131);
  const bump = (x, y, at, rx, ry) => Math.exp(-(((x - at[0]) / rx) ** 2 + ((y - at[1]) / ry) ** 2));
  function sleek(mesh, from, tone) {
    const v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      if (v[i + 9] < 14) continue; /* a guard hair is plain ink */
      v[i + 6] *= FINE; v[i + 7] *= FINE;
      const black = Math.min(1, -tone(v[i], v[i + 1], v[i + 2]));
      if (black > 0) { const n = C.v.norm([0, 1, 2].map((j) => lerp(v[i + 3 + j], FROM_LIGHT[j], black))); v[i + 3] = n[0]; v[i + 4] = n[1]; v[i + 5] = n[2]; }
    }
  }
  const coat = (mesh, points, rings, segments, up, o) => {
    /* C.coat asks for the tone of each vertex once, in order: kept, so sleek need not work it out again */
    const tones = [], tone = (x, y, z) => { const t = o.tone(x, y, z); tones.push(t); return t; };
    const from = C.coat(mesh, points, rings, { segments, up, edge: true, ...o, tone, yaw: VIEW.yaw, pitch: VIEW.pitch });
    let i = 0;
    sleek(mesh, from, () => tones[i++]);
    return from;
  };
  /* back along the barrel, down over the shoulder and the quarter, and down the neck from its crest */
  function bodyFlow(x, y) {
    const quarter = smooth((-0.3 - x) / 0.3), shoulder = smooth((x - 0.25) / 0.2) * (1 - smooth((x - 0.75) / 0.25)), neck = smooth((x - 0.75) / 0.25);
    return [-1 + 0.55 * quarter + 0.6 * shoulder + 0.35 * neck, -0.18 - 0.75 * quarter - 0.7 * shoulder - 0.75 * neck - 0.25 * smooth((1.15 - y) / 0.3), 0];
  }
  /* a sleek coat shines on the swell of each muscle and goes dark in the hollows between them */
  function bodyTone(x, y) {
    return 0.34 + 0.5 * bump(x, y, [-0.5, 1.36], 0.2, 0.13) + 0.32 * bump(x, y, [0.02, 1.3], 0.28, 0.1) + 0.36 * bump(x, y, [0.52, 1.3], 0.12, 0.17)
      + 0.3 * bump(x, y, [0.98, 1.52], 0.13, 0.12) - 0.34 * bump(x, y, [-0.24, 1.14], 0.1, 0.2) - 0.3 * bump(x, y, [0.33, 1.08], 0.07, 0.24)
      - 0.28 * bump(x, y, [0.74, 1.36], 0.06, 0.24) - 0.12 * smooth((0.95 - y) / 0.15);
  }
  const line = (mesh, points, r) => C.tube(mesh, points.map((p) => [...p, r, r]), points.length + 3, { segments: 5 });

  /* the body at rest never changes: it is built once, then bent to each frame */
  let trunk = null;
  function buildTrunk() {
    const mesh = C.createMesh();
    const from = coat(mesh, SPINE.map(([x, y, h, w]) => [x, y, 0, h, w]), 44, 28, [0, 1, 0], { flow: bodyFlow, tone: bodyTone });
    C.sculpt(mesh, from, [-1, 1].flatMap((z) => [
      { at: [-0.5, 1.3, z * 0.27], r: 0.34, push: 0.04 },    /* quarter */
      { at: [-0.22, 1.28, z * 0.28], r: 0.22, push: -0.03 }, /* hollow of the flank */
      { at: [0.5, 1.24, z * 0.25], r: 0.27, push: 0.03 },    /* shoulder */
      { at: [0.76, 1.36, z * 0.17], r: 0.16, push: -0.02 },  /* in front of the shoulder blade */
      { at: [0.98, 1.36, z * 0.12], r: 0.16, push: -0.016 }, /* jugular groove */
    ]));
    return mesh;
  }
  function body(mesh, name, phase, neckUp) {
    const from = mesh.v.length / 10;
    C.append(mesh, (trunk ??= buildTrunk()));
    const v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      const x = v[i], k = smooth((x - 0.6) / 0.6);
      v[i] += neckUp[0] * k;
      v[i + 1] += rise(name, phase, Math.min(x, 0.6)) * (1 - 0.5 * k) + neckUp[1] * k;
    }
  }

  function hoof(mesh, l) {
    const [x, y, z] = l.fetlock, f = l.foot;
    const droop = f.stance ? 0.7 * l.peel : Math.max(0.7 * l.peel, 1.1 * Math.sin(Math.PI * f.k));
    const on = (dx, dy) => [x + dx * Math.cos(droop) + dy * Math.sin(droop), y - dx * Math.sin(droop) + dy * Math.cos(droop), z];
    coat(mesh, [[x - 0.004, y + 0.045, z, 0.03, 0.028], [...l.fetlock, 0.053, 0.046], [...on(0.045, -0.06), 0.036, 0.035], [...on(0.065, -0.09), 0.043, 0.043]], 7, 12, [1, 0, 0],
      { flow: () => [-0.2, -1, 0], pin: () => l.fetlock, tone: () => -0.8, hair: 0.03, share: 0.3 });
    const from = mesh.v.length / 10;
    C.tube(mesh, [[...on(0.058, -0.082), 0.048, 0.045], [...on(0.09, -0.15), 0.074, 0.062], [...on(0.093, -0.17), 0.072, 0.06], [...on(0.093, -0.175), 0.004, 0.004]], 8, { segments: 14, up: [1, 0, 0], material: 2 });
    for (let i = from * 10; i < mesh.v.length; i += 10) if (mesh.v[i + 1] < 0) mesh.v[i + 1] = 0; /* a flat sole */
    C.paint(mesh, from, C.TWO_TONE, (x, y, z, u, v, circ) => [v * circ, u * 2, 0]);
  }

  function leg(mesh, l) {
    const { side, root, joint, end } = l;
    const on = (a, b, t, ry, rx, dx = 0) => [lerp(a[0], b[0], t) + dx, lerp(a[1], b[1], t), lerp(a[2], b[2], t), ry, rx];
    /* black points fade up into the bay; the far legs are pushed back */
    const tone = (x, y) => {
      const bay = smooth((y - 0.52) / 0.3 + 0.16 * (hash2(x, y) - 0.5));
      return lerp(-0.8, bodyTone(x, y) * (side < 0 ? 0.6 : 1), bay);
    };
    const flow = (x, y) => { const k = smooth((y - 0.85) / 0.3), b = bodyFlow(x, y); return [lerp(-0.15, b[0], k), lerp(-1, b[1], k), 0]; };
    const fur = { flow, tone, pin: () => [joint[0], joint[1], 0], edge: (x, y) => (y > 0.92 ? 'blend' : true) };
    let from;
    if (l.fore) {
      const swing = l.foot.x, point = [0.74 + 0.1 * swing, 1.09, side * 0.17, 0.12, 0.075];
      from = coat(mesh, [[0.52, 1.42, side * 0.14, 0.04, 0.025], [0.62 + 0.05 * swing, 1.28, side * 0.17, 0.12, 0.065], point,
        on(root, point, 0.42, 0.13, 0.085), on(root, joint, 0.06, 0.118, 0.088),
        on(root, joint, 0.38, 0.084, 0.066, 0.006), on(root, joint, 0.8, 0.05, 0.045), on(root, joint, 0.93, 0.056, 0.051), on(joint, end, 0.1, 0.053, 0.047), on(joint, end, 0.26, 0.038, 0.033),
        on(joint, end, 0.6, 0.033, 0.029), on(joint, end, 0.86, 0.036, 0.034), on(joint, end, 1, 0.05, 0.043)], 25, 12, [1, 0, 0], fur);
    } else {
      const { stifle } = l;
      /* the point of the hock stands out behind: the ring there is deeper and set back */
      from = coat(mesh, [[root[0] + 0.02, 1.46, side * 0.11, 0.07, 0.04], on(root, stifle, 0.25, 0.22, 0.115, -0.07), on(root, stifle, 0.75, 0.2, 0.105, -0.08),
        on(stifle, joint, 0.2, 0.145, 0.082, -0.045), on(stifle, joint, 0.55, 0.088, 0.06, -0.015), on(stifle, joint, 0.86, 0.066, 0.046, -0.02), on(stifle, joint, 1, 0.072, 0.05, -0.02),
        on(joint, end, 0.18, 0.05, 0.039, -0.004), on(joint, end, 0.6, 0.038, 0.032), on(joint, end, 0.86, 0.04, 0.036), on(joint, end, 1, 0.052, 0.044)], 25, 12, [1, 0, 0], fur);
    }
    C.merge(mesh, from, 1.2, 0.84, 1.2);
    hoof(mesh, l);
  }

  function head(mesh, poll, up, shake) {
    const a = -61 * RAD + up * 0.38 + 0.09 * shake, c = Math.cos(a), s = Math.sin(a);
    const b = 0.14, cb = Math.cos(b), sb = Math.sin(b); /* turned a little to the viewer */
    const dir = (x, y, z) => [x * cb - z * sb, y, x * sb + z * cb];
    const at = (x, y, z = 0) => { const p = dir(x * c - y * s, x * s + y * c, z); return [poll[0] + p[0], poll[1] + p[1], p[2]]; };
    const axis = (x, y, z) => dir(x * c - y * s, x * s + y * c, z);
    const local = (x, y) => [(x - poll[0]) * c + (y - poll[1]) * s, (y - poll[1]) * c - (x - poll[0]) * s];
    const pin = () => at(0, 0), hide = { flow: () => axis(1, -0.12, 0), pin };
    const tone = (x, y, z) => {
      const [k, h] = local(x, y);
      if (Math.hypot((k - 0.16) / 0.055, (h - 0.09) / 0.03, z / 0.03) < 1) return 1; /* a star */
      /* the round cheek and the long bone below the eye shine; behind the jaw, round the eye and the muzzle it is dark */
      return 0.36 + 0.42 * bump(k, h, [0.15, -0.09], 0.07, 0.055) + 0.34 * bump(k, h, [0.34, 0.02], 0.12, 0.022) - 0.3 * bump(k, h, [0.265, -0.1], 0.03, 0.07)
        + 0.6 * bump(k, h, [EYE.x, EYE.y + 0.005], 0.06, 0.045) - 1.0 * smooth((k - 0.42) / 0.18);
    };
    const skull = coat(mesh, SKULL.map(([x, top, jaw, w]) => [...at(x, (top + jaw) / 2), (top - jaw) / 2, w]), 28, 22, axis(0, 1, 0),
      { ...hide, tone, edge: (x, y) => (local(x, y)[0] < 0.05 ? 'blend' : true) });
    C.sculpt(mesh, skull, [-1, 1].flatMap((z) => [
      { at: at(EYE.x, EYE.y, z * 0.108), r: 0.045, push: -0.012 },
      { at: at(EYE.x - 0.015, EYE.y + 0.04, z * 0.1), r: 0.06, push: 0.018 },
      { at: at(0.17, -0.1, z * 0.1), r: 0.11, push: 0.012 },   /* the flat of the jaw */
      { at: at(0.34, -0.01, z * 0.065), r: 0.1, push: -0.01 }, /* dished below the cheek bone */
    ]));
    C.neckBlend(mesh, skull, (x, y) => 1 - smooth((local(x, y)[0] + 0.02) / 0.14), () => at(-0.05, -0.04));
    for (const z of [-1, 1]) {
      /* the eye is dark in every theme, and the line ruled round it is its lid */
      C.blob(mesh, at(EYE.x, EYE.y, z * EYE.z), axis(0.25, 0.1, z), 0.014, 0.021, 0.031, 8, 12);
      /* nostril and mouth are black fur with no line round them: a dark theme would rule it in white */
      const dark = mesh.v.length / 10;
      C.blob(mesh, at(0.578, 0.006, z * 0.05), axis(0.5, 1, 0), 0.022, 0.012, 0.012, 0, 8);
      line(mesh, C.gapeLine([0.622, -0.04, 0.024], [0.5, -0.042, 0.052], { bow: 0.004, n: 6 }).map(([x, y, w]) => at(x, y, z * w)), 0.0045);
      C.comb(mesh, dark, { ...hide, tone: () => 0, edge: 'blend', yaw: VIEW.yaw, pitch: VIEW.pitch });
      sleek(mesh, dark, () => -1);
      C.blob(mesh, at(EYE.x + 0.004, EYE.y + 0.008, z * (EYE.z + 0.014)), axis(0.25, 0.1, z), 0.002, 0.0045, 0.0045, 9, 6);
    }
    const ears = mesh.v.length / 10;
    for (const z of [-1, 1]) {
      /* tall pointed ears, cupped forward */
      const ear = (k, out = 0) => at(0.035 - 0.135 * k + out, 0.06 + 0.125 * k, z * (0.062 + 0.022 * k));
      coat(mesh, [[0, 0.033, 0.03], [0.4, 0.028, 0.044], [0.75, 0.016, 0.028], [1, 0.003, 0.003]].map(([k, h, w]) => [...ear(k), h, w]), 12, 12, axis(0.8, 0.55, 0), { flow: () => axis(-0.4, 1, 0), pin, tone: (x, y) => 0.5 - 1.1 * smooth((local(x, y)[1] - 0.1) / 0.07) });
      C.tube(mesh, [[0.2, 0.004, 0.012], [0.5, 0.005, 0.022], [0.85, 0.002, 0.005]].map(([k, h, w]) => [...ear(k, 0.026 * (1 - 0.6 * k)), h, w]), 8, { segments: 8, up: axis(0.8, 0.55, 0), material: 8 });
    }
    C.headgear(mesh, ears);
    C.mark(mesh, { centre: at(0.14, -0.04), crown: at(0.12, 0.09), snout: at(0.63, -0.015), eyeL: at(EYE.x, EYE.y, -0.11), eyeR: at(EYE.x, EYE.y, 0.11) });
    return at;
  }

  /* one lock of hair through `points`, widest a third of the way down and ending in a point. Locks lie over each other
     with no line between them, so a row of them is one mass of hair with a broken edge; `shine` tells them apart */
  function lock(mesh, points, width, shine, hair = 0.05) {
    const n = points.length - 1, from = points[0], to = points[n];
    const flow = (x, y) => {
      const t = Math.min(n - 1, Math.max(0, Math.floor((from[1] - y) / (from[1] - to[1] || 1) * n)));
      return C.v.sub(points[t + 1], points[t]);
    };
    coat(mesh, points.map((p, i) => [...p, 0.012, i === n ? 0.003 : width * (i ? 1 - 0.55 * (i / n) ** 2 : 0.7)]), 7, 5, [0, 0, 1],
      { flow, pin: () => from, tone: (x, y) => -0.9 + shine * bump(0, y, [0, lerp(from[1], to[1], 0.3)], 1, 0.07), edge: 'blend', hair, share: 0.25 });
  }

  /* mane, forelock and tail stream back with speed, and stir */
  const STREAM = { walk: 0.02, trot: 0.08, canter: 0.17 }, LOCKS = 22;
  function hair(mesh, name, phase, neckUp, toss, at) {
    const stream = STREAM[name], wave = (i) => Math.sin(TAU * (2 * phase - i * 0.05));
    const rows = SPINE.slice(-(NECK.length + 2));
    for (let i = 0; i < LOCKS; i++) {
      const t = i / (LOCKS - 1) * (rows.length - 1), j = Math.min(rows.length - 2, Math.floor(t)), k = t - j;
      const [x, y, h, w] = rows[j].map((v, n) => lerp(v, rows[j + 1][n], k));
      const d = [rows[j + 1][0] - rows[j][0], rows[j + 1][1] - rows[j][1]], l = Math.hypot(...d), n = [-d[1] / l, d[0] / l];
      const up = smooth((x - 0.6) / 0.6), lift = rise(name, phase, Math.min(x, 0.6)) * (1 - 0.5 * up) + neckUp[1] * up;
      /* it falls from the crest under its own weight, over the side of the neck toward the viewer */
      const root = [x + neckUp[0] * up + n[0] * (h - 0.004), y + lift + n[1] * (h - 0.004)];
      const long = (0.2 + 0.09 * hash(i) + 0.04 * Math.sin(i * 0.9)) * (0.4 + 0.6 * smooth(i / 7));
      const flick = stream * (0.7 + 0.4 * wave(i)) + 0.05 * toss * Math.sin(17 * phase + i * 0.4), curl = 0.025 * (hash(i + 40) - 0.5);
      const on = (q, back, z) => [root[0] - back - flick * q * q * 1.3, root[1] - long * q * (1 - stream * 1.6 * q), z];
      lock(mesh, [on(0, 0, -0.01), on(0.12, 0.01, w * 0.62), on(0.45, 0.03 + curl, w * 1.06 + 0.008), on(0.75, 0.05 + curl, w * 1.12 + 0.012), on(1, 0.055 - curl, w * 1.1 + 0.012)], 0.036, 0.3 + 0.9 * hash(i * 3 + 1));
    }
    for (let i = 0; i < 6; i++) {
      const z = (i - 2.5) * 0.013, long = 0.13 + 0.05 * hash(i + 9);
      lock(mesh, [at(-0.01, 0.075, z), at(long * 0.4, 0.108 + 0.02 * toss, z * 1.7 + 0.01), at(long, 0.1 + 0.03 * toss, z * 2.4 + 0.02 + 0.01 * wave(i))], 0.018, 0.3 + 0.9 * hash(i), 0.03);
    }
    const root = [-0.73, 1.4 + rise(name, phase, -0.73), 0];
    for (let i = 0; i < 12; i++) {
      const spread = i / 11 - 0.5, end = 0.4 + 0.24 * hash(i + 3) + 0.3 * Math.abs(spread);
      const swing = 0.045 * wave(i * 0.8) + 0.14 * toss * Math.sin(TAU * phase * 3), fly = stream * 2.1;
      const down = (k) => (root[1] - end) * k * (1 - stream * 1.4 * k);
      lock(mesh, [[root[0] + 0.05, root[1] + 0.02, spread * 0.05],
        [root[0] - 0.075 - fly * 0.35 + 0.03 * spread, root[1] - down(0.12), spread * 0.09 + swing * 0.3],
        [root[0] - 0.13 + 0.1 * spread - fly * 0.8, root[1] - down(0.5), spread * 0.2 + swing],
        [root[0] - 0.12 + 0.16 * spread - fly * 1.1, root[1] - down(0.8), spread * 0.2 + swing * 1.5],
        [root[0] - 0.09 + 0.2 * spread - fly * 1.25, root[1] - down(1), spread * 0.15 + swing * 1.8]], 0.05, 0.3 + 0.9 * hash(i * 5), 0.08);
    }
  }

  function model(mesh, name, state) {
    const phase = state.phase ?? STILL[name], up = smooth(state.toss);
    const shake = up * Math.sin(state.t_s * TAU * 2.2);
    /* the neck nods twice a walking stride and once a cantering one; tossed, it throws the head up */
    const nod = name === 'walk' ? -0.035 * Math.cos(2 * TAU * (phase - 0.1)) : name === 'canter' ? 0.04 * Math.sin(TAU * phase) : 0;
    const neckUp = [-0.07 * up, nod + 0.13 * up];
    body(mesh, name, phase, neckUp);
    const poll = [POLL[0] + neckUp[0], POLL[1] + neckUp[1] + rise(name, phase, 0.6) * 0.5];
    const at = head(mesh, poll, up, shake);
    hair(mesh, name, phase, neckUp, up, at);
    for (const l of legs(name, phase)) leg(mesh, l);
    return mesh;
  }

  C.horse = { GAITS, STILL, BODY, SKULL, VIEW, gait, legs, rise, advance, model };
  if (!C.AtelierCreature) return;

  const SAYS = {
    walk: 'walking: four beats, left hind, left fore, right hind, right fore',
    trot: 'trotting: two beats, the diagonal pairs landing together',
    canter: 'cantering on the left lead: three beats, then all four hooves off the ground',
  };

  class CreatureHorse extends C.AtelierCreature {
    static get observedAttributes() { return [...super.observedAttributes, 'gait']; }

    get animal() { return 'Horse'; }
    get action() { return 'Toss the head'; }
    get helmetFit() { return { r: 1.25, at: [0.15, 0.1], neck: [-0.5, -1], collar: 34, zoom: 0.88 }; }
    get view() { return VIEW; }
    /* the attribute is kept as it arrives, so the drawing needs no DOM to be built */
    attributeChangedCallback(name, before, value) {
      if (name === 'gait') this.pace = value;
      super.attributeChangedCallback(name);
    }
    get gait() { const name = this.pace ?? 'walk'; gaitOf(name); return name; }
    set gait(name) { gaitOf(name); this.setAttribute('gait', name); }

    reset() { this.now = { phase: 0, toss: 0, t_s: 0 }; }
    pose() { this.now = { phase: null, toss: 0, t_s: 0 }; } /* null: the chosen gait's own mid-stride */
    get busy() { return this.now.toss > 0; }
    step(dt_s, held) { this.now = advance(this.gait, this.now, dt_s, held); }

    build(mesh) {
      const G = GAITS[this.gait];
      model(mesh, this.gait, this.now);
      return { scroll: (this.now.phase ?? STILL[this.gait]) * G.kmh / 3.6 / G.Hz };
    }

    describe() {
      const G = GAITS[this.gait];
      return `Horse ${SAYS[this.gait]}. ${G.kmh}\u00a0km/h, ${G.Hz.toFixed(2)}\u00a0strides a second${this.now.toss > 0.5 ? ', tossing its head' : ''}.`;
    }
  }
  C.AtelierCreature.define('creature-horse', CreatureHorse);
})();
