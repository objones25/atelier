/* atelier vehicles and craft: lofted hulls, aerofoils and their control surfaces, hydraulic rams, rigging,
   propellers and the sea. No DOM, so it is tested in node. Classic script; load after machine-geom.js; adds to
   globalThis.atelierCreature.

   Metres, y up, x forward (bow or nose toward +x), z to starboard. Angles given in degrees.
   Surface coordinates follow machine-geom: u metres along the strokes, v metres across them. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  if (!C.lathe) throw new Error('vehicle-geom.js loads after machine-geom.js');
  const { add, sub, scale, dot, cross, len, norm } = C.v;
  const G = 9.81, RAD = Math.PI / 180, TAU = Math.PI * 2, DARK = 8, INK = 11;

  const need = (ok, what) => { if (!ok) throw new RangeError(what); };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smooth = (k) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };

  /* turns everything from vertex `from` by `deg` about the line through `point` along `axis` (right-hand rule) */
  function turn(mesh, point, axis, deg, from = 0) {
    const k = norm(axis), c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), v = mesh.v;
    for (let i = from * 10; i < v.length; i += 10) {
      for (const [at, o] of [[i, point], [i + 3, [0, 0, 0]]]) {
        const x = v[at] - o[0], y = v[at + 1] - o[1], z = v[at + 2] - o[2], d = (k[0] * x + k[1] * y + k[2] * z) * (1 - c);
        v[at] = o[0] + x * c + (k[1] * z - k[2] * y) * s + k[0] * d;
        v[at + 1] = o[1] + y * c + (k[2] * x - k[0] * z) * s + k[1] * d;
        v[at + 2] = o[2] + z * c + (k[0] * y - k[1] * x) * s + k[2] * d;
      }
    }
    return mesh;
  }

  /* a capped round strut from p to q, radius r0 at p and r1 at q */
  function spar(mesh, p, q, r0, r1 = r0, material = C.METAL) {
    const d = sub(q, p), long_m = len(d);
    need(long_m > 0 && r0 > 0 && r1 >= 0, 'a spar needs a length, a radius at p above 0 and at q 0 or more');
    const from = mesh.v.length / 10, t = norm(d);
    C.lathe(mesh, [[0, 0], [r0, 0, 1], ...(r1 ? [[r1, long_m, 1]] : []), [0, long_m]], { segments: 16, material });
    const side = cross([0, 1, 0], t);
    turn(mesh, [0, 0, 0], len(side) > 1e-9 ? side : [1, 0, 0], Math.acos(clamp(t[1], -1, 1)) / RAD, from);
    for (let i = from * 10; i < mesh.v.length; i += 10) for (let j = 0; j < 3; j++) mesh.v[i + j] += p[j];
    return mesh;
  }

  /* a skin over points[i][j] = [x, y, z, u, v]. The normal is (next i) x (next j); `flip` turns it over. Normals are
     averaged within one call, so a crease is made by calling twice. */
  function grid(mesh, points, flip, material, w) {
    const rows = points.length, cols = points[0].length, base = mesh.v.length / 10;
    const sum = points.flat().map(() => [0, 0, 0]);
    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < cols - 1; j++) {
        const a = i * cols + j, b = a + cols;
        for (const tri of [[a, b, b + 1], [a, b + 1, a + 1]]) {
          if (flip) tri.reverse();
          const [p, q, r] = tri.map((k) => points[Math.floor(k / cols)][k % cols]);
          const n = cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]);
          if (!(len(n) > 1e-10)) continue;
          for (const k of tri) { for (let c = 0; c < 3; c++) sum[k][c] += n[c]; mesh.i.push(base + k); }
        }
      }
    }
    points.flat().forEach(([x, y, z, u, v], k) => {
      const n = len(sum[k]) ? norm(sum[k]) : [1, 0, 0];
      mesh.v.push(x, y, z, ...n, u, v, w, material);
    });
    return mesh;
  }

  /* a hull or fuselage through `stations`, aft to fore. A station is { x, half: [[y, half-breadth, hard?], ...] },
     keel to deck with the same number of points at every station, or { x, y, ry, rz }, an ellipse. A point flagged
     hard (chine, knuckle) keeps a sharp edge. Where the breadth at the top or bottom is above 0 a deck or flat keel
     closes it, and an end station with any breadth gets a flat face: a transom. */
  function loftHull(mesh, stations, { material = C.METAL, rows = 13 } = {}) {
    need(stations.length >= 2, 'a hull needs two stations or more');
    const count = stations.find((s) => s.half)?.half.length ?? rows;
    need(Number.isInteger(count) && count >= 3 && count <= 64 && stations.length <= 128, 'a hull has 3 to 64 points to a station and at most 128 stations');
    const outlines = stations.map((s, i) => {
      need(Number.isFinite(s.x) && (i === 0 || s.x > stations[i - 1].x), 'station x must increase from aft to fore');
      if (s.half) {
        need(s.half.length === count, 'every half-breadth table needs the same number of points');
        need(s.half.every(([y, b]) => Number.isFinite(y) && b >= 0), 'a half-breadth is 0 or more');
        return s.half;
      }
      need(Number.isFinite(s.y) && s.ry >= 0 && s.rz >= 0, 'a station has a half table, or y, ry and rz of 0 or more');
      return Array.from({ length: count }, (_, j) => {
        const a = Math.PI * j / (count - 1);
        return [s.y - s.ry * Math.cos(a), j && j < count - 1 ? s.rz * Math.sin(a) : 0];
      });
    });
    const hard = Array.from({ length: count }, (_, j) => outlines.some((o) => o[j][2]));
    const girth = outlines.map((o) => o.reduce((run, [y, b], j) => [...run, j ? run[j - 1] + Math.hypot(y - o[j - 1][0], b - o[j - 1][1]) : 0], []));
    const wide = Math.max(...girth.map((g) => g.at(-1))) / 2;
    const cuts = [0, ...hard.map((h, j) => (h && j > 0 && j < count - 1 ? j : 0)).filter(Boolean), count - 1];
    for (const side of [1, -1]) {
      for (let c = 0; c < cuts.length - 1; c++) {
        const from = mesh.v.length / 10;
        grid(mesh, outlines.map((o, i) => o.slice(cuts[c], cuts[c + 1] + 1).map(([y, b], j) => [stations[i].x, y, side * b, stations[i].x, side * girth[i][cuts[c] + j]])), side < 0, material, wide);
        /* the two sides are smooth across the middle line, unless the row is a hard one */
        for (let k = from * 10; k < mesh.v.length; k += 10) {
          if (Math.abs(mesh.v[k + 2]) > 1e-9 || hard[cuts[c] + (k / 10 - from) % (cuts[c + 1] - cuts[c] + 1)]) continue;
          const flat = Math.hypot(mesh.v[k + 3], mesh.v[k + 4]);
          if (flat > 1e-6) { mesh.v[k + 3] /= flat; mesh.v[k + 4] /= flat; mesh.v[k + 5] = 0; }
        }
      }
    }
    for (const [j, way] of [[count - 1, 1], [0, -1]]) {
      if (!outlines.some((o) => o[j][1] > 1e-9)) continue;
      grid(mesh, outlines.map((o, i) => [way, -way].map((s) => [stations[i].x, o[j][0], s * o[j][1], stations[i].x, s * o[j][1]])), false, material, wide);
    }
    for (const [i, way] of [[0, -1], [stations.length - 1, 1]]) {
      const o = outlines[i], x = stations[i].x;
      if (!o.some(([, b]) => b > 1e-9)) continue;
      grid(mesh, [way, -way].map((s) => o.map(([y, b]) => [x, y, s * b, s * b, y])), false, material, wide);
    }
    return mesh;
  }

  /* the frame of each section of a foil: leading edge, chord direction (toward the trailing edge) and up, twisted */
  function sections(stations, chord_dir, up) {
    need(stations.length >= 2 && stations.length <= 64, 'a foil needs 2 to 64 stations');
    need(stations.every((s) => s.chord >= 0) && stations.some((s) => s.chord > 0), 'a chord is 0 or more, and not all 0');
    const span = norm(sub(stations.at(-1).at, stations[0].at)), c = norm(chord_dir);
    /* a wing's sections stand upright whatever its dihedral; a fin's lie across its span */
    let u = up ?? (Math.abs(span[1]) < 0.7 ? [0, 1, 0] : cross(c, span));
    u = norm(sub(u, scale(c, dot(u, c))));
    need(len(u) > 0.5 && len(span) > 0.5, 'a foil\'s span cannot run along its chord');
    return {
      span, flip: dot(cross(c, u), span) < 0,
      list: stations.map((s) => {
        const t = (s.twist ?? 0) * RAD, cos = Math.cos(t), sin = Math.sin(t);
        const along = sub(scale(c, cos), scale(u, sin)), over = add(scale(u, cos), scale(c, sin));
        const camber = s.camber ?? 0, thick = s.thick ?? 0.12;
        /* NACA four-digit thickness with its trailing edge closed, on a parabolic camber line */
        const half = (x) => x >= 1 ? 0 : 5 * thick * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
        const point = (x, side) => add(s.at, add(scale(along, x * s.chord), scale(over, (4 * camber * x * (1 - x) + side * half(x)) * s.chord)));
        return { point, along, over, chord: s.chord };
      }),
    };
  }

  /* an aerofoil through `stations`, each { at: [x, y, z] of the leading edge, chord, twist (degrees, + nose up),
     camber, thick (both shares of the chord) }. Sweep and dihedral are where the leading edges are. The chord runs
     along `chord_dir`; `up` is the camber's side. `from`..`to` keeps that share of the chord. */
  function foil(mesh, stations, { from = 0, to = 1, chord_dir = [-1, 0, 0], up, material = C.METAL, points = 10 } = {}) {
    need(from >= 0 && to <= 1 && to > from, 'a foil keeps a share of its chord, 0 <= from < to <= 1');
    const { list, flip, span } = sections(stations, chord_dir, up);
    const xs = Array.from({ length: points + 1 }, (_, k) => from + (to - from) * (1 - Math.cos(Math.PI * k / points)) / 2);
    const run = stations.map((s) => dot(sub(s.at, stations[0].at), span));
    const wide = Math.max(...stations.map((s) => s.chord)) / 2;
    const vert = (i, x, side) => [...list[i].point(x, side), run[i], x * list[i].chord];
    const loop = [...[...xs].reverse().map((x) => [x, -1]), ...xs.slice(from ? 0 : 1).map((x) => [x, 1])];
    grid(mesh, list.map((_, i) => loop.map(([x, side]) => vert(i, x, side))), flip, material, wide);
    for (const [x, turned] of [[from, flip], [to, !flip]]) {
      if (x > 0 && x < 1) grid(mesh, list.map((_, i) => [vert(i, x, -1), vert(i, x, 1)]), turned, material, wide);
    }
    for (const [i, turned] of [[0, !flip], [list.length - 1, flip]]) {
      if (list[i].chord > 0) grid(mesh, xs.map((x) => [vert(i, x, -1), vert(i, x, 1)]), turned, material, wide);
    }
    return mesh;
  }

  /* the control surface behind the hinge at share `at` of the chord, turned `angle` degrees about the hinge line,
     + with the trailing edge away from `up`. `limit` is [least, most]. Draw the fixed part as foil(..., { to: at }). */
  function flap(mesh, stations, { at, angle, limit, gap = 0.02, chord_dir = [-1, 0, 0], up, material } = {}) {
    need(at > 0 && gap >= 0 && at + gap < 1, 'a hinge is inside the chord');
    need(Array.isArray(limit) && angle >= limit[0] && angle <= limit[1], `a control surface at ${angle} degrees is outside its limit ${limit}`);
    const { list } = sections(stations, chord_dir, up);
    const a = list[0].point(at, 0), h = norm(sub(list.at(-1).point(at, 0), a));
    const from = mesh.v.length / 10;
    foil(mesh, stations, { from: at + gap, chord_dir, up, material, points: 6 });
    return turn(mesh, a, h, dot(cross(h, list[0].along), list[0].over) < 0 ? angle : -angle, from);
  }

  /* a ram's two pins sit `a` and `b` from a joint: the distance between them at `deg` between those arms */
  function ramLength(a, b, deg) {
    need(a > 0 && b > 0 && deg >= 0 && deg <= 180, 'arms above 0 and an angle from 0 to 180');
    return Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * Math.cos(deg * RAD)));
  }
  function ramAngle(a, b, length) {
    need(a > 0 && b > 0 && length >= Math.abs(a - b) - 1e-9 && length <= a + b + 1e-9, `no angle puts arms ${a} and ${b} ${length} apart`);
    return Math.acos(clamp((a * a + b * b - length * length) / (2 * a * b), -1, 1)) / RAD;
  }

  /* a hydraulic ram between pins p and q. `closed_m` is the pin distance retracted, `stroke_m` how much further it
     goes; outside that it throws. `pin` is the axis of the two eyes. */
  function ram(mesh, p, q, { closed_m, stroke_m, bore_m, pin = [0, 0, 1], material = C.METAL }) {
    need(bore_m > 0 && stroke_m > 0 && closed_m - bore_m >= stroke_m, 'a ram needs a bore, and a stroke no longer than its barrel (closed_m - bore_m)');
    const L = len(sub(q, p));
    need(L >= closed_m - 1e-6 && L <= closed_m + stroke_m + 1e-6, `a ram of ${closed_m} to ${closed_m + stroke_m} m cannot be ${L} m long`);
    const t = norm(sub(q, p)), at = (s) => add(p, scale(t, s)), axis = scale(norm(pin), bore_m * 0.6);
    spar(mesh, p, at(closed_m - bore_m), bore_m * 0.65, bore_m * 0.65, material);
    spar(mesh, at(closed_m - bore_m * 1.45), at(closed_m - bore_m), bore_m * 0.78, bore_m * 0.78, material);
    spar(mesh, at(bore_m), q, bore_m * 0.32, bore_m * 0.32, material);
    for (const e of [p, q]) {
      spar(mesh, sub(e, axis), add(e, axis), bore_m * 0.75, bore_m * 0.75, material);
      spar(mesh, sub(e, scale(axis, 1.15)), add(e, scale(axis, 1.15)), bore_m * 0.45, bore_m * 0.45, DARK);
    }
    return mesh;
  }

  /* a wire, rope or cable as an ink line, `sag_m` low at its middle. Never thinner than `pixel_m`, the metres one
     screen pixel covers, so it does not break up when the drawing is small. */
  function line(mesh, p, q, { r = 0.02, sag_m = 0, pixel_m = 0, material = INK } = {}) {
    const n = sag_m ? 8 : 1;
    const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag_m * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t];
    for (let i = 0; i < n; i++) C.bar(mesh, at(i / n), at((i + 1) / n), Math.max(r, pixel_m / 2), material);
    return mesh;
  }

  /* n blades of diameter d_m turning about `axis` through `at`, as drawn after t_s seconds at rps (machine-geom
     displayRate, with its `limit`). Blade angle from the plane of rotation runs root_deg to tip_deg. */
  function propeller(mesh, { at = [0, 0, 0], axis = [1, 0, 0], n, d, chord, rps = 0, t_s = 0, limit, root_deg = 55, tip_deg = 22, material = C.METAL }) {
    need(d > 0 && chord > 0, 'a propeller needs a diameter and a chord above 0');
    const shown = C.displayRate(rps, n, { limit }), k = norm(axis);
    const e1 = norm(cross(cross(k, Math.abs(k[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]), k)), e2 = cross(k, e1);
    for (let b = 0; b < n; b++) {
      const a = TAU * (b / n + (shown * t_s) % 1);
      const out = add(scale(e1, Math.cos(a)), scale(e2, Math.sin(a))), ahead = cross(k, out);
      foil(mesh, [[0.12, 0.6], [0.45, 1], [0.78, 0.85], [1, 0.35]].map(([r, w], i) => ({
        at: add(at, add(scale(out, r * d / 2), scale(ahead, chord * w / 2))), chord: chord * w, twist: root_deg + (tip_deg - root_deg) * i / 3,
      })), { chord_dir: scale(ahead, -1), up: k, material, points: 5 });
    }
    return mesh;
  }

  /* a number in 0..1 that is always the same for the same three whole numbers */
  const hash = (a, b, c = 0) => {
    let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  /* ---- the sea ----
     A swell of period T_s and height_m (crest to trough) running toward `heading_deg` (0 = toward +x), with two
     shorter trains of `chop` times its height over it; all at the deep-water speeds
     (https://en.wikipedia.org/wiki/Dispersion_(water_waves)). The hull stays at the origin: at speed_ms the water
     runs aft past it, and its Kelvin wake (https://en.wikipedia.org/wiki/Kelvin_wake_pattern) stands behind the
     stern. `hull` is { stern, bow, half }: x of its ends and its half beam at the water. A caller whose speed
     changes passes `run_m`, how far the water has run past, so that nothing jumps. */
  function sea({ T_s, height_m, heading_deg = 0, chop = 0.6, speed_ms = 0, hull, wake_m, run_m } = {}) {
    need(T_s > 0 && height_m >= 0 && chop >= 0 && speed_ms >= 0, 'a sea needs a period above 0, and height, chop and speed of 0 or more');
    need(!hull || (hull.bow > hull.stern && hull.half > 0), 'a hull is { stern, bow, half }, bow ahead of stern');
    need(!speed_ms || hull, 'a wake needs a hull');
    const trains = [[1, 1, 0], [0.71, chop * 0.6, 38], [0.47, chop * 0.4, -67]].map(([share, size, off]) => {
      const T = T_s * share, k = TAU * TAU / (G * T * T), a = (heading_deg + off) * RAD;
      return { amp: height_m / 2 * size, kx: k * Math.cos(a), kz: k * Math.sin(a), w: TAU / T, at: off * 0.11 };
    });
    const L = TAU * speed_ms * speed_ms / G, TAN = 1 / Math.sqrt(8); /* tan(arcsin(1/3)) */
    const rise = wake_m ?? Math.min(0.035 * L, 0.7);
    function wake(x, z) {
      if (!speed_ms) return 0;
      const d = hull.stern - x, edge = d * TAN + hull.half * 0.5;
      const near = ((x - hull.bow) ** 2 + z * z) / (hull.half * hull.half), bow = near < 9 ? rise * Math.exp(-near) : 0;
      if (d <= 0 || Math.abs(z) >= edge) return bow;
      return bow + rise * Math.cos(TAU * d / L) * Math.exp(-d / (3 * L)) * smooth(4 * d / L) * smooth(2 * (1 - Math.abs(z) / edge));
    }
    function height(x, z, t) {
      let y = wake(x, z);
      const run = x + (run_m ?? speed_ms * t);
      for (const q of trains) y += q.amp * Math.cos(q.kx * run + q.kz * z - q.w * t + q.at);
      return y;
    }
    /* heave and pitch from the water at bow and stern; low-pass them if the hull should answer slowly */
    function ride(t) {
      need(hull, 'riding the sea needs a hull');
      const a = height(hull.stern, 0, t), b = height(hull.bow, 0, t);
      return { heave_m: (a + b) / 2, pitch_deg: Math.atan2(b - a, hull.bow - hull.stern) / RAD };
    }

    const highest = trains.reduce((sum, q) => sum + q.amp, 2 * rise); /* the water never stands above this */

    /* cuts the mesh from vertex `from` at the water as it is at t: what is below is gone */
    function cut(mesh, t, from = 0) {
      const v = mesh.v, wet = new Float64Array(v.length / 10), made = new Map(), out = [];
      let dry = true;
      /* most of a craft is well clear of the water and needs no wave worked out under it */
      for (let k = from; k < wet.length; k++) {
        const y = v[k * 10 + 1];
        wet[k] = y > highest ? y - highest : y - height(v[k * 10], v[k * 10 + 2], t);
        dry &&= wet[k] >= 0;
      }
      if (dry) return mesh;
      /* well clear of the water, `wet` is only a lower bound: a crossing needs the height itself */
      const depth = (k) => (v[k * 10 + 1] > highest ? v[k * 10 + 1] - height(v[k * 10], v[k * 10 + 2], t) : wet[k]);
      const meet = (a, b) => {
        const key = a < b ? a * wet.length + b : b * wet.length + a; /* a number: a string per edge is slow */
        let k = made.get(key);
        if (k !== undefined) return k;
        const wa = depth(a), f = wa / (wa - depth(b)), row = new Array(10);
        for (let j = 0; j < 10; j++) row[j] = (v[a * 10 + j] + (v[b * 10 + j] - v[a * 10 + j]) * (j === 9 ? 0 : f));
        const n = Math.hypot(row[3], row[4], row[5]) || 1;
        row[3] /= n; row[4] /= n; row[5] /= n;
        row[1] = height(row[0], row[2], t);
        k = v.length / 10;
        for (const x of row) v.push(x);
        made.set(key, k);
        return k;
      };
      /* no array per triangle: a ship asks this of tens of thousands of them every frame */
      const from_i = mesh.i, poly = [];
      for (let i = 0; i < from_i.length; i += 3) {
        const p = from_i[i], q = from_i[i + 1], r = from_i[i + 2];
        if (p < from || q < from || r < from || (wet[p] >= 0 && wet[q] >= 0 && wet[r] >= 0)) { out.push(p, q, r); continue; }
        poly.length = 0;
        for (let j = 0; j < 3; j++) {
          const a = from_i[i + j], b = from_i[i + (j + 1) % 3];
          if (wet[a] >= 0) poly.push(a);
          if ((wet[a] >= 0) !== (wet[b] >= 0)) poly.push(meet(a, b));
        }
        for (let j = 1; j < poly.length - 1; j++) out.push(poly[0], poly[j], poly[j + 1]);
      }
      mesh.i.length = 0;
      for (const k of out) mesh.i.push(k);
      return mesh;
    }

    /* the water as horizontal ink strokes, for the runtime's `view` with `pixel_m` metres to a screen pixel:
       short and close toward the horizon, longer and further apart toward the viewer, thinning on the crests,
       broken reflections under the hull, and the wake's foam. `image` and `foam`, 0 to 1, fade out the reflection
       and the wake's strokes: a dived hull has neither. `arms`, 0 to 1, rules each arm of the V and clears the
       swell off it; `weight` scales every stroke, for a small drawing. */
    function draw(t, { view, pixel_m, image = 1, foam = 1, arms = 0, weight = 1 }) {
      need(view?.pitch >= 2 && pixel_m > 0, 'the sea is drawn from above (view.pitch of 2 degrees or more), at pixel_m above 0');
      const yaw = view.yaw * RAD, pitch = view.pitch * RAD;
      const R = [Math.cos(yaw), -Math.sin(yaw)], F = [Math.sin(yaw), Math.cos(yaw)]; /* on the water: screen right, toward the eye */
      const up = [-Math.sin(pitch) * F[0], Math.cos(pitch), -Math.sin(pitch) * F[1]];
      const a0 = view.at[0] * R[0] + view.at[2] * R[1], b0 = view.at[0] * F[0] + view.at[2] * F[1];
      const half_w = view.span[0] / 2, deep = pixel_m / Math.sin(pitch); /* metres of water to a pixel down the screen */
      const below = clamp((view.span[1] / 2 - view.at[1] * Math.cos(pitch)) / pixel_m, 30, 600);
      const top = height_m || 0.2, mesh = C.createMesh();
      const nose = norm([F[0] * Math.cos(pitch), Math.sin(pitch), F[1] * Math.cos(pitch)]);

      /* one stroke from a to a + long, along the water at depth b(a): a lens, `px` wide at its middle */
      /* toward the edge of the patch a stroke shortens and thins to nothing, so none pops in or out */
      function stroke(a, long, b, px, reach, lift = 0) {
        const fade = smooth((reach - Math.abs(a + long / 2 - a0)) / (reach * 0.3));
        const lo = Math.max(a + long * (1 - fade) / 2, a0 - reach), hi = Math.min(a + long * (1 + fade) / 2, a0 + reach);
        if (hi - lo < 4 * pixel_m) return;
        const STEPS = 7, base = mesh.v.length / 10, thin = Math.min(1, (hi - lo) / (16 * pixel_m));
        for (let k = 0; k <= STEPS; k++) {
          const s = lo + (hi - lo) * k / STEPS, d = b(s), x = R[0] * s + F[0] * d, z = R[1] * s + F[1] * d;
          const w = px * weight * pixel_m / 2 * Math.sin(Math.PI * (0.04 + 0.92 * k / STEPS)) ** 0.6 * thin, y = height(x, z, t) + lift;
          mesh.v.push(x + up[0] * w, y + up[1] * w, z + up[2] * w, nose[0], nose[1], nose[2], s, w, w, INK,
            x - up[0] * w, y - up[1] * w, z - up[2] * w, nose[0], nose[1], nose[2], s, -w, w, INK);
        }
        for (let k = 0; k < STEPS; k++) { const i = base + 2 * k; mesh.i.push(i, i + 1, i + 3, i, i + 3, i + 2); }
      }

      /* rows, in pixels down the screen from the water at the middle of the view */
      const rows = [];
      for (let s = 0, k = 0; s < below - 4 && k < 60; k++) { rows.push([k, s]); s += 5 + s * 0.085; }
      for (let s = -4, k = 1; s > -Math.min(64, below * 0.6) && k < 30; k++) { rows.push([-k, s]); s -= Math.max(2.8, 4 + s * 0.03); }
      const drift = (run_m ?? speed_ms * t) * R[0]; /* water fixed to the sea keeps a + drift */
      for (const [row, s] of rows) {
        const b = b0 + s * deep, cell = pixel_m * clamp(58 + s * 0.8, 40, 240);
        const depth = s < 0 ? 0 : s / below, far = s < 0 ? -s / 64 : 0;
        const reach = half_w * 0.98 * Math.sqrt(Math.max(0.05, 1 - 0.45 * Math.max(depth, far) ** 2));
        const lean = hash(row, 7) * cell;
        for (let c = Math.floor((a0 - reach + drift - lean) / cell) - 1, end = c + 2 + Math.ceil(2 * reach / cell); c <= end; c++) {
          const a = c * cell + lean - drift, mid = a + cell / 2;
          const x = R[0] * mid + F[0] * b, z = R[1] * mid + F[1] * b;
          /* 0 in a trough, 1 on a crest: troughs carry long heavy strokes and the crest is left as paper */
          const crest = smooth(0.5 + 1.3 * height(x, z, t) / top);
          const long = cell * (0.55 + 0.4 * hash(row, c, 1)) * (1.15 - 0.85 * crest);
          if (hash(row, c, 2) < 0.08 + 0.2 * far) continue;
          /* the churned lane astern is left nearly bare, so the wake reads against the swell */
          const astern = speed_ms && foam > 0 ? hull.stern - x : -1;
          const arm = hull.half * 0.2 + (hull.bow - x) * TAN, off = Math.abs(Math.abs(z) - arm);
          if (arms && speed_ms && foam > 0 && x < hull.bow && off < 8 && hull.bow - x < 110 && hash(row, c, 8) < arms) continue;
          if (speed_ms && x < hull.bow && off < 6 && hash(row, c, 6) < foam * 0.85 * smooth(1.5 - off / 4) * Math.exp(-(hull.bow - x) / (3 * (hull.bow - hull.stern)))) continue;
          if (astern > 0 && hash(row, c, 5) < foam * Math.exp(-astern / (6 * hull.half + 2 * L)) * smooth(2.2 - 1.6 * Math.abs(z) / (hull.half * 0.8 + astern * 0.09))) continue;
          const jog = (hash(row, c, 3) - 0.5) * 2.4 * deep;
          stroke(a + (cell - long) * hash(row, c, 4), long, () => b + jog, (s < 0 ? 1.3 - 0.4 * far : 1.6 + 1.2 * depth) * (1.3 - 0.65 * crest), reach);
        }
      }
      if (!hull) return mesh;

      /* under the hull: a broken image of it, close strokes that shorten and part as they go down */
      const mid = (hull.stern + hull.bow) / 2, long_half = (hull.bow - hull.stern) / 2;
      const beam = (x) => hull.half * Math.max(0, 1 - ((x - mid) / long_half) ** 4);
      const side = (s) => { const x = (s + beam(s / R[0]) * -R[1]) / R[0]; return x * F[0] + beam(x) * F[1]; };
      const from_a = R[0] * hull.stern + R[1] * hull.half * 0.3, to_a = R[0] * hull.bow;
      for (let j = 0; j < 8; j++) {
        const s = 2 + j * (2.8 + j * 0.4), cell = pixel_m * (40 + j * 4);
        for (let c = 0, n = Math.min(80, Math.ceil((to_a - from_a) / cell)); c < n; c++) {
          if (hash(100 + j, c, 1) < j * 0.08) continue;
          const sway = Math.sin(TAU * t / T_s * 2 + j * 1.3 + c * 2.1) * 3 * pixel_m;
          const long = cell * (1.05 - j * 0.09) * (0.7 + 0.5 * hash(100 + j, c, 2));
          stroke(from_a + c * cell + hash(100 + j, c, 3) * cell * 0.4 + sway, long * image, (a) => side(a) + s * deep, 2.8 - j * 0.22, half_w * 0.98);
        }
      }
      if (!speed_ms || !(foam > 0)) return mesh;

      /* foam, all of it standing with the hull while the water in it streams aft: the two arms of the wedge from
         the bow and a weaker pair from the stern, the two edges of the lane astern; the crests across it are
         the water itself (height), so no stroke draws them */
      const on = (x, z, long, lean, px) => {
        const a = x * R[0] + z * R[1], b = x * F[0] + z * F[1];
        const da = long * (Math.cos(lean) * R[0] - Math.sin(lean) * R[1]), db = long * (Math.cos(lean) * F[0] - Math.sin(lean) * F[1]);
        const wide = Math.max(Math.abs(da), 7 * pixel_m);
        stroke(a - wide / 2, wide * foam, (s) => b + (s - a) * clamp(db / (da || 1e-6), -4, 4), px, half_w * 0.98, 0.05);
      };
      const run = run_m ?? speed_ms * t, strong = smooth(speed_ms / 2);
      /* dashes every `gap` metres that drift aft over `length` metres, born and dying at no size */
      const stream = (length, gap, seed, place) => {
        const slid = run / gap, n = Math.min(90, Math.ceil(length / gap));
        for (let k = 0; k < n; k++) {
          const born = Math.floor(slid) - k, f = (k + slid % 1) / n;
          const d = (k + slid % 1 + (hash(born, seed, 9) - 0.5) * 0.8) * gap;
          place(d, smooth(f * 8) * (1 - smooth((f - 0.35) / 0.65)) * strong, born, seed);
        }
      };
      const reach_m = 2.4 * half_w, gap = Math.max(1.7, 15 * pixel_m);
      for (const way of [1, -1]) {
        for (const [from, inset, weight] of [[hull.bow, hull.half * 0.2, 1], [hull.stern, hull.half * 0.65, 0.65]]) {
          stream(reach_m, gap, way * 3 + from, (d, fade, born, seed) => {
            const x = from - d, z = way * (inset + d * TAN + (hash(born, seed | 0, 1) - 0.5) * 0.5);
            if (hash(born, seed | 0, 8) < 0.12) return; /* a broken arm, not a zipper */
            /* each wavelet sweeps back and outward, outboard end aft, so an arm reads as one line */
            on(x, z, gap * (2.4 - 1.3 * arms) * fade * (0.45 + 1.1 * hash(born, seed | 0, 2)), way * (26 + 16 * hash(born, seed | 0, 10)) * RAD, 3.8 * fade * weight * (0.55 + 0.45 * hash(born, seed | 0, 11)));
            if (hash(born, seed | 0, 3) > 0.45 + 0.55 * arms) on(x - gap * 0.6, z - way * (0.8 + hash(born, seed | 0, 12)), gap * 1.3 * fade, way * 34 * RAD, 2.1 * fade * weight);
          });
        }
        /* asked for, each arm also gets a broken line along itself: a low camera lays the wavelets almost along the
           swell, and the V is lost in it */
        const along = -R[0] + way * TAN * R[1], slope = (-F[0] + way * TAN * F[1]) / along;
        if (arms) stream(reach_m * 1.3, gap * 1.9, way * 13, (d) => {
          const fade = smooth(d / gap) * (1 - smooth(d / (reach_m * 1.3) * 4 - 3)) * strong; /* full to three quarters of its run */
          const x = hull.bow - d, z = way * (hull.half * 0.2 + d * TAN), a = x * R[0] + z * R[1], b = x * F[0] + z * F[1];
          const wide = gap * 2.6 * fade * Math.abs(along) * 0.94; /* 0.94: along the arm, a metre of it is 1.06 */
          stroke(a - wide / 2, wide, (q) => b + (q - a) * slope, (way > 0 ? 4.6 : 3) * fade * arms, half_w * 0.98, 0.05);
        });
        /* the lane's edge, long strokes running aft */
        stream(reach_m * 0.7, gap * 1.6, way * 5, (d, fade, born, seed) => {
          on(hull.stern - d, way * (hull.half * 0.55 + d * 0.07 + (hash(born, seed, 4) - 0.5) * 0.7), gap * 2.2 * fade * (0.5 + hash(born, seed, 5)), 0, 2.8 * fade);
        });
      }
      /* the churn: short strokes scattered down the middle, thinning out quickly */
      stream(reach_m * 0.35, gap * 0.5, 11, (d, fade, born, seed) => {
        on(hull.stern - d, (hash(born, seed, 6) - 0.5) * (hull.half + d * 0.1), gap * (0.4 + 0.7 * hash(born, seed, 7)) * fade, 0, 2.6 * fade);
      });
      return mesh;
    }

    return { height, ride, cut, draw };
  }

  Object.assign(C, { turn, spar, loftHull, foil, flap, ramLength, ramAngle, ram, line, propeller, sea });
})();
