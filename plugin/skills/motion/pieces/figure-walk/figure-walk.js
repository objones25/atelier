/* figureWalk(root, { min, max }) lets a small table turn into a chart: each figure slides along its own row to its value.
     root       .figure-walk around a <table>: a heading column, then one or two columns of figures
     min, max   ends of the scale; by default a round scale that starts at zero and covers the data
   Returns { show('table' | 'chart'), destroy() }. figureWalk.scale(values, { min, max }) gives the scale alone.
   The movement is CSS transitions, so a second call turns round midway and reduced motion lands at once. */
(function () {
  const STEPS_MAX = 4;
  // the whole cell has to be one figure: sign, currency, digits with comma thousands, unit
  const FIGURE = /^([-\u2212]?)(\p{Sc}?)(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d*\.\d+|\d+)(\s?[\p{L}%\u2030\u00b0/]\D*)?$/u;
  const parse = (text) => { const m = FIGURE.exec(text.trim()); return m && { value: (m[1] ? -1 : 1) * Number(m[3].replaceAll(',', '')), before: m[2], after: m[4] ?? '' }; };

  function scale(values, { min, max } = {}) {
    if (!values.length) throw new Error('figure-walk: no figures to draw');
    const lo = min ?? Math.min(0, ...values), hi = max ?? Math.max(0, ...values);
    if (!(hi > lo)) throw new Error(`figure-walk: the scale runs from ${lo} to ${hi}`);
    const raw = (hi - lo) / STEPS_MAX, ten = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find((s) => s * ten >= raw * 0.999) * ten;
    const a = Math.floor(lo / step + 1e-9), b = Math.ceil(hi / step - 1e-9), tidy = (n) => Number((n * step).toPrecision(12));
    const ticks = Array.from({ length: b - a + 1 }, (_, i) => tidy(a + i)).filter((t) => (min === undefined || t >= min) && (max === undefined || t <= max));
    return { min: min ?? tidy(a), max: max ?? tidy(b), ticks };
  }

  function figureWalk(root, { min, max } = {}) {
    if (root.hasAttribute('data-form')) throw new Error('figure-walk: already set up; destroy() it first');
    const table = root.querySelector('table'), head = table.tHead.rows[0], rows = [...table.tBodies[0].rows], columns = head.cells.length - 1;
    if (columns !== 1 && columns !== 2) throw new Error(`figure-walk: takes one or two columns of figures, not ${columns}`);
    if (table.tFoot || table.tBodies.length > 1) throw new Error('figure-walk: takes one tbody and no tfoot');
    if (rows.some((r) => r.cells.length !== columns + 1)) throw new Error(`figure-walk: every row needs ${columns + 1} cells`);
    let unit = null;
    const data = rows.map((r) => [...r.cells].slice(1).map((c) => {
      if (/^\s*[-\u2013\u2014]?\s*$/.test(c.textContent)) return null;
      const f = parse(c.textContent);
      if (!f) throw new Error(`figure-walk: "${c.textContent.trim()}" is not a figure; leave a missing one empty or use a dash`);
      unit ??= f;
      if (f.before !== unit.before || f.after.trim() !== unit.after.trim()) throw new Error(`figure-walk: "${c.textContent.trim()}" needs the same unit as the rest; one scale takes one unit`);
      return f.value;
    }));
    const values = data.flat().filter((v) => v !== null), { min: lo, max: hi, ticks } = scale(values, { min, max });
    const off = values.find((v) => v < lo || v > hi);
    if (off !== undefined) throw new Error(`figure-walk: ${off} is outside the scale, ${lo} to ${hi}`);
    if (columns === 1 && (lo > 0 || hi < 0)) throw new Error('figure-walk: one column draws bars, so its scale has to include zero');
    const share = (v) => (v - lo) / (hi - lo);
    const label = (t) => `${t < 0 ? '\u2212' : ''}${unit.before}${Math.abs(t).toLocaleString('en', { maximumFractionDigits: 6 })}${unit.after}`;

    const undo = [], set = (el, name, value) => { const old = el.getAttribute(name); undo.push(() => (old === null ? el.removeAttribute(name) : el.setAttribute(name, old))); el.setAttribute(name, value); };
    const mark = (parent, cls, vars) => { const el = document.createElement('span'); el.className = `figure-walk__${cls}`; for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v); parent.append(el); return el; };
    // the rows are laid out as blocks, which can cost a table its meaning, so say it outright
    set(table, 'role', 'table'); [table.tHead, table.tBodies[0]].forEach((g) => set(g, 'role', 'rowgroup'));
    [head, ...rows].forEach((r) => { set(r, 'role', 'row'); [...r.cells].forEach((c, i) => set(c, 'role', r === head ? 'columnheader' : i ? 'cell' : 'rowheader')); });

    const place = (r, values) => {
      const known = values.filter((v) => v !== null);
      [...r.cells].slice(1).forEach((c, i) => {
        const v = values[i], high = known.length < 2 || v > values[1 - i] || (v === values[1 - i] && i === 1);
        set(c, 'data-side', v === null ? 'none' : high ? 'right' : 'left');
        set(c, 'style', `${c.getAttribute('style') ?? ''};--col:${(i + 1) / columns};--x:${v === null ? 0 : share(v)}`);
      });
      return known;
    };
    place(head, data.find((d) => !d.includes(null)) ?? data[0]); // the headings go with the first full row
    const added = rows.map((r, k) => {
      const known = place(r, data[k]), box = document.createElement('span');
      box.className = 'figure-walk__marks'; box.setAttribute('aria-hidden', 'true');
      const ends = columns === 1 && known.length ? [0, known[0]] : known; // one column is a bar from zero
      if (ends.length === 2) mark(box, 'span', { '--x': share(Math.min(...ends)), '--w': Math.abs(share(ends[1]) - share(ends[0])), '--from': ends[1] >= ends[0] ? '0%' : '100%' });
      data[k].forEach((v, i) => { if (v !== null) mark(box, 'dot', { '--x': share(v) }).toggleAttribute('data-last', i === columns - 1); });
      r.cells[0].append(box); return box;
    });
    const axis = document.createElement('div'); axis.className = 'figure-walk__axis'; axis.setAttribute('aria-hidden', 'true'); axis.style.setProperty('--rows', rows.length);
    for (const t of ticks) mark(axis, 'tick', { '--x': share(t) }).append(Object.assign(document.createElement('span'), { textContent: label(t) }));
    root.append(axis); added.push(axis);
    set(root, 'data-form', 'table');
    root.getBoundingClientRect(); set(root, 'data-ready', ''); // laid out first, so setting up is not itself a move
    return {
      show(form) {
        if (!undo.length) throw new Error('figure-walk: destroyed');
        if (form !== 'table' && form !== 'chart') throw new Error(`figure-walk: "${form}" is not table or chart`);
        root.dataset.form = form;
      },
      destroy() { added.forEach((el) => el.remove()); undo.reverse().forEach((f) => f()); undo.length = 0; },
    };
  }
  figureWalk.scale = scale;
  window.figureWalk = figureWalk;
})();
