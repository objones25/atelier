/* <inter-lock [no-line]>
     <button type="submit" aria-disabled="true">Publish</button>
     <p data-interlock-reason>Held by <a href="#licence">the cover photo licence</a>.</p>
   </inter-lock>
   The button is held while it has aria-disabled="true": pressing it does nothing but show what holds it.
   The blockers are the #links in the reason. el.release() -> Promise plays the clearing and makes the button live.
   interlock.route(from, targets, obstacles, bounds, unit) -> { points: [[x, y]], target } | null */
(function (g) {
  /* design values, at the default --dur-2 of 240ms; a theme's own --dur-2 scales them */
  const NUDGE_PX = 3, OUT_MS = 60, HOLD_MS = 100, BACK_MS = 90, LINE_MS = 220, OPEN_MS = 160, FADE_MS = 200;
  const NUDGE_MS = OUT_MS + HOLD_MS + BACK_MS;
  const DUR_2_MS = 240, SAY_DELAY_MS = 50;
  const TEXT_NODES_MAX = 5000, ELEMENTS_MAX = 1000;
  const STUB_PX = 10, TURN_COST_PX = 24, GUTTER_PX = 8, CLEAR_PX = 3, RING_PX = 5, GAP_PX = 6, GLYPH_W = 16, GLYPH_H = 18;
  const SVG = 'http://www.w3.org/2000/svg';

  /* the four ways off a box: the middle of each side, and a point one stub further out */
  const sides = (r, stub) => {
    const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
    return [[[x, r.top], [x, r.top - stub]], [[x, r.bottom], [x, r.bottom + stub]], [[r.left, y], [r.left - stub, y]], [[r.right, y], [r.right + stub, y]]];
  };
  const crosses = ([ax, ay], [bx, by], r) =>
    Math.max(ax, bx) > r.left && Math.min(ax, bx) < r.right && Math.max(ay, by) > r.top && Math.min(ay, by) < r.bottom;

  /* the cheapest path of horizontal and vertical legs from one box to any target that crosses no obstacle */
  function route(from, targets, obstacles, bounds, unit = 1) {
    const stub = STUB_PX * unit, gutter = GUTTER_PX * unit;
    let best = null;
    targets.forEach((to, target) => {
      const walls = [from, to, ...obstacles];
      const lanes = (lo, hi, min, max) => [(from[hi] + to[lo]) / 2, (to[hi] + from[lo]) / 2, from[lo] - stub, from[hi] + stub, to[lo] - stub, to[hi] + stub, min + gutter, max - gutter];
      const xs = lanes('left', 'right', bounds.left, bounds.right), ys = lanes('top', 'bottom', bounds.top, bounds.bottom);
      for (const [a, a1] of sides(from, stub)) for (const [b, b1] of sides(to, stub)) {
        const ways = [[[a1[0], b1[1]]], [[b1[0], a1[1]]], ...xs.map((x) => [[x, a1[1]], [x, b1[1]]]), ...ys.map((y) => [[a1[0], y], [b1[0], y]])];
        for (const way of ways) {
          const path = [a, a1, ...way, b1, b];
          if (path.some(([x, y]) => x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom)) continue;
          if (path.some((p, i) => i && walls.some((r) => crosses(path[i - 1], p, r)))) continue;
          const points = [];
          for (const p of path) {
            const [q, o] = [points.at(-1), points.at(-2)];
            if (q && q[0] === p[0] && q[1] === p[1]) continue;
            if (o && ((o[0] === q[0] && q[0] === p[0]) || (o[1] === q[1] && q[1] === p[1]))) points.pop();
            points.push(p);
          }
          const cost = points.reduce((sum, p, i) => (i ? sum + Math.abs(p[0] - points[i - 1][0]) + Math.abs(p[1] - points[i - 1][1]) : 0), 0) + TURN_COST_PX * unit * (points.length - 2);
          if (!best || cost < best.cost) best = { points, target, cost };
        }
      }
    });
    return best && { points: best.points, target: best.target };
  }

  g.interlock = { route };
  if (!g.customElements) return;

  const grow = (r, by) => ({ left: r.left - by, top: r.top - by, right: r.right + by, bottom: r.bottom + by });
  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const within = (r, box) => r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
  const viewport = () => ({ left: 0, top: 0, right: document.documentElement.clientWidth, bottom: document.documentElement.clientHeight });

  /* wholly on screen, and not scrolled out of any box that clips it */
  function inSight(el) {
    if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || !within(r, viewport())) return false;
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      if (getComputedStyle(p).overflow !== 'visible' && !within(r, p.getBoundingClientRect())) return false;
    }
    return true;
  }

  /* what a line may not run over: every line of text, control and picture on screen. null when the page is too big to say */
  function obstacles(skip, unit) {
    const found = [], view = viewport(), pad = CLEAR_PX * unit;
    const add = (r) => r.width > 1 && r.height > 1 && overlaps(r, view) && found.push(grow(r, pad));
    const skipped = (node) => skip.some((el) => el.contains(node));
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const blocks = new Map(); // one box per paragraph, so no line threads between its lines
    for (let node, n = 0; (node = texts.nextNode());) {
      if (++n > TEXT_NODES_MAX) return null;
      let block = node.parentElement;
      if (!node.data.trim() || skipped(node) || !block.checkVisibility({ visibilityProperty: true })) continue;
      while (block !== document.body && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width <= 1 || r.height <= 1) continue; // visually hidden text
        const was = blocks.get(block) ?? r;
        blocks.set(block, { left: Math.min(was.left, r.left), top: Math.min(was.top, r.top), right: Math.max(was.right, r.right), bottom: Math.max(was.bottom, r.bottom) });
      }
    }
    for (const r of blocks.values()) add({ ...r, width: r.right - r.left, height: r.bottom - r.top });
    const things = document.body.querySelectorAll('button, input, select, textarea, img, video, canvas, svg');
    if (things.length > ELEMENTS_MAX) return null;
    for (const el of things) if (!skipped(el) && el.checkVisibility({ visibilityProperty: true })) add(el.getBoundingClientRect());
    return found;
  }

  /* where a lock can sit around a blocker, best first */
  function seats(r, unit) {
    const w = GLYPH_W * unit, h = GLYPH_H * unit, gap = GAP_PX * unit, mid = (r.top + r.bottom - h) / 2;
    return [[r.right + gap, mid], [r.left - gap - w, mid], [r.right - w, r.top - gap - h], [r.right - w, r.bottom + gap], [r.left, r.top - gap - h], [r.left, r.bottom + gap]]
      .map(([left, top]) => ({ left, top, right: left + w, bottom: top + h }));
  }

  const make = (tag, attrs) => {
    const node = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
  };
  const glyph = () => {
    const lock = make('g', { class: 'interlock__glyph' });
    lock.append(
      make('rect', { class: 'interlock__backing', x: 0, y: 0, width: GLYPH_W, height: GLYPH_H }),
      make('rect', { x: 2, y: 8, width: 12, height: 9 }),
      make('path', { class: 'interlock__shackle', d: 'M5 8V5a3 3 0 0 1 6 0v3' }),
    );
    return lock;
  };

  let uid = 0;
  class InterLock extends HTMLElement {
    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      this.disconnectedCallback();
      this.reason = this.querySelector('[data-interlock-reason]');
      this.control = [...this.querySelectorAll('button, input[type="submit"], input[type="button"]')].find((el) => !this.reason?.contains(el));
      if (!this.control || !this.reason) throw new TypeError('<inter-lock> needs a <button> and an element with data-interlock-reason');
      this.reason.id ||= `interlock-reason-${++uid}`;
      const described = this.control.getAttribute('aria-describedby')?.split(/\s+/) ?? [];
      if (!described.includes(this.reason.id)) this.control.setAttribute('aria-describedby', [...described, this.reason.id].join(' '));
      if (!this.wire) {
        // the line leaves its little box on purpose
        this.wire = make('svg', { class: 'interlock__wire', 'aria-hidden': 'true', focusable: 'false', 'data-qa-overflow': '' });
        this.line = make('path', { class: 'interlock__line', pathLength: 1 });
        this.wire.append(this.line);
        this.status = Object.assign(document.createElement('span'), { className: 'interlock__status' });
        this.status.setAttribute('role', 'status'); // in the page before its text changes
      }
      this.wire.style.display = 'none';
      this.append(this.wire, this.status);
      this.anims = [];

      this.life = new AbortController();
      // capture, on the ancestor: runs before the button's own listeners, and Enter in a field arrives here as a click too
      this.addEventListener('click', (e) => this.onClick(e), { capture: true, signal: this.life.signal });
      this.watch = new MutationObserver((records) => {
        if (records.some((r) => r.target === this.control && r.attributeName === 'aria-disabled') && !this.held) this.unmark();
        else if (this.marks && records.some((r) => this.reason.contains(r.target) && r.attributeName !== 'aria-disabled')) { this.unmark(); if (this.held) this.mark(0); }
      });
      this.watch.observe(this.control, { attributeFilter: ['aria-disabled'] });
      this.watch.observe(this.reason, { childList: true, subtree: true, characterData: true });
      this.blockers(); // a link to nothing should fail on load, not on the first press
    }

    disconnectedCallback() {
      this.unmark();
      this.life?.abort();
      this.watch?.disconnect();
      clearTimeout(this.saying);
    }

    get held() { return this.control.getAttribute('aria-disabled') === 'true'; }

    /* what multiplies the design durations: 0 is no motion */
    get pace() {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
      const raw = getComputedStyle(this).getPropertyValue('--dur-2');
      const ms = parseFloat(raw) * (/ms\s*$/.test(raw) ? 1 : 1000);
      return Number.isFinite(ms) ? ms / DUR_2_MS : 1;
    }

    blockers() {
      const root = this.getRootNode();
      return [...this.reason.querySelectorAll('a[href^="#"]')].map((link) => {
        const id = decodeURIComponent(link.getAttribute('href').slice(1));
        const target = root.getElementById(id);
        if (!target) throw new Error(`interlock: no element with id "${id}" (linked from the reason)`);
        return target;
      });
    }

    onClick(e) {
      if (!this.held) return;
      if (this.control.contains(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.press();
      } else if (e.target.closest('a[href^="#"]') && this.reason.contains(e.target) && !this.marks) this.mark(0); // the link travels; the mark is waiting
    }

    press() {
      if (this.releasing || this.anims.some((a) => a.playState === 'running')) return;
      const pace = this.pace, n = this.blockers().length;
      this.status.textContent = '';
      clearTimeout(this.saying);
      const words = this.reason.textContent.replace(/\s+/g, ' ').trim();
      this.saying = setTimeout(() => { this.status.textContent = n > 1 ? `${n} things are holding this. ${words}` : words; }, SAY_DELAY_MS);
      this.anims = [];
      if (pace) {
        const easing = getComputedStyle(this).getPropertyValue('--ease-out').trim() || 'ease-out';
        const down = `0px ${NUDGE_PX}px`;
        this.anims.push(this.control.animate(
          [{ translate: '0px 0px', easing }, { translate: down, offset: OUT_MS / NUDGE_MS }, { translate: down, offset: (OUT_MS + HOLD_MS) / NUDGE_MS, easing }, { translate: '0px 0px' }],
          { duration: NUDGE_MS * pace }));
      }
      if (!this.marks) this.mark(pace);
    }

    /* marks the blockers; pace 0 puts everything there at once */
    mark(pace) {
      const marks = this.blockers();
      if (!marks.length) return;
      this.marks = marks;
      for (const el of marks) el.setAttribute('data-interlock-held', '');
      this.shown = new AbortController();
      const signal = this.shown.signal;
      const later = () => { this.raf ||= requestAnimationFrame(() => { this.raf = 0; this.draw(); }); };
      document.addEventListener('scroll', later, { capture: true, passive: true, signal });
      addEventListener('resize', later, { signal });
      this.sizes = new ResizeObserver(later);
      for (const el of [document.body, this, ...marks]) this.sizes.observe(el);
      this.shifts = new MutationObserver((records) => records.some((r) => !this.contains(r.target)) && later());
      this.shifts.observe(document.body, { subtree: true, childList: true, attributeFilter: ['style', 'class', 'hidden', 'open', 'data-theme'] });
      /* focus or a click somewhere else lifts the mark; capture, so it goes before another lock marks the same blocker.
         Not focusout: following the link drops focus on the body, and that is not leaving */
      const leave = (e) => { if (![this, ...marks].some((el) => e.composedPath().includes(el))) this.unmark(); };
      document.addEventListener('focusin', leave, { capture: true, signal });
      document.addEventListener('click', leave, { capture: true, signal });
      this.draw();
      if (!pace) return;

      const lined = this.line.hasAttribute('d');
      const arrive_ms = (NUDGE_MS + (lined ? LINE_MS : 0)) * pace;
      const unseen = (el, frame) => this.anims.push(el.animate([frame, frame], { duration: arrive_ms }));
      if (lined) {
        const easing = getComputedStyle(this).getPropertyValue('--ease-out').trim() || 'ease-out';
        this.anims.push(this.line.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: LINE_MS * pace, delay: NUDGE_MS * pace, easing, fill: 'backwards' }));
      }
      for (const lock of this.wire.querySelectorAll('.interlock__glyph')) unseen(lock, { opacity: 0 });
      for (const el of marks) unseen(el, { outlineColor: 'transparent' });
    }

    draw() {
      this.wire.style.display = '';
      const at = this.wire.getBoundingClientRect();
      const unit = at.width / 10; // the wire is 10px wide, so this is the scale of every ancestor
      const locks = [...this.wire.querySelectorAll('.interlock__glyph')];
      while (locks.length < this.marks.length) locks.push(this.wire.appendChild(glyph()));
      this.line.removeAttribute('d');
      const local = ([x, y]) => `${((x - at.left) / unit).toFixed(2)} ${((y - at.top) / unit).toFixed(2)}`;
      const seen = this.marks.map((el) => el.isConnected && inSight(el));
      const walls = seen.includes(true) ? obstacles([this.wire, this.status, this.control], unit) : null;
      const boxes = this.marks.map((el) => el.getBoundingClientRect());
      const first = seen.indexOf(true);
      const control = this.control.getBoundingClientRect(), placed = [];
      const free = (i) => {
        const taken = [...(walls ?? []), ...boxes.filter((_, k) => seen[k]), ...placed, control];
        return seats(boxes[i], unit).filter((s) => within(s, viewport()) && !taken.some((r) => overlaps(s, r)));
      };
      const sit = (i, seat) => {
        seat ??= { left: boxes[i].right - (GLYPH_W * unit) / 2, top: boxes[i].top - (GLYPH_H * unit) / 2 };
        placed.push({ ...seat, right: seat.left + GLYPH_W * unit, bottom: seat.top + GLYPH_H * unit });
        locks[i].setAttribute('transform', `translate(${local([seat.left, seat.top])})`);
      };
      this.marks.forEach((_, i) => { locks[i].style.visibility = seen[i] ? '' : 'hidden'; });
      // the other locks sit first, so the line can go round them
      this.marks.forEach((_, i) => { if (seen[i] && i !== first) sit(i, free(i)[0]); });
      if (first < 0) return;
      const open = free(first);
      let seat = open[0];
      if (walls && !this.hasAttribute('no-line')) {
        const rings = boxes.filter((_, k) => seen[k]).map((r) => grow(r, RING_PX * unit));
        const solid = [...walls, ...rings];
        let found = route(control, open, [...solid, ...placed.map((r) => grow(r, CLEAR_PX * unit))], viewport(), unit);
        if (!found && placed.length) {
          // no way past the other locks (a narrow screen): the line goes first and they move out of its way
          placed.length = 0;
          const wide = seats(boxes[first], unit).filter((s) => within(s, viewport()) && ![...solid, control].some((r) => overlaps(s, r)));
          found = route(control, wide, solid, viewport(), unit);
          const legs = found?.points.slice(1).map((p, k) => [found.points[k], p]) ?? [];
          const taken = found ? [wide[found.target]] : [];
          this.marks.forEach((_, i) => {
            if (!seen[i] || i === first) return;
            const spot = free(i).find((s) => !taken.some((r) => overlaps(s, r)) && !legs.some(([p, q]) => crosses(p, q, grow(s, CLEAR_PX * unit))));
            sit(i, spot);
          });
          if (found) { open.length = 0; open.push(...wide); }
        }
        if (found) {
          seat = open[found.target];
          this.line.setAttribute('d', `M${found.points.map(local).join('L')}`);
        }
      }
      sit(first, seat);
    }

    unmark() {
      if (!this.marks) return;
      this.shown.abort();
      this.sizes.disconnect();
      this.shifts.disconnect();
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      for (const a of this.anims) a.cancel();
      this.anims = [];
      for (const el of this.marks) el.removeAttribute('data-interlock-held');
      this.marks = null;
      for (const lock of this.wire.querySelectorAll('.interlock__glyph')) lock.remove();
      this.line.removeAttribute('d');
      this.wire.style.display = 'none';
    }

    /* the block has cleared: the shackle opens, line and lock fade, then the button is live */
    release() {
      this.releasing ??= this.clear().finally(() => { this.releasing = null; });
      return this.releasing;
    }

    async clear() {
      const pace = this.pace;
      if (this.marks && pace) {
        for (const a of this.anims) a.cancel();
        const fade = { duration: FADE_MS * pace, delay: OPEN_MS * pace, fill: 'forwards' };
        this.anims = [
          ...[...this.wire.querySelectorAll('.interlock__shackle')].map((el) => el.animate({ translate: ['0px 0px', '0px -3px'] }, { duration: OPEN_MS * pace, fill: 'forwards' })),
          this.wire.animate({ opacity: [1, 0] }, fade),
          ...this.marks.map((el) => el.animate({ outlineColor: [getComputedStyle(el).outlineColor, 'transparent'] }, fade)),
        ];
        // a cancel (focus left, the element went) rejects these; the release still stands
        await Promise.allSettled(this.anims.map((a) => a.finished));
      }
      this.unmark();
      this.control.removeAttribute('aria-disabled');
    }
  }
  customElements.define('inter-lock', InterLock);
})(globalThis);
