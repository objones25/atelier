/* <creature-bat>: a flying fox in flapping flight, its wing membrane stretched from finger bones to the ankle.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Proportions from a Pteropus skeleton, the beat from Pteropus flight studies, the outline drawn by eye.
   The unit is one forearm, about 17 cm. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, norm } = C.v;

  const BEAT_Hz = 2.9, DOWN = 0.56, TURN_deg = 28;
  const BONES = { upper: 0.7, forearm: 1, fingers: [0.8, 2.0, 1.5, 1.3], thigh: 0.36, shin: 0.4, foot: 0.3 };
  const STILL = { phase: 0, bank_deg: 0, t_s: 0 };
  const RAD = Math.PI / 180, TAU = Math.PI * 2, PITCH = 19 * RAD; /* of the wing's chord */

  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const smooth = (k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;

  /* phase 0 is the top: down for 0.56 of the beat, up with the wing drawn in. The ankle goes with the wing tip */
  function stroke(phase) {
    const q = wrap(phase), down = q <= DOWN, k = down ? q / DOWN : (q - DOWN) / (1 - DOWN);
    const c = Math.cos(Math.PI * k) * (down ? 1 : -1);
    return { elevation: 8 + 34 * c, fold: down ? 0 : Math.sin(Math.PI * k), ankle: 0.14 * c };
  }

  /* degrees swept back from straight out for fingers II to V, and how much further folding sweeps each */
  const FINGERS = [[-6, 34], [12, 52], [52, 36], [100, 16]];
  const SHOULDER = [0.3, 0.12, 0.26];

  /* one wing, side -1 (left) or 1. Built flat (a forward, b outward), then lifted about the shoulder,
     the outer parts a little behind the inner ones */
  function wing(phase, side) {
    const { fold } = stroke(phase);
    const step = (from, deg, length) => [from[0] - Math.sin(deg * RAD) * length, from[1] + Math.cos(deg * RAD) * length];
    const elbow2 = step([0, 0], 34 + 24 * fold, BONES.upper), wrist2 = step(elbow2, -30 - 6 * fold, BONES.forearm);
    const lift = ([a, b], camber = 0) => {
      const e = stroke(phase - 0.07 * b / 3.5).elevation * RAD;
      /* the chord is tipped leading edge down, as on a downstroke, which also shows the sheet to a viewer above;
         then the whole plane is raised about the shoulder */
      const h = camber * Math.cos(PITCH) - a * Math.sin(PITCH);
      return [SHOULDER[0] + a * Math.cos(PITCH), SHOULDER[1] + b * Math.sin(e) + h * Math.cos(e), side * (SHOULDER[2] + b * Math.cos(e) - h * Math.sin(e))];
    };
    const fingers = FINGERS.map(([deg, swept], f) => {
      const length = BONES.fingers[f], angle = deg + swept * fold;
      let p = wrist2;
      return Array.from({ length: 8 }, (_, i) => {
        const s = i / 7;
        if (i) p = step(p, angle + 30 * s * s, length / 7); /* the bone curves back toward its tip */
        return lift(p, 0.1 * length * Math.sin(Math.PI * s));
      });
    });
    return { side, fold, shoulder: lift([0, 0]), elbow: lift(elbow2), wrist: lift(wrist2), fingers };
  }

  const hip = (side) => [-0.55, -0.02, side * 0.18];
  const ankle = (phase, side) => [-1.18, -0.08 + stroke(phase).ankle, side * 0.42];
  const knee = (phase, side) => mix(hip(side), ankle(phase, side), 0.47).map((v, i) => v + [0.02, 0.03, side * 0.08][i]);

  /* a point a fraction of the way along a polyline */
  function along(line, s) {
    const k = Math.min(line.length - 1, Math.max(0, s * (line.length - 1))), i = Math.min(line.length - 2, Math.floor(k));
    return mix(line[i], line[i + 1], k - i);
  }
  const grid = (n, m, at) => Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => at(i / (n - 1), j / (m - 1))));

  /* how deep each bay of the trailing edge is cut: uneven, so it is not a Halloween wing */
  const SCALLOP = [0.09, 0.15, 0.11];

  /* panels: three between the fingers, the big one from the last finger to the flank and ankle, one ahead of the arm */
  function membrane(w, foot) {
    const panels = [0, 1, 2].map((i) => grid(8, 7, (s, t) => {
      const trim = 1 - SCALLOP[i] * Math.sin(Math.PI * t);
      const p = mix(along(w.fingers[i], s * trim), along(w.fingers[i + 1], s * trim), t);
      p[1] += 0.09 * Math.sin(Math.PI * t) * Math.sin(Math.PI * s * 0.8) * (1 - 0.6 * w.fold);
      return p;
    }));
    const arm = [w.shoulder, w.elbow, w.wrist], tip = w.fingers[3].at(-1);
    panels.push(grid(9, 12, (s, t) => {
      /* t runs from the ankle out to the last finger's tip */
      const edge = mix(foot, tip, t), inward = 0.14 * Math.sin(Math.PI * t) * (1 + 0.25 * Math.sin(7 * t));
      const top = along(arm, t), p = mix(top, mix(edge, top, inward), s);
      const bone = along(w.fingers[3], s), chord = mix(w.wrist, tip, s);
      return p.map((v, j) => v + (bone[j] - chord[j]) * t ** 4);
    }));
    panels.push(grid(4, 9, (s, t) => mix(along(arm, t), mix(w.shoulder, w.wrist, t), s * 0.75)));
    return panels;
  }

  /* held, it rolls into a turn toward the pointer's side of the drawing */
  function advance({ phase, bank_deg, t_s }, dt_s, held, pointer_x) {
    const want = held ? (pointer_x < 0 ? -1 : 1) * TURN_deg : 0, most = dt_s * 45;
    return { phase: wrap(phase + dt_s * BEAT_Hz), bank_deg: bank_deg + Math.max(-most, Math.min(most, want - bank_deg)), t_s: t_s + dt_s };
  }

  /* ---- the mesh ---- */
  /* three quarters from the front, a little above */
  const VIEW = { yaw: 62, pitch: 38, at: [-0.12, 0.45, 0.11], span: [6.5, 5.7], radius: 4.2, ground: false };
  const TO_CAM = [Math.sin(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD), Math.sin(VIEW.pitch * RAD), Math.cos(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD)];

  const coat = (mesh, points, rings, { y0, ...o }) => C.coat(mesh, points, rings,
    { flow: () => [-1, -0.25, 0], pin: () => [0, y0, 0], hair: 0.07, share: 0.4, ...o, yaw: VIEW.yaw, pitch: VIEW.pitch });

  function sheet(mesh, rows, uv) {
    const n = rows.length, m = rows[0].length, base = mesh.v.length / 10;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = sub(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]);
      const b = sub(rows[i][Math.min(m - 1, j + 1)], rows[i][Math.max(0, j - 1)]);
      let nrm = cross(a, b);
      if (C.v.len(nrm) < 1e-9) nrm = [0, 1, 0]; /* the rows meet at the wrist */
      nrm = norm(nrm);
      if (dot(nrm, TO_CAM) < 0) nrm = scale(nrm, -1); /* a sheet has two faces: light the one seen */
      mesh.v.push(...rows[i][j], ...nrm, ...uv(i, j), C.MEMBRANE);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  const line = (mesh, points, r0, r1, material, rings = points.length) =>
    C.tube(mesh, points.map((p, i) => { const r = lerp(r0, r1, i / (points.length - 1)); return [...p, r, r]; }), rings, { segments: 6, material });

  function wings(mesh, phase, side) {
    const w = wing(phase, side), foot = ankle(phase, side), panels = membrane(w, foot);
    panels.forEach((panel, k) => {
      /* strokes hang between the bones; the sheet is darkest where it meets the body */
      const taut = C.tension(panel, k < 3 ? 0.14 : 0.1);
      const shade = (i, j) => {
        const across = j / (panel[0].length - 1), from_bone = k < 3 ? Math.min(across, 1 - across) : k === 3 ? i / (panel.length - 1) : 0;
        return Math.max(0.7 * smooth((1.9 - Math.abs(panel[i][j][2])) / 1.6), smooth(1 - from_bone / 0.28));
      };
      const along_m = (i, j) => (k < 3 ? taut[i][j][0] + k * 1.37 : C.v.len(sub(panel[i][j], k === 3 ? w.wrist : w.elbow)));
      sheet(mesh, panel, (i, j) => [along_m(i, j), taut[i][j][1], shade(i, j)]);
    });
    const bone = (points, r0, r1, rings) => {
      const from = mesh.v.length / 10;
      line(mesh, points, r0, r1, C.BONE, rings);
      /* strokes run the length of the bone */
      for (let i = from * 10; i < mesh.v.length; i += 10) mesh.v[i + 6] = mesh.v[i + 7] * mesh.v[i + 8];
    };
    bone([mix(w.shoulder, [0.1, 0, 0], 0.5), w.shoulder, mix(w.shoulder, w.elbow, 0.5), w.elbow], 0.13, 0.065, 9);
    bone([w.elbow, mix(w.elbow, w.wrist, 0.5), w.wrist], 0.072, 0.052, 7);
    for (const f of w.fingers) bone(f, 0.04, 0.009, 11);
    /* the free trailing edge, ruled in ink: the sheet has no outline of its own */
    for (let i = 0; i < 3; i++) line(mesh, panels[i].at(-1), 0.011, 0.011, 11, 9);
    line(mesh, panels[3].at(-1), 0.011, 0.011, 11, 14);
    /* the thumb and the second finger both end in a claw */
    line(mesh, [w.wrist, add(w.wrist, [0.2, 0.05, 0]), add(w.wrist, [0.3, -0.07, 0])], 0.042, 0.005, 8, 7);
    /* the leg, trailing back to a hooked foot */
    const k = knee(phase, side);
    coat(mesh, [[...hip(side), 0.16, 0.13], [...mix(hip(side), k, 0.6), 0.1, 0.09], [...k, 0.065, 0.06], [...mix(k, foot, 0.6), 0.046, 0.046], [...foot, 0.036, 0.036]], 10,
      { segments: 8, tone: () => 0.25, hair: 0.05, y0: 0 });
    for (const spread of [-0.09, -0.03, 0.03, 0.09]) {
      const toe = add(foot, [-0.24, -0.02, spread]);
      line(mesh, [foot, toe, add(toe, [-0.06, -0.09, spread * 0.2])], 0.022, 0.004, 8, 5);
    }
  }

  /* [x, y, half height, half width]: a small rump and waist, a deep broad chest for the flight muscles, a short thick neck */
  const BODY = [[-0.8, -0.04, 0.03, 0.03], [-0.62, -0.03, 0.18, 0.17], [-0.3, -0.05, 0.22, 0.21], [0.05, -0.05, 0.37, 0.36], [0.4, 0.02, 0.43, 0.44], [0.7, 0.23, 0.3, 0.29], [1.02, 0.47, 0.2, 0.19]];
  /* the head from the back of the skull to the nose: a domed cranium and a long, fine muzzle like a fox's */
  const HEAD = [[-0.24, 0, 0.06, 0.06], [-0.1, 0.01, 0.22, 0.21], [0.08, 0.025, 0.235, 0.22], [0.23, -0.025, 0.17, 0.165], [0.36, -0.07, 0.115, 0.11], [0.49, -0.095, 0.088, 0.085], [0.6, -0.11, 0.064, 0.062], [0.645, -0.115, 0.014, 0.014]];
  /* the head's size, and its turn across the body so that we see the face from the side */
  const HEAD_AT = [1.2, 0.66, 0], G = 1.62, HEAD_TURN_deg = 32;

  /* the skull's ends along the head, and on it (creature-geom SKULLS) the eye and the corner of the mouth */
  const SKULL_x = [0.645, -0.1];
  const xAt = (k) => SKULL_x[0] - k * (SKULL_x[0] - SKULL_x[1]);
  const EYE = { x: xAt(C.SKULLS.bat.eye), y: -0.004, z: 0.106, r: 0.054 };
  const GAPE = C.gapeLine([0.615, -0.13], [xAt(C.SKULLS.bat.gape), -0.118], { bow: 0.008 });
  /* half width of the head's skin at x and height y */
  const wide = (x, y) => {
    const i = Math.max(1, HEAD.findIndex((r) => r[0] >= x)), a = HEAD[i - 1], b = HEAD[i], f = (x - a[0]) / (b[0] - a[0]);
    const [cy, h, w] = [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * f);
    return w * Math.sqrt(Math.max(0.04, 1 - ((y - cy) / h) ** 2));
  };

  /* the mantle round the shoulders is paler than the back, belly and face */
  const mantle = (x) => Math.exp(-(((x - 0.68) / 0.26) ** 2));

  /* the flight muscle of one side, [x, y, z, radius]: from the chest, over the shoulder, onto the upper arm */
  function muscle(phase, side) {
    const w = wing(phase, side);
    return [[0.12, -0.12, side * 0.18, 0.2], [...mix([0.3, 0.04, side * 0.28], w.shoulder, 0.4), 0.24], [...mix(w.shoulder, w.elbow, 0.2), 0.15], [...mix(w.shoulder, w.elbow, 0.55), 0.072]];
  }

  function head(mesh, y0, t_s) {
    const c = Math.cos(HEAD_TURN_deg * RAD), s = Math.sin(HEAD_TURN_deg * RAD);
    const turn = (x, y, z) => [x * c + z * s, y, z * c - x * s];
    const at = (x, y, z = 0) => { const p = turn(x * G, (y - 0.12 * x) * G, z * G); return [HEAD_AT[0] + p[0], y0 + HEAD_AT[1] + p[1], HEAD_AT[2] + p[2]]; };
    /* metres along the head of a point in the world */
    const along_head = (x, z) => ((x - HEAD_AT[0]) * c - (z - HEAD_AT[2]) * s) / G;
    /* a fox's face: a russet cap, a darker mask through the eye and a dark muzzle */
    const skin = mesh.v.length / 10;
    coat(mesh, HEAD.map(([x, y, h, w]) => [...at(x, y), h * G, w * G]), 24,
      { segments: 20, flow: () => turn(-1, -0.25, 0), hair: 0.035, share: 0.3, y0,
        /* pale cheek and brow round a dark muzzle, and the back of the skull ruled off the pale ruff behind it */
        edge: (x, y, z) => along_head(x, z) < -0.03,
        tone: (x, y, z) => { const k = along_head(x, z); const ring = Math.exp(-(((k - EYE.x) / 0.085) ** 2 + ((y - at(EYE.x, EYE.y)[1]) / (0.085 * G)) ** 2));
          return 0.5 + 0.4 * Math.exp(-(((k - 0.16) / 0.16) ** 2)) - 0.4 * smooth((k - 0.38) / 0.16) + 0.4 * ring; } });
    C.blob(mesh, at(0.63, -0.103), turn(1, -0.12, 0), 0.045 * G, 0.042 * G, 0.05 * G, 8, 12); /* the nose */
    /* a socket under the bony ring of the orbit */
    C.sculpt(mesh, skin, [-1, 1].flatMap((z) => [
      { at: at(EYE.x, EYE.y, z * EYE.z), r: 0.1, push: -0.018 },
      { at: at(EYE.x - 0.01, EYE.y + 0.085, z * (EYE.z - 0.008)), r: 0.11, push: 0.022 },
    ]));
    for (const z of [-1, 1]) {
      C.tube(mesh, GAPE.map(([x, y], i) => { const r = i && i < GAPE.length - 1 ? 0.007 : 0.003; return [...at(x, y, z * wide(x, y) * 1.06), r, r]; }), 9, { segments: 5, material: 8 });
      /* a large dark eye, as a fruit bat's is, under its lids */
      C.eye(mesh, { at: at(EYE.x, EYE.y, z * EYE.z), out: turn(0.5, 0.05, z), r: EYE.r * G, lid: 0.2, under: 0,
        iris: (m, from) => C.paint(m, from, C.TWO_TONE, (x, y, zz, u, v, circ) => [u, v * circ, -0.25]),
        skin: (m, from) => C.paint(m, from, C.TWO_TONE, (x, y, zz, u, v, circ) => [u, v * circ, 0]) });
      /* big pointed ears, cupped, turning a little as it listens */
      const ear = mesh.v.length / 10;
      const flick = 0.03 * Math.sin(t_s * 2.3 + z) ** 5;
      const rows = [[-0.03, 0.17, 0.13, 0.07, 0.05], [-0.07, 0.31, 0.18, 0.045, 0.11], [-0.11 - flick, 0.47, 0.215, 0.03, 0.085], [-0.14 - flick, 0.63, 0.24, 0.008, 0.008]];
      coat(mesh, rows.map(([x, y, w, h, wide]) => [...at(x, y, z * w), h * G, wide * G]), 9, { segments: 10, up: turn(1, 0, 0), flow: () => turn(-0.3, 1, 0), tone: () => 0.08, edge: true, hair: 0.02, share: 0.4, y0 });
      C.tube(mesh, rows.map(([x, y, w, h, wide]) => [...at(x + h * 0.85, y, z * w), 0.008, wide * G * 0.52]), 8, { segments: 8, material: 8, up: turn(1, 0, 0) });
      C.headgear(mesh, ear);
    }
    C.mark(mesh, { centre: at(0.08, 0), crown: at(0.08, 0.26), snout: at(SKULL_x[0], -0.115), eyeL: at(EYE.x, EYE.y, -EYE.z), eyeR: at(EYE.x, EYE.y, EYE.z) });
  }

  /* roll the whole animal about its line of flight */
  function roll(mesh, deg) {
    const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), v = mesh.v;
    for (let i = 0; i < v.length; i += 10) for (const at of [i + 1, i + 4]) {
      const y = v[at], z = v[at + 1];
      v[at] = y * c - z * s; v[at + 1] = y * s + z * c;
    }
  }

  function model(mesh, { phase, bank_deg, t_s }) {
    /* the body rises against the wings */
    const y0 = -0.09 * Math.cos(TAU * phase);
    for (const side of [-1, 1]) {
      const from = mesh.v.length / 10;
      wings(mesh, phase, side);
      for (let i = from * 10 + 1; i < mesh.v.length; i += 10) mesh.v[i] += y0;
    }
    coat(mesh, BODY.map(([x, y, h, w]) => [x, y0 + y, 0, h * 1.18, w * 1.15]), 30,
      { segments: 26, tone: (x, y) => 0.06 + 0.5 * mantle(x) * smooth((y - y0 + 0.1) / 0.35), hair: 0.085, share: 0.45, y0 });
    /* the shoulders that drive the wings, ruled where they lie on the chest */
    for (const side of [-1, 1]) {
      coat(mesh, muscle(phase, side).map(([x, y, z, r]) => [x, y0 + y, z, r, r]), 14,
        { segments: 14, flow: () => [-1, -0.5, side * 0.4], tone: (x) => 0.3 + 0.35 * mantle(x), edge: (x, y, z) => Math.abs(z) < 0.55 && x < 0.45, hair: 0.04, share: 0.3, y0 });
    }
    head(mesh, y0, t_s);
    roll(mesh, bank_deg);
    return mesh;
  }

  C.bat = { SKULL_x, EYE, GAPE, BODY, HEAD_TURN_deg, muscle, BEAT_Hz, DOWN, TURN_deg, BONES, STILL, VIEW, stroke, wing, ankle, membrane, advance, model };
  if (!C.AtelierCreature) return;

  class CreatureBat extends C.AtelierCreature {
    get animal() { return 'Flying fox'; }
    get action() { return 'Bank into a turn'; }
    get helmetFit() { return { r: 1.35, at: [.1, .35], neck: [-1, -.2], collar: 38 }; }
    get view() { return VIEW; }

    connectedCallback() {
      super.connectedCallback();
      this.pointer_x = null;
      const signal = this.abort.signal;
      this.stage.addEventListener('pointermove', (e) => {
        const r = this.stage.getBoundingClientRect();
        this.pointer_x = (e.clientX - r.left) / r.width * 2 - 1;
      }, { signal });
      this.stage.addEventListener('pointerleave', () => { this.pointer_x = null; }, { signal });
    }

    reset() { this.now = { phase: 0.2, bank_deg: 0, t_s: 0 }; }
    pose() { this.now = { ...STILL }; }
    get busy() { return Math.abs(this.now.bank_deg) > 0.01; }
    step(dt_s, held) { this.now = advance(this.now, dt_s, held, this.pointer_x); }

    build(mesh) {
      model(mesh, this.now);
      return {};
    }

    describe() {
      const bank = Math.round(Math.abs(this.now.bank_deg));
      const doing = bank > 4 ? `banking ${bank}° ${this.now.bank_deg < 0 ? 'left' : 'right'}` : 'flying level';
      return `Flying fox ${doing}, ${BEAT_Hz} wingbeats a second, the downstroke ${DOWN} of each beat.`;
    }
  }
  C.AtelierCreature.define('creature-bat', CreatureBat);
})();
