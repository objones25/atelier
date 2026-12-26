/* Load in <head> as a classic script: pagereveal fires before the first paint.
   Mark the title on each side with data-page-morph. On a list, put it inside the link to the detail page.
   Where cross-document view transitions are unsupported, neither event carries one and this does nothing. */
(function () {
  const same = (a, b) => a.origin === b.origin && a.pathname === b.pathname && a.search === b.search;
  // the title linked to the other page; failing that, this page's own unlinked title
  function pick(other) {
    const all = [...document.querySelectorAll('[data-page-morph]')];
    return all.find((n) => n.closest('a[href]') && same(new URL(n.closest('a[href]').href), other)) || all.find((n) => !n.closest('a[href]'));
  }
  async function name(transition, url) {
    const node = url && pick(new URL(url));
    if (!node) return;
    node.style.viewTransitionName = 'page-morph';
    // cleared afterwards, or a page restored by Back would keep it and collide with the next one
    try { await transition.finished; } catch (e) {
      // a navigation that is called off skips the transition; that is not a failure
      if (e.name !== 'AbortError') throw e;
    } finally { node.style.viewTransitionName = ''; }
  }
  addEventListener('pageswap', (e) => { if (e.viewTransition) name(e.viewTransition, e.activation?.entry?.url); });
  addEventListener('pagereveal', (e) => { if (e.viewTransition) name(e.viewTransition, navigation.activation?.from?.url); });
})();
