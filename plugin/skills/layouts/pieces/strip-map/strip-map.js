/* <strip-map unit="mile" units="miles" now="14"><ol><li data-at="0">Aldermere</li>...</ol></strip-map>
   A route or roadmap drawn to scale as Ogilby-style ribbons. Each strip is read from the bottom up and the next
   one carries on from it. The list stays on the page: it is the legend and the text twin, and the drawing is
   aria-hidden. Needs route-follow.js and scale-bar.js, loaded before this file.
   li: data-at (required, ascending), data-kind="town|ford|branch", data-state="done|current|next|skipped",
   data-side="left|right", data-bearing (degrees the route heads from there). */
(function (g) {
  const STRIPS_MAX = 40;
  const PLACES_MAX = 200;
  const SPANS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const STATES = ['done', 'current', 'next', 'skipped'];
  const POINTS_EVERY_PX = 6;
  const DRAW_PX_PER_S = 400;
  const DRAW_MAX_MS = 4000;

  /* a round distance per strip that gives two to four strips */
  function span(length) {
    const want = length / 4, power = 10 ** Math.floor(Math.log10(want));
    return Number((SPANS.find((s) => s * power >= want * (1 - 1e-9)) * power).toPrecision(12));
  }

  function strips(length, per) {
    if (!(length > 0 && per > 0)) throw new RangeError(`strip-map: length ${length} and distance per strip ${per} must be positive`);
    const n = Math.ceil(length / per - 1e-9);
    if (n > STRIPS_MAX) throw new RangeError(`strip-map: ${n} strips is over ${STRIPS_MAX}; raise per-strip`);
    return Array.from({ length: n }, (_, i) => ({ from: i * per, to: Math.min(length, (i + 1) * per) }));
  }

  function state(at, now, given) {
    if (given === undefined) return now !== null && at <= now ? 'done' : 'next';
    if (!STATES.includes(given)) throw new RangeError(`strip-map: data-state="${given}" is not one of ${STATES.join(', ')}`);
    return given;
  }

  /* tops for labels wanted at centre y, in order, at least gap apart and inside lo..hi.
     If they cannot fit they run past hi, so the caller can tell. */
  function spread(items, lo, hi, gap) {
    const order = items.map((_, i) => i).sort((a, b) => items[a].y - items[b].y || a - b);
    const tops = new Array(items.length);
    const down = (want) => {
      let floor = lo;
      for (const i of order) { tops[i] = Math.max(floor, want(i)); floor = tops[i] + items[i].h + gap; }
    };
    down((i) => items[i].y - items[i].h / 2);
    let ceiling = hi;
    for (let k = order.length - 1; k >= 0; k--) {
      const i = order[k];
      tops[i] = Math.min(tops[i], ceiling - items[i].h);
      ceiling = tops[i] - gap;
    }
    down((i) => tops[i]);
    return tops;
  }

  /* how far along the road, by length, it reaches height y. The road runs up: y only falls. */
  function fraction({ points, along, length }, y) {
    if (y >= points[0].y) return 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (y >= b.y) return (along[i - 1] + ((a.y - y) / (a.y - b.y)) * (along[i] - along[i - 1])) / length;
    }
    return 1;
  }

  function heading(bearings) {
    if (!bearings.length) return null;
    const sum = (f) => bearings.reduce((s, b) => s + f((b * Math.PI) / 180), 0);
    return ((Math.atan2(sum(Math.sin), sum(Math.cos)) * 180) / Math.PI + 360) % 360;
  }

  const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const heads = (deg) => WINDS[Math.round(deg / 45) % 8];

  /* a mark every 1, 2 or 5, at most six to a strip */
  function ticks(per) {
    const power = 10 ** Math.floor(Math.log10(per / 6));
    return Number(([1, 2, 5, 10].find((s) => s * power >= (per / 6) * (1 - 1e-9)) * power).toPrecision(12));
  }

  g.stripMap = { ticks, span, strips, state, spread, fraction, heading, heads };
  if (!g.customElements) return;

  const SVG = 'http://www.w3.org/2000/svg';
  const number = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6 });
  const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, ...(text !== undefined && { textContent: text }) });
  const svg = (tag, attrs, ...children) => {
    const node = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.append(...children);
    return node;
  };
  const line = (points) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');

  class StripMap extends HTMLElement {
    static observedAttributes = ['now', 'per-strip', 'length', 'unit', 'units', 'ticks', 'seed'];

    num(name, fallback) {
      const raw = this.getAttribute(name);
      if (raw === null) return fallback;
      const n = Number(raw);
      if (raw.trim() === '' || !Number.isFinite(n)) throw new TypeError(`<strip-map> ${name}="${raw}" is not a number`);
      return n;
    }

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!customElements.get('route-follow') || !customElements.get('scale-bar')) throw new Error('<strip-map> needs route-follow.js and scale-bar.js loaded before it');
      this.release();
      this.list = this.querySelector(':scope > ol');
      if (!this.list) throw new TypeError('<strip-map> needs an <ol> of places');
      if (!this.board) {
        this.words = el('p', 'strip-map__now');
        this.board = el('div', 'strip-map__strips');
        this.board.setAttribute('aria-hidden', 'true');
        this.list.before(this.words, this.board);
        this.list.classList.add('strip-map__list');
      }
      this.abort = new AbortController();
      const signal = this.abort.signal;
      this.read();
      const light = (e, on) => {
        const li = e.target.closest?.('li');
        if (li?.parentElement !== this.list) return;
        for (const part of this.board.querySelectorAll(`[data-place-index="${this.places.findIndex((p) => p.li === li)}"]`)) part.classList.toggle('is-lit', on);
      };
      for (const [type, on] of [['focusin', true], ['focusout', false], ['pointerover', true], ['pointerout', false]]) this.list.addEventListener(type, (e) => light(e, on), { signal });
      addEventListener('beforeprint', () => this.finish(), { signal });
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => this.finish(), { signal });
      // label heights follow the font, which follows the theme
      this.offTheme = g.atelier?.onTheme(() => this.render());
      document.fonts.ready.then(() => !signal.aborted && this.render());
      let width = 0;
      this.ro = new ResizeObserver(() => {
        if (this.clientWidth === width) return; // rendering changes the height only
        width = this.clientWidth;
        cancelAnimationFrame(this.pending);
        this.pending = requestAnimationFrame(() => this.render());
      });
      this.ro.observe(this);
      this.io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { this.io.disconnect(); this.draw(); } }, { threshold: 0.15 });
      this.render();
      this.io.observe(this);
    }

    disconnectedCallback() { this.release(); }

    release() {
      this.abort?.abort();
      this.abort = null;
      this.ro?.disconnect();
      this.io?.disconnect();
      this.offTheme?.();
      cancelAnimationFrame(this.pending);
      cancelAnimationFrame(this.raf);
    }

    attributeChangedCallback() {
      if (!this.abort) return;
      this.read();
      this.finish();
      this.render();
    }

    get motionless() {
      return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-3')) === 0;
    }

    /* the list is the data: read it, and write each place's distance and state into it in words */
    read() {
      const unit = this.getAttribute('unit');
      if (!unit) throw new TypeError('<strip-map> needs unit, such as unit="mile"');
      this.unit = unit;
      this.units = this.getAttribute('units') ?? `${unit}s`;
      const items = [...this.list.children];
      if (!items.length || items.length > PLACES_MAX) throw new RangeError(`<strip-map> takes 1 to ${PLACES_MAX} places, got ${items.length}`);
      let before = 0;
      const raw = items.map((li) => {
        const at = Number(li.dataset.at);
        if (li.dataset.at === undefined || !(at >= before)) throw new RangeError(`<strip-map> data-at="${li.dataset.at}" must be a number, ascending from 0`);
        before = at;
        return at;
      });
      this.length = this.num('length', before);
      if (this.length < before) throw new RangeError(`<strip-map> length="${this.length}" is short of the last place at ${before}`);
      this.now = this.num('now', null);
      if (this.now !== null && !(this.now >= 0 && this.now <= this.length)) throw new RangeError(`<strip-map> now="${this.now}" is outside 0 to ${this.length}`);
      this.places = items.map((li, i) => {
        if (li.stripName === undefined) {
          const name = li.cloneNode(true);
          name.querySelectorAll('small').forEach((s) => s.remove());
          li.stripName = name.textContent.trim();
          li.stripGiven = li.dataset.state;
          li.stripAt = el('span', 'strip-map__at');
          li.stripState = el('span', 'strip-map__sr');
          li.prepend(li.stripAt, ' ');
          li.append(' ', li.stripState);
        }
        const kind = li.dataset.kind ?? 'town';
        if (!['town', 'ford', 'branch'].includes(kind)) throw new RangeError(`<strip-map> data-kind="${kind}" is not town, ford or branch`);
        const status = state(raw[i], this.now, li.stripGiven);
        const bearing = li.dataset.bearing === undefined ? null : Number(li.dataset.bearing);
        if (Number.isNaN(bearing)) throw new TypeError(`<strip-map> data-bearing="${li.dataset.bearing}" is not a number`);
        li.dataset.state = status;
        li.dataset.kind = kind;
        li.stripAt.textContent = this.mark(raw[i]);
        li.stripState.textContent = [{ done: 'passed', current: 'in progress', next: 'ahead', skipped: 'skipped' }[status], bearing === null ? '' : `heading ${heads(((bearing % 360) + 360) % 360)}`].filter(Boolean).join(', ');
        li.stripState.className = status === 'current' || status === 'skipped' ? 'strip-map__state' : 'strip-map__sr';
        return { li, at: raw[i], name: li.stripName, kind, status, bearing, side: li.dataset.side ?? (i % 2 ? 'right' : 'left') };
      });
      this.words.hidden = this.now === null;
      if (this.now !== null) {
        const towns = this.places.filter((p) => p.kind === 'town' && p.status !== 'skipped').map((p) => ({ at: p.at / this.length, name: p.name }));
        this.words.textContent = `Now at ${this.mark(this.now)} of ${number.format(this.length)}. ${g.routeFollow.describe(this.now / this.length, towns)}.`;
      }
      this.shown = this.drawn ? this.now : null;
    }

    mark(at) { return `${this.unit}\u00a0${number.format(at)}`; }

    render() {
      if (!this.abort || !this.clientWidth) return;
      cancelAnimationFrame(this.pending);
      const sections = strips(this.length, this.num('per-strip', span(this.length)));
      const frames = sections.map((s, i) => {
        const figure = el('div', 'strip-map__strip');
        const head = el('p', 'strip-map__head');
        const title = el('span', 'strip-map__title');
        title.append(el('span', '', `Strip ${i + 1} of ${sections.length}`), ' ', el('span', 'strip-map__range', `${this.units}\u00a0${number.format(s.from)} to\u00a0${number.format(s.to)}`), ' ');
        head.append(title);
        const sheet = el('div', 'strip-map__sheet');
        figure.append(head, sheet);
        return { ...s, figure, head, title, sheet };
      });
      this.board.replaceChildren(...frames.map((f) => f.figure));

      // one column width and one scale for every strip
      const w = frames[0].sheet.clientWidth;
      const h_min = frames[0].sheet.offsetHeight;
      const style = getComputedStyle(this);
      const knob = style.getPropertyValue('--strip-map-wander').trim();
      const wander = knob === '' ? 10 : parseFloat(knob) || 0;
      const margin = 36, pad = 28, gap = 6;
      const cx = margin + (w - margin) / 2;
      const inset = wander + 24;
      const side_w = Math.max(48, (w - margin) / 2 - inset - 2);

      const stops = this.places.map((p, index) => ({ ...p, index }));
      if (this.now !== null) stops.push({ at: this.now, name: 'Now', kind: 'now', side: 'right', status: 'current', index: -1 });
      for (const [i, f] of frames.entries()) {
        f.labels = stops.filter((p) => (i ? p.at > f.from : p.at >= 0) && p.at <= f.to).map((p) => {
          const label = el('span', `strip-map__label strip-map__label--${p.side}`, p.name);
          label.append(el('span', 'strip-map__dist', this.mark(p.at)));
          Object.assign(label.dataset, { state: p.status, kind: p.kind, placeIndex: p.index });
          label.style.width = `${side_w}px`;
          label.style.left = `${p.side === 'left' ? cx - inset - side_w : cx + inset}px`;
          f.sheet.append(label);
          return { ...p, label };
        });
      }
      let height = h_min;
      for (const f of frames) {
        for (const l of f.labels) l.h = l.label.offsetHeight;
        for (const side of ['left', 'right']) height = Math.max(height, f.labels.filter((l) => l.side === side).reduce((sum, l) => sum + l.h + gap, 8));
      }

      const per = sections[0].to - sections[0].from;
      const px_per_unit = (height - 2 * pad) / per;
      const x = (at) => {
        const d = at * px_per_unit;
        return cx + wander * (0.65 * Math.sin(d / 47 + this.num('seed', 3)) + 0.35 * Math.sin(d / 19 + this.num('seed', 3) * 2.7));
      };
      const tick = this.num('ticks', ticks(per));
      if (!(tick > 0 && per / tick <= 100)) throw new RangeError(`<strip-map> ticks="${tick}" must be positive and give at most 100 marks a strip`);

      for (const f of frames) {
        const y = (at) => height - pad - (at - f.from) * px_per_unit;
        f.y = y;
        f.sheet.style.height = `${height}px`;
        const steps = Math.max(1, Math.ceil(((f.to - f.from) * px_per_unit) / POINTS_EVERY_PX));
        const road = Array.from({ length: steps + 1 }, (_, i) => { const at = f.from + ((f.to - f.from) * i) / steps; return { x: x(at), y: y(at) }; });
        f.table = g.routeFollow.table(road);
        const under = [], over = [];
        for (let at = Math.ceil(f.from / tick - 1e-9) * tick; at <= f.to + tick * 1e-9; at += tick) {
          const value = Number(at.toPrecision(12));
          under.push(svg('path', { class: 'strip-map__tick', d: `M${margin - 8} ${y(value)}H${margin - 2}M${x(value) - 9} ${y(value)}h18` }));
          const text = svg('text', { class: 'strip-map__mile', x: margin - 11, y: y(value) + 4, 'text-anchor': 'end' });
          text.textContent = number.format(value);
          under.push(text);
        }
        const tops = {};
        for (const side of ['left', 'right']) {
          const list = f.labels.filter((l) => l.side === side);
          spread(list.map((l) => ({ y: y(l.at) + (l.kind === 'ford' ? (y(l.at) - l.h - 10 < 4 ? 1 : -1) * (l.h / 2 + 8) : 0), h: l.h })), 4, height - 4, gap).forEach((top, i) => { list[i].label.style.top = `${top}px`; tops[`${list[i].index}`] = top + Math.min(list[i].h / 2, 11); });
        }
        for (const l of f.labels) {
          const px = x(l.at), py = y(l.at), dir = l.side === 'left' ? -1 : 1;
          const edge = cx + dir * (inset - 3), ly = tops[`${l.index}`];
          const part = (tag, attrs, ...children) => svg(tag, { ...attrs, 'data-state': l.status, 'data-place-index': l.index }, ...children);
          if (l.kind === 'branch') under.push(part('path', { class: 'strip-map__stub', d: `M${px} ${py}Q${px + dir * 8} ${ly} ${edge} ${ly}` }));
          else under.push(part('path', { class: 'strip-map__leader', d: `M${px} ${py}L${edge - dir * 4} ${ly}H${edge}` }));
          if (l.kind === 'ford') {
            const wave = (dy) => `M${margin} ${py + dy}q4.5 -4 9 0` + 't9 0'.repeat(Math.max(0, Math.floor((w - margin) / 9) - 1));
            over.push(part('path', { class: 'strip-map__water', d: wave(-3) + wave(3) }));
          } else if (l.kind === 'town') {
            over.push(part('rect', { class: 'strip-map__town', x: px - 6, y: py - 6, width: 12, height: 12 }));
            if (l.status === 'current') over.push(part('rect', { class: 'strip-map__ring', x: px - 10, y: py - 10, width: 20, height: 20 }));
          }
        }
        const d = line(road);
        const traveller = svg('g', { 'data-subject': '' }, svg('path', { class: 'strip-map__traveller', d: 'M11 0L-8 -9L-3 0L-8 9Z' }));
        const follow = document.createElement('route-follow');
        follow.setAttribute('trail', '');
        follow.append(svg('svg', { viewBox: `0 0 ${w} ${height}`, width: w, height },
          ...under,
          svg('path', { class: 'strip-map__casing', d }),
          svg('path', { class: 'strip-map__road', 'data-route': '', d }),
          ...over, traveller));
        f.follow = follow;
        f.sheet.prepend(follow);

        const bearings = this.places.filter((p) => p.bearing !== null && p.at >= f.from && p.at < f.to).map((p) => p.bearing);
        const mean = heading(bearings);
        if (mean !== null) {
          const a = (-mean * Math.PI) / 180;
          const n = svg('text', { class: 'strip-map__north', x: (19 * Math.sin(a)).toFixed(1), y: (-19 * Math.cos(a) + 3.5).toFixed(1), 'text-anchor': 'middle' });
          n.textContent = 'N';
          f.head.prepend(svg('svg', { class: 'strip-map__compass', viewBox: '-25 -25 50 50', width: 50, height: 50 },
            svg('circle', { r: 12 }),
            svg('g', { transform: `rotate(${-mean})` }, svg('path', { d: 'M0 -13L4 0H-4Z' }), svg('path', { class: 'strip-map__south', d: 'M0 13L4 0H-4Z' })), n));
          f.title.append(el('span', 'strip-map__range', `heading ${heads(mean)}`));
        }
        const bar = document.createElement('scale-bar');
        const bar_px = Math.min(80, w);
        const { value } = g.scaleBar.pick(1 / px_per_unit, bar_px);
        bar.style.setProperty('--scale-bar-max', `${bar_px}px`);
        bar.setAttribute('per-px', 1 / px_per_unit);
        bar.setAttribute('unit', value === 1 ? this.unit : this.units);
        f.figure.append(bar);
      }
      this.frames = frames;
      this.px_per_unit = px_per_unit;
      this.place(this.shown ?? (this.motionless || this.drawn ? this.now : 0));
    }

    /* the road covered, and the traveller, at this distance */
    place(at) {
      if (this.now === null) at = 0;
      this.shown = at;
      let here = false;
      for (const f of this.frames ?? []) {
        const inside = this.now !== null && !here && at <= f.to;
        here ||= inside;
        f.figure.classList.toggle('strip-map__strip--here', inside);
        f.follow.place(at <= f.from ? 0 : at >= f.to ? 1 : fraction(f.table, f.y(at)));
      }
    }

    draw() {
      if (this.drawn) return;
      if (this.now === null || this.motionless || !this.frames) return this.finish();
      const duration_ms = Math.min(DRAW_MAX_MS, ((this.now * this.px_per_unit) / DRAW_PX_PER_S) * 1000);
      let start_ms;
      const step = (now_ms) => {
        start_ms ??= now_ms;
        const k = duration_ms ? Math.min(1, (now_ms - start_ms) / duration_ms) : 1;
        if (k === 1) return this.finish();
        this.place(this.now * k);
        this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    }

    finish() {
      cancelAnimationFrame(this.raf);
      this.drawn = true;
      this.place(this.now ?? 0);
    }
  }
  customElements.define('strip-map', StripMap);
})(globalThis);
