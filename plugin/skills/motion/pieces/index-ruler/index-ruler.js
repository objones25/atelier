/* indexRuler(root, link, update) opens one item of an index and keeps the index beside it as a ruler.
     root     .index-ruler, holding .index-ruler__list and .index-ruler__page
     link     the <a> in the list to open, or null to go back to the list
     update   optional function that fills the page for that link (synchronous)
   Every row's rule shortens to a tick, and the row's .index-ruler__name travels to the .index-ruler__title.
   Positions are read as drawn, so a call during a move turns round from there. Under reduced motion it just changes. */
(function () {
  const ANIMATED_MAX = 60; // rows past this change without moving
  const before = new WeakMap(); // page scroll to return to

  // the stylesheet puts both knobs in real properties, so the browser has worked out any calc()
  const motion = (el) => { const s = getComputedStyle(el); return { duration: parseFloat(s.transitionDuration) * 1000, easing: s.transitionTimingFunction, fill: 'backwards', id: 'index-ruler' }; };
  const drawn = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, text: parseFloat(getComputedStyle(el).fontSize) * (r.width / (el.offsetWidth || 1)), opacity: +getComputedStyle(el).opacity };
  };
  const stop = (el) => el.getAnimations().forEach((a) => a.id === 'index-ruler' && a.cancel());

  window.indexRuler = function indexRuler(root, link, update) {
    const links = [...root.querySelectorAll('.index-ruler__list a')], title = root.querySelector('.index-ruler__title'), page = root.querySelector('.index-ruler__page');
    if (link && !links.includes(link)) throw new Error('index-ruler: the link is not in this list');
    for (const a of links) if (!a.querySelector('.index-ruler__tick')) {
      const tick = document.createElement('span'); tick.className = 'index-ruler__tick'; a.append(tick);
    }
    const tick = (a) => a.querySelector('.index-ruler__tick'), cells = (a) => [...a.children].filter((c) => !c.matches('.index-ruler__tick'));
    const was = links.find((a) => a.hasAttribute('aria-current')) ?? null;
    if (link === was) { update?.(); return; }

    const moving = links.slice(0, ANIMATED_MAX), name = (a) => a.querySelector('.index-ruler__name');
    const from = moving.map((a) => ({ tick: drawn(tick(a)), cells: cells(a).map(drawn) }));
    const word = was ? drawn(title) : drawn(name(link));
    const body = [...page.children].filter((c) => c !== title);

    const height = root.offsetHeight, active = document.activeElement;
    const ours = !!link || !active || active === document.body || root.contains(active); // closing takes nothing from another part of the page
    if (!was) before.set(root, [scrollX, scrollY]);
    root.toggleAttribute('data-open', !!link);
    for (const a of links) a === link ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    update?.();
    if (link) { if (root.getBoundingClientRect().top < 0) root.scrollIntoView(); } else if (ours) scrollTo(...before.get(root) ?? [scrollX, scrollY]);
    if (ours) (link ? title : was).focus({ preventScroll: true });

    [root, title, ...body, ...moving.flatMap((a) => [tick(a), ...cells(a)])].forEach(stop);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timing = motion(root), scale = root.getBoundingClientRect().width / root.offsetWidth || 1; // an ancestor may be scaled
    const play = (el, frames, extra) => el.animate(frames, { ...timing, ...extra });
    const shift = (a, b) => `translate(${(a.left - b.left) / scale}px, ${(a.top - b.top) / scale}px)`;
    const travel = (a, el) => { const b = drawn(el); play(el, [{ transform: `${shift(a, b)} scale(${a.text / b.text})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }]); };

    play(root, [{ height: `${height}px` }, { height: `${root.offsetHeight}px` }]); // what follows moves with the list
    const ends = moving.map((a) => ({ tick: drawn(tick(a)), cells: cells(a).map(drawn) })); // read everything, then animate
    moving.forEach((a, i) => {
      const [x, y] = [from[i].tick, ends[i].tick];
      play(tick(a), [{ transform: `${shift(x, y)} scaleX(${x.width / (y.width || 1)})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }]);
      if (was && link) return;
      cells(a).forEach((c, k) => {
        if (c === name(link ?? was) && (link ?? was) === a) return;
        const start = { opacity: from[i].cells[k].opacity, transform: shift(from[i].cells[k], ends[i].cells[k]) };
        // words are gone before the rows close on them, and come back once there is room
        play(c, link ? [start, { opacity: 0, offset: 0.3 }, { opacity: 0, transform: 'none' }] : [start, { opacity: start.opacity, offset: 0.5 }, { opacity: 1, transform: 'none' }]);
      });
    });
    if (!link) { travel(word, name(was)); return; }
    if (!was) {
      travel(word, title);
      body.forEach((c) => play(c, [{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: timing.duration * 1.5 }));
      return;
    }
    const step = links.indexOf(link) > links.indexOf(was) ? 24 : -24; // further down the ruler arrives from below
    [title, ...body].forEach((c) => play(c, [{ opacity: 0, transform: `translateY(${step}px)` }, { opacity: 1, transform: 'none' }], { duration: timing.duration / 2 }));
  };
})();
