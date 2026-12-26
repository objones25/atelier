/* <tray-steps> <dialog aria-label="..."> <section><h2>Title</h2> ... <button data-next>Continue</button></section> ... </dialog> </tray-steps>
   el.show() opens at step 1 with fields reset; el.go(n) (from 1); el.step; el.close().
   [data-next] checks the step's fields first; [data-close] shuts the tray. */
(function () {
  const STEPS_MAX = 8;
  const SHIFT_PX = 24;
  let serial = 0;
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  class TraySteps extends HTMLElement {
    connectedCallback() {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true });
      else if (!this.dialog) this.build();
    }

    build() {
      const dialog = this.querySelector(':scope > dialog');
      const steps = dialog ? [...dialog.querySelectorAll(':scope > section')] : [];
      if (!steps.length || steps.length > STEPS_MAX) throw new RangeError(`tray-steps: needs a <dialog> with 1 to ${STEPS_MAX} <section> steps`);
      this.dialog = dialog;
      this.steps = steps;
      this.step = 1;
      for (const step of steps) {
        const title = step.querySelector('h2');
        if (!title) throw new TypeError('tray-steps: every step needs an <h2>');
        title.id ||= `tray-steps-${++serial}`;
        title.tabIndex = -1;
        step.setAttribute('aria-labelledby', title.id);
      }
      const bar = el('div', 'tray-steps__bar');
      this.back = el('button', 'tray-steps__back', 'Back');
      this.back.type = 'button';
      this.back.addEventListener('click', () => this.go(this.step - 1));
      this.count = el('span', 'tray-steps__count');
      const close = el('button', 'tray-steps__close', 'Close');
      close.type = 'button';
      close.addEventListener('click', () => this.close());
      bar.append(this.back, this.count, close);
      this.status = el('div', 'tray-steps__status');
      this.status.setAttribute('role', 'status');
      const body = el('div', 'tray-steps__body');
      body.append(...steps);
      dialog.append(bar, body, this.status);

      dialog.addEventListener('click', (e) => {
        if (e.target.closest('[data-next]')) this.next();
        else if (e.target.closest('[data-close]')) this.close();
      });
      dialog.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || !e.target.matches('input:not([type="checkbox"], [type="radio"])')) return;
        e.preventDefault();
        this.next();
      });
      dialog.addEventListener('cancel', (e) => { e.preventDefault(); this.close(); });
      dialog.addEventListener('close', () => dialog.removeAttribute('data-closing'));
      this.paint(1);
    }

    show() {
      if (!this.dialog) this.build();
      clearTimeout(this.timer);
      this.dialog.removeAttribute('data-closing');
      for (const field of this.dialog.querySelectorAll('input, textarea, select')) {
        if (field.type === 'checkbox' || field.type === 'radio') field.checked = field.defaultChecked;
        else if (field.tagName === 'SELECT') field.selectedIndex = Math.max(0, [...field.options].findIndex((o) => o.defaultSelected));
        else field.value = field.defaultValue;
      }
      this.step = 1;
      this.paint(1);
      this.status.textContent = '';
      if (!this.dialog.open) this.dialog.showModal();
      this.steps[0].querySelector('h2').focus();
    }

    close() {
      const { dialog } = this;
      if (!dialog.open || dialog.hasAttribute('data-closing')) return;
      dialog.setAttribute('data-closing', '');
      const ms = parseFloat(getComputedStyle(dialog).transitionDuration) * 1000;
      if (ms) this.timer = setTimeout(() => dialog.close(), ms);
      else dialog.close();
    }

    paint(n) {
      this.steps.forEach((step, i) => { step.hidden = i !== n - 1; });
      this.back.hidden = n === 1;
      this.count.textContent = `Step ${n} of ${this.steps.length}`;
    }

    next() {
      const bad = this.steps[this.step - 1].querySelector('input:invalid, textarea:invalid, select:invalid');
      if (bad) bad.reportValidity();
      else this.go(this.step + 1);
    }

    go(n) {
      const to = Math.min(Math.max(1, n), this.steps.length);
      if (to === this.step) return;
      const forward = to > this.step;
      const { dialog } = this;
      for (const a of dialog.getAnimations()) if (a.id === 'tray-steps') a.cancel();
      const top = dialog.getBoundingClientRect().top;
      this.step = to;
      this.paint(to);
      const step = this.steps[to - 1];
      step.querySelector('h2').focus({ preventScroll: true });
      this.status.textContent = this.count.textContent;
      const style = getComputedStyle(dialog);
      const ms = parseFloat(style.transitionDuration) * 1000; // 0 under reduced motion
      if (!ms) return;
      // The tray takes its new height at once and only its position eases: the top edge travels, nothing is re-laid out.
      const timing = { duration: ms, easing: style.getPropertyValue('--ease-out').trim() || 'ease-out' };
      const by = top - dialog.getBoundingClientRect().top;
      if (by) dialog.animate({ transform: [`translateY(${by}px)`, 'translateY(0px)'] }, { ...timing, id: 'tray-steps' });
      step.animate({ transform: [`translateX(${forward ? SHIFT_PX : -SHIFT_PX}px)`, 'translateX(0px)'], opacity: [0, 1] }, timing);
    }
  }
  customElements.define('tray-steps', TraySteps);
})();
