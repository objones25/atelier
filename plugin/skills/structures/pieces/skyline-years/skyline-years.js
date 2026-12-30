/* <skyline-years unit="m" noun="buildings" era="calendar" label="Chicago" ground="water">
     <table><thead>...</thead><tbody><tr data-start="1970"><th scope="row">Willis Tower</th><td>1974</td><td>442</td><td></td></tr>...</tbody></table>
   </skyline-years>
   One building for each dated item; height is size. Cells are name, date, size, removed. Load ../../assets/facade.js first.
   el.year is live. skylineYears.parse, .formOf, .formYear, .widthM, .building, .layout, .yearScale, .fit, .stateAt, .describe are pure. */
(function (g) {
  const { random, hatch, glazing, node, html } = g.structuresFacade;

  /* ---- data ---- */

  function when(text, what) {
    const m = /^(\d{4})(?:-(\d\d)(?:-(\d\d))?)?$/.exec(text);
    const [year, month, day] = m ? [+m[1], +(m[2] ?? 1), +(m[3] ?? 1)] : [];
    const d = new Date(Date.UTC(year, month - 1, day));
    if (!m || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) throw new RangeError(`skyline-years: ${what} "${text}" is not YYYY, YYYY-MM or YYYY-MM-DD`);
    return { year, t: year + (month - 1) / 12 + (day - 1) / 365 };
  }

  function parse(rows) {
    return rows.map((r) => {
      const name = String(r.name ?? '').trim();
      if (!name) throw new RangeError('skyline-years: a row has no name');
      const date = when(String(r.date ?? '').trim(), `${name}: date`);
      const raw = String(r.size ?? '').replace(/,/g, '').trim(), size = Number(raw);
      if (!raw || !Number.isFinite(size) || size < 0) throw new RangeError(`skyline-years: ${name}: size "${r.size}" is not a number of 0 or more`);
      const optional = (key) => {
        const text = String(r[key] ?? '').trim();
        return text && text !== '—' && text !== '-' ? when(text, `${name}: ${key}`) : null;
      };
      const removed = optional('removed'), start = optional('start');
      if (removed && removed.t < date.t) throw new RangeError(`skyline-years: ${name}: removed before its date`);
      if (start && start.t > date.t) throw new RangeError(`skyline-years: ${name}: started after its date`);
      return { name, ...date, size, removed: removed?.year ?? null, start: start?.year ?? null };
    });
  }

  function stateAt(item, year) {
    if (item.removed !== null && year >= item.removed) return 'removed';
    if (year >= item.year) return 'standing';
    return item.start !== null && year >= item.start ? 'building' : 'absent';
  }

  const amount = (size, unit) => `${size.toLocaleString('en-US', { maximumFractionDigits: 2 })}${unit ? `\u00a0${unit}` : ''}`;

  function describe(items, year, { unit = '', noun = 'items', gone = 'removed', shown = items.length } = {}) {
    const standing = items.filter((i) => stateAt(i, year) === 'standing');
    const removed = items.filter((i) => stateAt(i, year) === 'removed').length;
    const tail = shown < items.length ? `. ${shown} of ${items.length} drawn, the largest.` : '';
    if (!standing.length && !removed) return `By ${year}: no ${noun} yet${tail}`;
    const top = standing.reduce((a, b) => (b.size > a.size ? b : a), standing[0]);
    const count = `${standing.length} ${standing.length === 1 ? noun.replace(/s$/, '') : noun} standing`;
    return `By ${year}: ${count}${removed ? `, ${removed}\u00a0${gone}` : ''}${top ? `; ${unit === 'm' ? 'tallest' : 'largest'} ${top.name}, ${amount(top.size, unit)}` : ''}${tail}`;
  }

  /* ---- form: metres, x centred on the building, y up from the ground ---- */

  const formOf = (year) => (year <= 1915 ? 'block' : year <= 1949 ? 'setback' : year <= 1979 ? 'slab' : year <= 1999 ? 'crown' : 'taper');

  function formYear(t, [first, last], era = 'span') {
    if (era === 'calendar') return Math.floor(t);
    if (era !== 'span') throw new RangeError(`skyline-years: era "${era}"; use span or calendar`);
    return last > first ? Math.round(1885 + ((t - first) / (last - first)) * 140) : 1955;
  }

  // [height over width, narrowest, widest] in metres: design values
  const WIDTH = { block: [2.5, 16, 34], setback: [3.5, 20, 50], slab: [6, 20, 44], crown: [5.5, 24, 50], taper: [6.5, 22, 55] };
  function widthM(form, h, seed = 0) {
    const [ratio, lo, hi] = WIDTH[form], w = Math.min(hi, Math.max(lo, h / ratio));
    // slabs are the plain ones, so no two need be as wide as each other
    return form === 'slab' ? Math.max(14, w * (0.62 + 0.38 * random(seed, 30))) : w;
  }

  const BASE_M = 45, CROWN = 0.12, STREET_WALL_M = 46, STEP_UP_M = 12, STEP_IN_M = 4, TOP_WIDTH = 0.67, FACE = 0.2, DETAIL_PX = 13;

  function building({ form, h, w, seed = 0, px_per_m, px_x = px_per_m, plain = false }) {
    const marks = [], W = w / 2, tall = h >= BASE_M;
    const pick = (n, of) => of[Math.floor(random(seed, n) * of.length)];
    const poly = (kind, pts, closed = true) => marks.push({ kind, pts, closed });
    const rect = (kind, x0, x1, y0, y1) => poly(kind, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    const line = (kind, x0, y0, x1, y1) => poly(kind, [[x0, y0], [x1, y1]], false);
    const wide_px = w * px_x, detailed = !plain && wide_px >= DETAIL_PX;
    const shade = (x0, x1, y1, depth) => { if (detailed && x1 > x0 && y1 > depth) for (const pts of hatch(x0, y1 - depth, x1 - x0, depth, 45, Math.max(1, 2.5 / px_x))) poly('detail', pts, false); };

    /* the one return face, on the sun side, hatched upright */
    function face(y0, y1, half) {
      if (y1 - y0 <= 0) return;
      // too small or too crowded for hatching: the corner of the return face alone
      if (!detailed) { if (wide_px >= 7) line('opening', (1 - 2 * FACE) * half(y0), y0, (1 - 2 * FACE) * half(y1), y1); return; }
      const lines = Math.max(2, Math.floor((2 * half(y0) * FACE * px_x) / 2.6));
      for (let k = 0; k < lines; k++) { const u = 1 - (2 * FACE * (k + 0.5)) / lines; line('detail', u * half(y0), y0, u * half(y1), y1); }
      line('opening', (1 - 2 * FACE) * half(y0), y0, (1 - 2 * FACE) * half(y1), y1);
    }

    /* windows and the side face of one storey stack whose half width may change with height */
    function wall(y0, y1, half, type) {
      face(y0, y1, half);
      if (!detailed || y1 - y0 <= 0) return;
      if (type === 'piers') {
        const gap = Math.max(4, 5.5 / px_x), right = (1 - 2 * FACE) * half(y1);
        const head = Math.max(y0, y1 - 2);
        for (let x = -half(y1) + gap; x < right - gap / 3; x += gap) { line('detail', x, y0, x, head); line('detail', x + 1.6 / px_x, y0, x + 1.6 / px_x, head); }
        return;
      }
      const storey = form === 'block' || form === 'setback' ? 4 : 3.8;
      const pitch = Math.max(storey, 5.5 / px_per_m);
      for (let y = y0; y + pitch <= y1 + 1e-9 && marks.length < 4000; y += pitch) {
        const left = -half(y + pitch) + Math.min(1.2 / px_x, half(y + pitch) * 0.1), right = (1 - 2 * FACE) * half(y + pitch);
        for (const p of glazing(type, (right - left) * px_x, pitch * px_per_m)) rect('detail', left + p.x / px_x, left + (p.x + p.w) / px_x, y + p.y / px_per_m, y + (p.y + p.h) / px_per_m);
      }
    }
    const straight = (a) => () => a;

    if (form === 'block') {
      const lip = Math.min(2, h * 0.3), over = Math.min(1, W * 0.1), a = W - over, top = h - lip;
      rect('mass', -a, a, 0, top);
      rect('mass', -W, W, top, h);
      const base = Math.min(8, top * 0.4);
      line('opening', -a, base, a, base);
      line('detail', -a, base + Math.min(0.8, top * 0.05), a, base + Math.min(0.8, top * 0.05));
      shade(-a, a, top, Math.min(1.8, top * 0.1));
      wall(base + 1, top - 2, straight(a), 'punched');
      // bays that stand a metre proud of the wall, each with its shadow line
      if (detailed) for (let k = -1; k <= 1; k++) {
        const c = k * 0.62 * a, half = (pick(4, [0.22, 0.2]) * w) / 2;
        for (const x of [c - half, c + half, Math.min(a, c + half + 1)]) line('opening', x, base, x, top - lip);
      }
    } else if (form === 'setback') {
      const c = h * CROWN, top = h - c;
      let y = tall ? Math.min(STREET_WALL_M, top) : top, half = W;
      const bays = pick(14, ['punched', 'piers']);
      rect('mass', -W, W, 0, y);
      wall(0, y, straight(W), bays);
      for (let i = 0; i < 40 && half - STEP_IN_M >= W / 2 - 1e-9 && y + STEP_UP_M <= top; i++) {
        shade(-half, half, y, 1.5);
        half -= STEP_IN_M;
        rect('mass', -half, half, y, y + STEP_UP_M);
        wall(y, y + STEP_UP_M, straight(half), bays);
        y += STEP_UP_M;
      }
      if (tall && y < top) {
        shade(-half, half, y, 1.5);
        half = W / 2;
        rect('mass', -half, half, y, top);
        wall(y, top, straight(half), bays);
      }
      if (pick(5, [0, 1])) {
        poly('mass', [[-half, top], [half, top], [0, h]]);
        line('detail', 0, top, 0, h);
        for (let k = 1; detailed && k < 4; k++) line('detail', (half * k) / 8, top, 0, h);
      } else for (let k = 0; k < 3; k++) {
        const s = half * (0.78 - k * 0.24);
        rect('mass', -s, s, top + (c * k) / 3, k === 2 ? h : top + (c * (k + 1)) / 3);
      }
    } else if (form === 'slab') {
      const legs = Math.min(7.6, h * 0.2), plant = Math.min(4, h * 0.1);
      const cap = pick(15, ['plant', 'penthouse', 'step', 'pair']), body = cap === 'plant' || cap === 'step' ? h : h - Math.min(h * 0.05, 14);
      const side = pick(16, [-1, 1]);
      if (cap === 'step') {
        // one end stops short of the other
        const low = h - Math.min(h * 0.07, 22);
        poly('mass', [[-W, legs], [W, legs], [W, side > 0 ? low : h], [0, side > 0 ? low : h], [0, side > 0 ? h : low], [-W, side > 0 ? h : low]]);
      } else rect('mass', -W, W, legs, body);
      if (cap === 'penthouse') rect('mass', side > 0 ? -W * 0.15 : -W * 0.75, side > 0 ? W * 0.75 : W * 0.15, body, h);
      if (cap === 'pair') for (const at of [-0.5, 0.5]) rect('mass', (at - 0.28) * W, (at + 0.28) * W, body, h);
      const columns = Math.max(2, Math.min(5, Math.round(wide_px / 9)));
      for (let k = 0; k <= columns; k++) { const x = -W * 0.92 + (1.84 * W * k) / columns; line('profile', x, 0, x, legs); }
      if (cap === 'plant') line('opening', -W, h - plant, W, h - plant);
      if (detailed) {
        // lines run one way only, never crossed into a grid
        const skin = pick(13, ['ribbons', 'mullions', 'core']), right = W * (1 - 2 * FACE);
        const top = Math.min(body, h - Math.min(h * 0.07, 22)) - plant;
        if (skin === 'ribbons') for (let y = legs + Math.max(7.6, 14 / px_per_m); y < top; y += Math.max(7.6, 14 / px_per_m)) line('detail', -W, y, right, y);
        else if (skin === 'mullions') for (let x = -W + 9 / px_x; x < right - 4 / px_x; x += 9 / px_x) line('detail', x, legs, x, top);
        else {
          // a blank wall with one stack of windows
          const mid = -W * 0.2, a = W * 0.24;
          line('opening', mid - a, legs, mid - a, top);
          line('opening', mid + a, legs, mid + a, top);
          for (let y = legs + Math.max(3.8, 9 / px_per_m); y < top; y += Math.max(3.8, 9 / px_per_m)) line('detail', mid - a, y, mid + a, y);
        }
        face(legs, top, straight(W));
      }
    } else if (form === 'crown') {
      const c = h * CROWN, top = h - c, notch = tall ? h * 0.75 : top, a = tall ? W * 0.84 : W;
      rect('mass', -W, W, 0, notch);
      const type = pick(7, ['punched', 'banded']);
      wall(0, notch, straight(W), type);
      if (tall) {
        shade(-W, W, notch, 1.5);
        rect('mass', -a, a, notch, top);
        wall(notch, top - 1, straight(a), type);
      }
      const kind = tall ? pick(8, ['pediment', 'chevrons', 'lanterns', 'drum']) : 'gable';
      if (kind === 'pediment') {
        const r = a * 0.3, deep = Math.min(c * 0.62, r * (px_x / px_per_m));
        poly('mass', [[-a, top], [a, top], [a, top + c * 0.3], [r, h], ...Array.from({ length: 9 }, (_, k) => { const t = (Math.PI * k) / 8; return [r * Math.cos(t), h - deep * Math.sin(t)]; }), [-r, h], [-a, top + c * 0.3]]);
      } else if (kind === 'lanterns') {
        for (const at of [-0.76, -0.27, 0.27, 0.76]) {
          const x = at * a, s = a * 0.17;
          rect('mass', x - s, x + s, top, top + c * 0.55);
          poly('mass', [[x - s, top + c * 0.55], [x + s, top + c * 0.55], [x, h]]);
        }
      } else if (kind === 'drum') {
        const r = a * 0.72, spring = top + c * 0.5;
        rect('mass', -r, r, top, spring);
        poly('mass', Array.from({ length: 13 }, (_, k) => { const t = (Math.PI * k) / 12; return [r * Math.cos(t), k === 6 ? h : spring + (h - spring) * Math.sin(t)]; }));
        for (let k = 1; detailed && k < 6; k++) line('detail', -r + (r * k) / 3, top, -r + (r * k) / 3, spring);
      } else {
        poly('mass', [[-a, top], [a, top], [0, h]]);
        if (kind === 'chevrons') for (const u of [0.3, 0.6]) poly('opening', [[-a * (1 - u), top], [0, top + c * (1 - u)], [a * (1 - u), top]], false);
      }
    } else {
      // every tower after 2000 leans in, the bundled tubes as one
      const half = (y) => (tall ? W * (1 - ((1 - TOP_WIDTH) * y) / h) : W);
      const rake = (u, y0, y1, kind = 'detail') => line(kind, u * half(y0), y0, u * half(y1), y1);
      if (tall && random(seed, 10) < 0.35) {
        // three tubes, two of them stopping short
        const heights = pick(11, [[0.74, 1, 0.86], [0.86, 1, 0.68], [1, 0.82, 0.64]]);
        heights.forEach((share, k) => {
          const u0 = -1 + (2 * k) / 3, u1 = u0 + 2 / 3, y = h * share;
          poly('mass', [[u0 * half(0), 0], [u1 * half(0), 0], [u1 * half(y), y], [u0 * half(y), y]]);
          if (detailed) rake(u0 + 1 / 3, 0, y * 0.97);
          if (detailed && k === 2) for (const u of [0.86, 0.93]) rake(u, 0, y);
        });
      } else {
        const cut = h * (tall ? 0.95 : 0.93), screen = tall && random(seed, 12) < 0.35;
        if (screen) {
          poly('mass', [[-half(0), 0], [half(0), 0], [half(cut), cut], [-half(cut), cut]]);
          // an open screen above the roof: posts and a rail
          for (const u of [-1, -0.33, 0.33, 1]) line('profile', u * half(cut), cut, u * half(h), h);
          line('opening', -half(h), h, half(h), h);
        } else {
          poly('mass', [[-half(0), 0], [half(0), 0], [half(h), h], [-half(cut), cut]]);
        }
        if (detailed) {
          const n = Math.max(2, Math.floor(wide_px / 9)), banded = random(seed, 9) < 0.5;
          for (let k = 1; k < n; k++) rake(-1 + (2 * k) / n * (1 - FACE), 0, cut * 0.98, banded && k > 1 ? 'detail' : 'opening');
          // plant floors, a pair of lines apiece
          if (banded) for (const at of [0.34, 0.67]) for (const y of [h * at, h * at + Math.min(3 / px_per_m, h * 0.02)]) line('detail', -half(y), y, half(y), y);
          face(0, cut * 0.98, half);
        }
      }
    }
    return marks;
  }

  /* ---- layout: date order, and a year scale bent to fit between the buildings ---- */

  // a shorter neighbour of about the same years may stand in front: it takes at most a quarter of the taller width
  function apart(a, b, gap) {
    const [low, high] = a.h < b.h ? [a, b] : [b, a];
    return (a.w + b.w) / 2 + (low.h < 0.75 * high.h && b.year - a.year <= 2 ? -Math.min(0.25 * high.w, 0.5 * low.w) : gap);
  }
  const offsets = (items, gap) => items.reduce((d, item, i) => (i ? [...d, d[i - 1] + apart(items[i - 1], item, gap)] : [0]), []);

  /* x of each centre: the room left over is shared out by the time between neighbours, so quiet years are gaps. null if it cannot fit */
  function layout(items, W, gap) {
    const d = offsets(items, gap), t = (i) => items[i].t ?? items[i].year;
    const free = W - d.at(-1) - (items[0].w + items.at(-1).w) / 2, time = t(items.length - 1) - t(0);
    if (free < -1e-9) return null;
    return d.map((at, i) => items[0].w / 2 + at + (time > 0 ? (free * (t(i) - t(0))) / time : free / 2));
  }

  /* year -> x, piecewise linear: each year begins between the last building before it and the first one in it */
  function yearScale(items, x) {
    const marks = [[items[0].year, x[0] - items[0].w / 2]];
    for (let i = 1; i < items.length; i++) {
      const a = items[i - 1], b = items[i];
      if (b.year === a.year) continue;
      const end = x[i - 1] + a.w / 2, start = x[i] - b.w / 2;
      const between = x[i - 1] + ((x[i] - x[i - 1]) * a.w) / (a.w + b.w);
      if (b.year === a.year + 1 || end >= start) marks.push([a.year + 1, between], [b.year, between]);
      else marks.push([a.year + 1, end], [b.year, start]);
    }
    marks.push([items.at(-1).year + 1, x.at(-1) + items.at(-1).w / 2]);
    return (year) => {
      const i = marks.findIndex(([y]) => y >= year);
      if (i <= 0) return i ? marks.at(-1)[1] : marks[0][1];
      const [y0, x0] = marks[i - 1], [y1, x1] = marks[i];
      return y1 > y0 ? x0 + ((x1 - x0) * (year - y0)) / (y1 - y0) : x1;
    };
  }

  const ROOM = 0.8, GAP_PX = 1, MIN_PX = 3;

  /* widths narrow to leave room for quiet years; when even 3 px each will not do, only the tallest are drawn */
  function fit(items, W) {
    const perYear = new Map();
    for (const { year } of items) perYear.set(year, (perYear.get(year) ?? 0) + 1);
    for (const [year, n] of perYear) if (n * (MIN_PX + GAP_PX) > W) throw new RangeError(`skyline-years: ${n} items in ${year} need a wider element`);
    const byHeight = items.map((_, i) => i).sort((a, b) => items[b].h - items[a].h);
    for (let n = items.length; n > 0; n--) {
      const shown = byHeight.slice(0, n).sort((a, b) => a - b);
      let k = 1, placed;
      for (let pass = 0; pass < 8; pass++) {
        placed = shown.map((i) => ({ ...items[i], w: Math.max(MIN_PX, items[i].w * k) }));
        const need = offsets(placed, GAP_PX).at(-1) + (placed[0].w + placed.at(-1).w) / 2;
        if (need <= ROOM * W + 0.5) break;
        k *= (ROOM * W) / need;
      }
      const x = layout(placed, W, GAP_PX);
      if (x) return { shown, x, w: placed.map((p) => p.w), k };
    }
    return { shown: [], x: [], w: [], k: 1 };
  }

  /* ---- the small drawing: pixels, a few silhouettes that say "city" on their own ---- */

  const SMALL_W = { block: 10, setback: 12, slab: 7, crown: 8, taper: 9 };

  function silhouette(form, h, w) {
    const a = w / 2, box = (half, y0, y1) => [[-half, y0], [half, y0], [half, y1], [-half, y1]];
    if (form === 'block') return [box(a * 0.8, 0, h * 0.8), box(a, h * 0.8, h)];
    if (form === 'setback') return [box(a, 0, h * 0.42), box(a * 0.66, h * 0.42, h * 0.62), box(a * 0.36, h * 0.62, h * 0.76), [[-a * 0.3, h * 0.76], [a * 0.3, h * 0.76], [0, h]]];
    if (form === 'slab') return [[[-a, 0], [a, 0], [a, h], [0, h], [0, h * 0.93], [-a, h * 0.93]]];
    if (form === 'crown') return [box(a, 0, h * 0.82), [[-a, h * 0.82], [a, h * 0.82], [0, h]]];
    return [[[-a, 0], [a, 0], [a * 0.35, h], [-a * 0.35, h * 0.9]]];
  }

  /* the tallest of each form, then the tallest of the rest */
  function cast(forms, n) {
    const byHeight = [...forms.keys()].sort((a, b) => forms[b].h - forms[a].h);
    const first = byHeight.filter((i, k) => byHeight.findIndex((j) => forms[j].form === forms[i].form) === k);
    const rest = byHeight.filter((i) => !first.includes(i) && forms[i].form !== 'slab');
    return [...first, ...rest].slice(0, n).sort((a, b) => a - b);
  }

  g.skylineYears = { parse, stateAt, describe, formOf, formYear, widthM, building, layout, yearScale, fit };
  if (!g.customElements) return;

  /* ---- element ---- */

  const PLAY_MS = 10000, YEAR_MS_MIN = 180, YEAR_MS_MAX = 1000, RISE_MAX = 5, NOTIONAL_M = 400, COMPACT_PX = 200, NARROW_PX = 640, HIT_PX = 12, MARK_PX = 40, SMALL_MAX = 6;
  const nameSeed = (name) => [...name].reduce((s, c) => (Math.imul(s, 31) + c.charCodeAt(0)) | 0, 7);
  // 2 serves up to 2.5, or a scale to 8 or 9 would have one mark, at 5
  const niceStep = (v) => { const unit = 10 ** Math.floor(Math.log10(v)); return unit * [[1, 1], [2.5, 2], [5, 5], [10, 10]].find(([most]) => most * unit >= v)[1]; };

  class SkylineYears extends HTMLElement {
    static observedAttributes = ['unit', 'noun', 'removed', 'era', 'label', 'ground', 'year'];

    get options() { return { unit: this.getAttribute('unit') ?? '', noun: this.getAttribute('noun') ?? 'items', gone: this.getAttribute('removed') || 'removed' }; }
    get motionless() {
      return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-4')) === 0;
    }
    get year() { return this._year; }
    set year(v) {
      const year = Math.min(this.last, Math.max(this.first, Math.round(Number(v))));
      if (!Number.isFinite(year)) throw new TypeError(`<skyline-years> year "${v}" is not a number`);
      if (year === this._year) return;
      const before = this._year;
      this._year = year;
      this.show(year > before);
    }
    describe() {
      if (this.hasAttribute('data-error')) return this.summary.textContent;
      return describe(this.items, this.year, { ...this.options, shown: this.geometry?.compact ? undefined : this.shown?.length });
    }

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      // moved during parsing, it has two DOMContentLoaded listeners waiting
      if (this.abort) return;
      const fresh = !this.drawing;
      if (fresh) this.build();
      this.abort = new AbortController();
      const signal = this.abort.signal;
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.render(), { signal });
      document.addEventListener('visibilitychange', () => document.hidden && this.stop(), { signal });
      // labels and the left margin are sized from text, first measured in the fallback font
      document.fonts.addEventListener('loadingdone', () => this.render(), { signal });
      // or before the stylesheet that names the font; a link's load does not bubble
      document.addEventListener('load', (e) => { if (e.target.localName === 'link' && this.type() !== this.drawnType) this.render(); }, { capture: true, signal });
      this.offTheme = g.atelier?.onTheme(() => this.render());
      this.io = new IntersectionObserver((e) => { if (!e.at(-1).isIntersecting) this.stop(); });
      this.io.observe(this);
      this.ro = new ResizeObserver(() => { if (this.drawing.clientWidth !== this.width_px) this.render(); });
      this.ro.observe(this.drawing);
      if (fresh) {
        // el.year set before the element was defined is an own property hiding the accessor
        const early = Object.hasOwn(this, 'year') ? this.year : this.getAttribute('year');
        delete this.year;
        if (early !== null) this.year = early;
      }
      this.render();
    }

    disconnectedCallback() {
      this.stop();
      this.abort?.abort();
      this.abort = null;
      this.io?.disconnect();
      this.ro?.disconnect();
      this.offTheme?.();
    }

    attributeChangedCallback(name, old, value) {
      if (!this.drawing || old === value) return;
      if (name === 'year') { this.year = value ?? this.last; return; }
      this.read();
      if (this.abort) this.render();
    }

    read() {
      const rows = [...this.table.querySelectorAll(':scope > tbody > tr')].map((tr) => {
        const [name, date, size, removed] = [...tr.cells].map((c) => c.textContent);
        return { name, date, size, removed, start: tr.dataset.start };
      });
      this.items = parse(rows).sort((a, b) => a.t - b.t);
      // rows are counted as authored, for the text twin and data-i
      if (!this.items.length) throw new RangeError('<skyline-years> the table has no rows');
      this.first = Math.min(...this.items.map((i) => i.start ?? i.year));
      this.last = Math.max(...this.items.map((i) => Math.max(i.year, i.removed ?? i.year)));
      this.range.min = this.first;
      this.range.max = this.last;
    }

    build() {
      this.table = this.querySelector(':scope > table');
      if (!this.table) throw new TypeError('<skyline-years> needs a <table> child');
      const head = html('div', { className: 'skyline-years__head' });
      this.heading = html('span', { className: 'skyline-years__title' }, head);
      this.summary = html('span', { className: 'skyline-years__summary' }, head);
      this.summary.setAttribute('aria-live', 'polite');
      this.drawing = html('div', { className: 'skyline-years__drawing' });
      this.svg = node('svg', { role: 'group' }, this.drawing);
      const controls = html('div', { className: 'skyline-years__controls' });
      this.button = html('button', { type: 'button', className: 'skyline-years__play', textContent: 'Play years' }, controls);
      const field = html('label', { className: 'skyline-years__scrub' }, controls);
      html('span', { textContent: 'Year' }, field);
      this.range = html('input', { type: 'range', step: 1 }, field);
      this.output = html('output', {}, field);
      // an output is a live region unless told otherwise, and this one ticks during play
      this.output.setAttribute('aria-live', 'off');
      this.readout = html('p', { className: 'skyline-years__readout' });
      this.note = html('p', { className: 'skyline-years__note' });
      const data = html('details', { className: 'skyline-years__data' });
      html('summary', { textContent: 'Table' }, data);
      html('div', {}, data).append(this.table);
      this.append(head, this.drawing, controls, this.readout, this.note, data);
      this.read();
      this._year = this.last;
      this.range.addEventListener('input', () => { this.stop(); this.year = this.range.value; });
      this.button.addEventListener('click', () => (this.timer ? this.stop() : this.play()));
      this.svg.addEventListener('keydown', (e) => this.key(e));
      const at = (e) => e.target.closest?.('.skyline-years__hit')?.dataset.i;
      this.svg.addEventListener('focusin', (e) => { const i = at(e); if (i !== undefined) { this.focused = this.sel = Number(i); this.mark(); } });
      this.svg.addEventListener('focusout', () => { this.focused = null; this.mark(); });
      this.svg.addEventListener('pointerover', (e) => { this.hovered = at(e) === undefined ? null : Number(at(e)); this.mark(); });
      this.svg.addEventListener('pointerleave', () => { this.hovered = null; this.mark(); });
    }

    play() {
      if (this.motionless) return;
      this.summary.removeAttribute('aria-live');
      if (this.year >= this.last) this.year = this.first;
      this.button.textContent = 'Pause';
      this.timer = setInterval(() => { this.year += 1; if (this.year >= this.last) this.stop(); }, Math.min(YEAR_MS_MAX, Math.max(YEAR_MS_MIN, PLAY_MS / (this.last - this.first))));
    }

    stop() {
      if (!this.timer) return;
      clearInterval(this.timer);
      this.timer = null;
      this.button.textContent = 'Play years';
      this.summary.setAttribute('aria-live', 'polite');
    }

    key(e) {
      const open = this.shown.filter((i) => stateAt(this.items[i], this.year) !== 'absent');
      const at = open.indexOf(this.sel);
      const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: open.length - 1 }[e.key];
      if (to === undefined || !open.length) return;
      e.preventDefault();
      this.sel = open[Math.min(open.length - 1, Math.max(0, to))];
      this.parts[this.sel].hit.focus();
      this.mark();
    }

    /* everything that depends on the data and the width; the year only toggles what is already drawn */
    render() {
      const W = this.drawing.clientWidth;
      this.width_px = W;
      if (!W) return;
      this.stopIfMotionless();
      const compact = W < COMPACT_PX, narrow = !compact && W <= NARROW_PX, stroke = narrow ? 1.25 : 1.75;
      this.toggleAttribute('data-compact', compact);
      this.toggleAttribute('data-narrow', narrow);
      const items = this.items, { unit } = this.options;
      const max = Math.max(...items.map((i) => i.size)) || 1;
      const ticks = compact ? [] : this.ticks(max);
      const left = compact ? 0 : this.margin(ticks, unit), right = compact ? 0 : 6, PW = W - left - right;
      const plot = Math.round(compact ? W * 0.72 : W <= 640 ? Math.min(270, W * 0.75) : Math.min(430, W * 0.36));
      const top = compact ? 1 : 70, ground = top + plot;
      const water = this.getAttribute('ground') === 'water' ? (compact ? 3 : 14) : compact ? 1 : 7;
      const H = ground + water + (compact ? 1 : 30);
      this.scale = plot / max; // px per unit of size: fixed for the whole data set
      const metres = (size) => (unit === 'm' ? size : (size / max) * NOTIONAL_M);
      const px_per_m = plot / metres(max);
      const t0 = Math.min(...items.map((i) => i.t)), t1 = Math.max(...items.map((i) => i.t));
      const era = this.getAttribute('era') ?? 'span';
      const forms = items.map((item) => {
        const h = metres(item.size), form = formOf(formYear(item.t, [t0, t1], era));
        return { item, h, form, w: widthM(form, h, nameSeed(item.name)) };
      });
      const sized = (f, w) => ({ t: f.item.t, year: f.item.year, h: f.h, w });
      let placed;
      if (compact) {
        const standing = forms.map((f, i) => ({ ...f, i })).filter((f) => f.item.removed === null && f.item.size * this.scale >= 2);
        const picked = cast(standing, Math.min(SMALL_MAX, Math.floor(W / 9))).map((k) => standing[k]);
        const k = Math.min(1.4, (0.72 * W) / picked.reduce((sum, f) => sum + SMALL_W[f.form], 0));
        // equal heights in the call: nothing overlaps here
        const boxes = picked.map((f) => ({ ...sized(f, Math.max(4, SMALL_W[f.form] * k)), h: 1 }));
        placed = { shown: picked.map((f) => f.i), w: boxes.map((b) => b.w), x: boxes.length ? layout(boxes, PW, 1.5) ?? [] : [] };
      } else try {
        placed = fit(forms.map((f) => sized(f, f.w * px_per_m)), PW);
      } catch (error) {
        this.fail(error);
        throw error;
      }
      this.removeAttribute('data-error');
      this.shown = placed.shown;
      let points = placed.shown.map((i, n) => sized(forms[i], placed.w[n])), xs = placed.x;
      if (!compact && points.length) {
        const end = (year) => ({ t: year, year, h: 0, w: 0 });
        const lead = this.first < points[0].year ? [end(this.first)] : [], tail = this.last > points.at(-1).year ? [end(this.last)] : [];
        const all = [...lead, ...points, ...tail], x = layout(all, PW, GAP_PX);
        // shortcut: with no spare pixel the outside years get no room; reserve it inside fit() if that is ever seen
        if (x) { points = all; xs = x; placed.x = x.slice(lead.length, x.length - tail.length); }
      }
      this.geometry = { left, ground, top, W, compact };

      this.drawnType = this.type();
      const svg = this.svg, active = this.getRootNode().activeElement;
      const held = svg.contains(active) ? active.dataset.i : null;
      svg.replaceChildren();
      for (const [k, v] of Object.entries({ viewBox: `0 0 ${W} ${H}`, width: W, height: H })) svg.setAttribute(k, v);
      svg.setAttribute('aria-label', `${this.getAttribute('label') || 'Skyline'}: ${this.options.noun} by date, height shows size${compact ? `. ${describe(items, this.year, this.options)}` : ''}`);
      const d = (pts, closed, X, Y) => `M${pts.map(([x, y]) => `${X(x).toFixed(2)} ${Y(y).toFixed(2)}`).join('L')}${closed ? 'Z' : ''}`;

      if (!compact) this.scaleBar(svg, ticks, { left, max, plot, ground, unit });
      this.parts = [];
      const hits = [];
      placed.shown.forEach((i, n) => {
        const { item, h, form, w } = forms[i];
        const cx = left + placed.x[n], wpx = placed.w[n], px_x = wpx / w, hpx = item.size * this.scale;
        // the outline's stroke ends on the value, so the drawing is inset by half of it
        const inked = compact || hpx < 2 * stroke ? hpx : hpx - stroke / 2;
        const X = (x) => cx + x * px_x, Y = (y) => ground - (h ? (y / h) * inked : 0);
        const marks = compact ? silhouette(form, h, w).map((pts) => ({ kind: 'mass', pts, closed: true }))
          : h ? building({ form, h, w, seed: nameSeed(item.name), px_per_m, px_x, plain: narrow }) : [];
        const group = node('g', { class: 'skyline-years__building', 'data-i': i, 'data-form': form });
        if (hpx < 2 * stroke) group.toggleAttribute('data-tiny', true);
        const half = wpx / 2;
        node('path', { class: 'skyline-years__foot', d: `M${cx - half} ${ground - 3}H${cx + half}V${ground}H${cx - half}Z` }, group);
        const mass = marks.filter((m) => m.kind === 'mass').map((m) => d(m.pts, true, X, Y)).join('');
        node('path', { class: 'skyline-years__ghost', d: mass }, group);
        node('path', { class: 'skyline-years__scaffold', d: compact ? '' : hatch(cx - half, ground - hpx / 2, wpx, hpx / 2 || 1, 45, 4).map((pts) => d(pts, false, (x) => x, (y) => y)).join('') }, group);
        const solid = node('g', { class: 'skyline-years__solid' }, group);
        node('path', { class: 'skyline-years__mass', d: mass }, solid);
        for (const kind of compact ? [] : ['profile', 'opening', 'detail']) {
          const path = marks.filter((m) => m.kind === kind).map((m) => d(m.pts, m.closed, X, Y)).join('');
          if (path) node('path', { class: `skyline-years__${kind}`, d: path }, solid);
        }
        solid.addEventListener('animationend', () => group.removeAttribute('data-rising'));
        const hit = node('g', { class: 'skyline-years__hit', 'data-i': i, role: 'img', tabindex: -1 });
        const hw = Math.max(HIT_PX, wpx), hh = Math.max(HIT_PX, hpx);
        node('rect', { x: cx - hw / 2, y: ground - hh, width: hw, height: hh }, hit);
        this.parts[i] = { group, hit, cx, w: wpx, roof: ground - hpx, h: hpx };
        hits.push(i);
      });
      // taller behind, shorter in front
      hits.sort((a, b) => this.parts[b].h - this.parts[a].h);
      const back = node('g', {}, svg);
      for (const i of hits) back.append(this.parts[i].group);
      this.ground(svg, W, left, ground, water, compact);
      this.axis = node('g', { class: 'skyline-years__axis' }, svg);
      this.labels = node('g', { class: 'skyline-years__labels', 'aria-hidden': 'true' }, svg);
      const front = node('g', {}, svg);
      for (const i of hits) front.append(this.parts[i].hit);
      this.at = null;
      if (!compact && placed.shown.length) {
        const scale = yearScale(points, xs);
        this.at = (year) => left + scale(year);
        this.drawAxis(ground + water);
      }

      this.heading.textContent = this.getAttribute('label') || '';
      this.button.hidden = this.motionless;
      this.note.textContent = `Height shows size. Width and architecture are drawing, not portraits; forms follow ${era === 'calendar' ? 'the year built' : 'the data\u2019s own span, first date to last, not the calendar'}. The year scale is not even: each building takes room, and the space between grows with the time between.`;
      this.show(false);
      if (held !== null) (this.parts[held] ?? this.parts[this.sel])?.hit.focus({ preventScroll: true });
    }

    /* said on the page too: a throw alone would leave a blank box */
    fail(error) {
      this.stop();
      this.parts = null;
      this.svg.replaceChildren();
      this.toggleAttribute('data-error', true);
      this.heading.textContent = this.getAttribute('label') || '';
      this.summary.textContent = error.message.replace(/^skyline-years:\s*/, '');
      this.readout.textContent = '';
    }

    /* what the labels' measurements depend on */
    type() { const s = getComputedStyle(this); return ['--text-xs', '--font-mono', '--font-body'].map((k) => s.getPropertyValue(k)).join(); }

    stopIfMotionless() { if (this.motionless) this.stop(); }

    ticks(max) {
      const step = niceStep(max / 4), ticks = [];
      for (let v = 0, i = 0; v <= max * 1.0001 && i < 12; v += step, i++) ticks.push([v, Number(v.toPrecision(6)).toLocaleString('en-US')]);
      return ticks;
    }

    /* room for the widest figure left of the ticks, and for the unit centred over the rule */
    margin(ticks, unit) {
      const probe = node('text', {}, this.svg);
      const width = (text) => { probe.textContent = text; return probe.getComputedTextLength(); };
      const figures = Math.max(...ticks.map(([, text]) => width(text))), name = width(unit);
      probe.remove();
      return Math.ceil(Math.max(46, figures + 19, name / 2 + 12));
    }

    scaleBar(svg, ticks, { left, max, plot, ground, unit }) {
      const g_ = node('g', { class: 'skyline-years__scale', 'aria-hidden': 'true' }, svg), rule = left - 12;
      let d = `M${rule} ${ground}V${ground - plot}`;
      for (const [v, text] of ticks) {
        const y = ground - (v * plot) / max;
        d += `M${rule - 4} ${y}H${rule + 4}`;
        node('text', { x: rule - 7, y: y + 3.5, 'text-anchor': 'end' }, g_).textContent = text;
      }
      node('text', { x: rule, y: ground - plot - 9, 'text-anchor': 'middle' }, g_).textContent = unit;
      node('path', { d }, g_);
    }

    ground(svg, W, left, ground, water, compact) {
      node('path', { class: 'skyline-years__ground', d: `M${compact ? 0 : left - 4} ${ground + (compact ? 0.5 : 1)}H${W}` }, svg);
      if (compact) return;
      let d = '';
      if (this.getAttribute('ground') === 'water') {
        // broken level rules that thin with depth
        (this.geometry.W <= NARROW_PX ? [6] : [4.5, 8.5, 13]).forEach((dy, row) => {
          for (let x = left + random(row, 1) * 20, k = 0; x < W && k < 200; k++) {
            const len = 8 + random(row, k, 2) * (34 - row * 9);
            d += `M${x.toFixed(1)} ${ground + dy}h${Math.min(len, W - x).toFixed(1)}`;
            x += len + 6 + random(row, k, 3) * (14 + row * 22);
          }
        });
      } else for (let x = left; x < W - 6; x += this.geometry.W <= NARROW_PX ? 18 : 9) d += `M${x} ${ground + 7}l5 -5`;
      node('path', { class: 'skyline-years__water', d }, svg);
    }

    /* year marks where the bent scale puts them: round years first, as many as have room */
    drawAxis(from) {
      const y = from + 4, first = this.first, end = this.last + 1;
      node('path', { class: 'skyline-years__rule', d: `M${this.at(first)} ${y}H${this.at(end)}` }, this.axis);
      const rank = (v) => (v % 10 === 0 ? 0 : v % 5 === 0 ? 1 : v % 2 === 0 ? 2 : 3);
      const all = Array.from({ length: Math.min(2000, end - first + 1) }, (_, k) => first + k).sort((a, b) => rank(a) - rank(b) || a - b);
      const taken = [];
      for (const v of all) {
        const x = this.at(v);
        if (x > this.geometry.W - 16 || taken.some((o) => Math.abs(o - x) < MARK_PX)) continue;
        taken.push(x);
        node('path', { class: 'skyline-years__rule', d: `M${x} ${y}v5` }, this.axis);
        node('text', { x, y: y + 17, 'text-anchor': 'middle' }, this.axis).textContent = v;
      }
      this.playhead = node('path', { class: 'skyline-years__playhead', d: 'M0 0l5 8h-10Z' }, this.axis);
      this.headY = y + 1;
    }

    /* the drawing at this year; rising is true when the year went forward */
    show(rising) {
      if (!this.parts) return;
      const states = this.items.map((item) => stateAt(item, this.year));
      const arriving = rising && !this.motionless ? this.shown.filter((i) => states[i] === 'standing' && ['absent', 'building'].includes(this.parts[i].group.dataset.state)) : [];
      for (const i of this.shown) {
        const { group, hit } = this.parts[i];
        group.dataset.state = states[i];
        group.toggleAttribute('data-rising', arriving.length <= RISE_MAX && (arriving.includes(i) || (group.hasAttribute('data-rising') && states[i] === 'standing')));
        hit.style.display = states[i] === 'absent' ? 'none' : '';
        hit.setAttribute('aria-label', this.itemText(i, states));
      }
      this.range.value = this.year;
      this.output.textContent = this.year;
      this.summary.textContent = this.describe();
      if (this.at) this.playhead.setAttribute('transform', `translate(${this.at(this.year + 0.5)} ${this.headY})`);
      this.mark();
    }

    itemText(i, states) {
      const item = this.items[i], { unit } = this.options;
      const parts = [item.name, item.year, amount(item.size, unit)];
      if (states[i] === 'removed') parts.push(`${this.options.gone} ${item.removed}`);
      else if (states[i] === 'building') parts.push('building');
      else if (states[i] === 'standing') {
        const standing = this.items.filter((_, j) => states[j] === 'standing');
        parts.push(`rank ${1 + standing.filter((o) => o.size > item.size).length} of ${standing.length}`);
      }
      return parts.join(', ');
    }

    /* one accent, three labels at most, one tab stop */
    mark() {
      if (!this.parts) return;
      const state = (i) => this.parts[i].group.dataset.state;
      const open = this.shown.filter((i) => state(i) !== 'absent');
      const standing = open.filter((i) => state(i) === 'standing');
      const best = (key) => standing.reduce((a, i) => (a === undefined || key(this.items[i]) > key(this.items[a]) ? i : a), undefined);
      const latest = best((item) => item.t * 1e6 + item.size), tallest = best((item) => item.size);
      const chosen = [this.focused, this.hovered].find((i) => i !== null && i !== undefined && open.includes(i));
      const accent = chosen ?? latest;
      if (!open.includes(this.sel)) this.sel = latest ?? open.at(-1);
      for (const i of this.shown) {
        this.parts[i].group.toggleAttribute('data-accent', i === accent);
        this.parts[i].hit.setAttribute('tabindex', i === this.sel ? 0 : -1);
      }
      this.readout.textContent = chosen === undefined ? '' : this.parts[chosen].hit.getAttribute('aria-label');
      this.labels.replaceChildren();
      if (this.geometry.compact) return;
      const { W, left, ground } = this.geometry, { unit } = this.options, boxes = [];
      const building = open.filter((i) => state(i) === 'building');
      const roofOf = (i) => (state(i) === 'removed' ? ground - 3 : this.parts[i].roof);
      for (const i of new Set([chosen, latest, tallest, building.at(-1)])) {
        if (i === undefined) continue;
        const item = this.items[i], { cx } = this.parts[i];
        const text = node('text', { 'text-anchor': 'middle' }, this.labels);
        const name = node('tspan', { class: 'skyline-years__name' }, text), value = node('tspan', {}, text);
        name.textContent = item.name;
        value.textContent = state(i) === 'building' ? 'building' : amount(item.size, unit);
        const room = W - left - 4, full = name.getComputedTextLength();
        if (full > room) {
          const chars = Array.from(item.name);
          let n = Math.floor((chars.length * room) / full);
          do name.textContent = `${chars.slice(0, n).join('').trimEnd()}\u2026`;
          while (name.getComputedTextLength() > room && --n > 0);
        }
        const w = Math.max(name.getComputedTextLength(), value.getComputedTextLength()) + 4;
        const x = Math.min(W - w / 2, Math.max(left + w / 2, cx));
        // above every roof under the words, not only its own
        let y = Math.min(...open.filter((j) => Math.abs(this.parts[j].cx - x) < (this.parts[j].w + w) / 2).map(roofOf), roofOf(i)) - 8;
        const place = () => { for (const [span, dy] of [[name, 13], [value, 0]]) { span.setAttribute('x', x); span.setAttribute('y', y - dy); } return text.getBBox(); };
        let box = place();
        for (let tries = 0; tries < 4; tries++) {
          const hit = boxes.find((b) => box.x < b.x + b.width + 4 && b.x < box.x + box.width + 4 && box.y < b.y + b.height && b.y < box.y + box.height);
          if (!hit) break;
          y -= box.y + box.height - hit.y + 1;
          box = place();
        }
        if (box.y < 0 || boxes.some((b) => box.x < b.x + b.width + 4 && b.x < box.x + box.width + 4 && box.y < b.y + b.height && b.y < box.y + box.height)) { text.remove(); continue; }
        boxes.push(box);
        if (roofOf(i) - y > 14) node('path', { class: 'skyline-years__stem', d: `M${cx} ${y + 5}V${roofOf(i) - 3}` }, this.labels);
      }
    }
  }
  customElements.define('skyline-years', SkylineYears);
})(globalThis);
