/* <draw-in speed="400" replay-button><svg>...</svg></draw-in>
   Draws the stroked shapes of the SVG once, when it comes into view: in DOM order, or grouped by data-step.
   Time follows length (speed in CSS px per second), the whole capped at --draw-in-total (4s).
   Filled shapes, text and dashed lines fade in at their data-step; without one they are simply there.
   The finished drawing is the SVG as written, so no script, print and reduced motion all show it. */
(function (g) {
  const PATHS_MAX = 200;
  const SAMPLES_MAX = 200;

  /* items: [{length, step}] -> [{delay_ms, duration_ms}]; steps play in ascending order, a step's shapes together */
  function schedule(items, { speed, gap_ms, total_ms_max }) {
    const steps = [...new Set(items.map((i) => i.step))].sort((a, b) => a - b);
    const plan = new Array(items.length);
    let clock = 0;
    for (const step of steps) {
      let longest = 0;
      items.forEach((item, i) => {
        if (item.step !== step) return;
        plan[i] = { delay_ms: clock, duration_ms: (item.length / speed) * 1000 };
        longest = Math.max(longest, plan[i].duration_ms);
      });
      clock += longest + gap_ms;
    }
    const k = Math.min(1, total_ms_max / (clock - gap_ms));
    return plan.map((p) => ({ delay_ms: p.delay_ms * k, duration_ms: p.duration_ms * k }));
  }
  g.drawIn = { schedule };
  if (!g.customElements) return;

  const ms = (value, fallback) => {
    const n = parseFloat(value);
    return Number.isFinite(n) ? n * (/[\d.]s\s*$/.test(value) && !/ms\s*$/.test(value) ? 1000 : 1) : fallback;
  };

  /* the dash is measured in screen px under non-scaling-stroke, which a stretched viewBox makes unequal to user units */
  function strokeLength(el, style) {
    const total = el.getTotalLength();
    if (style.vectorEffect !== 'non-scaling-stroke') return total;
    const m = el.getScreenCTM();
    let last, length = 0;
    for (let i = 0; i <= SAMPLES_MAX; i++) {
      const p = el.getPointAtLength((total * i) / SAMPLES_MAX).matrixTransform(m);
      if (last) length += Math.hypot(p.x - last.x, p.y - last.y);
      last = p;
    }
    return length;
  }

  class DrawIn extends HTMLElement {
    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      this.abort = new AbortController();
      const signal = this.abort.signal;
      this.still = matchMedia('(prefers-reduced-motion: reduce), print');
      this.still.addEventListener('change', () => this.still.matches && this.finish(), { signal });
      addEventListener('beforeprint', () => this.finish(), { signal });
      if (this.still.matches || this.played) return;
      this.prepare();
      if (!this.animations.length) return;
      this.io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        this.io.disconnect();
        this.played = true;
        this.animations.forEach((a) => a.play());
      }, { threshold: 0.2 });
      this.io.observe(this);
      if (this.hasAttribute('replay-button') && !this.button) {
        this.button = document.createElement('button');
        this.button.type = 'button';
        this.button.className = 'draw-in__replay';
        this.button.textContent = 'Draw again';
        this.button.addEventListener('click', () => this.play());
        this.append(this.button);
      }
    }

    disconnectedCallback() { this.abort?.abort(); this.io?.disconnect(); this.finish(); }

    /* builds paused animations, held on their first frame */
    prepare() {
      this.finish();
      const svg = this.querySelector('svg');
      if (!svg) throw new TypeError('<draw-in> needs an inline <svg>');
      const tokens = getComputedStyle(this);
      // a theme with no motion zeroes its durations
      if (ms(tokens.getPropertyValue('--dur-3'), 480) === 0) return;
      const items = [];
      let order = 0;
      for (const el of svg.querySelectorAll('path, line, polyline, polygon, rect, circle, ellipse, text, g[data-step]')) {
        if (el.closest('defs, marker, clipPath, mask, pattern')) continue;
        const style = getComputedStyle(el);
        const own = el.closest('[data-step]')?.getAttribute('data-step');
        const stroked = el.getTotalLength && style.stroke !== 'none' && style.strokeDasharray === 'none';
        if (!stroked && (own === undefined || el.parentElement.closest('g[data-step]'))) continue;
        const length = stroked ? strokeLength(el, style) : 0;
        if (stroked && !length) continue;
        items.push({ el, length, step: own === undefined ? order++ : Number(own) });
        if (own !== undefined) order = Math.max(order, Number(own) + 1);
      }
      if (items.length > PATHS_MAX) { console.warn(`<draw-in>: ${items.length} shapes is over ${PATHS_MAX}; shown without drawing`); return; }
      if (!items.length) return;
      const speed = Number(this.getAttribute('speed') ?? 400);
      if (!(speed > 0)) throw new TypeError(`<draw-in> speed="${this.getAttribute('speed')}" must be a positive number`);
      // a fade takes as long as one --dur-2
      const fade_ms = ms(tokens.getPropertyValue('--dur-2'), 240);
      const plan = schedule(items.map((i) => ({ step: i.step, length: i.length || (fade_ms / 1000) * speed })),
        { speed, gap_ms: ms(tokens.getPropertyValue('--dur-1'), 120), total_ms_max: ms(tokens.getPropertyValue('--draw-in-total'), 4000) });
      const easing = tokens.getPropertyValue('--ease-in-out').trim() || 'ease-in-out';
      this.animations = items.map(({ el, length }, i) => {
        el.dataset.drawIn = length ? 'stroke' : 'fade';
        // offset just past the dash, and a gap longer than the line, so round caps leave no dot at the start
        const dash = `${length}px ${2 * length}px`;
        const frames = length ? [{ strokeDasharray: dash, strokeDashoffset: `${1.05 * length}px` }, { strokeDasharray: dash, strokeDashoffset: '0px' }] : [{ opacity: 0 }, { opacity: getComputedStyle(el).opacity }];
        const a = el.animate(frames, { delay: plan[i].delay_ms, duration: plan[i].duration_ms, easing, fill: 'backwards' });
        a.pause();
        a.onfinish = () => { a.cancel(); delete el.dataset.drawIn; };
        return a;
      });
    }

    get animations() { return this._animations ?? []; }
    set animations(list) { this._animations = list; }

    finish() {
      for (const a of this.animations) a.cancel();
      for (const el of this.querySelectorAll('[data-draw-in]')) delete el.dataset.drawIn;
      this.animations = [];
    }

    play() {
      if (this.still?.matches) return;
      this.prepare();
      this.animations.forEach((a) => a.play());
    }
  }
  customElements.define('draw-in', DrawIn);
})(globalThis);
