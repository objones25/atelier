/* clauses(root = document) -> { destroy() }
   Numbers nested <ol class="clauses"> lists as 4, (2), (a), (i), turns each number into a link to that clause,
   and adds a copy-link button. Each <li> needs an id written in the HTML, so links survive later edits. */
(function (g) {
  const DEPTH_MAX = 4;
  const roman = (n) => {
    let out = '';
    for (const [v, r] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) {
      while (n >= v) { out += r; n -= v; }
    }
    return out;
  };
  // after (z) come (aa), (bb), as statutes do it
  const letter = (n) => String.fromCharCode(97 + ((n - 1) % 26)).repeat(Math.ceil(n / 26));
  const LEVELS = [String, (n) => `(${n})`, (n) => `(${letter(n)})`, (n) => `(${roman(n)})`];

  /* number([{ id, value?, children }]) -> [{ id, label, cite }] in document order */
  const number = (tree) => {
    const out = [], seen = new Set();
    const walk = (items, depth, parent) => {
      if (items.length && depth >= DEPTH_MAX) throw new Error(`clauses: more than four levels under ${parent}`);
      let n = 0;
      for (const { id, value, children = [] } of items) {
        n = value ?? n + 1;
        if (!Number.isInteger(n) || n < 1) throw new RangeError(`clauses: clause numbers start at 1, got ${value}`);
        const label = LEVELS[depth](n), cite = parent + label;
        if (!id) throw new Error(`clauses: clause ${cite} has no id`);
        if (seen.has(id)) throw new Error(`clauses: two clauses share the id "${id}"`);
        seen.add(id);
        out.push({ id, label, cite });
        walk(children, depth + 1, cite);
      }
    };
    walk(tree, 0, '');
    return out;
  };

  /* the DOM as that tree; a list's start and an item's value work as they do natively */
  const read = (list, flat) => [...list.children].filter((c) => c.tagName === 'LI').map((li, i) => {
    flat.push(li);
    const value = li.hasAttribute('value') ? Number(li.getAttribute('value')) : i === 0 && list.hasAttribute('start') ? Number(list.getAttribute('start')) : undefined;
    return { id: li.id, value, children: [...li.querySelectorAll(':scope > ol')].flatMap((ol) => read(ol, flat)) };
  });

  const el = (tag, cls, attrs = {}) => {
    const node = document.createElement(tag);
    node.className = cls;
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const icon = (d) => `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const LINK = 'M6.5 9.5l3-3M7 4.5l1.2-1.2a3.2 3.2 0 014.5 4.5L11.5 9M9 11.5l-1.2 1.2a3.2 3.2 0 01-4.5-4.5L4.5 7';
  const DONE = 'M3 8.5l3.2 3L13 4.5';

  g.clauses = (root = globalThis.document) => {
    const lists = [...root.querySelectorAll('ol.clauses')].filter((l) => !l.parentElement.closest('ol.clauses'));
    // every list is read and checked before any is changed
    const plans = lists.map((list) => { const items = []; return { list, items, numbers: number(read(list, items)) }; });
    const listening = new AbortController();
    const undo = [() => listening.abort()];
    for (const { list, items, numbers } of plans) {
      const status = el('p', 'clauses__status', { role: 'status' });
      list.after(status);
      const inner = [list, ...list.querySelectorAll('li > ol')];
      // list-style: none drops list semantics in Safari unless the role is restated
      inner.forEach((ol) => { ol.setAttribute('role', 'list'); ol.classList.add('clauses__list'); });
      undo.push(() => { status.remove(); inner.forEach((ol) => { ol.removeAttribute('role'); ol.classList.remove('clauses__list'); }); });

      items.forEach((li, i) => {
        const { id, label, cite } = numbers[i];
        const link = el('a', 'clauses__number', { href: `#${id}`, 'aria-label': `Clause ${cite}` });
        link.textContent = label;
        const copy = el('button', 'clauses__copy', { type: 'button', 'aria-label': `Copy link to clause ${cite}`, title: `Copy link to ${cite}` });
        copy.innerHTML = icon(LINK);
        let reset = 0;
        copy.addEventListener('click', async () => {
          clearTimeout(reset);
          try {
            await navigator.clipboard.writeText(new URL(`#${id}`, location.href).href);
            copy.innerHTML = icon(DONE);
            status.classList.remove('clauses__status--failed');
            status.textContent = `Link to clause ${cite} copied`;
            reset = setTimeout(() => { copy.innerHTML = icon(LINK); status.textContent = ''; }, 2000);
          } catch (error) {
            console.warn('clauses: clipboard refused', error);
            status.classList.add('clauses__status--failed');
            status.textContent = `Couldn't copy the link to ${cite}. Right-click its number instead.`;
          }
        }, { signal: listening.signal });
        li.prepend(link);
        // before the sub-clauses, so it is tabbed to with its own clause
        li.insertBefore(copy, li.querySelector(':scope > ol'));
        undo.push(() => { clearTimeout(reset); link.remove(); copy.remove(); });
      });
    }
    return { destroy() { undo.splice(0).forEach((f) => f()); } };
  };
  g.clauses.number = number;
})(globalThis);
