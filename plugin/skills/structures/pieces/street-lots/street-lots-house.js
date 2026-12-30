/* The house and lot grammar of street-lots. Pure: no DOM. Load ../../assets/facade.js first.
   Metres. Houses are front elevations: x from the left edge of the main wall, y up from the ground.
   A lot is front-true oblique: y = height + DEPTH * distance behind the front property line.
   streetLotsHouse.house(type, { variant, seed, active, lot_m, mirror, px_per_m }) -> { type, width, height, marks, dims, door_x, drive_x }
   streetLotsHouse.lot(type, { band, seed, variant, active, flip, px_per_m, number }) -> { width_m, set_m, house_x, house, drive, garage, marks, plate }
   A mark is { part, weight: ground|profile|opening|detail, pts, closed?, role?: glass|blind|ray|on|off } */
(function (g) {
  const { random, hatch, split } = g.structuresFacade;
  const FT = 0.3048, LOTS_MAX = 40, DEPTH = 0.5;
  const TYPES = { detached: ['ranch', 'bungalow', 'foursquare', 'queen-anne'], attached: ['rowhouse', 'neck-gable'] };
  const LOT_FT = { detached: [50, 60, 70, 85], attached: [16, 18, 20, 25] };
  const STREET = {
    detached: { spare_m: 0.3, walk_m: 1.2, strip_m: 2.4, paving_m: 7.3, depth_m: 20 },
    attached: { spare_m: 0, walk_m: 4.6, strip_m: 0, paving_m: 9.1, depth_m: 18 },
    light_m: 6.1,
  };
  const DIM = {
    side_m: 5 * FT, front_m: 15 * FT, front_more_m: 10 * FT, front_attached_m: 2.7,
    drive_m: 10 * FT, garage_m: 3.7, car_w_m: 1.8, car_h_m: 1.45,
    window_w_m: 0.91, window_h_m: 1.78, door_w_m: 0.96, door_h_m: 2.03,
  };

  function band(value, limits) {
    if (limits.length !== 3) throw new RangeError(`band: four bands take three limits, got ${limits.length}`);
    if (!limits.every((v, i) => Number.isFinite(v) && (i === 0 || v > limits[i - 1]))) throw new RangeError(`band: limits ${limits} must be rising numbers`);
    if (!Number.isFinite(value) || value < 0) throw new RangeError(`band: value ${value} is not a quantity`);
    return limits.filter((l) => value >= l).length;
  }

  /* category -> house type. key is "type=Category, type=Category"; the rest take free types in order of appearance */
  function assign(categories, street, key = '') {
    const types = TYPES[street];
    if (!types) throw new RangeError(`assign: street "${street}"; use detached or attached`);
    const found = [...new Set(categories)];
    if (found.length > types.length) throw new RangeError(`street-lots: ${found.length} categories but the ${street} street has ${types.length} house types (${found.join(', ')}). Merge categories or show a second street.`);
    const out = new Map();
    for (const pair of key.split(',').map((s) => s.trim()).filter(Boolean)) {
      const [type, category] = pair.split('=').map((s) => s.trim());
      if (!types.includes(type)) throw new RangeError(`street-lots: key names "${type}"; the ${street} street has ${types.join(', ')}`);
      if (!found.includes(category)) throw new RangeError(`street-lots: key names the category "${category}", which no record has`);
      for (const [what, twice] of [[type, [...out.values()].includes(type)], [category, out.has(category)]]) {
        if (twice) throw new RangeError(`street-lots: key names "${what}" twice`);
      }
      out.set(category, type);
    }
    const free = types.filter((t) => ![...out.values()].includes(t));
    for (const c of found) if (!out.has(c)) out.set(c, free.shift());
    return new Map(found.map((c) => [c, out.get(c)]));
  }

  /* drawing primitives in one house's metres. mirror flips placement only: the sun stays on the right */
  function pen(width, mirror, active, px_per_m) {
    const marks = [], fine = px_per_m >= 9.5, gap = (m) => Math.max(m, 2.4 / px_per_m);
    const mx = (x) => (mirror ? width - x : x);
    const add = (part, weight, pts, more) => marks.push({ part, weight, pts: pts.map(([x, y]) => [mx(x), y]), ...more });
    const poly = (part, weight, pts, more) => add(part, weight, pts, { closed: true, ...more });
    const line = (part, weight, x0, y0, x1, y1, more) => add(part, weight, [[x0, y0], [x1, y1]], more);
    const rect = (part, weight, x, y, w, h, more) => poly(part, weight, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], more);
    const left = (x, w) => (mirror ? width - x - w : x);
    // already placed, so these skip add()
    const fill = (part, x, y, w, h, angle, at, more) => { for (const pts of hatch(x, y, w, h, angle, at)) marks.push({ part, weight: 'detail', pts, ...more }); };
    const shade = (part, x, y, w, h, angle = 45, at = 0.2) => fill(part, left(x, w), y, w, h, angle, gap(at));
    /* courses of a roof or wall between two edges: from y0 (x from a0 to b0) to y1 (a1 to b1) */
    const courses = (part, y0, a0, b0, y1, a1, b1, at = 0.45, role) => {
      const step = gap(at);
      for (let y = y0 + step, i = 0; y < y1 - step / 2 && i < 60; y += step, i++) {
        const t = (y - y0) / (y1 - y0);
        line(part, 'detail', a0 + (a1 - a0) * t, y, b0 + (b1 - b0) * t, y, role && { role });
      }
    };
    /* a window: paper pane, then either sashes and a shaded reveal, or closed slats */
    function pane(x, y, w, h, { lights = 1, part = 'window' } = {}) {
      rect(part, 'opening', x - 0.08, y - 0.1, w + 0.16, h + 0.18);
      rect(part, 'opening', x, y, w, h, { role: 'glass', ...(!active && { shut: true }) });
      if (!active) {
        const n = Math.max(2, Math.round(h / gap(0.28)));
        for (let i = 0; i < n; i++) line(part, 'detail', x, y + (h * (i + 0.5)) / n, x + w, y + (h * (i + 0.5)) / n, { role: 'blind' });
        return;
      }
      const sash = { role: 'sash' };
      line(part, 'detail', x, y + h / 2, x + w, y + h / 2, sash);
      if (fine && h > 1) for (let i = 1; i < lights; i++) line(part, 'detail', x + (w * i) / lights, y + h / 2, x + (w * i) / lights, y + h, sash);
      const reveal = Math.min(0.22, w * 0.25), top = Math.min(0.22, h * 0.25);
      fill(part, left(x, w) + w - reveal, y, reveal, h, 90, gap(0.08), sash);
      fill(part, left(x, w), y + h - top, w - reveal, top, 45, gap(0.14), sash);
    }
    function door(x, y, w, h, { double = false } = {}) {
      rect('door', 'opening', x, y, w, h);
      if (double) line('door', 'opening', x + w / 2, y, x + w / 2, y + h);
      rect('door', 'detail', x + w * 0.18, y + h * 0.6, w * 0.64, h * 0.27);
      rect('door', 'detail', x + w * 0.18, y + h * 0.12, w * 0.64, h * 0.36);
    }
    /* the porch lamp: three rays when somebody is home */
    function lamp(x, y) {
      rect('lamp', 'opening', x - 0.11, y, 0.22, 0.3);
      if (active) for (const [dx, dy] of [[-1, 1], [0, 1.35], [1, 1]]) line('lamp', 'opening', x + dx * 0.24, y + 0.15 + dy * 0.24, x + dx * 0.55, y + 0.15 + dy * 0.55, { role: 'ray' });
    }
    function chimney(x, y0, y1, w) {
      rect('chimney', 'opening', x, y0, w, y1 - y0);
      rect('chimney', 'opening', x - 0.08, y1 - 0.18, w + 0.16, 0.18);
      shade('chimney', x + w * 0.6, y0, w * 0.4, y1 - y0 - 0.18, 45, 0.18);
    }
    return { marks, add, poly, line, rect, shade, courses, pane, door, lamp, chimney, fine };
  }

  const BUILD = {
    ranch(p, o) {
      const { width: W, u, variant } = o, floor = 0.25, eave = 2.7, over = 0.6, depth = 9, pitch = 4 / 12;
      const ridge = eave + (depth / 2 + over) * pitch * 0.95;
      const two = W >= 14.5, G = two ? 6.5 : 3.4, L = W - G, roof = variant % 3;
      const PW = two || W >= 12 ? 2.4 + u(2) * 0.6 : 2.4;
      const bays = split(L, [{ name: 'a', flex: 0.6 }, { name: 'strip', size: 2.2 }, { name: 'b', flex: 1 }, { name: 'door', size: 1.2 }, { name: 'c', flex: 1 }, { name: 'picture', size: PW }, { name: 'd', flex: 0.8 }]);
      const at = Object.fromEntries(bays.map((b) => [b.name, b.at]));
      p.chimney(at.door - 0.2, eave, ridge + 0.5, 1.3);
      p.rect('wall', 'profile', 0, 0, W, eave);
      p.line('wall', 'opening', 0, floor, L, floor);
      const inset = roof === 1 ? Math.min(3, W * 0.22) : 0.2;
      p.poly('roof', 'profile', [[-over, eave], [W + over, eave], [W + over - inset, ridge], [-over + inset, ridge]]);
      p.courses('roof', eave, -over, W + over, ridge, -over + inset, W + over - inset);
      p.line('roof', 'opening', -over, eave + 0.16, W + over, eave + 0.16);
      p.shade('roof', 0, eave - 0.3, W, 0.3, 45, 0.16);
      if (roof === 2) {
        // one front gable over the living room
        const a = at.c - 0.3, b = at.picture + PW + 0.4, apex = eave + ((b - a) / 2 + 0.3) * 0.5;
        p.poly('roof', 'profile', [[a - 0.3, eave], [(a + b) / 2, apex], [b + 0.3, eave]]);
        p.line('roof', 'opening', a, eave + 0.02, (a + b) / 2, apex - 0.18);
        p.line('roof', 'opening', (a + b) / 2, apex - 0.18, b, eave + 0.02);
      }
      // recessed entry
      p.shade('door', at.door, floor, 1.2, eave - floor - 0.3, 90, 0.14);
      p.door(at.door + 0.12, floor, 0.95, 2.05);
      p.lamp(at.door - 0.22, 1.5);
      const head = floor + 2.05;
      for (const k of [0, 1]) p.pane(at.strip + k * 1.2, head - 0.55, 1.0, 0.55);
      p.pane(at.picture, floor + 0.7, PW, 1.5);
      if (p.fine && o.active) for (const t of [0.27, 0.73]) p.line('window', 'detail', at.picture + PW * t, floor + 0.7, at.picture + PW * t, floor + 2.2, { role: 'sash' });
      p.rect('planter', 'opening', at.picture - 0.1, floor, PW + 0.2, 0.45);
      const gw = two ? 4.9 : 2.75, gx = L + (G - gw) / 2;
      p.rect('garage', 'opening', gx, 0, gw, 2.1);
      for (let k = 1; k < 4; k++) p.line('garage', 'detail', gx, k * 0.525, gx + gw, k * 0.525);
      return { height: ridge, drive_x: gx + gw / 2, door_x: at.door + 0.6, dims: { eave_m: eave, pitch, garage_m: G, storeys: 1, width: W, overhang_m: over } };
    },

    bungalow(p, o) {
      const { width: W, u, variant } = o, floor = 0.6, eave = 3.3, over = 0.55, pitch = 6 / 12, depth = 9.8, porch = 8 * FT;
      const front = variant % 3 === 2, posts = variant % 2 ? 4 : 2, ridge = front ? eave + (W / 2 + over) * 0.58 : eave + ((depth + porch) / 2 + over) * pitch * 0.97;
      p.chimney(u(3) < 0.5 ? -0.35 : W - 0.35, 0, ridge + (front ? 0.3 : 0.5), 0.7);
      p.rect('wall', 'opening', 0.1, floor, W - 0.2, eave - floor);
      p.shade('wall', 0.1, floor, W - 0.2, eave - floor, 45, 0.3);
      const pw = 1.9, dx = (W - DIM.door_w_m) / 2;
      for (const x of [(dx - pw) / 2, dx + DIM.door_w_m + (dx - pw) / 2]) for (const k of [0, 1]) p.pane(x + k * (DIM.window_w_m + 0.08), floor + 0.55, DIM.window_w_m, DIM.window_h_m, { lights: 3 });
      p.door(dx, floor, DIM.door_w_m, DIM.door_h_m);
      p.lamp(dx - 0.3, floor + 1.5);
      // porch: floor, knee wall or rail, piers, tapered posts, beam
      p.rect('porch', 'profile', -0.1, 0, W + 0.2, floor);
      for (let k = 0; k < 3; k++) p.rect('steps', 'opening', dx - 0.45 + k * 0.1, k * 0.2, DIM.door_w_m + 0.9 - k * 0.2, 0.2);
      const at = posts === 4 ? [0.05, dx - 0.85, dx + DIM.door_w_m + 0.3, W - 0.6] : [0.05, W - 0.6];
      const solid = u(4) < 0.5;
      for (const [a, b] of [[0.6, dx - 0.5], [dx + DIM.door_w_m + 0.5, W - 0.6]]) {
        if (solid) p.rect('porch', 'opening', a, floor, b - a, 0.75);
        else { p.line('porch', 'opening', a, floor + 0.8, b, floor + 0.8); for (let x = a + 0.25, i = 0; x < b - 0.1 && i < 40; x += 0.3, i++) p.line('porch', 'detail', x, floor, x, floor + 0.8); }
      }
      for (const x of at) {
        p.rect('pier', 'profile', x, floor, 0.55, 1.1);
        p.rect('pier', 'opening', x - 0.05, floor + 1.02, 0.65, 0.12);
        p.poly('post', 'profile', [[x + 0.095, floor + 1.14], [x + 0.455, floor + 1.14], [x + 0.39, eave - 0.3], [x + 0.16, eave - 0.3]]);
        p.shade('post', x + 0.3, floor + 1.14, 0.09, eave - floor - 1.44, 90, 0.08);
      }
      p.rect('porch', 'profile', -0.1, eave - 0.3, W + 0.2, 0.3);
      if (front) {
        p.poly('roof', 'profile', [[-over, eave], [W / 2, ridge], [W + over, eave]]);
        p.line('roof', 'opening', -over + 0.45, eave + 0.05, W / 2, ridge - 0.28);
        p.line('roof', 'opening', W / 2, ridge - 0.28, W + over - 0.45, eave + 0.05);
        p.courses('gable', eave, 0.6, W - 0.6, ridge - 0.5, W / 2 - 0.1, W / 2 + 0.1, 0.24);
        for (const k of [-1, 0, 1]) p.pane(W / 2 - 0.3 + k * 0.72, eave + 0.55, 0.6, 0.75);
        for (let x = 0, i = 0; i < 7; x += (W - 0.2) / 6, i++) p.line('brace', 'opening', x + 0.1, eave, x + 0.1, eave - 0.22);
      } else {
        // the broad side-gable roof comes down over the porch
        const inset = 0.45;
        p.poly('roof', 'profile', [[-over, eave], [W + over, eave], [W + over - inset, ridge], [-over + inset, ridge]]);
        p.courses('roof', eave, -over, W + over, ridge, -over + inset, W + over - inset);
        p.line('roof', 'opening', -over + 0.2, eave, -over + inset + 0.2, ridge);
        p.line('roof', 'opening', W + over - 0.2, eave, W + over - inset - 0.2, ridge);
        const dw = 2.8 + u(5) * 0.6, a = (W - dw) / 2, base = eave + 0.9, top = base + 1.25;
        p.rect('dormer', 'profile', a, base, dw, top - base);
        if (variant % 3 === 1) p.poly('dormer', 'profile', [[a - 0.4, top], [W / 2, top + 0.85], [a + dw + 0.4, top]]);
        else p.poly('dormer', 'profile', [[a - 0.35, top], [a + dw + 0.35, top], [a + dw + 0.2, top + 0.45], [a - 0.2, top + 0.45]]);
        for (const k of [0, 1, 2]) p.pane(W / 2 - 1.08 + k * 0.78, base + 0.18, 0.6, 0.9);
        p.shade('dormer', a, top - 0.2, dw, 0.2, 45, 0.14);
        // open eaves: rafter tails along the porch beam
        for (let x = -over + 0.15, i = 0; x < W + over && i < 24; x += 0.62, i++) p.line('rafter', 'opening', x, eave, x, eave - 0.16);
      }
      return { height: ridge, drive_x: null, door_x: W / 2, dims: { pitch, overhang_m: over, porch_depth_m: porch, posts, storeys: 1.5, eave_m: eave, window_w_m: DIM.window_w_m, window_h_m: DIM.window_h_m, door_w_m: DIM.door_w_m, door_h_m: DIM.door_h_m } };
    },

    foursquare(p, o) {
      const { width: W, u, variant } = o, floor = 0.7, porchEave = 3.1, eave = 6.3, over = 0.6, pitch = (variant % 3 === 2 ? 7 : 6) / 12;
      const apex = eave + (W / 2 + over) * pitch, half = 0.55, ww = DIM.window_w_m;
      p.chimney(u(3) < 0.5 ? -0.3 : W - 0.4, 0, apex + 0.2, 0.7);
      p.rect('wall', 'profile', 0, 0, W, eave);
      if (p.fine) p.courses('wall', porchEave + 0.9, 0, W, eave - 0.3, 0, W, 0.5);
      const doorX = variant % 2 ? W * 0.62 : (W - DIM.door_w_m) / 2;
      p.shade('wall', 0, floor, W, porchEave - floor, 45, 0.32);
      const bays = variant % 2 ? [W * 0.08, W * 0.34] : [(doorX - ww) / 2, W - (doorX - ww) / 2 - ww];
      for (const x of bays) p.pane(x, floor + 0.35, ww, DIM.window_h_m, { lights: 4 });
      p.door(doorX, floor, DIM.door_w_m, DIM.door_h_m);
      p.lamp(doorX - 0.3, floor + 1.45);
      p.rect('porch', 'profile', -0.1, 0, W + 0.2, floor);
      for (let k = 0; k < 4; k++) p.rect('steps', 'opening', doorX - 0.4 + k * 0.08, k * 0.175, DIM.door_w_m + 0.8 - k * 0.16, 0.175);
      const brick = u(4) < 0.5;
      for (const x of [0, doorX - 0.75, doorX + DIM.door_w_m + 0.45, W - 0.3]) {
        if (brick) p.rect('post', 'profile', x, floor, 0.3, porchEave - floor);
        else {
          p.rect('pier', 'profile', x - 0.08, floor, 0.46, 0.9);
          p.poly('post', 'profile', [[x, floor + 0.9], [x + 0.3, floor + 0.9], [x + 0.26, porchEave], [x + 0.04, porchEave]]);
        }
      }
      p.poly('roof', 'profile', [[-0.45, porchEave], [W + 0.45, porchEave], [W + 0.15, porchEave + 0.75], [-0.15, porchEave + 0.75]]);
      p.courses('roof', porchEave, -0.45, W + 0.45, porchEave + 0.75, -0.15, W + 0.15, 0.22);
      for (const c of [W * 0.25, W * 0.75]) {
        if (variant % 3 !== 0) for (const k of [-1, 0]) p.pane(c + k * (ww + 0.1) + 0.05, 4.1, ww, DIM.window_h_m, { lights: 4 });
        else p.pane(c - ww / 2, 4.1, ww, DIM.window_h_m, { lights: 4 });
      }
      p.shade('roof', 0, eave - 0.35, W, 0.35, 45, 0.16);
      p.poly('roof', 'profile', [[-over, eave], [W + over, eave], [W / 2 + half, apex], [W / 2 - half, apex]]);
      p.courses('roof', eave, -over, W + over, apex, W / 2 - half, W / 2 + half);
      p.line('roof', 'opening', -over, eave + 0.14, W + over, eave + 0.14);
      const dy = eave + 0.5, dw = 2.4, a = (W - dw) / 2;
      p.rect('dormer', 'profile', a + 0.25, dy, dw - 0.5, 0.85);
      if (variant % 2) p.poly('dormer', 'profile', [[a, dy + 0.85], [W / 2, dy + 1.6], [a + dw, dy + 0.85]]);
      else p.poly('dormer', 'profile', [[a, dy + 0.85], [a + dw, dy + 0.85], [a + dw - 0.6, dy + 1.45], [a + 0.6, dy + 1.45]]);
      for (const k of [-1, 0, 1]) p.pane(W / 2 - 0.22 + k * 0.56, dy + 0.18, 0.44, 0.52, { part: 'dormer' });
      return { height: apex, drive_x: null, door_x: doorX + DIM.door_w_m / 2, dims: { eave_m: eave, pitch, storeys: 2, overhang_m: over, window_w_m: ww, window_h_m: DIM.window_h_m, door_w_m: DIM.door_w_m, door_h_m: DIM.door_h_m } };
    },

    'queen-anne'(p, o) {
      const { width: W, u, variant } = o, floor = 1.2, eave = 7.2, ridge = 10.5, apex = 9.7, over = 0.35;
      const turret = variant % 3 !== 2, gw = 5, tw = 2.8, tx = W - tw - 0.15, tEave = 9.4, tip = 11.5, second = floor + 3.1;
      p.chimney(W * 0.6, eave, 12.5, 0.6);
      p.rect('wall', 'profile', 0, 0, W, eave);
      p.poly('roof', 'profile', [[-over, eave], [W + over, eave], [W * 0.68, ridge], [W * 0.34, ridge]]);
      p.courses('roof', eave, -over, W + over, ridge, W * 0.34, W * 0.68, 0.34);
      // the gabled block, proud of the roof
      p.rect('gable', 'profile', 0.2, 0, gw, eave);
      p.poly('gable', 'profile', [[0.2 - over, eave], [0.2 + gw / 2, apex], [0.2 + gw + over, eave]]);
      p.line('gable', 'opening', 0.25, eave, 0.2 + gw / 2, apex - 0.3);
      p.line('gable', 'opening', 0.2 + gw / 2, apex - 0.3, 0.2 + gw - 0.05, eave);
      p.courses('shingle', eave, 0.5, gw - 0.1, apex - 0.55, 0.2 + gw / 2 - 0.1, 0.2 + gw / 2 + 0.1, 0.22);
      p.pane(0.2 + gw / 2 - 0.3, eave + 0.3, 0.6, 0.75);
      for (const k of [0, 1]) p.pane(0.2 + gw / 2 - 0.95 + k, second + 0.55, 0.9, 1.75);
      p.line('wall', 'opening', 0, second, W, second);
      p.shade('gable', 0.2, eave - 0.25, gw, 0.25, 45, 0.15);
      if (turret) {
        p.rect('turret', 'profile', tx, 0, tw, tEave);
        p.line('turret', 'opening', tx + tw * 0.22, 0, tx + tw * 0.22, tEave);
        p.line('turret', 'opening', tx + tw * 0.78, 0, tx + tw * 0.78, tEave);
        p.shade('turret', tx + tw * 0.78, 0, tw * 0.22, tEave - 0.25, 45, 0.2);
        for (const y of [second + 0.5, floor + 0.6]) p.pane(tx + (tw - 0.6) / 2, y, 0.6, 1.8);
        p.poly('turret', 'profile', [[tx - 0.3, tEave], [tx + tw / 2, tip], [tx + tw + 0.3, tEave]]);
        for (const t of [0.3, 0.5, 0.7]) p.line('turret', 'detail', tx - 0.3 + (tw + 0.6) * t, tEave, tx + tw / 2, tip);
        p.rect('turret', 'detail', tx - 0.15, tEave - 0.2, tw + 0.3, 0.2);
        p.line('finial', 'opening', tx + tw / 2, tip, tx + tw / 2, tip + 0.45);
      } else {
        for (const k of [0, 1]) p.pane(W - 2.6 + k * 0.95, second + 0.55, 0.8, 1.75);
        p.pane(W - 2.2, floor + 0.6, 0.9, 1.75);
      }
      // ground floor, then the porch in front of it
      const doorX = gw + 0.35, pTop = second + 0.1, pEnd = turret ? tx - 0.05 : W;
      p.pane(1.4 + u(3) * 0.4, floor + 0.55, 1.5, 1.75, { lights: 2 });
      p.door(doorX, floor, 1.4, 2.3, { double: true });
      p.lamp(doorX - 0.3, floor + 1.6);
      p.rect('base', 'profile', 0, 0, pEnd, floor);
      if (p.fine) { p.courses('base', 0, 0, pEnd, floor, 0, pEnd, 0.36); for (let x = 0.4, i = 0; x < pEnd && i < 20; x += 0.7, i++) p.line('base', 'detail', x, (i % 2) * 0.36, x, (i % 2) * 0.36 + 0.36); }
      for (let k = 0; k < 6; k++) p.rect('steps', 'opening', doorX - 0.2 + k * 0.05, k * 0.2, 1.8 - k * 0.1, 0.2);
      for (const x of [0.05, 2.5, doorX - 0.45, Math.min(doorX + 1.65, pEnd - 0.55), pEnd - 0.3]) {
        p.rect('post', 'opening', x, floor, 0.18, pTop - floor - 0.25);
        p.rect('post', 'opening', x - 0.05, pTop - 0.42, 0.28, 0.17);
      }
      p.line('porch', 'opening', 0.2, floor + 0.85, doorX - 0.45, floor + 0.85);
      for (let x = 0.45, i = 0; x < doorX - 0.5 && i < 30; x += 0.28, i++) p.line('porch', 'detail', x, floor, x, floor + 0.85);
      p.poly('porch', 'profile', [[-over, pTop - 0.25], [pEnd + 0.1, pTop - 0.25], [pEnd - 0.1, pTop + 0.35], [-over + 0.2, pTop + 0.35]]);
      p.poly('porch', 'profile', [[doorX - 0.5, pTop - 0.25], [doorX + 0.7, pTop + 0.75], [doorX + 1.9, pTop - 0.25]]);
      return { height: turret ? tip : ridge, drive_x: null, door_x: doorX + 0.7, dims: { eave_m: eave, ridge_m: ridge, turret, pitch: 1 } };
    },

    rowhouse(p, o) {
      const { width: W, variant } = o, H = 8.2, basement = 0.23 * H, parlour = basement + 0.36 * H;
      const bays = W < 5.2 ? 2 : 3, at = bays === 2 ? [0.27, 0.73] : [0.16, 0.49, 0.81];
      const doorRight = variant % 2 === 1, doorBay = doorRight ? bays - 1 : 0, ww = 0.15 * W, dw = Math.min(1.5, 0.27 * W);
      const lintel = variant % 3;
      p.rect('wall', 'profile', 0, 0, W, H);
      p.line('wall', 'opening', 0, basement, W, basement);
      p.courses('wall', 0, 0, W, H - 0.9, 0, W, 0.45, 'course');
      const head = (x, y, w) => {
        if (lintel === 0) p.rect('lintel', 'opening', x - 0.12, y + 0.08, w + 0.24, 0.18);
        else if (lintel === 1) p.poly('lintel', 'opening', [[x - 0.12, y + 0.08], [x + w / 2, y + 0.38], [x + w + 0.12, y + 0.08]]);
        else { p.rect('lintel', 'opening', x - 0.2, y + 0.16, w + 0.4, 0.12); for (const s of [x - 0.1, x + w]) p.rect('lintel', 'detail', s, y - 0.06, 0.1, 0.22); }
        p.shade('lintel', x - 0.08, y - 0.04, w + 0.16, 0.12, 45, 0.12);
      };
      at.forEach((c, bay) => {
        const x = c * W - ww / 2;
        p.pane(x, parlour + 0.4, ww, 0.19 * H); head(x, parlour + 0.4 + 0.19 * H, ww);
        if (bay === doorBay) return;
        p.pane(x, basement + 0.35, ww, 0.27 * H); head(x, basement + 0.35 + 0.27 * H, ww);
        p.pane(x, 0.3, ww, 0.17 * H);
      });
      const cx = Math.max(dw / 2 + 0.1, Math.min(W - dw / 2 - 0.1, at[doorBay] * W)), dx = cx - dw / 2, dh = 0.29 * H;
      p.door(dx, basement, dw, dh, { double: true });
      p.poly('hood', 'profile', [[dx - 0.08, basement + dh + 0.05], [cx, basement + dh + 0.45], [dx + dw + 0.08, basement + dh + 0.05]]);
      p.lamp(doorRight ? dx - 0.18 : dx + dw + 0.18, basement + 1.5);
      // the stoop: a stepped wedge widening to the pavement, with its iron rails
      const sw = Math.min(W * 0.45, 2.4), steps = 9, rise = basement / steps;
      const clamp = (x) => Math.max(0.03, Math.min(W - 0.03, x));
      for (let k = 0; k < steps; k++) { const w = sw - (k * (sw - dw)) / steps; p.rect('stoop', 'opening', clamp(Math.min(W - w, cx - w / 2)), k * rise, w - 0.06, rise); }
      for (const side of [-1, 1]) p.line('rail', 'profile', clamp(cx + side * (sw / 2)), 0.9, clamp(cx + side * (dw / 2)), basement + 0.9);
      p.rect('cornice', 'profile', 0, H - 0.4, W, 0.4);
      p.rect('cornice', 'opening', 0, H - 0.62, W, 0.22);
      for (const t of [0.04, 0.33, 0.64, 0.93]) p.rect('cornice', 'opening', t * W, H - 0.98, 0.14, 0.36);
      p.shade('cornice', 0, H - 0.95, W, 0.3, 45, 0.16);
      return { height: H, drive_x: null, door_x: cx, dims: { bays, storeys: 3 } };
    },

    'neck-gable'(p, o) {
      const { width: W, variant } = o, H = 14.4, sh = 0.7 * H, neck = 0.47 * W, a = (W - neck) / 2, b = a + neck, top = variant % 3;
      p.rect('wall', 'profile', 0, 0, W, sh);
      p.courses('wall', 0, 0, W, sh, 0, W, 0.45, 'course');
      if (top === 2) {
        // a straight cornice with a balustrade
        p.rect('cornice', 'profile', 0, sh, W, 0.45);
        for (let x = 0.2, i = 0; x < W - 0.1 && i < 30; x += 0.36, i++) p.line('cornice', 'opening', x, sh + 0.45, x, sh + 1.1);
        p.rect('cornice', 'profile', 0, sh + 1.1, W, 0.2);
      } else {
        const cap = 0.9 * H;
        const curve = (side) => Array.from({ length: 9 }, (_, i) => {
          // neck: a hollow scroll into each shoulder. bell: one S from shoulder to cap
          const t = i / 8, x = top === 0 ? a * Math.sin((t * Math.PI) / 2) : a * (0.5 - 0.5 * Math.cos(t * Math.PI));
          const y = top === 0 ? sh + (cap - sh) * (1 - Math.cos((t * Math.PI) / 2)) * 0.82 : sh + (cap - sh) * t;
          return [side > 0 ? W - x : x, y];
        });
        p.poly('gable', 'profile', [...curve(-1), [a, cap], [b, cap], ...curve(1).reverse()]);
        p.line('gable', 'opening', a, sh, a, cap);
        p.line('gable', 'opening', b, sh, b, cap);
        p.courses('gable', sh, a, b, cap, a, b, 0.45, 'course');
        p.poly('cap', 'profile', [[a - 0.15, cap], [b + 0.15, cap], [W / 2 + neck * 0.34, cap + 0.55], [W / 2, H], [W / 2 - neck * 0.34, cap + 0.55]]);
        // the loft door and its hoist beam
        p.rect('loft', 'opening', W / 2 - 0.55, sh + 0.45, 1.1, 1.6);
        p.line('loft', 'detail', W / 2, sh + 0.45, W / 2, sh + 2.05);
        p.rect('hoist', 'profile', W / 2 - 0.13, cap - 0.45, 0.26, 0.32);
        p.line('hoist', 'opening', W / 2, cap - 0.45, W / 2, cap - 0.85);
      }
      p.line('wall', 'opening', 0, sh, W, sh);
      p.shade('wall', 0, sh - 0.3, W, 0.3, 45, 0.16);
      const ww = 0.2 * W, floors = [[0.15, 0.16], [0.38, 0.13], [0.57, 0.1]], doorRight = variant % 2 === 1;
      floors.forEach(([from, h], f) => [0.18, 0.5, 0.82].forEach((c, bay) => {
        const x = c * W - ww / 2;
        if (f === 0 && bay === (doorRight ? 2 : 0)) return;
        if (f > 0 && bay === 1) { p.rect('loft', 'opening', x, from * H, ww, h * H); p.line('loft', 'detail', W / 2, from * H, W / 2, (from + h) * H); return; }
        p.pane(x, from * H + 0.1, ww, h * H, { lights: 2 });
      }));
      const cx = (doorRight ? 0.82 : 0.18) * W, base = 0.12 * H, dw = Math.min(1.2, ww + 0.1);
      p.door(cx - dw / 2, base, dw, 2.4);
      p.poly('hood', 'profile', [[cx - dw / 2 - 0.05, base + 2.45], [cx, base + 2.8], [cx + dw / 2 + 0.05, base + 2.45]]);
      p.lamp(doorRight ? cx - dw / 2 - 0.2 : cx + dw / 2 + 0.2, base + 1.4);
      for (let k = 0; k < 7; k++) { const w = dw + 0.7 - k * 0.1; p.rect('stoop', 'opening', Math.max(0, Math.min(W - w, cx - w / 2)), (k * base) / 7, w, base / 7); }
      p.rect('cellar', 'opening', (doorRight ? 0.18 : 0.82) * W - 0.45, 0, 0.9, 1.1);
      return { height: top === 2 ? sh + 1.3 : H, drive_x: null, door_x: cx, dims: { bays: 3, storeys: 4 } };
    },
  };

  /* width in metres from the file's range; narrow lots take the narrow end */
  function widthOf(type, u, lot_m) {
    if (type === 'ranch') return lot_m < 55 * FT ? 38 * FT + u * (12.2 - 38 * FT) : 12.5 + u * 2.7;
    if (type === 'bungalow') return (24 + u * 6) * FT;
    if (type === 'foursquare') return (28 + u * 2) * FT;
    if (type === 'queen-anne') return 9 + u * 1.5;
    return lot_m;
  }

  function house(type, { variant = 0, seed = 1, active = true, lot_m, mirror = false, px_per_m = 12 } = {}) {
    const build = BUILD[type];
    if (!build) throw new RangeError(`street-lots: no house type "${type}"`);
    const street = TYPES.attached.includes(type) ? 'attached' : 'detached';
    const t = Object.keys(BUILD).indexOf(type);
    const u = (n) => random(seed, t, variant, n);
    const width = widthOf(type, u(1), lot_m ?? LOT_FT[street][1] * FT);
    const p = pen(width, mirror, active, px_per_m);
    const out = build(p, { width, u, active, variant: variant + (seed % 6) });
    const mx = (x) => (x === null ? null : mirror ? width - x : x);
    return { type, width, marks: p.marks, ...out, drive_x: mx(out.drive_x), door_x: mx(out.door_x) };
  }

  function car(x, y) {
    const { car_w_m: w, car_h_m: h } = DIM, l = x - w / 2;
    const P = (pts, weight = 'opening') => ({ part: 'car', weight, pts: pts.map(([a, b]) => [l + a * w, y + b * h]), closed: true });
    return [
      P([[0.04, 0], [0.22, 0], [0.22, 0.2], [0.04, 0.2]]), P([[0.78, 0], [0.96, 0], [0.96, 0.2], [0.78, 0.2]]),
      P([[0.14, 0.55], [0.24, 0.96], [0.34, 1], [0.66, 1], [0.76, 0.96], [0.86, 0.55]], 'profile'),
      P([[0.22, 0.58], [0.3, 0.9], [0.7, 0.9], [0.78, 0.58]], 'detail'),
      P([[0, 0.16], [0, 0.48], [0.1, 0.6], [0.9, 0.6], [1, 0.48], [1, 0.16]], 'profile'),
      P([[0.07, 0.34], [0.24, 0.34], [0.24, 0.45], [0.07, 0.45]], 'detail'), P([[0.76, 0.34], [0.93, 0.34], [0.93, 0.45], [0.76, 0.45]], 'detail'),
    ];
  }

  const KINDS = ['broad', 'tall', 'conifer'];
  /* half width of the crown as a share of r, and its outline: t runs 0..1 round from the foot */
  const SPREAD = { broad: 1, tall: 0.55, conifer: 0.68 };

  function crown(kind, x, y0, y1, r, u) {
    const rx = r * SPREAD[kind], h = y1 - y0;
    if (kind === 'conifer') {
      // tiers of drooping boughs, each narrower than the one below
      const side = (dir) => Array.from({ length: 5 }, (_, i) => {
        const w = rx * (1 - i / 5.6) * (0.9 + u(i + (dir > 0 ? 0 : 7)) * 0.1);
        return [[x + dir * w, y0 + (h * i) / 5.4], [x + dir * w * 0.42, y0 + (h * (i + 0.75)) / 5.4]];
      }).flat();
      return [...side(-1), [x, y1], ...side(1).reverse()];
    }
    // a broad crown has a few deep lobes, a tall one many shallow leaves
    const lobes = kind === 'broad' ? 7 : 11, n = lobes * 4, turn = u(3) * 6;
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2, lobe = Math.abs(Math.sin((a * lobes) / 2 + turn));
      const k = (kind === 'broad' ? 0.8 + 0.2 * lobe : 0.89 + 0.11 * lobe) * (0.93 + u(10 + ((i / 4) | 0)) * 0.07);
      return [x + Math.cos(a) * rx * k, y0 + h / 2 + (Math.sin(a) * h * k) / 2];
    });
  }

  /* trunk, then foliage as one mark: its outline and short leaf strokes, thick on the left, open on the sunlit right.
     top is the height, clear the bare trunk */
  function tree(part, kind, x, y, r, top, u, clear = 2) {
    // a broad crown is squatter than the others
    const y0 = y + clear, y1 = y + (kind === 'broad' ? clear + (top - clear) * 0.78 : top), h = y1 - y0, rx = r * SPREAD[kind];
    const strokes = Array.from({ length: 22 }, (_, i) => {
      const a = (i * 0.618) % 1, b = (i * 0.414 + 0.13) % 1;
      const v = 0.1 + b * (kind === 'conifer' ? 0.68 : 0.8);
      const wide = rx * (kind === 'conifer' ? 0.5 * (1 - v) + 0.12 : 1.5 * Math.sqrt(v * (1 - v)));
      // every ninth stroke strays just past the middle
      const cx = x + (i % 9 === 8 ? 0.18 : -0.12 - 0.68 * a * a) * wide, cy = y0 + v * h, d = Math.min(0.32, wide * 0.3);
      return kind === 'conifer' ? [[cx - d, cy - d * 0.2], [cx + d * 0.7, cy + d * 0.8]] : [[cx - d, cy + d * 0.5], [cx - d * 0.2, cy - d * 0.3], [cx + d * 0.8, cy]];
    });
    const fork = y0 + h * 0.12;
    return [
      { part, weight: 'profile', pts: [[x, y], [x, fork], [x - rx * 0.3, fork + h * 0.18], [x, fork], [x + rx * 0.28, fork + h * 0.22]] },
      { part, weight: 'opening', closed: true, kind, pts: crown(kind, x, y0, y1, r, u), strokes },
    ];
  }

  /* a clipped hedge standing on a line that may slope */
  function hedge(x0, x1, edge, height, u) {
    const n = Math.max(2, Math.round((x1 - x0) / 0.5)), xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
    return [...xs.map((x) => [x, edge(x)]), ...xs.reverse().map((x, i) => [x, edge(x) + height * (i % 2 ? 1 : 0.82 + u(i) * 0.1)])];
  }

  /* what is left of 0..width once the ways in are taken out */
  function between(width, gaps) {
    let at = 0.05;
    const out = [];
    for (const g_ of [...gaps].sort((a, b) => a.x - b.x)) { out.push([at, g_.x - 0.1]); at = Math.max(at, g_.x + g_.w + 0.1); }
    out.push([at, width - 0.05]);
    return out.filter(([a, b]) => b - a > 0.5);
  }

  /* what closes the back of a lot: loose planting, a picket fence or a clipped hedge, never a ruled edge */
  function backLine(width, top, kind, u) {
    const run = (step, at) => Array.from({ length: Math.round(width / step) + 1 }, (_, i, a) => at((width * i) / Math.round(width / step), i));
    if (kind === 1) return [run(0.5, (x, i) => [x, top - 0.35 + (i % 2) * 0.04 + u(i) * 0.08]), ...run(0.55, (x, i) => [[x, top - 0.9], [x, top + u(i) * 0.15]])];
    // bushes of uneven width and height, or a hedge of small even bumps
    let h = 0;
    const humps = run(kind === 0 ? 0.35 : 0.4, (x, i) => { if (i % (kind === 0 ? 4 : 9) === 0) h = u(i); return [x, top - 0.6 + (kind === 0 ? h * 1.1 * [0.25, 0.85, 1, 0.7][i % 4] : h * 0.25 + (i % 2) * 0.22)]; });
    return [humps, ...run(1.3, (x, i) => [[x, top - 0.9], [Math.min(width, x + 0.5 + u(i) * 0.4), top - 0.85]])];
  }

  function lot(type, { band: b = 0, seed = 1, variant = 0, active = true, flip = false, px_per_m = 12, number = 0, edge = () => 0 } = {}) {
    const street = TYPES.attached.includes(type) ? 'attached' : 'detached', attached = street === 'attached';
    const width_m = LOT_FT[street][b] * FT, S = STREET[street];
    const u = (n) => random(seed, 900 + number, variant, n);
    const set_m = attached ? DIM.front_attached_m : DIM.front_m + u(1) * DIM.front_more_m;
    const h = house(type, { variant, seed, active, lot_m: width_m, mirror: flip, px_per_m });
    const house_x = attached ? 0 : flip ? width_m - h.width - DIM.side_m : DIM.side_m;
    const depth = (d) => d * DEPTH, front = depth(set_m), curb = -depth(S.spare_m + S.walk_m + S.strip_m);
    const place = (marks, x, y) => marks.map((m) => ({ ...m, pts: m.pts.map(([px, py]) => [px + x, py + y]) }));
    // where the drive goes, and a garage behind it when the lot has room; worked unflipped, then mirrored
    const mirrored = (x, w) => (flip ? width_m - x - w : x);
    let drive = null, garage = null;
    if (!attached) {
      const beyond = DIM.side_m + h.width, hasGarage = (type === 'bungalow' || type === 'foursquare') && beyond + 0.3 + DIM.garage_m + 0.6 <= width_m;
      if (type === 'ranch') drive = { x: house_x + h.drive_x - DIM.drive_m / 2, w: DIM.drive_m };
      else {
        const gx = Math.min(beyond + 0.8, width_m - 0.6 - DIM.garage_m);
        const dx = hasGarage ? gx + (DIM.garage_m - DIM.drive_m) / 2 : Math.min(beyond + 0.5, width_m - DIM.drive_m - 0.05);
        drive = { x: mirrored(dx, DIM.drive_m), w: DIM.drive_m };
        if (hasGarage) garage = { x: mirrored(gx, DIM.garage_m), w: DIM.garage_m };
      }
    }
    const door = house_x + h.door_x;
    const path = attached ? { x: door - 1.2, w: 2.4 } : { x: door - 0.55, w: 1.1 };
    const marks = [];
    const L = (part, weight, pts, more) => marks.push({ part, weight, pts, ...more });
    const solid = (part, weight, pts, more) => L(part, weight, pts, { closed: true, ...more });
    const shadow = (x0, x1, y) => solid('shadow', 'detail', [[Math.max(0, x0 - 0.6), y - 0.3], [Math.min(width_m, x1), y - 0.3], [Math.min(width_m, x1 + 0.2), y], [Math.max(0, x0 - 0.2), y]]);
    const top = depth(S.depth_m);
    const frontLine = Array.from({ length: 9 }, (_, i) => [(width_m * i) / 8, edge((width_m * i) / 8)]);
    if (attached) solid('lot', 'detail', [...frontLine, [width_m, top], [0, top]]);
    else {
      // no back edge: the two side lines carry the width, and planting closes the lot
      L('lot', 'opening', [[0, top], ...frontLine, [width_m, top]], { strokes: [0, width_m].map((x) => [[x, edge(x) + curb], [x, edge(x)]]) });
      const strokes = backLine(width_m, top, (number + seed) % 3, (i) => u(200 + i));
      const clearOf = (x, y) => !(x > house_x - 0.3 && x < house_x + h.width + 0.3 && y > front - 0.4) && ![path, drive].some((w) => w && x > w.x - 0.3 && x < w.x + w.w + 0.3);
      // squaring the height crowds the tufts at the front and thins them toward the back
      for (let i = 0, n = Math.round(width_m * 3.2); i < n; i++) {
        const x = 0.2 + u(300 + i) * (width_m - 0.4), y = edge(x) + 0.15 + u(700 + i) ** 2 * (top - 1.2);
        if (clearOf(x, y)) strokes.push([[x - 0.16, y + 0.28], [x, y], [x + 0.14, y + 0.34]]);
      }
      L('grass', 'detail', strokes[0], { strokes: strokes.slice(1) });
    }

    // trees in the back yard: painted first, so the house stands in front of them
    // every detached yard has one, so the kinds keep alternating down the street
    const yards = attached ? (u(7) < 0.55 ? 1 : 0) : u(8) < 0.45 ? 2 : 1;
    for (let k = 0; k < yards; k++) {
      const r = Math.min(width_m / 2 - 0.1, attached ? 1.7 + u(20 + k) * 0.7 : 2.3 + u(20 + k) * 1.3);
      // one toward each side, so they show past the house; a lone tree is on the left
      const t = k === 0 ? u(22 + k) * 0.25 : 0.75 + u(22 + k) * 0.25;
      const base = depth(set_m + (attached ? 11 : 8 + u(24 + k) * 2));
      marks.push(...tree('yard', KINDS[((attached ? number : 2 * number + k) + seed) % 3], r + t * (width_m - 2 * r), base, r, attached ? 6.5 + u(26 + k) * 2.5 : 8 + u(26 + k) * 3, (i) => u(40 + i + k)));
    }
    // paved strips from the curb to the garage or the door
    const strip = (part, x, w, to) => solid(part, 'detail', [[x, edge(x) + curb], [x + w, edge(x + w) + curb], [x + w, to], [x, to]]);
    if (drive) strip('drive', drive.x, drive.w, garage ? depth(set_m + 1.2) : type === 'ranch' ? front : depth(set_m + 1));
    if (!attached) strip('path', path.x, path.w, front);
    if (garage) {
      const gy = depth(set_m + 1.2), x = garage.x, w = garage.w;
      shadow(x, x + w, gy);
      solid('garage', 'profile', [[x, gy], [x + w, gy], [x + w, gy + 2.4], [x, gy + 2.4]]);
      solid('garage', 'profile', [[x - 0.2, gy + 2.4], [x + w + 0.2, gy + 2.4], [x + w / 2, gy + 3.5]]);
      solid('garage', 'opening', [[x + 0.5, gy], [x + w - 0.5, gy], [x + w - 0.5, gy + 2.1], [x + 0.5, gy + 2.1]]);
      for (let k = 1; k < 4; k++) L('garage', 'detail', [[x + 0.5, gy + k * 0.525], [x + w - 0.5, gy + k * 0.525]]);
    }
    shadow(house_x, house_x + h.width, front);
    L('ground', 'ground', [[Math.max(0, house_x - 0.4), front], [Math.min(width_m, house_x + h.width + 0.4), front]]);
    marks.push(...place(h.marks, house_x, front));
    if (drive && active) {
      const cx = drive.x + drive.w / 2, cy = depth(set_m - 2.6);
      shadow(cx - DIM.car_w_m / 2, cx + DIM.car_w_m / 2, cy);
      marks.push(...car(cx, cy));
    }
    // the front line: an iron rail, a picket fence, a hedge or open lawn, broken at the ways in
    const kind = attached ? 'rail' : u(5) < 0.36 ? 'fence' : u(5) < 0.68 ? 'hedge' : 'open';
    for (const [x0, x1] of between(width_m, [path, ...(drive ? [drive] : [])])) {
      if (kind === 'hedge') solid('hedge', 'opening', hedge(x0, x1, edge, 0.8 + u(3) * 0.25, (i) => u(60 + i)), { front: true });
      if (kind !== 'fence' && kind !== 'rail') continue;
      const tall = kind === 'rail' ? 0.95 : 0.9, step = kind === 'rail' ? 0.3 : 0.45;
      for (let x = x0, i = 0; x <= x1 + 1e-9 && i < 60; x += step, i++) L('fence', 'opening', [[x, edge(x)], [x, edge(x) + tall]], { front: true });
      for (const at of kind === 'rail' ? [0.85] : [0.35, 0.72]) L('fence', 'opening', [[x0, edge(x0) + at], [x1, edge(x1) + at]], { front: true });
    }
    // the house-number plate on the pavement: a disc when active, an open ring when not
    const px = attached ? width_m / 2 : Math.max(1.4, Math.min(width_m - 1.4, door)), py = -depth(S.spare_m + S.walk_m / 2) + edge(px);
    solid('plate', 'opening', [[px - 1.3, py - 0.65], [px + 1.3, py - 0.65], [px + 1.3, py + 0.65], [px - 1.3, py + 0.65]]);
    solid('dot', 'opening', Array.from({ length: 12 }, (_, i) => [px - 0.65 + Math.cos((i * Math.PI) / 6) * 0.45, py + Math.sin((i * Math.PI) / 6) * 0.45]), { role: active ? 'on' : 'off' });
    return { width_m, set_m, house_x, house: h, drive, path, garage, marks, plate: [px, py] };
  }

  /* how far the curb has fallen away at x along a row width_m long, in screen metres: a 300 m bend */
  const bend = (x, width_m) => (300 - Math.sqrt(300 * 300 - (x - width_m / 2) ** 2)) * DEPTH;

  const span = (pts) => { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]); return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]; };
  const hits = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
  const HIDABLE_PARTS = ['door', 'lamp', 'loft', 'plate', 'dot', 'car'];
  const TRUNKS_APART_M = 20 * FT, TRUNK_DRIVE_M = 7 * FT, TRUNK_LIGHT_M = 20 * FT;

  /* what stands on the street rather than on a lot: the light, and trees in the planting strip. Row metres.
     A tree goes only where it covers nothing that says who lives there or whether they are in */
  function streetscape(row, built, { seed = 1, street = 'detached' } = {}) {
    const S = STREET[street], attached = street === 'attached';
    // between lots on a detached street; off the end of an attached one, which has no gap to stand in
    const light = attached ? -0.9 : row.lots.length > 1 ? row.lots[Math.min(2, row.lots.length - 1)].x_m : null;
    const marks = [], trees = [];
    if (light !== null) {
      const foot = -(S.spare_m + S.walk_m + 0.2) * DEPTH - bend(light, row.width_m), h = STREET.light_m, arm = attached ? 0.5 : 0.9;
      marks.push(
        { part: 'light', weight: 'profile', pts: [[light, foot], [light, foot + h], [light + arm, foot + h + 0.25]] },
        { part: 'light', weight: 'opening', closed: true, pts: [[light + arm - 0.25, foot + h + 0.25], [light + arm + 0.3, foot + h + 0.25], [light + arm + 0.15, foot + h - 0.1], [light + arm - 0.1, foot + h - 0.1]] },
      );
    }
    if (attached) return { marks, trees, light };
    const keep = built.flatMap((b, i) => {
      const l = row.lots[i], fall = l.drop_m * DEPTH;
      return b.marks.filter((m) => m.role === 'glass' || HIDABLE_PARTS.includes(m.part)).map((m) => { const [x0, x1, y0, y1] = span(m.pts); return [x0 + l.x_m - 0.05, x1 + l.x_m + 0.05, y0 - fall, y1 - fall]; });
    });
    const drives = built.flatMap((b, i) => (b.drive ? [[row.lots[i].x_m + b.drive.x, b.drive.w]] : []));
    const u = (n) => random(seed, 2000, Math.round(row.width_m * 10), n);
    let next = 0;
    const yards = built.flatMap((b, i) => b.marks.filter((m) => m.part === 'yard' && m.kind).map((m) => [row.lots[i].x_m + (span(m.pts)[0] + span(m.pts)[1]) / 2, m.kind]));
    for (let x = 1, i = 0; x < row.width_m - 1 && i < 2000; x += 0.25, i++) {
      if (x < next || drives.some(([d, w]) => x > d - TRUNK_DRIVE_M && x < d + w + TRUNK_DRIVE_M) || (light !== null && Math.abs(x - light) < TRUNK_LIGHT_M)) continue;
      const foot = -(S.spare_m + S.walk_m + S.strip_m / 2) * DEPTH - bend(x, row.width_m);
      for (const r of [3, 2.6, 2.3]) {
        if (x < r * 0.6 || x > row.width_m - r * 0.6) continue;
        // unlike the street tree before it and, where it can be, the yard trees behind it
        const last = trees.at(-1)?.kind, behind = yards.filter(([at]) => Math.abs(at - x) < 4).map(([, kind]) => kind);
        const turn = KINDS.map((_, k) => KINDS[(seed + trees.length + k) % 3]).filter((kind) => kind !== last);
        const kind = turn.find((c) => !behind.includes(c)) ?? turn[0];
        const one = tree('tree', kind, x, foot, r, 7.2 + u(i) * 2.8, (k) => u(i * 31 + k));
        if (one.some((m) => { const own = span(m.pts); return keep.some((box) => hits(own, box)); })) continue;
        marks.push(...one);
        trees.push({ x, r, kind });
        next = x + TRUNKS_APART_M + u(i + 7) * 3;
        break;
      }
    }
    return { marks, trees, light };
  }

  /* rows of lots at one scale. widths in metres, width_px the room; a gentle bend lowers the ends of each row */
  function layout(widths, width_px, lead_m = 0) {
    const n = widths.length;
    if (n > LOTS_MAX) throw new RangeError(`street-lots: ${n} records; show ${LOTS_MAX} at most`);
    const total = widths.reduce((s, w) => s + w, 0), target = width_px >= 900 ? 10.6 : 8.5;
    const cut = (per) => Array.from({ length: Math.ceil(n / per) }, (_, r) => {
      const lots = widths.slice(r * per, (r + 1) * per).map((width_m, k) => ({ i: r * per + k, width_m }));
      let x_m = 0;
      for (const l of lots) { l.x_m = x_m; x_m += l.width_m; }
      for (const l of lots) l.drop_m = bend(l.x_m + l.width_m / 2, x_m) / DEPTH;
      return { lots, width_m: x_m };
    });
    let per = Math.max(1, Math.ceil(n / Math.max(1, Math.round((total * target) / width_px)))), rows = cut(per);
    const widest = () => Math.max(1, ...rows.map((r) => r.width_m));
    // too small to read the drawing, or too narrow for a caption under the slimmest lot: take fewer to a row
    const tight = () => width_px / (widest() + lead_m) < Math.max(6.6, 72 / Math.min(...widths));
    while (per > 1 && tight()) rows = cut(--per);
    return { rows, px_per_m: Math.min(16, width_px / (widest() + lead_m)) };
  }

  /* roving focus over rows of the given lengths; null for a key that is not ours */
  function move(rows, i, key) {
    const n = rows.reduce((s, r) => s + r, 0);
    let row = 0, start = 0;
    while (row < rows.length - 1 && i >= start + rows[row]) start += rows[row++];
    const col = i - start;
    if (key === 'ArrowLeft') return Math.max(0, i - 1);
    if (key === 'ArrowRight') return Math.min(n - 1, i + 1);
    if (key === 'Home') return start;
    if (key === 'End') return start + rows[row] - 1;
    if (key === 'ArrowUp') return row ? start - rows[row - 1] + Math.min(col, rows[row - 1] - 1) : i;
    if (key === 'ArrowDown') return row < rows.length - 1 ? start + rows[row] + Math.min(col, rows[row + 1] - 1) : i;
    return null;
  }

  function describe(label, records) {
    const count = new Map();
    for (const r of records) count.set(r.category, (count.get(r.category) ?? 0) + 1);
    const away = records.filter((r) => !r.active).map((r) => r.name);
    if (!records.length) return `${label ? `${label}: a` : 'A'} street with no houses.`;
    const what = `${label ? `${label}: a` : 'A'} street of ${records.length} house${records.length === 1 ? '' : 's'}.`;
    return `${what} ${[...count].map(([c, k]) => `${k} ${c}`).join(', ')}. ${records.length - away.length} active, ${away.length ? `${away.length} inactive: ${away.join(', ')}` : 'none inactive'}.`;
  }

  /* the drawing for a thumbnail, its own marks in a 24 by 14 box: three houses, three roofs, one tree */
  function glyph() {
    const P = (part, weight, pts, closed = true) => ({ part, weight, pts, closed });
    const box = (x, y, w, h, part = 'wall') => P(part, 'profile', [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
    return [
      P('ground', 'ground', [[0, 2], [24, 2]], false), P('curb', 'opening', [[0, 0.5], [24, 0.5]], false),
      box(0.4, 2, 5.4, 3), P('roof', 'profile', [[0, 5], [6.2, 5], [4.6, 6.8], [1.6, 6.8]]),
      box(6.8, 2, 4.2, 4), P('roof', 'profile', [[6.4, 6], [11.4, 6], [8.9, 10]]),
      box(12.2, 2, 4, 6), P('roof', 'profile', [[11.7, 8], [16.7, 8], [15, 11], [13.4, 11]]),
      box(1.4, 2.8, 2, 1.4, 'window'), box(8.2, 2, 1.4, 2.6, 'window'), box(13.3, 4.8, 1.8, 2, 'window'),
      P('tree', 'profile', [[21.4, 2], [21.4, 6]], false),
      { ...P('tree', 'profile', Array.from({ length: 12 }, (_, i) => [21.4 + 2.5 * Math.cos((i * Math.PI) / 6), 7.5 + 2.5 * Math.sin((i * Math.PI) / 6)])), role: 'crown' },
    ];
  }

  g.streetLotsHouse = { LOTS_MAX, bend, streetscape, TYPES, LOT_FT, STREET, DIM, DEPTH, band, assign, house, lot, layout, move, describe, glyph };
})(globalThis);
