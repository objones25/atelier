/* <slab-block label="Block A" bays="20" stacks="3" seed="1">
     <ul><li data-state="warn" data-note="filter due">Flat 101</li>...</ul>   one li per flat, top row first, left to right
   </slab-block>
   A modernist apartment slab, after the Unite d'Habitation, as a status board: data-state is ok (default), off, warn or bad.
   noun="berths" renames the flats. bays (1 to 37) and stacks (1 to 5, three floors each) default to fit the records. Load ../../assets/facade.js first.
   el.select(i), el.describe(); slabBlock.plan(n, { bays, stacks }), .slot(i, plan), .move(i, key, plan, n), .describe(records, plan, label, noun) */
(function (g) {
  const DIMS = {
    bay_m: 3.66, depth_m: 24, height_m: 56, levels: 18, ceiling_m: 2.26, // cited in the README
    storey_m: 2.7, pilotis_m: 7, strip_m: 1.2, end_m: 0.4, // design values
  };
  const BAYS_FULL = 37, STACKS_FULL = 5, BAYS_MIN = 12;
  // one three-floor module in section, x in metres from the west face: flat A goes down from the street, B goes up
  const MODULE = {
    corridor: { floor: 1, x0: 10.5, x1: 13.5 },
    A: [{ floor: 0, x0: 0, x1: 24 }, { floor: 1, x0: 0, x1: 10.5 }],
    B: [{ floor: 1, x0: 13.5, x1: 24 }, { floor: 2, x0: 0, x1: 24 }],
  };
  const OUTLINE = { A: [[0, 0], [24, 0], [24, 1], [10.5, 1], [10.5, 2], [0, 2]], B: [[13.5, 1], [24, 1], [24, 3], [0, 3], [0, 2], [13.5, 2]] };
  const WORDS = { ok: 'no issues', off: 'empty', warn: 'needs attention', bad: 'urgent', none: 'no record' };
  const ATTENTION = ['warn', 'bad'];
  // any list but the two this element puts among its own children; the CSS hides the same set
  const DATA_LIST = 'ul:not(.slab-block__legend, .slab-block__attention)';

  const one = (noun) => noun.replace(/s$/, '');

  function plan(n, { bays, stacks, noun = 'flats' } = {}) {
    stacks ??= n <= 60 ? 2 : n <= 216 ? 3 : n <= 288 ? 4 : STACKS_FULL;
    bays ??= stacks === STACKS_FULL ? BAYS_FULL : Math.min(BAYS_FULL, Math.max(BAYS_MIN, Math.ceil(n / (2 * stacks))));
    if (!Number.isInteger(bays) || bays < 1 || bays > BAYS_FULL) throw new RangeError(`slab-block: bays ${bays}; use 1 to ${BAYS_FULL}`);
    if (!Number.isInteger(stacks) || stacks < 1 || stacks > STACKS_FULL) throw new RangeError(`slab-block: stacks ${stacks}; use 1 to ${STACKS_FULL}`);
    const capacity = 2 * bays * stacks;
    if (n > capacity) throw new RangeError(`slab-block: ${n} records, but the slab holds ${capacity} ${noun}`);
    const below = Math.floor(stacks / 2), storeys = 3 * stacks + 2;
    const stripAt = bays >= 8 ? Math.round(bays * 0.7) : null; // the lift strip, off centre
    const length_m = bays * DIMS.bay_m + (stripAt === null ? 0 : DIMS.strip_m) + 2 * DIMS.end_m;
    return { bays, stacks, capacity, below, storeys, shopFloors: [3 * below + 1, 3 * below + 2], stripAt, length_m, deck_m: DIMS.pilotis_m + storeys * DIMS.storey_m };
  }

  const stackBase = (stack, p) => 3 * stack + (stack >= p.below ? 2 : 0); // storeys below it, the shop band counted
  const bayX = (bay, p) => DIMS.end_m + bay * DIMS.bay_m + (p.stripAt !== null && bay >= p.stripAt ? DIMS.strip_m : 0);

  /* seen from the west, each stack is a row of one-storey fronts (B) over a row of two-storey ones (A) */
  function slot(i, p) {
    const row = Math.floor(i / p.bays), bay = i % p.bays, stack = p.stacks - 1 - Math.floor(row / 2), tall = row % 2 === 1;
    const storey = stackBase(stack, p) + (tall ? 0 : 2), storeys = tall ? 2 : 1;
    return { row, bay, stack, flat: tall ? 'A' : 'B', storeys, x_m: bayX(bay, p), y_m: DIMS.pilotis_m + storey * DIMS.storey_m, w_m: DIMS.bay_m, h_m: storeys * DIMS.storey_m };
  }

  function move(i, key, p, n) {
    const start = i - (i % p.bays), end = Math.min(start + p.bays, n) - 1;
    if (key === 'ArrowLeft') return Math.max(start, i - 1);
    if (key === 'ArrowRight') return Math.min(end, i + 1);
    if (key === 'ArrowUp') return i >= p.bays ? i - p.bays : i;
    if (key === 'ArrowDown') return i + p.bays < n ? i + p.bays : start + p.bays < n ? n - 1 : i;
    if (key === 'Home') return start;
    if (key === 'End') return end;
    return undefined;
  }

  const nameOf = (r) => `${r.name}, ${WORDS[r.state]}${r.note ? `, ${r.note}` : ''}`;
  // [record, index] of those needing attention: urgent first, then list order
  const attentionOf = (records) => records.map((r, i) => [r, i]).filter(([r]) => ATTENTION.includes(r.state))
    .sort(([a], [b]) => (b.state === 'bad') - (a.state === 'bad'));
  const countOf = (records) => {
    const n = attentionOf(records).length;
    return `${n} of ${records.length} need${n === 1 ? 's' : ''} attention`;
  };
  function describe(records, p, label, noun = 'flats') {
    const marked = attentionOf(records).map(([r]) => nameOf(r)), spare = p.capacity - records.length;
    return `${label}: an apartment slab on pilotis, ${records.length} ${records.length === 1 ? one(noun) : noun}. ${countOf(records)}${marked.length ? `: ${marked.join('; ')}` : ''}.`
      + (spare ? ` ${spare} ${spare === 1 ? `${one(noun)} has` : `${noun} have`} no record.` : '');
  }

  g.slabBlock = { DIMS, MODULE, plan, slot, move, describe };
  if (!g.customElements) return;

  const { split, hatch, random, node, html } = g.structuresFacade;
  const GAP_M = 2.5, HEIGHT_PX_MAX = 620, STACK_BELOW_PX = 640, THUMB_PX = 200, SCALE_M = 10, TOP_M = 63, FOOT_M = 1.5;
  let made = 0;

  /* a pen over one SVG, in metres with y up; s is pixels per metre */
  function pen(svg, s, height_m, left_m = 0) {
    const X = (x) => (x + left_m) * s, Y = (y) => (height_m - y) * s;
    const d = (pts, closed) => `M${pts.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}${closed ? 'Z' : ''}`;
    const path = (cls, list, parent = svg, closed = false) => list.length && node('path', { class: `slab-block__${cls}`, d: list.map((pts) => d(pts, closed)).join('') }, parent);
    const shape = (cls, pts, parent) => path(cls, [pts], parent, true);
    const box = (cls, x, y, w, h, parent) => shape(cls, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], parent);
    return { s, X, Y, path, shape, box };
  }

  /* one flat's front. lod 2 everything, 1 the opening and its state only (hatching would turn it grey) */
  function front({ box, path }, parent, state, { x_m: x, y_m: y, w_m: w, h_m: h }, lod, seed) {
    if (state === 'none') { box('blank', x + 0.15, y + 0.2, w - 0.3, h - 0.4, parent); return; }
    const ox = x + 0.25, ow = w - 0.5, oy = y + 0.4, oh = h - 0.65, top = oy + oh;
    box('opening', ox, oy, ow, oh, parent);
    const u = (k) => random(seed, k);
    if (state === 'ok' && lod === 1) path('detail', [[[ox, oy + 0.85], [ox + ow, oy + 0.85]]], parent);
    if (state === 'ok' && lod === 2) {
      // the loggia's side wall takes one of three hatch densities, in place of the real paint colours
      path('detail', hatch(ox, oy, 0.6, oh, 45, [0.28, 0.5, 0.9][Math.floor(u(1) * 3)]), parent);
      path('detail', [[[ox + 0.6, oy], [ox + 0.6, top]], [[ox + ow * 0.62, oy], [ox + ow * 0.62, top - 0.35]]], parent);
      // brise-soleil: the shelf halfway up a two-storey loggia
      if (h > DIMS.storey_m) box('shelf', ox, oy + oh / 2, ow, 0.22, parent);
      path('detail', [[[ox, oy + 0.85], [ox + ow, oy + 0.85]]], parent);
      path('detail', Array.from({ length: 8 }, (_, i) => [[ox + (ow * (i + 0.5)) / 8, oy], [ox + (ow * (i + 0.5)) / 8, oy + 0.85]]), parent);
      const at = ox + 0.9 + u(2) * (ow - 1.9), kind = Math.floor(u(3) * 5), floor = h > DIMS.storey_m && u(4) < 0.5 ? oy + oh / 2 + 0.22 : oy + 0.85;
      const lines = [
        Array.from({ length: 4 }, (_, i) => [[ox + ow - 0.55 - i * 0.2, top - 0.35], [ox + ow - 0.55 - i * 0.2, floor + 0.25]]), // curtain
        [[[at, floor], [at, floor + 0.5], [at - 0.3, floor + 0.8]], [[at, floor + 0.5], [at + 0.3, floor + 0.9]], [[at, floor + 0.35], [at - 0.25, floor + 0.5]]], // plant
        [[[at, floor], [at, floor + 0.75]], [[at, floor + 0.35], [at + 0.45, floor + 0.35], [at + 0.45, floor]]], // chair
        [[[ox + 0.6, top - 0.6], [ox + ow - 0.4, top - 0.7]], [[at, top - 0.63], [at, top - 1.2], [at + 0.45, top - 1.2], [at + 0.45, top - 0.65]]], // washing
        [], // nothing out
      ][kind];
      path('detail', lines, parent);
    }
    // shade under the slab above and down the sun side, as facade.js does
    if (lod === 2) path('detail', [...hatch(ox, top - 0.35, ow, 0.35, 45, 0.18), ...hatch(ox + ow - 0.35, oy, 0.35, oh - 0.35, 90, 0.12)], parent);
    if (state === 'off') path('louvre', Array.from({ length: 8 }, (_, i) => [[ox + (ow * (i + 0.5)) / 8, oy], [ox + (ow * (i + 0.5)) / 8, top]]), parent);
    if (state === 'warn') { // a blind half down
      box('solid', ox, oy + oh * 0.45, ow, oh * 0.55, parent);
      path('paper-line', [0.62, 0.8].map((t) => [[ox + 0.2, oy + oh * t], [ox + ow - 0.2, oy + oh * t]]), parent);
      path('pull', [[[ox + ow / 2, oy + oh * 0.45], [ox + ow / 2, oy + oh * 0.2]]], parent);
    }
    if (state === 'bad') { // boarded up
      box('solid', ox, oy, ow, oh, parent);
      path('board', [[[ox + 0.2, oy + 0.2], [ox + ow - 0.2, top - 0.2]], [[ox + 0.2, top - 0.2], [ox + ow - 0.2, oy + 0.2]]], parent);
    }
  }

  /* board-marked concrete: short strokes, their direction changing panel by panel */
  function marks({ path }, parent, x, y, w, h, seed) {
    const lines = [];
    for (let px = x, i = 0; px < x + w - 0.3 && i < 120; px += 2.4, i++) {
      const pw = Math.min(2, x + w - px), flat = random(seed, 90, i) < 0.5;
      for (let k = 0; k < 4; k++) {
        const t = (k + 0.5) / 4, j = random(seed, i, k);
        lines.push(flat ? [[px + j * 0.4, y + h * t], [px + pw * (0.5 + j * 0.4), y + h * t]] : [[px + pw * t, y + h * j * 0.3], [px + pw * t, y + h * (0.55 + j * 0.4)]]);
      }
    }
    path('grain', lines, parent);
  }

  /* a pilotis: thick, and wider where it meets the slab */
  const pier = (p, parent, x, top_m, bottom_m) => p.shape('pier', [[x - bottom_m / 2, 0], [x + bottom_m / 2, 0], [x + top_m / 2, DIMS.pilotis_m], [x - top_m / 2, DIMS.pilotis_m]], parent);

  class SlabBlock extends HTMLElement {
    static observedAttributes = ['bays', 'stacks', 'seed', 'label', 'noun'];

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.drawing) this.build();
      this.mo = new MutationObserver((list) => {
        // the page's own list, or a list it put in: not the parts this element draws
        const theirs = (n) => n?.nodeName === 'UL' && n.matches(DATA_LIST);
        const childOf = (n) => { while (n && n.parentNode !== this) n = n.parentNode; return n; };
        if (list.some((m) => (m.target === this ? [...m.addedNodes, ...m.removedNodes].some(theirs) : theirs(childOf(m.target))))) this.update();
      });
      this.mo.observe(this, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state', 'data-note'], characterData: true });
      this.ro = new ResizeObserver(() => { if (this.records && this.drawing.clientWidth !== this.width_px) this.render(); });
      this.ro.observe(this.drawing);
      this.update();
    }

    disconnectedCallback() { this.mo?.disconnect(); this.ro?.disconnect(); }

    attributeChangedCallback() { if (this.drawing) this.update(); }

    build() {
      this.uid = `slab-block-${++made}`;
      const head = html('div', { className: 'slab-block__head' });
      this.heading = html('span', { className: 'slab-block__title' }, head);
      this.count = html('span', { className: 'slab-block__count' }, head);
      this.count.setAttribute('role', 'status');
      this.drawing = html('div', { className: 'slab-block__drawing' });
      this.grid = node('svg', { class: 'slab-block__elevation', role: 'grid', tabindex: 0 }, this.drawing);
      this.section = node('svg', { class: 'slab-block__section', role: 'img' }, this.drawing);
      const foot = html('div', { className: 'slab-block__foot' });
      this.readout = html('span', { className: 'slab-block__readout' }, foot);
      this.readout.setAttribute('aria-live', 'polite');
      const steps = html('div', { className: 'slab-block__step' }, foot);
      // for fingers: a flat on a phone is too small to aim at
      [this.prev, this.next] = [-1, 1].map((by) => {
        const b = html('button', { type: 'button', textContent: by < 0 ? '\u2039 Previous' : 'Next \u203a' }, steps);
        b.addEventListener('click', () => { if (b.getAttribute('aria-disabled') !== 'true') this.select(this.selected + by); });
        return b;
      });
      this.bar = html('span', { className: 'slab-block__scale' }, foot);
      this.legend = html('ul', { className: 'slab-block__legend' });
      this.attention = html('ul', { className: 'slab-block__attention' });
      this.attention.setAttribute('aria-label', 'Needs attention');
      const all = html('details', { className: 'slab-block__all' });
      this.summary = html('summary', {}, all);
      this.full = html('ul', { className: 'slab-block__list' }, all);
      this.append(head, this.drawing, foot, this.attention, this.legend, all);
      for (const state of ['ok', 'off', 'warn', 'bad', 'none']) {
        const li = html('li', {}, this.legend), svg = node('svg', { width: 22, height: 18, viewBox: '0 0 22 18', 'aria-hidden': 'true' }, li);
        front(pen(svg, 6, 3), svg, state, { x_m: 0, y_m: 0, w_m: 3.66, h_m: 3 }, 2, 3);
        li.append(WORDS[state][0].toUpperCase() + WORDS[state].slice(1));
      }

      const cellOf = (e) => e.target.closest?.('[role="gridcell"]');
      this.grid.addEventListener('click', (e) => { const c = cellOf(e); if (c) this.select(Number(c.dataset.i)); });
      this.grid.addEventListener('keydown', (e) => {
        if (!this.records?.length || e.altKey || e.ctrlKey || e.metaKey) return;
        const i = e.key === 'Enter' || e.key === ' ' ? this.selected : move(this.selected, e.key, this.plan, this.records.length);
        if (i === undefined) return;
        e.preventDefault();
        this.select(i);
      });
      this.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) this.select(Number(b.dataset.i)); });
    }

    read() {
      return [...this.querySelectorAll(`:scope > ${DATA_LIST} > li`)].map((li, i) => {
        const name = li.textContent.trim(), state = li.dataset.state || 'ok';
        if (!name) throw new TypeError(`<slab-block>: record ${i + 1} has no name`);
        if (state === 'none' || !Object.hasOwn(WORDS, state)) throw new TypeError(`<slab-block>: "${name}" has data-state="${state}"; use ok, off, warn or bad`);
        return { name, state, note: li.dataset.note, li };
      });
    }

    update() {
      const num = (a) => (this.hasAttribute(a) ? Number(this.getAttribute(a)) : undefined);
      this.label = this.getAttribute('label') || 'Apartment block';
      this.noun = this.getAttribute('noun') || 'flats';
      for (const [b, way] of [[this.prev, 'Previous'], [this.next, 'Next']]) b.setAttribute('aria-label', `${way} ${one(this.noun)}`);
      this.heading.textContent = this.label;
      // the lists' buttons are rebuilt below: note which record has focus
      const button = this.getRootNode().activeElement?.closest('button[data-i]');
      const held = button && this.contains(button) ? { list: button.closest('ul'), record: this.records[button.dataset.i] } : null;
      try {
        this.records = this.read();
        this.plan = plan(this.records.length, { bays: num('bays'), stacks: num('stacks'), noun: this.noun });
      } catch (error) {
        // say it on the page too: a board that quietly left flats off would read as all clear
        this.records = null;
        this.toggleAttribute('data-error', true);
        this.count.textContent = error.message.replace(/^<?slab-block>?:\s*/, '');
        this.readout.textContent = '';
        for (const el of [this.grid, this.section, this.attention, this.full]) el.replaceChildren();
        throw error;
      }
      this.removeAttribute('data-error');
      this.setAttribute('data-ready', '');
      const { records } = this, n = records.length;
      const marked = attentionOf(records);
      this.count.textContent = countOf(records);
      // until somebody chooses, the end is cut open on the most serious flat
      if (!this.chosen || !(this.selected < n)) { this.chosen = false; this.selected = marked[0]?.[1] ?? 0; }
      this.attention.replaceChildren();
      for (const [r, i] of marked) {
        const b = html('button', { type: 'button', textContent: nameOf(r) }, html('li', {}, this.attention));
        b.dataset.i = i;
      }
      this.summary.textContent = `All ${n} ${this.noun}`;
      this.full.replaceChildren(...records.map((r, i) => {
        const li = html('li', {});
        html('button', { type: 'button', textContent: nameOf(r) }, li).dataset.i = i;
        return li;
      }));
      this.render();
      if (held) this.refocus(held);
    }

    refocus({ list, record }) {
      let i = this.records.findIndex((r) => r.li === record.li);
      if (i < 0) i = this.records.findIndex((r) => r.name === record.name);
      const find = (from) => from.querySelector(`button[data-i="${i}"]`);
      (find(list) ?? find(this.full))?.focus({ preventScroll: true });
      // gone from that list and the full one is closed, or the record itself is gone
      if (!this.contains(this.getRootNode().activeElement)) this.grid.focus({ preventScroll: true });
    }

    describe() { return this.records ? describe(this.records, this.plan, this.label, this.noun) : `${this.label}: ${this.count.textContent}`; }

    select(i) {
      if (!Number.isInteger(i) || i < 0 || (this.records && i >= this.records.length)) throw new RangeError(`slab-block: no ${one(this.noun ?? 'flats')} ${i}`);
      this.selected = i;
      this.chosen = true;
      this.paint();
    }

    render() {
      const W = (this.width_px = this.drawing.clientWidth);
      if (!W) return;
      const p = this.plan, seed = Number(this.getAttribute('seed') ?? 1);
      const thumb = W < THUMB_PX, stacked = W < STACK_BELOW_PX;
      this.section.style.display = thumb ? 'none' : '';
      this.drawing.classList.toggle('slab-block__drawing--stacked', stacked);
      if (thumb) { this.drawThumb(W); this.paint(); return; }
      const height_m = Math.min(TOP_M, p.deck_m + 10) + FOOT_M, wide_m = p.length_m + (stacked ? 2 : GAP_M + DIMS.depth_m + 2);
      const s = Math.min(W / wide_m, HEIGHT_PX_MAX / height_m);
      const lod = s >= 7 ? 2 : 1;
      const scale_m = SCALE_M * s < 40 ? 2 * SCALE_M : SCALE_M;
      this.bar.textContent = `${scale_m}\u00a0m`;
      this.bar.style.width = `${(scale_m * s).toFixed(1)}px`;
      this.drawElevation(p, s, lod, height_m, seed);
      // under the elevation the section has the width to itself, so it can be larger
      this.drawSection(p, stacked ? Math.max(s, Math.min(9, (W - 8) / (DIMS.depth_m + 2))) : s, height_m, seed);
      this.paint();
    }

    /* too small to show flats or the slab's length: one end of it, cropped so that the floors and the height read */
    drawThumb(W) {
      const svg = this.grid;
      svg.replaceChildren();
      for (const [k, v] of Object.entries({ width: W, height: (W * 60) / 64, viewBox: '0 0 64 60', role: 'img', 'aria-label': `${this.label}: an apartment block` })) svg.setAttribute(k, v);
      svg.removeAttribute('tabindex');
      const draw = (cls, x, y, w, h) => node('path', { class: `slab-block__${cls}`, d: `M${x} ${y}h${w}v${h}h${-w}z` }, svg);
      draw('ground', 0, 59.5, 64, 0);
      for (const x of [17, 32, 47]) node('path', { class: 'slab-block__pier', d: `M${x - 6} 53h12l-1.5 6h-9z` }, svg);
      draw('solid', 14, 1, 11, 6).classList.add('slab-block__roof'); // the one thing on the roof
      for (const cls of ['mass', 'profile']) draw(cls, 8.75, 7.75, 46.5, 44.5);
      for (let row = 0; row < 7; row++) for (let col = 0; col < 8; col++) draw('window', 12 + col * 5, 11 + row * 6, 3, 3);
    }

    drawElevation(p, s, lod, height_m, seed) {
      const svg = this.grid, width_m = p.length_m + 2, pw = width_m * s, ph = height_m * s;
      const pn = pen(svg, s, height_m - FOOT_M, 1), { box, path, shape } = pn;
      svg.replaceChildren();
      for (const [k, v] of Object.entries({ width: pw.toFixed(1), height: ph.toFixed(1), viewBox: `0 0 ${pw} ${ph}`, 'aria-label': `${this.label}: ${this.noun}`, role: 'grid', tabindex: 0 })) svg.setAttribute(k, v);
      if (!this.records.length) svg.removeAttribute('tabindex');
      const back = node('g', { 'aria-hidden': 'true' }, svg), { pilotis_m: base, storey_m: st } = DIMS, L = p.length_m, deck = p.deck_m, top = DIMS.height_m - base - 17 * st;

      path('ground', [[[-1, 0], [L + 1, 0]]], back);
      // pilotis, one to every three bays or so
      const legs = Math.max(3, Math.min(Math.round(L / 10.5) + 1, Math.floor((L * s) / 12)));
      for (let i = 0; i < legs; i++) {
        const x = 3.6 + ((L - 7.2) * i) / (legs - 1);
        pier(pn, back, x, 6.4, 3.8);
        path('detail', (lod === 2 ? [0.1, 0.3, 0.46, 0.6, 0.72, 0.82, 0.9] : [0.3, 0.7]).map((f) => [[x + 1.9 * f, 0.2], [x + 3.2 * f, base - 0.6]]), back);
      }
      box('mass', 0, base, L, deck - base, back);
      box('beam', 0, base - 0.7, L, 1.05, back);

      // the roof: parapet, then what stands behind it
      const roof = deck + top;
      const funnel = (x, h, w) => {
        shape('wall', [[x - w / 2, roof], [x + w / 2, roof], [x + w * 0.28, roof + h], [x - w * 0.28, roof + h]], back);
        box('wall', x - w * 0.42, roof + h, w * 0.84, 0.9, back);
        if (lod) path('detail', hatch(x + w * 0.05, roof + 0.2, w * 0.2, h - 0.4, 90, 0.3), back);
      };
      funnel(L * 0.2, 6, 4.4);
      funnel(L * 0.34, 4, 3);
      const vault = Math.min(16, L * 0.22), vx = L * 0.55;
      shape('wall', [...Array.from({ length: 13 }, (_, i) => { const a = (Math.PI * i) / 12; return [vx + (vault / 2) * Math.cos(a), roof + 3.8 * Math.sin(a)]; })], back);
      if (lod) path('detail', [0.35, 0.65].map((t) => Array.from({ length: 13 }, (_, i) => { const a = (Math.PI * i) / 12; return [vx + (vault / 2) * t * Math.cos(a), roof + 3.8 * Math.sin(a)]; })), back);
      box('wall', L * 0.76, roof, Math.min(7, L * 0.1), 4.6, back);
      box('wall', L * 0.76 - 0.4, roof + 4.6, Math.min(7, L * 0.1) + 0.8, 0.5, back);
      box('wall', 0, deck, L, top, back);
      if (lod) {
        marks(pn, back, 0.5, deck + 0.35, L - 1, top - 0.8, seed);
        path('detail', [[[1, roof + 0.9], [L * 0.12, roof + 0.9]], [[L * 0.84, roof + 0.9], [L - 1, roof + 0.9]], ...[0.02, 0.05, 0.08, 0.11, 0.86, 0.89, 0.92, 0.95].map((t) => [[L * t, roof], [L * t, roof + 0.9]])], back); // the running track's rail
      }

      // the shop streets: two storeys of close vertical louvres
      const sy = base + 3 * p.below * st;
      box('wall', 0, sy, L, 2 * st, back);
      const pitch = Math.max(0.75, 3.2 / s);
      path('louvre', Array.from({ length: Math.min(400, Math.floor((L - 1) / pitch)) }, (_, i) => [[0.7 + i * pitch, sy + 0.45], [0.7 + i * pitch, sy + 2 * st - 0.4]]), back);
      path('member', [[[0, sy + st], [L, sy + st]]], back);
      if (p.stripAt !== null) {
        const x = bayX(p.stripAt, p) - DIMS.strip_m;
        box('wall', x, base, DIMS.strip_m, deck - base, back);
        if (lod) for (let k = 0; k < p.storeys; k++) marks(pn, back, x + 0.15, base + k * st + 0.4, DIMS.strip_m - 0.3, st - 0.8, seed + k);
      }

      const n = this.records.length;
      for (let row = 0; row < 2 * p.stacks; row++) {
        let group = null;
        for (let bay = 0; bay < p.bays; bay++) {
          const i = row * p.bays + bay, at = slot(i, p);
          const state = i < n ? this.records[i].state : 'none';
          let cell;
          if (i < n) {
            group ??= node('g', { role: 'row' }, svg);
            cell = node('g', { class: `slab-block__cell slab-block__cell--${state}`, role: 'gridcell', id: `${this.uid}-${i}`, 'data-i': i, 'aria-label': nameOf(this.records[i]) }, group);
          } else cell = node('g', { class: `slab-block__cell slab-block__cell--${state}`, 'aria-hidden': 'true' }, back);
          box('hit', at.x_m, at.y_m, at.w_m, at.h_m, cell);
          front(pn, cell, state, at, lod, seed * 1000 + i);
          box('ring', at.x_m - 0.12, at.y_m - 0.12, at.w_m + 0.24, at.h_m + 0.24, cell);
        }
      }
      // the cross walls and floors over everything, so the frame reads as one
      const over = node('g', { 'aria-hidden': 'true', class: 'slab-block__frame' }, svg);
      if (lod) {
        const fins = [];
        for (let bay = 0; bay <= p.bays; bay++) fins.push(bayX(bay, p) - (bay === p.stripAt ? DIMS.strip_m : 0));
        if (p.stripAt !== null) fins.push(bayX(p.stripAt, p));
        for (let stack = 0; stack < p.stacks; stack++) {
          const y = base + stackBase(stack, p) * st;
          path('member', fins.map((x) => [[x, y], [x, y + 3 * st]]), over);
          path('member', [[[0, y], [L, y]], [[0, y + 2 * st], [L, y + 2 * st]]], over);
        }
      }
      box('profile', 0, base - 0.1, L, roof - base + 0.1, over);
    }

    drawSection(p, s, height_m, seed) {
      const svg = this.section, D = DIMS.depth_m, width_m = D + 2, pw = width_m * s, ph = height_m * s;
      const pn = pen(svg, s, height_m - FOOT_M, 1), { box, path, shape } = pn;
      const { pilotis_m: base, storey_m: st } = DIMS, deck = p.deck_m, roof = deck + DIMS.height_m - base - 17 * st;
      svg.replaceChildren();
      for (const [k, v] of Object.entries({ width: pw.toFixed(1), height: ph.toFixed(1), viewBox: `0 0 ${pw} ${ph}` })) svg.setAttribute(k, v);

      path('ground', [[[-1, 0], [D + 1, 0]]]);
      for (const x of [6, 18]) {
        pier(pn, svg, x, 8.4, 5);
        path('detail', [0.3, 0.55, 0.75, 0.9].map((f) => [[x + 2.5 * f, 0.2], [x + 4.2 * f, base - 0.8]]));
      }
      box('mass', 0, base, D, deck - base);
      box('beam', 0, base - 0.7, D, 1.05);
      for (let stack = 0; stack < p.stacks; stack++) {
        const y0 = base + stackBase(stack, p) * st, at = (pts) => pts.map(([x, f]) => [x, y0 + f * st]);
        const room = node('g', { class: 'slab-block__module', 'data-stack': stack }, svg);
        for (const flat of ['A', 'B']) {
          const g_ = node('g', { class: `slab-block__room slab-block__room--${flat.toLowerCase()}`, 'data-flat': flat }, room);
          shape('flat', at(OUTLINE[flat]), g_);
          // each flat keeps its own hatch, so the two shapes read apart from each other and from open floors
          path('grain', MODULE[flat].flatMap((r) => hatch(r.x0, y0 + r.floor * st, r.x1 - r.x0, st, flat === 'A' ? 45 : 90, Math.max(0.8, 6 / s))), g_);
        }
        const c = MODULE.corridor;
        box('poche', c.x0, y0 + st, c.x1 - c.x0, st, room);
        for (const flat of ['A', 'B']) path('wall-cut', [[...at(OUTLINE[flat]), at(OUTLINE[flat])[0]]], room);
        // each flat's own stair, down (A) or up (B) from the street door: a cut flight with its handrail
        for (const [x0, dir, from, to] of [[10.5, -1, 1, 0], [13.5, 1, 1, 2]]) {
          const steps = 6, run = 0.85, up = to - from, pts = [[x0, from]];
          for (let k = 1; k <= steps; k++) pts.push(up > 0 ? [x0 + dir * run * (k - 1), from + (up * k) / steps] : [x0 + dir * run * k, from + (up * (k - 1)) / steps], [x0 + dir * run * k, from + (up * k) / steps]);
          const end = x0 + dir * run * steps;
          // the underside of the flight runs parallel to its nosings
          shape('stair', at(up > 0 ? [...pts, [end, to - 0.22], [x0 + dir * 1.4, from]] : [...pts, [end - dir * 1.4, to], [x0, from - 0.22]]), room);
          path('member', [at([[x0, from + 0.42], [end, to + 0.42]]), ...[0, 0.5, 1].map((f) => at([[x0 + (end - x0) * f, from + up * f], [x0 + (end - x0) * f, from + up * f + 0.42]]))], room);
        }
        path('member', [at([[0, 1], [5.4, 1]]), at([[18.6, 2], [24, 2]])], room);
      }

      // the shop streets: a grocer and a counter below, the hotel's restaurant above
      const sy = base + 3 * p.below * st;
      box('wall', 0, sy, D, 2 * st);
      box('beam', 0, sy + st - 0.15, D, 0.3);
      path('member', [1.4, D - 1.4].map((x) => [[x, sy], [x, sy + 2 * st]]));
      path('detail', [0.35, 0.7, 1.05, D - 1.05, D - 0.7, D - 0.35].map((x) => [[x, sy], [x, sy + 2 * st]]));
      const person = (x, y) => {
        shape('solid', Array.from({ length: 8 }, (_, k) => [x + 0.22 * Math.cos((k * Math.PI) / 4), y + 1.5 + 0.22 * Math.sin((k * Math.PI) / 4)]));
        path('figure', [[[x - 0.3, y], [x, y + 0.7], [x + 0.3, y]], [[x, y + 0.7], [x, y + 1.3]], [[x - 0.35, y + 0.8], [x, y + 1.15], [x + 0.35, y + 0.8]]]);
      };
      for (const x of [2.2, 5.2]) {
        box('wall', x, sy, 2.4, 1.9);
        path('member', [0.6, 1.25].map((h) => [[x, sy + h], [x + 2.4, sy + h]]));
        path('figure', Array.from({ length: 12 }, (_, k) => { const bx = x + 0.3 + (k % 4) * 0.55, by = sy + Math.floor(k / 4) * 0.63; return [[bx, by], [bx, by + 0.4]]; }));
      }
      person(9.4, sy);
      person(13.2, sy);
      box('solid', 16, sy, 3.6, 1);
      person(20.6, sy);
      for (const x of [4.4, 9.6, 15, 20]) {
        const y = sy + st + 0.15;
        path('figure', [[[x - 0.7, y + 0.8], [x + 0.7, y + 0.8]], [[x, y + 0.8], [x, y]], [[x - 1.3, y + 1.1], [x - 1.2, y + 0.5], [x - 0.75, y + 0.5], [x - 0.75, y]], [[x + 1.3, y + 1.1], [x + 1.2, y + 0.5], [x + 0.75, y + 0.5], [x + 0.75, y]]]);
      }

      // the roof terrace between its two cut parapets: paddling pool, a ventilation funnel, the gymnasium
      box('beam', 0, deck, D, 0.45);
      for (const x of [0, D - 0.6]) box('solid', x, deck, 0.6, roof - deck);
      const floor = deck + 0.45;
      box('wall', 2, floor, 5.5, 1);
      path('detail', [0.45, 0.75].map((h) => Array.from({ length: 12 }, (_, k) => [2 + (k * 5.5) / 11, floor + h + (k % 2) * 0.12])));
      person(8.4, floor);
      shape('wall', [[9.4, floor], [12, floor], [11.4, floor + 4.8], [10, floor + 4.8]]);
      box('solid', 9.6, floor + 4.8, 2.2, 0.6);
      shape('wall', [[13.5, floor], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI - (Math.PI * i) / 12; return [17.5 + 4 * Math.cos(a), floor + 2.6 + 3 * Math.sin(a)]; }), [21.5, floor]]);
      path('member', [[[13.5, floor + 2.6], [21.5, floor + 2.6]], ...[15, 16.7, 18.3, 20].map((x) => [[x, floor], [x, floor + 1.9]])]);
      box('profile', 0, base - 0.1, D, deck - base + 0.55);
    }

    /* the chosen flat: its front, its L in the section, and the words */
    paint() {
      if (!this.records) return;
      const i = this.selected, n = this.records.length, r = this.records[i], at = r && slot(i, this.plan);
      for (const c of this.grid.querySelectorAll('[role="gridcell"]')) {
        if (Number(c.dataset.i) === i) c.setAttribute('aria-selected', 'true'); else c.removeAttribute('aria-selected');
      }
      if (this.grid.querySelector('[role="gridcell"]')) this.grid.setAttribute('aria-activedescendant', `${this.uid}-${i}`);
      else this.grid.removeAttribute('aria-activedescendant');
      this.prev.setAttribute('aria-disabled', !(i > 0));
      this.next.setAttribute('aria-disabled', !(i < n - 1));
      for (const room of this.section.querySelectorAll('.slab-block__room')) {
        room.toggleAttribute('data-selected', !!r && Number(room.parentElement.dataset.stack) === at.stack && room.dataset.flat === at.flat);
      }
      const way = at?.flat === 'A' ? 'down' : 'up';
      // which way the stair goes is news about a flat, not about whatever else the records are
      const enters = r && this.noun === 'flats' ? `nters from the corridor and goes ${way}.` : '';
      const line = r ? `${nameOf(r)}.${enters && ` E${enters}`}` : `No ${this.noun} have a record.`;
      // a live region: rewriting the same words on a resize would be read out again
      if (this.readout.textContent !== line) this.readout.textContent = line;
      this.section.setAttribute('aria-label', r ? `Section: two duplex flats interlock round a corridor.${enters && ` ${r.name} e${enters}`}` : 'Section through the slab.');
    }
  }
  customElements.define('slab-block', SlabBlock);
})(globalThis);
