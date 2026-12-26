/* <margin-mark kind="circle|underline|bracket|arrow" note="up from 4%" seed="2" draw><mark>7.1%</mark></margin-mark>
   A pen mark round a phrase in running text. Needs pen-stroke.js. Without script, plain CSS marks stand in. */
(function () {
  const SVG = 'http://www.w3.org/2000/svg';
  const KINDS = ['circle', 'underline', 'bracket', 'arrow'];
  let serial = 0;

  const shapes = {
    circle: (r, o) => penStroke.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2 + Math.max(6, r.w * 0.08), r.h / 2 + 1, o),
    underline: (r, o) => penStroke.path(`M${r.x - 1} ${r.y + r.h - 1}H${r.x + r.w + 2}`, o),
    // opens before the first line and closes after the last
    bracket: (r, o, first, last) => [
      first && penStroke.path(`M${r.x} ${r.y}H${r.x - 5}V${r.y + r.h}H${r.x}`, { ...o, roughness: 0.6 }),
      last && penStroke.path(`M${r.x + r.w} ${r.y}H${r.x + r.w + 5}V${r.y + r.h}H${r.x + r.w}`, { ...o, roughness: 0.6 }),
    ].filter(Boolean).join(''),
  };
  /* from the note (or open space below), left and up to the underside of the words */
  function arrow(mark, note, o) {
    const x = mark.x + Math.min(10, mark.w / 2), tip = mark.y + mark.h + 1;
    const [end, y] = note ? [note.x - 5, note.y + note.h / 2] : [x + 22, tip + 13];
    return penStroke.path(`M${end} ${y}H${x}V${tip}`, { ...o, roughness: 0.7 }) + penStroke.path(`M${x - 4} ${tip + 5}L${x} ${tip}L${x + 4} ${tip + 5}`, { ...o, roughness: 0.4 });
  }

  class MarginMark extends HTMLElement {
    static observedAttributes = ['kind', 'note', 'seed'];

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!window.penStroke) throw new Error('<margin-mark> needs pen-stroke.js loaded first');
      if (!this.pen) this.build();
      this.abort = new AbortController();
      const signal = this.abort.signal;
      const later = () => { this.frame ||= requestAnimationFrame(() => { this.frame = 0; this.render(); }); };
      this.later = later;
      let block = this.parentElement;
      while (block.parentElement && getComputedStyle(block).display === 'inline') block = block.parentElement;
      this.ro = new ResizeObserver(later);
      this.ro.observe(block);
      addEventListener('load', later, { signal });
      addEventListener('beforeprint', () => this.render(), { signal });
      matchMedia('print').addEventListener('change', later, { signal });
      document.fonts.addEventListener('loadingdone', later, { signal });
      this.off = window.atelier?.onTheme(later);
      this.render();
    }

    disconnectedCallback() {
      this.abort?.abort();
      this.ro?.disconnect();
      this.off?.();
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }

    attributeChangedCallback(name) {
      if (!this.pen) return;
      if (name === 'note') this.annotate();
      this.render();
    }

    build() {
      this.mark = this.querySelector(':scope > mark');
      if (!this.mark) {
        this.mark = document.createElement('mark');
        this.mark.append(...this.childNodes);
        this.append(this.mark);
      }
      this.id ||= `margin-mark-${++serial}`;
      this.pen = document.createElementNS(SVG, 'svg');
      this.pen.setAttribute('class', 'margin-mark__pen');
      this.pen.setAttribute('aria-hidden', 'true');
      this.pen.setAttribute('width', '1');
      this.pen.setAttribute('height', '1');
      this.append(this.pen);
      this.annotate();
    }

    annotate() {
      const text = this.getAttribute('note');
      if (!text) { this.note?.remove(); this.space?.remove(); this.note = this.space = null; return; }
      if (!this.note) {
        // its own element so the margin layout can close it up, leaving the punctuation on the words
        this.space = document.createElement('span');
        this.space.className = 'margin-mark__gap';
        this.space.textContent = ' ';
        this.note = document.createElement('span');
        this.note.className = 'margin-mark__note';
        this.append(this.space, this.note);
      }
      this.note.textContent = text;
    }

    render() {
      const kind = this.getAttribute('kind') || 'underline';
      if (!KINDS.includes(kind)) throw new RangeError(`<margin-mark> kind="${kind}" is not one of ${KINDS.join(', ')}`);
      // the svg sits wherever it falls in the line; drawing relative to it needs no positioned ancestor
      const origin = this.pen.getBoundingClientRect();
      // the svg is 1px square, so its rect is also the scale of any transformed ancestor
      const kx = origin.width || 1, ky = origin.height || 1;
      const box = (r) => ({ x: (r.left - origin.left) / kx, y: (r.top - origin.top) / ky, w: r.width / kx, h: r.height / ky });
      const rects = [...this.mark.getClientRects()].filter((r) => r.width > 1).map(box);
      const seed = this.getAttribute('seed') ?? this.mark.textContent;
      const ds = !rects.length ? []
        : kind === 'arrow' ? [arrow(rects[0], this.note && box(this.note.getBoundingClientRect()), { seed })]
          : rects.map((r, i) => shapes[kind](r, { seed: `${seed}/${i}` }, i === 0, i === rects.length - 1)).filter(Boolean);
      const key = ds.join('|');
      if (key === this.drawn) return;
      this.pen.toggleAttribute('data-draw', this.drawn === undefined && this.hasAttribute('draw'));
      this.drawn = key;
      this.pen.replaceChildren(...ds.map((d) => {
        const path = document.createElementNS(SVG, 'path');
        path.setAttribute('d', d);
        path.setAttribute('pathLength', '1');
        return path;
      }));
    }
  }
  customElements.define('margin-mark', MarginMark);
})();
