/* barList(element, { speed: 220 }) -> { measure, destroy }
   Finds titles that do not fit one line and lets hover slide them. speed is in px per second.
   Without motion (reduced motion, a touch screen, a theme with no durations) titles simply wrap. */
(function () {
  const TIME_MIN_S = 0.6, TIME_MAX_S = 8;

  globalThis.barList = function barList(list, { speed = 220 } = {}) {
    if (!(list instanceof Element)) throw new TypeError('bar-list: barList needs the list element');
    if (!(speed > 0)) throw new RangeError(`bar-list: speed must be above 0, got ${speed}`);
    const media = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
    const rows = () => list.querySelectorAll('.bar-list__row');
    let gone = false;

    function clear() {
      delete list.dataset.barListSlide;
      for (const row of rows()) {
        row.removeAttribute('data-overflow');
        row.style.removeProperty('--bar-list-shift');
        row.style.removeProperty('--bar-list-time');
      }
    }

    function measure() {
      if (gone) return; // fonts can finish loading after destroy()
      // parseFloat('0ms') is 0: brutalist and reduced-motion tokens turn the slide off
      if (!media.matches || parseFloat(getComputedStyle(list).getPropertyValue('--dur-2') || '1') === 0) { clear(); return; }
      list.dataset.barListSlide = '';
      list.dataset.barListMeasure = ''; // one line for every row, the focused one too, while reading widths
      for (const row of rows()) {
        const title = row.querySelector('.bar-list__title'), strip = row.querySelector('.bar-list__strip');
        const shift = Math.ceil(strip.offsetWidth - title.clientWidth);
        row.toggleAttribute('data-overflow', shift > 1);
        row.style.setProperty('--bar-list-shift', `${Math.max(0, shift)}px`);
        row.style.setProperty('--bar-list-time', `${Math.min(TIME_MAX_S, Math.max(TIME_MIN_S, shift / speed)).toFixed(2)}s`);
      }
      delete list.dataset.barListMeasure;
    }

    const resize = new ResizeObserver(measure);
    resize.observe(list);
    for (const strip of list.querySelectorAll('.bar-list__strip')) resize.observe(strip);
    media.addEventListener('change', measure);
    const offTheme = globalThis.atelier?.onTheme(measure);
    document.fonts.ready.then(measure);
    measure();

    return {
      measure,
      destroy() { gone = true; resize.disconnect(); media.removeEventListener('change', measure); offTheme?.(); clear(); },
    };
  };
})();
