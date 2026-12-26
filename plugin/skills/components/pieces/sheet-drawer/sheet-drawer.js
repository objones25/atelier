/* <sheet-drawer side="bottom|right"> <dialog aria-label="..."> <div data-sheet-handle>title <button data-sheet-close>Close</button></div>
   <div data-sheet-body>...</div> </dialog> </sheet-drawer>
   el.show(), el.close(). Drag the handle (or, by touch or pen, content already at its top) and flick or pull it shut.
   el.clock = () => ms replaces the timer used for flick speed. */
(function () {
  const FLICK_PX_PER_MS = 0.4;
  const CLOSE_SHARE = 0.25;
  const SLOP_PX = 4;
  const WINDOW_MS = 100; // flick speed is measured over the last tenth of a second
  const CONTROLS = 'button, a[href], input, select, textarea, label, summary, [contenteditable], [data-no-drag]';

  // offset and velocity are positive towards the edge the sheet leaves by
  const shouldClose = (offset_px, velocity_px_ms, size_px) =>
    offset_px > 0 && velocity_px_ms > -FLICK_PX_PER_MS && (velocity_px_ms > FLICK_PX_PER_MS || offset_px > size_px * CLOSE_SHARE);

  class SheetDrawer extends HTMLElement {
    clock = () => performance.now();

    connectedCallback() {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true });
      else if (!this.dialog) this.build();
    }

    build() {
      const dialog = this.querySelector(':scope > dialog');
      if (!dialog) throw new TypeError('sheet-drawer: needs a <dialog> child');
      this.dialog = dialog;
      this.side = this.getAttribute('side') === 'right' ? 'right' : 'bottom';
      dialog.addEventListener('click', (e) => {
        if (e.target.closest('[data-sheet-close]')) this.close();
        else if (e.target === dialog && this.outside(e)) this.close();
      });
      dialog.addEventListener('cancel', (e) => { e.preventDefault(); this.close(); });
      dialog.addEventListener('close', () => this.reset());
      dialog.addEventListener('pointerdown', (e) => this.down(e));
      dialog.addEventListener('pointermove', (e) => this.move(e));
      dialog.addEventListener('pointerup', (e) => this.up(e));
      dialog.addEventListener('pointercancel', (e) => { if (this.drag?.id === e.pointerId) this.release(); });
      // without this the browser takes a touch pull on the content as a scroll and cancels the pointer
      dialog.addEventListener('touchmove', (e) => {
        if (this.drag && e.cancelable && this.along(e.touches[0]) - this.drag.start > 0) e.preventDefault();
      }, { passive: false });
    }

    show() {
      if (!this.dialog) this.build();
      clearTimeout(this.timer);
      this.reset();
      if (!this.dialog.open) this.dialog.showModal();
    }

    close() {
      const { dialog } = this;
      if (!dialog.open || dialog.hasAttribute('data-closing')) return;
      this.release();
      dialog.setAttribute('data-closing', '');
      const ms = parseFloat(getComputedStyle(dialog).transitionDuration) * 1000;
      if (ms) this.timer = setTimeout(() => dialog.close(), ms);
      else dialog.close();
    }

    reset() { this.release(); this.dialog.removeAttribute('data-closing'); }

    release() {
      this.drag = null;
      this.dialog.removeAttribute('data-dragging');
      this.dialog.style.transform = '';
    }

    along(point) { return this.side === 'right' ? point.clientX : point.clientY; }

    outside(e) {
      const r = this.dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    }

    down(e) {
      if (!e.isPrimary || e.button !== 0 || this.dialog.hasAttribute('data-closing') || e.target.closest(CONTROLS)) return;
      if (!e.target.closest('[data-sheet-handle]')) {
        // content: a mouse is selecting text there, and a scrolled box wants to scroll back first
        if (e.pointerType === 'mouse' || e.target === this.dialog) return;
        for (let el = e.target; el && el !== this.dialog; el = el.parentElement) if (this.side === 'bottom' && el.scrollTop > 0) return;
      }
      const start = this.along(e);
      this.drag = { id: e.pointerId, start, offset: 0, moved: false, samples: [{ at: start, t: this.clock() }] };
    }

    move(e) {
      const drag = this.drag;
      if (!drag || drag.id !== e.pointerId) return;
      const at = this.along(e), by = at - drag.start;
      if (!drag.moved) {
        if (Math.abs(by) < SLOP_PX) return;
        // pulling the wrong way from content is a scroll, not a drag
        if (by < 0 && !e.target.closest('[data-sheet-handle]')) { this.drag = null; return; }
        drag.moved = true;
        this.dialog.setAttribute('data-dragging', '');
        if (e.isTrusted) this.dialog.setPointerCapture(e.pointerId); // a made-up event has no pointer to capture
      }
      drag.samples.push({ at, t: this.clock() });
      if (drag.samples.length > 20) drag.samples.shift();
      drag.offset = by >= 0 ? by : -Math.min(-by, 2 * Math.sqrt(-by)); // damped past fully open
      // set on the element itself: a custom property would restyle everything inside on each move
      this.dialog.style.transform = `translate${this.side === 'right' ? 'X' : 'Y'}(${drag.offset}px)`;
    }

    up(e) {
      const drag = this.drag;
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moved) { this.drag = null; return; }
      const now = this.clock(), at = this.along(e);
      const first = drag.samples.find((s) => now - s.t <= WINDOW_MS);
      const velocity = first && now > first.t ? (at - first.at) / (now - first.t) : 0;
      const size = this.side === 'right' ? this.dialog.offsetWidth : this.dialog.offsetHeight;
      // close() lets go of the drag, so the slide starts from where the finger left the sheet
      if (shouldClose(drag.offset, velocity, size)) this.close();
      else this.release();
    }
  }
  window.sheetDrawer = { shouldClose };
  customElements.define('sheet-drawer', SheetDrawer);
})();
