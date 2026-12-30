/* <street-lots label="Alder Street" bands="10,25,50" unit="orders" key="ranch=Bakery" seed="1" street="detached">
     <ul><li data-category="Bakery" data-value="32" data-inactive>Name</li>...</ul>
   </street-lots>
   One house per record: type is its category, frontage is its quantity in four bands, blinds and lamp say whether it is active.
   Load ../../assets/facade.js and street-lots-house.js first. el.describe() -> the street in words; el.refresh() after editing the list. */
(function (g) {
  const { node, html } = g.structuresFacade;
  if (!g.customElements) return;
  const GLYPH_BELOW_PX = 200, SCALE_M = 10, KEY_W = 56, KEY_H = 40;
  const typeName = (type) => ({ 'queen-anne': 'Queen Anne' })[type] ?? type.replace('-', ' ');

  /* neighbouring open strokes of one kind become one path; every closed shape is its own, so it covers what is behind */
  function draw(marks, X, Y, parent) {
    let run = null, d = '';
    const flush = () => { if (d) node('path', { class: run, d }, parent); d = ''; };
    for (const m of marks) {
      const cls = `street-lots__line street-lots__line--${m.weight} street-lots__part--${m.part}${m.closed ? ' street-lots__line--closed' : ''}${m.role ? ` street-lots__role--${m.role}` : ''}${m.shut ? ' street-lots__shut' : ''}`;
      if (cls !== run || m.closed) { flush(); run = cls; }
      const sub = (pts) => `M${pts.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}`;
      d += sub(m.pts) + (m.closed ? 'Z' : '');
      if (!m.kind) { d += (m.strokes ?? []).map(sub).join(''); continue; }
      // foliage shading twice, mirrored: the stylesheet shows the one that keeps the sun on the right
      flush();
      const xs = m.pts.map((p) => p[0]), twice = Math.min(...xs) + Math.max(...xs);
      for (const [to, strokes] of [['light', m.strokes], ['dark', m.strokes.map((s) => s.map(([x, y]) => [twice - x, y]))]]) {
        node('path', { class: `street-lots__line street-lots__line--opening street-lots__part--${m.part} street-lots__role--shade-${to}`, d: strokes.map(sub).join('') }, parent);
      }
    }
    flush();
  }

  class StreetLots extends HTMLElement {
    static observedAttributes = ['label', 'bands', 'unit', 'key', 'seed', 'street'];

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.view) this.view = html('div', { className: 'street-lots__view' }, this);
      this.ro = new ResizeObserver(() => { if (this.clientWidth !== this.width_px) this.render(); });
      this.ro.observe(this);
      this.render();
    }

    disconnectedCallback() { this.ro?.disconnect(); }

    attributeChangedCallback() { if (this.view) this.render(); }

    refresh() { this.render(); }

    get street() { return this.getAttribute('street') || 'detached'; }

    get limits() {
      const raw = this.getAttribute('bands');
      if (!raw) throw new TypeError('<street-lots> needs bands="a,b,c", the three values where a lot gets wider');
      return raw.split(',').map(Number);
    }

    records() {
      const items = [...this.querySelectorAll(':scope > ul > li')];
      const limits = this.limits, max = g.streetLotsHouse.LOTS_MAX;
      // checked here as well as in layout(), so that no thumbnail or sentence claims more than a street can show
      if (items.length > max) throw new RangeError(`street-lots: ${items.length} records; show ${max} at most`);
      const records = items.map((li) => {
        const name = li.textContent.trim(), { category, value } = li.dataset;
        if (!category || !value) throw new TypeError(`<street-lots> "${name}" needs data-category and data-value`);
        return { name, category, value: Number(value), band: g.streetLotsHouse.band(Number(value), limits), active: !li.hasAttribute('data-inactive') };
      });
      const types = g.streetLotsHouse.assign(records.map((r) => r.category), this.street, this.getAttribute('key') || '');
      const seen = new Map();
      for (const r of records) {
        r.type = types.get(r.category);
        r.variant = seen.get(r.type) ?? 0;
        seen.set(r.type, r.variant + 1);
      }
      return { records, types, limits };
    }

    describe() {
      const label = this.getAttribute('label') || '';
      if (this.failed) return label ? `${label}: ${this.failed}` : this.failed;
      return g.streetLotsHouse.describe(label, this.records().records);
    }

    amount(value) { const unit = this.getAttribute('unit'); return `${value.toLocaleString('en-US')}${unit ? `\u00a0${unit}` : ''}`; }

    render() {
      this.width_px = this.clientWidth;
      if (!this.width_px) return;
      const focused = document.activeElement;
      const held = this.lots?.includes(focused) ? this.current : null;
      const onSummary = focused === this.view.querySelector('summary');
      this.failed = '';
      try {
        this.build(held);
      } catch (error) {
        // say it on the page too, over the author's list: a stale or blank street would read as the data
        this.failed = error.message.replace(/^<?street-lots>?:?\s*/, '');
        this.lots = [];
        this.removeAttribute('data-ready');
        this.view.replaceChildren(html('p', { className: 'street-lots__error', textContent: this.failed }));
        throw error;
      }
      this.setAttribute('data-ready', '');
      if (onSummary) this.view.querySelector('summary')?.focus();
    }

    build(held) {
      const S = g.streetLotsHouse;
      const { records, types, limits } = this.records();
      this.view.replaceChildren();
      this.lots = [];
      if (this.width_px < GLYPH_BELOW_PX) return this.glyph();

      const seed = Number(this.getAttribute('seed') ?? 1);
      if (!Number.isInteger(seed) || seed < 0) throw new TypeError(`<street-lots> seed="${this.getAttribute('seed')}" is not a whole number`);
      const lotFt = S.LOT_FT[this.street];
      // an attached street has no gap for its light, so each row starts with a corner to stand it on
      const lead = this.street === 'attached' ? 1.6 : 0;
      const { rows, px_per_m: s } = S.layout(records.map((r) => lotFt[r.band] * 0.3048), this.width_px, lead);
      const street = S.STREET[this.street], widest = Math.max(...rows.map((r) => r.width_m));
      this.rows = rows.map((r) => r.lots.length);

      for (const row of rows) {
        const wrap = html('div', { className: 'street-lots__row' }, this.view);
        wrap.style.gridTemplateColumns = [lead, ...row.lots.map((l) => l.width_m), widest - row.width_m].map((w) => `minmax(0, ${w.toFixed(3)}fr)`).join(' ');
        const fall = (l) => l.drop_m * S.DEPTH;
        const built = row.lots.map((l) => {
          const r = records[l.i];
          // the lot's front edge follows the curb
          const edge = (x) => fall(l) - S.bend(l.x_m + x, row.width_m);
          return S.lot(r.type, { band: r.band, seed, variant: r.variant, active: r.active, flip: !(this.street === 'attached') && (l.i + seed) % 3 === 2, px_per_m: s, number: l.i, edge });
        });
        const scape = S.streetscape(row, built, { seed, street: this.street });
        const heights = (marks, down) => marks.flatMap((m) => m.pts.map((p) => p[1] - down));
        const hi = Math.max(...built.flatMap((b, k) => heights(b.marks, fall(row.lots[k]))), ...heights(scape.marks, 0));
        const near = (street.spare_m + street.walk_m + street.strip_m + street.paving_m / 2) * S.DEPTH;
        const lo = -near - Math.max(...row.lots.map(fall));
        const H = Math.ceil((hi - lo + 0.5) * s), W = (widest + lead) * s;
        const X = (x) => (x + lead) * s, Y = (y) => H - (y - lo + 0.2) * s;
        const sheet = node('svg', { class: 'street-lots__sheet', viewBox: `0 0 ${W.toFixed(1)} ${H}`, 'aria-hidden': 'true' }, wrap);

        // planting strip, pavement, curb and the near half of the road, following the bend
        const along = (depth) => Array.from({ length: 25 }, (_, i) => { const x = -lead + ((row.width_m + lead) * i) / 24; return [x, -depth * S.DEPTH - S.bend(x, row.width_m)]; });
        const band = (part, from, to) => ({ part, weight: 'detail', closed: true, pts: [...along(from), ...along(to).reverse()] });
        const walk = street.spare_m + street.walk_m, curb = walk + street.strip_m;
        draw([
          ...(street.strip_m ? [band('verge', 0, curb)] : []), band('walk', street.spare_m, walk), band('road', curb, curb + street.paving_m / 2),
          { part: 'curb', weight: 'ground', pts: along(curb) },
        ], X, Y, sheet);

        row.lots.forEach((l, k) => {
          const b = built[k], r = records[l.i], group = node('g', { class: 'street-lots__lot-art', 'data-lot': l.i, 'data-type': r.type }, sheet);
          const lx = (x) => X(l.x_m + x), ly = (y) => Y(y - fall(l));
          draw(b.marks, lx, ly, group);
          node('text', { class: 'street-lots__number', x: lx(b.plate[0] + 0.45), y: ly(b.plate[1]), 'dominant-baseline': 'central', 'text-anchor': 'middle', style: `font-size:${Math.max(8, Math.min(12, s)).toFixed(1)}px` }, group).textContent = l.i + 1;

          const cell = html('div', { className: 'street-lots__lot', tabIndex: -1 }, wrap);
          cell.style.gridColumn = k + 2;
          cell.setAttribute('role', 'group');
          cell.setAttribute('aria-label', `Lot ${l.i + 1} of ${records.length}: ${r.name}, ${r.category}, ${this.amount(r.value)}, ${r.active ? 'active' : 'inactive'}, ${lotFt[r.band]} ft lot`);
          const words = html('div', { className: 'street-lots__words' }, cell);
          html('span', { className: 'street-lots__who', textContent: r.name }, words);
          html('span', { textContent: r.category }, words);
          html('span', { className: 'street-lots__value', textContent: this.amount(r.value) }, words);
          html('span', { textContent: r.active ? 'active' : 'inactive' }, words);
          this.lots[l.i] = cell;
          cell.addEventListener('focus', () => { this.current = l.i; this.light(l.i); });
          cell.addEventListener('pointerenter', () => this.light(l.i));
          cell.addEventListener('pointerleave', () => this.light(this.view.contains(document.activeElement) ? this.current : null));
          cell.addEventListener('blur', () => this.light(null));
          cell.addEventListener('keydown', (e) => {
            const to = e.altKey || e.ctrlKey || e.metaKey ? null : S.move(this.rows, l.i, e.key);
            if (to === null) return;
            e.preventDefault();
            this.rove(to).focus();
          });
        });

        draw(scape.marks, X, Y, node('g', {}, sheet));
      }
      if (this.lots.length) this.rove(Math.min(held ?? this.current ?? 0, this.lots.length - 1));
      if (held !== null) this.lots[this.current]?.focus();
      this.foot(records, types, limits, s);
    }

    rove(i) {
      this.lots.forEach((c, k) => { c.tabIndex = k === i ? 0 : -1; });
      this.current = i;
      return this.lots[i];
    }

    light(i) {
      for (const art of this.view.querySelectorAll('.street-lots__lot-art')) art.toggleAttribute('data-active', Number(art.dataset.lot) === i && i !== null);
    }

    /* at thumbnail size a drawing of its own reads better than the street scaled down to grey */
    glyph() {
      const sheet = node('svg', { class: 'street-lots__sheet street-lots__glyph', viewBox: '0 0 24 14', role: 'img', 'aria-label': this.describe() }, this.view);
      draw(g.streetLotsHouse.glyph(), (x) => x, (y) => 13 - y, sheet);
    }

    foot(records, types, limits, s) {
      const S = g.streetLotsHouse, ft = S.LOT_FT[this.street];
      const scale = html('p', { className: 'street-lots__scale', textContent: `${SCALE_M}\u00a0m` }, this.view);
      scale.style.width = `${(SCALE_M * s).toFixed(1)}px`;

      const key = html('ul', { className: 'street-lots__key' }, this.view);
      for (const [category, type] of types) {
        const li = html('li', {}, key);
        const house = S.house(type, { px_per_m: 4, variant: 0, seed: 1 });
        const k = Math.min(KEY_W / (house.width + 1.6), KEY_H / (house.height + 0.6));
        const icon = node('svg', { class: 'street-lots__icon', width: KEY_W, height: KEY_H, viewBox: `0 0 ${KEY_W} ${KEY_H}`, 'aria-hidden': 'true' }, li);
        draw(house.marks, (x) => (KEY_W - house.width * k) / 2 + x * k, (y) => KEY_H - 1 - y * k, icon);
        const words = html('span', {}, li);
        html('b', { textContent: category }, words);
        words.append(`${typeName(type)} (${records.filter((r) => r.category === category).length})`);
      }

      const [a, b, c] = limits.map((v) => v.toLocaleString('en-US')), unit = this.getAttribute('unit');
      html('p', { className: 'street-lots__note', textContent: `Wider lot, higher band${unit ? ` of ${unit}` : ''}: under ${a}, ${ft[0]}\u00a0ft; ${a} to under ${b}, ${ft[1]}\u00a0ft; ${b} to under ${c}, ${ft[2]}\u00a0ft; ${c} or more, ${ft[3]}\u00a0ft. Inactive: blinds closed, porch lamp off, ${this.street === 'attached' ? '' : 'drive empty, '}open ring on the number plate.` }, this.view);

      const details = html('details', { className: 'street-lots__data' }, this.view);
      details.open = !!this.tableOpen;
      details.addEventListener('toggle', () => { this.tableOpen = details.open; });
      html('summary', { textContent: 'Table of the street' }, details);
      const table = html('table', {}, details);
      html('caption', { textContent: this.describe() }, table);
      const head = html('tr', {}, html('thead', {}, table));
      for (const t of ['Lot', 'Name', 'Category, house', this.getAttribute('unit') || 'Value', 'State']) html('th', { textContent: t, scope: 'col' }, head);
      const body = html('tbody', {}, table);
      records.forEach((r, i) => {
        const tr = html('tr', {}, body);
        for (const t of [i + 1, r.name, `${r.category}, ${typeName(r.type)}`, `${r.value.toLocaleString('en-US')} (${ft[r.band]}\u00a0ft)`, r.active ? 'active' : 'inactive']) html('td', { textContent: t }, tr);
      });
    }
  }
  customElements.define('street-lots', StreetLots);
})(globalThis);
