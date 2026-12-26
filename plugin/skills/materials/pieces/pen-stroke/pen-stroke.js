/* penStroke: a slightly hand-drawn line, box or ellipse that is the same on every render.
   penStroke.path(d, {seed, roughness, passes})  d uses absolute M L H V Z only
   penStroke.box(x, y, w, h, opts)   penStroke.ellipse(cx, cy, rx, ry, opts)
   penStroke.apply(root) redraws every [data-pen="seed"] shape under root; without script they stay straight.
   No point strays more than 2 * roughness from the ideal line. */
(function (g) {
  const ROUGHNESS_MAX = 3;
  const PASSES_MAX = 2;
  const ARCS = 8;

  /* mulberry32; strings are hashed (FNV-1a) */
  function random(seed) {
    let a = typeof seed === 'number' ? seed >>> 0 : [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1; // -1..1
    };
  }
  const settings = ({ seed = 1, roughness = 1, passes = 1 } = {}) => {
    if (!Number.isFinite(roughness)) throw new TypeError(`penStroke: roughness ${roughness} is not a number`);
    return { rnd: random(seed), j: Math.min(ROUGHNESS_MAX, Math.max(0, roughness)), passes: Math.min(PASSES_MAX, Math.max(1, Math.round(passes))) };
  };
  const f = (n) => String(Math.round(n * 100) / 100);
  const at = (p) => `${f(p[0])} ${f(p[1])}`;
  const finite = (...all) => { if (!all.every(Number.isFinite)) throw new TypeError(`penStroke: ${all} are not all numbers`); };

  /* loose ends and a slight bow, after RoughJS's line algorithm; the bow is damped on short lines */
  function stroke(p, q, { rnd, j }) {
    const a = [p[0] + rnd() * j / 2, p[1] + rnd() * j / 2], b = [q[0] + rnd() * j / 2, q[1] + rnd() * j / 2];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const bow = rnd() * j * Math.min(1, len / 100);
    const on = (t, k) => [a[0] + dx * t - (dy / len) * bow * k, a[1] + dy * t + (dx / len) * bow * k];
    return `M${at(a)}C${at(on(0.5, 1))} ${at(on(0.75, 0.8))} ${at(b)}`;
  }

  function segments(d) {
    const tokens = String(d).match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [];
    const out = [];
    let cmd, here, start, i = 0;
    const next = () => {
      const n = Number(tokens[i++]);
      if (!Number.isFinite(n)) throw new TypeError(`penStroke: bad path "${d}"`);
      return n;
    };
    while (i < tokens.length) {
      if (/[A-Za-z]/.test(tokens[i])) cmd = tokens[i++];
      if (!'MLHVZ'.includes(cmd ?? '?') || (!here && cmd !== 'M')) throw new TypeError(`penStroke: only absolute M L H V Z, not "${d}"`);
      let to;
      if (cmd === 'Z') { to = start; cmd = undefined; }
      else if (cmd === 'H') to = [next(), here[1]];
      else if (cmd === 'V') to = [here[0], next()];
      else to = [next(), next()];
      if (cmd === 'M') { start = to; cmd = 'L'; } else out.push([here, to]);
      here = to;
    }
    if (!out.length) throw new TypeError(`penStroke: nothing to draw in "${d}"`);
    return out;
  }

  const twice = (opts, draw) => {
    const s = settings(opts);
    return Array.from({ length: s.passes }, () => draw(s)).join('');
  };
  const path = (d, opts) => { const list = segments(d); return twice(opts, (s) => list.map(([p, q]) => stroke(p, q, s)).join('')); };
  const box = (x, y, w, h, opts) => { finite(x, y, w, h); return path(`M${x} ${y}H${x + w}V${y + h}H${x}Z`, opts); };

  /* radii wander and the two ends do not quite meet */
  function ellipse(cx, cy, rx, ry, opts) {
    finite(cx, cy, rx, ry);
    return twice(opts, ({ rnd, j }) => {
      const from = Math.PI * (1 + rnd() * 0.3), step = (Math.PI * 2 + 0.12 + rnd() * 0.2) / ARCS, k = (4 / 3) * Math.tan(step / 4);
      const anchors = Array.from({ length: ARCS + 1 }, (_, i) => ({ t: from + i * step, o: rnd() * j }));
      const on = ({ t, o }) => [cx + (rx + o) * Math.cos(t), cy + (ry + o) * Math.sin(t)];
      const lean = ({ t, o }, way) => [on({ t, o })[0] - way * k * (rx + o) * Math.sin(t), on({ t, o })[1] + way * k * (ry + o) * Math.cos(t)];
      return anchors.slice(1).reduce((d, b, i) => `${d}C${at(lean(anchors[i], 1))} ${at(lean(b, -1))} ${at(on(b))}`, `M${at(on(anchors[0]))}`);
    });
  }

  const SHAPES = {
    path: (el, o) => path(el.getAttribute('d'), o),
    line: (el, o) => path(`M${el.x1.baseVal.value} ${el.y1.baseVal.value}L${el.x2.baseVal.value} ${el.y2.baseVal.value}`, o),
    rect: (el, o) => box(el.x.baseVal.value, el.y.baseVal.value, el.width.baseVal.value, el.height.baseVal.value, o),
    circle: (el, o) => ellipse(el.cx.baseVal.value, el.cy.baseVal.value, el.r.baseVal.value, el.r.baseVal.value, o),
    ellipse: (el, o) => ellipse(el.cx.baseVal.value, el.cy.baseVal.value, el.rx.baseVal.value, el.ry.baseVal.value, o),
  };
  const GEOMETRY = ['d', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'cx', 'cy', 'r', 'rx', 'ry', 'data-pen'];

  function apply(root = document) {
    for (const el of root.querySelectorAll('[data-pen]')) {
      const shape = SHAPES[el.localName];
      if (!shape) throw new TypeError(`penStroke: cannot redraw <${el.localName}>`);
      const d = shape(el, { seed: el.getAttribute('data-pen') || 1, roughness: Number(el.getAttribute('data-roughness') ?? 1), passes: Number(el.getAttribute('data-passes') ?? 1) });
      const drawn = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      for (const { name, value } of el.attributes) if (!GEOMETRY.includes(name)) drawn.setAttribute(name, value);
      drawn.setAttribute('d', d);
      drawn.append(...el.childNodes);
      el.replaceWith(drawn);
    }
  }

  g.penStroke = { path, box, ellipse, apply };
})(globalThis);
