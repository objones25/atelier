/* cohort grid: the retention triangle as a table, by age or by calendar date. Needs viz-core.js.
   atelierViz.cohortTable(cohorts, {period, measure, basis?, average?, events?}) -> {rows, averages, columns, events}
   atelierViz.cohortGrid(cohorts, {...same, view?, title?, format?, asOf?}) -> <figure>
   cohorts: [{start: 'YYYY-MM-DD', label?, size, retained: [size, n | null | {value, incomplete: true}, ...]}] */
(function (g) {
  const v = g.atelierViz;
  const COHORTS_MAX = 60, PERIODS_MAX = 60, EVENTS_MAX = 4;
  const DAY_ms = 864e5;
  const PERIODS = ['day', 'week', 'month'];

  const day = (text, what) => {
    const ms = /^\d{4}-\d\d-\d\d$/.test(text) ? Date.parse(`${text}T00:00:00Z`) : NaN;
    if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== text) throw new TypeError(`${what}: expected a date as YYYY-MM-DD, got ${text}`);
    return ms / DAY_ms;
  };
  const monthOf = (text) => +text.slice(0, 4) * 12 + +text.slice(5, 7) - 1;
  const iso = (days) => new Date(days * DAY_ms).toISOString().slice(0, 10);
  const oneOf = (value, list, name) => {
    if (!list.includes(value)) throw new RangeError(`cohortTable: ${name} is ${list.map((x) => `'${x}'`).join(' or ')}, got ${value}`);
  };

  v.cohortTable = (cohorts, { period, measure, basis = 'count', average = 'pooled', events = [] } = {}) => {
    oneOf(period, PERIODS, 'period');
    oneOf(measure, ['on', 'on or after'], 'measure');
    oneOf(basis, ['count', 'revenue'], 'basis');
    oneOf(average, ['pooled', 'simple'], 'average');
    if (!cohorts?.length || cohorts.length > COHORTS_MAX) throw new RangeError(`cohortTable: 1 to ${COHORTS_MAX} cohorts`);
    if (events.length > EVENTS_MAX) throw new RangeError(`cohortTable: at most ${EVENTS_MAX} events, so their lines can be told apart`);
    const count = basis === 'count';
    const first = day(cohorts[0].start, 'row 1 start');
    /* whole periods from the first cohort to a date; a date inside a week or month belongs to it */
    const index = (date, what) => (period === 'month' ? (day(date, what), monthOf(date) - monthOf(cohorts[0].start))
      : Math.floor((day(date, what) - first) / (period === 'week' ? 7 : 1)));

    let before = -Infinity;
    const rows = cohorts.map((c, r) => {
      const at = `row ${r + 1} (${c.start})`;
      const start = day(c.start, `row ${r + 1} start`);
      if (start <= before) throw new RangeError(`${at}: cohorts go in start order, one per start`);
      before = start;
      if (period === 'week' && (start - first) % 7) throw new RangeError(`${at}: not a whole week after the first cohort`);
      if (period === 'month' && !c.start.endsWith('-01')) throw new RangeError(`${at}: a month cohort starts on day 01`);
      const good = (x) => Number.isFinite(x) && x >= 0 && (!count || Number.isInteger(x));
      if (!good(c.size) || c.size === 0) throw new TypeError(`${at}: size is ${count ? 'a whole number' : 'a number'} above 0, got ${c.size}`);
      if (!c.retained?.length || c.retained.length > PERIODS_MAX) throw new RangeError(`${at}: 1 to ${PERIODS_MAX} values in retained`);
      let unfinished = false, last = Infinity;
      const cells = c.retained.map((entry, k) => {
        const where = `${at} period ${k}`;
        if (unfinished) throw new RangeError(`${where}: nothing can come after an unfinished period`);
        if (k === 0 && entry !== c.size) throw new RangeError(`${where}: period 0 is the cohort itself, so it equals size ${c.size}`);
        if (entry === null) return { value: null, share: null, state: 'gap' };
        const partial = typeof entry === 'object';
        const value = partial ? entry.value : entry;
        if ((partial && entry.incomplete !== true) || !good(value)) throw new TypeError(`${where}: expected a number, null, or {value, incomplete: true}, got ${JSON.stringify(entry)}`);
        if (count && value > c.size) throw new RangeError(`${where}: ${value} is more than the ${c.size} who started`);
        if (count && measure === 'on or after' && value > last) throw new RangeError(`${where}: an "on or after" count cannot rise, got ${value} after ${last}`);
        last = value;
        unfinished = partial;
        return { value, share: value / c.size, state: partial ? 'so-far' : 'done' };
      });
      return { label: c.label, start: c.start, size: c.size, offset: index(c.start, at), cells };
    });

    const longest = Math.max(...rows.map((r) => r.cells.length));
    const averages = Array.from({ length: longest }, (_, k) => {
      const done = rows.filter((r) => r.cells[k]?.state === 'done');
      if (!done.length) return null;
      const sum = (f) => done.reduce((a, r) => a + f(r), 0);
      return { share: average === 'pooled' ? sum((r) => r.cells[k].value) / sum((r) => r.size) : sum((r) => r.cells[k].share) / done.length, n: done.length };
    });
    const width = Math.max(...rows.map((r) => r.offset + r.cells.length));
    if (width > 4 * PERIODS_MAX) throw new RangeError(`cohortTable: cohorts span ${width} periods, more than ${4 * PERIODS_MAX}`);
    const columns = Array.from({ length: width }, (_, i) => (period === 'month'
      ? new Date(Date.UTC(+cohorts[0].start.slice(0, 4), +cohorts[0].start.slice(5, 7) - 1 + i, 1)).toISOString().slice(0, 10)
      : iso(first + i * (period === 'week' ? 7 : 1))));
    return {
      rows,
      averages,
      columns,
      events: events.map((e, i) => {
        if (!e?.text) throw new TypeError(`event row ${i + 1}: needs text`);
        return { at: e.at, text: e.text, column: index(e.at, `event row ${i + 1}`) };
      }),
    };
  };

  v.cohortGrid = (cohorts, options = {}) => {
    const { period, measure, basis = 'count', average = 'pooled', view = 'age', title, format, asOf } = options;
    const data = v.cohortTable(cohorts, options);
    if (!['age', 'calendar'].includes(view)) throw new RangeError(`cohortGrid: view is 'age' or 'calendar', got ${view}`);
    const { rows, averages, columns, events } = data;
    const revenue = basis === 'revenue';
    const size = format || v.formatter({ digits: 0 });
    /* 0% and 100% are claims about everyone, so a share that only rounds to one of them says so */
    const pct = (s) => (s > 0 && s < 0.005 ? '<1%' : s < 1 && s >= 0.995 ? '>99%' : s > 1 && s < 1.005 ? '>100%' : `${Math.round(s * 100)}%`);
    const shape = period === 'month' ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' };
    const date = (text) => new Intl.DateTimeFormat(period === 'month' ? 'en-US' : 'en-GB', { timeZone: 'UTC', ...shape }).format(new Date(text)).replace(' ', period === 'month' ? ' ' : '\u00a0');
    const name = (r) => r.label ?? date(r.start);
    const unitName = period[0].toUpperCase() + period.slice(1);
    const age = (k) => `${period === 'day' ? (measure === 'on' ? 'on' : 'on or after') : measure === 'on' ? 'in' : 'in or after'} ${period} ${k}`;
    const what = revenue ? 'Revenue retention' : 'Retention';
    const how = average === 'pooled' ? 'pooled' : 'simple mean';

    const fig = v.figure('cohort-grid', title || `${what} by cohort`, title);

    const comparable = averages.map((a, k) => (k && a && a.n >= 2 ? k : 0)).filter(Boolean);
    const left = (state, one, many) => {
      const n = rows.reduce((a, r) => a + r.cells.filter((c) => c.state === state).length, 0);
      return n ? `${n} ${n > 1 ? many : one}` : '';
    };
    const out = [left('so-far', 'unfinished cell', 'unfinished cells'), left('gap', 'gap', 'gaps')].filter(Boolean);
    let text;
    if (comparable.length) {
      const say = (k) => `${age(k)}, over ${averages[k].n} complete cohorts: ${pct(averages[k].share)}`;
      const [a, b] = [comparable[0], comparable.at(-1)];
      text = `${what}, ${how}: ${say(a)}${b > a ? `; ${say(b)}` : ''}.`;
    } else {
      const one = averages[1];
      text = `No ${period} after the first has 2 complete cohorts, so there is nothing to compare.${one ? ` ${what} ${age(1)}, 1 cohort: ${pct(one.share)}.` : ''}`;
    }
    if (out.length) text += ` Left out of the average: ${out.join(' and ')}.`;
    v.finding(fig, { state: comparable.length ? 'info' : 'cannot-tell', text, asOf });

    const tools = v.html('div', { class: 'cohort-grid__views', role: 'group', 'aria-label': 'Align columns by' }, fig);
    const buttons = [['age', 'Age'], ['calendar', 'Calendar date']].map(([id, word]) => {
      const b = v.html('button', { type: 'button', class: 'cohort-grid__view', 'data-view': id }, tools, word);
      b.addEventListener('click', () => draw(id));
      return b;
    });
    const more = v.html('p', { class: 'viz__sub cohort-grid__more', 'aria-hidden': 'true' }, fig, 'Scroll sideways for more →');
    const scroll = v.html('div', { class: 'cohort-grid__scroll', tabindex: 0, role: 'region', 'aria-label': `${fig.getAttribute('aria-label')}: table` }, fig);
    const table = v.html('table', { class: 'cohort-grid__table' }, scroll);
    const note = v.html('p', { class: 'viz__sub cohort-grid__note' }, fig);
    const legend = [];
    if (events.length) {
      const list = v.html('ol', { class: 'viz__key cohort-grid__events' }, fig);
      events.forEach((e, i) => {
        const li = v.html('li', {}, list);
        v.html('i', { class: `cohort-grid__line cohort-grid__line--${i}`, 'aria-hidden': 'true' }, li);
        li.append(`${date(e.at)}: ${e.text}`);
        legend.push(li.appendChild(document.createTextNode('')));
      });
    }
    /* a date before the first period or after the last is drawn in neither view */
    const inside = (e) => e.column >= 0 && e.column < columns.length;

    const top = Math.max(1e-9, ...rows.flatMap((r) => r.cells.slice(1).map((c) => Math.min(c.share ?? 0, 1))));
    const draw = (mode) => {
      const calendar = mode === 'calendar';
      for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.view === mode));
      table.textContent = '';
      const n = calendar ? columns.length : averages.length;
      table.dataset.view = mode;
      table.style.setProperty('--_n', n);
      const zero = (i) => (!calendar && i === 0 ? 'cohort-grid__zero' : undefined);
      const cols = v.html('colgroup', {}, table);
      v.html('col', { class: 'cohort-grid__first' }, cols);
      for (let i = 0; i < n; i++) v.html('col', { class: zero(i) }, cols);
      /* the event's column, or in the age view the age each cohort had reached on that date */
      const mark = (cell, column) => events.forEach((e, i) => {
        if (!inside(e) || e.column !== column || cell.classList.contains('is-event')) return;
        cell.classList.add('is-event', `cohort-grid__line--${i}`);
        cell.title = `${date(e.at)}: ${e.text}`;
      });
      const thead = v.html('thead', {}, table);
      /* each line is named where it starts: its column, or the topmost tick of the staircase */
      events.forEach((e, i) => {
        const top = calendar ? e.column : rows.map((r) => e.column - r.offset).find((k) => k >= 0 && k < n);
        if (!inside(e) || !(top >= 0 && top < n)) return;
        const tr = v.html('tr', { class: 'cohort-grid__labels', 'aria-hidden': 'true' }, thead);
        for (let c = -1; c < n; c++) {
          const td = v.html('td', { class: c < 0 ? undefined : zero(c) }, tr);
          if (c !== top) continue;
          td.classList.add('is-event', `cohort-grid__line--${i}`);
          // the name is meant to run past its own narrow column
          td.setAttribute('data-qa-overflow', '');
          v.html('span', { class: `cohort-grid__label${top >= n - 2 ? ' cohort-grid__label--before' : ''}` }, td, e.text);
        }
      });
      const head = v.html('tr', {}, thead);
      v.html('th', { scope: 'col' }, head, revenue ? 'Cohort, revenue' : 'Cohort, size');
      for (let i = 0; i < n; i++) {
        const th = v.html('th', { scope: 'col', class: zero(i) }, head);
        v.html('span', {}, th, calendar ? date(columns[i]) : `${unitName}\u00a0${i}`);
        if (calendar) mark(th, i);
      }
      const body = v.html('tbody', {}, table);
      for (const r of rows) {
        const tr = v.html('tr', {}, body);
        const th = v.html('th', { scope: 'row' }, tr, name(r));
        v.html('span', { class: 'viz__sub' }, th, size(r.size));
        for (let i = 0; i < n; i++) {
          const k = calendar ? i - r.offset : i;
          const c = r.cells[k];
          const td = v.html('td', { class: zero(i) }, tr);
          mark(td, calendar ? i : r.offset + i);
          if (!c) continue;
          td.className += ` cohort-grid__cell cohort-grid__cell--${c.state}`;
          if (k === 0) td.classList.add('cohort-grid__cell--start');
          else if (c.state === 'done') td.style.setProperty('--_share', (Math.min(c.share, 1) / top).toFixed(3));
          if (revenue && c.share > 1) td.classList.add('is-over');
          const value = v.html('span', {}, td, c.state === 'gap' ? 'no data' : pct(c.share));
          if (c.state === 'so-far') v.html('span', { class: 'cohort-grid__partial' }, value, ' so far');
        }
      }
      if (!calendar) {
        const tr = v.html('tr', {}, v.html('tfoot', {}, table));
        v.html('th', { scope: 'row' }, tr, average === 'pooled' ? 'Pooled' : 'Simple mean');
        averages.forEach((a, k) => {
          const td = v.html('td', { class: [zero(k), a && a.n < 2 ? 'is-weak' : ''].filter(Boolean).join(' ') || undefined }, tr);
          if (!a) return;
          const value = v.html('span', {}, td, pct(a.share));
          v.html('span', { class: 'viz__sub' }, value, `of\u00a0${a.n}`);
        });
      }
      // the legend says what this view drew, so the words cannot disagree with it
      events.forEach((e, i) => {
        legend[i].data = !inside(e) ? ' (outside the dates shown)'
          : !calendar && !rows.some((r) => e.column >= r.offset && e.column - r.offset < n) ? ' (no cohort has reached that age)'
            : columns[e.column] === e.at ? '' : `, drawn at the start of its ${period}`;
      });
      note.textContent = [
        `Counted ${age('N').replace(` ${period} N`, '')} each ${period}.`,
        calendar ? 'Columns are calendar dates. Averages are by age, in the age view.' : `Averages are ${how}, over complete cells only.`,
        rows.some((r) => r.cells.some((c) => c.state === 'so-far')) ? 'Hatched: the period is not over.' : '',
        revenue ? 'Underlined: above 100% of starting revenue.' : '',
        'Darker cell: higher share.',
      ].filter(Boolean).join(' ');
      if (!calendar) v.html('span', { class: 'cohort-grid__start-note' }, note, ` 100% at ${period} 0.`);
      overflow();
      showLine();
      fitNames();
    };
    /* columns rest whole: the box ends on a column edge and scrolling snaps to one, so that no number is
       ever half hidden and read as another number */
    let frozen = 0, shown = 0; // px held by the sticky columns; columns that fit beside them
    const overflow = () => {
      scroll.style.maxWidth = '';
      more.hidden = scroll.scrollWidth <= scroll.clientWidth + 1;
      if (more.hidden) return;
      const moving = [...table.querySelectorAll('thead tr:last-child th')].filter((c) => getComputedStyle(c).position !== 'sticky');
      frozen = moving[0].offsetLeft;
      // the last column's edge, not the table's, which a border can push a few px past it
      const end = moving.at(-1).offsetLeft + moving.at(-1).offsetWidth;
      // the shortest scroll to a column edge after which the rest of the table fits
      const rest = moving.findIndex((c) => end - (c.offsetLeft - frozen) <= scroll.clientWidth);
      if (rest < 0) return;
      shown = moving.length - rest;
      scroll.style.maxWidth = `${end - (moving[rest].offsetLeft - frozen)}px`;
      scroll.style.scrollPaddingLeft = `${frozen}px`;
    };
    /* a name the scroll edge would cut is left out; the legend still has it */
    const fitNames = () => {
      const box = scroll.getBoundingClientRect();
      const left = Math.max(box.left, ...[...table.querySelectorAll('thead tr:last-child th')].filter((c) => getComputedStyle(c).position === 'sticky').map((c) => c.getBoundingClientRect().right));
      for (const label of table.querySelectorAll('.cohort-grid__label')) {
        const r = label.getBoundingClientRect();
        label.style.visibility = r.left < left - 1 || r.right > box.right + 1 ? 'hidden' : '';
      }
    };
    scroll.addEventListener('scroll', fitNames, { passive: true });
    // by date, start with the first line in view and columns on both sides of it
    const showLine = () => {
      const line = table.dataset.view === 'calendar' && table.querySelector('.cohort-grid__labels .is-event');
      scroll.scrollLeft = line && !more.hidden ? line.offsetLeft - frozen - Math.floor(shown / 2) * line.offsetWidth : 0;
    };
    // fires once the figure is laid out and whenever its width changes; it goes with the element
    let placed = false;
    // it watches the figure, not the scroll box, whose width it sets
    new ResizeObserver(() => {
      overflow();
      // the first layout is the first time there is anything to scroll; later resizes keep the reader's place
      if (!placed && scroll.clientWidth) { placed = true; showLine(); }
      fitNames();
    }).observe(fig);
    draw(view);

    v.table(fig, ['Cohort', unitName, 'Date', revenue ? 'Revenue' : 'Retained', revenue ? 'Start revenue' : 'Size', 'Share', 'Status'],
      rows.flatMap((r) => r.cells.map((c, k) => [name(r), String(k), date(columns[r.offset + k]), c.value === null ? 'no data' : size(c.value), size(r.size),
        c.share === null ? 'no data' : pct(c.share), { done: 'complete', 'so-far': 'so far', gap: 'gap' }[c.state]])));
    return fig;
  };
})(globalThis);
