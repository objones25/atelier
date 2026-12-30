/* Through trusses and their member forces, for the structures kit. Feet, y up from the bottom chord. Pure: no DOM.
     structuresTruss.truss({ type: 'pratt' | 'parker' | 'warren' | 'k', span? }) -> { type, span, panels, depth, nodes, members, deck }
     structuresTruss.deckLoads(t, [{ x, load }]) -> downward load per node, each axle shared by the two nearest lower joints
     structuresTruss.solve(t, loads) -> { forces, reactions: [left, right] }   tension positive, one force per member
   Pin-jointed, pinned at the left end and on a roller at the right, so the method of joints settles every force.
   The centre panels of the Pratt and Parker have a second, crossed tie: a tie cannot push, so whichever of the two
   would be pushed hangs slack and carries nothing. No self-weight: every force comes from the loads given. */
(function (g) {
  // Parker: Wyman Bridge, 170 ft pin to pin in 10 panels. Joint depths estimated from HAER AR-38 sheet 1:
  // 17 ft at the hip, then 22.7, 24, 24.7 and 24.8 ft at centre; counters cross the four centre panels, as drawn there.
  // Pratt and Warren: 8 panels, 1.4 panels deep. K: 8 panels, 2 panels deep (design values; the K is longer, as K trusses are).
  const TYPES = {
    pratt: { span: 170, panels: 8, counters: 1, depth: (panel) => 1.4 * panel },
    parker: { span: 170, panels: 10, counters: 2, depth: (panel, i) => (panel * [17, 22.7, 24, 24.7, 24.8][Math.min(i, 10 - i) - 1]) / 17 },
    warren: { span: 170, panels: 8, depth: (panel) => 1.4 * panel },
    k: { span: 320, panels: 8, depth: (panel) => 2 * panel },
  };
  const SPAN_MAX_FT = 2000;

  function truss({ type = 'parker', span } = {}) {
    const spec = TYPES[type];
    if (!spec) throw new RangeError(`truss: type "${type}"; use ${Object.keys(TYPES).join(', ')}`);
    span ??= spec.span;
    if (!(span > 0) || span > SPAN_MAX_FT) throw new RangeError(`truss: span ${span} ft`);
    const n = spec.panels, panel = span / n, mid = n / 2;
    const nodes = [], members = [];
    const joint = (name, x, y) => nodes.push({ name, x, y }) - 1;
    const add = (kind, a, b, more) => members.push({ kind, a, b, name: `${nodes[a].name}–${nodes[b].name}`, ...more }) - 1;
    const L = Array.from({ length: n + 1 }, (_, i) => joint(`L${i}`, i * panel, 0));
    // the Warren's top joints sit over the middle of each panel; the others stand over the lower joints
    const U = type === 'warren'
      ? Array.from({ length: n }, (_, i) => joint(`U${i + 1}`, (i + 0.5) * panel, spec.depth(panel)))
      : Array.from({ length: n + 1 }, (_, i) => (i > 0 && i < n ? joint(`U${i}`, i * panel, spec.depth(panel, i)) : null));
    for (let i = 0; i < n; i++) add('bottom', L[i], L[i + 1]);
    const top = U.filter((u) => u !== null);
    add('end', L[0], top[0]);
    for (let i = 0; i + 1 < top.length; i++) add('top', top[i], top[i + 1]);
    add('end', top.at(-1), L[n]);

    if (type === 'warren') {
      for (let i = 0; i < n - 1; i++) { add('diagonal', U[i], L[i + 1]); add('diagonal', L[i + 1], U[i + 1]); }
    } else if (type === 'k') {
      // verticals 2, 3 and their mirrors are split, and each K points at the centre
      const split = (i) => i > 1 && i < n - 1 && i !== mid;
      const M = L.map((_, i) => (split(i) ? joint(`M${i}`, i * panel, nodes[U[i]].y / 2) : null));
      for (let i = 1; i < n; i++) {
        if (split(i)) { add('post-lower', L[i], M[i]); add('post-upper', M[i], U[i]); }
        else add(i === mid ? 'vertical' : 'hip', L[i], U[i]);
      }
      for (let i = 2; i < n - 1; i++) {
        if (i === mid) continue;
        const from = i < mid ? i - 1 : i + 1;
        add('k-upper', U[from], M[i]);
        add('k-lower', L[from], M[i]);
      }
      add('diagonal', U[mid - 1], L[mid]);
      add('diagonal', U[mid + 1], L[mid]);
    } else {
      for (let i = 1; i < n; i++) add(i === 1 || i === n - 1 ? 'hip' : 'vertical', L[i], U[i]);
      // Pratt diagonals run down toward the centre
      for (let p = 1; p < n - 1; p++) {
        const [hi, lo] = p < mid ? [p, p + 1] : [p + 1, p];
        const main = add('diagonal', U[hi], L[lo]);
        if (p >= mid - spec.counters && p < mid + spec.counters) {
          members[main].paired = true;
          add('counter', L[hi], U[lo], { counterOf: main });
        }
      }
    }
    return { type, span, panels: n, depth: Math.max(...nodes.map((p) => p.y)), nodes, members, deck: L };
  }

  function deckLoads(t, axles) {
    const loads = t.nodes.map(() => 0), panel = t.span / t.panels;
    for (const { x, load } of axles) {
      if (x < 0 || x > t.span) continue;
      const i = Math.min(t.panels - 1, Math.floor(x / panel)), share = x / panel - i;
      loads[t.deck[i]] += load * (1 - share);
      loads[t.deck[i + 1]] += load * share;
    }
    return loads;
  }

  /* Gaussian elimination with partial pivoting: two equations a joint, under 50 unknowns */
  function linear(A, b) {
    const n = b.length;
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (Math.abs(A[p][c]) < 1e-9) throw new Error('truss: the frame is a mechanism');
      [A[c], A[p]] = [A[p], A[c]];
      [b[c], b[p]] = [b[p], b[c]];
      for (let r = c + 1; r < n; r++) {
        const k = A[r][c] / A[c][c];
        if (!k) continue;
        for (let j = c; j < n; j++) A[r][j] -= k * A[c][j];
        b[r] -= k * b[c];
      }
    }
    const x = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
      let s = b[r];
      for (let j = r + 1; j < n; j++) s -= A[r][j] * x[j];
      x[r] = s / A[r][r];
    }
    return x;
  }

  function joints(t, loads, active) {
    const size = t.nodes.length * 2, A = Array.from({ length: size }, () => Array(size).fill(0)), b = Array(size).fill(0);
    active.forEach((k, col) => {
      const { a, b: z } = t.members[k], p = t.nodes[a], q = t.nodes[z], len = Math.hypot(q.x - p.x, q.y - p.y);
      const ux = (q.x - p.x) / len, uy = (q.y - p.y) / len;
      A[a * 2][col] += ux; A[a * 2 + 1][col] += uy;
      A[z * 2][col] -= ux; A[z * 2 + 1][col] -= uy;
    });
    const left = t.deck[0], right = t.deck.at(-1), m = active.length;
    A[left * 2][m] = 1; A[left * 2 + 1][m + 1] = 1; A[right * 2 + 1][m + 2] = 1;
    loads.forEach((w, i) => { b[i * 2 + 1] = w; });
    return linear(A, b);
  }

  function solve(t, loads) {
    if (loads.length !== t.nodes.length || !loads.every(Number.isFinite)) throw new RangeError(`truss: ${loads.length} loads for ${t.nodes.length} joints`);
    const counters = t.members.flatMap((m, k) => (m.kind === 'counter' ? [k] : []));
    const slack = new Set(counters), tol = 1e-9 * Math.max(1, ...loads.map(Math.abs));
    // each pass can only swap a pair once, so one more pass than there are pairs settles it
    for (let pass = 0; pass <= counters.length; pass++) {
      const active = t.members.map((_, k) => k).filter((k) => !slack.has(k));
      const x = joints(t, loads, active);
      const forces = t.members.map(() => 0);
      active.forEach((k, col) => { forces[k] = x[col]; });
      let swapped = false;
      for (const c of counters) {
        const main = t.members[c].counterOf, [on, off] = slack.has(c) ? [main, c] : [c, main];
        if (forces[on] < -tol) { slack.add(on); slack.delete(off); swapped = true; }
      }
      if (!swapped) return { forces, reactions: [x[active.length + 1], x[active.length + 2]] };
    }
    throw new Error('truss: the counters did not settle');
  }

  g.structuresTruss = { truss, deckLoads, solve };
})(globalThis);
