/* <cutaway-house label="14 Alder Street" seed="1">
     <ul><li data-room="kitchen" data-state="warn" data-note="extractor failed">Ventilation</li>...</ul>
   </cutaway-house>
   A foursquare house with the near walls and most of the roof cut away. Each of its eight rooms is one named part of a system:
   data-room is attic, bathroom, study, bedroom, kitchen, dining, living or cellar (left out: the next free room, top down),
   data-state is ok (default), off, warn or bad. Load ../../assets/facade.js first.
   el.select(key), el.clear(), el.describe(). Metres; x runs down-left, y down-right, z up; the faces at x=side and y=side are cut away. */
(function (g) {
  const { node, html } = g.structuresFacade;
  const DIMS = {
    side_m: 8.84, pitch: 8 / 12, window_w_m: 0.91, window_h_m: 1.78, dormer_w_m: 2.4, eave_m: 6.3, // cited in the README
    floor_m: 0.7, storeys_m: [2.9, 2.7], overhang_m: 0.6, wall_m: 0.3, slab_m: 0.25, cellar_m: 2.45, lift_m: 3, roof_cut_m: 6, stub_m: 0.9, // design values
  };
  const W = DIMS.side_m, C = W / 2, T = DIMS.wall_m, E = DIMS.eave_m, O = DIMS.overhang_m;
  const RISE = (C + O) * DIMS.pitch, APEX = E + RISE, EARTH_M = 1.8;
  const CHIMNEY = { x0: -0.85, x1: -0.3, y0: 2.2, y1: 3.1, z0: E, z1: APEX + 0.45 };
  const BASE = [DIMS.floor_m - DIMS.cellar_m, DIMS.floor_m, DIMS.floor_m + DIMS.storeys_m[0], E];
  const levelTop = (level) => BASE[level + 1];

  const AT = { left: [C, W, 0, C], right: [0, C, C, W], corner: [C, W, C, W], whole: [0, W, 0, W] };
  const place = (key, label, level, at, anchor_m) => ({ key, label, level, rect: AT[at], at, anchor: [anchor_m[0], anchor_m[1], BASE[level] + anchor_m[2]] });
  // top to bottom as they appear on screen: the label column follows this order
  const PLACES = [
    place('attic', 'attic', 3, 'whole', [5, 7.2, 0.8]),
    place('bathroom', 'bathroom', 2, 'left', [7.9, 2.2, 1]),
    place('study', 'study', 2, 'right', [2.2, 7.9, 0.4]),
    place('bedroom', 'bedroom', 2, 'corner', [7.6, 7.6, 1.2]),
    place('kitchen', 'kitchen', 1, 'left', [7.9, 2.2, 1]),
    place('dining', 'dining room', 1, 'right', [2.2, 7.9, 0.4]),
    place('living', 'living room', 1, 'corner', [7.6, 7.6, 1.2]),
    place('cellar', 'cellar', 0, 'whole', [7.9, 7.9, 0.55]),
  ];
  const WORDS = { ok: 'no issues', off: 'empty', warn: 'needs attention', bad: 'urgent', none: 'no record' };
  const ATTENTION = ['warn', 'bad'];

  /* furniture at true size, metres inside its room; a piece is a few boxes, b(x, y, width, depth, height, z) */
  const b = (x, y, w, d, h, z = 0, more) => ({ x0: x, x1: x + w, y0: y, y1: y + d, z0: z, z1: z + h, ...more });
  const round = (x, y, r, h, z = 0) => b(x - r, y - r, 2 * r, 2 * r, h, z, { sides: 10 });
  const table = (x, y, w, d, h = 0.75) => [...[[0, 0], [w - 0.08, 0], [0, d - 0.08], [w - 0.08, d - 0.08]].map(([i, j]) => b(x + i, y + j, 0.08, 0.08, h - 0.05)), b(x, y, w, d, 0.05, h - 0.05)];
  const chair = (x, y, back) => {
    const seat = [b(x, y, 0.06, 0.06, 0.42), b(x + 0.39, y, 0.06, 0.06, 0.42), b(x, y + 0.39, 0.06, 0.06, 0.42), b(x + 0.39, y + 0.39, 0.06, 0.06, 0.42), b(x, y, 0.45, 0.45, 0.06, 0.42)];
    const at = { '-x': [x, y, 0.06, 0.45], '+x': [x + 0.39, y, 0.06, 0.45], '-y': [x, y, 0.45, 0.06], '+y': [x, y + 0.39, 0.45, 0.06] }[back];
    return [...seat, b(...at, 0.5, 0.48)];
  };
  const FURNITURE = {
    attic: [
      [b(1.2, 7, 1.1, 0.65, 0.5), b(1.2, 7, 1.1, 0.65, 0.14, 0.5)], // trunk
      [b(3, 6.5, 0.7, 0.7, 0.7), b(3.1, 6.6, 0.5, 0.5, 0.5, 0.7), b(3.8, 6.9, 0.6, 0.6, 0.6)], // crates
      chair(6.2, 6.8, '-y'),
      [b(7.3, 6.3, 0.12, 1.4, 1.5), b(7.42, 6.4, 0.06, 1.2, 1.3, 0.1)], // a framed picture, stood on edge
    ],
    bathroom: [
      [b(2.2, 0.15, 2.05, 0.8, 0.55, 0, { rim: true })], // bath
      [b(3.55, 1.7, 0.7, 0.45, 0.4), b(4.02, 1.7, 0.23, 0.45, 0.42, 0.4)], // toilet
      [round(3.8, 3.2, 0.12, 0.8), b(3.55, 2.9, 0.5, 0.6, 0.14, 0.8, { rim: true })], // basin on its pedestal
    ],
    study: [
      [...table(0.7, 2.4, 0.7, 1.5), b(0.85, 2.9, 0.3, 0.4, 0.04, 0.75)], // desk and book
      chair(1.6, 2.9, '+x'),
      [b(0.05, 3.9, 1.2, 0.35, 1.95, 0, { shelves: 5 })], // bookcase
    ],
    bedroom: [
      [b(1.2, 2, 2.1, 1.6, 0.45), b(1.2, 2, 0.1, 1.6, 0.65, 0.45), b(1.4, 2.15, 0.45, 0.6, 0.14, 0.45), b(1.4, 2.85, 0.45, 0.6, 0.14, 0.45), b(2.2, 2, 1.1, 1.6, 0.08, 0.45)], // bed
      [b(1.2, 3.75, 0.45, 0.45, 0.55)], // night table
      [b(3.45, 0.2, 0.65, 1.3, 1.85, 0, { doors: true })], // wardrobe
    ],
    kitchen: [
      [b(2.1, 0.1, 2.2, 0.6, 0.9, 0, { doors: true }), b(2.9, 0.18, 0.55, 0.42, 0.04, 0.9, { rim: true }), round(3.17, 0.18, 0.03, 0.3, 0.94)], // sink counter
      [b(3.65, 0.95, 0.65, 0.75, 0.9, 0, { doors: true }), round(3.82, 1.13, 0.11, 0.03, 0.9), round(4.13, 1.5, 0.11, 0.03, 0.9), b(3.65, 0.95, 0.08, 0.75, 0.3, 0.9)], // range
      [b(3.55, 2.1, 0.72, 0.7, 1.8, 0, { doors: true })], // refrigerator
      table(2.3, 2.6, 0.8, 0.8),
    ],
    dining: [
      table(1.4, 2.4, 1.6, 0.95),
      [...chair(1.6, 1.85, '-y'), ...chair(2.4, 1.85, '-y')],
      [...chair(1.6, 3.5, '+y'), ...chair(2.4, 3.5, '+y')],
      [b(0.1, 2.3, 0.5, 1.6, 0.95, 0, { doors: true })], // sideboard
    ],
    living: [
      [b(0.5, 1.6, 0.9, 2.2, 0.42), b(0.5, 1.6, 0.25, 2.2, 0.48, 0.42), b(0.75, 1.6, 0.65, 0.2, 0.22, 0.42), b(0.75, 3.6, 0.65, 0.2, 0.22, 0.42)], // sofa
      table(2, 2.2, 0.6, 1.1, 0.45),
      [b(2.3, 0.4, 0.9, 0.9, 0.4), b(2.3, 0.4, 0.9, 0.25, 0.55, 0.4), b(2.3, 0.65, 0.2, 0.65, 0.22, 0.4)], // armchair
      [round(3.7, 1.1, 0.18, 0.04), round(3.7, 1.1, 0.03, 1.5, 0.04), round(3.7, 1.1, 0.25, 0.3, 1.45)], // floor lamp
    ],
    cellar: [
      [round(3.6, 7.7, 0.32, 1.5), round(3.6, 7.7, 0.08, 0.4, 1.5)], // water heater
      [b(5, 7.4, 0.9, 0.9, 1.25, 0, { doors: true }), b(5.25, 7.65, 0.4, 0.4, 0.6, 1.25), b(3.9, 7.7, 1.35, 0.3, 0.25, 1.6)], // furnace and duct
      [b(7.7, 5.7, 0.65, 0.65, 0.85, 0, { porthole: true })], // washer
      [b(7.9, 2.4, 0.5, 2.4, 1.6, 0, { shelves: 4 })], // shelving
    ],
  };

  /* true isometric: each axis is drawn at the same length, 120 degrees apart */
  const COS30 = Math.sqrt(3) / 2;
  const project = ([x, y, z]) => [(y - x) * COS30, z - (x + y) / 2];
  const liftOf = (layer, level) => (level != null && layer > level ? DIMS.lift_m : 0);

  function assign(records) {
    if (records.length > PLACES.length) throw new RangeError(`cutaway-house: ${records.length} records, but the house has ${PLACES.length} rooms`);
    const taken = new Map();
    const rooms = records.map((r, i) => {
      const state = r.state || 'ok';
      if (!r.name) throw new TypeError(`cutaway-house: record ${i + 1} has no name`);
      if (state === 'none' || !Object.hasOwn(WORDS, state)) throw new TypeError(`cutaway-house: "${r.name}" has data-state="${state}"; use ok, off, warn or bad`);
      if (r.place != null) {
        if (!PLACES.some((p) => p.key === r.place)) throw new TypeError(`cutaway-house: "${r.name}" has data-room="${r.place}"; use ${PLACES.map((p) => p.key).join(', ')}`);
        if (taken.has(r.place)) throw new TypeError(`cutaway-house: two records name the ${r.place}`);
        taken.set(r.place, { name: r.name, note: r.note, state });
      }
      return { name: r.name, note: r.note, state, place: r.place };
    });
    const free = PLACES.filter((p) => !taken.has(p.key));
    rooms.filter((r) => r.place == null).forEach(({ name, note, state }, i) => taken.set(free[i].key, { name, note, state }));
    return PLACES.map((p) => ({ key: p.key, label: p.label, state: 'none', ...taken.get(p.key) }));
  }

  const nameOf = (r) => `${r.name} (${r.label}), ${WORDS[r.state]}${r.note ? `, ${r.note}` : ''}`;
  const countOf = (rooms) => {
    const used = rooms.filter((r) => r.state !== 'none'), n = used.filter((r) => ATTENTION.includes(r.state)).length;
    return `${n} of ${used.length} need${n === 1 ? 's' : ''} attention`;
  };
  function describe(rooms, label) {
    const marked = rooms.filter((r) => ATTENTION.includes(r.state)).map(nameOf), spare = rooms.filter((r) => r.state === 'none').map((r) => r.label);
    return `${label}: a house cut open, one part to a room. ${countOf(rooms)}${marked.length ? `: ${marked.join('; ')}` : ''}.`
      + (spare.length ? ` No record: ${spare.join(', ')}.` : '');
  }

  function spread(ys, gap, min, max) {
    const out = [...ys], above = (i) => gap[i] ?? gap; // one distance, or one per label
    for (let i = 0; i < out.length; i++) out[i] = Math.max(out[i], i ? out[i - 1] + above(i) : min);
    for (let i = out.length - 1; i >= 0; i--) out[i] = Math.min(out[i], i < out.length - 1 ? out[i + 1] - above(i + 1) : max);
    return out;
  }
  /* level from the room to a shared knee, then across to the label. Anchors and labels keep one order, so no two cross */
  const leaders = (anchors, ys, knee_x, label_x) => anchors.map(([x, y], i) => [[x, y], [knee_x, y], [label_x, ys[i]]]);

  /* boxes that do not intersect, sorted so that whatever is farther or lower comes first */
  function paintOrder(boxes) {
    const beyond = (a, q) => a.x1 <= q.x0 + 1e-6 || a.y1 <= q.y0 + 1e-6 || a.z1 <= q.z0 + 1e-6;
    const left = [...boxes], out = [];
    while (left.length) {
      // of those with nothing left behind them, the farthest
      let i = -1;
      left.forEach((q, k) => { if (left.every((a) => a === q || !beyond(a, q) || beyond(q, a)) && (i < 0 || q.x0 + q.y0 + q.z0 < left[i].x0 + left[i].y0 + left[i].z0)) i = k; });
      if (i < 0) i = 0; // a cycle: boxes that miss each other on screen
      out.push(...left.splice(i, 1));
    }
    return out;
  }

  /* everything to draw, in painter order: { cls, pts, layer, room?, closed } in metres */
  function scene(rooms, seed) {
    const { hatch, random } = g.structuresFacade;
    const marks = [];
    let layer = 0, room;
    const add = (cls, pts, closed = true) => marks.push({ cls, pts, closed, layer, room });
    const lines = (cls, list) => { for (const pts of list) add(cls, pts, false); };
    // flat rectangles on the three planes, and hatching on them
    const X = (x, y0, y1, z0, z1) => [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]];
    const Y = (y, x0, x1, z0, z1) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
    const Z = (z, x0, x1, y0, y1) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    const onX = (x, y, z, w, h, angle, gap) => hatch(y, z, w, h, angle, gap).map((s) => s.map(([p, q]) => [x, p, q]));
    const onY = (y, x, z, w, h, angle, gap) => hatch(x, z, w, h, angle, gap).map((s) => s.map(([p, q]) => [p, y, q]));
    const state = (key) => rooms.find((r) => r.key === key).state;

    const earth = () => {
      const floor = BASE[0] - DIMS.slab_m, deep = floor - 0.7, D = EARTH_M;
      add('lawn', [[-D, -D, 0], [W, -D, 0], [W, -T, 0], [-T, -T, 0], [-T, W, 0], [-D, W, 0]]);
      for (let i = 0; i < 90; i++) {
        const long = random(seed, 1, i) * (W + D) - D, short = -D + random(seed, 2, i) * (D - T - 0.1);
        const [x, y] = i % 2 ? [long, short] : [short, long];
        add('grass', [[x, y, 0], [x - 0.09, y - 0.09, 0.14]], false);
      }
      for (const flip of [false, true]) {
        const P = (y, z) => (flip ? [y, W, z] : [W, y, z]);
        add('earth', [P(-D, 0), P(-T, 0), P(-T, floor), P(W, floor), P(W, deep), P(-D, deep)]);
        for (let i = 0; i < 260; i++) {
          const beside = i < 120, y = beside ? -D + random(seed, 3, i, +flip) * (D - T) : -D + random(seed, 3, i, +flip) * (W + D);
          const z = beside ? deep + random(seed, 4, i, +flip) * -deep : deep + random(seed, 4, i, +flip) * (floor - deep);
          add('stipple', [P(y, z), P(y, z)], false);
        }
        lines('ground', [[P(-D, 0), P(-T, 0)]]);
      }
    };

    const wall = (z0, z1, low) => {
      // the two far walls, their cut tops and ends; the face at x=0 is turned from the sun
      add('wall', Y(0, 0, W, z0, z1));
      add('wall', X(0, 0, W, z0, z1));
      lines('shade', onX(0, 0.05, z0 + 0.05, W - 0.1, z1 - z0 - 0.1, 90, low ? 0.22 : 0.3));
      add('cut', [[-T, -T, z1], [W, -T, z1], [W, 0, z1], [0, 0, z1], [0, W, z1], [-T, W, z1]]);
      add('cut', X(W, -T, 0, z0, z1));
      add('cut', Y(W, -T, 0, z0, z1));
    };

    /* a window on a far wall, carrying its room's state in the same marks as slab-block */
    const window_ = (onFront, at, z0, mark) => {
      const w = DIMS.window_w_m, h = DIMS.window_h_m, sill = z0 + 0.6;
      const P = onFront ? (u, z) => [at + u, 0, z] : (u, z) => [0, at + u, z];
      const rect = (cls, u0, u1, z_0, z_1) => add(cls, [P(u0, z_0), P(u1, z_0), P(u1, z_1), P(u0, z_1)]);
      rect('frame', -0.1, w + 0.1, sill - 0.1, sill + h + 0.1);
      rect('glass', 0, w, sill, sill + h);
      lines('detail', [[P(0, sill + h / 2), P(w, sill + h / 2)], ...[0.25, 0.5, 0.75].map((t) => [P(w * t, sill + h / 2), P(w * t, sill + h)])]);
      // recess shade under the head and down the jamb on the right, the sun side
      const jamb = onFront ? 0 : w - 0.14;
      lines('shade', [0.06, 0.12].map((d) => [P(0, sill + h - d), P(w, sill + h - d)]));
      lines('shade', [0.03, 0.08, 0.13].map((d) => [P(jamb + d, sill), P(jamb + d, sill + h)]));
      lines('sill', [[P(-0.15, sill - 0.1), P(w + 0.15, sill - 0.1)]]);
      if (mark === 'off') lines('louvre', Array.from({ length: 5 }, (_, i) => [P((w * (i + 0.5)) / 5, sill), P((w * (i + 0.5)) / 5, sill + h)]));
      if (mark === 'warn') rect('solid', 0, w, sill + h * 0.45, sill + h);
      if (mark === 'bad') { rect('solid', 0, w, sill, sill + h); lines('board', [[P(0.1, sill + 0.1), P(w - 0.1, sill + h - 0.1)], [P(0.1, sill + h - 0.1), P(w - 0.1, sill + 0.1)]]); }
    };

    /* one room's floor, with the mark for its state, and the cut edge below it */
    const floor = (p, z) => {
      const [x0, x1, y0, y1] = p.rect, s = state(p.key);
      room = p.key;
      add('floor', Z(z, x0, x1, y0, y1));
      if (s === 'off') { // bare boards: uneven widths, end joints that never line up
        let last = [];
        for (let i = 0, y = y0; y < y1 - 1e-6 && i < 80; i++) {
          const next = Math.min(y1, y + 0.16 + random(seed, 9, i) * 0.2), joints = [];
          if (i) lines('seam', [[[x0, y, z], [x1, y, z]]]);
          for (let j = 0, x = x0 + 0.4 + random(seed, 10, i) * 2.4; j < 8; j++, x += 2.2 + random(seed, 11, i, j) * 1.6) {
            const near = last.find((v) => Math.abs(v - x) < 0.55);
            if (near !== undefined) x = near + 0.8;
            if (x > x1 - 0.2) break;
            joints.push(x);
          }
          lines('seam', joints.map((x) => [[x, y, z], [x, next, z]]));
          [last, y] = [joints, next];
        }
      }
      // the floor above hides the far half of most rooms, so the marks are laid out from the cut edges
      const bands = (from, to) => Array.from({ length: Math.floor((to - from + 0.4) / 0.8) }, (_, i) => [to - 0.4 - 0.8 * i, to - 0.8 * i]);
      const u0 = x1 === W ? Math.max(x0, x1 - 2.8) : x0, t0 = y1 === W ? Math.max(y0, y1 - 2.8) : y0;
      if (s === 'warn') for (const [a, c] of bands(u0, x1)) add('solid', Z(z, a, c, t0, y1));
      if (s === 'bad') { // cross-hatched and framed: heavy, but never a slab of solid ink
        for (const angle of [45, 135]) lines('hatch', hatch(x0, y0, x1 - x0, y1 - y0, angle, 0.34).map((pts) => pts.map(([x, y]) => [x, y, z])));
        add('alarm', Z(z, x0 + 0.1, x1 - 0.1, y0 + 0.1, y1 - 0.1));
      }
      if (s === 'none') add('blank', Z(z, x0 + 0.2, x1 - 0.2, y0 + 0.2, y1 - 0.2));
      add('ring', Z(z, x0 + 0.08, x1 - 0.08, y0 + 0.08, y1 - 0.08));
      const base = z - DIMS.slab_m;
      // the cut edge carries the mark too: solid for urgent, broken for needs attention
      if (x1 === W) { add(s === 'bad' ? 'solid' : 'cut', X(W, y0, y1, base, z)); if (s === 'warn') for (const [a, c] of bands(y0, y1)) add('solid', X(W, a, c, base, z)); }
      if (y1 === W) { add(s === 'bad' ? 'solid' : 'cut', Y(W, x0, x1, base, z)); if (s === 'warn') for (const [a, c] of bands(x0, x1)) add('solid', Y(W, a, c, base, z)); }
      room = undefined;
    };

    const prism = (q) => {
      const n = q.sides ?? 4, cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2;
      const ring = q.sides ? Array.from({ length: n }, (_, i) => [cx + ((q.x1 - q.x0) / 2) * Math.cos((2 * Math.PI * i) / n), cy + ((q.y1 - q.y0) / 2) * Math.sin((2 * Math.PI * i) / n)])
        : [[q.x0, q.y0], [q.x1, q.y0], [q.x1, q.y1], [q.x0, q.y1]];
      ring.forEach(([ax, ay], i) => {
        const [bx, by] = ring[(i + 1) % n], nx = by - ay, ny = ax - bx;
        if (nx + ny <= 1e-9) return;
        add('thing', [[ax, ay, q.z0], [bx, by, q.z0], [bx, by, q.z1], [ax, ay, q.z1]]);
        // faces turned to the left are away from the sun: stroke them upright
        if (nx > ny) lines('shade', [0.2, 0.4, 0.6, 0.8].map((t) => [[ax + (bx - ax) * t, ay + (by - ay) * t, q.z0], [ax + (bx - ax) * t, ay + (by - ay) * t, q.z1]]));
      });
      add('thing', ring.map(([x, y]) => [x, y, q.z1]));
      if (q.rim) add('line', Z(q.z1, q.x0 + 0.08, q.x1 - 0.08, q.y0 + 0.08, q.y1 - 0.08));
      if (q.doors) lines('line', [[[q.x1, cy, q.z0 + 0.05], [q.x1, cy, q.z1 - 0.05]], [[q.x1, q.y0, q.z1 - 0.15], [q.x1, q.y1, q.z1 - 0.15]], [[cx, q.y1, q.z0 + 0.05], [cx, q.y1, q.z1 - 0.05]]]);
      if (q.shelves) for (let k = 1; k < q.shelves; k++) {
        const z = q.z0 + ((q.z1 - q.z0) * k) / q.shelves, [from, to] = [q.y1 - q.y0 > q.x1 - q.x0 ? q.y0 : q.x0, q.y1 - q.y0 > q.x1 - q.x0 ? q.y1 : q.x1];
        const P = q.y1 - q.y0 > q.x1 - q.x0 ? (t, at) => [q.x1, t, at] : (t, at) => [t, q.y1, at];
        add('line', [P(from, z), P(to, z)], false);
        for (let t = from + 0.1, i = 0; t < to - 0.1 && i < 30; i++, t += 0.09 + random(seed, 5, k, i) * 0.09) add('line', [P(t, z), P(t, z + 0.16 + random(seed, 6, k, i) * 0.14)], false);
      }
      if (q.porthole) add('line', Array.from({ length: 12 }, (_, i) => [q.x1, cy + 0.2 * Math.cos((Math.PI * i) / 6), 0.4 + q.z0 + 0.2 * Math.sin((Math.PI * i) / 6)]));
    };

    /* a level's partition stubs, stair and furniture, sorted together */
    const contents = (level) => {
      const z0 = BASE[level], boxes = [];
      const put = (q, dx, dy, key) => boxes.push({ ...q, x0: q.x0 + dx, x1: q.x1 + dx, y0: q.y0 + dy, y1: q.y1 + dy, z0: q.z0 + z0, z1: q.z1 + z0, key });
      for (const p of PLACES) {
        if (p.level !== level || ['none', 'off'].includes(state(p.key))) continue;
        for (const piece of FURNITURE[p.key]) for (const q of piece) put(q, p.rect[0], p.rect[2], p.key);
      }
      if (level === 1 || level === 2) {
        const t = 0.14, stub = DIMS.stub_m;
        for (const q of [b(C, C, t, C, stub), b(C + t, C, C - t, t, stub), b(C, 0, t, C - 1.2, stub), b(0, C, C - 1.2, t, stub)]) put({ ...q, stub: true }, 0, 0);
      }
      if (level < 3) { // the stair, in the back corner, under the floor above
        const rise = levelTop(level) - z0, n = 11;
        for (let i = 0; i < n; i++) put(b(0.15, 3.9 - (i + 1) * 0.3, 1, 0.3, (rise * (i + 1)) / n - 0.02), 0, 0);
      }
      for (const q of paintOrder(boxes)) {
        room = q.key;
        if (q.stub) { for (const pts of [X(q.x1, q.y0, q.y1, q.z0, q.z1), Y(q.y1, q.x0, q.x1, q.z0, q.z1)]) add('wall', pts); add('cut', Z(q.z1, q.x0, q.x1, q.y0, q.y1)); } else prism(q);
        room = undefined;
      }
    };

    earth();
    for (layer = 0; layer < 3; layer++) {
      const z0 = BASE[layer], z1 = levelTop(layer) - DIMS.slab_m;
      add('wall', Z(z0, -T, W, -T, W));
      for (const p of PLACES) if (p.level === layer) floor(p, z0);
      wall(z0, z1, layer === 0);
      if (layer) {
        const by = (at) => PLACES.find((p) => p.level === layer && p.at === at).key;
        for (const [front, at, key] of [[true, 7.7, by('left')], [true, 2.4, null], [false, 7.7, by('right')], [false, 2.4, null]]) {
          room = key ?? undefined;
          window_(front, at, z0, key ? state(key) : 'ok');
          room = undefined;
        }
      }
      contents(layer);
    }

    layer = 3;
    add('wall', Z(E, -T, W, -T, W));
    floor(PLACES[0], E);
    contents(3);

    layer = 4;
    const cut = DIMS.roof_cut_m, apex = [C, C, APEX];
    const clip = (pts) => pts.flatMap((p, i) => {
      const q = pts[(i + 1) % pts.length], out = p[1] <= cut ? [p] : [];
      if (p[1] <= cut !== q[1] <= cut) out.push(p.map((v, k) => v + ((q[k] - v) * (cut - p[1])) / (q[1] - p[1])));
      return out;
    });
    const A = [-O, -O, E], B = [W + O, -O, E], Cn = [W + O, W + O, E], D = [-O, W + O, E];
    const lerp = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
    // shingle courses: close on the slope turned from the sun, open on the lit one
    for (const [p, q, courses, joints] of [[A, B, 9, 0], [D, A, 14, 0], [B, Cn, 15, 1], [Cn, D, 9, 1]]) {
      add('roof', clip([p, q, apex]));
      for (let i = 1; i < courses; i++) {
        let [a, z] = [lerp(p, apex, i / courses), lerp(q, apex, i / courses)];
        if (a[1] > z[1]) [a, z] = [z, a];
        if (a[1] >= cut) continue;
        if (z[1] > cut) z = lerp(a, z, (cut - a[1]) / (z[1] - a[1]));
        add('course', [a, z], false);
        if (!joints) continue;
        const up = 1 / courses, len = Math.hypot(z[0] - a[0], z[1] - a[1]);
        for (let j = 0, s = 0.2 + random(seed, 7, i) * 0.6; s < len - 0.1 && j < 30; j++, s += 0.55 + random(seed, 8, i, j) * 0.4) {
          const foot = lerp(a, z, s / len);
          add('course', [foot, lerp(foot, apex, up * 0.8 / (1 - i / courses))], false);
        }
      }
    }
    // the dormer on the left slope
    const roofZ = (x) => E + (RISE * (W + O - x)) / (C + O), roofX = (z) => W + O - ((z - E) * (C + O)) / RISE;
    const xf = W - 0.2, y0 = C - DIMS.dormer_w_m / 2, y1 = C + DIMS.dormer_w_m / 2, foot = roofZ(xf), head = foot + 1.05, peak = head + 0.55;
    add('wall', [[xf, y0, foot], [xf, y0, head], [roofX(head), y0, head]]);
    add('wall', [[xf, y1, foot], [xf, y1, head], [roofX(head), y1, head]]);
    add('roof', [[xf + 0.2, y0 - 0.15, head], [xf + 0.2, C, peak], [roofX(peak), C, peak], [roofX(head), y0 - 0.15, head]]);
    add('roof', [[xf + 0.2, y1 + 0.15, head], [xf + 0.2, C, peak], [roofX(peak), C, peak], [roofX(head), y1 + 0.15, head]]);
    add('wall', [[xf, y0, foot], [xf, y1, foot], [xf, y1, head], [xf, C, peak - 0.07], [xf, y0, head]]);
    for (let i = 0; i < 3; i++) {
      // small lights, left open: solid ink is the mark for an urgent room
      const a = y0 + 0.25 + i * 0.67;
      add('glass', X(xf, a, a + 0.55, foot + 0.2, head - 0.15));
      add('detail', [[xf, a + 0.275, foot + 0.2], [xf, a + 0.275, head - 0.15]], false);
    }
    // the roof's cut edge: rafters and ridge in section
    const d = W + O - cut, h = (RISE * d) / (C + O), at = (x, z) => [x, cut, z];
    add('cut', [at(W + O, E), at(W + O - d, E + h), at(-O + d, E + h), at(-O, E), at(-O + 0.45, E), at(-O + d, E + h - 0.28), at(W + O - d, E + h - 0.28), at(W + O - 0.45, E)]);
    lines('profile', [[A, [-O, cut, E]], [A, B], [B, [W + O, cut, E]]]);
    const { x0: cx0, x1: cx1, y0: cy0, y1: cy1, z1: ctop } = CHIMNEY;
    add('wall', X(cx1, cy0, cy1, E, ctop));
    add('wall', Y(cy1, cx0, cx1, E, ctop));
    lines('detail', [...onX(cx1, cy0, E, cy1 - cy0, ctop - E, 0, 0.22), ...onY(cy1, cx0, E, cx1 - cx0, ctop - E, 0, 0.22)]);
    add('cut', Z(ctop + 0.18, cx0 - 0.08, cx1 + 0.08, cy0 - 0.08, cy1 + 0.08));
    add('cut', X(cx1 + 0.08, cy0 - 0.08, cy1 + 0.08, ctop, ctop + 0.18));
    add('cut', Y(cy1 + 0.08, cx0 - 0.08, cx1 + 0.08, ctop, ctop + 0.18));
    return marks;
  }

  g.cutawayHouse = { DIMS, CHIMNEY, PLACES, FURNITURE, WORDS, project, assign, describe, liftOf, levelTop, spread, leaders, paintOrder, scene };
  if (!g.customElements) return;

  const HEIGHT_PX_MAX = 760, COLUMN_PX = 250, WIDE_PX = 640, THUMB_PX = 200, LABEL_GAP_PX = 58;
  const path = (cls, d, parent) => node('path', { class: `cutaway-house__${cls}`, d }, parent);

  /* a sash window 16 by 20, marked as slab-block marks a flat */
  function swatch(state) {
    const svg = node('svg', { class: 'cutaway-house__swatch', width: 18, height: 22, viewBox: '0 0 18 22', 'aria-hidden': 'true' });
    if (state === 'none') { path('blank', 'M1 1H17V21H1Z', svg); return svg; }
    path('glass', 'M1 1H17V21H1Z', svg);
    if (state === 'ok') path('detail', 'M1 11H17M9 1V11', svg);
    if (state === 'off') path('louvre', 'M3.5 1V21M6.5 1V21M9 1V21M11.5 1V21M14.5 1V21', svg);
    if (state === 'warn') { path('solid', 'M1 1H17V11H1Z', svg); path('detail', 'M9 11V16', svg); }
    if (state === 'bad') { path('solid', 'M1 1H17V21H1Z', svg); path('board', 'M3 3L15 19M15 3L3 19', svg); }
    return svg;
  }

  /* small sizes get a flat section of the same house, five shapes that still read at 64 px */
  function thumb(svg, rooms) {
    svg.setAttribute('viewBox', '0 0 100 100');
    const box = (key, x, y, w, h) => {
      const s = rooms.find((r) => r.key === key).state;
      path(ATTENTION.includes(s) ? 'solid' : s === 'none' ? 'blank' : 'glass', `M${x} ${y}h${w}v${h}h${-w}Z`, svg);
      if (s === 'warn') path('board', `M${x + 3} ${y + h / 2}h${w - 6}`, svg);
      if (s === 'bad') path('board', `M${x + 3} ${y + 3}l${w - 6} ${h - 6}m0 ${6 - h}l${6 - w} ${h - 6}`, svg);
    };
    path('solid', 'M70 12h10v24h-10Z', svg);
    path('roof', 'M4 40L34 10H66L96 40Z', svg);
    box('attic', 40, 20, 20, 16);
    path('wall', 'M12 40H88V82H12Z', svg);
    ['bathroom', 'bedroom', 'study'].forEach((key, i) => box(key, 17 + i * 23, 45, 20, 14));
    ['kitchen', 'living', 'dining'].forEach((key, i) => box(key, 17 + i * 23, 64, 20, 14));
    box('cellar', 30, 85, 40, 11);
    path('ground', 'M0 82H30M70 82H100', svg);
  }

  class CutawayHouse extends HTMLElement {
    static observedAttributes = ['label', 'seed'];

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.drawing) this.build();
      this.mo = new MutationObserver((list) => {
        // the element draws no <ul> of its own, so every direct-child one is the page's data
        const childOf = (n) => { while (n && n.parentNode !== this) n = n.parentNode; return n; };
        if (list.some((m) => (m.target === this ? [...m.addedNodes, ...m.removedNodes].some((n) => n.nodeName === 'UL') : childOf(m.target)?.nodeName === 'UL'))) this.update();
      });
      this.mo.observe(this, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-room', 'data-state', 'data-note'], characterData: true });
      // labels can grow after the drawing, as when a web font arrives
      this.ro = new ResizeObserver(() => {
        if (!this.rooms) return;
        if (this.drawing.clientWidth !== this.width_px) this.render();
        else if (this.leaderPaths && String(this.gaps()) !== this.spaced) requestAnimationFrame(() => this.render());
      });
      this.abort = new AbortController();
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.paint(), { signal: this.abort.signal });
      this.update();
    }

    disconnectedCallback() { this.mo?.disconnect(); this.ro?.disconnect(); this.abort?.abort(); cancelAnimationFrame(this.raf); }

    attributeChangedCallback() { if (this.drawing) this.update(); }

    build() {
      const head = html('div', { className: 'cutaway-house__head' });
      this.heading = html('span', { className: 'cutaway-house__title' }, head);
      this.count = html('span', { className: 'cutaway-house__count' }, head);
      this.count.setAttribute('role', 'status');
      this.drawing = html('div', { className: 'cutaway-house__drawing' });
      this.svg = node('svg', {}, this.drawing);
      this.list = html('ol', { className: 'cutaway-house__labels' }, this.drawing);
      this.append(head, this.drawing);
      this.list.addEventListener('click', (e) => { const btn = e.target.closest('button'); if (btn) this.toggle(btn.dataset.room); });
      this.svg.addEventListener('click', (e) => { const key = e.target.closest('[data-room]')?.dataset.room; if (key) this.toggle(key); });
      this.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.clear(); });
      const keyOf = (e) => e.target.closest?.('[data-room]')?.dataset.room;
      this.drawing.addEventListener('pointerover', (e) => { this.hovered = keyOf(e); this.peek(); });
      this.drawing.addEventListener('pointerleave', () => { this.hovered = undefined; this.peek(); });
      this.list.addEventListener('focusin', (e) => { this.focused = keyOf(e); this.peek(); });
      this.list.addEventListener('focusout', () => { this.focused = undefined; this.peek(); });
    }

    read() {
      return [...this.querySelectorAll(':scope > ul > li')].map((li) => ({ name: li.textContent.trim(), place: li.dataset.room, state: li.dataset.state, note: li.dataset.note }));
    }

    update() {
      this.label = this.getAttribute('label') || 'House';
      this.heading.textContent = this.label;
      // the buttons are rebuilt below: note which record has focus
      const button = this.getRootNode().activeElement;
      const held = this.list.contains(button) ? this.rooms.find((r) => r.key === button.dataset.room) : null;
      try {
        this.rooms = assign(this.read());
      } catch (error) {
        // said on the page too: a house that quietly dropped a record would read as all clear
        this.rooms = null;
        this.toggleAttribute('data-error', true);
        this.count.textContent = error.message.replace(/^cutaway-house:\s*/, '');
        this.svg.replaceChildren();
        this.list.replaceChildren();
        throw error;
      }
      this.removeAttribute('data-error');
      this.toggleAttribute('data-ready', true);
      this.count.textContent = countOf(this.rooms);
      this.list.replaceChildren(...this.rooms.map((r, i) => {
        const li = html('li', {}), btn = html('button', { type: 'button' }, li);
        btn.dataset.room = r.key;
        btn.dataset.state = r.state;
        html('span', { className: 'cutaway-house__num', textContent: i + 1 }, btn);
        btn.append(swatch(r.state));
        const words = html('span', { className: 'cutaway-house__words' }, btn);
        html('span', { className: 'cutaway-house__name', textContent: r.name ?? 'No record' }, words);
        html('span', { className: 'cutaway-house__meta', textContent: `${r.label}${r.state === 'none' ? '' : ` · ${WORDS[r.state]}`}${r.note ? ` · ${r.note}` : ''}` }, words);
        return li;
      }));
      this.ro.disconnect();
      for (const el of [this.drawing, ...this.list.children]) this.ro.observe(el);
      this.selected ??= null;
      this.render();
      if (held) {
        // a record without data-room can change rooms, so follow its name
        const same = (r) => held.name && r.name === held.name;
        const to = this.rooms.find((r) => r.key === held.key && same(r)) ?? this.rooms.find(same) ?? held;
        this.list.querySelector(`button[data-room="${to.key}"]`).focus({ preventScroll: true });
      }
    }

    describe() { return this.rooms ? describe(this.rooms, this.label) : `${this.label}: ${this.count.textContent}`; }

    select(key) {
      if (!PLACES.some((p) => p.key === key)) throw new RangeError(`cutaway-house: no room "${key}"`);
      this.selected = key;
      this.paint();
    }

    clear() { this.selected = null; this.paint(); }

    toggle(key) { if (this.selected === key) this.clear(); else this.select(key); }

    /* the least distance from each label's middle to the one above: more only where a long note needs it */
    gaps() {
      const h = [...this.list.children].map((li) => li.offsetHeight);
      return h.map((v, i) => Math.max(LABEL_GAP_PX, ((h[i - 1] ?? v) + v) / 2));
    }

    render() {
      const width = (this.width_px = this.drawing.clientWidth);
      if (!width || !this.rooms) return;
      cancelAnimationFrame(this.raf);
      const svg = this.svg, small = width < THUMB_PX, wide = width >= WIDE_PX;
      svg.replaceChildren();
      this.drawing.classList.toggle('cutaway-house__drawing--wide', wide);
      this.list.hidden = small;
      this.layers = null;
      if (small) {
        svg.setAttribute('width', width);
        svg.setAttribute('height', width);
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', this.describe());
        svg.setAttribute('class', 'cutaway-house__thumb');
        thumb(svg, this.rooms);
        return;
      }
      for (const name of ['role', 'aria-label', 'class', 'viewBox']) svg.removeAttribute(name);
      svg.setAttribute('aria-hidden', 'true');
      const marks = scene(this.rooms, Number(this.getAttribute('seed') ?? 1));
      let u0 = 0, u1 = 0, v0 = 0, v1 = 0;
      for (const m of marks) for (const p of m.pts) {
        const [u, v] = project(p);
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v + (m.layer === 4 ? DIMS.lift_m : 0));
      }
      const room_px = width - (wide ? COLUMN_PX : 0) - 8;
      const s = Math.min(room_px / (u1 - u0), HEIGHT_PX_MAX / (v1 - v0));
      const ox = (room_px - (u1 - u0) * s) / 2 + 4 - u0 * s, height = Math.ceil((v1 - v0) * s) + 4;
      const xy = (p) => { const [u, v] = project(p); return [ox + u * s, 2 + (v1 - v) * s]; };
      this.scale_px = s;
      svg.style.setProperty('--cutaway-house-px-per-m', s.toFixed(2));
      svg.setAttribute('width', width);
      svg.setAttribute('height', height);
      this.layers = [0, 1, 2, 3, 4].map((i) => node('g', { class: 'cutaway-house__layer', 'data-layer': i }, svg));
      let group, key, on;
      for (const m of marks) {
        if (m.layer !== on || m.room !== key) {
          [on, key] = [m.layer, m.room];
          group = key ? node('g', { class: 'cutaway-house__room', 'data-room': key }, this.layers[on]) : this.layers[on];
        }
        const el = path(m.cls, `M${m.pts.map((p) => xy(p).map((n) => n.toFixed(1)).join(' ')).join('L')}${m.closed ? 'Z' : ''}`, group);
        if (m.cls === 'floor') el.dataset.room = key;
      }

      this.anchors = PLACES.map((p) => xy(p.anchor));
      let ys = [], column_px = height;
      if (wide) {
        const gaps = this.gaps(), lis = [...this.list.children];
        this.spaced = String(gaps);
        // rounded down, so a label a pixel over its slot moves no label but the one it would cover
        const [top, foot] = [lis[0], lis.at(-1)].map((li) => Math.floor(Math.max(LABEL_GAP_PX, li.offsetHeight) / 2));
        // tall labels can need more than the house's height: the drawing grows under them
        if (gaps.some((g) => g > LABEL_GAP_PX)) column_px = Math.max(height, Math.ceil(gaps.slice(1).reduce((a, b) => a + b, top + foot)));
        ys = spread(this.anchors.map((a) => a[1]), gaps, top, column_px - foot);
        svg.setAttribute('height', column_px);
      }
      this.drawing.style.setProperty('--cutaway-house-height', `${column_px}px`);
      this.label_x = width - COLUMN_PX + 4;
      this.ys = ys;
      this.leaderPaths = wide ? PLACES.map((p) => node('path', { class: 'cutaway-house__leader', 'data-room': p.key }, svg)) : null;
      this.tags = PLACES.map((p, i) => {
        const g_ = node('g', { class: 'cutaway-house__tag', 'data-room': p.key }, svg);
        // an affected room's number and mark are one plate, in the open even where the floor above hides the room
        const s_ = this.rooms[i].state, marked = ATTENTION.includes(s_);
        if (marked) {
          g_.dataset.state = s_;
          node('rect', { class: 'cutaway-house__plate', x: -12, y: -14, width: 46, height: 28 }, g_);
          node('rect', { class: 'cutaway-house__cell', x: -12, y: -14, width: 23, height: 28 }, g_);
        } else node('circle', { r: 9 }, g_);
        node('text', { y: 4 }, g_).textContent = i + 1;
        if (marked) {
          const mark = swatch(s_);
          for (const [k, v] of Object.entries({ x: 13, y: -11 })) mark.setAttribute(k, v);
          g_.append(mark);
        }
        return g_;
      });
      [...this.list.children].forEach((li, i) => { li.style.top = wide ? `${ys[i]}px` : ''; });
      this.at = [0, 0, 0, 0, 0];
      this.paint(false);
      this.peek();
    }

    peek() {
      for (const el of this.leaderPaths ?? []) el.toggleAttribute('data-peek', el.dataset.room === this.hovered || el.dataset.room === this.focused);
    }

    /* layer offsets in metres, then the leaders and tags that ride on them */
    place(at) {
      this.at = at;
      const s = this.scale_px;
      this.layers.forEach((layer, i) => layer.setAttribute('transform', `translate(0 ${(-at[i] * s).toFixed(2)})`));
      const anchors = this.anchors.map(([x, y], i) => [x, y - at[PLACES[i].level] * s]);
      anchors.forEach(([x, y], i) => this.tags[i].setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`));
      if (!this.leaderPaths) return;
      const knee = this.label_x - 26;
      leaders(anchors, this.ys, knee, this.label_x).forEach((pts, i) => this.leaderPaths[i].setAttribute('d', `M${pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}`));
    }

    paint(travel = true) {
      if (!this.rooms) return;
      const key = this.selected, level = PLACES.find((p) => p.key === key)?.level ?? null;
      for (const btn of this.list.querySelectorAll('button')) btn.setAttribute('aria-pressed', btn.dataset.room === key);
      if (!this.layers) return;
      for (const el of this.svg.querySelectorAll('g[data-room], path[data-room]')) el.toggleAttribute('data-selected', el.dataset.room === key);
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const gone = (l) => still && level !== null && l > level;
      this.layers.forEach((layer, i) => { layer.style.display = gone(i) ? 'none' : ''; });
      PLACES.forEach((p, i) => {
        for (const el of [this.tags[i], this.leaderPaths?.[i]]) if (el) el.style.visibility = gone(p.level) ? 'hidden' : '';
      });
      cancelAnimationFrame(this.raf);
      const to = [0, 1, 2, 3, 4].map((l) => (still ? 0 : liftOf(l, level))), from = this.at;
      const token = getComputedStyle(this).getPropertyValue('--dur-4').trim();
      const dur_ms = parseFloat(token) * (token.endsWith('ms') ? 1 : 1000) || 0;
      if (!travel || still || !dur_ms || document.hidden) return this.place(to);
      let start;
      const tick = (now) => {
        start ??= now;
        const t = Math.min(1, (now - start) / dur_ms), e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
        this.place(to.map((v, i) => from[i] + (v - from[i]) * e));
        if (t < 1) this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }
  }
  customElements.define('cutaway-house', CutawayHouse);
})(globalThis);
