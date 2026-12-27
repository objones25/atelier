/* <lunar-lander>: the Apollo lunar module, holding a hover or landing on its descent engine.
   Needs atelier.js, then creature-geom.js, machine-geom.js and creature-base.js from ../../../creatures/assets/.
   Sizes: https://en.wikipedia.org/wiki/Apollo_Lunar_Module. Footpads and probes: Rogers 1973,
   https://ntrs.nasa.gov/api/citations/19730010151/downloads/19730010151.pdf. Phase times: the Apollo 11 timeline,
   https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm.
   Attitude, altitude as drawn, plume, dust and the shapes between the cited sizes are design values.
   Units are metres; y = 0 is the soles of the pads, +z the front (the ladder leg). */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, norm } = C.v;
  const RAD = Math.PI / 180, TAU = Math.PI * 2;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
  const keyed = (keys, x) => {
    const i = Math.max(1, keys.findIndex((k) => k[0] >= x)), [a, va] = keys[i - 1], [b, vb] = keys[i];
    return lerp(va, vb, clamp((x - a) / (b - a), 0, 1));
  };

  const DECK_m = 3.23, BELLY_m = 1.5, APOTHEM_m = 2.11, PAD_m = 0.91, PAD_R_m = 4.7 - PAD_m / 2, PROBE_m = 1.73;
  const DARK = 8, LIT = 4;
  const PHASES = [{ name: 'braking', s: 386 }, { name: 'approach', s: 229 }, { name: 'final', s: 140 }];
  const TOTAL_s = 755, COMPRESSION = 25, PLAY_s = TOTAL_s / COMPRESSION;
  const DWELL_s = 5, LIFT_s = 2, BLEND_s = 4, HOVER_m = 2.6, PIVOT_m = 3.3;

  const phaseAt = (t_s) => t_s < 386 ? 'braking' : t_s < 615 ? 'approach' : 'final';
  /* against seconds since ignition: degrees tipped back from upright, metres of the pads above the ground as drawn
     (compressed far up, to scale at the end), metres of altitude (only the dust asks), throttle */
  const PITCH = [[0, 86], [386, 62], [412, 46], [540, 24], [615, 7], [650, 0], [755, 0]];
  const HEIGHT = [[0, 9], [150, 5.2], [386, 4], [615, 3.2], [660, 2.8], [724, PROBE_m], [755, 0]];
  const ALTITUDE = [[0, 15000], [386, 2300], [615, 150], [660, 10], [724, PROBE_m], [755, 0]];
  const THROTTLE = [[0, 0.6], [386, 0.55], [450, 0.38], [615, 0.3], [755, 0.22]];
  const DUST_m = 10, GROUND_m = 56, WRAP_m = 14;
  const CONTACT_s = 724;
  const pitchAt = (t_s) => keyed(PITCH, t_s);

  const rest = () => ({ mode: 'hover', play_s: 0, clock_s: 0 });
  function advance(now, dt_s, held) {
    const clock_s = now.clock_s + dt_s;
    if (now.mode === 'hover') return held ? { mode: 'landing', play_s: dt_s, clock_s } : { mode: 'hover', play_s: 0, clock_s };
    const play_s = now.play_s + dt_s;
    if (now.mode === 'landing') return play_s < PLAY_s ? { mode: 'landing', play_s, clock_s } : { mode: 'landed', play_s: play_s - PLAY_s, clock_s };
    return play_s < DWELL_s + LIFT_s ? { mode: 'landed', play_s, clock_s } : { mode: 'hover', play_s: 0, clock_s };
  }
  const STILL = { mode: 'landing', play_s: 725 / COMPRESSION, clock_s: 0 };

  /* everything the drawing and the caption need from a state */
  function frame({ mode, play_s, clock_s }) {
    const hover = { t_s: 0, h_m: HOVER_m, alt_m: HOVER_m, pitch: 1.1 * Math.sin(clock_s * 0.8 + 1), roll: 1.6 * Math.sin(clock_s * 1.1), throttle: 0.3, contact: false, dust: 0 };
    if (mode === 'hover') return hover;
    if (mode === 'landed') {
      const k = smooth((play_s - DWELL_s) / LIFT_s);
      return { ...hover, t_s: TOTAL_s, h_m: HOVER_m * k, alt_m: HOVER_m * k, pitch: hover.pitch * k, roll: hover.roll * k, throttle: k ? 0.3 : 0, contact: !k, dust: 0 };
    }
    const t_s = Math.min(TOTAL_s, play_s * COMPRESSION), contact = t_s >= CONTACT_s;
    const k = smooth(play_s / BLEND_s), h_m = lerp(HOVER_m, keyed(HEIGHT, t_s), k);
    return {
      t_s, h_m, contact, alt_m: keyed(ALTITUDE, t_s),
      pitch: lerp(hover.pitch, pitchAt(t_s), k), roll: hover.roll * (1 - k),
      throttle: contact ? 0 : lerp(hover.throttle, keyed(THROTTLE, t_s), k),
      /* no air holds it up: once the engine stops the sheets fall short and are gone */
      dust: contact ? 1 - (t_s - CONTACT_s) / (TOTAL_s - CONTACT_s) : smooth((DUST_m - keyed(ALTITUDE, t_s)) / 4),
    };
  }

  /* ---- parts ---- */

  /* creature-geom's tubes carry (metres along, 0..1 round); the hard materials want metres both ways */
  function strut(mesh, p, q, r, material = C.METAL) {
    const from = mesh.v.length / 10;
    C.loft(mesh, [[...p, r, r], [...q, r, r]], { segments: 10 });
    C.paint(mesh, from, material, (x, y, z, u, v, circ) => [u, v * circ, r]);
  }
  const slab = (mesh, outline, z0, z1, material = C.METAL) => C.prism(mesh, outline, z1 - z0, { axis: 'z', at: [0, 0, (z0 + z1) / 2], material });
  /* a thin plate on the descent stage's face k (0 = +x, counting toward +z), `along` metres from its middle */
  function facePlate(mesh, k, along, width, y, height, material) {
    const a = k * TAU / 8, n = [Math.cos(a), Math.sin(a)], t = [-n[1], n[0]];
    const p = (s, out) => [n[0] * (APOTHEM_m + out) + t[0] * s, n[1] * (APOTHEM_m + out) + t[1] * s];
    C.prism(mesh, [p(along - width / 2, -0.01), p(along + width / 2, -0.01), p(along + width / 2, 0.04), p(along - width / 2, 0.04)], height, { axis: 'y', at: [0, y, 0], material });
  }

  function descent() {
    const mesh = C.createMesh();
    const corner = APOTHEM_m / Math.cos(22.5 * RAD);
    C.prism(mesh, Array.from({ length: 8 }, (_, k) => [corner * Math.cos((k + 0.5) * TAU / 8), corner * Math.sin((k + 0.5) * TAU / 8)]),
      DECK_m - BELLY_m, { axis: 'y', at: [0, (DECK_m + BELLY_m) / 2, 0], material: C.FOIL });
    /* bays that are not wrapped, so the foil has flat metal and black to sit against; no two faces alike */
    facePlate(mesh, 1, -0.2, 1.05, 2.45, 1.15, C.METAL);
    facePlate(mesh, 1, 0.55, 0.3, 2.2, 0.7, DARK);
    facePlate(mesh, 3, 0.1, 1.3, 2.75, 0.55, C.METAL);
    facePlate(mesh, 5, 0, 0.8, 2.2, 1.0, DARK);
    facePlate(mesh, 7, 0.25, 0.9, 2.6, 0.85, C.METAL);
    for (let k = 0; k < 8; k++) { facePlate(mesh, k, 0, 1.76, DECK_m - 0.05, 0.08, C.METAL); facePlate(mesh, k, 0, 1.76, BELLY_m + 0.04, 0.07, C.METAL); }
    /* coordinates run fast, so the facets are small and their strokes close up into tone: crinkle, not camouflage */
    for (let i = 0; i < mesh.v.length; i += 10) { mesh.v[i + 6] *= 2.3; mesh.v[i + 7] *= 2.3; }
    /* bare metal over and under: the foil is on the side walls only */
    const plate = (y, thick) => C.prism(mesh, Array.from({ length: 8 }, (_, k) => [corner * Math.cos((k + 0.5) * TAU / 8), corner * Math.sin((k + 0.5) * TAU / 8)]),
      thick, { axis: 'y', at: [0, y, 0] });
    plate(DECK_m, 0.03);
    plate(BELLY_m - 0.025, 0.045);
    /* posts at the corners and on four faces, so the foil reads as bays of a box */
    for (let k = 0; k < 16; k += 1) {
      if (k % 4 === 0) continue;
      const a = k * TAU / 16, out = k % 2 ? corner + 0.01 : APOTHEM_m + 0.02, at = (y) => [out * Math.cos(a), y, out * Math.sin(a)];
      C.bar(mesh, at(BELLY_m + 0.04), at(DECK_m - 0.05), 0.04);
    }
    /* the cruciform beams of the engine bay, under the belly */
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) C.box(mesh, { at: [x * 1.38, BELLY_m - 0.075, z * 1.38], size: x ? [1.46, 0.05, 0.42] : [0.42, 0.05, 1.46] });
    /* the descent engine's skirt, dark inside */
    C.lathe(mesh, [[0.76, 0.7, 1], [0.6, 1.08], [0.4, BELLY_m + 0.02, 1]], { segments: 32 });
    C.lathe(mesh, [[0, 0.72], [0.75, 0.72]], { segments: 32, material: DARK });
    return mesh;
  }

  /* unevenly spaced rivet heads along a straight seam */
  function rivets(mesh, p, q, n, seed) {
    for (const s of C.row(n, { seed })) C.box(mesh, { at: add(p, scale(sub(q, p), s)), size: [0.045, 0.045, 0.03], material: DARK });
  }

  const ring = (cx, cy, r, n = 8) => Array.from({ length: n }, (_, k) => [cx + r * Math.cos((k + 0.5) * TAU / n), cy + r * Math.sin((k + 0.5) * TAU / n)]);

  /* a flat convex face through `pts`, its normal turned away from the middle of the cabin */
  function facet(mesh, pts, material = C.METAL, w = 0.6) {
    let n = norm(C.v.cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    if (C.v.dot(n, sub(pts[0], [0, 4.4, 0])) < 0) n = scale(n, -1);
    const along = norm(C.v.cross([0, 1, 0], n)), up = C.v.cross(n, along), base = mesh.v.length / 10;
    for (const p of pts) mesh.v.push(...p, ...n, C.v.dot(p, along), C.v.dot(p, up), w, material);
    for (let i = 2; i < pts.length; i++) mesh.i.push(base, base + i - 1, base + i);
  }
  /* the right half of the nose, as [out from the midline, height, ahead] */
  const NOSE = [
    [[0.42, 3.3, 1.8], [1.12, 3.72, 1.45], [1.2, 4.35, 1.58], [0.42, 4.35, 1.8]],
    [[0.42, 4.35, 1.8], [1.2, 4.35, 1.58], [1.02, 5.35, 1.36], [0.42, 5.35, 1.62]],
    [[0.42, 5.35, 1.62], [1.02, 5.35, 1.36], [0.82, 5.72, 1.32], [0.42, 5.72, 1.32]],
    [[0.42, 3.3, 1.8], [1.12, 3.72, 1.45], [1.12, 3.72, 1.32], [0.6, 3.3, 1.32]],
    [[1.12, 3.72, 1.45], [1.2, 4.35, 1.58], [1.2, 4.35, 1.32], [1.12, 3.72, 1.32]],
    [[1.2, 4.35, 1.58], [1.02, 5.35, 1.36], [1.02, 5.35, 1.32], [1.2, 4.35, 1.32]],
  ];
  const WINDOWS = [-1, 1].map((x) => {
    const [m1, m2, t2, t1] = NOSE[1].map(([a, y, z]) => [x * a, y, z]);
    const on = (a, b) => [0, 1, 2].map((j) => lerp(lerp(m1[j], m2[j], a), lerp(t1[j], t2[j], a), b));
    const points = [on(0.12, 0.76), on(0.74, 0.68), on(0.24, 0.24)];
    let normal = norm(C.v.cross(sub(m2, m1), sub(t1, m1)));
    if (normal[2] < 0) normal = scale(normal, -1);
    return { points, normal };
  });

  function ascent() {
    const mesh = C.createMesh();
    /* the crew cabin: a hull, and ahead of it a nose of facets, the two window facets turned out and leaning back */
    slab(mesh, [[-1.12, 3.72], [-0.6, 3.3], [0.6, 3.3], [1.12, 3.72], [1.27, 4.85], [0.82, 5.72], [-0.82, 5.72], [-1.27, 4.85]], 0.35, 1.32);
    for (const x of [-1, 1]) for (const face of NOSE) facet(mesh, face.map(([a, y, z]) => [x * a, y, z]));
    facet(mesh, [[-0.42, 3.3, 1.8], [0.42, 3.3, 1.8], [0.42, 4.35, 1.8], [-0.42, 4.35, 1.8]]);
    facet(mesh, [[-0.42, 4.35, 1.8], [0.42, 4.35, 1.8], [0.42, 5.35, 1.62], [-0.42, 5.35, 1.62]]);
    facet(mesh, [[-0.42, 5.35, 1.62], [0.42, 5.35, 1.62], [0.42, 5.72, 1.32], [-0.42, 5.72, 1.32]]);
    /* the midsection behind it, fatter on the left */
    slab(mesh, [[-1.4, DECK_m], [1.3, DECK_m], [1.6, 3.9], [1.45, 5.15], [0.9, 5.65], [-1.15, 5.65], [-1.65, 4.7], [-1.65, 3.8]], -1.2, 0.36);
    /* aft equipment bay with its radiator ribs */
    C.box(mesh, { at: [0.12, 4.35, -1.62], size: [2.2, 1.7, 0.86] });
    for (const s of C.row(7, { seed: 5 })) C.box(mesh, { at: [-0.9 + 2.05 * s, 4.35, -2.12], size: [0.07, 1.55, 0.14] });
    /* two propellant tanks, unequal: a round one close in on the right, a boxed one further out on the left */
    slab(mesh, ring(1.42, 4.15, 0.6 / Math.cos(22.5 * RAD)), -1.1, 0.12);
    slab(mesh, ring(1.42, 4.15, 0.36), 0.12, 0.3);
    slab(mesh, ring(-1.6, 4.35, 0.67 / Math.cos(22.5 * RAD)), -1.15, 0.05);
    slab(mesh, ring(-1.6, 4.35, 0.42), 0.05, 0.14);
    /* docking tunnel and its hatch ring */
    C.lathe(mesh, [[0.46, 5.55], [0.46, 5.9, 1], [0.54, 5.92, 1], [0.54, 6.06, 1], [0, 6.06]], { at: [0, 0, -0.35] });
    /* the two small triangular windows: a shaded pane, a thin frame, and a surround that sets it back */
    for (const { points, normal } of WINDOWS) {
      const off = (p, d) => add(p, scale(normal, d));
      const middle = scale(add(add(points[0], points[1]), points[2]), 1 / 3);
      facet(mesh, points.map((p) => off(p, 0.008)), C.TWO_TONE, 0);
      const loop = (grow, d, r) => points.forEach((p, i) => {
        const wide = (q) => off(add(middle, scale(sub(q, middle), grow)), d);
        C.bar(mesh, wide(p), wide(points[(i + 1) % 3]), r);
      });
      loop(1, 0.02, 0.012);
      loop(1.3, 0.035, 0.016);
      C.bar(mesh, off(points[0], 0.02), off(middle, 0.02), 0.006);
    }
    /* what is not mirrored: the overhead docking window on the left, a tracking light on the right */
    C.box(mesh, { at: [-0.62, 5.73, 0.75], size: [0.34, 0.025, 0.46], material: DARK });
    C.lathe(mesh, [[0.09, 0], [0.09, 0.14, 1], [0, 0.18]], { at: [0.62, 5.7, 1.05], segments: 10 });
    /* the forward hatch */
    C.box(mesh, { at: [0, 3.8, 1.81], size: [0.66, 0.72, 0.03] });
    for (const [a, b] of [[[-0.33, 3.44], [0.33, 3.44]], [[0.33, 3.44], [0.33, 4.16]], [[0.33, 4.16], [-0.33, 4.16]], [[-0.33, 4.16], [-0.33, 3.44]]]) C.bar(mesh, [...a, 1.825], [...b, 1.825], 0.012);
    C.bar(mesh, [0.08, 3.8, 1.84], [0.24, 3.8, 1.84], 0.014, DARK);
    rivets(mesh, [-0.46, 3.4, 1.81], [-0.46, 5.25, 1.66], 12, 3);
    rivets(mesh, [1.52, 3.95, 0.37], [1.4, 5.05, 0.37], 7, 13);
    return mesh;
  }

  /* a shallow dish facing +z, with its feed on three struts */
  const dish = (mesh, at, r) => {
    C.lathe(mesh, [[0, -0.12], [r, 0.04, 1], [0.86 * r, 0.04, 1], [0, -0.04]], { axis: 'z', at, segments: 24 });
    for (let k = 0; k < 3; k++) {
      const a = k * TAU / 3 + 0.5;
      C.bar(mesh, add(at, [0.8 * r * Math.cos(a), 0.8 * r * Math.sin(a), 0.03]), add(at, [0, 0, 0.22]), 0.012);
    }
    C.box(mesh, { at: add(at, [0, 0, 0.23]), size: [0.07, 0.07, 0.07], material: DARK });
  };

  function fittings() {
    const mesh = C.createMesh();
    /* rendezvous radar, on a stalk over the face */
    C.bar(mesh, [-0.2, 5.6, 1.2], [-0.2, 6.1, 1.5], 0.06);
    C.box(mesh, { at: [-0.2, 6.14, 1.47], size: [0.34, 0.26, 0.24] });
    dish(mesh, [-0.2, 6.2, 1.69], 0.28);
    /* steerable S-band dish, out on an arm: its rim is the top of the craft */
    C.bar(mesh, [1.2, 5.4, -0.5], [2.15, 6.05, -0.4], 0.045);
    C.bar(mesh, [2.15, 6.05, -0.4], [2.15, 6.7, -0.2], 0.035);
    dish(mesh, [2.15, 6.7, -0.1], 0.34);
    /* VHF whips */
    C.bar(mesh, [-1.0, 5.6, 0], [-1.5, 6.75, -0.1], 0.018);
    C.bar(mesh, [-0.7, 5.6, -1.0], [-0.8, 6.55, -1.5], 0.018);
    /* four quads of four thrusters */
    for (const q of QUADS) {
      const [x, y, z] = q.at, sx = Math.sign(x);
      C.bar(mesh, [x - sx * 0.55, y - 0.25, z * 0.7], q.at, 0.04);
      C.bar(mesh, [x - sx * 0.55, y + 0.25, z * 0.7], q.at, 0.04);
      C.box(mesh, { at: q.at, size: [0.24, 0.3, 0.24] });
      const bell = [[0.11, 0.34, 1], [0.05, 0.14, 1]], under = [[0.05, -0.14, 1], [0.11, -0.34, 1]];
      C.lathe(mesh, bell.slice().reverse(), { at: q.at, segments: 12, material: DARK });
      C.lathe(mesh, under.slice().reverse(), { at: q.at, segments: 12, material: DARK });
      C.lathe(mesh, [[0.05, sx * 0.12], [0.1, sx * 0.32, 1]].sort((a, b) => a[1] - b[1]), { axis: 'x', at: q.at, segments: 12, material: DARK });
      const sz = Math.sign(z);
      C.lathe(mesh, [[0.05, sz * 0.12], [0.1, sz * 0.32, 1]].sort((a, b) => a[1] - b[1]), { axis: 'z', at: q.at, segments: 12, material: DARK });
    }
    return mesh;
  }
  const QUADS = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => ({ at: [x * (x > 0 ? 1.95 : 2.0), 5.02, z > 0 ? 1.15 : -1.45], x, z }));

  /* the four legs, front (with the ladder) first. Each is a primary strut in two diameters, a pair of secondaries,
     a pair of outriggers off the deck, a pair of braces and a tie */
  const LEGS = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dz], k) => {
    const d = [dx, 0, dz], t = [dz, 0, -dx];
    const P = (out, y, side = 0) => add(add(scale(d, out), scale(t, side)), [0, y, 0]);
    const foot = P(PAD_R_m, 0), ankle = P(PAD_R_m, 0.24), upper = P(2.78, 2.98), knee = add(upper, scale(sub(ankle, upper), 0.6));
    const members = [[upper, knee, 0.13], [knee, ankle, 0.085]];
    for (const s of [-1, 1]) {
      const low = P(APOTHEM_m, 1.6, s * 0.84), high = P(APOTHEM_m, 3.1, s * 0.6);
      members.push([low, knee, 0.055], [high, upper, 0.06], [low, upper, 0.035]);
    }
    members.push([P(APOTHEM_m + 0.03, 1.6, -0.84), P(APOTHEM_m + 0.03, 1.6, 0.84), 0.04]);
    const mesh = C.createMesh(), pad = C.createMesh();
    for (const [p, q, r] of members) strut(mesh, p, q, r);
    C.lathe(pad, [[0, 0], [0.34, 0.012], [PAD_m / 2, 0.14, 1], [0.39, 0.15, 1], [0.1, 0.085], [0, 0.085]], { at: foot });
    C.append(mesh, pad);
    strut(mesh, add(foot, [0, 0.08, 0]), ankle, 0.1);
    const ladder = k === 0;
    if (ladder) {
      const at = (s, side) => add(add(upper, scale(sub(ankle, upper), s)), add(scale(t, side), [0, 0.24, 0]));
      for (const side of [-0.24, 0.24]) C.bar(mesh, at(-0.04, side), at(0.72, side), 0.025);
      for (const s of C.row(9, { jitter: 0.12, seed: 4 })) C.bar(mesh, at(0.72 * s, -0.24), at(0.72 * s, 0.24), 0.018);
      /* the porch and its handrails */
      C.box(mesh, { at: P(2.48, 3.17), size: [0.95, 0.07, 0.8] });
      for (const side of [-0.47, 0.47]) {
        for (const out of [2.25, 2.85]) C.bar(mesh, P(out, 3.2, side), P(out, 3.75, side), 0.018);
        C.bar(mesh, P(1.9, 3.85, side), P(2.85, 3.75, side), 0.022);
      }
    }
    return { mesh, pad, members, ladder, probe: !ladder, out: d, foot };
  });

  /* the sensing probes under three pads, `h_m` above the ground: they fold on it and never go under */
  function probes(h_m) {
    const mesh = C.createMesh(), reach = clamp(h_m, 0, PROBE_m), slack = Math.sqrt(PROBE_m ** 2 - reach ** 2) / 2;
    for (const { probe, out, foot } of LEGS) {
      if (!probe) continue;
      const joint = add(foot, add(scale(out, slack * 0.8 + 0.04), [0, -reach / 2, 0])), tip = add(foot, add(scale(out, slack * 0.3), [0, -reach, 0]));
      C.bar(mesh, add(foot, [0, 0.02, 0]), joint, 0.022);
      C.bar(mesh, joint, tip, 0.018);
      C.box(mesh, { at: add(tip, [0, 0.025, 0]), size: [0.09, 0.05, 0.09], material: DARK });
    }
    return mesh;
  }

  /* all that never moves against itself, built once */
  let built;
  function craft() {
    if (built) return built;
    const mesh = C.createMesh();
    for (const part of [descent(), ascent(), fittings(), ...LEGS.map((l) => l.mesh)]) C.append(mesh, part);
    return (built = mesh);
  }

  /* tips `mesh` back by pitch and sideways by roll (degrees) about the middle of the craft, then lifts it */
  function pose(mesh, from, { pitch, roll, h_m }) {
    const cp = Math.cos(-pitch * RAD), sp = Math.sin(-pitch * RAD), cr = Math.cos(roll * RAD), sr = Math.sin(roll * RAD), v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      for (const k of [i, i + 3]) {
        const lift = k === i ? PIVOT_m : 0, x = v[k], y = v[k + 1] - lift, z = v[k + 2];
        const y1 = y * cp - z * sp, z1 = y * sp + z * cp;
        v[k] = x * cr - y1 * sr; v[k + 1] = x * sr + y1 * cr + lift; v[k + 2] = z1;
      }
      v[i + 1] += h_m;
    }
    return mesh;
  }

  /* one quad strip of vapour; rows are [left, right, u, far] */
  function sheet(mesh, rows, normal) {
    const base = mesh.v.length / 10;
    for (const [a, b, u, far] of rows) {
      const wide = Math.hypot(...sub(b, a));
      mesh.v.push(...a, ...normal, u, 0, far, C.VAPOUR, ...b, ...normal, u, wide, far, C.VAPOUR);
    }
    for (let i = 0; i < rows.length - 1; i++) { const a = base + 2 * i; mesh.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }

  /* the exhaust in vacuum: it spreads at once, a short wide fan of faint streaks, never a flame */
  function plume({ throttle, h_m, pitch }, clock_s) {
    const mesh = C.createMesh();
    if (!throttle) return mesh;
    const want = 1 + 3 * throttle, len = pitch < 20 ? Math.min(want, h_m + 0.66) : want;
    const N = 14;
    for (let k = 0; k < N; k++) {
      const a = (k + 0.5) / N * TAU, da = TAU / N * 0.42, c = Math.cos(a), s = Math.sin(a);
      const own = 0.7 + 0.3 * ((k * 0.618) % 1);
      sheet(mesh, Array.from({ length: 5 }, (_, i) => {
        const f = i / 4, r = 0.68 + len * own * f * 0.8, y = 0.72 - len * own * f;
        const at = (turn) => [Math.cos(turn) * r, y, Math.sin(turn) * r];
        return [at(a - da), at(a + da), f * len - clock_s * 6 + k * 1.7, 0.25 + 0.75 * f + 0.3 * (0.6 - throttle)];
      }), norm([c, 0.3, s]));
    }
    return pose(mesh, 0, { pitch, roll: 0, h_m });
  }

  /* dust leaves along the ground in flat sheets of streaks: no air, so nothing billows */
  function dust({ dust: amount }, clock_s) {
    const mesh = C.createMesh();
    if (amount <= 0) return mesh;
    C.row(15, { jitter: 0.8, seed: 9 }).forEach((p, k) => {
      const a = p * TAU, c = Math.cos(a), s = Math.sin(a), own = (k * 0.618) % 1;
      const reach = (4 + 2.9 * own) * (0.5 + 0.5 * amount), half = 0.09 + 0.1 * ((k * 0.382) % 1);
      sheet(mesh, Array.from({ length: 6 }, (_, i) => {
        const f = i / 5, r = 1 + (reach - 1) * f, y = 0.05 + (0.3 + 0.8 * own) * f, w = half * (0.4 + 1.8 * f);
        /* u runs slow along the streak, so the runtime's breaks in it come out long */
        return [[c * r - s * w, y, s * r + c * w], [c * r + s * w, y, s * r - c * w], (r - clock_s * 9) * 0.18 + k * 2.3, 0.85 * f];
      }), norm([0.3, 1, 0.8]));
    });
    return mesh;
  }

  /* craters streaming back along the flight path while it brakes; they stop with the craft */
  const PLACES = C.row(14, { jitter: 0.9, seed: 21 }), ACROSS = C.row(14, { jitter: 0.9, seed: 8 });
  function ground(t_s) {
    const mesh = C.createMesh(), k = 1 - Math.min(t_s, 650) / 650, gone = GROUND_m * (1 - k * k);
    PLACES.forEach((p, i) => {
      const x = (ACROSS[(i * 5) % 14] - 0.5) * 11, z = ((((p * WRAP_m - gone) % WRAP_m) + WRAP_m) % WRAP_m) - WRAP_m / 2;
      const r = (0.25 + 0.7 * ((i * 0.618) % 1) ** 2) * smooth((6.5 - Math.hypot(x, z)) / 1.5);
      if (r > 0.06) C.lathe(mesh, [[r * 1.12, 0], [r * 0.95, 0.01 + r * 0.04, 1], [r * 0.86, 0]], { at: [x, 0, z], segments: 16 });
    });
    return mesh;
  }

  /* thruster puffs: an opposite pair in turn, one up and one down, correcting the wobble */
  function puffs(mesh, now, clock_s) {
    const beat = clock_s / 1.3, on = beat % 1;
    if (on > 0.22) return mesh;
    const pair = Math.floor(beat) % 2 ? [[0, 1], [3, -1]] : [[1, 1], [2, -1]];
    const own = C.createMesh();
    for (const [k, way] of pair) {
      const [x, y, z] = QUADS[k].at;
      for (let j = 0; j < 4; j++) {
        const a = j * TAU / 4 + 0.4, c = Math.cos(a), s = Math.sin(a);
        sheet(own, [0, 0.5, 1].map((f) => {
          const r = 0.09 + 0.34 * f, at = (turn) => [x + Math.cos(turn) * r, y + way * (0.34 + 0.75 * f), z + Math.sin(turn) * r];
          return [at(a - 0.6), at(a + 0.6), f + on, 0.2 + 0.7 * f];
        }), [c, 0, s]);
      }
    }
    return C.append(mesh, pose(own, 0, now)), mesh;
  }

  /* the camera: from the front quarter near the ground; further out and side on while braking, riding high enough
     that the ground slides up into the frame as the craft comes down */
  const VIEW = { yaw: 32, pitch: 13, span: [14.2, 12.4], radius: 9 };
  const viewFor = ({ h_m, pitch }) => {
    const zoom = 1 + 0.25 * Math.max(smooth((h_m - HOVER_m) / 1.4), smooth((pitch - 10) / 40));
    return { ...VIEW, yaw: lerp(32, 82, smooth((pitch - 7) / 45)), span: VIEW.span.map((n) => n * zoom), at: [0, Math.max(4.6, h_m + 2), 0] };
  };

  function scene(state) {
    const now = frame(state), mesh = C.createMesh();
    C.append(mesh, craft());
    C.append(mesh, probes(now.h_m));
    /* the contact light, the one thing in the accent */
    C.lathe(mesh, [[0.13, 0, 1], [0.11, 0.1], [0, 0.15]], { at: [0.47, 3.77, 2.85], segments: 16, material: now.contact ? LIT : C.METAL });
    pose(mesh, 0, now);
    const vapour = plume(now, state.clock_s);
    if (state.mode === 'hover') puffs(vapour, now, state.clock_s);
    return { mesh, ghosts: [vapour, dust(now, state.clock_s)].filter((g) => g.i.length), ground: ground(now.t_s), view: viewFor(now) };
  }

  const minutes = (s) => `${Math.floor(s / 60)}\u00a0min ${String(Math.floor(s % 60 / 5) * 5).padStart(2, '0')}\u00a0s`;
  const NAMES = { braking: 'Braking', approach: 'Approach', final: 'Final descent' };
  function describe(state) {
    const now = frame(state);
    if (state.mode === 'hover') return 'Apollo lunar module holding a hover, small thrusters trimming its attitude.';
    if (state.mode === 'landed') return now.contact ? 'Lunar module down on its four pads, engine off, contact light on.' : 'Lunar module lifting back to the hover.';
    const clock = `${minutes(now.t_s)} of 12\u00a0min 35\u00a0s, shown ${COMPRESSION} times fast`;
    if (now.contact) return `Contact light, engine stop: ${clock}.`;
    return `${NAMES[phaseAt(now.t_s)]}, ${now.pitch > 45 ? 'on its back' : now.pitch > 4 ? 'pitching upright' : 'upright'}: ${clock}.`;
  }

  C.lander = { PHASES, TOTAL_s, COMPRESSION, PROBE_m, STILL, LEGS, WINDOWS, ground, descent, ascent, craft, probes, rest, advance, frame, phaseAt, pitchAt, scene, describe };
  if (!C.AtelierCreature) return;

  class LunarLander extends C.AtelierCreature {
    get animal() { return 'Lunar module'; }
    get action() { return 'Land it'; }
    get view() { return viewFor(frame(this.land ?? rest())); }

    reset() { this.land = rest(); }
    pose() { this.land = { ...STILL }; }
    step(dt_s, held) { this.land = advance(this.land, dt_s, held); }
    build(mesh) {
      const drawn = scene(this.land);
      C.append(mesh, drawn.mesh); /* the runtime's ground is already in the mesh */
      /* half tone, so the craters stay scenery */
      return { ghosts: [...drawn.ghosts, drawn.ground].filter((g) => g.i.length) };
    }
    describe() { return describe(this.land); }
  }
  C.AtelierCreature.define('lunar-lander', LunarLander);
})();
