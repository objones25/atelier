/* <creature-dragon>: a dragon in a banking turn, its wing membrane stretched between finger bones.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   An invented animal: the wing is a bat's, the beat from Jensen et al. 2024, the outline drawn by eye. Metres. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, norm } = C.v;

  const MASS_kg = 100, AREA_m2 = 20;
  const BEAT_Hz = 0.88 * Math.sqrt(MASS_kg) / AREA_m2;
  const bankAngle_deg = (speed_mps, radius_m) => Math.atan(speed_mps ** 2 / (radius_m * 9.81)) * 180 / Math.PI;
  const CRUISE_deg = bankAngle_deg(12, 30), TIGHT_deg = bankAngle_deg(12, 20);
  const UPPER_m = 1.52, BONES = { upper: UPPER_m, forearm: 1.5 * UPPER_m, finger: 2.5 * UPPER_m };
  const STILL = { phase: 0, bank_deg: 25 };
  const RAD = Math.PI / 180, TAU = Math.PI * 2;

  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const smooth = (k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  const wrap = (p) => ((p % 1) + 1) % 1;

  /* phase 0 is the top: down for the first half, up for the second with the wing partly folded */
  function stroke(phase) {
    const q = wrap(phase);
    return { elevation: 7 + 31 * Math.cos(TAU * q), fold: q > 0.5 ? Math.sin(Math.PI * (q - 0.5) * 2) : 0 };
  }

  /* a point a fraction of the way along a polyline */
  function along(line, s) {
    const k = Math.min(line.length - 1, Math.max(0, s * (line.length - 1))), i = Math.min(line.length - 2, Math.floor(k));
    return mix(line[i], line[i + 1], k - i);
  }

  /* fingers: [degrees swept back from straight out, share of the longest, how far folding sweeps it] */
  const FINGERS = [[10, 1, 46], [36, 0.93, 40], [63, 0.8, 30], [92, 0.66, 20]];
  const SHOULDER = [0.5, 0.2, 0.3];

  /* one wing, side -1 (left) or 1: the joints and the four finger bones. Built flat (forward a, outward b),
     then lifted about the shoulder, the outer parts a little behind the inner ones */
  function wing(phase, side) {
    const { fold } = stroke(phase);
    const step = (from, deg, length) => [from[0] - Math.sin(deg * RAD) * length, from[1] + Math.cos(deg * RAD) * length];
    const elbow2 = step([0, 0], 27 + 22 * fold, BONES.upper), wrist2 = step(elbow2, -34 - 14 * fold, BONES.forearm);
    const lift = ([a, b], camber = 0) => {
      const e = stroke(phase - 0.13 * b / 6).elevation * RAD;
      return [SHOULDER[0] + a, SHOULDER[1] + b * Math.sin(e) + camber, side * (SHOULDER[2] + b * Math.cos(e))];
    };
    const fingers = FINGERS.map(([deg, share, swept]) => {
      const length = BONES.finger * share, angle = deg + swept * fold;
      return Array.from({ length: 10 }, (_, i) => {
        const s = i / 9, p = step(wrist2, angle + 14 * s * s, length * s); /* the bone bends back toward its tip */
        return lift(p, 0.22 * share * Math.sin(Math.PI * s));
      });
    });
    return { side, fold, shoulder: lift([0, 0]), elbow: lift(elbow2), wrist: lift(wrist2), fingers };
  }

  const trim = (t) => 1 - 0.17 * Math.sin(Math.PI * t); /* the scalloped trailing edge */
  const grid = (n, m, at) => Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => at(i / (n - 1), j / (m - 1))));

  /* panels of points: three between the fingers, one from the arm back to the flank, one ahead of the elbow */
  function membrane(w) {
    const panels = [0, 1, 2].map((i) => grid(11, 9, (s, t) => {
      const p = mix(along(w.fingers[i], s * trim(t)), along(w.fingers[i + 1], s * trim(t)), t);
      p[1] += 0.2 * Math.sin(Math.PI * t) * Math.sin(Math.PI * s * 0.8) * (1 - 0.5 * w.fold);
      return p;
    }));
    const arm = [w.shoulder, w.elbow, w.wrist], flank = [-1.15, -0.05, w.side * 0.2], tip = w.fingers[3].at(-1);
    panels.push(grid(9, 13, (s, t) => {
      const edge = mix(flank, tip, t);
      const inward = 0.22 * Math.sin(Math.PI * t);
      const p = mix(along(arm, t), mix(edge, along(arm, t), inward), s);
      /* the outer side follows the curve of the last finger */
      const bone = along(w.fingers[3], s), chord = mix(w.wrist, tip, s);
      return p.map((v, j) => v + (bone[j] - chord[j]) * t ** 4);
    }));
    panels.push(grid(5, 11, (s, t) => mix(along(arm, t), mix(w.shoulder, w.wrist, t), s)));
    return panels;
  }

  /* which way and how hard it turns: toward the side of the drawing the pointer is on */
  const bankTarget_deg = (held, pointer_x) => (held ? (pointer_x < 0 ? -1 : 1) * TIGHT_deg : CRUISE_deg);

  const ALT = 4; /* the body's height: the ground is not drawn */
  /* seen from above and ahead of its left side, where a right turn shows the back and both wings */
  const VIEW = { yaw: 136, pitch: 52, radius: 7, ground: false };
  /* what the whole wingbeat takes up at four banks: [bank, centre, width, height]. The frame follows the turn,
     so the animal fills it cruising instead of leaving room for the steepest left turn all the time */
  const FRAMES = [[-36, [-0.59, 4.18, -0.26], 9.75, 12.3], [0, [-0.71, 4.53, 0.27], 10.3, 10.9],
    [26, [-0.81, 4.73, 0.52], 10.25, 7.9], [36, [-0.7, 4.65, 0.49], 10.1, 6.8]];
  function frame(bank) {
    let i = 0;
    while (i < FRAMES.length - 2 && bank > FRAMES[i + 1][0]) i++;
    const [a, b] = [FRAMES[i], FRAMES[i + 1]];
    const t = Math.min(1, Math.max(0, (bank - a[0]) / (b[0] - a[0])));
    return { ...VIEW, at: mix(a[1], b[1], t), span: [lerp(a[2], b[2], t), lerp(a[3], b[3], t)] };
  }
  const TO_CAM = [Math.sin(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD), Math.sin(VIEW.pitch * RAD), Math.cos(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD)];

  /* a sheet through a grid of points; `uv(i, j)` gives its three surface coordinates */
  function sheet(mesh, rows, uv) {
    const n = rows.length, m = rows[0].length, base = mesh.v.length / 10;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = sub(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]);
      const b = sub(rows[i][Math.min(m - 1, j + 1)], rows[i][Math.max(0, j - 1)]);
      let nrm = cross(a, b);
      if (C.v.len(nrm) < 1e-9) nrm = [0, 1, 0]; /* the rows meet at the wrist */
      mesh.v.push(...rows[i][j], ...norm(nrm), ...uv(i, j), C.MEMBRANE);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + m;
      mesh.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
    return [base, mesh.v.length / 10];
  }

  function wings(mesh, phase, side, sheets) {
    const w = wing(phase, side);
    membrane(w).forEach((panel, k) => {
      /* strokes hang between the bones; the sheet is darkest where it meets the body */
      const taut = C.tension(panel, k < 3 ? 0.34 : k === 3 ? 0.26 : 0.1);
      /* shade: by the body, and in the gutter along each bone, so the bones stand out of the skin */
      const shade = (i, j) => {
        const across = j / (panel[0].length - 1), from_bone = k < 3 ? Math.min(across, 1 - across) : k === 3 ? i / (panel.length - 1) : 0;
        return Math.max(0.8 * smooth((3.2 - Math.abs(panel[i][j][2])) / 2.6), smooth(1 - from_bone / 0.3));
      };
      /* by the body the folds swing round the wrist, and ahead of the arm they span the elbow from bone to bone,
         so no stroke copies the corner of the arm */
      const along_m = (i, j) => (k < 3 ? taut[i][j][0] + k * 1.37 : C.v.len(sub(panel[i][j], k === 3 ? w.wrist : w.elbow)));
      sheets.push(sheet(mesh, panel, (i, j) => [along_m(i, j), taut[i][j][1] * (k === 4 ? 0.3 : 1), shade(i, j)]));
    });
    const bone = (points, r0, r1, rings = 3) => {
      const from = mesh.v.length / 10;
      C.tube(mesh, points.map((p, i) => { const r = lerp(r0, r1, i / (points.length - 1)); return [...p, r, r]; }), points.length * rings, { segments: 8, material: C.BONE });
      /* strokes run the length of the bone */
      for (let i = from; i < mesh.v.length / 10; i++) { const at = i * 10; mesh.v[at + 6] = mesh.v[at + 7] * mesh.v[at + 8]; }
    };
    bone([mix(w.shoulder, [0.4, 0, 0], 0.6), w.shoulder, mix(w.shoulder, w.elbow, 0.45), w.elbow], 0.26, 0.15);
    bone([w.elbow, mix(w.elbow, w.wrist, 0.5), w.wrist], 0.17, 0.12);
    for (const f of w.fingers) bone(f, 0.105, 0.022, 2);
    for (const [at, r] of [[w.elbow, 0.18], [w.wrist, 0.17]]) C.blob(mesh, at, [1, 0, 0], r, r, r, C.BONE, 10); /* knuckles */
    /* the flight muscle that swells over the root of the arm */
    C.blob(mesh, mix(w.shoulder, w.elbow, 0.14), sub(w.elbow, w.shoulder), 0.55, 0.3, 0.3, 6, 12);
    /* the thumb: a hooked claw at the wrist, out ahead of the wing */
    const hook = add(w.wrist, [0.42, 0, 0]);
    C.tube(mesh, [[...w.wrist, 0.09, 0.09], [...hook, 0.055, 0.055], [...add(hook, [0.14, -0.26, 0]), 0.005, 0.005]], 9, { segments: 8, material: 8 });
  }

  /* [x, y, half height, half width] from tail tip to the back of the skull: a deep keel of breast for the flight
     muscles and a neck thick enough to carry the head */
  const BODY = [[-4.3, 0.02, 0.015, 0.015], [-3.5, -0.05, 0.075, 0.068], [-2.6, -0.1, 0.16, 0.145], [-1.8, -0.08, 0.27, 0.24], [-1.15, -0.02, 0.43, 0.36],
    [-0.6, -0.02, 0.45, 0.36], [0, -0.14, 0.66, 0.46], [0.5, -0.19, 0.78, 0.53], [0.95, -0.02, 0.6, 0.44], [1.35, 0.27, 0.37, 0.3], [1.75, 0.6, 0.27, 0.23], [2.15, 0.8, 0.22, 0.19], [2.4, 0.8, 0.24, 0.21]];

  function body(mesh, y0, phase, bank, breath) {
    const points = BODY.map(([x, y, h, w]) => {
      const back = smooth((-x - 0.8) / 3.4), chest = Math.exp(-(((x - 0.45) / 0.55) ** 2)) * breath * 0.025;
      /* the tail swings into the turn and waves a beat behind the wings */
      const aside = back * back * (0.7 * bank / TIGHT_deg + 0.12 * Math.sin(TAU * phase - 2));
      return [x, y0 + y + back * 0.22 * Math.sin(TAU * (phase - 0.3)), aside, h * (1 + chest), w * (1 + chest)];
    });
    const path = C.resample(points, 72);
    C.loft(mesh, path, { segments: 24, material: 6 });
    /* a low crest of spines down the neck, back and tail */
    for (let i = 4; i < 70; i += 3) {
      const [x, y, z, h] = path[i], tall = 0.08 + h * 0.28;
      C.tube(mesh, [[x, y + h * 0.9, z, 0.075, 0.022], [x - tall * 0.5, y + h + tall * 0.6, z, 0.03, 0.01], [x - tall * 1.1, y + h + tall * 0.75, z, 0.003, 0.003]], 4, { segments: 5, material: 8 });
    }
    return path[0];
  }

  const HEAD_SCALE = 1.6;
  function head(mesh, y0, gape) {
    const at = (x, y, z = 0) => [2.32 + x * HEAD_SCALE, y0 + 0.82 + (y - x * 0.22) * HEAD_SCALE, z * HEAD_SCALE];
    const loft = (rows, drop) => C.tube(mesh, rows.map(([x, y, h, w]) => [...at(x, y - drop * x), h * HEAD_SCALE / 1.28, w * HEAD_SCALE / 1.28]), 22, { segments: 18, material: 6, u0: 30 });
    loft([[-0.08, 0.02, 0.15, 0.15], [0.14, 0.05, 0.18, 0.18], [0.34, 0.02, 0.13, 0.12], [0.58, -0.01, 0.092, 0.085], [0.8, -0.01, 0.085, 0.072], [0.9, -0.03, 0.012, 0.012]], 0);
    loft([[0, -0.1, 0.085, 0.13], [0.3, -0.13, 0.065, 0.095], [0.6, -0.12, 0.042, 0.062], [0.82, -0.11, 0.01, 0.01]], gape);
    for (const z of [-1, 1]) {
      const horns = mesh.v.length / 10;
      C.tube(mesh, [[...at(0.12, 0.17, z * 0.1), 0.065, 0.065], [...at(-0.2, 0.34, z * 0.17), 0.04, 0.04], [...at(-0.56, 0.4, z * 0.2), 0.004, 0.004]], 14, { segments: 10, material: 7 });
      C.tube(mesh, [[...at(0.02, 0.02, z * 0.14), 0.04, 0.04], [...at(-0.24, 0.03, z * 0.24), 0.004, 0.004]], 7, { segments: 8, material: 7 });
      C.headgear(mesh, horns);
      /* a dark slit eye: an accent iris made it a cartoon */
      C.eye(mesh, { at: at(0.29, 0.09, z * 0.128), out: [0.3, 0.05, z], r: 0.064, pupil: 'slit', tone: 0.55, lid: 0.3, under: 0.1,
        skin: (m, from) => C.paint(m, from, C.TWO_TONE, (x, y, zz, u, v, circ) => [u, v * circ, 0]) });
      C.tube(mesh, [[...at(0.16, 0.13, z * 0.11), 0.02, 0.03], [...at(0.3, 0.165, z * 0.14), 0.04, 0.045], [...at(0.45, 0.11, z * 0.09), 0.015, 0.02]], 9, { segments: 8, material: 6, u0: 30 });
      C.blob(mesh, at(0.8, 0.045, z * 0.045), [1, 0.3, z], 0.03, 0.016, 0.02, 8, 8);
      for (let i = 0; i < 6; i++) {
        const x = 0.78 - i * 0.085, side = z * (0.06 + i * 0.008);
        C.tube(mesh, [[...at(x, -0.07, side), 0.014, 0.012], [...at(x - 0.02, -0.15, side), 0.002, 0.002]], 4, { segments: 6, material: 7 });
      }
    }
    C.mark(mesh, { centre: at(0.15, 0.04), crown: at(0.15, 0.2), snout: at(0.9, -0.03), eyeL: at(0.29, 0.09, -0.128), eyeR: at(0.29, 0.09, 0.128) });
  }

  function legs(mesh, y0) {
    for (const z of [-1, 1]) {
      /* haunches trailed back under the tail, as a flying animal tucks them */
      C.tube(mesh, [[-0.8, y0 - 0.08, z * 0.2, 0.28, 0.18], [-1.15, y0 - 0.4, z * 0.42, 0.24, 0.17], [-1.45, y0 - 0.52, z * 0.46, 0.12, 0.11], [-1.8, y0 - 0.46, z * 0.42, 0.085, 0.078], [-2.15, y0 - 0.52, z * 0.42, 0.07, 0.085]], 24, { segments: 12, material: 6, u0: 20 });
      for (const spread of [-0.12, 0, 0.12]) C.tube(mesh, [[-2.12, y0 - 0.52, z * 0.42, 0.05, 0.042], [-2.42, y0 - 0.62, z * 0.42 + spread, 0.03, 0.028], [-2.53, y0 - 0.77, z * 0.42 + spread * 1.2, 0.003, 0.003]], 6, { segments: 6, material: 8 });
      /* the small forefeet, drawn up against the chest */
      C.tube(mesh, [[0.9, y0 - 0.55, z * 0.3, 0.15, 0.12], [0.75, y0 - 1.02, z * 0.36, 0.1, 0.085], [1.12, y0 - 1.06, z * 0.3, 0.062, 0.062]], 14, { segments: 8, material: 6, u0: 20 });
      for (const spread of [-0.07, 0.06]) C.tube(mesh, [[1.1, y0 - 1.06, z * 0.3, 0.035, 0.03], [1.27, y0 - 1.14, z * 0.3 + spread, 0.02, 0.018], [1.27, y0 - 1.28, z * 0.3 + spread, 0.003, 0.003]], 5, { segments: 6, material: 8 });
    }
  }

  /* roll the whole animal about its line of flight, top toward the viewer for a positive angle */
  function roll(mesh, from, y0, deg) {
    const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      for (const [at, off] of [[i + 1, y0], [i + 4, 0]]) {
        const y = v[at] - off, z = v[at + 1];
        v[at] = off + y * c - z * s; v[at + 1] = y * s + z * c;
      }
    }
  }

  function model(mesh, phase, bank, t_s) {
    const from = mesh.v.length / 10, y0 = ALT - 0.14 * Math.cos(TAU * phase), sheets = [];
    for (const side of [-1, 1]) {
      const start = mesh.v.length / 10;
      wings(mesh, phase, side, sheets);
      for (let i = start * 10 + 1; i < mesh.v.length; i += 10) mesh.v[i] += y0;
    }
    const tail = body(mesh, y0, phase, bank, Math.sin(t_s * TAU / 4));
    /* the tail vane it steers with */
    sheets.push(sheet(mesh, grid(7, 7, (s, t) => {
      const half = 0.42 * Math.sin(Math.PI * Math.min(1, s * 0.85 + 0.08)) ** 1.4 * (1 - s * 0.3);
      return [tail[0] + 0.15 - s * 1.05, tail[1] + 0.02, tail[2] + half * (t * 2 - 1)];
    }), (i, j) => [i * 0.175 - 0.09 * Math.sin(Math.PI * j / 6), i / 6, 0]));
    head(mesh, y0, 0.08);
    legs(mesh, y0);
    roll(mesh, from, ALT, bank);
    /* a sheet has two faces: light the one the viewer sees */
    for (const [a, b] of sheets) for (let i = a * 10; i < b * 10; i += 10) {
      if (mesh.v[i + 3] * TO_CAM[0] + mesh.v[i + 4] * TO_CAM[1] + mesh.v[i + 5] * TO_CAM[2] < 0) for (let j = 3; j < 6; j++) mesh.v[i + j] *= -1;
    }
    return { mesh };
  }

  C.dragon = { MASS_kg, AREA_m2, BEAT_Hz, BONES, CRUISE_deg, TIGHT_deg, STILL, bankAngle_deg, bankTarget_deg, stroke, wing, membrane, along, trim, BODY, frame, model };
  if (!C.AtelierCreature) return;

  class CreatureDragon extends C.AtelierCreature {
    get animal() { return 'Dragon'; }
    get action() { return 'Tighten the turn'; }
    get helmetFit() { return { r: 1.35, at: [0, .2], neck: [-1, -.35], collar: 40, zoom: .97 }; }
    get view() { return frame(this.bank ?? CRUISE_deg); }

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

    reset() { this.phase = 0.2; this.bank = CRUISE_deg; this.t_s = 0; }
    pose() { this.phase = STILL.phase; this.bank = STILL.bank_deg; this.t_s = 1; }

    get busy() { return Math.abs(this.bank - CRUISE_deg) > 0.01; }
    step(dt_s, held) {
      this.phase = wrap(this.phase + dt_s * BEAT_Hz);
      this.t_s += dt_s;
      const want = bankTarget_deg(held, this.pointer_x), most = dt_s * 50;
      this.bank += Math.max(-most, Math.min(most, want - this.bank));
    }

    build(mesh) {
      model(mesh, this.phase, this.bank, this.t_s);
      return {};
    }

    describe() {
      const bank = Math.round(Math.abs(this.bank));
      return `Dragon (invented: ${MASS_kg} kg on ${AREA_m2} m² of wing) banking ${bank}° ${this.bank < 0 ? 'left' : 'right'}, ${BEAT_Hz.toFixed(2)} wingbeats a second.`;
    }
  }
  C.AtelierCreature.define('creature-dragon', CreatureDragon);
})();
