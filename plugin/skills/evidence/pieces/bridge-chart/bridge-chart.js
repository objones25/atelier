/* bridge chart: from a start total through signed steps to an end total. What the steps do not
   account for is drawn as a measured gap, never folded into a step. Needs viz-core.js.
   atelierViz.bridgeChart({start: {label, value}, steps: [{label, value, good?} | {label, subtotal: true}], end: {label, value}} (any row may carry a `note`),
     {tolerance?, good?, layout?, broken?, title?, unit?, digits?, format?, asOf?}) -> <figure> */
(function (g) {
  const v = g.atelierViz;
  const STEPS_MAX = 40;
  const DWARFED = 0.25; // the steps move over less than this share of the total
  const TIGHT = 0.12; // a gap narrower than this share of the axis takes its arrows outside

  const formats = (opts) => {
    const base = v.formatter(opts);
    const fmt = (x) => base(x).replaceAll(' ', '\u00a0').replace(/^-/, '−');
    return { fmt, signed: (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x)) };
  };
  const list = (rows) => rows.map((r) => r.label).join(' and ');
  const way = (better) => (better === null ? 'no change' : better ? 'favourable' : 'adverse');

  v.bridge = ({ start, steps, end } = {}, opts = {}) => {
    const { tolerance = 0, good = 'up' } = opts;
    const direction = (x, name) => {
      if (x !== 'up' && x !== 'down') throw new RangeError(`${name}: good is 'up' or 'down', got ${x}`);
      return x;
    };
    direction(good, 'bridge');
    if (!(v.num(tolerance, 'tolerance') >= 0)) throw new RangeError(`tolerance: 0 or more, got ${tolerance}`);
    for (const [name, t] of [['start', start], ['end', end]]) {
      if (!t?.label || !Number.isFinite(t.value)) throw new TypeError(`${name}: needs a label and a finite value, got ${t?.value}`);
    }
    if (!steps?.length || steps.length > STEPS_MAX) throw new RangeError(`bridge: 1 to ${STEPS_MAX} step rows`);

    const total = (kind, label, value, note) => ({ kind, label, value, note, from: value === null ? null : 0, to: value });
    const rows = [total('start', start.label, start.value, start.note)];
    const gaps = [];
    let running = start.value, size = Math.abs(start.value) + Math.abs(end.value);
    steps.forEach((s, i) => {
      const name = `step ${i + 1} (${s?.label})`;
      if (!s?.label) throw new TypeError(`step ${i + 1}: needs a label`);
      if (s.subtotal) return rows.push(total('subtotal', s.label, running, s.note));
      if (s.value !== null && !Number.isFinite(s.value)) throw new TypeError(`${name}: value is a finite number or null (no data), got ${s.value}`);
      const up = direction(s.good ?? good, name) === 'up';
      if (s.value === null) gaps.push(s.label);
      const from = running;
      running = from === null || s.value === null ? null : from + s.value;
      size += Math.abs(s.value ?? 0);
      rows.push({ kind: 'step', note: s.note, label: s.label, value: s.value, from: running === null ? null : from, to: running, better: !s.value ? null : (s.value > 0) === up });
    });

    // floating point error grows with the number of additions; anything inside it is zero
    const eps = Number.EPSILON * (steps.length + 2) * size;
    let residual = running === null ? null : end.value - running;
    if (residual !== null && Math.abs(residual) <= eps) residual = 0;
    const over = residual !== null && Math.abs(residual) > tolerance + eps;
    if (over) rows.push({ kind: 'residual', label: 'Unexplained', value: residual, from: running, to: end.value });
    rows.push(total('end', end.label, end.value, end.note));

    const { fmt, signed } = formats(opts);
    const known = rows.filter((r) => r.kind === 'step' && r.value !== null);
    const extreme = (sign) => {
      const best = Math.max(0, ...known.map((r) => sign * r.value));
      const all = best ? known.filter((r) => sign * r.value === best) : [];
      return all.length ? { label: list(all), value: sign * best } : null;
    };
    const largestRise = extreme(1), largestFall = extreme(-1);
    const change = end.value - start.value;
    const close = gaps.length ? `${gaps.join(' and ')}: no data, so the steps cannot be checked against the end total.`
      : over ? ''
      : residual ? `The steps leave ${signed(residual)} unexplained, within the tolerance of ${fmt(tolerance)}.`
      : 'The steps account for all of it.';
    const text = [
      over ? `${signed(residual)} unexplained.` : '',
      `Change ${signed(change) || fmt(0)}.`,
      largestRise ? `Largest rise: ${largestRise.label} ${signed(largestRise.value)}.` : 'No step rises.',
      largestFall ? `Largest fall: ${largestFall.label} ${signed(largestFall.value)}.` : 'No step falls.',
      close,
    ].filter(Boolean).join(' ');
    return { rows, residual, tolerance, state: gaps.length ? 'cannot-tell' : over ? 'look' : 'quiet', text, largestRise, largestFall };
  };

  /* the value axis: from zero, or broken when the totals dwarf what moves between them.
     shortcut: only all-positive bridges can break; mirror it if an all-negative one ever needs it */
  v.bridgeAxis = (rows, broken = false) => {
    const levels = rows.flatMap((r) => (r.kind === 'step' || r.kind === 'residual' ? [r.from, r.to] : [r.to])).filter((x) => x !== null);
    const lo = Math.min(...levels), hi = Math.max(...levels);
    let cut = null;
    if (lo > 0 && hi - lo < DWARFED * hi) {
      const s = v.scale(lo - (hi - lo || hi / 100) * 0.6, hi);
      if (s.lo > 0) cut = s;
    }
    return { breakAt: cut?.lo ?? null, scale: broken && cut ? cut : v.scale(Math.min(0, lo), Math.max(0, hi)) };
  };

  v.bridgeChart = (data, opts = {}) => {
    const { title, layout = 'rows', broken = true, asOf } = opts;
    if (layout !== 'rows' && layout !== 'columns') throw new RangeError(`bridgeChart: layout is 'rows' or 'columns', got ${layout}`);
    const b = v.bridge(data, opts);
    const { fmt, signed } = formats(opts);
    const fig = v.figure('bridge', `${title || 'Bridge'}: ${data.start.label} to ${data.end.label}`, title);
    v.finding(fig, { state: b.state, text: b.text, asOf });
    const note = v.html('p', { class: 'bridge__note viz__sub' }, fig);
    const { breakAt } = v.bridgeAxis(b.rows);
    let cut = broken && breakAt !== null;
    const toggle = breakAt === null ? null : v.html('button', { class: 'bridge__toggle', type: 'button' }, fig);
    const noted = b.rows.some((r) => r.note);
    if (noted) fig.dataset.noted = '';
    const chart = v.html('div', { class: 'bridge__chart', 'data-layout': layout }, fig);
    const axis = v.html('div', { class: 'bridge__axis', 'aria-hidden': 'true' }, chart);
    const ticks = v.html('div', { class: 'bridge__track' }, axis);

    const items = b.rows.map((r, i) => {
      const total = r.kind !== 'step' && r.kind !== 'residual';
      const item = v.html('div', { class: 'bridge__item', 'data-kind': r.kind, 'data-better': r.better === undefined ? undefined : String(r.better) }, chart);
      const label = v.html('div', { class: 'bridge__label' }, item, r.label);
      const note = r.kind === 'residual' && noted ? 'No step accounts for this' : r.note;
      if (note) v.html('span', { class: 'bridge__entry viz__sub' }, label, note);
      const track = v.html('div', { class: 'bridge__track' }, item);
      const value = r.value === null ? 'no data'
        : total ? fmt(r.value)
        : r.kind === 'step' && r.value ? `${r.value > 0 ? '▲' : '▼'}\u00a0${signed(r.value)}` : signed(r.value) || fmt(0);
      v.html('div', { class: 'bridge__value viz__num' }, item, r.to === null && r.value !== null ? `${value} (not placed)` : value);
      const said = r.value === null ? `${r.label}: no data`
        : r.kind === 'step' ? `${r.label}: ${signed(r.value) || fmt(0)}, ${way(r.better)}${r.to === null ? ', not placed' : `\nrunning total ${fmt(r.to)}`}`
        : r.kind === 'residual' ? `Unexplained: ${signed(r.value)}\nsteps reach ${fmt(r.from)}, end total is ${fmt(r.to)}`
        : `${r.label}: ${fmt(r.value)}`;
      return { r, i, item, track, total, said: r.note ? `${said}\n${r.note}` : said };
    });

    const gap = b.rows.find((r) => r.kind === 'residual');
    const place = () => {
      const { scale } = v.bridgeAxis(b.rows, cut);
      const at = (x) => Math.min(1, Math.max(0, scale.at(x)));
      ticks.replaceChildren();
      for (const t of scale.ticks) v.html('span', { class: 'bridge__tick', style: `--at:${at(t)}` }, ticks, v.formatter({ digits: opts.digits, format: opts.format })(t));
      if (cut) v.html('i', { class: 'bridge__cut' }, ticks);
      for (const { r, i, item, track, total } of items) {
        track.replaceChildren();
        if (r.to === null) { v.html('i', { class: 'bridge__missing' }, track); continue; }
        const a = at(total ? scale.lo > 0 ? scale.lo : 0 : r.from), z = at(r.to);
        item.style.setProperty('--from', at(total ? 0 : r.from));
        item.style.setProperty('--to', z);
        item.style.setProperty('--lo', Math.min(a, z));
        item.style.setProperty('--len', Math.abs(z - a));
        if (r.kind === 'residual') {
          // the extension lines reach into the rows above and below, as on a drawing
          item.toggleAttribute('data-tight', Math.abs(z - a) < TIGHT);
          for (const cls of ['witness bridge__witness--from', 'witness bridge__witness--to', 'dim', 'arrow bridge__arrow--lo', 'arrow bridge__arrow--hi']) v.html('i', { class: `bridge__${cls}`, 'data-qa-overflow': cls.startsWith('witness') ? '' : undefined }, track);
          continue;
        }
        v.html('i', { class: 'bridge__bar' }, track);
        if (total && cut) v.html('i', { class: 'bridge__cut' }, track);
        // the level carried on to the next row or column
        if (i < items.length - 1 && items[i + 1].r.to !== null && items[i + 1].r.kind !== 'residual') v.html('i', { class: 'bridge__link', 'data-qa-overflow': '' }, track); // connectors reach into the next row or column by design
      }
      note.textContent = `Solid: favourable step. Hatched: adverse.${cut ? ` The axis is broken: it starts at ${fmt(scale.lo)}, not at zero, so the total bars are not to scale.` : ''}${gap ? ` Start plus steps is ${fmt(gap.from)}; the end total is ${fmt(gap.to)}.` : ''}`;
      if (toggle) toggle.textContent = cut ? 'Show from zero' : 'Break the axis';
    };
    place();
    toggle?.addEventListener('click', () => { cut = !cut; place(); });

    v.marks(fig, items.map(({ item, said }) => [{ node: item, text: said }]));
    const twin = [
      ...b.rows.filter((r) => r.kind !== 'residual' && r.kind !== 'end').map((r) => (r.kind === 'step'
        ? [r.label, r.value === null ? 'no data' : signed(r.value) || fmt(0), r.to === null ? '' : fmt(r.to), r.value === null ? '' : way(r.better)]
        : [r.label, '', r.value === null ? 'no data' : fmt(r.value), ''])),
      ['Unexplained', b.residual === null ? 'cannot tell' : signed(b.residual) || fmt(0), '', b.residual === null ? '' : `tolerance ${fmt(b.tolerance)}`],
      [data.end.label, '', fmt(data.end.value), ''],
    ];
    const notes = [...b.rows.filter((r) => r.kind !== 'residual' && r.kind !== 'end').map((r) => r.note), '', data.end.note];
    v.table(fig, ['Row', 'Change', 'Total', 'Direction', ...(noted ? ['Note'] : [])], noted ? twin.map((row, i) => [...row, notes[i] || '']) : twin);
    return fig;
  };
})(globalThis);
