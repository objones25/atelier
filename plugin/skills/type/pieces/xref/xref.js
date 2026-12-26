/* xref(root = document) -> { destroy() }
   Numbers every [data-xref="figure|table|section|…"] inside root in document order, writes "Figure 3" into its caption
   or heading, and writes the same words into each <a data-xref-to="id">. A missing target throws before anything changes. */
(function (g) {
  /* plan([{ id, kind }], [referenced id]) -> { labels, refs } */
  const plan = (targets, refs) => {
    const count = new Map(), byId = new Map();
    const labels = targets.map(({ id, kind }) => {
      if (!kind) throw new Error(`xref: target "${id}" has no kind; write data-xref="figure"`);
      const n = (count.get(kind) ?? 0) + 1;
      count.set(kind, n);
      const label = `${kind[0].toUpperCase()}${kind.slice(1)} ${n}`;
      if (id) {
        if (byId.has(id)) throw new Error(`xref: two targets share the id "${id}"`);
        byId.set(id, label);
      }
      return label;
    });
    return {
      labels,
      refs: refs.map((id) => {
        if (!byId.has(id)) throw new Error(`xref: no target with id "${id}"`);
        return byId.get(id);
      }),
    };
  };

  const HEADING = 'h1, h2, h3, h4, h5, h6';
  const holder = (target) => {
    const own = [...target.querySelectorAll('[data-xref-label]')].find((el) => el.closest('[data-xref]') === target);
    const found = own ?? target.querySelector(`:scope > figcaption, :scope > caption, :scope > :is(${HEADING})`) ?? (target.matches(HEADING) ? target : null);
    if (!found) throw new Error(`xref: "${target.id}" has no caption, heading or [data-xref-label] to hold its number`);
    return found;
  };

  g.xref = (root = globalThis.document) => {
    const targets = [...root.querySelectorAll('[data-xref]')];
    const links = [...root.querySelectorAll('a[data-xref-to]')];
    const { labels, refs } = plan(targets.map((t) => ({ id: t.id, kind: t.dataset.xref })), links.map((a) => a.dataset.xrefTo));
    const holders = targets.map(holder);
    const undo = [];
    targets.forEach((target, i) => {
      const label = document.createElement('span');
      label.className = 'xref__label';
      label.textContent = `${labels[i]}.`;
      const gap = document.createTextNode(' ');
      holders[i].prepend(label, gap);
      const added = !target.hasAttribute('tabindex');
      if (added) target.tabIndex = -1; // following a reference moves focus here
      target.classList.add('xref__target');
      undo.push(() => {
        label.remove(); gap.remove();
        if (added) target.removeAttribute('tabindex');
        target.classList.remove('xref__target');
      });
    });
    links.forEach((a, i) => {
      const before = { text: a.textContent, href: a.getAttribute('href') };
      a.textContent = refs[i];
      a.setAttribute('href', `#${a.dataset.xrefTo}`);
      a.classList.add('xref__ref');
      undo.push(() => {
        a.textContent = before.text;
        if (before.href === null) a.removeAttribute('href'); else a.setAttribute('href', before.href);
        a.classList.remove('xref__ref');
      });
    });
    return { destroy() { undo.splice(0).forEach((f) => f()); } };
  };
  g.xref.plan = plan;
})(globalThis);
