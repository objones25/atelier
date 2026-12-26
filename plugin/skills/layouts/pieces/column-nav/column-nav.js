/* column-nav: opens the <details> while the columns have room and folds it when they do not.
   columnNav(nav) wires one masthead and returns a function that stops. Every .column-nav on the page is wired on load.
   The CSS decides what "narrow" means (it shows the summary there), so the width lives in one place. */
(function () {
  function columnNav(nav) {
    const fold = nav.querySelector('details');
    const summary = fold?.querySelector('summary');
    if (!summary) throw new TypeError('column-nav: needs a <details> with a <summary>');
    let wide;
    // only a change of layout touches the fold, so a reader's own choice survives other resizes
    const watch = new ResizeObserver(() => {
      const now = getComputedStyle(summary).display === 'none';
      if (now !== wide) fold.open = wide = now;
    });
    watch.observe(nav);
    return () => watch.disconnect();
  }
  window.columnNav = columnNav;
  const init = () => document.querySelectorAll('.column-nav').forEach(columnNav);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
