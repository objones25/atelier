/* <size-compare unit="m"><ul>
     <li data-length="18.35" data-subject><svg viewBox="..."><path d="..."/></svg>Subway car</li>
     <li data-height="1.75"><svg ...>...</svg>Adult</li>
   </ul></size-compare>
   One of data-length, data-width or data-height per item, all in `unit`. The drawing is measured by the
   outline of its shapes, so space round it in the viewBox does not count. Strokes are not measured.
   Call el.update() after changing an item.
   sizeCompare.fit({ widths, heights, column_px, room_px, height_px }) -> { px_per_unit, stacked } */
(function () {
  const WORDS = { length: 'long', width: 'wide', height: 'tall' };
  const GAP_px = 16;

  // The largest one scale at which every column fits. A column is never narrower than column_px.
  function fit({ widths, heights, column_px, room_px, height_px }) {
    const cap = height_px / Math.max(...heights);
    if (widths.length * column_px > room_px) return { px_per_unit: Math.min(cap, room_px / Math.max(...widths)), stacked: true };
    // give the smallest items the minimum column until the rest, at one scale, are all wider than it
    const rest = [...widths].sort((a, b) => a - b);
    let room = room_px, total = rest.reduce((a, b) => a + b, 0);
    while (rest.length > 1 && rest[0] * room / total < column_px) { room -= column_px; total -= rest.shift(); }
    return { px_per_unit: Math.min(cap, room / total), stacked: false };
  }
  globalThis.sizeCompare = { fit };
  if (typeof customElements === 'undefined') return;

  const number = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 15 });
  const LABEL = '.size-compare__size';

  // A knob as laid out. A percentage or a keyword here would give a wrong scale, so it throws.
  function knob_px(el, property, name) {
    const value = getComputedStyle(el)[property];
    if (!/^[\d.]+px$/.test(value)) throw new TypeError(`size-compare: --size-compare-${name} must be a length, got "${value}"`);
    return parseFloat(value);
  }

  class SizeCompare extends HTMLElement {
    static observedAttributes = ['unit'];

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      this.disconnectedCallback(); // moved while loading, it is connected twice
      // deferred: resizing inside the observer callback would report an observer loop
      this.observer = new ResizeObserver(() => { clearTimeout(this.deferred); this.deferred = setTimeout(() => this.layout()); });
      this.observer.observe(this);
      this.update();
    }

    disconnectedCallback() { this.observer?.disconnect(); clearTimeout(this.deferred); }
    attributeChangedCallback() { if (this.observer && this.isConnected) this.update(); }

    // Reads and checks everything before it changes the page, so a bad item leaves the last good picture.
    update() {
      const unit = this.getAttribute('unit');
      if (!unit) throw new TypeError('size-compare: needs unit');
      const items = [...this.querySelectorAll(':scope > ul > li')].map((li) => this.read(li));
      if (!items.length) throw new TypeError('size-compare: no items');
      if (this.clientWidth) this.measure(items);
      this.querySelector('ul').setAttribute('role', 'list');
      for (const it of items) this.label(it, unit);
      this.items = items;
      this.layout();
    }

    read(li) {
      const name = li.textContent.replace(li.querySelector(LABEL)?.textContent ?? '', '').trim();
      const fail = (what) => { throw new TypeError(`size-compare: "${name}" ${what}`); };
      const given = Object.keys(WORDS).filter((k) => k in li.dataset);
      if (given.length !== 1) fail('needs one of data-length, data-width or data-height');
      const size = Number(li.dataset[given[0]]);
      if (!(size > 0 && Number.isFinite(size))) fail(`needs a positive data-${given[0]}, got "${li.dataset[given[0]]}"`);
      const svg = li.querySelector('svg');
      if (!svg) fail('needs an <svg>');
      return { li, svg, size, side: given[0], fail };
    }

    // real width and height of each item, from the outline of its drawing
    measure(items) {
      for (const it of items) {
        it.box = it.svg.getBBox();
        if (!(it.box.width > 0 && it.box.height > 0)) it.fail('has an empty drawing');
        const per = it.size / (it.side === 'height' ? it.box.height : it.box.width);
        it.w = it.box.width * per;
        it.h = it.box.height * per;
      }
    }

    label(it, unit) {
      it.svg.setAttribute('aria-hidden', 'true');
      if (!it.svg.parentNode.matches('.size-compare__stage')) {
        const stage = Object.assign(document.createElement('span'), { className: 'size-compare__stage' });
        it.svg.replaceWith(stage);
        stage.append(it.svg);
      }
      it.label = it.li.querySelector(LABEL);
      if (!it.label) {
        it.label = Object.assign(document.createElement('span'), { className: LABEL.slice(1) });
        it.li.append(it.label);
      }
      this.observer?.observe(it.label); // a font that arrives late changes its width
      it.label.textContent = `${number.format(it.size)}\u00a0${unit} ${WORDS[it.side]}`;
    }

    layout() {
      const width_px = this.clientWidth;
      if (!width_px || !this.items) return; // hidden: the observer calls again once it has a width
      this.measure(this.items);
      const { li, svg } = this.items[0];
      const column_px = Math.max(knob_px(li, 'minWidth', 'column'), ...this.items.map((i) => Math.ceil(i.label.offsetWidth) + GAP_px));
      const args = { widths: this.items.map((i) => i.w), heights: this.items.map((i) => i.h), height_px: knob_px(svg.parentNode, 'maxHeight', 'height') };
      const row = fit({ ...args, column_px: column_px - GAP_px, room_px: width_px - this.items.length * GAP_px });
      const { stacked } = row;
      const scale = stacked ? fit({ ...args, column_px, room_px: width_px }).px_per_unit : row.px_per_unit;
      this.toggleAttribute('data-stacked', stacked);
      const tallest_px = Math.max(...args.heights) * scale;
      for (const { li, svg, box, w, h } of this.items) {
        svg.setAttribute('viewBox', `${box.x} ${box.y} ${box.width} ${box.height}`);
        svg.style.width = `${w * scale}px`;
        svg.style.height = `${h * scale}px`;
        svg.parentNode.style.height = stacked ? '' : `${tallest_px}px`;
        li.style.width = `${Math.max(w * scale + GAP_px, column_px)}px`;
      }
    }
  }
  customElements.define('size-compare', SizeCompare);
})();
