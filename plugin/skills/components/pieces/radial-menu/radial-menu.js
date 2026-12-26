/* radialMenu(trigger, { label, items: [{ label, onSelect, disabled }], area })
   A pie menu centred on its button, or on the pointer when `area` is right-clicked. 2 to 8 items. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const R_OUT = 126, R_IN = 42, R_TEXT = 86, GAP_DEG = 1.5;
  let uid = 0;
  const at = (r, deg) => `${(r * Math.cos(deg * Math.PI / 180)).toFixed(2)} ${(r * Math.sin(deg * Math.PI / 180)).toFixed(2)}`;
  const svg = (name, attrs, parent) => {
    const el = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.append(el);
    return el;
  };

  function radialMenu(trigger, { label, items, area }) {
    if (!(items?.length >= 2 && items.length <= 8)) throw new RangeError('radialMenu: needs 2 to 8 items');
    const menu = document.createElement('div');
    menu.className = 'radial-menu';
    menu.id = `radial-menu-${++uid}`;
    menu.popover = 'auto';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', label);
    const disc = svg('svg', { viewBox: '-130 -130 260 260', role: 'none' }, menu);
    svg('circle', { r: R_IN - 1, 'aria-hidden': 'true' }, disc); /* covers the trigger under the hub */
    const step = 360 / items.length;
    const nodes = items.map((item, i) => {
      const mid = -90 + i * step, a = mid - step / 2 + GAP_DEG, b = mid + step / 2 - GAP_DEG;
      const big = b - a > 180 ? 1 : 0;
      const g = svg('g', { role: 'menuitem', tabindex: '-1', 'aria-label': item.label }, disc);
      if (item.disabled) g.setAttribute('aria-disabled', 'true');
      svg('path', { d: `M ${at(R_OUT, a)} A ${R_OUT} ${R_OUT} 0 ${big} 1 ${at(R_OUT, b)} L ${at(R_IN, b)} A ${R_IN} ${R_IN} 0 ${big} 0 ${at(R_IN, a)} Z` }, g);
      const [x, y] = at(R_TEXT, mid).split(' ');
      svg('text', { x, y, 'aria-hidden': 'true' }, g).textContent = item.label;
      return g;
    });
    trigger.after(menu);
    trigger.setAttribute('popovertarget', menu.id);
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');

    let point = null;
    const focus = (i) => nodes[(i + nodes.length) % nodes.length].focus();
    const choose = (node) => {
      const item = items[nodes.indexOf(node)];
      if (!item || item.disabled) return;
      menu.hidePopover();
      trigger.focus();
      item.onSelect?.();
    };
    const onToggle = (e) => {
      const open = e.newState === 'open';
      trigger.setAttribute('aria-expanded', String(open));
      if (!open) { point = null; return; }
      const t = trigger.getBoundingClientRect();
      const [x, y] = point ?? [t.x + t.width / 2, t.y + t.height / 2];
      const size = menu.offsetWidth, edge = 4;
      const clamp = (v, max) => Math.max(edge, Math.min(v - size / 2, max - size - edge));
      menu.style.left = `${clamp(x, document.documentElement.clientWidth)}px`;
      menu.style.top = `${clamp(y, document.documentElement.clientHeight)}px`;
      focus(0);
    };
    const onKey = (e) => {
      const i = nodes.indexOf(document.activeElement);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') focus(i + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') focus(i - 1);
      else if (e.key === 'Home') focus(0);
      else if (e.key === 'End') focus(-1);
      else if (e.key === 'Enter' || e.key === ' ') choose(document.activeElement);
      else if (e.key === 'Escape' || e.key === 'Tab') { menu.hidePopover(); trigger.focus(); if (e.key === 'Tab') return; }
      else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
        const next = [...nodes.slice(i + 1), ...nodes.slice(0, i + 1)].find((n) => n.getAttribute('aria-label').toLowerCase().startsWith(e.key.toLowerCase()));
        next?.focus();
      } else return;
      e.preventDefault();
    };
    const show = () => { if (!menu.matches(':popover-open')) menu.showPopover(); };
    const onContext = (e) => {
      e.preventDefault();
      const r = area.getBoundingClientRect();
      point = e.clientX || e.clientY ? [e.clientX, e.clientY] : [r.x + r.width / 2, r.y + r.height / 2];
      /* shown while the button is still down, its release would light-dismiss the menu */
      if (e.buttons) addEventListener('pointerup', () => setTimeout(show), { once: true });
      else show();
    };
    menu.addEventListener('toggle', onToggle);
    menu.addEventListener('keydown', onKey);
    menu.addEventListener('click', (e) => choose(e.target.closest('[role="menuitem"]')));
    menu.addEventListener('pointerover', (e) => e.target.closest('[role="menuitem"]')?.focus({ focusVisible: false }));
    area?.addEventListener('contextmenu', onContext);
    return { destroy() { area?.removeEventListener('contextmenu', onContext); trigger.removeAttribute('popovertarget'); menu.remove(); } };
  }
  window.radialMenu = radialMenu;
})();
