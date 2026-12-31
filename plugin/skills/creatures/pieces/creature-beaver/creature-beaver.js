/* <creature-beaver>: a beaver afloat and paddling, its scaly paddle tail trailing; held, it slaps the water.
   Needs atelier.js, ../../assets/creature-geom.js and ../../assets/creature-base.js, loaded first.
   The water line (y = 0) is the drawing's main line: head and back crisp above it, a few ink strokes for what is
   under it. Proportions and behaviour are cited in the README; the paddle rate, the slap's and the mouth's timing
   and the outline are design values. The unit is one head and body, about 80 cm. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, cross, norm } = C.v;

  const TAIL_long = 0.34, TAIL_wide = 0.45 * TAIL_long, PADDLE_Hz = 2;
  const RAISE_s = 0.3, STRIKE_s = 0.1, RINGS_s = 1.5, GAPE_s = 6, SLAP_s = RAISE_s + STRIKE_s + RINGS_s;
  const STILL = { t_s: 0.65, slap_s: null }, FLOAT_y = 0.008; /* strokes lie just on the water */
  const RAD = Math.PI / 180, TAU = Math.PI * 2, ROOT_x = -0.48, ROLL = 0.55; /* the tail rolls its scaly face to the viewer */

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  const hash = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;

  /* a hind foot's swing, -1 to 1; the two alternate */
  const paddle = (t_s, side) => Math.sin(TAU * (t_s * PADDLE_Hz + (side < 0 ? 0 : 0.5)));

  /* how far the mouth is open, 0 to 1: a short gnaw at nothing every few seconds */
  const gape = (t_s) => { const p = t_s % GAPE_s; return smooth((p - 0.1) / 0.3) * (1 - smooth((p - 1.5) / 0.3)); };

  /* how high the tail lies `s` of the way from root to tip: awash with a wave that grows toward the tip,
     or raised and then struck flat */
  function tailY(s, { t_s, slap_s }) {
    const cruise = 0.012 + 0.03 * s * s * Math.sin(TAU * (t_s * PADDLE_Hz / 2 - 0.4 * s));
    if (slap_s === null) return cruise;
    if (slap_s <= RAISE_s) return lerp(cruise, 0.012 + 0.27 * s * s, smooth(slap_s / RAISE_s));
    if (slap_s <= RAISE_s + STRIKE_s) return lerp(0.012 + 0.27 * s * s, 0.006, ((slap_s - RAISE_s) / STRIKE_s) ** 2);
    return lerp(0.006, cruise, smooth((slap_s - RAISE_s - STRIKE_s - 0.3) / 0.8));
  }

  /* the rings spreading from where the tail struck: [radius, how much of each is left] */
  function rings({ slap_s }) {
    const since = slap_s === null ? -1 : slap_s - RAISE_s - STRIKE_s;
    if (since <= 0 || since >= RINGS_s) return [];
    return [0, 0.22, 0.44].filter((late) => since > late).map((late) => [0.16 + 0.1 * (since - late), 1 - since / RINGS_s]);
  }

  /* one slap when held; still held, another once its rings have gone */
  function advance({ t_s, slap_s }, dt_s, held) {
    let slap = slap_s === null ? (held ? 0 : null) : slap_s + dt_s;
    if (slap !== null && slap >= SLAP_s + 0.6) slap = held ? 0 : null;
    return { t_s: t_s + dt_s, slap_s: slap };
  }

  /* ---- the mesh ---- */
  const VIEW = { yaw: 22, pitch: 12, at: [-0.17, 0, 0], span: [1.86, 0.78], radius: 1, ground: false };
  const TO_CAM = [Math.sin(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD), Math.sin(VIEW.pitch * RAD), Math.cos(VIEW.yaw * RAD) * Math.cos(VIEW.pitch * RAD)];

  /* wet fur: it lies flat back and clumps, so few hairs stand off the outline and the tone comes in streaks */
  function coat(mesh, points, rings, { segments, flow = () => [-1, -0.2, 0], tone, hair = 0.028, share = 0.3, up, y0 }) {
    const from = mesh.v.length / 10;
    C.tube(mesh, points, rings, { segments, up });
    C.comb(mesh, from, { flow, pin: () => [0, y0, 0], yaw: VIEW.yaw, pitch: VIEW.pitch,
      tone: (x, y, z) => tone(x, y, z) + 0.1 * Math.sin(x * 61 + Math.sin(z * 47) * 2) * Math.sin(y * 53 + z * 31) });
    if (hair) C.guardHairs(mesh, from, { flow, toCam: TO_CAM, length: hair, share });
    return from;
  }
  /* an ink stroke through `points`, pointed at both ends and turned to face the viewer. `dry` keeps it on its own
     side of the water line. Water, scales and whiskers are dozens of these a frame, far cheaper than tubes */
  function ribbon(mesh, points, half, dry = 1, material = 11) {
    const base = mesh.v.length / 10, last = points.length - 1;
    points.forEach((p, i) => {
      const wide = norm(cross(sub(points[Math.min(last, i + 1)], points[Math.max(0, i - 1)]), TO_CAM));
      const w = half * (points.length > 2 && (i === 0 || i === last) ? 0.3 : 1);
      for (const way of [-1, 1]) {
        const q = add(p, scale(wide, w * way));
        mesh.v.push(q[0], dry > 0 ? Math.max(0, q[1]) : Math.min(0, q[1]), q[2], 0, 1, 0, 0, 0, 0, material);
      }
    });
    for (let i = 0; i < last; i++) { const a = base + i * 2; mesh.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  /* [x, y of the middle, half height, half width]: the back a low hump, dipping behind the head */
  const BODY = [[-0.52, -0.05, 0.03, 0.04], [-0.44, -0.055, 0.1, 0.12], [-0.27, -0.07, 0.155, 0.18], [-0.07, -0.085, 0.175, 0.19], [0.11, -0.08, 0.13, 0.155], [0.22, -0.01, 0.11, 0.125], [0.33, 0.065, 0.1, 0.11]];
  /* broad, deep and blunt */
  const HEAD = [[0.14, 0.02, 0.04, 0.06], [0.25, 0.085, 0.095, 0.11], [0.38, 0.125, 0.105, 0.114], [0.46, 0.12, 0.09, 0.102], [0.53, 0.11, 0.074, 0.088], [0.566, 0.102, 0.052, 0.064], [0.578, 0.1, 0.012, 0.012]];

  /* the skull runs from the back of the head to the nose; the eye sits back along it on creature-geom SKULLS */
  const SKULL_back = 0.218, SNOUT_x = 0.578, EYE_x = SNOUT_x - C.SKULLS.beaver.eye * (SNOUT_x - SKULL_back);

  function head(mesh, y0, open) {
    /* the chin lifts clear of the water as the mouth opens */
    const at = (x, y, z = 0) => [x, y + y0 + 0.016 + open * 0.035 * smooth((x - 0.2) / 0.36), z];
    const near = (x, y, cx, cy, r) => Math.max(0, 1 - Math.hypot(x - cx, y - cy) / r);
    const skin = mesh.v.length / 10;
    coat(mesh, HEAD.map(([x, y, h, w]) => [...at(x, y), h, w]), 22, { segments: 22, y0, hair: 0.014, share: 0.3,
      /* dark crown, paler cheek and whisker pad */
      tone: (x, y) => { const h = y - y0 - 0.016; return 0.1 + 0.45 * smooth((0.14 - h) / 0.05) + 0.45 * smooth((x - 0.46) / 0.05) * smooth((0.14 - h) / 0.03) + 0.25 * near(x, h, EYE_x, 0.168, 0.06); } });
    /* a socket under a brow, and a full cheek below it */
    C.sculpt(mesh, skin, [-1, 1].flatMap((z) => [
      { at: at(EYE_x, 0.17, z * 0.095), r: 0.04, push: -0.011 },
      { at: at(EYE_x, 0.2, z * 0.082), r: 0.05, push: 0.013 },
      { at: at(EYE_x + 0.02, 0.09, z * 0.095), r: 0.08, push: 0.008 },
    ]));
    C.blob(mesh, at(0.567, 0.128), [1, 0.15, 0], 0.02, 0.03, 0.048, 8, 14); /* the dark, broad nose pad */
    /* the lower jaw and the dark of the mouth */
    const drop = open * 0.038;
    coat(mesh, [[...at(0.4, 0.06), 0.03, 0.06], [...at(0.48, 0.045 - drop * 0.6), 0.022, 0.048], [...at(0.535, 0.043 - drop), 0.014, 0.03]], 8, { segments: 12, y0, hair: 0, tone: () => 0.55 });
    C.blob(mesh, at(0.525, 0.047 - drop * 0.4), [1, -0.2, 0], 0.026, 0.004 + drop * 0.35, 0.032, 8, 12);
    /* orange incisors, a pair above and a pair below */
    for (const z of [-0.011, 0.011]) {
      C.tube(mesh, [[...at(0.555, 0.066, z), 0.009, 0.01], [...at(0.567, 0.028, z), 0.007, 0.0095]], 4, { segments: 8, material: 5 });
      C.tube(mesh, [[...at(0.54, 0.042 - drop, z), 0.006, 0.008], [...at(0.552, 0.058 - drop, z), 0.005, 0.0075]], 4, { segments: 8, material: 5 });
    }
    /* the upper lip: split under the nose, then down and back to the corner. It never sags into a smile */
    ribbon(mesh, C.gapeLine([0.562, 0.068, 0.034], [0.462, 0.046, 0.102], { bow: 0.009 }).map(([x, y, z]) => at(x, y, z)), 0.0042);
    for (const z of [-1, 1]) {
      /* small dark eyes high on the head, half under their lids */
      C.eye(mesh, { at: at(EYE_x, 0.17, z * 0.087), out: [0.45, 0.08, z], r: 0.019, lid: 0.3, under: 0.12,
        iris: (m, from) => C.paint(m, from, C.TWO_TONE, (x, y, zz, u, v, circ) => [u, v * circ, -0.25]),
        skin: (m, from) => C.paint(m, from, C.TWO_TONE, (x, y, zz, u, v, circ) => [u, v * circ, -0.45]) });
      /* small round ears, rimmed */
      const ear = C.createMesh();
      C.blob(ear, at(0.312, 0.224, z * 0.078), [0.5, 0, z], 0.018, 0.031, 0.03, C.FUR, 14);
      C.comb(ear, 0, { flow: () => [-0.5, 1, 0], pin: () => [0, y0, 0], tone: () => 0.08, yaw: VIEW.yaw, pitch: VIEW.pitch });
      C.append(mesh, ear);
      C.blob(mesh, at(0.322, 0.218, z * 0.095), [0.5, 0, z], 0.004, 0.011, 0.008, 8, 10);
      for (const [dy, out] of [[0.006, 0.1], [-0.008, 0.12], [-0.022, 0.095]]) {
        ribbon(mesh, [at(0.54, 0.095 + dy, z * 0.066), at(0.55, 0.098 + dy * 1.8, z * (0.066 + out * 0.6)), at(0.505, 0.09 + dy * 3, z * (0.066 + out))], 0.0022);
      }
    }
    return { centre: at(0.37, 0.12), crown: at(0.38, 0.232), snout: at(SNOUT_x, 0.1), eyeL: at(EYE_x, 0.17, -0.087), eyeR: at(EYE_x, 0.17, 0.087) };
  }

  /* the paddle: its outline as half-width at s from root to tip, flattened, crosshatched with scales */
  const paddleHalf = (s) => TAIL_wide / 2 * (s < 0.2 ? 0.45 + 0.55 * smooth(s / 0.2) : Math.sqrt(Math.max(0, 1 - ((s - 0.2) / 0.8) ** 2.6)));

  function tail(mesh, state) {
    /* rolled toward the viewer, flat for the strike */
    const s_ = state.slap_s, flat = s_ === null ? 0 : smooth((s_ - RAISE_s) / STRIKE_s) * (1 - smooth((s_ - 0.9) / 0.6));
    const roll = ROLL * (1 - 0.6 * flat), up = [0, Math.cos(roll), Math.sin(roll)], out = [0, -Math.sin(roll), Math.cos(roll)];
    const spine = (s) => [ROOT_x - TAIL_long * s, tailY(s, state) + paddleHalf(s) * Math.sin(roll), 0];
    const thick = (s) => 0.001 + 0.016 * (1 - s * 0.6);
    /* a point on the tail's upper face, `across` from -1 to 1 */
    const skin = (s, across, lift = 0) => {
      const t = norm(sub(spine(s + 0.03), spine(s - 0.03))), u = norm(sub(up, scale(t, up[1] * t[1] + up[2] * t[2])));
      return add(spine(s), add(scale(u, thick(s) * Math.sqrt(Math.max(0, 1 - across * across)) + lift), scale(cross(t, u), across * paddleHalf(s))));
    };
    C.tube(mesh, Array.from({ length: 13 }, (_, i) => { const s = i / 12; return [...spine(s), thick(s), Math.max(0.002, paddleHalf(s))]; }), 24, { segments: 18, material: 14, up });
    /* the scales: two crossing families of grooves, each a little uneven, and a firm rim */
    for (const way of [-1, 1]) {
      for (let k = -3; k < 10; k++) {
        const run = [];
        for (let i = 0; i <= 10; i++) {
          const across = (i / 5 - 1) * 0.96, s = (k + 0.5) / 9.5 + way * across * 0.17 + 0.012 * (hash(k * 7 + i + way) - 0.5);
          if (s > 0.1 && s < 0.97) run.push(skin(s, across, 0.0025));
        }
        if (run.length > 1) ribbon(mesh, run, 0.0032, 1, 8); /* dark in every theme, or dark themes lose the scales */
      }
    }
    for (const z of [-1, 1]) ribbon(mesh, Array.from({ length: 12 }, (_, i) => skin(0.02 + i / 11 * 0.975, z, 0)), 0.0045);
  }

  /* the body's lower edge and half width at x */
  function hull(x) {
    let i = 1;
    while (i < BODY.length - 1 && BODY[i][0] < x) i++;
    const [a, b] = [BODY[i - 1], BODY[i]], f = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
    return { low: lerp(a[1] - a[2], b[1] - b[2], f), wide: lerp(a[3], b[3], f) };
  }

  /* what shows through the water: calm broken strokes, thinner as they go down, the belly's edge, and the
     webbed hind feet paddling */
  function under(mesh, state) {
    const xs = Array.from({ length: 41 }, (_, i) => -0.5 + i * 0.02);
    [[-0.05, 0.0048], [-0.1, 0.0038], [-0.155, 0.0028]].forEach(([y, half], row) => {
      const inside = xs.filter((x) => hull(x).low < y - 0.015);
      const from = inside[0], wide = inside.at(-1) - from, sway = 0.018 * Math.sin(state.t_s * 1.6 + row * 2);
      for (const [a, b] of row % 2 ? [[0.04, 0.3], [0.38, 0.8], [0.87, 0.97]] : [[0, 0.46], [0.56, 0.74], [0.8, 1]]) {
        ribbon(mesh, [a, (a + b) / 2, b].map((f) => [from + wide * f + sway, y, hull(from + wide * f).wide]), half, -1);
      }
    });
    for (const [a, b] of [[-0.46, -0.24], [-0.17, 0.1], [0.16, 0.27]]) {
      ribbon(mesh, [0, 0.25, 0.5, 0.75, 1].map((f) => { const x = lerp(a, b, f); return [x, hull(x).low, hull(x).wide * 0.5]; }), 0.0036, -1);
    }
    for (const side of [-1, 1]) {
      const k = paddle(state.t_s, side), z = side * 0.19, heel = [-0.33 - 0.09 * k, -0.2 + 0.02 * Math.abs(k), z];
      const lean = -0.7 - 0.5 * k, thin = side > 0 ? 1 : 0.55;
      const toe = (spread) => add(heel, [Math.sin(lean + spread) * 0.11 * thin, -Math.cos(lean + spread) * 0.085 * thin, 0]);
      ribbon(mesh, [[-0.29, -0.14, z], [(heel[0] - 0.29) / 2 + 0.01, -0.175, z], heel], 0.011 * thin, -1);
      for (const spread of [-0.45, 0, 0.45]) ribbon(mesh, [heel, scale(add(heel, toe(spread)), 0.5), toe(spread)], 0.01 * thin, -1);
    }
  }

  /* the surface: the line the animal sits in, loose strokes beyond it, and the rings of a slap */
  function water(mesh, state) {
    const drift = state.t_s * 0.16;
    for (let i = 0; i < 18; i++) {
      const z = -0.26 - 0.26 * hash(i + 0.3), long = 0.05 + 0.13 * hash(i + 0.7);
      const x = 0.62 - ((hash(i) * 1.5 + drift) % 1.5);
      const fade = Math.min(1, (x + 0.88) * 4, (0.62 - x) * 4);
      if (fade > 0.1) ribbon(mesh, [[x + long / 2 * fade, FLOAT_y, z], [x, FLOAT_y, z + 0.004], [x - long / 2 * fade, FLOAT_y, z]], 0.0035);
    }
    /* the water line carried on past nose and tail */
    for (const [a, b, half] of [[0.62, 0.74, 0.0055], [0.77, 0.81, 0.003], [-0.68, -0.54, 0.0055], [-0.87, -0.74, 0.004], [-0.98, -0.92, 0.0025]]) {
      const sway = 0.012 * Math.sin(state.t_s * 2 + a * 9);
      ribbon(mesh, [[a + sway, FLOAT_y, 0.05], [(a + b) / 2 + sway, FLOAT_y, 0.05], [b + sway, FLOAT_y, 0.05]], half);
    }
    for (const [radius, left] of rings(state)) {
      const cx = ROOT_x - TAIL_long * 0.7;
      for (let i = 0; i < 9; i++) {
        ribbon(mesh, Array.from({ length: 5 }, (_, j) => {
          const a = (i + j / 6) / 9 * TAU + radius * 3;
          return [cx + Math.cos(a) * radius, FLOAT_y, Math.sin(a) * radius];
        }), 0.0058 * left);
      }
    }
    /* drops thrown up by the strike */
    const since = state.slap_s === null ? -1 : state.slap_s - RAISE_s - STRIKE_s;
    if (since >= -0.02 && since < 0.45) {
      for (let i = 0; i < 14; i++) {
        const a = hash(i + 2) * TAU, out = 0.05 + 0.2 * hash(i + 5), up = 0.8 + 0.9 * hash(i + 9), q = Math.max(0, since) + 0.04;
        const at = (t) => [ROOT_x - TAIL_long * 0.75 + Math.cos(a) * out * t * 1.6, Math.max(FLOAT_y, up * t - 2.4 * t * t), Math.sin(a) * out * t * 1.6];
        ribbon(mesh, [at(q - 0.03), at(q)], 0.0045);
      }
    }
  }

  /* what stands above the water line; a triangle across it is cut */
  function dry(mesh) {
    const out = C.createMesh(), seen = new Map(), v = mesh.v;
    const put = (key, data) => {
      if (!seen.has(key)) { seen.set(key, out.v.length / 10); out.v.push(...data()); }
      return seen.get(key);
    };
    for (let t = 0; t < mesh.i.length; t += 3) {
      const poly = [];
      for (let k = 0; k < 3; k++) {
        const a = mesh.i[t + k], b = mesh.i[t + (k + 1) % 3], ya = v[a * 10 + 1], yb = v[b * 10 + 1];
        if (ya >= 0) poly.push(put(a, () => v.slice(a * 10, a * 10 + 10)));
        if ((ya >= 0) !== (yb >= 0)) {
          poly.push(put(~(Math.min(a, b) * 1e6 + Math.max(a, b)), () => { /* a cut edge: a number of its own, below zero; strings cost more than the cut */
            const f = ya / (ya - yb), point = Array.from({ length: 10 }, (_, j) => lerp(v[a * 10 + j], v[b * 10 + j], f));
            point[1] = 0; point[9] = v[a * 10 + 9];
            return point;
          }));
        }
      }
      for (let k = 2; k < poly.length; k++) out.i.push(poly[0], poly[k - 1], poly[k]);
    }
    return out;
  }

  /* a fine ink line where the surface cuts the body: the runtime rules none round fur */
  function waterline(mesh) {
    const edges = [], v = mesh.v;
    for (let t = 0; t < mesh.i.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = mesh.i[t + k] * 10, b = mesh.i[t + (k + 1) % 3] * 10;
      if (v[a + 1] === 0 && v[b + 1] === 0 && Math.floor(v[a + 9]) === C.FUR) edges.push([v.slice(a, a + 3), v.slice(b, b + 3)]);
    }
    for (const [a, b] of edges) ribbon(mesh, [[a[0], FLOAT_y, a[2]], [b[0], FLOAT_y, b[2]]], 0.0055);
  }

  function model(mesh, state) {
    const beaver = C.createMesh(), below = C.createMesh();
    const y0 = 0.008 * Math.sin(TAU * state.t_s * PADDLE_Hz / 2);
    coat(beaver, BODY.map(([x, y, h, w]) => [x, y + y0, 0, h, w]), 28, { segments: 26, y0, hair: 0.028, share: 0.3,
      tone: (x, y) => 0.04 + 0.14 * smooth((y - y0 - 0.03) / 0.05) });
    const marks = head(beaver, y0, gape(state.t_s));
    tail(beaver, state);
    const above = dry(beaver);
    waterline(above);
    C.mark(above, marks);
    water(above, state);
    under(below, state);
    C.append(mesh, above);
    return { above, below };
  }

  C.beaver = { SKULL_back, TAIL_long, TAIL_wide, PADDLE_Hz, RAISE_s, STRIKE_s, RINGS_s, STILL, VIEW, paddle, gape, tailY, rings, advance, model };
  if (!C.AtelierCreature) return;

  class CreatureBeaver extends C.AtelierCreature {
    get animal() { return 'Beaver'; }
    get action() { return 'Slap the tail'; }
    get helmetFit() { return { r: 1.35, at: [.15, .05], neck: [-1, -.25], collar: 42, zoom: .94 }; }
    get view() { return VIEW; }

    reset() { this.now = { t_s: 0, slap_s: null }; }
    pose() { this.now = { ...STILL }; }
    get busy() { return this.now.slap_s !== null; }
    step(dt_s, held) { this.now = advance(this.now, dt_s, held); }

    build(mesh) {
      /* half-tone: seen through water */
      return { ghosts: [model(mesh, this.now).below] };
    }

    describe() {
      const s = this.now.slap_s;
      if (s !== null && s <= RAISE_s) return 'Beaver raising its tail to slap the water.';
      if (s !== null && s < SLAP_s) return 'Beaver has slapped the water with its tail, its alarm signal; rings are spreading.';
      return `Beaver afloat, head and back above the water, hind feet paddling in turn${gape(this.now.t_s) > 0.5 ? ', mouth open and incisors showing' : ''}.`;
    }
  }
  C.AtelierCreature.define('creature-beaver', CreatureBeaver);
})();
