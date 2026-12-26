/* <elevation-plate bays="5" floors="2" seed="1" label="12 Sample Row" unbuilt></elevation-plate>
   One building's front, drawn line by line from the split rules in ../../assets/facade.js (load it first).
   The drawing is made at the size it is shown, so line weights stay true. unbuilt draws the plot and a dashed envelope.
   el.describe() -> the plate in words. */
(function (g) {
  if (!g.customElements) return;
  const { facade, path } = g.structuresFacade;
  const SVG = 'http://www.w3.org/2000/svg';
  // the lettered parts, named for the style the seed picked
  const parts = (style) => [
    ['parapet', { balustrade: 'Balustrade', panels: 'Panelled parapet', mansard: 'Mansard roof' }[style.roof]],
    ['cornice', { dentil: 'Cornice with dentils', bracket: 'Cornice on brackets', moulded: 'Cornice, plain mouldings' }[style.cornice]],
    ['pediment', { pediment: 'Pediments', hood: 'Window hoods', arch: 'Arched heads' }[style.head]],
    ['window', { six: 'Sash windows', casement: 'Casement windows', small: 'Small-pane sashes' }[style.sash]],
    ['balcony', 'Balcony'], ['mezzanine', 'Mezzanine'],
    ['quoin', { quoin: 'Quoins', pilaster: 'Pilasters' }[style.corner]],
    ['door', 'Door'],
  ];
  const BASE_WORDS = { arcade: 'A rusticated arcade', shops: 'Shopfronts', square: 'A plain ground floor' };
  const WALL_WORDS = { stucco: '', brick: ' in brick', banded: ' in banded stone' };
  const SCALE_M = 5, SIDE_M = 1.4, KEY_PX = 26, PX_PER_M_MAX = 30, LABEL_GAP_PX = 17;
  const node = (tag, attrs, parent) => {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent?.append(el);
    return el;
  };
  const html = (tag, props, parent) => { const el = Object.assign(document.createElement(tag), props); parent?.append(el); return el; };

  class ElevationPlate extends HTMLElement {
    static observedAttributes = ['bays', 'floors', 'seed', 'label', 'unbuilt'];

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.sheet) this.build();
      this.ro = new ResizeObserver(() => { if (this.clientWidth !== this.width_px) this.render(); });
      this.ro.observe(this);
      this.io = new IntersectionObserver((e) => { if (e.at(-1).isIntersecting) { this.setAttribute('data-seen', ''); this.io.disconnect(); } });
      this.io.observe(this);
      this.render();
    }

    disconnectedCallback() { this.ro?.disconnect(); this.io?.disconnect(); }

    attributeChangedCallback() { if (this.sheet) { this.stale = true; this.render(); } }

    build() {
      const figure = html('figure', { className: 'elevation-plate__figure' });
      this.sheet = node('svg', { class: 'elevation-plate__sheet', role: 'img' }, figure);
      const caption = html('figcaption', { className: 'elevation-plate__caption' }, figure);
      this.name = html('span', { className: 'elevation-plate__name' }, caption);
      this.bar = html('span', { className: 'elevation-plate__scale', textContent: `${SCALE_M}\u00a0m` }, caption);
      this.key = html('ul', { className: 'elevation-plate__key' });
      this.append(figure, this.key);
      this.sheet.addEventListener('pointerover', (e) => this.light(e.target.dataset?.part));
      this.sheet.addEventListener('pointerleave', () => this.light());
    }

    get spec() {
      const n = (name, fallback) => (this.hasAttribute(name) ? Number(this.getAttribute(name)) : fallback);
      return { bays: n('bays', 5), floors: n('floors', 2), seed: n('seed', 1) };
    }

    describe() {
      const { bays, floors } = this.spec;
      const name = this.getAttribute('label') || 'This address';
      if (this.hasAttribute('unbuilt')) return `${name}: not built. An empty plot with a dashed outline ${bays} bays wide.`;
      const { style } = facade(this.spec);
      const names = Object.fromEntries(parts(style));
      return `${name}: front elevation, ${bays} bays wide. ${BASE_WORDS[style.base]} with an arched door, a tall first floor with a balcony, a mezzanine and ${floors} upper floor${floors === 1 ? '' : 's'}${WALL_WORDS[style.wall]}. ${names.pediment}, ${names.quoin.toLowerCase()} at the corners, ${names.cornice.toLowerCase()}, ${names.parapet.toLowerCase()} on top.`;
    }

    light(part) {
      for (const el of this.querySelectorAll('[data-part], [data-key]')) el.toggleAttribute('data-active', !!part && (el.dataset.part ?? el.dataset.key) === part);
    }

    render() {
      this.width_px = this.clientWidth;
      const W = this.sheet.parentElement.clientWidth;
      if (!W) return;
      const f = facade(this.spec), unbuilt = this.hasAttribute('unbuilt'), lettered = parts(f.style);
      const room = W - (unbuilt ? 0 : KEY_PX);
      const s = Math.min(PX_PER_M_MAX, room / (f.width + SIDE_M * 2)), H = Math.ceil((f.height + 0.8) * s);
      const X = (x) => (room - (f.width + SIDE_M * 2) * s) / 2 + (x + SIDE_M) * s, Y = (y) => H - (y + 0.4) * s;
      this.sheet.replaceChildren();
      this.sheet.setAttribute('viewBox', `0 0 ${W} ${H}`);
      this.sheet.setAttribute('height', H);
      this.sheet.setAttribute('aria-label', this.describe());
      this.sheet.classList.toggle('elevation-plate__sheet--draw', !this.drawn || !!this.stale);
      this.drawn = true;
      this.stale = false;
      this.name.textContent = this.getAttribute('label') || '';
      this.bar.style.width = `${(SCALE_M * s).toFixed(1)}px`;
      this.key.replaceChildren();
      this.key.hidden = this.bar.hidden = unbuilt;

      // neighbouring marks that share a style become one path, in drawing order
      let run = [];
      const flush = () => {
        if (!run.length) return;
        const m = run[0], part = m.of ?? m.part;
        node('path', { class: `elevation-plate__line elevation-plate__line--${m.weight}${m.closed ? ' elevation-plate__line--closed' : ''}`, d: path(run, X, Y), pathLength: 1, style: `--_stage:${m.stage}`, ...(lettered.some(([p]) => p === part) && { 'data-part': part }) }, this.sheet);
        run = [];
      };
      const marks = unbuilt ? f.marks.filter((m) => m.part === 'ground') : f.marks;
      for (const m of marks) {
        const a = run[0];
        if (a && (a.stage !== m.stage || a.weight !== m.weight || !!a.closed !== !!m.closed || (a.of ?? a.part) !== (m.of ?? m.part))) flush();
        run.push(m);
      }
      flush();
      if (unbuilt) {
        node('rect', { class: 'elevation-plate__envelope', x: X(0), y: Y(f.height), width: f.width * s, height: f.height * s }, this.sheet);
        node('text', { class: 'elevation-plate__unbuilt', x: X(f.width / 2), y: Y(f.height / 2), 'text-anchor': 'middle' }, this.sheet).textContent = 'Not built';
        return;
      }

      // lettered parts: a leader from each to the margin, the letter explained in the key
      const found = lettered.map(([part, label]) => {
        const pts = f.marks.filter((m) => m.part === part).flatMap((m) => m.pts);
        const right = Math.max(...pts.map((p) => p[0]));
        const ys = f.marks.filter((m) => m.part === part && m.pts.some((p) => p[0] > right - 0.01)).flatMap((m) => m.pts.map((p) => p[1]));
        // the door is in the middle, so its leader leaves from the plinth; the corners are lettered near their top
        if (part === 'quoin') return { part, label, x: right, y: Math.max(...ys) - 1 };
        if (part === 'door') return { part, label, x: right, y: 0.22 }; // under the shop sills
        // the balcony's runs out along its own slab, between the arches below and the sills above, and turns past the wall
        if (part === 'balcony') return { part, label, x: right, y: Math.min(...ys) + 0.07, out: f.width + 0.3 };
        const slope = part === 'parapet' && f.style.roof === 'mansard' ? 0.3 : 0;
        return { part, label, x: right - slope, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
      }).sort((a, b) => b.y - a.y);
      let last = -LABEL_GAP_PX;
      found.forEach((p, i) => {
        const letter = String.fromCharCode(65 + i);
        const at = Math.max(Y(p.y), last + LABEL_GAP_PX, LABEL_GAP_PX / 2);
        last = at;
        const g = node('g', { class: 'elevation-plate__lead', 'data-part': p.part }, this.sheet);
        const elbow = p.out ? `L${X(p.out).toFixed(1)} ${Y(p.y).toFixed(1)}` : '';
        node('path', { d: `M${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}${elbow}L${(W - 20).toFixed(1)} ${at.toFixed(1)}` }, g);
        node('text', { x: W - 12, y: at, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g).textContent = letter;
        const button = html('button', { type: 'button' }, html('li', {}, this.key));
        button.dataset.key = p.part;
        html('b', { textContent: letter }, button);
        button.append(` ${p.label}`);
        for (const type of ['pointerenter', 'focus']) button.addEventListener(type, () => this.light(p.part));
        for (const type of ['pointerleave', 'blur']) button.addEventListener(type, () => this.light());
      });
    }
  }
  customElements.define('elevation-plate', ElevationPlate);
})(globalThis);
