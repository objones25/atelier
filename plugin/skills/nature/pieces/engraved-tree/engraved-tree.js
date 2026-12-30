/* <engraved-tree>: an oak, a spruce or a snag drawn as an engraved plate, swaying in gusts.
   Needs atelier.js, then creature-geom.js, machine-geom.js and creature-base.js from ../../../creatures/assets/,
   then ../../assets/tree-geom.js, then this.
   Only height_m can carry a number; where the branches go means nothing.
   Sources: see README.md. Shape, wind travel and camera numbers are design values. Metres, y up. */
(function () {
  const C = (globalThis.atelierCreature ??= {});
  const { add, sub, scale, dot, cross, len, norm } = C.v;
  const TAU = Math.PI * 2, RAD = Math.PI / 180;

  const BARK = 32, LEAVES = 36, BOUGH = 39, INK = 11, FAR = 0.45; /* FAR: the fraction of a material that thins the ink most */
  const PITCH = 10, TOWARD = [0, Math.sin(PITCH * RAD), Math.cos(PITCH * RAD)];
  /* tree height on screen, CSS px: below these the finest twigs go, and clumps grow to close the crown */
  const FINE_px = 350, SMALL_px = 110;

  /* plain numbers from attributes; a missing one takes the form's default (tree-geom checks height and seed) */
  function plan({ form, height_m, seed, bare, lean } = {}) {
    const given = (v) => v !== undefined && v !== null && v !== '';
    const number = (name, v) => {
      const n = Number(v);
      if (!Number.isFinite(n)) throw new RangeError(`<engraved-tree> ${name}: "${v}" is not a number`);
      return n;
    };
    const kind = given(form) ? form : 'oak';
    if (!['oak', 'spruce', 'snag'].includes(kind)) throw new RangeError(`<engraved-tree> form is oak, spruce or snag, not "${kind}"`);
    /* a boolean attribute: present, even as "", is bare */
    const stripped = bare !== undefined && bare !== null && bare !== false;
    if (stripped && kind !== 'oak') throw new RangeError(`<engraved-tree> bare is for the oak, not the ${kind}`);
    const out = {
      form: kind,
      height_m: given(height_m) ? number('height_m', height_m) : { oak: 14, spruce: 15, snag: 15 }[kind],
      seed: given(seed) ? number('seed', seed) : { oak: 7, spruce: 3, snag: 11 }[kind],
      bare: stripped,
      lean: given(lean) ? number('lean', lean) : 0,
    };
    if (!(out.lean >= 0 && out.lean <= 1)) throw new RangeError(`<engraved-tree> lean is 0 to 1, not ${lean}`);
    const [lo, hi] = kind === 'oak' ? [6, 20] : [3, 60];
    if (!(out.height_m >= lo && out.height_m <= hi)) throw new RangeError(`<engraved-tree> ${kind} height_m is ${lo} to ${hi}, not ${out.height_m}`);
    return out;
  }

  /* the box that holds the tree through its whole motion, as shares of its height; leaning widens it downwind */
  const FRAME = { oak: { wide: 1.4, high: 1.19, mid: 0.515 }, spruce: { wide: 0.8, high: 1.14, mid: 0.51 }, snag: { wide: 0.78, high: 0.92, mid: 0.41 } };
  function view({ form, height_m: H, lean, bare }) {
    const f = FRAME[form];
    return { yaw: 0, pitch: PITCH, at: [0.075 * lean * H, f.mid * H, 0], span: [(f.wide + 0.15 * lean) * H, f.high * H], radius: H, outlineMin: bare ? 0.001 : 0.003 };
  }

  /* each node's distance out along its limb, as a share of the limb's longest */
  function reaches(nodes) {
    const out = new Float64Array(nodes.length), most = new Map();
    nodes.forEach((n, i) => {
      if (n.limb < 0) return;
      out[i] = (n.limb === i ? 0 : out[n.parent]) + len(sub(n.p, nodes[n.parent].p));
      most.set(n.limb, Math.max(most.get(n.limb) ?? 0, out[i]));
    });
    return out.map((d, i) => d && d / most.get(nodes[i].limb));
  }

  function build(p, { tree_px = 600 } = {}) {
    const upright = C.skeleton(p.form, { height_m: p.height_m, seed: p.seed }), H = p.height_m;
    const sk = { ...upright, nodes: C.lean(upright.nodes, p.lean) };
    const t = sk.nodes, reach = reaches(t), mesh = C.createMesh();
    const limbs = [...new Set(t.map((n) => n.limb).filter((l) => l >= 0))], limbOf = new Map(limbs.map((l, i) => [l, i]));
    const who = [], far = [], own = []; /* per vertex: which limb moves it, how far out it sits, which clump it is */
    const tag = (node) => {
      const limb = node === null ? -1 : limbOf.get(t[node].limb) ?? -1;
      while (who.length < mesh.v.length / 10) { who.push(limb); far.push(node === null ? 0 : reach[node]); }
    };
    /* depth as distance: what stands at the back prints lighter, so one mass of leaves reads in front of another */
    const [zmin, zmax] = t.reduce(([lo, hi], n) => [Math.min(lo, n.p[2]), Math.max(hi, n.p[2])], [0, 0]);
    const away = (z) => Math.max(0, Math.min(1, (zmax - z) / (zmax - zmin || 1)));
    const push = (q, n, u, v, w, material) => mesh.v.push(q[0], q[1], q[2], n[0], n[1], n[2], u, v, w, material);
    const strip = (first, rows) => { for (let k = 0; k < rows - 1; k++) { const a = first + 2 * k; mesh.i.push(a, a + 1, a + 3, a, a + 3, a + 2); } };

    /* bark along a tube: metres along, metres round, and minus the radius */
    const tube = (path, segments, nodes) => {
      const from = mesh.v.length / 10, round = TAU * path.reduce((s, q) => s + q[3], 0) / path.length;
      const way = norm(sub(path[1], path[0]));
      C.loft(mesh, path, { segments, up: Math.abs(way[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1], material: BARK });
      for (let i = from * 10; i < mesh.v.length; i += 10) { mesh.v[i + 7] = (mesh.v[i + 7] - 0.5) * round; mesh.v[i + 8] = -round / TAU; }
      nodes.forEach((node, ring) => {
        while (who.length < from + (ring + 1) * (segments + 1)) { who.push(limbOf.get(t[node].limb) ?? -1); far.push(reach[node]); }
      });
    };

    /* wood as one tube a chain: follow the thickest child, start another tube at each other child */
    const bareWood = p.form === 'oak' && p.bare, leafy = p.form === 'oak' && !p.bare;
    const fork = t.filter((n) => !n.order).at(-1).p;
    /* the bare oak's thickest tangle: side shoots rooted round the fork are left out, so the limbs stand apart */
    const crowded = (i) => bareWood && len(sub(t[i].p, fork)) < 0.17 * H, cut = new Set();
    if (bareWood) t.forEach((n, i) => { if (i && (cut.has(n.parent) || (n.order >= 2 && crowded(n.parent) && t[n.parent].order < 2))) cut.add(i); });
    const small = tree_px < SMALL_px;
    const least_m = p.form === 'snag' ? 0.012 * H / 15 : p.form === 'spruce' ? 0.08 : small || bareWood ? 0.09 : 0.07;
    const kids = t.map(() => []);
    t.forEach((n, i) => i && kids[n.parent].push(i));
    for (const k of kids) k.sort((a, b) => t[b].r - t[a].r);
    const base_r = t[0].r, chains = [[0]], drawn = new Set([0]);
    while (chains.length) {
      const ids = chains.pop();
      for (let i = ids.at(-1); kids[i].length; i = ids.at(-1)) {
        const [main, ...rest] = kids[i];
        for (const c of rest) if (t[c].r >= least_m && !cut.has(c)) chains.push([i, c]);
        if (t[main].r < least_m || cut.has(main)) break;
        ids.push(main);
      }
      if (ids.length < 2) continue;
      for (const id of ids) drawn.add(id);
      const fromRoot = ids[0] === 0;
      let path = ids.map((id, k) => { const r = t[id === ids[0] && !fromRoot ? ids[1] : id].r; return [...t[id].p, r, r]; });
      let nodes = ids;
      if (fromRoot) {
        /* rings close together at the foot, where the trunk spreads into the ground */
        const lift = [0, 0.3, 0.7, 1.2].map((k) => k * base_r).filter((y) => y < path[1][1]);
        const foot = lift.map((y) => [t[1].p[0] * y / t[1].p[1], y, t[1].p[2] * y / t[1].p[1], base_r, base_r]);
        path = [...foot, ...path.slice(1)].map(([x, y, z, r]) => { const out = r * C.flare(y, base_r); return [x, y, z, out, out]; });
        nodes = [...foot.map(() => 0), ...ids.slice(1)];
      }
      /* dead wood is lumpy, and ends in a break, not a sawn cap */
      const broken = p.form === 'snag' && !fromRoot && !kids[ids.at(-1)].length;
      if (p.form === 'snag' && !fromRoot) path = path.map(([x, y, z, r], k) => { const lump = r * (1 + 0.5 * (((k + ids[1]) * 0.618) % 1 - 0.4)); return [x, y, z, lump, lump]; });
      const from = mesh.v.length / 10, segments = p.form === 'snag' && fromRoot ? 28 : t[ids[1]].r > 0.12 * base_r ? 14 : 7;
      tube(path, segments, nodes);
      if (broken) {
        const [a, b] = path.slice(-2), way = norm(sub(b, a)), ring = from + (path.length - 1) * (segments + 1);
        for (let k = 0; k <= segments; k++) {
          const out = b[3] * [3.2, 0.2, 1.4, 0, 2.2, 0.5, 0.9][k % segments % 7];
          for (let j = 0; j < 3; j++) mesh.v[(ring + k) * 10 + j] += way[j] * out;
        }
      }
      /* bark splitting on the dead limbs: short cracks of ink along the side that faces the viewer */
      if (p.form === 'snag' && !fromRoot) path.slice(1).forEach((b, k) => {
        const a = path[k], along = sub(b, a), side = norm(cross(TOWARD, along));
        for (let j = 0; j < 3; j++) {
          const u = (j + ((k + j) * 0.618) % 1) / 3, r = a[3] + (b[3] - a[3]) * u, o = add(add(add(a, scale(along, u)), scale(side, r * (((k * 3 + j) * 0.382) % 1 - 0.5) * 1.4)), scale(TOWARD, r * 1.3));
          const first = mesh.v.length / 10;
          push(o, TOWARD, 0, 0, 0, INK); push(add(add(o, scale(along, 0.45)), scale(side, r * 0.12)), TOWARD, 1, 0.5, 0, INK); push(add(o, scale(side, r * 0.28)), TOWARD, 0, 1, 0, INK);
          mesh.i.push(first, first + 1, first + 2);
          tag(nodes[k + 1]);
        }
      });
      /* the spruce's bole stands in its own shade and is only glimpsed, so it turns from the light above the skirt */
      if (p.form === 'spruce' && fromRoot) for (let k = from * 10; k < mesh.v.length; k += 10) if (mesh.v[k + 1] > 0.12 * H) mesh.v.splice(k + 3, 3, 0.41, -0.74, -0.53);
      /* the snag's broken top: the trunk's own last ring, torn upward to the splinter outline, so there is no joint */
      if (sk.splinters && fromRoot) {
        const spikes = sk.splinters.slice(0, -2), head = spikes.at(-1)[0], ring = from + (path.length - 1) * (segments + 1);
        const at = (u) => {
          const k = Math.max(1, spikes.findIndex((q) => q[0] >= u * head)), [a, ay] = spikes[k - 1], [b, by] = spikes[k];
          return ay + (by - ay) * Math.max(0, Math.min(1, (u * head - a) / (b - a || 1)));
        };
        const cx = path.at(-1)[0], floor = path.at(-1)[1];
        for (let k = 0; k <= segments; k++) {
          const o = (ring + k) * 10, u = Math.max(-1, Math.min(1, (mesh.v[o] - cx) / head));
          /* the back stands lower and more ragged than the front, and no two teeth are alike */
          const jag = mesh.v[o + 2] < 0 ? (k % segments % 2 ? 0.15 : 0.6) : (k % segments % 2 ? 0.55 : 1);
          const rise = Math.max(0, at(u) - floor) * jag;
          mesh.v[o + 1] += rise;
          mesh.v[o + 6] += rise;
        }
      }
    }

    /* root spurs running out into the ground, unequal and unevenly spaced */
    [0.2, 1.5, 2.75, 3.6, 5.1].forEach((az, k) => {
      const long = base_r * (2.6 + 1.2 * ((k * 0.618) % 1)), thick = base_r * (0.6 + 0.2 * ((k * 0.382) % 1));
      const at = (out, y, r) => [Math.cos(az) * out, y, Math.sin(az) * out, r, r];
      tube(C.resample([at(0.5 * base_r, 1.3 * base_r, thick * 0.8), at(1.3 * base_r, 0.45 * base_r, thick), at(2.2 * base_r, 0.14 * base_r, thick * 0.55), at(long, -0.2 * base_r, thick * 0.15)], 9), 10, Array(9).fill(0));
    });

    /* grass round the foot, so the tree stands in the ground and not on it: uneven tufts, thinning outward */
    C.row(46, { jitter: 0.9, seed: 3 }).forEach((s, k) => {
      const az = s * TAU, out = base_r * (1.6 + 5 * ((k * 0.618) % 1) ** 1.6), x = Math.cos(az) * out, z = Math.sin(az) * out * 0.7;
      for (let j = -1; j <= 1; j++) {
        const tall = H / tree_px * (7 - 2 * Math.abs(j) + 5 * ((k * 0.382) % 1)), w = H / tree_px * 0.7, from = mesh.v.length / 10;
        push([x + j * w * 2 - w, 0, z], TOWARD, 0, 0, 0, INK); push([x + j * w * 2 + w, 0, z], TOWARD, 0, 1, 0, INK);
        push([x + j * w * 4.5, tall, z], TOWARD, 1, 0.5, 0, INK);
        mesh.i.push(from, from + 1, from + 2);
        tag(null);
      }
    });

    /* what is too thin for a tube is a ribbon of ink facing the viewer; the oak shows it only when not in full leaf */
    if (bareWood) {
      const least_w = H / tree_px * 0.9; /* 0.9 CSS px in metres */
      t.forEach((n, i) => {
        if (!i || drawn.has(i) || cut.has(i) || crowded(i) || (n.order === 3 && tree_px < FINE_px)) return;
        const a = t[n.parent].p, b = n.p, w = Math.max(2 * n.r, least_w) / 2, side = scale(norm(cross(TOWARD, sub(b, a))), w);
        const from = mesh.v.length / 10;
        for (const [q, u] of [[a, 0], [b, 1]]) { push(add(q, side), TOWARD, u, 0, 0, INK); push(sub(q, side), TOWARD, u, 1, 0, INK); }
        strip(from, 2);
        tag(i);
      });
    }

    /* wood among foliage stands behind it: turned from the light, and with 100 more off its third coordinate, which
       tells the renderer not to rule round it, so a limb seen through gaps reads as one branch and not as outlined scraps */
    const under = leafy ? fork[1] * 1.04 : p.form === 'spruce' ? -H : Infinity;
    for (let k = 0; k < mesh.v.length; k += 10) {
      if (mesh.v[k + 9] !== BARK) continue;
      /* and 50 off the leafed oak's trunk below, so no line is ruled across it where it passes into the crown */
      if (mesh.v[k + 1] <= under) { if (leafy) mesh.v[k + 8] -= 50; continue; }
      mesh.v.splice(k + 3, 3, ...(leafy ? [0.3, -0.35, 0.89] : [0.41, -0.74, -0.53]));
      mesh.v[k + 8] -= 100;
    }

    let cards = 0;
    if (leafy) {
      const k = small ? 0.65 : 0.5, right = [1, 0, 0], up = cross(TOWARD, right);
      const middle = [0.075 * p.lean * H, 0.55 * H, 0];
      /* nearest first, here and in the spruce: the depth test then spares the shader what is covered */
      for (const c of C.clumps(sk).sort((a, b) => b.p[2] - a.p[2])) {
        const r = c.r_m * k, from = mesh.v.length / 10;
        /* the normal says where the clump sits in the crown: its direction is the dome's, which lights the crown as
           one body, and its length falls short of 1 inside, which the renderer shades */
        const d = sub(c.p, middle), depth_ = Math.hypot(d[0] / (0.575 * H), d[1] / (0.42 * H), d[2] / (0.575 * H));
        const facing = scale(norm(d), Math.max(0.25, Math.min(1, 1.4 * depth_ - 0.15)));
        const material = LEAVES + FAR * 0.6 * away(c.p[2]) ** 2;
        /* drawn a little nearer than it grows (the same place on screen), so it hides the limb ends inside it */
        const at = add(c.p, scale(TOWARD, 0.7 * c.r_m));
        for (const [u, v] of [[-1.25, -1.25], [1.25, -1.25], [-1.25, 1.25], [1.25, 1.25]]) push(add(at, add(scale(right, u * r), scale(up, v * r))), facing, u, v, r, material);
        mesh.i.push(from, from + 1, from + 2, from + 1, from + 3, from + 2);
        tag(c.node);
        while (own.length < mesh.v.length / 10) own.push(own.length < from ? -1 : cards);
        cards++;
      }
    }

    let blades = 0;
    if (p.form === 'spruce') {
      const nearness = (b) => b.top.reduce((s, q) => s + q[2], 0) / b.top.length;
      for (const b of C.boughs(sk).sort((a, b2) => nearness(b2) - nearness(a))) {
        const from = mesh.v.length / 10;
        b.top.forEach((q, k) => {
          const material = BOUGH + FAR * Math.min(1, b.deep + 0.35 * away(q[2]));
          push(q, TOWARD, b.along_m[k], 0, 0, material);
          push(b.low[k], TOWARD, b.along_m[k], b.drop_m[k], 1, material);
        });
        strip(from, b.top.length);
        b.node.forEach((node) => { for (let j = 0; j < 2; j++) { who.push(node === null ? -1 : limbOf.get(t[node].limb)); far.push(node === null ? 0 : reach[node]); } });
        blades++;
      }
    }

    return {
      v: Float32Array.from(mesh.v), i: Uint32Array.from(mesh.i), who: Int16Array.from(who), far: Float32Array.from(far),
      own: Int16Array.from({ length: mesh.v.length / 10 }, (_, n) => own[n] ?? -1),
      H, limbs: limbs.length, cards, blades, sway: C.sway(sk, p.bare), seed: p.seed,
    };
  }

  /* writes `built`, as the wind has it at t_s, into out (10 numbers a vertex, from `at`). kick_s: when the last
     extra gust was sent, or null. The frequency and damping are the tree's own; the amplitudes, as shares of the
     height, and the limbs' lag are design values: an idle sway of 0.6% and a sent gust of 5.5% at the top */
  function move(built, out, { t_s, kick_s = null }, at = 0) {
    const { v, who, far, own, H, sway, seed, limbs, cards } = built;
    if (!sway) return;
    const w = TAU * sway.f_hz, ring = w * Math.sqrt(1 - sway.damping ** 2);
    const age = kick_s === null ? 0 : Math.max(0, t_s - kick_s);
    const kick = (s) => s > 0 ? Math.exp(-sway.damping * w * s) * Math.sin(ring * s) : 0;
    const trunk_m = H * (0.006 * C.gust(t_s, { ...sway, seed }) + 0.055 * kick(age));
    const dx = new Float64Array(limbs), dy = new Float64Array(limbs);
    for (let i = 0; i < limbs; i++) {
      /* each limb answers a little after the trunk, a tenth of a period or so, and dips as it is pushed */
      const late = kick(age - (0.11 + 0.025 * (i % 5)) / sway.f_hz);
      dx[i] = 0.035 * H * late;
      dy[i] = H * (0.003 * C.gust(t_s, { f_hz: sway.f_hz * (2 + (i % 5) / 4), damping: sway.damping, seed: seed + 1000 + i }) - 0.012 * late);
    }
    /* and each clump of leaves stirs by itself, harder while a gust is in the crown */
    const stir = H * (0.0015 + 0.005 * (age > 0 ? Math.exp(-sway.damping * w * age) : 0));
    const cx = new Float64Array(cards), cy = new Float64Array(cards);
    for (let c = 0; c < cards; c++) {
      const phase = w * (2.3 + 0.2 * (c % 7)) * t_s + c * 2.4;
      cx[c] = stir * Math.sin(phase);
      cy[c] = 0.6 * stir * Math.cos(phase * 0.8 + c);
    }
    for (let k = 0, n = 0; n < who.length; k += 10, n++) {
      const y = v[k + 1], h = y / H, limb = who[n], clump = own[n];
      let x = v[k] + trunk_m * h * h, up = y;
      if (limb >= 0) { x += dx[limb] * far[n]; up += dy[limb] * far[n]; }
      if (clump >= 0) { x += cx[clump]; up += cy[clump]; }
      out[at + k] = x;
      out[at + k + 1] = up;
    }
  }

  function describe(p, { still = false, sway } = {}) {
    if (p.form === 'snag') return `A dead conifer, ${p.height_m}\u00a0m when it lived, snapped off and standing still.`;
    const leaf = p.form !== 'oak' ? '' : p.bare ? ', bare' : ' in leaf';
    const bent = p.lean > 0.05 ? ', bent by a steady wind' : '';
    const every = 1 / sway.f_hz, once = every.toFixed(1) === '1.0' ? 'a second' : `every ${every >= 1.5 ? Math.round(every) : every.toFixed(1)}\u00a0seconds`;
    return `${/^(8|11|18)(\.|$)/.test(p.height_m) ? 'An' : 'A'} ${p.height_m}\u00a0m ${p.form}${leaf}${bent}, ${still ? 'standing still' : `swaying once ${once}`}.`;
  }

  C.engravedTree = { plan, view, build, move, describe };
  if (!C.AtelierCreature) return;

  const ATTRS = ['form', 'height_m', 'seed', 'bare', 'lean'];
  /* the runtime's floor: a quad, the first four vertices of the mesh it hands to build() */
  const GROUND_V = 40, GROUND_I = [0, 2, 1, 1, 2, 3];

  class EngravedTree extends C.AtelierCreature {
    static observedAttributes = [...C.AtelierCreature.observedAttributes, ...ATTRS];

    get animal() { return 'Tree'; }
    get action() { return 'Send a gust'; }
    get motionless() { return this.form === 'snag' || super.motionless; }
    get form() { return this.getAttribute('form') || 'oak'; }
    /* a still tree shows its lean at least a little, so it does not look frozen; the snag has its own stillness */
    get plan() {
      const p = plan(Object.fromEntries(ATTRS.map((a) => [a, this.getAttribute(a)])));
      if (super.motionless && p.form !== 'snag') p.lean = Math.max(p.lean, 0.1);
      return p;
    }
    get view() { return view(this.plan); }

    connectedCallback() {
      this.refused = true;
      void this.plan; // throws on a bad value before anything is built, so that a good one can still start it
      this.refused = false;
      super.connectedCallback();
    }

    attributeChangedCallback(name) {
      if (!ATTRS.includes(name)) return super.attributeChangedCallback(name);
      if (this.refused && this.isConnected) return this.connectedCallback();
      if (!this.abort) return;
      this.stage.style.setProperty('--_creature-aspect', `${this.view.span[0]} / ${this.view.span[1]}`);
      this.fit();
      this.sync();
    }

    reset() { this.wind = { t_s: 0, kick_s: null, held: false }; }
    pose() { this.wind = { t_s: 0, kick_s: null, held: false }; }
    step(dt_s, held) {
      const w = this.wind;
      w.t_s += dt_s;
      if (held && !w.held) w.kick_s = w.t_s;
      w.held = held;
    }

    /* the mesh is built once for a plan and a size; each frame only slides it */
    cached() {
      const p = this.plan, v = view(p), H = p.height_m;
      const tree_px = H * Math.min(this.stage.clientWidth / v.span[0], this.stage.clientHeight / v.span[1]) || 600;
      const rough = Math.round(tree_px / 40) * 40 || 40; /* a resize rebuilds only in steps */
      const key = JSON.stringify([p, rough]);
      if (this.kept?.key === key) return this.kept;
      const built = build(p, { tree_px: rough });
      const out = new Float32Array(GROUND_V + built.v.length), index = new Uint32Array(GROUND_I.length + built.i.length);
      out.set(built.v, GROUND_V);
      index.set(GROUND_I);
      for (let k = 0; k < built.i.length; k++) index[GROUND_I.length + k] = built.i[k] + GROUND_V / 10;
      return (this.kept = { key, p, built, out, index });
    }

    build(mesh) {
      const { built, out, index } = this.cached();
      out.set(mesh.v.slice(0, GROUND_V));
      move(built, out, this.wind, GROUND_V);
      mesh.v = out;
      mesh.i = index;
      return {};
    }

    describe() { const { p, built } = this.cached(); return describe(p, { still: this.motionless, sway: built.sway }); }
  }
  C.AtelierCreature.define('engraved-tree', EngravedTree);
})();
