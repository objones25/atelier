/* <route-follow progress="0.62" trail><svg><path data-route d="..."/><g data-subject>...</g></svg></route-follow>
   Puts the subject on the route by arc length, turned to the direction of travel. Draw the subject around 0,0,
   pointing right (+x), in the same coordinates as the route.
   progress (0..1) is data: a change eases there over --dur-4.
   duration (seconds for the whole route) is time: constant speed, settling after 5 s unless endless or pause-button.
   routeFollow.table(points) -> { points, along, length }
   routeFollow.locate(table, distance) -> { x, y, heading_deg }
   routeFollow.lean(table, distance, { speed_mps, metres_per_unit, max_deg }) -> degrees, + turning clockwise
   routeFollow.describe(progress, [{ at, name }]) -> "62% of the way, between Reading and Newbury" */
(function (g) {
  const POINTS_MAX = 2000;
  const SETTLE_S = 5;
  const FRAME_STEP_MAX_S = 0.1;
  const LEAN_MAX_DEG = 35;
  const LEAN_SMOOTHING_S = 0.15;
  const GRAVITY_MPS2 = 9.81;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function table(points) {
    if (points.length < 2) throw new RangeError('route-follow: a route needs at least two points');
    const along = [0];
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) throw new RangeError(`route-follow: point ${i} is not finite`);
      if (i) along.push(along[i - 1] + Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y));
    }
    const length = along[along.length - 1];
    if (!(length > 0)) throw new RangeError('route-follow: the route has no length');
    return { points, along, length };
  }

  function point({ points, along, length }, distance) {
    const d = clamp(distance, 0, length);
    let lo = 0, hi = along.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (along[mid] <= d) lo = mid; else hi = mid;
    }
    const step = along[hi] - along[lo];
    const k = step ? (d - along[lo]) / step : 1;
    return { x: points[lo].x + (points[hi].x - points[lo].x) * k, y: points[lo].y + (points[hi].y - points[lo].y) * k };
  }

  function locate(t, distance) {
    if (!Number.isFinite(distance)) throw new RangeError(`route-follow: distance ${distance} is not a number`);
    const d = clamp(distance, 0, t.length);
    const h = Math.min(2, t.length / 200);
    const a = point(t, d - h), b = point(t, d + h);
    return { ...point(t, d), heading_deg: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  }

  function lean(t, distance, { speed_mps, metres_per_unit, max_deg = LEAN_MAX_DEG }) {
    const h = t.length / 100;
    const d = clamp(distance, h, t.length - h);
    const a = point(t, d - h), b = point(t, d), c = point(t, d + h);
    const turn = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    const curvature_per_m = Math.atan2(Math.sin(turn), Math.cos(turn)) / (h * metres_per_unit);
    return clamp((Math.atan((speed_mps * speed_mps * curvature_per_m) / GRAVITY_MPS2) * 180) / Math.PI, -max_deg, max_deg);
  }

  function describe(progress, places) {
    const percent = Math.round(progress * 100);
    const here = places.find((p) => Math.abs(p.at - progress) < 0.005);
    const behind = places.filter((p) => p.at < progress).pop(), ahead = places.find((p) => p.at > progress);
    if (progress <= 0) return here ? `At the start, ${here.name}` : 'At the start';
    if (progress >= 1) return here ? `Arrived at ${here.name}` : 'Arrived';
    const where = here ? `, at ${here.name}` : behind && ahead ? `, between ${behind.name} and ${ahead.name}` : '';
    return `${percent}% of the way${where}`;
  }

  g.routeFollow = { table, locate, lean, describe };
  if (!g.customElements) return;

  class RouteFollow extends HTMLElement {
    static observedAttributes = ['progress', 'duration', 'paused', 'pause-button', 'endless'];

    num(name, fallback) {
      const raw = this.getAttribute(name);
      if (raw === null) return fallback;
      const n = Number(raw);
      if (raw.trim() === '' || !Number.isFinite(n)) throw new TypeError(`<route-follow> ${name}="${raw}" is not a number`);
      return n;
    }

    get progress() { return this.at ?? 0; }
    set progress(p) { this.setAttribute('progress', p); }
    get paused() { return this.hasAttribute('paused'); }
    set paused(on) { this.toggleAttribute('paused', !!on); }
    get timed() { return this.hasAttribute('duration'); }
    get motionless() {
      // a theme with no motion zeroes its durations
      return matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(this).getPropertyValue('--dur-3')) === 0;
    }

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      this.release();
      this.route = this.querySelector('svg [data-route]');
      if (!this.route) throw new TypeError('<route-follow> needs an <svg> with a [data-route] shape');
      this.subject = this.querySelector('[data-subject]');
      const length = this.route.getTotalLength();
      const n = clamp(Math.ceil(length / 2), 2, POINTS_MAX);
      this.table = table(Array.from({ length: n + 1 }, (_, i) => this.route.getPointAtLength((length * i) / n)));
      if (this.hasAttribute('trail') && !this.trail) {
        this.trail = this.route.cloneNode(false);
        this.trail.removeAttribute('id');
        this.trail.removeAttribute('data-route');
        this.trail.setAttribute('class', 'route-follow__trail');
        this.route.after(this.trail);
      }
      // inside a hidden drawing the page already says where things are
      if (!this.words && !this.closest('[aria-hidden="true"]')) {
        this.words = Object.assign(document.createElement('span'), { className: 'route-follow__sr' });
        this.append(this.words);
      }
      this.abort = new AbortController();
      const signal = this.abort.signal;
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      motion.addEventListener('change', () => this.reset(), { signal });
      document.addEventListener('visibilitychange', () => this.sync(), { signal });
      for (const type of ['pointerenter', 'pointermove']) this.addEventListener(type, () => { this.ran_s = 0; this.sync(); }, { signal });
      this.offTheme = g.atelier?.onTheme(() => this.reset());
      this.io = new IntersectionObserver((entries) => { this.visible = entries.at(-1).isIntersecting; this.sync(); });
      this.io.observe(this);
      this.ran_s = 0;
      this.reset();
    }

    disconnectedCallback() { this.release(); }

    release() {
      this.stop();
      this.abort?.abort();
      this.io?.disconnect();
      this.offTheme?.();
      this.abort = null;
      this.visible = false;
    }

    attributeChangedCallback(name) {
      if (!this.abort) return;
      if (name === 'progress' && !this.timed) return this.ease();
      if (name === 'paused') {
        this.ran_s = 0;
        if (!this.paused && this.at >= 1) this.place(0); // play after arriving starts again
        return this.sync();
      }
      this.reset();
    }

    /* the state at rest: where the data says, or for a timed run where it had got to, or its end if it may not move */
    reset() {
      this.stop();
      const here = this.at ?? 0;
      if (!this.timed) this.place(this.num('progress', here));
      else this.place(this.motionless ? this.num('progress', 1) : this.at ?? this.num('progress', 0));
      this.sync();
    }

    /* moves there now, without easing */
    place(progress, dt_s) {
      this.at = clamp(progress, 0, 1);
      if (!this.table) return;
      const d = this.at * this.table.length;
      const { x, y, heading_deg } = locate(this.table, d);
      this.subject?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${heading_deg.toFixed(2)})`);
      if (this.hasAttribute('bank') && this.subject) {
        const target = lean(this.table, d, { speed_mps: this.num('bank', 0), metres_per_unit: this.num('metres-per-unit', 1), max_deg: this.num('bank-max', LEAN_MAX_DEG) });
        this.lean_deg = dt_s ? this.lean_deg + (target - this.lean_deg) * (1 - Math.exp(-dt_s / LEAN_SMOOTHING_S)) : target;
        this.subject.style.setProperty('--route-follow-bank', `${this.lean_deg.toFixed(1)}deg`);
      }
      if (this.trail) {
        const length = this.route.getTotalLength();
        this.trail.style.strokeDasharray = `${this.at * length} ${length + 1}`;
        this.trail.style.visibility = this.at ? '' : 'hidden'; // a round cap would leave a dot
      }
      if (this.words) this.words.textContent = this.describe();
    }

    describe() {
      const places = [...this.querySelectorAll('[data-at][data-place]')].map((el) => ({ at: Number(el.dataset.at), name: el.dataset.place })).sort((a, b) => a.at - b.at);
      return describe(this.progress, places);
    }

    ease() {
      this.stop();
      const to = clamp(this.num('progress', 0), 0, 1), from = this.at;
      const raw = getComputedStyle(this).getPropertyValue('--dur-4');
      const duration_ms = this.motionless ? 0 : parseFloat(raw) * (/ms\s*$/.test(raw) ? 1 : 1000) || 0;
      if (!duration_ms || !this.visible || document.hidden) return this.place(to);
      let start_ms, last_ms;
      const tick = (now_ms) => {
        start_ms ??= now_ms;
        const k = Math.min(1, (now_ms - start_ms) / duration_ms);
        this.place(from + (to - from) * k * k * (3 - 2 * k), (now_ms - (last_ms ?? now_ms)) / 1000);
        last_ms = now_ms;
        this.raf = k < 1 ? requestAnimationFrame(tick) : 0;
      };
      this.raf = requestAnimationFrame(tick);
    }

    control() {
      const wanted = this.abort && this.timed && this.hasAttribute('pause-button') && !this.motionless;
      if (!wanted) { this.button?.remove(); this.button = null; return; }
      if (!this.button) {
        this.button = document.createElement('button');
        this.button.type = 'button';
        this.button.className = 'route-follow__pause';
        this.button.addEventListener('click', () => {
          if (this.ran_out) { this.ran_out = false; this.place(0); this.paused = false; this.sync(); }
          else this.paused = !this.paused;
        });
        this.append(this.button);
      }
      const label = this.paused || this.ran_out ? 'Play motion' : 'Pause motion';
      if (this.button.textContent !== label) this.button.textContent = label;
    }

    sync() {
      if (!this.abort) return;
      if (!this.timed) return this.control();
      this.ran_out = this.at >= 1 && !this.hasAttribute('loop') && !this.motionless;
      this.control();
      const endless = this.hasAttribute('endless') || this.hasAttribute('pause-button');
      const run = this.visible && !document.hidden && !this.paused && !this.ran_out && !this.motionless && (endless || this.ran_s < SETTLE_S);
      if (!run) return this.stop();
      if (this.raf) return;
      const duration_s = this.num('duration');
      if (!(duration_s > 0)) throw new RangeError(`<route-follow> duration="${this.getAttribute('duration')}" must be a positive number of seconds`);
      let last_ms;
      const tick = (now_ms) => {
        const dt_s = Math.min((now_ms - (last_ms ?? now_ms)) / 1000, FRAME_STEP_MAX_S);
        last_ms = now_ms;
        this.ran_s += dt_s;
        let next = this.at + dt_s / duration_s;
        if (this.hasAttribute('loop') && next >= 1) next %= 1;
        this.place(next, dt_s);
        this.raf = requestAnimationFrame(tick);
        if ((this.at >= 1 && !this.hasAttribute('loop')) || (!endless && this.ran_s >= SETTLE_S)) this.sync();
      };
      this.raf = requestAnimationFrame(tick);
    }

    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  }
  customElements.define('route-follow', RouteFollow);
})(globalThis);
