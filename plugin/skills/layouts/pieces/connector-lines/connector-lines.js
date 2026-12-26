/* <connector-lines links="a>b b>c" draw> ...your own elements with ids... </connector-lines>
   Right-angle arrows between them, routed round every box, redrawn when the layout changes.
   A visually hidden list says what connects to what; write your own <ul class="connector-lines__list">
   inside and it is used instead, and shows as text when there is no script.
   connectorLines.route(from, to, obstacles, bounds, {margin, used}) -> [[x,y], ...] or null */
(function (g) {
  const LINKS_MAX = 100, BOXES_MAX = 100;
  const MARGIN = 16, BEND_COST = 24, OFF_CENTRE = 1.02, SHARE_COST = 3, PORT_CLASH_COST = 400;
  const ARROW = 6;

  const parse = (text) => {
    const links = text.trim().split(/\s+/).filter(Boolean).map((token) => {
      const [from, to, ...rest] = token.split('>');
      if (!from || !to || rest.length || from === to) throw new TypeError(`connector-lines: "${token}" is not "from>to"`);
      return [from, to];
    });
    if (links.length > LINKS_MAX) throw new RangeError(`connector-lines: over ${LINKS_MAX} links`);
    return links;
  };

  const crosses = (p, q, b, pad) => Math.max(p[0], q[0]) > b.x - pad + 0.01 && Math.min(p[0], q[0]) < b.x + b.w + pad - 0.01
    && Math.max(p[1], q[1]) > b.y - pad + 0.01 && Math.min(p[1], q[1]) < b.y + b.h + pad - 0.01;

  /* side midpoints, each with the point one margin out; dir: 0 right, 1 down, 2 left, 3 up */
  const ports = (b, m) => {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    return [[[b.x + b.w, cy], [b.x + b.w + m, cy]], [[cx, b.y + b.h], [cx, b.y + b.h + m]], [[b.x, cy], [b.x - m, cy]], [[cx, b.y], [cx, b.y - m]]]
      .map(([port, stub], dir) => ({ port, stub, dir }));
  };

  function push(heap, item) {
    let i = heap.push(item) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
    heap[i] = item;
  }
  function pop(heap) {
    const top = heap[0], last = heap.pop();
    if (!heap.length) return top;
    let i = 0;
    for (let c = 1; c < heap.length; i = c, c = 2 * c + 1) {
      if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
      if (heap[c][0] >= last[0]) break;
      heap[i] = heap[c];
    }
    heap[i] = last;
    return top;
  }

  /* shortest path with few bends on a grid made of the channels between boxes */
  function search(from, to, boxes, bounds, margin, used, ids) {
    const pad = margin / 2;
    const open = (end) => ports(end, margin).filter(({ port, stub }) => stub[0] >= 0 && stub[1] >= 0 && stub[0] <= bounds.w && stub[1] <= bounds.h
      && !boxes.some((b) => b !== end && crosses(port, stub, b, 0)));
    const starts = open(from), goals = open(to);
    const axis = (k, size, max) => {
      const edges = [...new Set([0, max, ...boxes.flatMap((b) => [b[k], b[k] + b[size]])])].sort((a, b) => a - b);
      const centres = new Set(edges.slice(1).map((e, i) => (e + edges[i]) / 2));
      const all = [...centres, ...boxes.flatMap((b) => [b[k] - margin, b[k] + b[size] + margin]), ...[...starts, ...goals].map((p) => p.stub[k === 'x' ? 0 : 1])];
      return { at: [...new Set(all.filter((v) => v >= 0 && v <= max))].sort((a, b) => a - b), centres };
    };
    const X = axis('x', 'w', bounds.w), Y = axis('y', 'h', bounds.h);
    const W = X.at.length, H = Y.at.length;
    const node = ([x, y]) => Y.at.indexOf(y) * W + X.at.indexOf(x);
    const where = (n) => [X.at[n % W], Y.at[(n / W) | 0]];
    const clash = (port, way) => (used.ports.has(`${port}`) && used.ports.get(`${port}`) !== way ? PORT_CLASH_COST : 0);
    const heap = [], best = new Float64Array(W * H * 4).fill(Infinity), back = new Map();
    for (const s of starts) {
      const state = node(s.stub) * 4 + s.dir;
      best[state] = margin + clash(s.port, 'out');
      back.set(state, { start: s });
      push(heap, [best[state], state]);
    }
    const ends = new Map();
    for (const goal of goals) ends.set(node(goal.stub), goal);
    let done = null;
    while (heap.length) {
      const [cost, state] = pop(heap);
      if (done && cost >= done.cost) break;
      if (cost > best[state]) continue;
      const n = state >> 2, dir = state & 3, goal = ends.get(n);
      if (goal) {
        const inward = (goal.dir + 2) % 4;
        if (dir !== goal.dir) {
          const total = cost + margin + (dir === inward ? 0 : BEND_COST) + clash(goal.port, 'in');
          if (!done || total < done.cost) done = { cost: total, state, goal };
        }
      }
      const p = where(n);
      for (let d = 0; d < 4; d++) {
        if (d === (dir + 2) % 4) continue;
        const i = (n % W) + [1, 0, -1, 0][d], j = ((n / W) | 0) + [0, 1, 0, -1][d];
        if (i < 0 || j < 0 || i >= W || j >= H) continue;
        const q = [X.at[i], Y.at[j]];
        if (boxes.some((b) => crosses(p, q, b, pad))) continue;
        const centred = d % 2 ? X.centres.has(p[0]) : Y.centres.has(p[1]);
        const shared = used.runs.get(`${[p, q].sort()}`);
        const length = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
        const step = length * (centred ? 1 : OFF_CENTRE) * (shared && shared[0] !== ids[0] && shared[1] !== ids[1] ? SHARE_COST : 1) + (d === dir ? 0 : BEND_COST);
        const next = (j * W + i) * 4 + d;
        if (cost + step < best[next]) {
          best[next] = cost + step;
          back.set(next, { prev: state });
          push(heap, [cost + step, next]);
        }
      }
    }
    if (!done) return null;
    const points = [done.goal.port, done.goal.stub];
    let state = done.state;
    for (let i = 0; i < W * H * 4 && back.get(state).prev !== undefined; i++) {
      state = back.get(state).prev;
      points.push(where(state >> 2));
    }
    const start = back.get(state).start;
    points.push(start.port);
    points.reverse();
    for (let i = 1; i < points.length; i++) used.runs.set(`${[points[i - 1], points[i]].sort()}`, ids);
    used.ports.set(`${start.port}`, 'out');
    used.ports.set(`${done.goal.port}`, 'in');
    // drop points in the middle of a straight run
    return points.filter((p, i) => {
      const a = points[i - 1], b = points[i + 1];
      return !a || !b || !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1]));
    });
  }

  function route(from, to, obstacles, bounds, { margin = MARGIN, used = { runs: new Map(), ports: new Map() }, ids = [from, to] } = {}) {
    const gap = Math.max(to.x - from.x - from.w, from.x - to.x - to.w, to.y - from.y - from.h, from.y - to.y - to.h);
    if (gap <= 0) return null;
    if (obstacles.length > BOXES_MAX) throw new RangeError(`connector-lines: over ${BOXES_MAX} boxes`);
    const m = Math.min(margin, gap / 2);
    return search(from, to, obstacles, bounds, m, used, ids) ?? search(from, to, obstacles, bounds, Math.min(2, m), used, ids);
  }

  g.connectorLines = { route, parse };
  if (!g.customElements) return;

  const SVG = 'http://www.w3.org/2000/svg';
  const f = (n) => Math.round(n * 10) / 10;

  function rounded(points, radius) {
    let d = `M${points[0].map(f)}`;
    for (let i = 1; i < points.length - 1; i++) {
      const [a, p, b] = [points[i - 1], points[i], points[i + 1]];
      const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const r = Math.min(radius, la / 2, lb / 2);
      const toward = (q, len) => [f(p[0] + ((q[0] - p[0]) * r) / len), f(p[1] + ((q[1] - p[1]) * r) / len)];
      d += `L${toward(a, la)}Q${p.map(f)} ${toward(b, lb)}`;
    }
    return `${d}L${points.at(-1).map(f)}`;
  }

  /* an open chevron in the same pen as the line */
  function head(points) {
    const [a, b] = points.slice(-2);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const wing = (side) => [f(b[0] - ARROW * ux - side * ARROW * 0.7 * uy), f(b[1] - ARROW * uy + side * ARROW * 0.7 * ux)];
    return `M${wing(1)}L${b.map(f)}L${wing(-1)}`;
  }

  const label = (el) => el.dataset.label || el.getAttribute('aria-label')
    || (el.querySelector('h1, h2, h3, h4, h5, h6, strong') ?? el).textContent.trim().replace(/\s+/g, ' ').slice(0, 60) || el.id;

  class ConnectorLines extends HTMLElement {
    static observedAttributes = ['links'];

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.svg) {
        this.svg = document.createElementNS(SVG, 'svg');
        this.svg.setAttribute('class', 'connector-lines__svg');
        this.svg.setAttribute('aria-hidden', 'true');
        this.list = this.querySelector(':scope > .connector-lines__list');
        if (!this.list) {
          this.list = document.createElement('ul');
          this.list.className = 'connector-lines__list';
          this.generated = true;
          this.append(this.list);
        }
        this.prepend(this.svg);
      }
      this.abort = new AbortController();
      const signal = this.abort.signal;
      const later = () => { this.frame ||= requestAnimationFrame(() => { this.frame = 0; this.render(); }); };
      this.later = later;
      this.ro = new ResizeObserver(later);
      this.watched = null;
      this.mo = new MutationObserver((records) => {
        if (records.some((r) => !this.svg.contains(r.target) && !(this.generated && this.list.contains(r.target)))) later();
      });
      this.mo.observe(this, { subtree: true, childList: true, characterData: true, attributes: true });
      addEventListener('beforeprint', () => this.render(), { signal });
      matchMedia('print').addEventListener('change', later, { signal });
      document.fonts.addEventListener('loadingdone', later, { signal });
      addEventListener('load', later, { signal });
      this.render();
    }

    disconnectedCallback() {
      this.abort?.abort();
      this.ro?.disconnect();
      this.mo?.disconnect();
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }

    attributeChangedCallback() { this.later?.(); }

    render() {
      const links = parse(this.getAttribute('links') || '');
      const find = (id) => {
        const el = this.querySelector(`#${CSS.escape(id)}`);
        if (!el) throw new TypeError(`connector-lines: no element with id "${id}" inside`);
        return el;
      };
      const pairs = links.map(([a, b]) => [find(a), find(b)]);
      const linked = new Set(pairs.flat());
      const solid = new Set([...linked, ...this.querySelectorAll('[data-connector-obstacle]')]);
      // siblings of a linked element are boxes too, unless they only wrap other boxes
      for (const el of linked) {
        for (const s of el.parentElement.children) {
          if (s !== this.svg && s !== this.list && ![...linked].some((other) => s !== other && s.contains(other))) solid.add(s);
        }
      }
      // observing again fires the observer again, so only when the set of boxes changes
      const watched = [this, ...solid];
      if (watched.length !== this.watched?.length || watched.some((el, i) => el !== this.watched[i])) {
        this.watched = watched;
        this.ro.disconnect();
        watched.forEach((el) => this.ro.observe(el));
      }

      const host = this.getBoundingClientRect();
      const boxes = new Map();
      for (const el of solid) {
        const r = el.getBoundingClientRect();
        if (r.width && r.height) boxes.set(el, { x: r.left - host.left - this.clientLeft, y: r.top - host.top - this.clientTop, w: r.width, h: r.height });
      }
      const bounds = { w: this.clientWidth, h: this.clientHeight };
      const radius = parseFloat(getComputedStyle(this.svg).borderTopLeftRadius) || 0;
      const used = { runs: new Map(), ports: new Map() };
      const all = [...boxes.values()];
      const drawn = [];
      let unrouted = 0;
      for (const [a, b] of pairs) {
        if (!boxes.has(a) || !boxes.has(b)) continue;
        const points = route(boxes.get(a), boxes.get(b), all, bounds, { used, ids: [a, b] });
        if (points) drawn.push([rounded(points, radius), head(points)]);
        else unrouted++;
      }
      this.toggleAttribute('data-unrouted', unrouted > 0);
      if (unrouted && !this.warned) { this.warned = true; console.warn(`connector-lines: ${unrouted} link(s) have no clear route; add space between the boxes`); }

      if (this.generated) {
        const said = pairs.map(([a, b]) => `${label(a)} connects to ${label(b)}`);
        if (said.join('\n') !== this.said) {
          this.said = said.join('\n');
          this.list.replaceChildren(...said.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
        }
      }
      this.svg.setAttribute('width', bounds.w);
      this.svg.setAttribute('height', bounds.h);
      const key = JSON.stringify(drawn);
      if (key === this.drawn) return;
      // the drawing animation belongs to the first paint only
      this.svg.toggleAttribute('data-draw', this.drawn === undefined && this.hasAttribute('draw'));
      this.drawn = key;
      this.svg.replaceChildren(...drawn.flatMap((ds, i) => ds.map((d, k) => {
        const path = document.createElementNS(SVG, 'path');
        path.setAttribute('class', k ? 'connector-lines__head' : 'connector-lines__line');
        path.setAttribute('d', d);
        path.setAttribute('pathLength', '1');
        path.style.setProperty('--_i', i + k);
        return path;
      })));
    }
  }
  customElements.define('connector-lines', ConnectorLines);
})(globalThis);
