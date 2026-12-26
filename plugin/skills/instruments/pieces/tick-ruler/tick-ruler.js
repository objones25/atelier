/* <tick-ruler label="Replay hour" min="0" max="48" step="1" value="12" major="6"></tick-ruler>
   Scroll, drag, click a tick or use the keys to bring a value under the needle.
   el.value (read, write), el.format = (v) => string, el.marks = [{ value, label }]. Events: input, change. */
(function () {
  const TICKS_MAX = 500;
  const el = (tag, cls) => {
    const node = document.createElement(tag);
    node.className = cls;
    return node;
  };

  class TickRuler extends HTMLElement {
    #index = 0;
    #format = String;
    #marks = [];
    #smoothing = false; // our own smooth scroll passes other values; they are not the reader's choice

    connectedCallback() {
      if (!this.built) this.build();
      this.watch ||= new ResizeObserver(() => this.seek());
      this.watch.observe(this.scroller);
    }

    disconnectedCallback() { this.watch?.disconnect(); }

    build() {
      const num = (name, fallback) => {
        const n = this.hasAttribute(name) ? Number(this.getAttribute(name)) : fallback;
        if (!Number.isFinite(n)) throw new TypeError(`tick-ruler: ${name} must be a number`);
        return n;
      };
      this.min = num('min', 0);
      this.stepSize = num('step', 1);
      const max = num('max', 100);
      if (!(this.stepSize > 0) || !(max > this.min)) throw new RangeError('tick-ruler: needs max above min and a positive step');
      this.count = Math.round((max - this.min) / this.stepSize) + 1;
      if (this.count > TICKS_MAX) throw new RangeError(`tick-ruler: ${this.count} ticks, at most ${TICKS_MAX}; use a larger step`);
      this.major = Math.max(1, Math.round(num('major', 5)));
      this.#index = this.clamp(num('value', this.min));
      this.built = true;

      this.readout = el('div', 'tick-ruler__readout');
      this.readout.setAttribute('aria-hidden', 'true'); // the slider says the same thing
      const frame = el('div', 'tick-ruler__window');
      const s = this.scroller = el('div', 'tick-ruler__scroll');
      s.tabIndex = 0;
      s.setAttribute('role', 'slider');
      s.setAttribute('aria-label', this.getAttribute('label') || 'Value');
      s.setAttribute('aria-valuemin', this.min);
      s.setAttribute('aria-valuemax', this.at(this.count - 1));
      this.ticks = Array.from({ length: this.count }, (_, i) => {
        const tick = el('span', 'tick-ruler__tick');
        tick.dataset.index = i;
        if (i % this.major === 0) tick.dataset.major = '';
        return tick;
      });
      s.append(...this.ticks);
      const needle = el('span', 'tick-ruler__needle');
      needle.setAttribute('aria-hidden', 'true');
      frame.append(s, needle);
      this.replaceChildren(this.readout, frame);
      this.label();
      this.wire();
    }

    wire() {
      const s = this.scroller;
      s.addEventListener('scroll', () => { if (!this.#smoothing) this.choose(Math.round(s.scrollLeft / this.gap)); });
      s.addEventListener('scrollend', () => { this.#smoothing = false; this.commit(); });
      s.addEventListener('keydown', (e) => {
        const to = { ArrowLeft: this.#index - 1, ArrowDown: this.#index - 1, ArrowRight: this.#index + 1, ArrowUp: this.#index + 1,
          PageDown: this.#index - this.major, PageUp: this.#index + this.major, Home: 0, End: this.count - 1 }[e.key];
        if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        this.#smoothing = false;
        this.choose(Math.min(Math.max(to, 0), this.count - 1));
        this.seek();
      });
      let drag = null, dragged = false;
      s.addEventListener('pointerdown', (e) => {
        this.#smoothing = false;
        dragged = false;
        // touch and pen already scroll natively, with momentum
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        drag = { x: e.clientX, left: s.scrollLeft };
        s.setPointerCapture(e.pointerId);
      });
      s.addEventListener('pointermove', (e) => {
        if (!drag || (!dragged && Math.abs(e.clientX - drag.x) < 4)) return;
        dragged = true;
        s.dataset.dragging = ''; // snap off, or it fights the hand
        s.scrollLeft = drag.left - (e.clientX - drag.x);
      });
      const drop = () => {
        drag = null;
        if (!('dragging' in s.dataset)) return;
        delete s.dataset.dragging;
        this.seek(true);
      };
      s.addEventListener('pointerup', drop);
      s.addEventListener('pointercancel', drop);
      s.addEventListener('click', (e) => {
        if (dragged) return;
        // pointer capture retargets the click to the scroller, so find the tick by position
        const hit = Math.floor((e.clientX - this.ticks[0].getBoundingClientRect().left) / this.gap);
        if (hit < 0 || hit >= this.count) return;
        this.choose(hit);
        this.seek(true);
      });
    }

    get gap() { return this.ticks[0].getBoundingClientRect().width; }
    at(i) { return Number((this.min + i * this.stepSize).toFixed(10)); }
    clamp(value) { return Math.min(Math.max(Math.round((value - this.min) / this.stepSize), 0), this.count - 1); }

    get value() { return this.built ? this.at(this.#index) : Number(this.getAttribute('value')); }
    set value(v) {
      if (!this.built) { this.setAttribute('value', v); return; }
      if (!Number.isFinite(Number(v))) throw new TypeError('tick-ruler: value must be a number');
      this.#index = this.said = this.clamp(Number(v));
      this.label();
      this.seek();
    }
    set format(fn) { this.#format = fn; if (this.built) this.label(); }
    set marks(list) { this.#marks = list; if (this.built) this.label(); }

    // the reader moved to another tick
    choose(i) {
      const next = Math.min(Math.max(i, 0), this.count - 1);
      if (next === this.#index) return;
      this.said ??= this.#index;
      this.#index = next;
      this.label();
      this.dispatchEvent(new Event('input', { bubbles: true }));
      if (!this.scroller.matches('[data-dragging]') && !('onscrollend' in window)) this.commit();
    }

    commit() {
      if (this.said === undefined || this.said === this.#index || this.scroller.matches('[data-dragging]')) return;
      this.said = this.#index;
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }

    seek(smooth = false) {
      if (!this.scroller.clientWidth) return; // hidden: the ResizeObserver calls again once it has a size
      const left = this.#index * this.gap;
      const slide = smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches && Math.abs(this.scroller.scrollLeft - left) > 1;
      this.#smoothing = slide;
      this.scroller.scrollTo({ left, behavior: slide ? 'smooth' : 'instant' });
    }

    label() {
      const marked = new Map(this.#marks.map((m) => [this.clamp(m.value), m.label]));
      this.ticks.forEach((tick, i) => {
        tick.toggleAttribute('data-mark', marked.has(i));
        if (i % this.major === 0) tick.dataset.label = this.#format(this.at(i));
      });
      const text = [this.#format(this.value), marked.get(this.#index)].filter(Boolean).join(', ');
      this.readout.textContent = text;
      this.scroller.setAttribute('aria-valuenow', this.value);
      this.scroller.setAttribute('aria-valuetext', text);
    }
  }
  customElements.define('tick-ruler', TickRuler);
})();
