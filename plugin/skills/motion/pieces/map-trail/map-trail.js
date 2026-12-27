/* mapTrail(root, { page }) turns an open site map into the breadcrumb of the page chosen from it, and back.
     root   .map-trail, holding .map-trail__bar and a .map-trail__map of columns, each a .map-trail__section heading and links
     page   what sits below and slides with the header; default root.nextElementSibling
   Returns { show(link | null, update), toggle(), destroy() }. show(null) is the home page, where the map is always open.
   Positions are read as drawn, so a call during a move turns round from there. Under reduced motion it just changes. */
(function () {
  let serial = 0;
  const drawn = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, text: parseFloat(getComputedStyle(el).fontSize) * (r.width / (el.offsetWidth || 1)) }; };
  const stop = (el) => el.getAnimations().forEach((a) => a.id === 'map-trail' && a.cancel());

  window.mapTrail = function mapTrail(root, { page = root.nextElementSibling } = {}) {
    const bar = root.querySelector('.map-trail__bar'), map = root.querySelector('.map-trail__map');
    if (!bar || !map) throw new Error('map-trail: needs a .map-trail__bar and a .map-trail__map');
    const make = (tag, cls, text = '') => { const el = document.createElement(tag); el.className = cls; el.textContent = text; return el; };
    const slashes = [make('span', 'map-trail__slash', '/'), make('span', 'map-trail__slash', '/')], up = make('button', 'map-trail__up'), here = make('span', 'map-trail__here'), toggleButton = make('button', 'map-trail__toggle');
    slashes.forEach((s) => s.setAttribute('aria-hidden', 'true')); here.setAttribute('aria-current', 'page');
    up.type = toggleButton.type = 'button';
    const ownId = !map.id; if (ownId) map.id = `map-trail-${++serial}`;
    toggleButton.setAttribute('aria-controls', map.id);
    const path = [...slashes, up, here], steps = [up, here].map((word, i) => { const step = make('span', 'map-trail__step'); step.append(slashes[i], word); return step; }); // a slash wraps with its word
    bar.append(...steps, toggleButton);
    const heading = (link) => link.closest('.map-trail__map > *').querySelector('.map-trail__section');
    const words = [...map.querySelectorAll('.map-trail__section, a')];
    let at = null, open = true, leaving = null;

    function draw() {
      const shut = !open, losing = shut && map.contains(document.activeElement);
      root.toggleAttribute('data-shut', shut); map.inert = shut;
      steps.forEach((el) => { el.hidden = !shut; });
      toggleButton.hidden = !at; toggleButton.textContent = open ? 'Close map' : 'Site map'; toggleButton.setAttribute('aria-expanded', open);
      for (const w of words) w === at ? w.setAttribute('aria-current', 'page') : w.removeAttribute('aria-current');
      if (losing) toggleButton.focus({ preventScroll: true }); // the map it was in can no longer hold it
      if (at) { up.textContent = heading(at).textContent; here.textContent = at.textContent; }
    }
    function move(next, nextOpen, update) {
      const wasOpen = open, lit = next ?? at, other = words.find((w) => lit && w !== lit && w !== heading(lit));
      const from = lit && (wasOpen ? [drawn(heading(lit)), drawn(lit)] : [drawn(up), drawn(here)]);
      const seen = leaving ? +getComputedStyle(map).opacity : wasOpen && other ? +getComputedStyle(other).opacity : 0; // how much of the map shows now
      const pageFrom = page && drawn(page), changed = next !== at;

      at = next; open = nextOpen || !next; draw(); update?.();
      [...words, ...path, map, ...(page ? [page] : [])].forEach(stop);
      root.removeAttribute('data-leaving'); leaving = null;
      const style = getComputedStyle(root); // the stylesheet puts both knobs in real properties, so any calc() is worked out
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const timing = { id: 'map-trail', fill: 'backwards', duration: parseFloat(style.transitionDuration) * 1000, easing: style.transitionTimingFunction };
      const scale = root.getBoundingClientRect().width / root.offsetWidth || 1; // an ancestor may be scaled
      const travel = (a, el, frame = {}) => { const b = drawn(el); el.animate([{ transform: `translate(${(a.left - b.left) / scale}px, ${(a.top - b.top) / scale}px) scale(${(a.text ?? 1) / (a.text ? b.text : 1)})`, transformOrigin: '0 0', ...frame }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], timing); };

      if (page) travel({ left: pageFrom.left, top: pageFrom.top }, page, changed ? { opacity: 0 } : {});
      if (open === wasOpen || !lit) return;
      if (open) {
        for (const w of words) if (w !== lit && w !== heading(lit)) w.animate([{ opacity: seen }, { opacity: seen, offset: 0.55 }, { opacity: 1 }], timing);
        travel(from[0], heading(lit)); travel(from[1], lit);
        return;
      }
      travel(from[0], up); travel(from[1], here);
      slashes.forEach((s) => s.animate([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], timing));
      // the words not taken fade where they stood
      root.setAttribute('data-leaving', ''); map.style.setProperty('--map-trail-top', `${bar.offsetTop + bar.offsetHeight}px`);
      for (const w of words) w.toggleAttribute('data-taken', w === lit || w === heading(lit));
      const fade = leaving = map.animate([{ opacity: seen }, { opacity: 0 }], { ...timing, fill: 'both', duration: timing.duration / 2 });
      fade.onfinish = () => { if (leaving !== fade) return; leaving = null; root.removeAttribute('data-leaving'); fade.cancel(); };
    }
    const toggle = () => { if (at) move(at, !open); };
    const openAtSection = () => { const link = at; move(at, true); link.focus({ preventScroll: true }); };
    toggleButton.addEventListener('click', toggle); up.addEventListener('click', openAtSection);
    draw();
    return {
      show(link, update) {
        if (link && !words.includes(link)) throw new Error('map-trail: the link is not in this map');
        move(link, false, update);
      },
      toggle,
      destroy() {
        [...words, map, ...(page ? [page] : [])].forEach(stop); [...steps, toggleButton].forEach((el) => el.remove());
        words.forEach((w) => { w.removeAttribute('aria-current'); w.removeAttribute('data-taken'); });
        map.inert = false; map.style.removeProperty('--map-trail-top'); if (ownId) map.removeAttribute('id');
        root.removeAttribute('data-shut'); root.removeAttribute('data-leaving');
      },
    };
  };
})();
