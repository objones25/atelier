/* set matrix: which combinations of sets occur, and how often. Counts are exclusive: each item is
   counted once, in the combination of exactly its sets. Needs viz-core.js.
   atelierViz.setMatrix([{id?, sets}] | [{sets, count}], {sets?, sort?, top?, picked?, noun?, title?, asOf?}) -> <figure> */
(function (g) {
  const v = g.atelierViz;
  const SETS_MAX = 20, ROWS_MAX = 100000;
  const num = new Intl.NumberFormat('en-US');
  const pct = (part, all) => (all ? `${part && part / all < 0.005 ? '<1' : Math.round((100 * part) / all)}%` : 'no share');
  /* `noun` is the plural. shortcut: the singular drops -s or -ies; take a pair if a noun ever needs it */
  const counter = (noun) => (n) => `${num.format(n)} ${n === 1 ? noun.replace(/ies$/, 'y').replace(/s$/, '') : noun}`;

  v.setCounts = (input, { sets: declared, sort = 'size', top = 12, noun = 'items' } = {}) => {
    const items_ = counter(noun);
    if (!Array.isArray(input) || input.length > ROWS_MAX) throw new TypeError(`setCounts: an array of at most ${ROWS_MAX} rows`);
    if (sort !== 'size' && sort !== 'degree') throw new RangeError(`setCounts: sort is 'size' or 'degree', got ${sort}`);
    if (!Number.isInteger(top) || top < 1) throw new RangeError(`setCounts: top is a whole number from 1, got ${top}`);
    const names = declared ? [...declared] : [];
    const counted = input.some((r) => r?.count !== undefined);
    const byKey = new Map(), ids = new Set();
    let unknown = 0;
    input.forEach((r, i) => {
      const bad = (why) => { throw new TypeError(`row ${i + 1}: ${why}`); };
      if (counted && r?.count === undefined) bad('has no count, though other rows do');
      if (counted && r.count !== null && !(Number.isInteger(r.count) && r.count >= 0)) bad(`count is a whole number from 0, or null, got ${r.count}`);
      if (r?.id !== undefined) { if (ids.has(r.id)) bad(`repeats id ${r.id}`); ids.add(r.id); }
      if (r?.sets === null && !counted) return unknown++;
      if (!Array.isArray(r?.sets) || !r.sets.every((s) => typeof s === 'string' && s)) bad('sets is an array of names ([] for no set)');
      if (new Set(r.sets).size !== r.sets.length) bad('names a set twice');
      for (const s of r.sets) {
        if (names.includes(s)) continue;
        if (declared) bad(`${s} is not one of the declared sets`);
        names.push(s);
      }
      if (names.length > SETS_MAX) bad(`more than ${SETS_MAX} sets; group the small ones first`);
      const members = [...r.sets].sort((a, b) => names.indexOf(a) - names.indexOf(b));
      const key = JSON.stringify(members);
      if (counted) {
        if (byKey.has(key)) bad(`repeats the combination ${members.join(' + ') || 'no set'}`);
        byKey.set(key, { sets: members, count: r.count });
      } else {
        const c = byKey.get(key) || byKey.set(key, { sets: members, count: 0 }).get(key);
        c.count++;
      }
    });

    const combos = [...byKey.values()];
    const gaps = combos.filter((c) => c.count === null).map((c) => c.sets.join(' + ') || 'no set');
    const order = (c) => c.sets.map((s) => String(names.indexOf(s)).padStart(2, '0')).join();
    const bySize = (a, b) => b.count - a.count || a.sets.length - b.sets.length || order(a).localeCompare(order(b));
    const all = combos.filter((c) => c.sets.length && c.count).sort(bySize);
    const none = byKey.get('[]')?.count ?? 0;
    // the largest are kept whatever the sort, so the ones left out are always the smallest
    const kept = all.slice(0, top);
    if (sort === 'degree') kept.sort((a, b) => a.sets.length - b.sets.length || bySize(a, b));
    const more = { combos: all.length - kept.length, items: all.slice(top).reduce((n, c) => n + c.count, 0) };
    const sets = names.map((name) => ({ name, total: all.reduce((n, c) => n + (c.sets.includes(name) ? c.count : 0), 0) }));
    const total = none + all.reduce((n, c) => n + c.count, 0);

    const best = all.filter((c) => c.count === all[0].count);
    const text = [
      total ? `${items_(total)} in ${names.length} set${names.length === 1 ? '' : 's'}.` : `No ${noun} with known membership, so no combination can be counted.`,
      all.length ? `${best.length > 1 ? 'Joint most common' : 'Most common'}${gaps.length || unknown ? ' of those counted' : ''}: ${best.map((c) => c.sets.join(' + ')).join(' and ')}${best.length > 1 ? ', each' : ','} ${num.format(best[0].count)} (${pct(best[0].count, total)}).` : '',
      none ? `${items_(none)} ${none === 1 ? 'is' : 'are'} in no set.` : '',
      more.combos ? `${more.combos} more combination${more.combos === 1 ? '' : 's'}, ${items_(more.items)}, not drawn.` : '',
      gaps.length ? `No count for ${gaps.join(' and ')}: totals and shares leave it out.` : '',
      unknown ? `${items_(unknown)} with unknown membership left out.` : '',
      total ? `Each ${items_(1).slice(2)} is counted once, in exactly its combination.` : '',
    ].filter(Boolean).join(' ');
    const missing = combos.filter((c) => c.count === null && c.sets.length);
    return { sets, combos: kept, all, missing, more, none, unknown, gaps, total, state: !total || gaps.length || unknown ? 'cannot-tell' : 'info', text };
  };

  /* of the items in `name`, how many are also in each other set (not exclusive) */
  v.setShares = ({ sets, all }, name) => {
    const own = sets.find((s) => s.name === name);
    if (!own) throw new RangeError(`setShares: no set called ${name}`);
    return Object.fromEntries(sets.filter((s) => s !== own).map((s) => {
      const count = all.reduce((n, c) => n + (c.sets.includes(name) && c.sets.includes(s.name) ? c.count : 0), 0);
      return [s.name, { count, share: own.total ? count / own.total : null }];
    }));
  };

  v.setMatrix = (input, opts = {}) => {
    const { title, asOf, picked = null, noun = 'items' } = opts;
    const items_ = counter(noun);
    let sort = opts.sort || 'size';
    let r = v.setCounts(input, opts);
    const fig = v.figure('sets', title || 'Combinations of sets', title);
    v.finding(fig, { state: r.state, text: r.text, asOf });
    if (picked !== null && !r.sets.some((s) => s.name === picked)) throw new RangeError(`setMatrix: picked ${picked} is not one of the sets`);
    if (!r.sets.length) {
      v.html('div', { class: 'sets__empty' }, fig, 'No combinations to draw');
      v.table(fig, ['Combination', 'Items'], []);
      return fig;
    }

    const controls = v.html('div', { class: 'sets__sort', role: 'group', 'aria-label': 'Order of combinations' }, fig);
    v.html('span', { class: 'viz__sub', 'aria-hidden': 'true' }, controls, 'Order by');
    const sorts = [['size', 'size'], ['degree', 'number of sets']].map(([key, label]) => {
      const button = v.html('button', { type: 'button', 'aria-pressed': String(key === sort) }, controls, label);
      button.addEventListener('click', () => { sort = key; r = v.setCounts(input, { ...opts, sort }); draw(); });
      return [key, button];
    });
    const clear = v.html('button', { type: 'button', class: 'sets__clear' }, controls, 'Clear pick');
    const HINT = 'Point at, focus or press a set name to light every combination that holds it.';
    const scroll = v.html('div', { class: 'sets__scroll' }, fig);
    const grid = v.html('div', { class: 'sets__grid' }, scroll);
    const said = v.html('p', { class: 'sets__shares', 'aria-live': 'polite' }, fig);
    const marks = v.html('div', { hidden: '' }, fig); // holds what v.marks adds, so a redraw drops it

    const max = Math.max(1, ...r.sets.map((s) => s.total));
    let pinned = picked, lit = picked, combos = [];
    const rows = r.sets.map((s, i) => {
      const button = v.html('button', { type: 'button', class: 'sets__set', 'data-set': s.name, 'aria-pressed': 'false', style: `--i:${i}` }, grid);
      v.html('span', { class: 'sets__index viz__num', 'aria-hidden': 'true' }, button, String(i + 1));
      const who = v.html('span', { class: 'sets__who' }, button);
      v.html('span', { class: 'sets__name' }, who, s.name);
      const share = v.html('span', { class: 'sets__share viz__num' }, who);
      v.html('span', { class: 'sets__total viz__num' }, button, (r.missing.some((c) => c.sets.includes(s.name)) ? '≥' : '') + num.format(s.total));
      const bar = v.html('span', { class: 'sets__size', 'aria-hidden': 'true', style: `--f:${s.total / max}` }, button);
      const hit = v.html('i', {}, bar);
      button.addEventListener('pointerenter', () => pick(s.name));
      button.addEventListener('pointerleave', () => pick(pinned));
      button.addEventListener('focus', () => pick(s.name));
      button.addEventListener('blur', () => pick(pinned));
      button.addEventListener('click', () => { pinned = pinned === s.name ? null : s.name; pick(pinned); });
      return { s, button, share, hit };
    });

    clear.addEventListener('click', () => { pinned = null; pick(null); sorts[0][1].focus(); });

    const pick = (name) => {
      lit = name;
      clear.hidden = !pinned;
      const shares = name ? v.setShares(r, name) : null;
      const own = name && r.sets.find((s) => s.name === name).total;
      grid.toggleAttribute('data-picking', !!name);
      for (const { s, button, share, hit } of rows) {
        button.classList.toggle('is-picked', s.name === name);
        button.setAttribute('aria-pressed', String(pinned === s.name));
        const both = !name ? 0 : s.name === name ? s.total : shares[s.name].count;
        hit.style.width = `${s.total ? (100 * both) / s.total : 0}%`;
        share.textContent = name && s.name !== name ? pct(both, own) : '';
      }
      for (const { c, node, dots } of combos) {
        node.classList.toggle('is-lit', !!name && c.sets.includes(name));
        dots.forEach((dot, i) => dot.classList.toggle('is-picked', r.sets[i].name === name));
      }
      if (!name) { said.textContent = HINT; return; }
      const hidden = r.all.filter((c) => c.sets.includes(name) && !r.combos.includes(c)).length;
      const others = Object.entries(shares).map(([other, x]) => `${num.format(x.count)} (${pct(x.count, own)}) are also in ${other}`);
      said.textContent = `${own ? `Of the ${items_(own)} in ${name}${others.length ? `: ${others.join(', ')}` : ''}.` : `No ${noun} in ${name}.`}${hidden ? ` ${hidden} of its combinations ${hidden === 1 ? 'is' : 'are'} not drawn.` : ''}${r.gaps.length ? ' Combinations with no count are left out.' : ''}`;
    };

    function draw() {
      for (const [key, button] of sorts) button.setAttribute('aria-pressed', String(key === sort));
      grid.querySelectorAll('.sets__combo, .sets__heads').forEach((n) => n.remove());
      marks.replaceChildren();
      const unnamed = r.gaps.includes('no set') ? null : r.none;
      const shown = [...r.combos, ...r.missing, ...(unnamed === 0 ? [] : [{ sets: [], count: unnamed }])];
      const tallest = Math.max(1, ...shown.map((c) => c.count));
      grid.style.setProperty('--s', r.sets.length);
      grid.style.setProperty('--k', shown.length);
      const heads = v.html('div', { class: 'sets__heads viz__num', 'aria-hidden': 'true' }, grid);
      r.sets.forEach((_, i) => v.html('span', {}, heads, String(i + 1)));
      v.html('span', {}, heads, noun);
      combos = shown.map((c, k) => {
        const node = v.html('div', { class: `sets__combo${c.sets.length ? '' : ' sets__combo--none'}${c.count === null ? ' sets__combo--gap' : ''}`, style: `--k:${k}` }, grid);
        const col = v.html('span', { class: 'sets__col', style: `--f:${(c.count ?? 0) / tallest}` }, node);
        v.html('i', { class: 'sets__bar' }, col);
        const label = v.html('span', { class: 'sets__count viz__num' }, col, c.count === null ? 'no data' : num.format(c.count));
        if (!c.sets.length) v.html('span', { class: 'viz__sub sets__tag' }, col, 'no set');
        const at = c.sets.map((s) => r.sets.findIndex((x) => x.name === s));
        if (at.length > 1) v.html('i', { class: 'sets__link', style: `--a:${at[0]};--b:${at.at(-1)}` }, node);
        const dots = r.sets.map((_, i) => v.html('i', { class: `sets__dot${at.includes(i) ? ' is-in' : ''}`, style: `--i:${i}` }, node));
        return { c, node, dots };
      });
      const sink = v.html('figure', {}, marks);
      v.marks(sink, [combos.map(({ c, node }) => ({
        node,
        text: c.sets.length ? `Only ${c.sets.join(' + ')}: ${c.count === null ? 'no data' : `${items_(c.count)} (${pct(c.count, r.total)})`}` : `In no set: ${c.count === null ? 'no data' : items_(c.count)}`,
      }))]);
      // the tooltip must be drawn and the description must exist outside the hidden sink
      fig.append(sink.querySelector('.viz__tip'));
      const keys = sink.querySelector('.viz__sr');
      if (keys) { fig.querySelectorAll(':scope > .viz__sr').forEach((n) => n.remove()); fig.append(keys); fig.setAttribute('aria-describedby', keys.id); }
      // across when the combinations are columns, up and down when they are rows
      for (const { node } of combos) {
        node.addEventListener('keydown', (e) => {
          const key = { ArrowUp: 'ArrowLeft', ArrowDown: 'ArrowRight' }[e.key];
          if (key) { e.preventDefault(); node.dispatchEvent(new KeyboardEvent('keydown', { key })); }
        });
      }
      pick(lit);
    }
    draw();

    const names = (c) => c.sets.join(' + ') || 'no set';
    v.table(fig, ['Combination (exactly)', noun[0].toUpperCase() + noun.slice(1), 'Share of all'], [
      ...r.all.map((c) => [names(c), num.format(c.count), pct(c.count, r.total)]),
      ...r.gaps.map((gap) => [gap, 'no data', '']),
      ...(r.gaps.includes('no set') ? [] : [['no set', num.format(r.none), pct(r.none, r.total)]]),
      ...(r.unknown ? [['membership unknown', num.format(r.unknown), '']] : []),
      ...r.sets.map((s) => [`all of ${s.name}, any combination`, num.format(s.total), pct(s.total, r.total)]),
    ]);
    return fig;
  };
})(globalThis);
