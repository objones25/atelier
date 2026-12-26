/* <nav-sheet class="nav-sheet"> <button class="nav-sheet__trigger">Collection</button>
   <dialog class="nav-sheet__panel" aria-label="Collection"> <div class="nav-sheet__body">links, figures, button.nav-sheet__close</div> </dialog> </nav-sheet>
   A modal dialog: the page behind is inert, Escape closes and focus goes back to the trigger. */
(function () {
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  class NavSheet extends HTMLElement {
    connectedCallback() {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true });
      else if (!this.dialog) this.build();
    }

    build() {
      const trigger = this.querySelector('.nav-sheet__trigger');
      const dialog = this.querySelector('dialog');
      if (!trigger || !dialog) throw new TypeError('nav-sheet: needs a .nav-sheet__trigger and a <dialog>');
      this.dialog = dialog;
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.addEventListener('click', () => {
        dialog.showModal();
        trigger.setAttribute('aria-expanded', 'true');
      });
      dialog.addEventListener('close', () => trigger.setAttribute('aria-expanded', 'false'));
      dialog.addEventListener('click', (e) => {
        // the body fills the dialog, so a click on the dialog itself landed on the veil
        const newTab = e.metaKey || e.ctrlKey || e.shiftKey;
        if (e.target === dialog || e.target.closest('.nav-sheet__close') || (e.target.closest('a[href]') && !newTab)) dialog.close();
      });
      // a modal dialog still lets Tab leave for the browser's own bar, so wrap it at both ends
      dialog.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab') return;
        const all = [...dialog.querySelectorAll(FOCUSABLE)].filter((el) => el.checkVisibility());
        const [edge, other] = e.shiftKey ? [all[0], all.at(-1)] : [all.at(-1), all[0]];
        if (document.activeElement === edge) { e.preventDefault(); other.focus(); }
      });
    }
  }
  customElements.define('nav-sheet', NavSheet);
})();
