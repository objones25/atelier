/* <creature-grizzly>: a grizzly bear walking, its shoulder hump rolling; held, it stops and sniffs the air.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Gait from grizzlies on a treadmill; the outline and coat are drawn by eye. Metres. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
    const SPEED_kmh = 4;
  const STRIDE_Hz = 0.21 + 0.16 * SPEED_kmh, STRIDE_m = 0.71 + 0.15 * SPEED_kmh;
  const DUTY = 0.65; /* share of the stride a paw is down: a design value */
  const HALF = STRIDE_m * DUTY / 2, LIFT = 0.13, STILL_PHASE = 0.075, HUMP_y = 1.27;
  /* femur, then tibia, humerus and radius in Blainville's brown bear proportions */
  const FEMUR = 0.47, BONES = { femur: FEMUR, tibia: 0.9 * FEMUR, humerus: 0.8 * FEMUR, radius: 0.87 * FEMUR };
  /* lateral sequence: left hind, left fore, right hind, right fore */
  const BEAT = { lh: 0, lf: 0.25, rh: 0.5, rf: 0.75 };
  const TAU = Math.PI * 2, NECK_y = 0.85; /* where the skull joins while walking */

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const wrap = (p) => ((p % 1) + 1) % 1;

  /* one paw: x relative to its mid-stance spot, y off the ground, k its progress through stance or swing */
  function foot(q) {
    if (q < DUTY) { const k = q / DUTY; return { stance: true, k, x: HALF * (1 - 2 * k), y: 0 }; }
    const k = (q - DUTY) / (1 - DUTY), back = -STRIDE_m * (1 - DUTY); /* leave and land at ground speed: no skid */
    const h = [2 * k ** 3 - 3 * k ** 2 + 1, k ** 3 - 2 * k ** 2 + k, -2 * k ** 3 + 3 * k ** 2, k ** 3 - k ** 2];
    return { stance: false, k, x: -HALF * h[0] + back * h[1] + HALF * h[2] + back * h[3], y: LIFT * Math.sin(Math.PI * k) ** 1.2 };
  }

  function gait(phase) {
    const g = {};
    for (const [name, at] of Object.entries(BEAT)) g[name] = foot(wrap(phase - at));
    /* each shoulder blade rides up while its foreleg carries the weight */
    const blade = (at) => Math.cos(TAU * (phase - at - DUTY / 2));
    g.scapula = { left: blade(BEAT.lf), right: blade(BEAT.rf) };
    g.bob = 0.014 * Math.cos(2 * TAU * (phase - 0.1));
    return g;
  }

  function legs(phase, look) {
    const g = gait(phase);
    return Object.keys(BEAT).map((name) => {
      const f = { ...g[name], y: g[name].y * (1 - look) };
      const side = name[0] === 'l' ? -1 : 1, fore = name[1] === 'f';
      /* the shoulder blade swings with the leg, so the joint travels too */
      const root = fore ? [0.46 + 0.34 * f.x, 0.82 + g.bob + 0.025 * g.scapula[side < 0 ? 'left' : 'right'], side * 0.15]
        : [-0.59 + 0.14 * f.x, 0.855 + g.bob, side * 0.15];
      /* the heel peels off the ground before the toes, and trails them through the swing */
      const peel = f.stance ? smooth((f.k - 0.72) / 0.28) : 1 - smooth(f.k / 0.8);
      const wanted = [(fore ? 0.48 : -0.57) + f.x + 0.035 * peel, 0.095 + f.y + 0.07 * peel * (1 - look), side * (fore ? 0.2 : 0.19)];
      const { joint, end } = fore ? C.twoBone(root, wanted, BONES.humerus, BONES.radius, [-1, 0, 0]) : C.twoBone(root, wanted, BONES.femur, BONES.tibia, [1, 0, 0]);
      return { name, side, fore, root, joint, wrist: end, wanted, foot: f, peel: peel * (1 - look) };
    });
  }

  /* where the skull joins the neck: low while walking, raised to sniff */
  const headAt = (phase, look) => [lerp(1.04, 0.99, look), lerp(NECK_y, 1.13, look) + gait(phase).bob * 0.6, 0];

  /* held, it slows to a stand and raises its head */
  function advance({ phase, look, t_s }, dt_s, held) {
    const now = Math.min(1, Math.max(0, look + (held ? dt_s / 0.9 : -dt_s / 0.7)));
    return { phase: phase + dt_s * STRIDE_Hz * (1 - now), look: now, t_s: t_s + dt_s };
  }

  /* ---- which way the coat lies (world directions; the body faces +x) ---- */
  function bodyFlow(x, y) {
    const hump = Math.exp(-(((x - 0.42) / 0.25) ** 2));
    /* back along the ridge, hanging more the lower it grows, and spilling off the hump */
    return [-1, -(0.15 + 0.85 * smooth((1.06 - y) / 0.55) + 0.5 * hump * smooth((HUMP_y - y) / 0.35)), 0];
  }
  /* down the leg, turning into the body's coat where the limb leaves it */
  function legFlow(x, y, z) {
    const k = smooth((y - 0.3) / 0.45);
    return mix3([-0.2, -1, 0], bodyFlow(x, y, z), k);
  }
  /* (x, y) in the skull's own frame, `a` its pitch: back from the nose, falling away on the cheeks and jaw */
  function faceFlow(x, y, a) {
    const dy = -(0.2 + 0.8 * smooth((0.02 - y) / 0.2)), c = Math.cos(a), s = Math.sin(a);
    return [-c - s * dy, -s + c * dy, 0];
  }

  /* the skull's coat in the world: the neck's at its back, the face's own by the eye. `a` pitch, `b` turn to the viewer */
  function headFlow(x, y, z, neck, a, b) {
    const dx = x - neck[0], dy = y - neck[1], c = Math.cos(a), s = Math.sin(a), k = dx * c + dy * s;
    const d = faceFlow(k, dy * c - dx * s, a);
    return mix3(bodyFlow(x, y, z), [d[0] * Math.cos(b), d[1], d[0] * Math.sin(b)], smooth((k + 0.02) / 0.18));
  }

  /* upper skull: [x, lip line y, half height, half width]: a high forehead, a steep stop, then a short level muzzle */
  const SKULL = [[-0.1, -0.09, 0.09, 0.1], [0.02, -0.122, 0.162, 0.175], [0.11, -0.125, 0.172, 0.17], [0.175, -0.112, 0.117, 0.128],
    [0.235, -0.106, 0.09, 0.1], [0.3, -0.102, 0.087, 0.093], [0.355, -0.097, 0.09, 0.084], [0.385, -0.062, 0.03, 0.042]];
  /* lower jaw: its top (the second number) stays above the skull's lip, so it reads as one head */
  const JAW = [[-0.03, -0.085, 0.068, 0.115], [0.1, -0.092, 0.058, 0.105], [0.22, -0.094, 0.034, 0.075], [0.32, -0.088, 0.025, 0.06], [0.362, -0.08, 0.006, 0.02]];
  const EAR = { x: -0.005, y: 0.215, z: 0.14, radius: 0.058 }, EYE_radius = 0.013;

  /* ---- the mesh ---- */
  const VIEW = { yaw: 26, pitch: 7, at: [0.14, 0.69, 0], span: [2.4, 1.6], radius: 1.45 };
  const RAD = Math.PI / 180;
  const TO_CAM = [Math.sin(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD), Math.sin(VIEW.pitch * RAD), Math.cos(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD)];

  const coat = (mesh, points, rings, o) => C.coat(mesh, points, rings, { hair: 0.05, ...o, yaw: VIEW.yaw, pitch: VIEW.pitch });

  /* [x, top, belly, half width] from the rump to the root of the head: a low rump and a level loin, then the hump
     rising over the forelegs as the highest point; deepest under the shoulders, a thick neck running into the skull */
  const BODY = [[-0.85, 0.82, 0.74, 0.03], [-0.79, 0.92, 0.67, 0.17], [-0.6, 1.02, 0.61, 0.265], [-0.36, 1.04, 0.62, 0.275], [-0.1, 1.05, 0.57, 0.29],
    [0.16, 1.11, 0.52, 0.3], [0.42, HUMP_y, 0.5, 0.29], [0.64, 1.17, 0.54, 0.26], [0.82, 1.07, 0.6, 0.23], [0.96, 1.03, 0.63, 0.2], [1.12, 0.98, 0.66, 0.16]];
  /* half depth of the shank at three places down it; the hind one is the heavier */
  const SHANK = { fore: [0.142, 0.12, 0.102], hind: [0.162, 0.132, 0.106] };

  /* the hump and shoulders are grizzled paler than the flanks and belly */
  const bodyTone = (x, y) => 0.4 + 0.42 * Math.exp(-(((x - 0.4) / 0.3) ** 2)) * smooth((y - 0.72) / 0.34) - 0.3 * smooth((0.78 - y) / 0.25);

  function body(mesh, g, neck) {
    const lift = neck[1] - NECK_y;
    const points = BODY.map(([x, top, belly, w]) => {
      const front = smooth((x - 0.42) / 0.66), rise = g.bob * (1 - front) + lift * front;
      const half = (top - belly) / 2;
      return [x + (neck[0] - 1.04) * front, belly + half + rise, 0, half, w];
    });
    const from = mesh.v.length / 10;
    C.tube(mesh, points, 42, { segments: 26 });
    /* the blades roll under the skin, one side then the other */
    for (let i = from * 10; i < mesh.v.length; i += 10) {
      const x = mesh.v[i], y = mesh.v[i + 1], z = mesh.v[i + 2];
      const here = Math.exp(-(((x - 0.4) / 0.17) ** 2)) * smooth((y - 0.82) / 0.3), right = smooth(z / 0.36 + 0.5);
      mesh.v[i + 1] += 0.03 * here * lerp(g.scapula.left, g.scapula.right, right);
    }
    C.comb(mesh, from, { flow: bodyFlow, pin: () => [0, g.bob, 0], tone: bodyTone, yaw: VIEW.yaw, pitch: VIEW.pitch });
    C.guardHairs(mesh, from, { flow: bodyFlow, toCam: TO_CAM, length: 0.07, share: 0.42 });
  }

  function leg(mesh, bob, { side, fore, root, joint, wrist, foot: f, peel }) {
    const dark = side < 0 ? 0.04 : 0.22;
    const on = (a, b, t, dx = 0, dy = 0, out = 0) => [lerp(a[0], b[0], t) + dx, lerp(a[1], b[1], t) + dy, lerp(a[2], b[2], t) + out * side];
    /* one tube from inside the body to the toes, so there is no seam at the ankle. The top is wide enough to lie
       proud of the flank: the shoulder and haunch are the limb's own muscle, not a tube stuck into the body */
    const [wx, wy, wz] = wrist;
    /* plantigrade: the whole sole goes down; lifting, the toes hang behind the heel */
    const droop = f.stance ? -peel * 0.5 : 0.9 * Math.sin(Math.PI * Math.min(1, f.k * 1.2));
    const d = [Math.cos(droop), -Math.sin(Math.abs(droop))];
    const sole = (k, up) => [wx + d[0] * k, Math.max(0.028, wy + d[1] * k + up), wz - side * 0.2 * k]; /* toes turned in */
    const paw = [[...sole(0.015, -0.038), 0.078, 0.095], [...sole(0.1, -0.05), 0.056, 0.104], [...sole(0.175, -0.064), 0.036, 0.09], [...sole(0.215, -0.072), 0.012, 0.052]];
    /* bowed: the elbow and knee stand out from the line of the leg */
    const [s0, s1, s2] = fore ? SHANK.fore : SHANK.hind;
    const limb = fore
      ? [[...on(root, joint, -0.3, 0, 0, -0.07), 0.05, 0.03], [...on(root, joint, 0.1, -0.01, 0, -0.025), 0.19, 0.095], [...on(root, joint, 0.6, -0.015, 0, 0.012), 0.178, 0.12],
        [...on(root, joint, 1, -0.005, 0, 0.032), 0.152, 0.122], [...on(joint, wrist, 0.35, 0, 0, 0.024), s0, 0.118], [...on(joint, wrist, 0.7, 0, 0, 0.008), s1, 0.11], [...on(joint, wrist, 0.96), s2, 0.1]]
      : [[...on(root, joint, -0.18, 0, 0, -0.07), 0.07, 0.03], [...on(root, joint, 0.18, -0.02, 0, -0.025), 0.215, 0.095], [...on(root, joint, 0.6, -0.02, 0, 0.008), 0.198, 0.125],
        [...on(root, joint, 1, -0.012, 0, 0.026), 0.168, 0.118], [...on(joint, wrist, 0.35, -0.02, 0, 0.018), s0, 0.112], [...on(joint, wrist, 0.7, -0.006, 0, 0.006), s1, 0.102], [...on(joint, wrist, 0.96), s2, 0.096]];
    /* the hair rides the paw below and the body above */
    const step = wx - (fore ? 0.48 : -0.55), pin = (x, y) => [step * (1 - smooth((y - 0.2) / 0.6)), bob, 0];
    const tone = (x, y) => lerp(dark, bodyTone(x, y), smooth((y - 0.52) / 0.36));
    /* above the belly a limb is the flank's own muscle: no tube edge where it crosses the body */
    const from = coat(mesh, [...limb, ...paw], 28, { segments: 14, up: [1, 0, 0], flow: legFlow, pin, tone, edge: (x, y) => y > 0.5 && 'blend', hair: fore ? 0.05 : 0.042, share: 0.22 });
    C.merge(mesh, from, 0.86 + bob, 0.55, 0.9);
    /* long pale digging claws, longest in front */
    const claw = fore ? 0.085 : 0.05;
    for (const dz of [-0.055, -0.018, 0.02, 0.055]) {
      const at = sole(0.185, -0.062), z = at[2] + dz;
      C.tube(mesh, [[at[0], at[1], z, 0.014, 0.012], [at[0] + claw * 0.65, at[1] - 0.004, z + dz * 0.15, 0.01, 0.008], [at[0] + claw, Math.max(0.004, at[1] - 0.03), z + dz * 0.2, 0.002, 0.002]], 4, { segments: 5, material: 7 });
    }
  }

  function head(mesh, neck, look, sniff) {
    const a = lerp(-0.36, 0.42, look) + sniff * 0.05, c = Math.cos(a), s = Math.sin(a);
    const b = lerp(0.26, 0.12, look), cb = Math.cos(b), sb = Math.sin(b); /* turned a little to the viewer */
    const dir = (x, y, z) => [x * cb - z * sb, y, x * sb + z * cb];
    const at = (x, y, z = 0) => { const p = dir(x * c - y * s, x * s + y * c, z); return [neck[0] + p[0], neck[1] + p[1], neck[2] + p[2]]; };
    const pin = () => [neck[0] - 1.04, neck[1] - NECK_y, 0];
    const flow = (x, y, z) => headFlow(x, y, z, neck, a, b);
    const local_x = (x, y) => (x - neck[0]) * c + (y - neck[1]) * s;
    const part = (rows, under, segments, rings, tone, edge) => coat(mesh, rows.map(([x, lip, h, w]) => [...at(x, lip + (under ? -h : h)), h, w]), rings,
      { segments, flow, pin, tone, edge, hair: 0.022, share: 0.25 });
    const nape = mesh.v.length / 10;
    part(SKULL, false, 22, 24, (x, y) => { const k = local_x(x, y); /* the coat of the neck, then the face, then a paler muzzle */
      const l = (y - neck[1]) * c - (x - neck[0]) * s, ring = Math.exp(-(((k - 0.17) / 0.045) ** 2 + ((l - 0.045) / 0.035) ** 2)); /* round the eye */
      return lerp(bodyTone(neck[0], y), lerp(0.66, 0.95, smooth((k - 0.15) / 0.12)), smooth(k / 0.14)) + 0.4 * ring; }, /* a paler muzzle, and paler hair round the eye so the dark of it reads */
      (x, y) => local_x(x, y) < 0.07 && 'blend'); /* no line where the skull leaves the neck: that made it a ball */
    /* a socket under a brow ridge */
    const EYE = [0.17, 0.048];
    C.sculpt(mesh, nape, [-1, 1].flatMap((z) => [
      { at: at(EYE[0], EYE[1], z * 0.128), r: 0.042, push: -0.01 },
      { at: at(EYE[0] - 0.012, EYE[1] + 0.04, z * 0.122), r: 0.064, push: 0.015 },
    ]));
    /* the back of the skull is shaded as the neck it is buried in, so no dark ring marks where it starts */
    C.neckBlend(mesh, nape, (x, y) => 1 - smooth((local_x(x, y) + 0.04) / 0.16), () => [0, neck[1] - 0.04, 0]);
    /* the angle of the jaw is ruled against the throat, so the head is set on the neck and not a ball on it */
    part(JAW, true, 14, 14, () => 0.42, (x, y) => local_x(x, y) < 0.12);
    /* the mouth: a short thin line from under the nose back and down to its corner, never sagging into a smile */
    const lip = C.gapeLine([0.368, -0.08, 0.044], [0.235, -0.108, 0.093], { bow: 0.008 });
    for (const z of [-1, 1]) C.tube(mesh, lip.map(([x, y, w], i) => { const r = i && i < lip.length - 1 ? 0.0042 : 0.002; return [...at(x, y, z * w), r, r]; }), 9, { segments: 6, material: 8 });
    const axis = (x, y, z) => dir(x * c - y * s, x * s + y * c, z);
    C.blob(mesh, at(0.382, 0.03), axis(1, 0, 0), 0.028, 0.04, 0.056, 8, 14);                  /* a broad nose pad */
    C.blob(mesh, at(0.4, 0.052, 0.018), axis(1, 0, 0), 0.01, 0.005, 0.012, 9, 8);             /* its wet shine */
    const ears = mesh.v.length / 10;
    for (const z of [-1, 1]) {
      /* small round ears, set wide on the back of the skull, cupped forward */
      const ear = C.createMesh(), r = EAR.radius;
      C.blob(ear, at(EAR.x, EAR.y, z * EAR.z), axis(1, 0.1, z * 0.35), 0.024, r, r * 0.92, C.FUR, 14);
      C.comb(ear, 0, { flow: () => [-0.5, 1, 0], pin, tone: () => 0.22, yaw: VIEW.yaw, pitch: VIEW.pitch });
      C.guardHairs(ear, 0, { flow: (x, y) => { const o = at(EAR.x, EAR.y, z * EAR.z); return [x - o[0] - 0.02, y - o[1], 0]; }, toCam: TO_CAM, length: 0.018, share: 0.8 });
      const base = mesh.v.length / 10;
      for (const n of ear.v) mesh.v.push(n);
      for (const n of ear.i) mesh.i.push(n + base);
      C.blob(mesh, at(EAR.x + 0.022, EAR.y - 0.004, z * (EAR.z + 0.008)), axis(1, 0.1, z * 0.35), 0.008, r * 0.52, r * 0.46, 8, 8);
      C.blob(mesh, at(0.17, 0.048, z * 0.131), axis(1, 0, z * 0.8), EYE_radius * 1.6, EYE_radius * 1.15, EYE_radius * 1.2, 8, 8); /* a small eye */
      C.blob(mesh, at(0.178, 0.054, z * 0.148), axis(1, 0, z), 0.003, 0.004, 0.004, 9, 5);
    }
    C.headgear(mesh, ears);
    C.mark(mesh, { centre: at(0.08, 0.03), crown: at(0.08, 0.215), snout: at(0.385, -0.02), eyeL: at(0.17, 0.048, -0.131), eyeR: at(0.17, 0.048, 0.131) });
  }

  function model(mesh, { phase, look, t_s }) {
    const up = smooth(look), g = gait(phase), neck = headAt(phase, up);
    body(mesh, g, neck);
    head(mesh, neck, up, up * Math.sin(t_s * TAU * 2.2) * Math.max(0, Math.sin(t_s * 1.7)));
    for (const l of legs(phase, up)) leg(mesh, g.bob, l);
    coat(mesh, [[-0.79, 0.95, 0, 0.06, 0.07], [-0.87, 0.92, 0, 0.04, 0.045], [-0.905, 0.87, 0, 0.008, 0.008]], 7, { segments: 12, flow: () => [-1, -0.8, 0], tone: () => 0.35, hair: 0.05, share: 0.8 });
    return mesh;
  }

  C.grizzly = { SPEED_kmh, STRIDE_Hz, STRIDE_m, DUTY, STILL_PHASE, HUMP_y, BONES, BODY, SHANK, gait, legs, headAt, advance,
    bodyFlow, legFlow, faceFlow, headFlow, SKULL, JAW, EAR, EYE_radius, model };
  if (!C.AtelierCreature) return;

  class CreatureGrizzly extends C.AtelierCreature {
    get animal() { return 'Grizzly bear'; }
    get action() { return 'Stop and sniff'; }
    get helmetFit() { return { r: 1.4, at: [.16, .2], neck: [-1, -.4], collar: 42, zoom: .82 }; }
    get view() { return VIEW; }

    reset() { this.now = { phase: 0, look: 0, t_s: 0 }; }
    pose() { this.now = { phase: STILL_PHASE, look: 0, t_s: 0 }; }
    get busy() { return this.now.look > 0; }
    step(dt_s, held) { this.now = advance(this.now, dt_s, held); }

    build(mesh) {
      model(mesh, this.now);
      return { scroll: this.now.phase * STRIDE_m };
    }

    describe() {
      if (this.now.look > 0.5) return 'Grizzly bear standing still, head raised, sniffing the air.';
      return `Grizzly bear walking at ${SPEED_kmh} km/h: ${STRIDE_Hz.toFixed(2)} strides a second, ${STRIDE_m.toFixed(2)} m each.`;
    }
  }
  C.AtelierCreature.define('creature-grizzly', CreatureGrizzly);
})();
