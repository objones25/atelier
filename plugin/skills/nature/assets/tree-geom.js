/* atelier nature: tree skeletons (oak, spruce, snag, birch), their thickness, lean, sway, leaf clumps and needle
   sheets. Pure, no DOM, so it is tested in node. Classic script; load after creature-geom.js; adds to
   globalThis.atelierCreature. Metres, y up, the base at the origin, azimuths from +x toward +z, wind toward +x.

   A skeleton is {form, height_m, seed, nodes: [{p, parent, r, order, limb}], tips, limbs?, splinters?}. Parents come
   before children. order: 0 trunk, 1 limb, 2 branch, 3 twig. limb: the node at the base of this node's limb, -1 on
   the trunk. r is the pipe radius, without the root flare (see flare()).

   Rules after Runions et al. 2007, https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf (crown),
   Eloy 2011, https://ar5iv.labs.arxiv.org/html/1105.2591 (area rule) and Jackson et al. 2019,
   https://pmc.ncbi.nlm.nih.gov/articles/PMC6597771/ (broadleaf sway). The shape numbers are design values. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  if (!C.v) throw new Error('tree-geom.js loads after creature-geom.js');
  const { add, sub, scale, len, norm } = C.v;
  const TAU = Math.PI * 2, RAD = Math.PI / 180;

  /* accepted and default height, default seed, twig radius at the reference height */
  const FORMS = {
    oak: { height_m: [6, 20, 14], seed: 7, twig_m: 0.012, ref_m: 14 },
    spruce: { height_m: [3, 60, 15], seed: 3, twig_m: 0.006, ref_m: 15 },
    snag: { height_m: [3, 60, 15], seed: 11, twig_m: 0.006, ref_m: 15 },
    birch: { height_m: [3, 30, 13], seed: 9, twig_m: 0.005, ref_m: 13 },
  };

  /* mulberry32 */
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const jit = (r, k) => [(r() - 0.5) * k, (r() - 0.5) * k, (r() - 0.5) * k];

  const grow = (t, parent, p, order) => t.push({ p, parent, order }) - 1;
  function walk(t, from, dir, length, step, r, crook, lift, order) {
    let at = from, d = norm(dir);
    for (let s = 0; s < length; s += step) {
      d = norm(add(add(d, jit(r, crook)), [0, lift, 0]));
      at = grow(t, at, add(t[at].p, scale(d, step)), order);
    }
    return at;
  }

  function oak(t, H, r) {
    const D = H / 50;
    const fork = walk(t, 0, [0, 1, 0], 0.2 * H, D, r, 0.08, 0.3, 0);
    /* the trunk ends low and divides into heavy limbs */
    const azimuth = [0.1, 2.9, 1.6, 4.4, 0.8], from_up = [62, 58, 28, 40, 8];
    azimuth.forEach((az, i) => {
      const a = from_up[i] * RAD;
      walk(t, fork, [Math.sin(a) * Math.cos(az), Math.cos(a), Math.sin(a) * Math.sin(az)], (i === 4 ? 0.45 : 0.32) * H, D, r, 0.55, 0.05, 1);
    });
    /* space colonization inside a dome, its underside flatter than its top */
    const cy = 0.5 * H, rx = 0.575 * H, up = H - cy, down = cy - 0.2 * H;
    const points = Array.from({ length: 1500 }, () => {
      const v = norm(jit(r, 1)), k = r() ** 0.25;
      return { p: [v[0] * rx * k, cy + v[1] * (v[1] > 0 ? up : down) * k, v[2] * rx * k], node: -1, d: Infinity, live: true };
    });
    const kids = t.map(() => []);
    t.forEach((n, i) => i && kids[n.parent].push(i));
    let seen = 0;
    for (let round = 0; round < 200; round++) {
      for (const s of points) {
        if (!s.live) continue;
        for (let i = seen; i < t.length; i++) {
          if (!t[i].order) continue;
          const d = len(sub(s.p, t[i].p));
          if (d < s.d) { s.d = d; s.node = i; }
        }
      }
      seen = t.length;
      const pull = new Map();
      for (const s of points) {
        if (!s.live) continue;
        if (s.d < 2 * D) { s.live = false; continue; }
        if (s.d < 12 * D) pull.set(s.node, add(pull.get(s.node) ?? [0, 0, 0], norm(sub(s.p, t[s.node].p))));
      }
      if (!pull.size) break;
      for (const [i, v] of pull) {
        const dir = norm(add(add(norm(v), jit(r, 0.9)), [0, 0.1, 0])), p = add(t[i].p, scale(dir, D));
        if (kids[i].some((c) => len(sub(t[c].p, p)) < D / 3)) continue;
        kids[i].push(grow(t, i, p, 2));
        kids.push([]);
      }
    }
    /* twig sprays at every tip: the haze at the rim of a winter oak */
    const carried = new Set(t.map((n) => n.parent));
    for (let i = 0, n = t.length; i < n; i++) {
      if (carried.has(i)) continue;
      for (let k = 0; k < 4; k++) walk(t, i, add(norm(sub(t[i].p, t[t[i].parent].p)), jit(r, 2.2)), D * (1 + r()), D * 0.7, r, 1.1, 0.04, 3);
    }
  }

  function spruce(t, H, r) {
    const limbs = [];
    let at = 0, y = 0;
    const trunkTo = (h) => { at = grow(t, at, [0, h, 0], 0); };
    for (let whorls = 0; y < 0.975 * H && whorls < 100; whorls++) {
      y += (0.018 + 0.014 * r()) * H;
      if (y > H) break;
      trunkTo(y);
      const q = y / H;
      if (q < 0.09) continue;
      const n = 4 + Math.floor(r() * 2), turn = r() * 6.28;
      for (let k = 0; k < n; k++) {
        const az = turn + k * TAU / n + (r() - 0.5) * 0.5;
        const L = H * (0.32 * (1 - q) ** 0.9 + 0.012) * (0.78 + 0.34 * r());
        const rise = q > 0.75 ? 0.55 : q > 0.45 ? 0.05 : -0.25; /* upper limbs ascend, lower ones sag */
        let node = at;
        const along = [at];
        for (let s = 1; s <= 8; s++) {
          const u = s / 8, slope = rise - 0.45 * u + 1.1 * u ** 3; /* sag, then the tip turns up */
          node = grow(t, node, add(t[node].p, scale(norm([Math.cos(az), slope, Math.sin(az)]), L / 8)), 1);
          along.push(node);
        }
        limbs.push({ at: along, az, L });
      }
    }
    trunkTo(H);
    for (const { at: along, L } of limbs) {
      along.slice(1).forEach((i, k) => {
        for (const side of [-1, 1]) {
          const l = 0.22 * L * (1 - (k + 1) / 10) + 0.1;
          const tip = add(t[i].p, [side * l * 0.35 * r(), -l * (0.5 + 0.6 * r()), side * l * 0.6]);
          tip[1] = Math.max(0.1, tip[1]);
          grow(t, i, tip, 3);
        }
      });
    }
    return { limbs };
  }

  function birch(t, H, r) {
    const trunk = [0], limbs = [];
    for (let i = 1; i <= 50; i++) trunk.push(grow(t, trunk[i - 1], [0.008 * H * Math.sin(i / 9), H * i / 50, 0], 0));
    for (let i = 0; i < 50; i++) {
      const q = 0.4 + 0.58 * i / 50, az = 140 * i * RAD;
      const L = 0.3 * H * (0.35 + 0.65 * Math.sin(Math.PI * (1.04 - q) / 0.7)), l = L / 6;
      let el = (35 + 20 * r()) * RAD, node = trunk[Math.round(50 * q)];
      const along = [node];
      for (let s = 0; s < 6; s++) {
        el += 0.1 + 0.2 * (r() - 0.5);
        node = grow(t, node, add(t[node].p, [Math.cos(az) * Math.cos(el) * l, 0.8 * Math.sin(el) * l, Math.sin(az) * Math.cos(el) * l]), 1);
        along.push(node);
      }
      for (const from of along.slice(2)) {
        for (const side of [-1, 1]) {
          let twig = from;
          for (let k = 0; k < 2; k++) twig = grow(t, twig, add(t[twig].p, [0.45 * side * l * r() + 0.3 * l * Math.cos(az), l * (0.55 - 0.8 * k) * r(), 0.4 * side * l]), 3);
        }
      }
      limbs.push({ at: along, az, L });
    }
    return { limbs };
  }

  /* r^2 = sum of the children's r^2, from the tips down */
  function radii(t, twig_m) {
    const sum = new Float64Array(t.length);
    for (let i = t.length - 1; i >= 0; i--) {
      t[i].r = sum[i] ? Math.sqrt(sum[i]) : twig_m;
      if (i) sum[t[i].parent] += t[i].r ** 2;
    }
  }

  const root = () => [{ p: [0, 0, 0], parent: -1, order: 0 }];
  const twigOf = (form, H) => FORMS[form].twig_m * (H / FORMS[form].ref_m) ** 1.5; /* so the trunk grows as H^1.5 */

  /* a dead conifer: broken at 0.68 H, its limbs cut to stubs but one; the trunk keeps its living radius */
  function snag(H, seed) {
    const live = skeleton('spruce', { height_m: H, seed }), r = rng(seed + 1), top = 0.68 * H, t = root();
    let at = 0;
    t[0].r = live.nodes[0].r;
    for (const n of live.nodes) {
      if (n.order !== 0 || !(n.p[1] > 0 && n.p[1] < top)) continue;
      at = grow(t, at, n.p, 0);
      t[at].r = n.r;
    }
    const head = t[at].r, trunk = t.length;
    /* [across, up], closed down onto the last trunk node */
    const splinters = [[-1, 0], [-0.9, 0.07], [-0.55, 0.012], [-0.3, 0.115], [-0.05, 0.045], [0.25, 0.062], [0.45, 0.008], [0.8, 0.038], [1, 0]]
      .map(([u, v]) => [u * head, top + v * H * (0.85 + 0.3 * r()), 0]);
    splinters.push([head, t[at].p[1], 0], [-head, t[at].p[1], 0]);
    /* a dead limb keeps no smooth curve: it kinks one way and back, swells at the old knots and ends short */
    const limb = (h, side, length, thick, curve) => {
      let node = 0;
      for (let i = 1; i < trunk; i++) if (Math.abs(t[i].p[1] - h) < Math.abs(t[node].p[1] - h)) node = i;
      const rb = t[node].r * thick;
      let d = norm([side, curve > 0.2 ? -0.15 : 0.2 * r(), 0]);
      for (let s = 1; s <= 7; s++) {
        d = norm(add(add(d, jit(r, 0.45)), [0, curve, 0]));
        /* mostly one way and back, now and then twice the same way, in bends and lengths that differ */
        const kink = (s % 2 ? 1 : -1) * (r() < 0.2 ? -0.5 : 1) * (0.12 + 0.75 * r());
        node = grow(t, node, add(t[node].p, scale(norm(add(d, [0, kink, 0.5 * kink * (r() - 0.5)])), length / 7 * (0.55 + 0.9 * r()))), 1);
        t[node].r = rb * (1 - 0.72 * s / 7) * (s === 2 || s === 4 ? 1.18 : 1);
        if (s === 2 || s === 3 || s === 5) {
          const tip = grow(t, node, add(t[node].p, scale(norm(add(d, [side * 0.3, s === 3 ? 0.9 : -0.6, 0.3 * (r() - 0.5)])), length * (s === 2 ? 0.07 : 0.2))), 2);
          t[tip].r = rb * (s === 2 ? 0.3 : 0.16);
        }
      }
    };
    limb(0.4 * H, 1, 0.3 * H, 0.55, 0.3);
    limb(0.56 * H, -1, 0.14 * H, 0.4, 0.12);
    for (const { at: along, az, L } of live.limbs) {
      const base = live.nodes[along[0]].p[1];
      if (base >= top || base < 0.25 * H || r() > 0.2 || Math.abs(Math.cos(az)) < 0.6) continue;
      limb(base, Math.sign(Math.cos(az)), L * (0.1 + 0.2 * r()), 0.22, 0.02);
    }
    return { nodes: t, splinters };
  }

  function skeleton(form, { height_m, seed } = {}) {
    const f = FORMS[form];
    if (!f) throw new RangeError(`no tree form "${form}": ${Object.keys(FORMS).join(', ')}`);
    const [lo, hi, usual] = f.height_m, H = height_m ?? usual, s = seed ?? f.seed;
    if (!(H >= lo && H <= hi)) throw new RangeError(`${form} height_m is ${lo} to ${hi}, not ${H}`);
    if (!Number.isInteger(s)) throw new RangeError(`seed is a whole number, not ${s}`);
    let nodes, extra;
    if (form === 'snag') ({ nodes, ...extra } = snag(H, s));
    else {
      nodes = root();
      extra = { oak, spruce, birch }[form](nodes, H, rng(s)) ?? {};
      radii(nodes, twigOf(form, H));
    }
    nodes.forEach((n, i) => { n.limb = !n.order ? -1 : nodes[n.parent].order ? nodes[n.parent].limb : i; });
    const carried = new Set(nodes.map((n) => n.parent));
    return { form, height_m: H, seed: s, nodes, tips: nodes.flatMap((_, i) => carried.has(i) ? [] : [i]), ...extra };
  }

  /* a steady wind's set: each node slides 0.15 H amount (y/H)^2 downwind. A composition choice, not a wind speed. */
  function lean(nodes, amount) {
    if (!(amount >= 0 && amount <= 1)) throw new RangeError(`lean is 0 to 1, not ${amount}`);
    const H = nodes.reduce((h, n) => Math.max(h, n.p[1]), 0);
    return nodes.map((n) => ({ ...n, p: [n.p[0] + 0.15 * H * amount * (n.p[1] / H) ** 2, n.p[1], n.p[2]] }));
  }

  /* a sum of damped oscillations, one kick about every 5 s, from -1 to 1 */
  function gust(t_s, { f_hz, damping, seed }) {
    if (!Number.isFinite(t_s)) throw new RangeError(`gust time is ${t_s}`);
    if (!(f_hz > 0 && damping > 0 && damping < 1)) throw new RangeError(`gust needs f_hz above 0 and damping in 0..1, not ${f_hz} and ${damping}`);
    const w = TAU * f_hz, ring = w * Math.sqrt(1 - damping ** 2), old_s = 5 / (damping * w); /* older kicks have died */
    let sum = 0;
    for (let k = Math.floor(t_s / 5), n = 0; k >= 0 && n < 500; k--, n++) {
      const r = rng(seed + k), age = t_s - 5 * k - 2 * r(), a = 0.3 + 0.7 * r();
      if (age > old_s) break;
      if (age >= 0) sum += a * Math.exp(-damping * w * age) * Math.sin(ring * age);
    }
    return Math.max(-1, Math.min(1, sum));
  }

  /* diameter at 1.3 m, or at the fork if that is lower; the flare is not in it */
  function dbh_m(sk) {
    let best = 0;
    const top = sk.nodes.reduce((h, n) => n.order ? h : Math.max(h, n.p[1]), 0), want = Math.min(1.3, top);
    for (let i = 1; i < sk.nodes.length; i++) if (!sk.nodes[i].order && Math.abs(sk.nodes[i].p[1] - want) < Math.abs(sk.nodes[best].p[1] - want)) best = i;
    return 2 * sk.nodes[best].r;
  }

  /* how a whole tree sways; null for the snag, which is still. The spruce fit is Moore and Maguire 2004, secondary
     (quoted in https://mdpi.com/1999-4907/11/9/915); the oak's 0.26 Hz is one sycamore's; the rest is design. */
  function sway(sk, bare = false) {
    if (sk.form === 'oak') return { f_hz: 0.26, damping: bare ? 0.039 : 0.086 };
    if (sk.form === 'spruce') return { f_hz: 0.0948 + 3.4317 * dbh_m(sk) * 100 / sk.height_m ** 2, damping: 0.05 };
    if (sk.form === 'birch') return { f_hz: 0.4, damping: 0.05 };
    return null;
  }

  /* one ball of leaves round each group of twig-bearing nodes: {p, r_m, tips, node} */
  function clumps(sk) {
    if (sk.form !== 'oak') throw new RangeError(`clumps are for the oak, not ${sk.form}`);
    const t = sk.nodes, carriers = [...new Set(t.filter((n) => n.order === 3 && t[n.parent].order < 3).map((n) => n.parent))].sort((a, b) => a - b);
    const seeds = [];
    for (const i of carriers) if (!seeds.some((j) => len(sub(t[i].p, t[j].p)) < 0.2 * sk.height_m)) seeds.push(i);
    const groups = seeds.map(() => []);
    for (const i of carriers) {
      let best = 0;
      for (let s = 1; s < seeds.length; s++) if (len(sub(t[i].p, t[seeds[s]].p)) < len(sub(t[i].p, t[seeds[best]].p))) best = s;
      groups[best].push(i);
    }
    return groups.flatMap((g, s) => {
      if (!g.length) return [];
      const p = scale(g.reduce((sum, i) => add(sum, t[i].p), [0, 0, 0]), 1 / g.length);
      return [{ p, r_m: Math.max(...g.map((i) => len(sub(p, t[i].p)))) + 0.025 * sk.height_m, tips: g.length, node: seeds[s] }];
    });
  }

  /* the spruce's foliage for a small drawing (a tree 70 to 150 px tall): two toothed sheets hung under each limb, splayed to either side so that a limb pointing
     at the viewer still covers something, and a leader ending in a point. A sheet is a strip from `top` to `low`,
     with metres down from the limb and along it at each pair. */
  const SPLAY = 35 * RAD, TEETH = 24;
  function needles(sk) {
    if (sk.form !== 'spruce') throw new RangeError(`needles are for the spruce, not ${sk.form}`);
    const r = rng(sk.seed + 2), H = sk.height_m;
    const blades = sk.limbs.flatMap(({ at, az, L }, limb) => [-1, 1].map((side) => {
      const line = at.map((i) => sk.nodes[i].p), drop = 0.06 * L + 0.01 * H, offset = r() * 9;
      const out = [-Math.sin(az) * Math.sin(SPLAY) * side, -Math.cos(SPLAY), Math.cos(az) * Math.sin(SPLAY) * side];
      const sheet = { limb, side, top: [], low: [], down_m: [], along_m: [] };
      let along = 0;
      for (let k = 0; k < TEETH; k++) {
        const u = k / (TEETH - 1) * 8, i = Math.min(7, Math.floor(u)), v = u - i, taper = Math.min(1, (9 - u) / 5);
        const p = add(line[i], scale(sub(line[i + 1], line[i]), v));
        if (k) along += len(sub(p, sheet.top[k - 1]));
        const fall = drop * taper * (k % 2 ? 0.9 + 1.1 * r() : 0.25 + 0.3 * r());
        const q = add(add(p, scale(out, fall / Math.cos(SPLAY))), scale(norm([Math.cos(az), 0, Math.sin(az)]), drop * (r() - 0.5) / 2));
        q[1] = Math.max(0.05, Math.min(q[1], p[1]));
        sheet.top.push(p);
        sheet.low.push(q);
        sheet.down_m.push(fall);
        sheet.along_m.push(along + offset);
      }
      return sheet;
    }));
    const tip = [0, H, 0], foot = [0, 0.85 * H, 0], w = 0.016 * H;
    blades.push({
      limb: -1, side: 0, top: [tip, [-w, 0.9 * H, 0], foot], low: [tip, [w, 0.9 * H, 0], foot],
      down_m: [0, 0.1 * H, 0.15 * H], along_m: [0, w, 0],
    });
    return blades;
  }

  /* the spruce's foliage drawn close: drooping sprays of needles. A strip runs from a spine to a lower edge; `drop_m`
     is how far below the spine the edge hangs. A limb pointing at the viewer is a fan, a strip to each side. */
  function boughs(sk) {
    if (sk.form !== 'spruce') throw new RangeError(`boughs are for the spruce, not ${sk.form}`);
    const r = rng(sk.seed + 2), H = sk.height_m, out = [];
    /* one strip along `line`, hanging `drop` at its deepest, its edge pushed sideways by `lat` */
    const strip = (limb, line, at, drop, lat, deep) => {
      const b = { limb, node: [], top: [], low: [], along_m: [], drop_m: [], deep };
      let along = r() * 9;
      line.forEach((p, k) => {
        const s = k / (line.length - 1), shape = Math.sin(Math.PI * (0.12 + 0.86 * s)) ** 0.7;
        const fall = Math.min(p[1] - 0.05, drop * shape * (k % 2 ? 1 : 0.72) * (0.85 + 0.3 * r()));
        if (k) along += len(sub(p, line[k - 1]));
        b.node.push(at[k]);
        b.top.push(add(p, [0, 0.12 * drop * shape, 0]));
        b.low.push(add(p, [lat * shape, -fall, 0]));
        b.along_m.push(along);
        b.drop_m.push(fall + 0.12 * drop * shape);
      });
      out.push(b);
    };
    sk.limbs.forEach(({ at, az, L }, limb) => {
      const line = at.map((i) => sk.nodes[i].p), front = Math.max(0, Math.sin(az)), deep = 0.55 * Math.max(0, -Math.sin(az));
      /* toward the point of the tree the tufts shrink, so the leader stands clear of them */
      const near_top = Math.min(1, 0.3 + 3.2 * (1 - line[0][1] / H));
      /* sprays: short pointed tufts set along the limb, each drooping out and down to its own side; on a limb pointing
         at the viewer they open into a fan */
      for (let k = 1; k <= 8; k++) {
        const from = line[k], l = (0.16 * L + 0.02 * H) * (1 - 0.3 * k / 8) * near_top * (0.7 + 0.6 * r());
        const side = k % 2 ? 1 : -1, swing = az + side * (0.45 + 0.5 * front + 0.3 * r());
        const dir = norm([Math.cos(swing), -0.35 - 0.4 * r() + (k === 8 ? 0.5 : 0), Math.sin(swing)]);
        const tuft = [0, 0.33, 0.67, 1].map((s) => add(add(from, scale(dir, s * l * 1.5)), [0, 0.35 * l * s * s, 0])).map(([x, y, z]) => [x, Math.max(0.1, y), z]);
        strip(limb, tuft, Array(4).fill(at[k]), l * (0.8 + 0.3 * front), side * front * l * 0.5, deep);
      }
    });
    /* the leader: a spike, its needles widening downward from the point */
    for (const side of [-1, 1]) {
      const line = Array.from({ length: 7 }, (_, k) => [0, H * (1 - 0.15 * k / 6), 0]);
      const b = { limb: -1, node: line.map(() => null), top: line, low: line.map(([, y], k) => [side * H * 0.016 * (k / 6) * (k % 2 ? 1.5 : 0.7), y - H * 0.014 * k / 6, 0]), along_m: line.map((p) => H - p[1]), drop_m: line.map((_, k) => H * 0.023 * k / 6), deep: 0 };
      out.push(b);
    }
    return out;
  }

  /* the root flare, as a factor on a trunk radius at height y: double at the ground, gone 2.2 base radii up */
  const flare = (y, base_r) => 1 + Math.max(0, 1 - y / (2.2 * base_r)) ** 2;

  Object.assign(C, { skeleton, lean, gust, sway, dbh_m, clumps, needles, boughs, flare });
})();
