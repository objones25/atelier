/* <load-line>: a ship's side amidships, floating as deep as a value, with the load line mark and one bar per named limit.
   SVG with HTML labels; needs load-line.css. The mark's proportions are the regulation's (see README.md);
   plating, sizes and the hull's height are design values. */
(function () {
  const NB = '\u00a0', TILE_PX = 260, LABEL_GAP = 38, LIMITS_MAX = 6;
  const ATTRS = ['name', 'value', 'max', 'min', 'unit', 'limits', 'now', 'note'];
  const fail = (what) => { throw new RangeError(`<load-line> ${what}`); };

  /* ---- the reading ---- */

  function number(name, raw, fallback) {
    if (raw === null || raw === undefined || String(raw).trim() === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fail(`${name} must be a number, not "${raw}"`);
  }

  function model(attrs) {
    const value = number('value', attrs.value, null), max = number('max', attrs.max, 100), min = number('min', attrs.min, 0);
    if (value !== null && value < 0) fail(`value must not be negative: ${value}`);
    if (max <= 0) fail(`max must be above 0: ${max}`);
    if (min < 0 || min >= max) fail(`min must be from 0 to below max: ${min}`);
    let list;
    try { list = JSON.parse(attrs.limits ?? ''); } catch { fail(`limits is not JSON: ${attrs.limits}`); }
    if (!Array.isArray(list) || !list.length || list.length > LIMITS_MAX) fail(`limits must hold 1 to ${LIMITS_MAX} [name, value] pairs`);
    const limits = list.map((pair) => {
      if (!Array.isArray(pair) || typeof pair[0] !== 'string' || !pair[0].trim() || typeof pair[1] !== 'number') fail(`limits holds ${JSON.stringify(pair)}, not [name, number]`);
      const [name, at] = pair;
      if (at < min || at > max) fail(`the ${name} limit, ${at}, is outside ${min} to ${max}`);
      return { name, at };
    });
    limits.forEach((l, i) => { if (limits.findIndex((o) => o.name === l.name) !== i) fail(`limits names ${l.name} twice`); });
    const now = attrs.now ? limits.find((l) => l.name === attrs.now) ?? fail(`now is "${attrs.now}", which is not one of the limits`) : limits[0];
    const digits = digitsFor([0, min, max, ...limits.map((l) => l.at), ...(value === null ? [] : [value])]);
    return { digits, name: attrs.name || 'Load', value, max, min, unit: attrs.unit || '', limits, main: limits[0], now, note: attrs.note || '' };
  }

  /* floating point noise is not a difference */
  const same = (a, b) => Math.abs(a - b) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b));
  /* the fewest decimals, 2 or more, at which numbers that differ also look different and so does the gap between them */
  function digitsFor(all) {
    const clear = (d) => all.every((a, i) => all.slice(i + 1).every((b) => same(a, b) || (a.toFixed(d) !== b.toFixed(d) && Math.abs(a - b) >= 0.5 * 10 ** -d)));
    let d = 2;
    while (d < 20 && !clear(d)) d++;
    return d;
  }
  const format = (n, d) => new Intl.NumberFormat('en-US', { maximumFractionDigits: d }).format(n);
  const amount = (m, n) => format(n, m.digits) + (m.unit ? NB + m.unit : '');
  const over = (m) => m.value !== null && m.value > m.now.at && !same(m.value, m.now.at);
  function status(m) {
    if (m.value === null) return '';
    if (same(m.value, m.now.at)) return `At the ${m.now.name} limit`;
    return `${amount(m, Math.abs(m.value - m.now.at))} ${over(m) ? 'over' : 'under'} the ${m.now.name} limit`;
  }
  const past = (m) => (m.value !== null && m.value > m.max && !same(m.value, m.max) ? `${amount(m, m.value - m.max)} past capacity` : '');
  function describe(m) {
    const rest = m.limits.filter((l) => l !== m.now).sort((a, b) => a.at - b.at);
    const limits = `Limits: ${[`${m.now.name} ${amount(m, m.now.at)} (in force)`, ...rest.map((l) => `${l.name} ${amount(m, l.at)}`)].join(', ')}.`;
    if (m.value === null) return `${m.name}: no reading. ${limits}`;
    return [`${m.name}: ${format(m.value, m.digits)} of ${amount(m, m.max)}.`, `${status(m)}.`, past(m) && `${past(m)}.`, limits].filter(Boolean).join(' ');
  }

  /* ---- geometry ---- */

  const yScale = ({ min, max }, top, bottom) => (v) => bottom + (v - min) / (max - min) * (top - bottom);

  /* the load line mark in px, u px to the inch: ring at (cx, cy), one bar per y in ys, forward (right) of an upright.
     A bar is an inch thick, or half the gap to its nearest neighbour if that is less, but never too thin to see */
  function mark(u, cx, cy, ys) {
    const x = cx + 20.5 * u, y0 = Math.min(cy, ...ys);
    const thick = (y) => Math.max(Math.min(u, 1.5), Math.min(u, ...ys.filter((o) => o !== y).map((o) => Math.abs(o - y) / 2)));
    return {
      ring: { cx, cy, r: 5.5 * u, w: u },
      line: { x: cx - 9 * u, y: cy, w: 18 * u, h: u },
      post: { x, y: y0, w: u, h: Math.max(cy, ...ys) + u - y0 },
      bars: ys.map((y) => ({ x: x + u, y, w: 9 * u, h: thick(y) })),
    };
  }

  function ticks(lo, hi) {
    const raw = (hi - lo) / 5, ten = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].map((k) => k * ten).find((s) => s >= raw * 0.999);
    const from = Math.ceil(lo / step - 1e-9), to = Math.floor(hi / step + 1e-9);
    return Array.from({ length: to - from + 1 }, (_, i) => +((from + i) * step).toPrecision(12));
  }

  /* what the scale prints: enough decimals for its step, and 10M rather than 10,000,000 */
  function numerals(list) {
    const step = list.length > 1 ? list[1] - list[0] : 1, plain = list.map((n) => format(n, Math.min(20, Math.max(0, Math.ceil(-Math.log10(step) - 1e-9)))));
    const short = list.map((n) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n));
    return plain.some((t) => t.length > 6) && new Set(short).size === short.length ? short : plain;
  }

  /* sorted places moved apart by at least gap, inside lo..hi: push down, then back up from the end */
  function spread(ys, gap, lo, hi) {
    const out = [...ys];
    for (let i = 0; i < out.length; i++) out[i] = Math.max(out[i], i ? out[i - 1] + gap : lo);
    for (let i = out.length - 1; i >= 0; i--) out[i] = Math.min(out[i], i === out.length - 1 ? hi : out[i + 1] - gap);
    return out;
  }

  globalThis.atelierLoadLine = { model, status, over, describe, yScale, mark, ticks, numerals, spread };
  if (!globalThis.customElements) return; // node stops here

  /* ---- drawing ---- */

  const make = (tag, cls, text) => { const el = document.createElement(tag); el.className = cls; if (text !== undefined) el.textContent = text; return el; };
  const f = (n) => n.toFixed(1);
  const rect = (r) => `M${f(r.x)} ${f(r.y)}h${f(r.w)}v${f(r.h)}h${f(-r.w)}z`;
  const path = (cls, d) => `<path class="load-line__${cls}" d="${d}"/>`;
  const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* the fore half of a freighter: her side runs off the plate aft, and ends forward in a raked stem */
  function hull(S, H, deck, tile) {
    const top = deck - H * 0.055, step = S * 0.77, fore = top - H * 0.085, head = fore - H * 0.03, tip = S * 0.985, foot = S * 0.835;
    const outline = `M0 ${f(top)}H${f(step)}L${f(step + S * 0.018)} ${f(fore)}Q${f(S * 0.9)} ${f(fore)} ${f(tip)} ${f(head)}`
      + `Q${f(S * 0.945)} ${f(H * 0.42)} ${f(S * 0.905)} ${f(H * 0.68)}Q${f(S * 0.885)} ${f(H * 0.93)} ${f(foot)} ${f(H)}H0z`;
    const gap = tile ? 3.4 : 4, r = random(71);
    let ink = '', light = '', turn = '', seam = '', lap = '', rivets = '', butts = '';
    for (let y = head; y < H; y += gap) ink += `M0 ${f(y)}H${S}`;
    /* the bow turns away: a lit band where the side starts to curve, then strokes that swell toward the stem */
    const wedge = (x0, x1, y, t) => `M${f(x0)} ${f(y)}L${f(x1)} ${f(y - t)}V${f(y + t)}z`;
    for (let y = head + gap / 2; y < H; y += gap) {
      const lean = S * 0.1 * Math.max(0, (y - deck) / (H - deck)), a = S * 0.71 - lean + r() * S * 0.05, b = S * 0.79 - lean, c = S * 0.87 - lean * 0.9 - r() * S * 0.04;
      light += `M${f(a)} ${f(y)}L${f(b)} ${f(y - gap * 0.2)}L${f(c)} ${f(y)}L${f(b)} ${f(y + gap * 0.2)}z`;
      turn += wedge(S * 0.83 - lean + r() * S * 0.04, S * 0.985 - lean * 0.8, y, gap * 0.42);
    }
    /* strakes: level amidships, lifting toward the bow with the sheer */
    const lift = (y) => H * 0.075 * (1 - (y - deck) / (H - deck)), along = (y, dy = 0) => `M0 ${f(y + dy)}H${f(S * 0.5)}Q${f(S * 0.78)} ${f(y + dy)} ${S} ${f(y + dy - lift(y))}`;
    const strake = (H - deck) * (tile ? 0.27 : 0.19);
    for (let y = deck + strake * 0.7, i = 0; y < H - 6; y += strake, i++) {
      seam += along(y); lap += along(y, 2.4);
      if (tile) continue;
      rivets += along(y, -5);
      const next = Math.min(y + strake, H);
      for (let x = S * (i % 2 ? 0.1 : 0.24) + r() * S * 0.04; x < S * 0.74; x += S * 0.29) { butts += `M${f(x)} ${f(y + 5)}V${f(next)}`; rivets += `M${f(x - 5)} ${f(y + 9)}V${f(next - 8)}M${f(x + 5)} ${f(y + 9)}V${f(next - 8)}`; }
    }
    const rail = top - H * 0.07, deckEdge = `M0 ${f(top)}H${f(step)}L${f(step + S * 0.018)} ${f(fore)}Q${f(S * 0.9)} ${f(fore)} ${f(tip)} ${f(head)}`;
    let posts = '';
    for (let x = step - S * 0.015; x > 0; x -= tile ? S * 0.12 : S * 0.062) posts += `M${f(x)} ${f(top)}V${f(rail)}`;
    /* stockless anchor housed at the hawse: shank, crown and two flukes */
    const ax = S * 0.905, ay = top - H * 0.005, q = H * 0.018;
    const anchor = tile ? '' : `<circle class="load-line__hawse" cx="${f(ax)}" cy="${f(ay - q)}" r="${f(q * 0.9)}"/>`
      + path('anchor', `M${f(ax - q * 0.28)} ${f(ay - q)}h${f(q * 0.56)}v${f(q * 2.5)}h${f(q * 0.75)}l${f(q * 0.5)} ${f(-q * 1.5)}l${f(q * 0.55)} ${f(q * 1.7)}l${f(-q * 0.8)} ${f(q * 0.95)}h${f(-q * 2.56)}l${f(-q * 0.8)} ${f(-q * 0.95)}l${f(q * 0.55)} ${f(-q * 1.7)}l${f(q * 0.5)} ${f(q * 1.5)}h${f(q * 0.75)}z`);
    return { outline, art: path('tone', outline) + path('hatch', ink) + path('light', light) + path('turn', turn) + path('lap', lap) + path('seam', seam + butts) + path('rivet', rivets) + anchor,
      edge: path('outline', outline.replace(/H0z$/, '')) + path('sheer', deckEdge) + path('rail', `M0 ${f(rail)}H${f(step)}M0 ${f((rail + top) / 2)}H${f(step)}${posts}`) };
  }

  /* a mask that ends a plate as an engraver does: ruled strokes that taper to a point at the sides and thin out at the foot */
  function vignette(S, H, gap, right) {
    const r = random(right ? 17 : 13); let d = '';
    for (let y = gap / 2; y < H + gap; y += gap) {
      const t = gap * 0.56 * Math.min(1, Math.max(0, (H + 1 - y) / (H * 0.09))), a = r() * S * 0.08, b = S * (0.1 + r() * 0.04);
      const c = S * (0.94 - r() * 0.03), e = right ? S * (0.965 + r() * 0.035) : S;
      d += `M${f(a)} ${f(y)}L${f(b)} ${f(y - t)}H${f(right ? c : S)}` + (right ? `L${f(e)} ${f(y)}L${f(c)} ${f(y + t)}` : `V${f(y + t)}`) + `H${f(b)}z`;
    }
    return `<path fill="white" d="${d}"/>`;
  }

  /* the sea, drawn with its surface at 0 and as deep as the plate, so a change of level only moves it */
  function sea(W, H, tile) {
    const r = random(5), step = tile ? 14 : 28, n = tile ? 40 : Math.min(360, Math.round(W * H / 1000));
    let light = '', dash = '', line = 'M0 0';
    for (let i = 0; i < n; i++) {
      const y = 8 + (H - 8) * r() ** 1.6, len = (8 + 40 * r()) * (tile ? 0.45 : 1), d = `M${f(r() * W - len / 2)} ${f(y)}h${f(len)}`;
      if (i % 2) dash += d; else light += d;
    }
    for (let x = 0; x < W; x += step) line += `q${step / 2} ${f(1.4 + r() * 1.8)} ${step} 0`;
    return path('water', `${line}V${H}H0z`) + path('dash', dash) + path('glint', light) + path('foam', line) + path('surface', line);
  }

  class LoadLine extends HTMLElement {
    static observedAttributes = ATTRS;
    connectedCallback() {
      this.sizer = new ResizeObserver(() => { if (this.plate && this.size() !== this.drawn) this.draw(); }); // labels too: a late font or a new theme resizes them
      this.build();
    }
    disconnectedCallback() {
      this.sizer.disconnect();
      this.sizer = null;
    }
    attributeChangedCallback(name, was, is) { if (this.sizer && was !== is) this.build(name === 'value' || name === 'now'); }

    size() { return [this.plate, ...this.labels.map((l) => l.el)].map((e) => `${e.offsetWidth}x${e === this.plate ? '' : e.offsetHeight}`).join(' '); }

    /* `moved`: only the reading or the limit in force changed, so the plate stays and the sea can move to its new level */
    build(moved = false) {
      let m;
      try { m = model(Object.fromEntries(ATTRS.map((a) => [a, this.getAttribute(a)]))); } catch (e) { this.m = this.plate = null; this.replaceChildren(); throw e; }
      this.m = m;
      if (!moved || !this.plate) {
        this.head = make('div', 'load-line__head');
        this.reading = make('p', 'load-line__reading');
        this.standing = make('p', 'load-line__status');
        this.head.append(make('p', 'load-line__name', m.name), this.reading, this.standing);
        this.plate = make('div', 'load-line__plate');
        this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        this.svg.setAttribute('role', 'img');
        this.labels = [...m.limits].sort((a, b) => b.at - a.at).map((l) => {
          const el = make('p', 'load-line__label');
          el.append(make('span', 'load-line__limit', l.name), make('span', 'load-line__at', amount(m, l.at)));
          el.dataset.name = l.name; el.dataset.at = amount(m, l.at); // the CSS holds room for them in bold
          el.setAttribute('aria-hidden', 'true'); // describe() says it
          return { el, ...l };
        });
        this.plate.append(this.svg, ...this.labels.map((l) => l.el));
        this.replaceChildren(this.head, this.plate, ...(m.note ? [make('p', 'load-line__note', m.note)] : []));
        this.width = this.H = 0; this.drawn = ''; // nothing is drawn on the new plate until it has a width
        this.sizer.disconnect(); for (const el of [this.plate, ...this.labels.map((l) => l.el)]) this.sizer.observe(el);
        this.say(); this.draw();
      } else { this.say(); this.level(); }
    }

    say() {
      const m = this.m;
      this.reading.textContent = m.value === null ? 'No reading' : amount(m, m.value);
      this.standing.textContent = [status(m), past(m)].filter(Boolean).join(', ');
      this.svg.setAttribute('aria-label', describe(m));
      this.toggleAttribute('data-over', over(m));
      for (const l of this.labels) l.el.toggleAttribute('data-now', l.name === m.now.name);
    }

    /* drawn in the plate's own CSS px, so a scaled ancestor changes nothing */
    draw() {
      const { m, plate } = this;
      if (!plate?.clientWidth) return;
      const W = this.width = plate.clientWidth, tile = W <= TILE_PX;
      this.toggleAttribute('data-tile', tile);
      const labelW = tile ? 0 : Math.max(...this.labels.map((l) => l.el.offsetWidth)) + 27;
      this.drawn = this.size();
      const gapY = tile ? 0 : Math.max(LABEL_GAP, ...this.labels.map((l) => l.el.offsetHeight + 6));
      const S = W - labelW, H = Math.round(tile ? W * 0.72 : Math.max(250, gapY * this.labels.length + 8, Math.min(460, S * 0.58)));
      const deck = H * 0.25, y = this.y = yScale(m, deck, H * 0.91);
      this.H = H;
      const u = Math.min(S * (tile ? 0.6 : 0.5) / 40, H * 0.25 / 12), cx = S * (tile ? 0.32 : 0.38);
      const k = mark(u, cx, y(m.main.at), this.labels.map((l) => y(l.at)));
      const deckBar = rect({ x: cx - 6 * u, y: deck, w: 12 * u, h: u });
      const ladder = rect(k.line) + rect(k.post) + k.bars.map(rect).join('') + deckBar;
      const ring = `<circle class="load-line__ring" cx="${f(k.ring.cx)}" cy="${f(k.ring.cy)}" r="${f(k.ring.r)}" stroke-width="${f(k.ring.w)}"/>`;
      const placed = spread(this.labels.map((l) => y(l.at)), gapY, gapY / 2, H - gapY / 2);
      let inside = '', outside = '';
      if (!tile) this.labels.forEach((l, i) => {
        const b = k.bars[i], edge = S * 0.9;
        inside += `M${f(b.x + b.w + 4)} ${f(b.y + 0.5)}H${f(edge)}`;
        outside += `M${f(edge)} ${f(b.y + 0.5)}H${f(S + 4)}L${f(S + 12)} ${f(placed[i])}`;
        l.el.style.transform = `translate(${f(S + 26)}px, calc(${f(placed[i])}px - 50%))`;
        l.y = placed[i];
      });
      this.pointerX = S + 14;
      const bare = tile || S < 480; // no room for numerals clear of the faded end
      const marks = ticks(m.min, m.max), printed = numerals(marks), below = marks.filter((t) => t < m.max);
      const scale = bare ? '' : below.map((t, i) => `<text class="load-line__numeral" x="${f(S * 0.195)}" y="${f(y(t) + 4)}">${printed[i]}</text>`).join('');
      const notches = bare ? '' : path('notch', below.map((t) => `M${f(S * 0.203)} ${f(y(t))}h9`).join(''));
      const id = `load-line-${LoadLine.count = (LoadLine.count ?? 0) + 1}`;
      this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      this.svg.setAttribute('width', W); this.svg.setAttribute('height', H);
      const h = hull(S, H, deck, tile), gap = tile ? 3.4 : 4;
      const mask = (d, right) => `<mask id="${id}-${d}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">${vignette(S, H, gap, right)}</mask>`;
      this.svg.innerHTML = `<defs><clipPath id="${id}"><path d="${h.outline}"/></clipPath>${mask('hull', false)}${mask('sea', true)}</defs>`
        + `<g mask="url(#${id}-hull)"><g clip-path="url(#${id})">${h.art}${path('mark', ladder)}${ring}${path('lead-in', inside)}</g>${h.edge}</g>`
        + `<g mask="url(#${id}-sea)"><g class="load-line__sea">${sea(S, H, tile)}</g></g>`
        + `${path('lead', outside)}${notches}${scale}`
        + (tile ? '' : '<path class="load-line__pointer" d="M0 -6L10 0L0 6z"/>');
      this.level(); // before anything is measured, or the sea would slide in from the top
      /* numerals too wide for the plating would be cut by the tapered end */
      const text = [...this.svg.querySelectorAll('.load-line__numeral')];
      if (text.some((t) => t.getBBox().x < S * 0.1)) for (const el of [...text, this.svg.querySelector('.load-line__notch')]) el.remove();
    }

    level() {
      const { m, H, y } = this;
      if (!H || !this.width) return;
      const water = this.svg.querySelector('.load-line__sea'), pointer = this.svg.querySelector('.load-line__pointer');
      water.toggleAttribute('hidden', m.value === null);
      /* far past capacity the sea stops short of the rail; the words say how far */
      if (m.value !== null) water.style.transform = `translateY(${f(Math.max(H * 0.09, Math.min(H * 0.985, y(m.value))))}px)`;
      const at = this.labels.find((l) => l.name === m.now.name);
      if (pointer) pointer.style.transform = `translate(${f(this.pointerX)}px, ${f(at.y)}px)`;
    }
  }
  customElements.define('load-line', LoadLine);
})();
