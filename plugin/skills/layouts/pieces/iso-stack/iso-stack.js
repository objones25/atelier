/* <iso-stack shape="plate|box|disc"><ol><li data-highlight>Label</li>...</ol></iso-stack>
   The list, first item on top, drawn beside itself as an exploded isometric stack. The list stays as the text. */
(function (g) {
  const ISO = 0.577; // tan 30deg: the height of a ground square's diamond over its width
  const LAYERS_MAX = 24;
  const f = (n) => Math.round(n * 10) / 10;

  /* paths for one layer centred on 0,0; t is the plate thickness */
  function faces(shape, hw, t) {
    const hh = f(hw * ISO);
    if (shape === 'disc') {
      return {
        top: `M${-hw} 0A${hw} ${hh} 0 1 1 ${hw} 0A${hw} ${hh} 0 1 1 ${-hw} 0Z`,
        side: `M${-hw} 0V${t}A${hw} ${hh} 0 0 0 ${hw} ${t}V0A${hw} ${hh} 0 0 1 ${-hw} 0Z`,
      };
    }
    if (shape !== 'plate' && shape !== 'box') throw new RangeError(`iso-stack: shape "${shape}" is not plate, box or disc`);
    const d = shape === 'box' ? t * 3 : t;
    return {
      top: `M0 ${-hh}L${hw} 0L0 ${hh}L${-hw} 0Z`,
      side: `M${-hw} 0L${-hw} ${d}L0 ${f(hh + d)}L${hw} ${d}L${hw} 0L0 ${hh}ZM0 ${hh}V${f(hh + d)}`,
    };
  }
  g.isoStack = { faces };
  if (!g.customElements) return;

  const SVG = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs, parent) => {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent?.append(el);
    return el;
  };

  class IsoStack extends HTMLElement {
    static observedAttributes = ['shape'];

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      this.list = this.querySelector(':scope > ol');
      if (!this.list) throw new TypeError('<iso-stack> needs an <ol>');
      if (!this.svg) {
        this.svg = node('svg', { class: 'iso-stack__drawing', 'aria-hidden': 'true' });
        this.prepend(this.svg);
        // a link or button in an item lights its layer
        const light = (on) => (e) => {
          const i = [...this.list.children].findIndex((li) => li.contains(e.target));
          this.svg.querySelector(`[data-i="${i}"]`)?.toggleAttribute('data-active', on);
        };
        for (const [type, on] of [['focusin', true], ['focusout', false], ['pointerover', true], ['pointerout', false]]) this.list.addEventListener(type, light(on));
      }
      const later = () => { this.frame ||= setTimeout(() => { this.frame = 0; this.render(); }); };
      this.later = later;
      this.ro = new ResizeObserver(later);
      this.ro.observe(this);
      this.ro.observe(this.list);
      this.mo = new MutationObserver(later);
      this.mo.observe(this.list, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-highlight'] });
      this.render();
    }

    disconnectedCallback() { this.ro?.disconnect(); this.mo?.disconnect(); clearTimeout(this.frame); this.frame = 0; }

    attributeChangedCallback() { this.later?.(); }

    render() {
      const items = [...this.list.children];
      if (items.length > LAYERS_MAX) throw new RangeError(`<iso-stack>: over ${LAYERS_MAX} layers`);
      if (!items.length || !this.clientWidth) return;
      const hw = Math.round(Math.min(96, Math.max(44, this.clientWidth * 0.17)));
      const t = Math.round(hw / 8);
      const shape = this.getAttribute('shape') || 'plate';
      const paths = faces(shape, hw, t);
      const depth = shape === 'box' ? t * 3 : t;
      const hh = hw * ISO, lead = 20, edge = 2;
      const width = hw * 2 + lead + edge * 2;
      this.style.setProperty('--_drawing', `${width}px`);
      // the outer layers overhang their rows; pad the list to make room
      const rows = items.map((li) => li.offsetHeight);
      this.list.style.paddingTop = `${Math.max(0, Math.ceil(hh - rows[0] / 2) + edge)}px`;
      this.list.style.paddingBottom = `${Math.max(0, Math.ceil(hh + depth - rows.at(-1) / 2) + edge)}px`;
      const top = this.svg.getBoundingClientRect().top;
      const at = items.map((li) => { const r = li.getBoundingClientRect(); return f(r.top + r.height / 2 - top); });
      const height = this.list.offsetHeight;
      const key = `${shape} ${hw} ${height} ${at} ${items.map((li) => li.hasAttribute('data-highlight'))}`;
      if (key === this.drawn) return;
      this.drawn = key;
      this.svg.setAttribute('width', width);
      this.svg.setAttribute('height', height);
      this.svg.replaceChildren();
      const cx = hw + edge;
      // bottom first, so each layer's fill hides the lines behind it
      for (let i = items.length - 1; i >= 0; i--) {
        const layer = node('g', { class: 'iso-stack__layer', transform: `translate(${cx} ${at[i]})`, 'data-i': i }, this.svg);
        if (items[i].hasAttribute('data-highlight')) layer.setAttribute('data-highlight', '');
        node('path', { class: 'iso-stack__side', d: paths.side }, layer);
        node('path', { class: 'iso-stack__top', d: paths.top }, layer);
      }
      items.forEach((_, i) => node('line', { class: 'iso-stack__leader', x1: cx + hw, x2: width, y1: at[i], y2: at[i] }, this.svg));
    }
  }
  customElements.define('iso-stack', IsoStack);
})(globalThis);
