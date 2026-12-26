/* installationView(section) -> { go(index), destroy() }
   Adds previous and next, a "2 / 5" count, arrow keys and, with data-thumbs, thumbnails to a
   scroll-snap list of figures. Nothing advances by itself. */
(function () {
  const MAX = 40, SETTLE_MS = 120;
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const ARROW = { prev: 'M24 6H1M6 1 1 6l5 5', next: 'M0 6h23M18 1l5 5-5 5' };
  const arrow = (d) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 12');
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', d);
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(path);
    return svg;
  };

  globalThis.installationView = function installationView(root) {
    const track = root?.querySelector('.installation-view__track');
    const slides = track ? [...track.children] : [];
    if (!slides.length) throw new TypeError('installation-view: needs .installation-view__track with at least one slide');
    if (slides.length > MAX) throw new RangeError(`installation-view: at most ${MAX} views, got ${slides.length}`);

    track.tabIndex = 0;
    if (!track.hasAttribute('aria-label')) track.setAttribute('aria-label', root.getAttribute('aria-label') || 'Views');
    const none = { go() {}, destroy() { track.removeAttribute('tabindex'); } };
    if (slides.length === 1) return none;

    let at = 0, settle = 0, width = track.clientWidth;
    const bar = el('div', 'installation-view__bar');
    const step = (name, by) => {
      const button = el('button', 'installation-view__step');
      button.type = 'button';
      button.setAttribute('aria-label', `${name === 'prev' ? 'Previous' : 'Next'} view`);
      const label = el('span', '', name === 'prev' ? 'Previous' : 'Next');
      button.append(...(name === 'prev' ? [arrow(ARROW.prev), label] : [label, arrow(ARROW.next)]));
      button.addEventListener('click', () => go(at + by));
      return button;
    };
    const prev = step('prev', -1), next = step('next', 1);
    const count = el('div', 'installation-view__count');
    count.setAttribute('role', 'status'); // polite
    const shown = el('span'), spoken = el('span', 'installation-view__sr');
    shown.setAttribute('aria-hidden', 'true');
    count.append(shown, spoken);
    bar.append(prev, count, next);

    let thumbs = [], strip;
    if (root.hasAttribute('data-thumbs')) {
      strip = el('div', 'installation-view__thumbs');
      thumbs = slides.map((slide, i) => {
        const image = slide.querySelector('img');
        if (!image) throw new TypeError('installation-view: data-thumbs needs an <img> in every slide');
        const button = el('button'), small = el('img');
        button.type = 'button';
        button.setAttribute('aria-label', `Show view ${i + 1} of ${slides.length}`);
        small.src = image.currentSrc || image.src;
        small.alt = '';
        button.append(small);
        button.addEventListener('click', () => go(i));
        strip.append(button);
        return button;
      });
    }

    function mark(i) {
      at = i;
      const text = `${i + 1} / ${slides.length}`;
      if (shown.textContent !== text) {
        shown.textContent = text;
        spoken.textContent = `View ${i + 1} of ${slides.length}`;
      }
      prev.setAttribute('aria-disabled', String(i === 0));
      next.setAttribute('aria-disabled', String(i === slides.length - 1));
      thumbs.forEach((t, n) => (n === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
    }

    // offsets relative to the first slide are negative in right-to-left pages, which is what scrollLeft wants
    const offset = (i) => slides[i].offsetLeft - slides[0].offsetLeft;
    function scroll(i, behavior) { track.scrollTo({ left: offset(i), behavior }); }
    function go(i) {
      const to = Math.max(0, Math.min(slides.length - 1, i));
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches || parseFloat(getComputedStyle(root).getPropertyValue('--dur-2') || '1') === 0;
      mark(to);
      scroll(to, still ? 'instant' : 'smooth');
    }

    // a swipe or scrollbar: wait for it to stop, so passing slides are not announced
    const onScroll = () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        if (track.clientWidth !== width) return; // a resize moved it, not the reader
        const x = track.scrollLeft;
        mark(slides.reduce((best, _, i) => (Math.abs(offset(i) - x) < Math.abs(offset(best) - x) ? i : best), 0));
      }, SETTLE_MS);
    };
    const onKey = (e) => {
      const rtl = getComputedStyle(track).direction === 'rtl';
      const to = { ArrowLeft: at + (rtl ? 1 : -1), ArrowRight: at + (rtl ? -1 : 1), Home: 0, End: slides.length - 1 }[e.key];
      if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      go(to);
    };
    const resize = new ResizeObserver(() => { clearTimeout(settle); width = track.clientWidth; scroll(at, 'instant'); });

    track.addEventListener('scroll', onScroll, { passive: true });
    track.addEventListener('keydown', onKey);
    track.after(bar);
    if (strip) bar.after(strip);
    root.dataset.ready = '';
    mark(0);
    resize.observe(track);

    return {
      go,
      destroy() {
        clearTimeout(settle);
        resize.disconnect();
        track.removeEventListener('scroll', onScroll);
        track.removeEventListener('keydown', onKey);
        track.removeAttribute('tabindex');
        bar.remove();
        strip?.remove();
        delete root.dataset.ready;
      },
    };
  };
})();
