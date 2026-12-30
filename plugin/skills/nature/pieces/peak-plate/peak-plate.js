/* <peak-plate>: a named mountain seen from a named place, engraved from real elevation data and lit by the sun.
   Needs atelier.js, then ../../assets/solar.js, ../../assets/dem-grid.js, peaks.js, then this; peak-plate.css.
   A 2D canvas, redrawn only when something changes. The geometry (what is seen, where each stroke lies) is made
   once per size; the sun only changes how much ink each stroke takes.
   Sources: see README.md. Stroke numbers are design values. */
(function () {
  const N = (globalThis.atelierNature ??= {});
  const RAD = Math.PI / 180, R_EARTH = 6371000, REFRACTION = 0.13;
  const HEADROOM = 1.7 * RAD, BUFFER_PX = 900, PIXELS_MAX = 3e6;
  /* 24 h in 12 s. A plate is painted a slice to a display frame, so no one of them costs much. */
  const RUN_FRAMES = 120, RUN_STEP_MS = 100, SLICES = 4;
  const WAYS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const way = (deg) => WAYS[Math.round(deg / 45) % 8];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function plan({ peak, time, date } = {}, { day: today } = {}) {
    const given = (v) => v !== undefined && v !== null && v !== '';
    const key = given(peak) ? peak : 'grand-teton';
    if (!Object.hasOwn(N.peaks, key)) throw new RangeError(`<peak-plate> peak is one of ${Object.keys(N.peaks).join(', ')}, not "${peak}"`);
    const clock = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(given(time) ? time : '09:00');
    if (!clock) throw new RangeError(`<peak-plate> time is HH:MM, not "${time}"`);
    const iso = given(date) ? date : today ?? new Date().toISOString().slice(0, 10);
    const at = /^\d{4}-\d\d-\d\d$/.test(iso) ? new Date(`${iso}T00:00:00Z`) : null;
    if (!at || Number.isNaN(+at) || at.toISOString().slice(0, 10) !== iso) throw new RangeError(`<peak-plate> date is YYYY-MM-DD, not "${date}"`);
    return { peak: key, hour: +clock[1] + +clock[2] / 60, day: (at - Date.UTC(at.getUTCFullYear(), 0, 0)) / 864e5 };
  }

  const clockText = (hour) => {
    const m = Math.round(hour * 60) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
  const sunAt = (p, day, hour) => N.solar.sun(p.eye[0], day, hour);

  function describe({ peak, hour, day }) {
    const p = N.peaks[peak], s = sunAt(p, day, hour), km = Math.round(p.dist_m / 1000);
    const sun = s.elevation > 0 ? `sun ${Math.round(s.elevation)}\u00a0degrees up in the ${way(s.azimuth)}` : 'sun below the horizon';
    return `${p.name} from ${p.from}, ${km}\u00a0kilometres away to the ${way(p.mid_deg)}. ${clockText(hour)} solar time, ${sun}.`;
  }

  /* radians above level, with the earth's curve and refraction taken off */
  const angle = (h_m, eye_m, s_m) => Math.atan((h_m - eye_m - s_m * s_m * (1 - REFRACTION) / (2 * R_EARTH)) / s_m);

  /* which cells of a column show: those that stand above every nearer one */
  function visible(g, col) {
    let top = -Infinity;
    return g.d.map((s, j) => {
      const a = angle(g.h[j * g.cols + col], g.eye_m, s);
      if (a <= top) return false;
      top = a;
      return true;
    });
  }

  /* the frame: fov wide, two thirds as tall, the highest skyline point 1.7 degrees below the top. No exaggeration. */
  function frame(g) {
    let top = -Infinity;
    for (let i = 0; i < g.d.length * g.cols; i++) top = Math.max(top, angle(g.h[i], g.eye_m, g.d[Math.floor(i / g.cols)]));
    return { top: top + HEADROOM, tall: g.fov_deg * RAD * 2 / 3 };
  }

  const height = (g, j, c) => {
    const i = clamp(Math.floor(c), 0, g.cols - 2), u = c - i, k = j * g.cols + i;
    return g.h[k] + (g.h[k + 1] - g.h[k]) * u;
  };
  /* fractional row of a distance */
  function rowAt(d, s) {
    let lo = 0, hi = d.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (d[m] <= s) lo = m; else hi = m; }
    return clamp(lo + (s - d[lo]) / (d[hi] - d[lo]), 0, d.length - 1);
  }
  const heightAt = (g, r, c) => {
    const j = clamp(Math.floor(r), 0, g.d.length - 2), v = r - j;
    return height(g, j, c) * (1 - v) + height(g, j + 1, c) * v;
  };

  /* where a point on the ground lands on the plate (x, y as shares of its width and height), and whether
     nearer ground covers it */
  function station(g, lat, lon) {
    const [eLat, eLon] = g.eye;
    const east = (lon - eLon) * RAD * R_EARTH * Math.cos(eLat * RAD), north = (lat - eLat) * RAD * R_EARTH;
    const s = Math.hypot(east, north), off = ((Math.atan2(east, north) / RAD - g.mid_deg + 540) % 360) - 180;
    const x = off / g.fov_deg + 0.5;
    if (x < 0 || x > 1 || s < g.d[0] || s > g.d.at(-1)) return { x, y: 0, dist_m: s, height_m: null, shown: false, inFrame: false };
    const c = x * (g.cols - 1), height_m = heightAt(g, rowAt(g.d, s), c), a = angle(height_m, g.eye_m, s);
    let cover = -Infinity;
    /* the ground a station stands on does not hide it: nearer by 2 % or more counts */
    for (let j = 0; j < g.d.length && g.d[j] < 0.98 * s; j++) cover = Math.max(cover, angle(height(g, j, c), g.eye_m, g.d[j]));
    const f = frame(g), y = (f.top - a) / f.tall;
    return { x, y, dist_m: s, height_m, shown: a >= cover - 5e-4, inFrame: y >= 0 && y <= 1 };
  }

  const random = (seed) => () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* uphill slope at every node, over about `span_m`: east, north, and along and across the view */
  function* slopes(g, span_m) {
    const n = g.cols * g.d.length, east = new Float32Array(n), north = new Float32Array(n), out = new Float32Array(n), across = new Float32Array(n);
    const dcol = g.fov_deg * RAD / (g.cols - 1);
    for (let j = 0; j < g.d.length; j++) {
      if (j % 16 === 15) yield;
      const s = g.d[j], lo = rowAt(g.d, s - span_m / 2), hi = rowAt(g.d, s + span_m / 2);
      const near = Math.min(lo, Math.max(0, j - 1)), far = Math.max(hi, Math.min(g.d.length - 1, j + 1));
      const dAt = (r) => { const k = Math.min(g.d.length - 2, Math.floor(r)); return g.d[k] + (g.d[k + 1] - g.d[k]) * (r - k); };
      const half = Math.max(1, span_m / 2 / (s * dcol));
      for (let i = 0; i < g.cols; i++) {
        const k = j * g.cols + i, a = Math.max(0, i - half), b = Math.min(g.cols - 1, i + half);
        const gr = (heightAt(g, far, i) - heightAt(g, near, i)) / (dAt(far) - dAt(near));
        const ga = (height(g, j, b) - height(g, j, a)) / ((b - a) * s * dcol);
        const az = g.mid_deg * RAD - g.fov_deg * RAD / 2 + i * dcol;
        out[k] = gr; across[k] = ga;
        east[k] = gr * Math.sin(az) + ga * Math.cos(az);
        north[k] = gr * Math.cos(az) - ga * Math.sin(az);
      }
    }
    return { east, north, out, across };
  }

  const bilinear = (f, cols, r, c) => {
    const j = Math.min(Math.floor(r), f.length / cols - 2), i = Math.min(Math.floor(c), cols - 2), v = r - j, u = c - i, k = j * cols + i;
    return (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + cols] * (1 - u) + f[k + cols + 1] * u) * v;
  };

  /* ink as a share of the stroke spacing, for a surface struck at cosine c with steepness 1 - up.
     Light themes ink the shade; dark themes ink the light. Steep rock keeps a floor, so a lit face has form. */
  function tone(c, steep, { flip, night }) {
    if (flip) return clamp(0.13 - 0.06 * night + 0.46 * c ** 1.6 + 0.05 * steep * c, 0.07, 0.6);
    return clamp(Math.max(1.05 - 1.3 * c + 0.55 * steep - 0.25 * night, 0.07 + 0.8 * Math.max(0, steep - 0.02)), 0.06, 0.66);
  }

  /* Where water would run (gullies) and, on the heights turned over, where it parts (ridges): each cell drains
     to its steepest lower neighbour, and cells draining more than DRAIN_M2 are chained, the main stem first.
     Nodes run from the head down: [row, column]. */
  const DRAIN_M2 = 40000;
  function drainage(g) {
    const cols = g.cols, rows = g.d.length, n = cols * rows, dcol = g.fov_deg * RAD / (cols - 1);
    let h = Float32Array.from(g.h);
    for (let pass = 0; pass < 2; pass++) {
      const next = Float32Array.from(h);
      for (let j = 1; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) {
        const k = j * cols + i;
        next[k] = (4 * h[k] + 2 * (h[k - 1] + h[k + 1] + h[k - cols] + h[k + cols]) + h[k - cols - 1] + h[k - cols + 1] + h[k + cols - 1] + h[k + cols + 1]) / 16;
      }
      h = next;
    }
    const chains = [];
    for (const [kind, sign] of [['gully', 1], ['ridge', -1]]) {
      const down = new Int32Array(n).fill(-1), area = new Float32Array(n);
      for (let j = 0; j < rows; j++) {
        const s = g.d[j], drow = (g.d[Math.min(rows - 1, j + 1)] - g.d[Math.max(0, j - 1)]) / 2, dx = s * dcol;
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          area[k] = drow * dx;
          let best = 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            if ((!dj && !di) || j + dj < 0 || j + dj >= rows || i + di < 0 || i + di >= cols) continue;
            const m = k + dj * cols + di, fall = sign * (h[k] - h[m]) / Math.hypot(g.d[j + dj] - s, di * dx);
            if (fall > best) { best = fall; down[k] = m; }
          }
        }
      }
      const order = Array.from({ length: n }, (_, k) => k).sort((a, b) => sign * (h[b] - h[a]));
      for (const k of order) if (down[k] >= 0) area[down[k]] += area[k];
      /* the largest donor of every cell */
      const from = new Int32Array(n).fill(-1);
      for (let k = 0; k < n; k++) {
        const m = down[k];
        if (m >= 0 && area[k] >= DRAIN_M2 && (from[m] < 0 || area[k] > area[from[m]])) from[m] = k;
      }
      const done = new Uint8Array(n);
      for (let at = n - 1; at >= 0; at--) {
        const outlet = order[at];
        if (done[outlet] || area[outlet] < DRAIN_M2) continue;
        const cells = down[outlet] >= 0 && done[down[outlet]] ? [down[outlet]] : [];
        for (let k = outlet; k >= 0 && !done[k]; k = from[k]) { done[k] = 1; cells.push(k); }
        if (cells.length < 4) continue;
        cells.reverse();
        chains.push({ kind, nodes: cells.map((k) => [Math.floor(k / cols), k % cols]), size: clamp(Math.sqrt(area[outlet] / DRAIN_M2) / 4, 0.3, 1) });
      }
    }
    return chains;
  }

  const STRIDE = 11;
  /* a jump in distance this long is one surface in front of another */
  const jump = (s) => Math.max(140, 0.035 * s);
  /* level ground: gentle, and below the height where a peak's rock begins (`ground_m`, set in the build script) */
  const level = (g, out, across, h) => Math.hypot(out, across) < 0.2 && h < (g.ground_m ?? Infinity);

  /* what depends on the heights alone, kept for every size and theme */
  const lands = new WeakMap();
  function* landOf(g) {
    let land = lands.get(g);
    if (land) return land;
    /* faces a few percent of the plate wide; the fine slopes light each stroke */
    const form = yield* slopes(g, Math.max(150, 0.035 * g.fov_deg * RAD * g.dist_m));
    const fine = yield* slopes(g, 70);
    yield;
    const chains = drainage(g);
    yield;
    land = { form, fine, chains, frame: frame(g) };
    lands.set(g, land);
    return land;
  }

  /* everything that does not depend on the sun or the theme, for a plate w x h CSS px whose stroke spacing is p.
     A generator, so that a page can spread the work over frames; it returns the plate. */
  function* carveSteps(g, w, h, p) {
    const bw = Math.min(BUFFER_PX, Math.round(w)), bh = Math.round(bw * h / w), k = bw / w, pb = p * k;
    const { form, fine, chains, frame: { top, tall } } = yield* landOf(g);
    const rows = g.d.length, size = bw * bh;
    yield;
    const row = new Float32Array(size).fill(-1), dist = new Float32Array(size);
    for (let x = 0; x < bw; x++) {
      if (x % 40 === 39) yield;
      const c = x / (bw - 1) * (g.cols - 1);
      let reach = bh, prev = bh * 4;
      for (let j = 0; j < rows && reach > 0; j++) {
        const y = (top - angle(height(g, j, c), g.eye_m, g.d[j])) / tall * bh;
        for (let py = reach - 1; py >= y && py >= 0; py--) {
          const t = j ? clamp((prev - py) / (prev - y || 1), 0, 1) : 1, r = j ? j - 1 + t : 0, i = py * bw + x;
          row[i] = r;
          dist[i] = j ? g.d[j - 1] + (g.d[j] - g.d[j - 1]) * t : g.d[0];
          reach = py;
        }
        prev = y;
      }
    }

    const col = (x) => x / (bw - 1) * (g.cols - 1);
    /* one smooth field of stroke directions, radians from upright: rock turned left of the viewer is stroked
       down to the left, rock turned right down to the right, and it changes no faster than the slope turns.
       NaN is sky or level ground. */
    const theta = new Float32Array(size).fill(NaN), ground = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      if (i % (bw * 12) === 0) yield;
      if (row[i] < 0) continue;
      const c = col(i % bw), gr = bilinear(form.out, g.cols, row[i], c), ga = bilinear(form.across, g.cols, row[i], c);
      if (level(g, gr, ga, heightAt(g, row[i], c))) ground[i] = 1;
      else theta[i] = clamp(Math.atan2(-ga, Math.max(gr, 0) + 0.25) * 0.9, -0.9, 0.9);
    }

    /* depth for ink: 0 where the close rows end, 1 at the far edge */
    const near_m = g.d[32], far_m = g.d.at(-1), depthOf = (s) => clamp((s - near_m) / (far_m - near_m), 0, 1);
    const rand = random(7), strokes = [];

    /* strokes follow the field from jittered seeds, taken in a shuffled order, and keep apart: a cell
       another stroke has crossed ends them. They also end at a break, where the field turns sharply or one
       surface passes behind another. */
    const cell = 0.5 * pb, gw = Math.ceil(bw / cell), taken = new Uint8Array(gw * Math.ceil(bh / cell));
    const cellOf = (x, y) => Math.floor(y / cell) * gw + Math.floor(x / cell);
    const seeds = [];
    for (let y = 0; y < bh; y += pb) for (let x = 0; x < bw; x += pb) seeds.push([x + rand() * pb, y + rand() * pb]);
    yield;
    for (let i = seeds.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [seeds[i], seeds[j]] = [seeds[j], seeds[i]]; }
    yield;
    const step = Math.max(1, pb / 3);
    const pixel = (x, y) => (x >= 0 && x < bw - 0.5 && y >= 0 && y < bh - 0.5 ? Math.round(y) * bw + Math.round(x) : -1);
    const trace = (x, y, sign, long) => {
      const path = [];
      let i = pixel(x, y), angleAt = theta[i];
      for (let n = 0; n * step < long; n++) {
        const u = x + sign * Math.sin(angleAt) * step, v = y + sign * Math.cos(angleAt) * step, m = pixel(u, v);
        if (m < 0 || Number.isNaN(theta[m]) || taken[cellOf(u, v)] || Math.abs(theta[m] - angleAt) > 0.25 || Math.abs(dist[m] - dist[i]) > jump(dist[i])) break;
        x = u; y = v; i = m; angleAt = theta[m];
        path.push([x, y]);
      }
      return path;
    };
    let traced = 0;
    for (const [x, y] of seeds) {
      if (++traced % 100 === 0) yield;
      const i = pixel(x, y);
      /* a seed keeps clear of its neighbours' cells; a stroke under way may run beside them, so it stays long */
      const home = cellOf(x, y);
      if (i < 0 || Number.isNaN(theta[i]) || [home, home - 1, home + 1, home - gw, home + gw].some((n) => taken[n])) continue;
      const long = pb * (11 + 12 * rand());
      const path = [...trace(x, y, -1, long / 2).reverse(), [x, y]];
      path.push(...trace(x, y, 1, long - (path.length - 1) * step));
      if ((path.length - 1) * step < 2.5 * pb) continue;
      for (const [u, v] of path) taken[cellOf(u, v)] = 1;
      const [x0, y0] = path[0], [x1, y1] = path.at(-1), [mx, my] = path[path.length >> 1];
      const at = pixel(mx, my), c = col(at % bw);
      /* lit by the form, with a little of its own slope so that rock keeps a grain */
      const e = 0.6 * bilinear(form.east, g.cols, row[at], c) + 0.4 * bilinear(fine.east, g.cols, row[at], c);
      const n = 0.6 * bilinear(form.north, g.cols, row[at], c) + 0.4 * bilinear(fine.north, g.cols, row[at], c);
      const m = Math.hypot(e, n, 1);
      /* rises on the plain below the rock are drawn as lightly as the foreground (depth 0) */
      const low = heightAt(g, row[at], c) < (g.ground_m ?? -Infinity);
      strokes.push(x0 / k, y0 / k, x1 / k, y1 / k, mx / k, my / k, -e / m, -n / m, 1 / m, low ? 0 : depthOf(dist[at]), rand());
    }

    /* level ground is stippled in loose patches: dots read as earth, where level dashes read as water */
    const dots = [];
    for (let y = 0; y < bh; y += pb * 1.6) {
      for (let x = 0; x < bw; x += pb * 1.6) {
        const u = Math.round(x + rand() * pb * 1.4), v = Math.round(y + rand() * pb * 1.4), i = v * bw + u, pick = rand(), grain = rand();
        const patch = Math.sin(u / (pb * 7) + 2 * Math.sin(v / (pb * 3))) + Math.sin(v / (pb * 4.3) - u / (pb * 11));
        if (u < bw && v < bh && ground[i] && pick < 0.14 + 0.2 * patch) dots.push(u / k, v / k, grain, depthOf(dist[i]));
      }
      yield;
    }

    /* gullies and ridges, where they are seen and on rock */
    const lines = [];
    let walked = 0;
    for (const chain of chains) {
      let pts = [], depth = 0, e = 0, n = 0, u = 0, lost = 0;
      const flush = () => {
        if (pts.length > 2 && Math.hypot(pts.at(-1)[0] - pts[0][0], pts.at(-1)[1] - pts[0][1]) >= 3 * p) {
          const eased = pts.map((_, a) => {
            const near = pts.slice(Math.max(0, a - 2), a + 3);
            return [near.reduce((sum, q) => sum + q[0], 0) / near.length, near.reduce((sum, q) => sum + q[1], 0) / near.length];
          });
          const m = Math.hypot(e, n, u) || 1;
          lines.push({ kind: chain.kind, size: chain.size, depth: depth / pts.length, normal: [e / m, n / m, u / m], pts: eased });
        }
        pts = []; depth = e = n = u = 0;
      };
      for (const [j, i] of chain.nodes) {
        if (++walked % 500 === 0) yield;
        const c = j * g.cols + i, s = g.d[j];
        const x = i / (g.cols - 1) * (bw - 1), y = (top - angle(g.h[c], g.eye_m, s)) / tall * bh;
        const px = Math.round(y) * bw + Math.round(x);
        /* seen: the surface drawn at that pixel, or a few below it, is this one */
        let seen = false;
        for (let down = 0; down < 4 && !seen; down++) seen = row[px + down * bw] >= 0 && Math.abs(dist[px + down * bw] - s) < jump(s);
        /* a line runs on across a few cells hidden or too flat, or it breaks into slashes */
        if (!seen || Math.hypot(form.out[c], form.across[c]) < 0.3 || g.h[c] < (g.ground_m ?? -Infinity)) { if (++lost > 3) flush(); continue; }
        /* but not by a straight jump over ground that is out of sight */
        if (lost && pts.length && Math.hypot(x / k - pts.at(-1)[0], y / k - pts.at(-1)[1]) > 3 * p) flush();
        lost = 0;
        pts.push([x / k, y / k]);
        const m = Math.hypot(fine.east[c], fine.north[c], 1);
        depth += depthOf(s); e -= fine.east[c] / m; n -= fine.north[c] / m; u += 1 / m;
      }
      flush();
    }
    yield;

    /* outlines: where the pixel above is sky or a long way farther off. Chained column to column. */
    const open = [], edges = [];
    for (let x = 0; x < bw; x++) {
      if (x % 60 === 59) yield;
      const found = [];
      for (let y = 1; y < bh; y++) {
        const i = y * bw + x;
        if (row[i] < 0) continue;
        const sky = row[i - bw] < 0, behind = sky ? 0 : dist[i - bw] - dist[i];
        if (sky || behind > jump(dist[i])) found.push({ y, sky, flat: !sky && !!(ground[i] || ground[i - bw]), depth: depthOf(dist[i]), big: sky ? 1 : clamp(behind / 900, 0.25, 1) });
      }
      const next = [];
      for (const e of found) {
        const at = open.findIndex((l) => l.sky === e.sky && Math.abs(l.pts.at(-1)[1] * k - e.y) <= (e.sky ? bh : 3));
        const line = at < 0 ? { sky: e.sky, pts: [], depth: 0, big: 0, flat: 0 } : open.splice(at, 1)[0];
        line.pts.push([x / k, e.y / k]);
        line.depth += e.depth;
        line.big += e.big;
        line.flat += e.flat;
        next.push(line);
      }
      edges.push(...open.splice(0, open.length, ...next));
    }
    edges.push(...open);
    /* edges are found on whole pixels; a short running mean takes the stairs out and leaves the crags */
    const eased = (pts, n) => pts.map(([x], i) => {
      const near = pts.slice(Math.max(0, i - Math.min(n, i, pts.length - 1 - i)), i + Math.min(n, i, pts.length - 1 - i) + 1);
      return [x, near.reduce((sum, q) => sum + q[1], 0) / near.length];
    });
    /* a dip in level ground hides ground too, but a line along it reads as a fault in the plate */
    const outlines = edges.filter((l) => l.sky || (l.pts.length / k >= 12 && l.flat < l.pts.length / 3))
      .map((l) => ({ sky: l.sky, pts: eased(l.pts, l.sky ? 1 : 5), depth: l.depth / l.pts.length, big: l.big / l.pts.length }));

    return { strokes: Float32Array.from(strokes), stride: STRIDE, dots, lines: prune(lines, p), outlines, w, h, p };
  }

  /* short loose marks read as fallen twigs. A gully stays when it is long and starts off a ridge or another
     gully, or is very long, or is a branch that runs into one that stays. */
  const long = (pts) => pts.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
  const nearTo = ([x, y], l, reach) => l.pts.some(([u, v]) => Math.hypot(u - x, v - y) <= reach);
  function prune(lines, p) {
    const kept = new Set(lines.filter((l) => long(l.pts) >= 10 * p && (l.kind === 'ridge' || long(l.pts) >= 18 * p)));
    for (let pass = 0; pass < 3; pass++) {
      for (const l of lines) {
        if (kept.has(l) || l.kind !== 'gully' || long(l.pts) < 5 * p) continue;
        const onto = [...kept];
        if ((long(l.pts) >= 10 * p && onto.some((o) => nearTo(l.pts[0], o, 4 * p))) || onto.some((o) => o.kind === 'gully' && nearTo(l.pts.at(-1), o, 2 * p))) kept.add(l);
      }
    }
    return lines.filter((l) => kept.has(l));
  }

  /* the skyline and the nearer crests alone, straight from the grid: cheap enough to draw before carving */
  function preview(g, w, h) {
    const { top, tall } = frame(g), open = [], edges = [];
    for (let i = 0; i < g.cols; i++) {
      const x = i / (g.cols - 1) * w, found = [];
      let reach = Infinity, at = 0, crest = 0;
      for (let j = 0; j < g.d.length; j++) {
        const y = (top - angle(height(g, j, i), g.eye_m, g.d[j])) / tall * h;
        if (y >= reach) continue;
        const behind = g.d[j] - at;
        if (at && reach < h && behind > 2 * jump(at) && crest >= (g.ground_m ?? -Infinity)) found.push({ y: reach, sky: false, big: clamp(behind / 900, 0.25, 1) });
        reach = y; at = g.d[j]; crest = height(g, j, i);
      }
      found.push({ y: reach, sky: true, big: 1 });
      const next = [];
      for (const e of found) {
        const on = open.findIndex((l) => l.sky === e.sky && Math.abs(l.pts.at(-1)[1] - e.y) <= (e.sky ? h : h / 60));
        const l = on < 0 ? { sky: e.sky, pts: [], depth: 0.5, big: e.big } : open.splice(on, 1)[0];
        l.pts.push([x, e.y]);
        next.push(l);
      }
      edges.push(...open.splice(0, open.length, ...next));
    }
    return { outlines: [...edges, ...open].filter((l) => l.sky || l.pts.length >= 8) };
  }

  function carve(g, w, h, p) {
    const work = carveSteps(g, w, h, p);
    let at;
    do at = work.next(); while (!at.done);
    return at.value;
  }

  /* a line as a filled sliver, `wide` px at its middle and fine at both ends */
  function sliver(ctx, pts, wide) {
    const side = (a, sign) => {
      const [px, py] = pts[Math.max(0, a - 1)], [nx, ny] = pts[Math.min(pts.length - 1, a + 1)], m = Math.hypot(nx - px, ny - py) || 1;
      const half = sign * wide * (0.05 + 0.45 * Math.sin(Math.PI * a / (pts.length - 1)) ** 0.7);
      return [pts[a][0] - (ny - py) / m * half, pts[a][1] + (nx - px) / m * half];
    };
    ctx.moveTo(...side(0, 1));
    for (let a = 1; a < pts.length; a++) ctx.lineTo(...side(a, 1));
    for (let a = pts.length - 1; a >= 0; a--) ctx.lineTo(...side(a, -1));
    ctx.closePath();
  }

  function outline(ctx, outlines, w, { flip }, night) {
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const l of outlines) {
      ctx.globalAlpha = flip ? 1 - 0.45 * night : 1;
      ctx.lineWidth = l.sky ? Math.max(1, 0.003 * w) : Math.max(0.6, 0.0022 * w * l.big * (1 - 0.6 * l.depth));
      ctx.beginPath();
      l.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* one redraw from carved geometry, or slice `part` of `parts`: the strokes are shared out, and the last
     slice adds everything that lies over them */
  function ink(ctx, plate, s, colors, part = 0, parts = 1) {
    const { strokes, dots, lines, outlines, w, p } = plate, { flip } = colors;
    const night = clamp(-s.elevation / 6, 0, 1), sky = { flip, night };
    const cos = (e, n, u) => N.solar.cosine(e, n, u, s);
    const sets = Math.max(1, parts - 1), count = strokes.length / STRIDE;
    if (part < sets) {
      ctx.beginPath();
      const end = Math.floor(count * (part + 1) / sets) * STRIDE;
      for (let o = Math.floor(count * part / sets) * STRIDE; o < end; o += STRIDE) {
        const up = strokes[o + 8], depth = strokes[o + 9], r = strokes[o + 10];
        /* the foreground, nearer than the close rows' end, is drawn lightly so that it stays ground */
        const t = tone(cos(strokes[o + 6], strokes[o + 7], up), 1 - up, sky) * (depth ? 1 - 0.4 * depth : 0.45);
        /* pale faces have fewer and shorter strokes as well as finer ones */
        if (t < 0.14 * r) continue;
        const keep = clamp(0.4 + 1.8 * t, 0.4, 1), cut = (1 - keep) * r;
        const x0 = strokes[o], y0 = strokes[o + 1], x1 = strokes[o + 2], y1 = strokes[o + 3];
        /* a quadratic through the stroke's middle */
        const cx = 2 * strokes[o + 4] - (x0 + x1) / 2, cy = 2 * strokes[o + 5] - (y0 + y1) / 2;
        const wide = clamp(p * t * 1.15, 0.5, p * 0.74) / 2 / (Math.hypot(x1 - x0, y1 - y0) || 1), nx = (y1 - y0) * wide, ny = (x0 - x1) * wide;
        const at = (q, side) => {
          const v = cut + keep * q, a = (1 - v) * (1 - v), b = 2 * v * (1 - v), c = v * v;
          return [a * x0 + b * cx + c * x1 + side * nx, a * y0 + b * cy + c * y1 + side * ny];
        };
        ctx.moveTo(...at(0, 0));
        ctx.lineTo(...at(0.18, 0.85));
        ctx.lineTo(...at(0.5, 0.95));
        ctx.lineTo(...at(0.8, 0.75));
        ctx.lineTo(...at(1, 0));
        ctx.lineTo(...at(0.8, -0.75));
        ctx.lineTo(...at(0.5, -0.95));
        ctx.lineTo(...at(0.18, -0.85));
        ctx.closePath();
      }
      ctx.fill();
    }
    if (part < parts - 1) return;

    ctx.beginPath();
    for (let o = 0; o < dots.length; o += 4) {
      const d = (0.8 + 0.8 * dots[o + 2]) * (1 - 0.4 * dots[o + 3]) * (flip ? 0.8 : 1) * clamp(w / 700, 0.7, 1.2);
      ctx.rect(dots[o], dots[o + 1], d, d * 0.8);
    }
    ctx.fill();

    /* light themes: gullies are dark accents and ridges clean paper. Dark themes: gullies stay dark and lit
       ridges catch the light; at night the ridges alone keep the main forms. */
    const layer = (kind, colour, alpha, wide) => {
      ctx.fillStyle = colour;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (const l of lines) if (l.kind === kind) {
        const width = wide(l, cos(...l.normal));
        if (width > 0) sliver(ctx, l.pts, width);
      }
      ctx.fill();
    };
    /* a gully is as heavy as the rock it cuts */
    const weight = (l, c) => clamp(1.8 * tone(c, 1 - l.normal[2], sky), 0.3, 1);
    if (flip) {
      layer('gully', colors.paper, 1, (l, c) => p * (0.4 + l.size) * (1 - 0.4 * l.depth) * weight(l, c));
      layer('ridge', colors.ink, 1 - 0.55 * night, (l, c) => (night > 0.5 ? (l.size > 0.45 ? p * 0.3 : 0) : c > 0.45 ? p * (0.2 + 0.45 * l.size) * c : 0));
    } else {
      layer('ridge', colors.paper, 1, (l) => p * (0.7 + 1.1 * l.size) * (1 - 0.4 * l.depth));
      layer('gully', colors.ink, 1, (l, c) => p * (0.25 + 0.75 * l.size) * (1 - 0.4 * l.depth) * weight(l, c));
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.ink;
    outline(ctx, outlines, w, colors, night);
  }

  N.peakPlate = { plan, describe, angle, visible, station, frame, tone, drainage, prune, preview, carveSteps, carve, ink };
  if (!globalThis.HTMLElement) return;

  const el = (tag, cls, parent, text) => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    parent.append(e);
    return e;
  };
  /* one queue for every plate on the page, so that plates drawn together still cost one slice a frame.
     A job is a generator; yielding 'frame' ends the display frame early. */
  const SLICE_MS = 2.2;
  const queue = new Map();
  let pumping = false;
  function pump() {
    /* plates in view first; one far from the viewport waits until it is near */
    const jobs = [...queue], [el, job] = jobs.find(([e]) => e.seen) ?? jobs.find(([e]) => e.near) ?? [];
    if (!el) { pumping = false; return; }
    const began = performance.now();
    let at;
    try {
      do at = job.work.next(); while (!at.done && at.value !== 'frame' && performance.now() - began < SLICE_MS);
    } catch (error) {
      queue.delete(el);
      job.reject(error);
    }
    if (at?.done) { queue.delete(el); job.resolve(); }
    requestAnimationFrame(pump);
  }
  /* replaces any job the plate has waiting; the same promise settles when the newest one is done */
  function enqueue(el, work) {
    let job = queue.get(el);
    if (!job) {
      job = {};
      job.done = new Promise((resolve, reject) => Object.assign(job, { resolve, reject }));
      queue.set(el, job);
    }
    job.work = work;
    kick();
    return job.done;
  }
  const kick = () => { if (!pumping) { pumping = true; requestAnimationFrame(pump); } };
  const drop = (el) => { queue.get(el)?.resolve(); queue.delete(el); };

  const grids = new Map();
  const grid = (key) => {
    if (!grids.has(key)) {
      const p = N.peaks[key], d = N.dem.rows(p.dist_m);
      grids.set(key, N.dem.unpack(p.data, p.cols, p.cols * d.length).then((h) => ({ ...p, d, h })));
    }
    return grids.get(key);
  };

  class PeakPlate extends HTMLElement {
    static observedAttributes = ['peak', 'time', 'date'];

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (this.abort) return;
      if (!this.stage) this.markup();
      this.abort = new AbortController();
      const signal = this.abort.signal;
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.restyle(), { signal });
      matchMedia('(forced-colors: active)').addEventListener('change', () => this.restyle(), { signal });
      document.addEventListener('visibilitychange', () => document.hidden && this.halt(), { signal });
      this.offTheme = globalThis.atelier?.onTheme(() => this.restyle());
      this.io = new IntersectionObserver((e) => {
        this.seen = e.at(-1).isIntersecting;
        if (this.seen) kick();
        else this.halt();
      });
      this.io.observe(this);
      this.close = new IntersectionObserver((e) => {
        this.near = e.at(-1).isIntersecting;
        if (this.near) { this.sketch(); kick(); }
      }, { rootMargin: '50% 0px' });
      this.close.observe(this);
      this.ro = new ResizeObserver(() => { if (this.stage.clientWidth !== this.size?.w) this.restyle(); });
      this.ro.observe(this.stage);
      this.ready = this.load();
    }

    disconnectedCallback() {
      this.stopClock();
      drop(this);
      this.abort?.abort();
      this.abort = null;
      this.io?.disconnect();
      this.close?.disconnect();
      this.seen = this.near = false;
      this.ro?.disconnect();
      this.offTheme?.();
    }

    attributeChangedCallback() {
      if (!this.abort) return;
      this.stopClock();
      this.ready = this.load();
    }

    markup() {
      this.list = this.querySelector(':scope > ul, :scope > ol');
      this.stage = document.createElement('div');
      this.stage.className = 'peak-plate__stage';
      this.stage.setAttribute('role', 'group');
      this.canvas = el('canvas', 'peak-plate__canvas', this.stage);
      this.canvas.setAttribute('aria-hidden', 'true');
      const bar = document.createElement('div');
      bar.className = 'peak-plate__bar';
      this.caption = el('p', 'peak-plate__caption', bar);
      this.button = el('button', 'peak-plate__run', bar, 'Run the day');
      this.button.type = 'button';
      this.button.hidden = true;
      this.button.addEventListener('click', () => (this.running ? this.halt() : this.run()));
      this.stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !this.running && !this.button.hidden) this.run(); });
      this.credit = document.createElement('p');
      this.credit.className = 'peak-plate__credit';
      this.probe = document.createElement('span');
      this.probe.className = 'peak-plate__probe';
      this.probe.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 2; i++) el('i', '', this.probe);
      this.prepend(this.stage, bar);
      this.append(this.credit, this.probe);
    }

    async load() {
      let s;
      try {
        s = this.state = plan(Object.fromEntries(PeakPlate.observedAttributes.map((a) => [a, this.getAttribute(a)])));
        const g = await grid(s.peak);
        if (!this.abort || this.state !== s) return; // a newer load has taken over
        this.grid = g;
        const p = N.peaks[s.peak];
        this.stage.setAttribute('aria-label', `Engraving of ${p.name} from ${p.from}`);
        this.credit.textContent = `${p.name} from ${p.from}, true angular scale, heights resampled, no cast shadows. 3DEP data courtesy of the U.S. Geological Survey. Data available from U.S. Geological Survey, National Geospatial Program.`;
        this.stations();
        await this.restyle();
      } catch (error) {
        this.caption.textContent = `The mountain could not be drawn: ${error.message}`;
        throw error;
      }
    }

    /* the author's list, one item a station: data-lat, data-lon, aria-current on the one the reader is at */
    stations() {
      this.stage.querySelectorAll('.peak-plate__station').forEach((m) => m.remove());
      if (!this.list) return;
      this.list.classList.add('peak-plate__list');
      for (const li of this.list.children) {
        li.querySelector(':scope > .peak-plate__said')?.remove();
        const lat = Number(li.dataset.lat), lon = Number(li.dataset.lon);
        li.dataset.name ??= li.textContent.trim();
        if (!li.dataset.lat || !li.dataset.lon || !Number.isFinite(lat) || !Number.isFinite(lon)) throw new RangeError(`<peak-plate> station "${li.dataset.name}" needs data-lat and data-lon`);
        const at = station(this.grid, lat, lon), current = li.getAttribute('aria-current') !== null;
        const said = !at.inFrame ? 'outside this view' : `${Math.round(at.height_m)}\u00a0m${at.shown ? '' : ', hidden from here'}`;
        el('span', 'peak-plate__said', li, `, ${said}`);
        if (!at.inFrame) continue;
        const mark = el('button', 'peak-plate__station', this.stage);
        mark.type = 'button';
        mark.setAttribute('aria-label', `${li.dataset.name}, ${said}`);
        mark.toggleAttribute('data-hidden', !at.shown);
        mark.toggleAttribute('data-current', current);
        mark.toggleAttribute('data-flip', at.x > 0.6);
        mark.style.left = `${at.x * 100}%`;
        mark.style.top = `${at.y * 100}%`;
        el('span', 'peak-plate__name', mark, li.dataset.name);
      }
    }

    /* re-read tokens and size, and repaint; call it yourself if you theme by anything but data-theme */
    restyle() {
      if (!this.abort || !this.grid) return;
      const w = this.stage.clientWidth, h = this.stage.clientHeight;
      if (!w || !h) return;
      const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const [inkC, paperC] = [...this.probe.children].map((i) => getComputedStyle(i).color);
      const light = (colour) => {
        probe.fillStyle = colour;
        probe.fillRect(0, 0, 1, 1);
        const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
        return 0.2126 * (r / 255) ** 2.2 + 0.7152 * (g / 255) ** 2.2 + 0.0722 * (b / 255) ** 2.2;
      };
      this.colors = { ink: inkC, paper: paperC, flip: light(inkC) > light(paperC) };

      /* stroke spacing follows the size the plate is shown at, so a scaled-down one keeps clear paper */
      const shown = this.stage.getBoundingClientRect().width || w;
      const knob = getComputedStyle(this).getPropertyValue('--peak-plate-line').trim();
      const p = knob ? parseFloat(knob) : clamp(shown / 230, 3, 4.6) * clamp(w / shown, 1, 2.5);
      if (!(p >= 1)) throw new RangeError(`<peak-plate> --peak-plate-line is a spacing in px, not "${knob}"`);
      this.size = { w, h, p };

      this.still = matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-3')) === 0;
      this.button.hidden = this.still;
      if (this.still) this.stopClock();
      this.sketch();
      return this.render(this.hour ?? this.state.hour);
    }

    /* until this peak's first plate is ready, its skyline and crests, at once */
    sketch() {
      if (!this.near || !this.size || this.plate?.grid === this.grid) return;
      const { w, h } = this.size, ctx = this.fit(this.canvas);
      ctx.setTransform(this.canvas.width / w, 0, 0, this.canvas.height / h, 0, 0);
      ctx.fillStyle = this.colors.paper;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = this.colors.ink;
      outline(ctx, preview(this.grid, w, h).outlines, w, this.colors, 0);
    }

    /* a canvas at the plate's size in device pixels */
    fit(canvas) {
      const { w, h } = this.size, dpr = Math.min(devicePixelRatio || 1, Math.sqrt(PIXELS_MAX / (w * h)));
      const width = Math.round(w * dpr), height = Math.round(h * dpr);
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      return canvas.getContext('2d');
    }

    /* carve if the size or peak changed, paint out of sight and copy the finished plate across, over several frames */
    render(hour) {
      return enqueue(this, this.work(hour));
    }

    *work(hour) {
      const { w, h, p } = this.size, g = this.grid;
      let plate = this.plate;
      if (!plate || plate.w !== w || plate.h !== h || plate.p !== p || plate.grid !== g) {
        plate = yield* carveSteps(g, w, h, p);
        plate.grid = g;
        yield 'frame';
      }
      this.back ??= document.createElement('canvas');
      const back = this.fit(this.back);
      for (let part = 0; part < SLICES; part++) {
        if (part) yield 'frame';
        this.paint(back, plate, hour, part, SLICES);
      }
      this.fit(this.canvas).drawImage(this.back, 0, 0);
      this.plate = plate;
      this.say(hour);
    }

    paint(ctx, plate, hour, part = 0, parts = 1) {
      const { w, h } = plate;
      ctx.setTransform(ctx.canvas.width / w, 0, 0, ctx.canvas.height / h, 0, 0);
      ctx.fillStyle = this.colors.paper;
      if (!part) ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ctx.strokeStyle = this.colors.ink;
      ink(ctx, plate, sunAt(this.grid, this.state.day, hour), this.colors, part, parts);
    }

    /* the whole plate at once, for a caller that needs it now */
    draw(hour) {
      this.paint(this.canvas.getContext('2d'), this.plate, hour);
      this.say(hour);
    }

    say(hour) {
      const said = describe({ ...this.state, hour });
      this.caption.textContent = this.running ? `${said} 24 hours in 12 seconds, 7,200 times real speed.` : said;
    }

    /* 24 h from the set hour, stopping where it started */
    run() {
      if (this.still || !this.size) return;
      this.running = true;
      const turn = this.turn = (this.turn ?? 0) + 1;
      this.button.textContent = 'Stop';
      let frameNo = 0;
      /* asked for before the plate is filled, the day begins once it is */
      let start = this.plate ? performance.now() : undefined;
      const next = () => {
        /* by the clock, so a slow machine drops frames and the day still takes 12 s */
        const began = performance.now();
        frameNo = Math.max(frameNo + 1, Math.floor((began - (start ?? began)) / RUN_STEP_MS));
        if (frameNo >= RUN_FRAMES) { this.halt(); return; }
        this.hour = (this.state.hour + frameNo * 24 / RUN_FRAMES) % 24;
        this.render(this.hour).then(() => {
          start ??= performance.now();
          if (this.running && turn === this.turn) this.tock = setTimeout(next, Math.max(0, RUN_STEP_MS - (performance.now() - began)));
        });
      };
      next();
    }

    stopClock() {
      this.running = false;
      this.hour = undefined;
      clearTimeout(this.tock);
      if (this.button) this.button.textContent = 'Run the day';
    }

    halt() {
      if (!this.running) return;
      this.stopClock();
      this.say(this.state.hour);
      this.render(this.state.hour);
    }
  }
  customElements.define('peak-plate', PeakPlate);
})();
