/* <creature-octopus>: an octopus crawling over the sea floor on recruited arms, and jetting away.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   Speeds from Huffard 2006 (Abdopus aculeatus); arm length and sucker rows from the common-octopus references;
   the outline, the arm schedule and the breathing rate are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, norm, len } = C.v;

  const ML = 1.2;                                   /* mantle length, world units */
  const CRAWL_cm_s = 7.3, JET_cm_s = 45.3, CRAWL_ML_s = 1.54, JET_ML_s = CRAWL_ML_s * JET_cm_s / CRAWL_cm_s;
  const SPEED = CRAWL_ML_s * ML, TAU = Math.PI * 2;
  const BREATH_Hz = 0.5;                            /* no figure found: a design value */

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };
  const rand = (n) => { const x = Math.sin(n * 91.345 + 47.853) * 43758.5453; return x - Math.floor(x); };

  /* az: degrees round the body from straight ahead, toward the viewer. long in mantle lengths; the dorsal pair
     is the shortest. reach: how far out its suckers take hold. curl: turns of the tip, in radians.
     lean: 0 curls upright, 1.5 curls flat on the floor. show: how far the arm rolls its suckers into view */
  const ARMS = [
    { az: 16, long: 3.72, dorsal: true, reach: 2.2, curl: 9, lean: 0.1, show: 0.9 },
    { az: -28, long: 3.76, dorsal: true, reach: 1.9, curl: 4.5, lean: 0.5, show: 0 },
    { az: 56, long: 4.02, reach: 2.0, curl: 6.5, lean: 1.35, show: 0.7 },
    { az: -66, long: 4.3, reach: 2.4, curl: 5, lean: 0.2, show: 0 },
    { az: 112, long: 4.2, reach: 1.9, curl: 10, lean: 1.0, show: 0.3 },
    { az: -115, long: 3.96, reach: 2.2, curl: 7.5, lean: 0.35, show: 0 },
    { az: 151, long: 4.36, reach: 2.5, curl: 6, lean: 0.15, show: 1 },
    { az: -154, long: 4.1, reach: 2.6, curl: 4, lean: 0.9, show: 0 },
  ].map((a) => ({ ...a, long: a.long * ML }));

  /* two rows along the underside, crowding and shrinking toward the tip */
  const SUCKERS = (() => {
    const out = [];
    let at = 0;
    for (let i = 0; i < 42; i++) {
      const size = lerp(0.085, 0.017, (i / 41) ** 0.75) * (0.85 + 0.3 * rand(i + 3));
      out.push({ at, row: i % 2 ? 1 : -1, size });
      at += size * (0.75 + 0.3 * rand(i + 60));
    }
    const last = out.at(-1).at;
    return out.map((s) => ({ ...s, at: 0.09 + 0.87 * s.at / last }));
  })();

  /* each arm takes hold and lets go on its own seeded list of five steps */
  const STEPS = ARMS.map((_, a) => {
    let start = 0;
    const list = Array.from({ length: 5 }, (_, k) => {
      const hold = 0.75 + 0.8 * rand(a * 13 + k), swing = 0.4 + 0.35 * rand(a * 13 + k + 7);
      const step = { start, hold, swing };
      start += hold + swing;
      return step;
    });
    return { list, period: start, off: rand(a * 29 + 2) * start };
  });

  /* where arm `a` has hold at t_s of crawling, relative to the body. While planted it goes back at the floor's speed */
  function anchor(a, t_s) {
    const arm = ARMS[a], { list, period, off } = STEPS[a], all = t_s + off, t = ((all % period) + period) % period;
    let k = 0;
    while (k < list.length - 1 && list[k + 1].start <= t) k++;
    const { start, hold, swing } = list[k], az = arm.az * Math.PI / 180;
    const home = [Math.cos(az) * arm.reach, 0, Math.sin(az) * arm.reach * 0.72];
    const step = k + 5 * Math.floor(all / period), e = t - start;
    if (e < hold) return { planted: true, step, at: [home[0] + SPEED * (hold / 2 - e), 0, home[2]], lift: 0 };
    const s = (e - hold) / swing, from = home[0] - SPEED * hold / 2, to = home[0] + SPEED * list[(k + 1) % list.length].hold / 2;
    return { planted: false, step, at: [lerp(from, to, smooth(s)), 0.4 * Math.sin(Math.PI * s), home[2]], lift: Math.sin(Math.PI * s) };
  }
  const crawled = (t_s) => SPEED * t_s;

  /* the jet: papillae down, arms gathered into a tail, away mantle first, then settle */
  const JET_s = 2.8, JET_PEAK_s = 1.2;
  function jet(s) {
    if (s === null) return { k: 0, speed_ML_s: CRAWL_ML_s, papillae: 1 };
    const k = smooth((s - 0.15) / 0.5) * (1 - smooth((s - 1.8) / 1));
    const thrust = smooth((s - 0.3) / 0.45) * (1 - smooth((s - 1.55) / 1.1));
    return { k, speed_ML_s: lerp(CRAWL_ML_s, -JET_ML_s, thrust), papillae: 1 - smooth(s / 0.25) * (1 - smooth((s - 2.2) / 0.6)) };
  }

  const rest = () => ({ t_s: 0, crawl_s: 0, ground: 0, drift: 0, jet_s: null, attended: false });
  /* at jet speed a pebble crosses its own width several times a frame and would strobe: it is drawn as a streak
     longer than one 60 fps frame's travel (half that length here), and the floor's dashes are held to a step */
  const DRIFT_max = 0.05;
  const streak = (jet_s) => (jet_s === null ? 0 : Math.abs(jet(jet_s).speed_ML_s) * ML / 60 * 0.6);
  function advance(now, dt_s, held) {
    let { crawl_s, ground, drift, jet_s, attended } = now;
    if (held && !attended && jet_s === null) jet_s = 0;
    const j = jet(jet_s);
    ground += dt_s * j.speed_ML_s * ML;
    drift += clamp(dt_s * j.speed_ML_s * ML, -DRIFT_max, DRIFT_max);
    crawl_s += dt_s * (1 - j.k);
    if (jet_s !== null) { jet_s += dt_s; if (jet_s >= JET_s) jet_s = null; }
    return { t_s: now.t_s + dt_s, crawl_s, ground, drift, jet_s, attended: held };
  }

  const root = (arm, k) => {
    const az = arm.az * Math.PI / 180;
    return mix([0.22 + 0.34 * Math.cos(az), 0.66, 0.34 * Math.sin(az)], [-1.4 + 0.06 * Math.cos(az), 1.45 + 0.16 * Math.cos(az * 1.5), 0.2 * Math.sin(az)], k);
  };
  const POINTS = 54;
  const radius = (s) => 0.015 + 0.235 * (1 - s) ** 0.85;

  /* the arm as evenly spaced [x, y, z, r, r], crawling (k 0) or streaming behind (k 1) */
  function crawlArm(a, t_s) {
    const arm = ARMS[a], hold = anchor(a, t_s), from = root(arm, 0), az = arm.az * Math.PI / 180;
    const out = [Math.cos(az), 0, Math.sin(az)], to = [hold.at[0], hold.at[1] + 0.1, hold.at[2]];
    const elbow = [from[0] + out[0] * 0.55, 0.42 + 0.3 * hold.lift, from[2] + out[2] * 0.55];
    const knee = mix(elbow, to, 0.55);
    knee[1] = 0.14 + hold.at[1] * 0.8 + 0.1 * rand(a + 5);
    const lead = C.resample([from, elbow, knee, to], 40);
    let led = 0;
    for (let i = 1; i < lead.length; i++) led += len(sub(lead[i], lead[i - 1]));
    const step = arm.long / (POINTS - 1), n = clamp(Math.round(led / step) + 1, 8, POINTS - 8);
    const pts = C.resample(lead, n);
    /* beyond the hold the free end winds into a curl, tighter while the arm is moving forward */
    let at = pts.at(-1);
    const h = norm([at[0] - from[0], 0, at[2] - from[2]]), side = norm(cross(h, [0, 1, 0]));
    const lean = arm.lean * (a % 2 ? 1 : -1), up = add(scale([0, 1, 0], Math.cos(lean)), scale(side, Math.sin(lean)));
    const rest_ = (arm.long - led) / (POINTS - n), turns = arm.curl + 2.5 * hold.lift + 0.35 * Math.sin(t_s * (0.9 + 0.13 * a) + a * 2);
    for (let i = 1; i <= POINTS - n; i++) {
      const psi = turns * ((i - 0.5) / (POINTS - n)) ** 1.8;
      at = add(at, add(scale(h, Math.cos(psi) * rest_), scale(up, Math.sin(psi) * rest_)));
      pts.push(at);
    }
    return pts.map((p, i) => { const r = radius(i / (POINTS - 1)); return [p[0], Math.max(p[1], r * 0.8), p[2], r, r]; });
  }

  /* streaming behind: the arms draw in to one tapered bundle, and a ripple runs down it toward the tips */
  function jetArm(a, t_s) {
    const arm = ARMS[a], from = root(arm, 1), az = arm.az * Math.PI / 180;
    const high = 0.2 * Math.cos(az * 1.5), wide = from[2];
    const part = [0, 0.32, 0.1, 0, 0, 0, -0.26, 0][a];           /* three tips come apart, or it reads as one bar */
    return Array.from({ length: POINTS }, (_, i) => {
      const s = i / (POINTS - 1), r = radius(s) * lerp(0.74, 0.48, smooth(s * 1.4)), gather = 1 - 0.7 * smooth(s * 1.6);
      const wave = 0.22 * s ** 1.3 * Math.sin(TAU * (1.4 * s - 1.6 * t_s) + 0.35 * Math.sin(a * 2.3));
      return [from[0] + arm.long * s * 0.995, 1.45 - 0.1 * s + high * gather + part * s ** 6 + wave, wide * gather, r, r];
    });
  }

  function armPath(a, t_s, k) {
    if (k <= 0) return crawlArm(a, t_s);
    if (k >= 1) return jetArm(a, t_s);
    const j = jetArm(a, t_s);
    return crawlArm(a, t_s).map((p, i) => mix(p, j[i], k));
  }

  /* the mantle from neck to end; it breathes, and pumps harder to jet */
  function mantle(k, t_s) {
    const breath = Math.sin(TAU * lerp(BREATH_Hz, 1.6, k) * t_s);
    return {
      neck: mix([0.16, 0.98, 0], [-1.75, 1.45, 0], k),
      mid: mix([-0.42, 1.6, -0.04], [-2.5, 1.52, 0], k),
      tip: mix([-1.22, 1.9, -0.12], [-3.45, 1.55, 0], k),
      wide: lerp(0.5, 0.38, k) * (1 + lerp(0.075, 0.12, k) * breath),
    };
  }

  const TO_CAM = norm([0, 0.36, 0.93]);
  const tube = (mesh, points, rings, segments, material, u0 = 0) => C.loft(mesh, C.resample(points, rings), { segments, material, u0 });

  const PLAIN = 40;                                   /* countershaded skin with strokes across u */
  const paint = (mesh, from, uv) => C.paint(mesh, from, PLAIN, (x, y, z, u, v) => { const [q, pale] = uv(x, y, z, u, v); return [q, 0.5 * clamp(pale, 0, 1), 1]; });

  /* broken mottling over a rounded part */
  const blotch = (mesh, from, turn) => paint(mesh, from, (x, y, z, u, v) => [
    u * 1.2 + turn * v * 0.3,
    0.55 - 0.5 * Math.sin(x * 5 + y * 2) * Math.sin(y * 6 - z * 5 + x * 2) - 0.35 * Math.cos(v * TAU)]);

  /* the head joins sac and arm crown */
  const headAt = (k) => mix([0.3, 0.92, 0], [-1.52, 1.45, 0], k);
  /* each eye: where its turret leaves the head, the eye's centre, the way it looks, its radius and the
     turret's. The far one looks further aside, so its turret hides part of it */
  function eyes(k) {
    const head = headAt(k);
    return [[[-0.02, 0.16, 0.22], [-0.07, 0.4, 0.37], [0.03, 0.18, 1]], [[0.33, 0.12, -0.04], [0.47, 0.43, -0.05], [0.8, 0.2, 0.57]]]
      .map(([base, at, out]) => ({ base: add(head, base), at: add(head, at), out: norm(out), r: 0.092, turret: 0.22 }));
  }

  /* a low turret of the head's own skin with the eye sunk in its mouth (creature-geom eye): a mid-toned iris, a
     level bar of a pupil, a heavy fold of skin over the top and a thin one under. No white, and no ring round it:
     the strokes run up the turret, since rings round an eye read as a diving helmet */
  function eyeball(mesh, { base, at, out, r, turret }, papillae = 1) {
    const across = norm(cross([0, 1, 0], out)), over = cross(out, across);
    const on = (x, y, z = 0) => add(at, add(add(scale(across, x), scale(over, y)), scale(out, z)));
    let from = mesh.v.length / 10;
    tube(mesh, [[...base, turret * 1.05, turret * 1.15], [...mix(base, on(0, 0, -0.14), 0.6), turret * 0.85, turret * 0.95], [...on(0, 0, -0.09), r * 1.4, r * 1.5], [...on(0, 0, -0.025), r * 1.08, r * 1.14]], 12, 22, PLAIN);
    paint(mesh, from, (x, y, z, u, v) => [v * 1.6 + u * 0.3, 0.3 - 0.4 * Math.sin(x * 5 + y * 2) * Math.sin(y * 6 - z * 5 + x * 2)]);
    /* its foot shades as the head it rises from, so it is no separate cone */
    const foot = sub(base, scale(out, 0.2));
    C.neckBlend(mesh, from, (x, y, z) => 1 - len(sub([x, y, z], base)) / (turret * 1.7), () => foot);
    warts(mesh, from, 0.09, 0.022, papillae);
    C.eye(mesh, { at, out, r, pupil: 'bar', tone: 0.36, lid: 0.28, under: 0.08, glint: false,
      skin: (m, start) => paint(m, start, (x, y) => [y * 3.4, 0.3]) }); /* strokes too fine to part: crosswise ones read as teeth, level ones as a hat */
  }

  /* cos and sin of the seven sides of a sucker and the six of a wart or papilla */
  const ring = (n) => Array.from({ length: n }, (_, k) => [Math.cos(k * TAU / n), Math.sin(k * TAU / n)]);
  const SEVEN = ring(7), SIX = ring(6);

  C.octopus = { ML, ARMS, SUCKERS, CRAWL_ML_s, JET_ML_s, JET_s, JET_PEAK_s, anchor, crawled, jet, rest, advance, armPath, mantle, eyes, eyeball, cup, streak };
  if (!C.AtelierCreature) return;

  /* a papilla: a soft blunt cone of skin, raised when it crawls and laid flat to jet. Written straight into
     the mesh: there are a hundred of them, and a loft each costs too much */
  function papilla(mesh, at, dir, long, fat) {
    if (long < 0.012) return;
    const a = norm(cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(dir, a), v = mesh.v, base = v.length / 10, SIDES = 6;
    for (const [along, r] of [[-0.02, 1], [long * 0.55, 0.6], [long, 0.18]]) {
      for (let k = 0; k < SIDES; k++) {
        const way = add(scale(a, Math.cos(k * TAU / SIDES)), scale(b, Math.sin(k * TAU / SIDES)));
        v.push(...add(at, add(scale(dir, along), scale(way, r * fat))), ...norm(add(way, scale(dir, 0.4))), along * 2, 0.25, 1, PLAIN);
      }
    }
    v.push(...add(at, scale(dir, long + fat * 0.1)), ...dir, long * 2, 0.25, 1, PLAIN);
    for (let ring = 0; ring < 2; ring++) {
      for (let k = 0; k < SIDES; k++) {
        const i = base + ring * SIDES + k, j = base + ring * SIDES + (k + 1) % SIDES;
        mesh.i.push(i, j, i + SIDES, j, j + SIDES, i + SIDES);
      }
    }
    for (let k = 0; k < SIDES; k++) mesh.i.push(base + 2 * SIDES + k, base + 2 * SIDES + (k + 1) % SIDES, base + 3 * SIDES);
  }

  /* skin ringed in engraved strokes: dark and blotched above, pale under, where the suckers are */
  function skin(mesh, from, seed) {
    paint(mesh, from, (x, y, z, u, v) => {
      const top = Math.cos(v * TAU);
      return [u * 1.15, 0.42 - 0.28 * top + (top > -0.2 ? 0.4 * Math.sin(u * 11 + seed) * Math.sin(v * 25 + u * 4) : 0)];
    });
  }

  /* a sucker: a thin dark edge, a broad pale rim and a small dark hollow. A band takes its inner ring's material */
  function cup(mesh, at, n, size) {
    const a = norm(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(n, a), v = mesh.v, SIDES = 7;
    const base = v.length / 10;
    /* plain numbers: hundreds of suckers a frame, and short-lived arrays cost more than the maths */
    for (const [r, high, material] of [[1, 0.1, 8], [0.92, 0.26, 8], [0.4, 0.3, 9]]) {
      const out = r * size, up = high * size, tip = r - 0.5;
      for (let k = 0; k < SIDES; k++) {
        const c = SEVEN[k][0], s = SEVEN[k][1];
        const x = a[0] * c + b[0] * s, y = a[1] * c + b[1] * s, z = a[2] * c + b[2] * s;
        const nx = n[0] + x * tip, ny = n[1] + y * tip, nz = n[2] + z * tip, per = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        v.push(at[0] + (x * out + n[0] * up), at[1] + (y * out + n[1] * up), at[2] + (z * out + n[2] * up), nx * per, ny * per, nz * per, 0, 0, 0, material);
      }
    }
    v.push(...add(at, scale(n, 0.2 * size)), ...n, 0, 0, 0, 8);
    for (let ring = 0; ring < 2; ring++) {
      for (let k = 0; k < SIDES; k++) {
        const i = base + ring * SIDES + k, j = base + ring * SIDES + (k + 1) % SIDES;
        mesh.i.push(i, j, i + SIDES, j, j + SIDES, i + SIDES);
      }
    }
    for (let k = 0; k < SIDES; k++) mesh.i.push(base + 2 * SIDES + k, base + 2 * SIDES + (k + 1) % SIDES, base + 3 * SIDES);
  }

  function arm(mesh, a, path, k, papillae) {
    /* rolled so that the underside of the free end turns toward the viewer on the arms that show it */
    const show = ARMS[a].show * (1 - k);
    const ups = C.frames(path).map(({ up, t }, i) => {
      const roll = show * smooth((i / (POINTS - 1) - 0.15) / 0.4);
      const away = sub(scale(t, dot(TO_CAM, t)), TO_CAM);
      return roll ? norm(add(scale(up, 1 - roll), scale(norm(away), roll))) : up;
    });
    const from = mesh.v.length / 10;
    C.loft(mesh, path, { segments: 12, material: PLAIN, up: ups });
    skin(mesh, from, a * 1.7);
    const at = (s) => {
      const x = s * (POINTS - 1), i = Math.min(POINTS - 2, Math.floor(x)), f = x - i;
      const p = mix(path[i], path[i + 1], f), t = norm(sub(path[i + 1], path[i]).slice(0, 3));
      const u = norm(sub(mix(ups[i], ups[i + 1], f), scale(t, dot(mix(ups[i], ups[i + 1], f), t))));
      return { p, t, up: u, side: cross(t, u) };
    };
    for (const sucker of SUCKERS) {
      const { p, up, side } = at(sucker.at), n = norm(add(scale(up, -0.72), scale(side, sucker.row * 0.69)));
      if (dot(n, TO_CAM) < -0.1) continue;
      const size = Math.min(sucker.size, p[3] * 0.75);
      const where = add(p.slice(0, 3), scale(n, p[3] * 0.93));
      if (where[1] > 0.02) cup(mesh, where, n, size);
    }
    for (let i = 0; i < 9; i++) {
      const s = 0.07 + 0.055 * i + 0.03 * rand(a * 17 + i), { p, up, side } = at(s), n = norm(add(up, scale(side, rand(a + i * 5) - 0.5)));
      papilla(mesh, add(p.slice(0, 3), scale(n, p[3] * 0.92)), n, papillae * (0.04 + 0.07 * rand(a * 7 + i)) * (1 - s), 0.035 * (1 - s));
    }
  }

  /* the skin between neighbouring arms, near the mouth */
  function web(mesh, paths) {
    const order = ARMS.map((arm_, i) => i).sort((i, j) => ARMS[i].az - ARMS[j].az), ROWS = 5, COLS = 6;
    for (let w = 0; w < 8; w++) {
      const one = paths[order[w]], two = paths[order[(w + 1) % 8]];
      const grid = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => {
        const i = 1 + r * 3, x = c / (COLS - 1), p = mix(one[i], two[i], x);
        const sag = Math.sin(Math.PI * x) * r / (ROWS - 1);
        return [p[0], Math.max(0.03, p[1] + 0.1 * (1 - sag) - 0.06 * sag), p[2]];
      }));
      const base = mesh.v.length / 10;
      grid.forEach((row, r) => row.forEach((p, c) => {
        const du = sub(grid[Math.min(r + 1, ROWS - 1)][c], grid[Math.max(r - 1, 0)][c]);
        const dv = sub(row[Math.min(c + 1, COLS - 1)], row[Math.max(c - 1, 0)]);
        let n = norm(cross(du, dv));
        if (n[1] < 0) n = scale(n, -1);
        mesh.v.push(...p, ...n, r * 0.21 + 0.02 * Math.sin(c * 2), 0.28 + 0.12 * Math.sin(w * 3 + c * 2.1 + r), 1, PLAIN);
      }));
      for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) {
        const i = base + r * COLS + c;
        mesh.i.push(i, i + COLS, i + 1, i + 1, i + COLS, i + COLS + 1);
      }
    }
  }

  /* warts: low soft bumps of many sizes, which give the skin its grain */
  function warts(mesh, from, share, size, papillae) {
    const v = mesh.v, to = v.length / 10;
    for (let i = from; i < to; i++) {
      const o = i * 10, n = [v[o + 3], v[o + 4], v[o + 5]];
      if (dot(n, TO_CAM) < 0.1 || rand((i - from) * 3) > share) continue;
      const r = size * (0.5 + 1.2 * rand(i - from) ** 2), base = v.length / 10, tone = 0.15 + 0.3 * rand(i + 11);
      const a = norm(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(n, a), p = [v[o], v[o + 1], v[o + 2]];
      v.push(...add(p, scale(n, r * (0.25 + 0.55 * papillae))), ...n, 0, tone + 0.1, 1, PLAIN);
      const tip = 0.3 + 0.6 * papillae;
      for (let j = 0; j < 6; j++) {
        const c = SIX[j][0], s = SIX[j][1];
        const x = a[0] * c + b[0] * s, y = a[1] * c + b[1] * s, z = a[2] * c + b[2] * s;
        const nx = n[0] + x * tip, ny = n[1] + y * tip, nz = n[2] + z * tip, per = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        v.push(p[0] + (x * r + n[0] * 0.004), p[1] + (y * r + n[1] * 0.004), p[2] + (z * r + n[2] * 0.004), nx * per, ny * per, nz * per, r * 1.5, tone, 1, PLAIN);
        mesh.i.push(base, base + 1 + j, base + 1 + (j + 1) % 6);
      }
    }
  }
  function body(mesh, m, k, papillae, t_s) {
    /* the sac: narrow at the neck, full behind, a blunt end that is not round */
    const back = sub(m.tip, m.neck), at = (s, lift = 0) => add(mix(mix(m.neck, m.mid, s), mix(m.mid, m.tip, s), s), [0, lift, 0]);
    const profile = [[0, 0.56], [0.14, 0.52], [0.34, 0.86], [0.58, 1.08], [0.76, 1.0], [0.9, 0.7], [0.98, 0.34], [1.04, 0.03]];
    const rows = profile.map(([s, r]) => [...at(s), m.wide * r * lerp(1, 0.85, k), m.wide * r]);
    const from = mesh.v.length / 10;
    tube(mesh, rows, 36, 34, PLAIN);
    blotch(mesh, from, 0.5);
    const to = mesh.v.length / 10, v = mesh.v;
    warts(mesh, from, 0.2, 0.032, papillae);
    /* a few larger flaps of skin along the top */
    for (let i = from; i < to; i++) {
      const o = i * 10;
      if (v[o + 4] < 0.4 || v[o + 5] < -0.2 || rand((i - from) * 7 + 3) > 0.025) continue;
      papilla(mesh, [v[o], v[o + 1], v[o + 2]], norm([v[o + 3] - 0.3, v[o + 4], v[o + 5]]), papillae * (0.03 + 0.07 * rand(i)), 0.05);
    }
    const head = headAt(k);
    const hfrom = mesh.v.length / 10;
    tube(mesh, [[...add(head, [-0.38, 0.06, 0]), 0.26, 0.28], [...head, 0.34, 0.38], [...add(head, [0.28, -0.12, 0]), 0.27, 0.34], [...add(head, mix([0.4, -0.36, 0], [0.42, 0, 0], k)), 0.14, 0.2]], 16, 28, PLAIN);
    blotch(mesh, hfrom, 0.2);
    warts(mesh, hfrom, 0.14, 0.028, papillae);
    const [a, b] = eyes(k);
    for (const eye of [a, b]) eyeball(mesh, eye, papillae);
    /* the funnel: beside the neck, pointing the way the water goes, opposite the way it is going */
    const lip = add(head, mix([0.02, -0.14, 0.6], [0.5, -0.3, 0.34], k));
    const ffrom = mesh.v.length / 10;
    tube(mesh, [[...at(0.2, -0.16), 0.14, 0.14], [...mix(at(0.2, -0.16), lip, 0.6).map((c, i) => c + [0, -0.02, 0.14][i]), 0.1, 0.1], [...lip, 0.08, 0.08]], 12, 12, PLAIN);
    paint(mesh, ffrom, (x, y, z, u) => [u * 1.2, 0.3]);
    C.blob(mesh, lip, sub(lip, at(0.2, -0.16)), 0.02, 0.055, 0.055, 8, 12);
    /* the head's landmarks: the eyes stand up and toward the viewer, so ahead is the way it crawls, +x */
    const centre = add(head, [0.05, 0.14, 0]);
    C.mark(mesh, { centre, crown: add(centre, [0, 0.42, 0]), snout: add(centre, [0.45, 0, 0]),
      eyeL: a.at[2] < b.at[2] ? a.at : b.at, eyeR: a.at[2] < b.at[2] ? b.at : a.at });
  }

  /* pebbles and shell grit, carried past at the speed of the floor, so a held arm stays on its spot */
  function floor(mesh, ground, smear) {
    const SPAN = 12;
    for (let i = 0; i < 26; i++) {
      const x = -6 + ((((rand(i * 3) * SPAN - ground) % SPAN) + SPAN) % SPAN), z = (rand(i * 3 + 1) - 0.62) * 3.6;
      const r = 0.02 + 0.07 * rand(i * 3 + 2) ** 3, flat = smear > r ? 0.5 : 1;
      C.blob(mesh, [x, r * 0.4, z], [1, 0, smear ? 0 : rand(i) - 0.5], r * 1.5 + smear, r * 0.7 * flat, r * flat, 6, 8);
    }
  }

  class CreatureOctopus extends C.AtelierCreature {
    get animal() { return 'Octopus'; }
    get action() { return 'Jet away'; }
    get helmetFit() { return { r: 1.35, at: [.1, .3], neck: [-.2, -1], collar: 45 }; }
    get view() { return { yaw: 0, pitch: 21, at: [-0.15, 0.98, 0], span: [8.45, 3.6], radius: 4.5 }; }

    reset() { this.now = rest(); }
    pose() { this.now = { ...rest(), crawl_s: 2.35 }; }
    get busy() { return this.now.jet_s !== null; }
    step(dt_s, held) { this.now = advance(this.now, dt_s, held); }

    build(mesh) {
      const { crawl_s, t_s, ground, drift, jet_s } = this.now, { k, papillae } = jet(jet_s);
      const paths = ARMS.map((_, a) => armPath(a, crawl_s, k));
      paths.forEach((path, a) => arm(mesh, a, path, k, papillae));
      if (k < 0.5) web(mesh, paths); /* stretched out, the arms lie together and no web shows */
      body(mesh, mantle(k, t_s), k, papillae, t_s);
      floor(mesh, ground, streak(jet_s));
      return { scroll: drift };
    }

    describe() {
      const s = this.now.jet_s;
      if (s !== null && jet(s).k > 0.5) return `Octopus jetting away mantle first, arms trailing, skin smooth: ${JET_cm_s} cm/s.`;
      if (s !== null) return jet(s).speed_ML_s < 0 ? 'Octopus gathering its arms and drawing water in.' : 'Octopus settling, arms spreading, papillae rising again.';
      return `Octopus crawling at ${CRAWL_cm_s} cm/s, pushing with whichever arms have hold, its mantle breathing.`;
    }
  }
  C.AtelierCreature.define('creature-octopus', CreatureOctopus);
})();
