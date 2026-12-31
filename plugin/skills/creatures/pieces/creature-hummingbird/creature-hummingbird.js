/* <creature-hummingbird>: a ruby-throated hummingbird hovering beside a trumpet flower.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   42 Hz wingbeat, 114 degree stroke in a plane 12 degrees from level, wing and chord lengths: PMC4233705.
   The wing is drawn at 7.5 Hz, eight poses a beat at 60 frames a second, every one crisp. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, cross, norm } = C.v;

  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const LENGTH_m = 1.6, WING_m = 0.894, CHORD_m = 0.234, BILL_m = 0.4, TONGUE_m = 0.24;
  const REAL_Hz = 42, SHOWN_Hz = 7.5, AMPLITUDE_deg = 114, PLANE_deg = 12;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };

  /* phase 0 is the forward end of the stroke; the tip rides two small loops out of the plane: a figure eight */
  const stroke = (phase) => ({ sweep_deg: AMPLITUDE_deg / 2 * Math.cos(TAU * phase), lift_deg: 10 * Math.sin(2 * TAU * phase + 0.3) });

  const rest = () => ({ phase: 0.1, dart: 0 });
  const advance = (now, dt_s, held) => ({ phase: now.phase + dt_s * SHOWN_Hz, dart: clamp(now.dart + (held ? 1.6 : -1.2) * dt_s, 0, 1) });
  const STILL = { phase: 0, dart: 0 };

  /* where the head is, hovering: everything forward of the neck hangs off this */
  const HEAD = [0.24, 0.29, 0];
  const BILL_DIR = norm([1, -0.13, 0]);
  const BILL_TIP = add(HEAD, add([0.1, 0.005, 0], scale(BILL_DIR, BILL_m)));
  const FLOWER = [1.18, 0.14, 0];
  /* how far the body has moved toward the flower, and its tilt */
  function bodyAt(now) {
    const k = smooth(now.dart);
    return { offset: scale(sub(sub(FLOWER, scale(BILL_DIR, TONGUE_m)), BILL_TIP), k), tilt_deg: 45 - 8 * k };
  }
  const tongueTip = (now) => add(add(BILL_TIP, bodyAt(now).offset), scale(BILL_DIR, TONGUE_m * smooth(now.dart)));

  const UP = [Math.sin(PLANE_deg * RAD), Math.cos(PLANE_deg * RAD), 0];
  const FORWARD = [Math.cos(PLANE_deg * RAD), -Math.sin(PLANE_deg * RAD), 0];
  /* one wing, side -1 or 1: its span, which way the leading edge points, the way it is moving, and its feathers */
  function wing(phase, side) {
    const { sweep_deg, lift_deg } = stroke(phase), a = sweep_deg * RAD, l = lift_deg * RAD;
    const flat = add(scale([0, 0, side], Math.cos(a)), scale(FORWARD, Math.sin(a)));
    const span = add(scale(flat, Math.cos(l)), scale(UP, Math.sin(l)));
    const ahead = add(scale(FORWARD, Math.cos(a)), scale([0, 0, side], -Math.sin(a))); /* the way a growing sweep goes */
    const way = -Math.sin(TAU * phase), k = clamp(way * 2.5, -1, 1);
    /* the wing turns over at each end: the leading edge rolls up and over to lead the other way */
    const lead = norm(add(scale(ahead, k * 0.87), scale(UP, 0.5 + 1.2 * (1 - Math.abs(k)))));
    const motion = scale(ahead, Math.sign(way) || 1);
    const root = [0.09, 0.13, side * 0.11];
    const at = (r, c) => add(root, add(scale(span, r), scale(lead, -c)));
    const normal = norm(cross(span, lead));
    const vanes = [];
    /* [shaft root along, root back, tip along, tip back, width]: secondaries, then primaries lapped over them */
    for (const [r0, c0, r1, c1, width] of [[0.06, 0.02, 0.1, 0.2, 0.11], [0.14, 0.02, 0.2, 0.23, 0.11], [0.21, 0.015, 0.3, 0.245, 0.11], [0.27, 0.01, 0.41, 0.25, 0.11],
      [0.31, 0.01, 0.52, 0.245, 0.11], [0.34, 0.005, 0.63, 0.22, 0.11], [0.36, 0, 0.73, 0.185, 0.11], [0.38, -0.005, 0.82, 0.135, 0.1], [0.4, -0.01, 0.88, 0.075, 0.09], [0.42, -0.015, 0.9, 0.015, 0.075]]) {
      const lift = vanes.length * 0.003;
      vanes.push({ points: [at(r0, c0), at((r0 + r1) / 2, c0 + (c1 - c0) * 0.62), at(r1, c1)].map((p) => add(p, scale(normal, lift))), width });
    }
    return { root, span, lead, motion, normal, vanes, at };
  }

  const VIEW = { yaw: 30, pitch: 22, at: [0.54, -0.02, 0], span: [2.85, 1.85], radius: 1.6, ground: false };
  const TO_CAM = [Math.sin(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD), Math.sin(VIEW.pitch * RAD), Math.cos(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD)];

  function paintFeathers(mesh, from, row_m, column_m, colour) {
    C.paint(mesh, from, C.FEATHER, (x, y, z, u, v, circ) => [u / row_m, Math.min(v, 1 - v) * circ / column_m, colour(x, y, v)]);
  }

  function wings(mesh, phase, side) {
    const w = wing(phase, side);
    for (const v of w.vanes) C.vane(mesh, v.points, v.width, { normal: w.normal, toCam: TO_CAM, pale: 0.16 });
    /* the arm along the leading edge, and the coverts over the feather roots */
    const from = mesh.v.length / 10;
    C.tube(mesh, [[...w.at(-0.03, 0.04), 0.06, 0.06], [...w.at(0.2, 0.015), 0.045, 0.045], [...w.at(0.45, 0), 0.026, 0.026], [...w.at(0.66, 0), 0.007, 0.007]], 16, { segments: 10 });
    paintFeathers(mesh, from, 0.04, 0.035, () => 0.08);
    for (let i = 0; i < 6; i++) {
      const r = 0.04 + i * 0.075;
      C.vane(mesh, [w.at(r, 0), w.at(r + 0.05, 0.05), w.at(r + 0.1, 0.11 - i * 0.008)].map((p) => add(p, scale(w.normal, 0.04))), 0.065, { normal: w.normal, toCam: TO_CAM, pale: 0 });
    }
  }

  /* the body, tipped `tilt` from level: [along its axis, half height, half width] */
  function body(mesh, tilt_deg) {
    const axis = [Math.cos(tilt_deg * RAD), Math.sin(tilt_deg * RAD), 0], at = (d) => scale(axis, d);
    const trunk = [[-0.38, 0.035, 0.05], [-0.24, 0.11, 0.11], [-0.04, 0.175, 0.155], [0.14, 0.17, 0.15], [0.28, 0.115, 0.11]];
    const from = mesh.v.length / 10;
    C.tube(mesh, [...trunk.map(([d, h, w]) => [...at(d), h, w]), [...HEAD, 0.1, 0.095]], 44, { segments: 32 });
    /* dark back, pale breast and belly, the ruby gorget under the face */
    const colour = (x, y, v) => {
      const under = Math.abs(v - 0.5) < 0.24;
      if (under && x > 0.08 && y > 0.04) return -1;
      return Math.abs(v - 0.5) < 0.2 ? 0.95 : 0.1;
    };
    paintFeathers(mesh, from, 0.045, 0.036, colour);
    const head = mesh.v.length / 10;
    const skull = [[-0.17, 0.012, 0.012], [-0.13, 0.092, 0.082], [-0.06, 0.13, 0.115], [0.02, 0.132, 0.118], [0.09, 0.108, 0.096], [0.14, 0.064, 0.055], [0.17, 0.022, 0.02]];
    C.tube(mesh, skull.map(([d, h, w]) => [...add(HEAD, [d, -0.08 * d, 0]), h, w]), 26, { segments: 28 });
    paintFeathers(mesh, head, 0.032, 0.028, (x, y) => (y < HEAD[1] - 0.025 && x > HEAD[0] - 0.09 ? -1 : y < HEAD[1] - 0.025 ? 0.9 : 0.1));
    /* a forked tail */
    const base = at(-0.3);
    for (let i = 0; i < 8; i++) {
      const k = (i - 3.5) / 3.5, long = 0.3 + 0.12 * Math.abs(k), way = norm([-axis[0] - 0.05 - axis[1] * k * 0.3, -axis[1] - 0.12 + axis[0] * k * 0.3, k * 0.4]);
      C.vane(mesh, [base, add(base, scale(way, long * 0.55)), add(base, scale(way, long))], 0.085, { normal: norm(cross(way, norm([-axis[1], axis[0], 0.9]))), toCam: TO_CAM, pale: 0 });
    }
    /* small feet tucked against the belly */
    for (const z of [-1, 1]) {
      const hip = add(at(-0.1), [0.08, -0.11, z * 0.07]);
      C.tube(mesh, [[...hip, 0.012, 0.012], [...add(hip, [-0.03, -0.075, 0]), 0.009, 0.009], [...add(hip, [0.04, -0.09, 0]), 0.003, 0.003]], 8, { segments: 5, material: 8 });
    }
  }

  function bill(mesh, dart) {
    const root = add(HEAD, [0.12, 0.005, 0]);
    const tip = add(HEAD, add([0.1, 0.005, 0], scale(BILL_DIR, BILL_m)));
    C.tube(mesh, [[...root, 0.028, 0.024], [...mix(root, tip, 0.4), 0.013, 0.012], [...tip, 0.004, 0.004]], 12, { segments: 8, material: 8 });
    for (const z of [-1, 1]) {
      C.blob(mesh, add(HEAD, [0.055, 0.025, z * 0.107]), [1, 0, z * 0.4], 0.027, 0.025, 0.016, 8, 12);
      C.blob(mesh, add(HEAD, [0.066, 0.035, z * 0.124]), [1, 0, 0], 0.005, 0.005, 0.004, 9, 6);
      C.blob(mesh, add(HEAD, [0.015, 0.036, z * 0.113]), [1, 0, 0], 0.014, 0.009, 0.008, 9, 8); /* the white spot behind the eye */
    }
    const out = TONGUE_m * smooth(dart);
    if (out > 0.01) {
      for (const z of [-1, 1]) C.tube(mesh, [[...tip, 0.005, 0.005], [...add(tip, scale(BILL_DIR, out * 0.7)), 0.004, 0.004], [...add(tip, add(scale(BILL_DIR, out), [0, 0, z * 0.025])), 0.002, 0.002]], 10, { segments: 5, material: 11 });
    }
    C.mark(mesh, { centre: HEAD, crown: add(HEAD, [0, 0.132, 0]), snout: add(HEAD, [0.17, -0.014, 0]), eyeL: add(HEAD, [0.055, 0.025, -0.12]), eyeR: add(HEAD, [0.055, 0.025, 0.12]) });
  }

  /* a trumpet-vine bloom: a long flared throat with five turned-back lobes, on its stem with two leaves */
  let bloom;
  function flower() {
    if (bloom) return bloom;
    const mesh = C.createMesh(), [x, y] = FLOWER, from = 0;
    C.tube(mesh, [[x + 0.64, y - 0.14, 0, 0.035, 0.035], [x + 0.4, y - 0.05, 0, 0.055, 0.055], [x + 0.2, y - 0.005, 0, 0.07, 0.07], [x + 0.04, y, 0, 0.11, 0.11], [x, y, 0, 0.135, 0.135]], 36, { segments: 32 });
    C.paint(mesh, from, C.TWO_TONE, (px, py, pz, u, v, circ) => [u, v * circ, 0.82]);
    for (let i = 0; i < 5; i++) {
      const a = TAU * (i + 0.3) / 5, out = [0, Math.cos(a), Math.sin(a)];
      const p = (d, r) => [x - d, y + out[1] * r, out[2] * r];
      C.vane(mesh, [p(-0.03, 0.11), p(0.05, 0.19), p(0.01, 0.27)], 0.17, { normal: norm([-1, out[1] * 0.4, out[2] * 0.4]), toCam: TO_CAM, pale: 0.9, rows: 14 });
    }
    C.blob(mesh, [x + 0.012, y, 0], [1, 0, 0], 0.01, 0.075, 0.075, 8, 18); /* the dark of the throat */
    const stem = [[x + 0.63, y - 0.14, 0], [x + 0.74, y - 0.3, -0.02], [x + 0.72, y - 0.54, -0.04], [x + 0.56, y - 0.8, -0.04]];
    C.tube(mesh, stem.map((q) => [...q, 0.018, 0.018]), 30, { segments: 8, material: 6 });
    for (const [a, b, c, w] of [[stem[1], [x + 0.94, y - 0.18, 0.05], [x + 1.12, y - 0.3, 0.08], 0.2], [stem[2], [x + 0.46, y - 0.54, 0.08], [x + 0.26, y - 0.68, 0.12], 0.19]]) {
      C.vane(mesh, [a, b, c], w, { normal: [0.1, 0.45, 1], toCam: TO_CAM, pale: 0.35, rows: 16 });
    }
    /* turn the bloom about its mouth so the viewer looks a little way into the throat */
    const c = Math.cos(0.3), s = Math.sin(0.3), v = mesh.v;
    for (let i = 0; i < v.length; i += 10) {
      for (const [k, ox] of [[i, x], [i + 3, 0]]) { const dx = v[k] - ox, dz = v[k + 2]; v[k] = ox + dx * c - dz * s; v[k + 2] = dx * s + dz * c; }
    }
    return (bloom = mesh);
  }

  function model(mesh, now) {
    const { offset, tilt_deg } = bodyAt(now), from = mesh.v.length / 10;
    body(mesh, tilt_deg);
    bill(mesh, now.dart);
    for (const side of [-1, 1]) wings(mesh, now.phase, side);
    for (let i = from * 10; i < mesh.v.length; i += 10) { mesh.v[i] += offset[0]; mesh.v[i + 1] += offset[1]; mesh.v[i + 2] += offset[2]; }
    C.append(mesh, flower());
    return mesh;
  }

  C.hummingbird = { LENGTH_m, WING_m, CHORD_m, BILL_m, REAL_Hz, SHOWN_Hz, PLANE_deg, FLOWER, STILL, VIEW, stroke, wing, bodyAt, tongueTip, rest, advance, model };
  if (!C.AtelierCreature) return;

  class CreatureHummingbird extends C.AtelierCreature {
    get animal() { return 'Ruby-throated hummingbird'; }
    get action() { return 'Feed'; }
    get helmetFit() { return { r: 1.4, at: [.2, .05], neck: [-1, -.8], collar: 40 }; }
    get view() { return VIEW; }

    reset() { this.hum = rest(); }
    pose() { this.hum = { ...STILL }; }
    get busy() { return this.hum.dart > 0; }
    step(dt_s, held) { this.hum = advance(this.hum, dt_s, held); }
    build(mesh) { model(mesh, this.hum); return {}; }

    describe() {
      const doing = this.hum.dart > 0.5 ? 'feeding at a trumpet flower, tongue out' : 'hovering beside a trumpet flower';
      return `Ruby-throated hummingbird ${doing}. Its wings beat ${REAL_Hz} times a second; drawn slowed to ${SHOWN_Hz}.`;
    }
  }
  C.AtelierCreature.define('creature-hummingbird', CreatureHummingbird);
})();
