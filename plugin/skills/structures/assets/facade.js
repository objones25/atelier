/* The facade grammar of the structures kit: split rules that turn a few numbers into line work.
   Metres, y up from the ground. Pure, except node and html, which build elements when called.
     structuresFacade.split(length, [{ name, size } | { name, flex }]) -> [{ name, at, size }]
     structuresFacade.hatch(x, y, w, h, angle_deg, gap) -> [[[x, y], [x, y]], ...]
     structuresFacade.facade({ bays, floors, seed, plan }) -> { width, height, floors, marks, style }
     structuresFacade.glazing(type, width, rowH) -> [{ x, y, w, h }] one floor of a tower: curtain, punched or banded
     structuresFacade.node(tag, attrs, parent), .html(tag, props, parent) -> an SVG or HTML element, appended to parent if given
   A mark is { part, floor, stage, weight, pts, closed?, role?, bay?, shape?, of? }. Lesser strokes are part "trim", of the part they dress.
   stage is the order a draughtsman works: 0 ground, 1 outline, 2 floor lines, 3 openings, 4 mouldings, 5 shade.
   weight follows the depth behind the edge: ground, profile, opening, detail.
   plan "palazzo" is a finished front; "site" is equal storeys that can be shown part built.
   The seed picks the style (see STYLES); part names stay the same across styles, so a key can letter them. */
(function (g) {
  const BAYS = [3, 5, 7];
  const FLOORS_MAX = 40;
  const HATCH_MAX = 2000;
  const BAY_M = 2.4, QUOIN_M = 0.8, STOREY_M = 3.6, SITE_STOREY_M = 3.2;
  const HEIGHTS = { base: 1.25, noble: 1.15, mezzanine: 0.6, upper: 1, cornice: 0.35, parapet: 0.3 };

  const STYLES = {
    rhythm: ['even', 'centre', 'ends'], head: ['pediment', 'hood', 'arch'], sash: ['six', 'casement', 'small'],
    cornice: ['dentil', 'bracket', 'moulded'], base: ['arcade', 'shops', 'square'], wall: ['stucco', 'brick', 'banded'],
    corner: ['quoin', 'pilaster'], roof: ['balustrade', 'panels', 'mansard'],
  };
  // one floor of a tower in pixels: pitch of a pane, then the share of it (and of the storey) that is glass
  const GLAZING = { curtain: { pitch: 3.4, w: 0.74, h: 0.72 }, punched: { pitch: 7, w: 0.38, h: 0.52 }, banded: { pitch: 9, w: 1, h: 0.45 } };

  function glazing(type, width, rowH) {
    const g_ = GLAZING[type];
    if (!g_) throw new RangeError(`glazing: type "${type}"`);
    const n = Math.max(1, Math.floor(width / g_.pitch)), cell = width / n;
    return Array.from({ length: n }, (_, i) => ({ x: i * cell + (cell * (1 - g_.w)) / 2, y: (rowH * (1 - g_.h)) / 2, w: cell * g_.w, h: rowH * g_.h }));
  }

  /* seeded, and stable across runs: the same building every time */
  function random(...keys) {
    let h = 2166136261;
    for (const k of keys) { h = Math.imul(h ^ (k | 0), 16777619); h ^= h >>> 13; }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function split(length, rules) {
    const fixed = rules.reduce((s, r) => s + (r.size ?? 0), 0), flex = rules.reduce((s, r) => s + (r.flex ?? 0), 0);
    if (!(length > 0) || fixed > length + 1e-9) throw new RangeError(`split: ${fixed} does not fit in ${length}`);
    let at = 0;
    return rules.map((r) => {
      const size = r.size ?? ((length - fixed) * r.flex) / flex;
      const part = { name: r.name, at, size };
      at += size;
      return part;
    });
  }

  function hatch(x, y, w, h, angle_deg, gap) {
    if (!(gap > 0)) throw new RangeError(`hatch: gap ${gap}`);
    const a = (angle_deg * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
    const across = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => px * n[0] + py * n[1]);
    const lo = Math.min(...across), hi = Math.max(...across);
    const lines = [];
    for (let i = 0, c = lo + gap / 2; c < hi && i < HATCH_MAX; i++, c += gap) {
      let t0 = -1e9, t1 = 1e9;
      for (const [start, dir, min, max] of [[c * n[0], d[0], x, x + w], [c * n[1], d[1], y, y + h]]) {
        if (Math.abs(dir) < 1e-9) { if (start < min - 1e-9 || start > max + 1e-9) t1 = t0; continue; }
        const p = (min - start) / dir, q = (max - start) / dir;
        t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
      }
      if (t1 - t0 > 1e-6) lines.push([t0, t1].map((t) => [c * n[0] + t * d[0], c * n[1] + t * d[1]]));
    }
    return lines;
  }

  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  /* points of a half ellipse from the right springing to the left one */
  const arc = (mid, spring, half, rise, n = 12) => Array.from({ length: n + 1 }, (_, k) => { const a = (Math.PI * k) / n; return [mid + half * Math.cos(a), spring + rise * Math.sin(a)]; });

  function facade({ bays = 5, floors = 3, seed = 1, plan = 'palazzo' } = {}) {
    if (!BAYS.includes(bays)) throw new RangeError(`facade: ${bays} bays; use 3, 5 or 7`);
    if (!Number.isInteger(floors) || floors < 1 || floors > FLOORS_MAX) throw new RangeError(`facade: ${floors} floors; use 1 to ${FLOORS_MAX}`);
    if (plan !== 'palazzo' && plan !== 'site') throw new RangeError(`facade: plan "${plan}"`);
    const style = Object.fromEntries(Object.entries(STYLES).map(([trait, of], i) => [trait, of[Math.floor(random(seed, 20 + i) * of.length)]]));
    const width = QUOIN_M * 2 + BAY_M * bays, centre = (bays - 1) / 2;
    // bay rhythm: all alike, a wider centre, or wider end pavilions; always symmetrical
    const wide = (bay) => (plan === 'palazzo' && ((style.rhythm === 'centre' && bay === centre) || (style.rhythm === 'ends' && (bay === 0 || bay === bays - 1))) ? 1.3 : 1);
    const cols = split(width, [{ name: 'quoin', size: QUOIN_M }, ...Array.from({ length: bays }, (_, bay) => ({ name: 'bay', flex: wide(bay) })), { name: 'quoin', size: QUOIN_M }]).filter((c) => c.name === 'bay');
    const marks = [];
    const add = (part, floor, stage, weight, pts, more) => marks.push({ part, floor, stage, weight, pts, ...more });
    const line = (part, floor, stage, weight, x0, y0, x1, y1, more) => add(part, floor, stage, weight, [[x0, y0], [x1, y1]], more);
    const box = (part, floor, stage, weight, x, y, w, h, more) => add(part, floor, stage, weight, rect(x, y, w, h), { closed: true, ...more });
    const shade = (part, floor, x, y, w, h, angle = 45, gap = 0.13, more) => {
      for (const pts of hatch(x, y, w, h, angle, gap)) add(part, floor, 5, 'detail', pts, { role: 'shade', ...more });
    };

    /* a window with its surround, glazing bars, sill, head and recess shade; h includes the arch */
    function sash(i, bay, x, sill, w, h, head) {
      const top = sill + h, mid = x + w / 2, own = { bay }, trim = { of: 'pediment', bay };
      const arched = head === 'arch', spring = arched ? top - w / 2 : top;
      if (arched) {
        add('window', i, 3, 'opening', [[x, sill], [x + w, sill], ...arc(mid, spring, w / 2, w / 2)], { closed: true, role: 'opening', bay });
      } else {
        box('window', i, 4, 'detail', x - 0.13, sill - 0.02, w + 0.26, h + 0.15, own);
        box('window', i, 3, 'opening', x, sill, w, h, { role: 'opening', bay });
      }
      line('window', i, 4, 'detail', mid, sill, mid, top, own);
      const bars = style.sash === 'casement' ? [0.72] : style.sash === 'small' ? [0.25, 0.5, 0.75] : [0.34, 0.68];
      for (const t of bars) line('window', i, 4, 'detail', x, sill + (spring - sill) * t, x + w, sill + (spring - sill) * t, own);
      if (style.sash === 'small') for (const u of [0.25, 0.75]) line('window', i, 4, 'detail', x + w * u, sill, x + w * u, spring, own);
      box('window', i, 4, 'opening', x - 0.24, sill - 0.14, w + 0.48, 0.14, own);
      // the recess is dark at the top and down the sun side
      shade('window', i, x, sill, w, spring - sill, 135, 0.2, own);
      shade('window', i, x, spring - 0.3, w, 0.3, 45, 0.1, own);
      shade('window', i, x + w - 0.16, sill, 0.16, spring - sill - 0.3, 90, 0.06, own);
      return { top, spring, mid };
    }

    /* what crowns a window: alternating pediments, a flat hood on brackets, or an archivolt with its keystone */
    function crown(i, bay, x, w, top, shape) {
      const mid = x + w / 2, half = w / 2 + 0.3, trim = { of: 'pediment', bay };
      if (shape === 'arch') {
        const spring = top - w / 2;
        add('pediment', i, 4, 'opening', arc(mid, spring, w / 2 + 0.17, w / 2 + 0.17), { shape, bay });
        add('pediment', i, 4, 'opening', [[mid - 0.09, top - 0.02], [mid + 0.09, top - 0.02], [mid + 0.14, top + 0.28], [mid - 0.14, top + 0.28]], { closed: true, shape, bay });
        for (const side of [-1, 1]) box('trim', i, 4, 'detail', mid + side * (w / 2 + 0.13) - 0.1, spring - 0.1, 0.2, 0.1, trim);
        return;
      }
      const py = top + 0.12, rise = 0.3;
      if (shape === 'hood') {
        box('pediment', i, 4, 'opening', mid - half, py + 0.08, half * 2, 0.16, { shape, bay });
        for (const side of [-1, 1]) add('trim', i, 4, 'detail', [[mid + side * (half - 0.08), py + 0.08], [mid + side * (half - 0.28), py + 0.08], [mid + side * (half - 0.28), py - 0.22]], { closed: true, ...trim });
      } else {
        const cap = shape === 'triangle' ? [[mid + half, py], [mid, py + rise], [mid - half, py]]
          : Array.from({ length: 9 }, (_, k) => { const u = 1 - k / 4; return [mid + u * half, py + rise * (1 - u * u)]; });
        add('pediment', i, 4, 'opening', [[mid - half, py], ...cap], { closed: true, shape, bay });
        line('trim', i, 4, 'detail', mid - half + 0.12, py + 0.07, mid + half - 0.12, py + 0.07, trim);
      }
      shade('trim', i, x - 0.13, py - 0.11, w + 0.26, 0.11, 45, 0.09, trim);
    }
    const headShape = (bay, swap) => (style.head === 'pediment' ? ((bay + swap) % 2 ? 'segment' : 'triangle') : style.head);

    const kinds = plan === 'site' ? Array(floors).fill('site') : ['base', 'noble', 'mezzanine', ...Array(floors).fill('upper'), 'cornice', 'parapet'];
    let y = 0;
    const levels = kinds.map((kind, index) => {
      const h = plan === 'site' ? SITE_STOREY_M : HEIGHTS[kind] * STOREY_M;
      const level = { index, kind, y, h };
      y += h;
      return level;
    });
    const height = y;

    line('ground', 0, 0, 'ground', -1.4, 0, width + 1.4, 0);
    for (const { index, y: fy, h } of levels) {
      line('outline', index, 1, 'profile', 0, fy, 0, fy + h);
      line('outline', index, 1, 'profile', width, fy, width, fy + h);
    }
    line('outline', levels.length - 1, 1, 'profile', 0, height, width, height);

    /* finished floors: shops, a piano nobile, banded upper floors, and the cornice that closes the top one */
    if (plan === 'site') {
      for (const { index: i, y: fy, h } of levels) {
        const top = i === floors - 1;
        box('slab', i, 2, 'opening', 0, fy + h - 0.3, width, 0.3);
        if (i > 1) line('band', i, 2, 'opening', 0, fy + 0.2, width, fy + 0.2);
        cols.forEach((c, bay) => {
          if (i === 0) {
            if (bay === centre) {
              add('door', i, 3, 'opening', [[c.at + 0.45, fy], [c.at + c.size - 0.45, fy], ...arc(c.at + c.size / 2, fy + 1.7, c.size / 2 - 0.45, 0.55)], { closed: true, role: 'opening', bay });
              return;
            }
            const x = c.at + 0.18, w = c.size - 0.36;
            box('shop', i, 3, 'opening', x, fy + 0.4, w, 1.8, { role: 'opening', bay });
            line('shop', i, 4, 'detail', x + w / 3, fy + 0.4, x + w / 3, fy + 2.2, { bay });
            line('shop', i, 4, 'detail', x, fy + 1.75, x + w, fy + 1.75, { bay });
            box('shop', i, 4, 'opening', c.at + 0.05, fy + 2.3, c.size - 0.1, 0.4, { bay });
            shade('shop', i, x, fy + 1.85, w, 0.35, 45, 0.14, { bay });
            return;
          }
          if (i === 1) {
            const w = 1.15, x = c.at + (c.size - w) / 2;
            sash(i, bay, x, fy + 0.3, w, 2.1, style.head);
            crown(i, bay, x, w, fy + 2.4, headShape(bay, 0));
            return;
          }
          if (top) { // the attic under the cornice
            const w = 0.9, x = c.at + (c.size - w) / 2;
            box('window', i, 3, 'opening', x, fy + 0.95, w, 0.9, { role: 'opening', bay });
            line('window', i, 4, 'detail', x + w / 2, fy + 0.95, x + w / 2, fy + 1.85, { bay });
            box('window', i, 4, 'opening', x - 0.15, fy + 0.83, w + 0.3, 0.12, { bay });
            return;
          }
          // every third floor is paired narrow lights, the rest single windows
          const paired = (i - 2) % 3 === 2, w = paired ? 0.6 : 1.1;
          for (const x of paired ? [c.at + c.size / 2 - 0.72, c.at + c.size / 2 + 0.12] : [c.at + (c.size - w) / 2]) {
            box('window', i, 3, 'opening', x, fy + 0.8, w, 1.7, { role: 'opening', bay });
            line('window', i, 4, 'detail', x + w / 2, fy + 0.8, x + w / 2, fy + 2.5, { bay });
            line('window', i, 4, 'detail', x, fy + 2.05, x + w, fy + 2.05, { bay });
            box('window', i, 4, 'opening', x - 0.1, fy + 0.68, w + 0.2, 0.12, { bay });
            shade('window', i, x, fy + 2.15, w, 0.35, 45, 0.14, { bay });
          }
        });
        if (top) {
          box('cornice', i, 4, 'profile', -0.55, fy + h - 0.28, width + 1.1, 0.28);
          for (let x = 0.05; x < width - 0.2; x += 0.45) box('cornice', i, 4, 'detail', x, fy + h - 0.55, 0.22, 0.27);
          shade('cornice', i, 0, fy + h - 0.75, width, 0.2, 45, 0.14);
        }
      }
      return { width, height, bays, floors: levels, marks, style };
    }

    const upperBays = floors * bays;
    const open_at = Math.floor(random(seed, 1) * upperBays), blind_at = (open_at + 1 + Math.floor(random(seed, 2) * (upperBays - 1))) % upperBays;
    let pedimented = 0, upper = 0;
    for (const { index: i, kind, y: fy, h } of levels) {
      if (kind !== 'parapet') line(kind, i, 2, 'opening', 0, fy + h, width, fy + h);

      // wall material goes down first, so the openings cover it
      if (kind === 'noble' || kind === 'mezzanine' || kind === 'upper') {
        // patches of three courses, breaking joint, as an engraver marks brick without drawing all of it
        if (style.wall === 'brick') for (let k = 0; k < width * h * 0.3; k++) {
          const x = 0.1 + random(seed, 30 + i, k) * (width - 0.7), by = fy + 0.15 + random(seed, 60 + i, k) * (h - 0.6);
          for (let c = 0; c < 3; c++) line('wall', i, 2, 'detail', x + (c % 2) * 0.17, by + c * 0.12, x + (c % 2) * 0.17 + 0.34, by + c * 0.12);
        }
        if (style.wall === 'banded') for (let dy = 0.6; dy < h - 0.2; dy += 0.75) for (const at of [dy, dy + 0.1]) line('wall', i, 2, 'detail', 0, fy + at, width, fy + at);
      }

      if (kind === 'base') {
        if (style.base === 'arcade') for (let j = 1; j * 0.5 < h - 0.2; j++) line('base', i, 2, 'detail', 0, fy + j * 0.5, width, fy + j * 0.5);
        if (style.base === 'square') for (const dy of [0.55, 0.7, h - 0.3]) line('base', i, 2, 'opening', 0, fy + dy, width, fy + dy);
        cols.forEach((c, bay) => {
          const door = bay === centre, shop = style.base === 'shops' && !door;
          const w = c.size * (door ? 0.66 : shop ? 0.84 : 0.56), x = c.at + (c.size - w) / 2, mid = c.at + c.size / 2;
          const sill = door ? fy : fy + (shop ? 0.45 : 0.9);
          const part = door ? 'door' : 'base', own = { of: part, bay };
          if (shop) {
            const head = fy + h - 1.05;
            box('base', i, 3, 'opening', x, sill, w, head - sill, { role: 'opening', bay });
            for (const u of [0.3, 0.7]) line('trim', i, 4, 'detail', x + w * u, sill, x + w * u, head, own);
            line('trim', i, 4, 'detail', x, head - 0.45, x + w, head - 0.45, own);
            box('trim', i, 4, 'opening', c.at + 0.06, head + 0.12, c.size - 0.12, 0.45, own);
            // some shops have their awning out
            if (random(seed, 6, bay) < 0.5) {
              add('trim', i, 4, 'opening', [[x, head + 0.12], [x + w, head + 0.12], [x + w + 0.2, head - 0.5], [x - 0.2, head - 0.5]], { closed: true, ...own });
              for (let k = 1; k < 8; k++) line('trim', i, 4, 'detail', x + (w * k) / 8, head + 0.12, x - 0.2 + ((w + 0.4) * k) / 8, head - 0.5, own);
            } else shade('trim', i, x, head - 0.25, w, 0.25, 45, 0.11, own);
            return;
          }
          // round arches in the arcade and over the door; flatter segments elsewhere
          const rise = style.base === 'square' && !door ? w * 0.14 : w / 2;
          const spring = fy + h - 0.55 - rise;
          add(part, i, 3, 'opening', [[x, sill], [x + w, sill], ...arc(mid, spring, w / 2, rise)], { closed: true, role: 'opening', bay });
          line('trim', i, 4, 'detail', mid, sill, mid, spring + rise, own);
          line('trim', i, 4, 'detail', x, spring, x + w, spring, own);
          // keystones are cut by hand: no two the same depth
          const key = 0.28 + random(seed, 3, bay) * 0.16;
          add('trim', i, 4, 'detail', [[mid - 0.12, spring + rise - 0.05], [mid + 0.12, spring + rise - 0.05], [mid + 0.18, spring + rise - 0.05 + key], [mid - 0.18, spring + rise - 0.05 + key]], { closed: true, ...own });
          if (door) for (const side of [x + w * 0.14, mid + w * 0.08]) { box('trim', i, 4, 'detail', side, sill + 0.2, w * 0.28, 1.1, own); box('trim', i, 4, 'detail', side, sill + 1.5, w * 0.28, Math.max(0.3, spring - sill - 1.7), own); }
          else for (let k = 1; k < 4; k++) line('trim', i, 4, 'detail', x + (w * k) / 4, sill, x + (w * k) / 4, spring, own);
          shade('trim', i, x, spring - 0.22, w, 0.22, 45, 0.11, own);
          shade('trim', i, x + w - 0.18, sill, 0.18, spring - sill - 0.22, 90, 0.07, own);
        });
      }

      if (kind === 'noble' || kind === 'upper') {
        const swap = pedimented++ % 2, noble = kind === 'noble';
        cols.forEach((c, bay) => {
          const w = noble ? 1.15 : 1.1, tall = noble ? w * 2.05 : w * 1.82;
          const x = c.at + (c.size - w) / 2, sill = fy + (noble && bay === centre ? 0.15 : 0.65), top = fy + 0.65 + tall;
          const { spring } = sash(i, bay, x, sill, w, top - sill, style.head);
          crown(i, bay, x, w, top, headShape(bay, swap));
          if (!noble) {
            const n = upper * bays + bay, own = { bay };
            if (n === blind_at) {
              for (let k = 0; k < 5; k++) line('window', i, 4, 'detail', x, spring - 0.16 * (k + 1), x + w, spring - 0.16 * (k + 1), { role: 'blind', bay });
              line('window', i, 4, 'opening', x, spring - 0.9, x + w, spring - 0.9, { role: 'blind', bay });
            }
            if (n === open_at) {
              const edge = x + w / 2 + w * 0.82;
              add('window', i, 4, 'opening', [[x + w, sill], [edge, sill - 0.16], [edge, spring - 0.2], [x + w, spring]], { closed: true, role: 'shutter-open', bay });
              for (let k = 1; k < 9; k++) line('window', i, 4, 'detail', x + w, sill + ((spring - sill) * k) / 9, edge, sill - 0.16 + ((spring - 0.04 - sill) * k) / 9, own);
            }
          }
        });
        if (noble) {
          const c = cols[centre], x = c.at - 0.1, w = c.size + 0.2;
          box('balcony', i, 4, 'opening', x, fy, w, 0.15, { bay: centre });
          line('balcony', i, 4, 'opening', x, fy + 1, x + w, fy + 1, { bay: centre });
          const own = { of: 'balcony', bay: centre };
          for (let k = 0; k <= 11; k++) line('trim', i, 4, 'detail', x + (w * k) / 11, fy + 0.15, x + (w * k) / 11, fy + 1, own);
          shade('trim', i, x, fy - 0.2, w, 0.2, 45, 0.1, own);
        } else upper++;
      }

      if (kind === 'mezzanine') cols.forEach((c, bay) => {
        const w = 1, x = c.at + (c.size - w) / 2, sill = fy + 0.45, tall = 1.2;
        box('mezzanine', i, 4, 'detail', x - 0.12, sill - 0.12, w + 0.24, tall + 0.24, { bay });
        box('mezzanine', i, 3, 'opening', x, sill, w, tall, { role: 'opening', bay });
        line('mezzanine', i, 4, 'detail', x + w / 2, sill, x + w / 2, sill + tall, { bay });
        shade('mezzanine', i, x, sill, w, tall, 135, 0.2, { bay });
        shade('mezzanine', i, x, sill + tall - 0.25, w, 0.25, 45, 0.1, { bay });
      });

      if (kind === 'cornice') {
        const eave = fy + h;
        box('cornice', i, 4, 'profile', -0.55, eave - 0.35, width + 1.1, 0.35);
        box('cornice', i, 4, 'opening', -0.3, eave - 0.55, width + 0.6, 0.2);
        if (style.cornice === 'dentil') for (let x = 0.05; x < width - 0.15; x += 0.34) box('cornice', i, 4, 'detail', x, eave - 0.8, 0.17, 0.25);
        // scrolled brackets in pairs on the piers between bays
        if (style.cornice === 'bracket') for (const at of [...cols.map((c) => c.at), width - QUOIN_M]) for (const x of [at - 0.26, at + 0.08]) {
          add('cornice', i, 4, 'opening', [[x, eave - 0.55], [x + 0.18, eave - 0.55], [x + 0.18, eave - 0.9], [x + 0.09, eave - 1.15], [x, eave - 0.9]], { closed: true });
        }
        if (style.cornice === 'moulded') for (const dy of [0.64, 0.72, 0.95]) line('cornice', i, 4, 'detail', 0, eave - dy, width, eave - dy);
        line('cornice', i, 4, 'detail', 0, eave - 0.8, width, eave - 0.8);
        shade('cornice', i, 0, eave - 1.1, width, 0.3, 45, 0.12);
      }

      if (kind === 'parapet' && style.roof === 'mansard') {
        add('parapet', i, 4, 'profile', [[0, fy], [width, fy], [width - 0.6, fy + h], [0.6, fy + h]], { closed: true });
        for (let dy = 0.18; dy < h - 0.1; dy += 0.18) line('parapet', i, 4, 'detail', (0.6 * dy) / h, fy + dy, width - (0.6 * dy) / h, fy + dy);
        cols.forEach((c, bay) => {
          if (bay % 2) return;
          const mid = c.at + c.size / 2;
          add('parapet', i, 4, 'opening', [[mid - 0.45, fy + 0.1], [mid + 0.45, fy + 0.1], [mid + 0.45, fy + 0.72], [mid, fy + h - 0.05], [mid - 0.45, fy + 0.72]], { closed: true });
          box('parapet', i, 4, 'detail', mid - 0.25, fy + 0.2, 0.5, 0.45);
        });
      } else if (kind === 'parapet') {
        box('parapet', i, 4, 'opening', -0.15, fy + h - 0.18, width + 0.3, 0.18);
        for (const c of cols) {
          box('parapet', i, 4, 'detail', c.at - 0.15, fy, 0.3, h - 0.18);
          if (style.roof === 'panels') box('parapet', i, 4, 'detail', c.at + 0.4, fy + 0.18, c.size - 0.8, h - 0.54);
          else for (let k = 1; k < 7; k++) line('parapet', i, 4, 'detail', c.at + 0.15 + ((c.size - 0.3) * k) / 7, fy + 0.1, c.at + 0.15 + ((c.size - 0.3) * k) / 7, fy + h - 0.18);
        }
      }
    }
    // corners: quoins alternate long and short, or a pilaster to each storey
    const top = levels.find((l) => l.kind === 'cornice').y - 0.6;
    if (style.corner === 'quoin') for (let k = 0, qy = levels[1].y; qy + 0.45 <= top && k < 200; k++, qy += 0.45) {
      const level = levels.findLast((l) => l.y <= qy + 1e-9);
      const w = k % 2 ? QUOIN_M * 0.55 : QUOIN_M * 0.85;
      box('quoin', level.index, 4, 'detail', 0, qy, w, 0.45);
      box('quoin', level.index, 4, 'detail', width - w, qy, w, 0.45);
    } else for (const level of levels.filter((l) => l.kind === 'noble' || l.kind === 'mezzanine' || l.kind === 'upper')) {
      for (const x of [0.12, width - 0.62]) {
        const foot = level.y + 0.1, head = Math.min(level.y + level.h - 0.1, top);
        box('quoin', level.index, 4, 'detail', x, foot, 0.5, 0.18);
        box('quoin', level.index, 4, 'detail', x + 0.08, foot + 0.18, 0.34, head - foot - 0.4);
        box('quoin', level.index, 4, 'detail', x, head - 0.22, 0.5, 0.22);
      }
    }
    return { width, height, bays, floors: levels, marks, style };
  }

  /* SVG path data for marks that share a style; X and Y map metres to the drawing's pixels */
  const path = (marks, X, Y) => marks.map((m) => `M${m.pts.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}${m.closed ? 'Z' : ''}`).join('');

  /* element helpers for the pieces; nothing here touches the DOM until it is called */
  const node = (tag, attrs, parent) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent?.append(el);
    return el;
  };
  const html = (tag, props, parent) => { const el = Object.assign(document.createElement(tag), props); parent?.append(el); return el; };

  g.structuresFacade = { split, hatch, facade, path, random, glazing, node, html };
})(globalThis);
