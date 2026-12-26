/* fanMenu(root)  root: .fan-menu with a .fan-menu__toggle button and a .fan-menu__items list.
   data-from and data-to are the arc's ends in degrees, clockwise from 3 o'clock (180 to 270: left to up). */
(function () {
  let uid = 0;
  function fanMenu(root) {
    const toggle = root.querySelector('.fan-menu__toggle'), list = root.querySelector('.fan-menu__items');
    const buttons = [...list.querySelectorAll('button, a')];
    if (!buttons.length) throw new Error('fanMenu: no items');
    const from = Number(root.dataset.from ?? 180), to = Number(root.dataset.to ?? 270);
    [...list.children].forEach((li, i, all) => {
      li.style.setProperty('--fan-menu-angle', `${all.length === 1 ? (from + to) / 2 : from + (to - from) * i / (all.length - 1)}deg`);
      li.style.setProperty('--fan-menu-index', i);
    });
    list.id ||= `fan-menu-${++uid}`;
    toggle.setAttribute('aria-controls', list.id);
    const set = (open) => { root.toggleAttribute('data-open', open); toggle.setAttribute('aria-expanded', String(open)); };
    set(false);
    const close = () => { if (root.contains(document.activeElement)) toggle.focus(); set(false); };

    toggle.addEventListener('click', () => set(!root.hasAttribute('data-open')));
    list.addEventListener('click', (e) => { if (e.target.closest('button, a')) close(); });
    root.addEventListener('keydown', (e) => {
      if (!root.hasAttribute('data-open')) return;
      const i = buttons.indexOf(document.activeElement), step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (e.key === 'Escape') close();
      else if (step) buttons[i < 0 ? (step > 0 ? 0 : buttons.length - 1) : (i + step + buttons.length) % buttons.length].focus();
      else return;
      e.preventDefault();
    });
    const outside = (e) => { if (!root.contains(e.target)) set(false); };
    document.addEventListener('pointerdown', outside);
    root.addEventListener('focusout', (e) => { if (e.relatedTarget && !root.contains(e.relatedTarget)) set(false); });
    return { destroy() { document.removeEventListener('pointerdown', outside); set(false); } };
  }
  window.fanMenu = fanMenu;
})();
