/* limit bank: many readings against their own limits, each rescaled so all normal ranges form one corridor.
   A status display, not an alarm system. Needs viz-core.js.
   atelierViz.limitBank([{name, unit, value, at, expiresAfter_s, normal: [lo, hi], alarm?: [lo, hi], quality?, note?}],
     {now?, zone?, sort?, title?}) -> <figure>, redrawn by fig.update(now)
   <limit-bank zone="UTC" sort="attention"> ticks it: set .readings, and .clock for a clock other than Date.now. */
(function (g) {
  const v = g.atelierViz;
  const ROWS_MAX = 100, NAMED_MAX = 4;
  const WORDS = { alarm: 'in alarm', outside: 'outside normal', in: 'in range', stale: 'stale', 'no-data': 'no data', bad: 'bad quality', invalid: 'cannot tell' };
  const GLYPHS = { alarm: '■', outside: '▲', in: '', stale: '○', 'no-data': '—', bad: '×', invalid: '?' };
  const RANK = { alarm: 0, outside: 1, stale: 2, 'no-data': 2, bad: 2, invalid: 2, in: 3 };
  const reporting = (state) => RANK[state] !== 2;
  const fail = (why) => { throw new RangeError(`limitBank: ${why}`); };
  const nb = (text) => text.replaceAll(' ', '\u00a0');
  const amount = (x, unit) => nb(v.formatter({ unit })(x));

  const check = (r, i) => {
    const who = r.name || `reading ${i + 1}`;
    if (!r.name) fail(`${who}: needs a name`);
    if (typeof r.unit !== 'string') fail(`${who}: needs a unit ("" for a plain count)`);
    if (r.value !== null && !Number.isFinite(r.value)) fail(`${who}: value is a finite number or null`);
    if (r.value !== null && r.at === undefined) fail(`${who}: needs at, the time the value was read`);
    // without a zone the browser guesses one, and the age is wrong by hours
    if (r.at !== undefined && !(/(Z|[+-]\d\d:?\d\d)$/.test(r.at) && Number.isFinite(Date.parse(r.at)))) fail(`${who}: at is an ISO time with a zone ("Z" or "+01:00"), got ${JSON.stringify(r.at)}`);
    if (!(r.expiresAfter_s > 0)) fail(`${who}: needs expiresAfter_s, how long a value stays current`);
    const { normal, alarm, quality } = r;
    if (!(normal?.length === 2 && normal.every(Number.isFinite) && normal[0] < normal[1])) fail(`${who}: normal is [lo, hi] with lo < hi`);
    if (alarm !== undefined) {
      const ok = alarm?.length === 2 && (alarm[0] === null || (Number.isFinite(alarm[0]) && alarm[0] <= normal[0]))
        && (alarm[1] === null || (Number.isFinite(alarm[1]) && alarm[1] >= normal[1]));
      if (!ok) fail(`${who}: alarm is [lo, hi] around the normal range; either end may be null`);
    }
    if (r.note !== undefined && typeof r.note !== 'string') fail(`${who}: note is text`);
    if (quality !== undefined && quality !== 'good' && quality !== 'bad') fail(`${who}: quality is "good" or "bad"`);
  };

  /* what can be said about one reading at `now` (ms). Every limit belongs to the inner band. */
  v.limitState = (r, now) => {
    check(r, 0);
    const age_s = r.at === undefined ? null : (now - Date.parse(r.at)) / 1000;
    const out = (band) => !!band && ((band[0] !== null && r.value < band[0]) || (band[1] !== null && r.value > band[1]));
    const state = r.value === null ? 'no-data'
      : r.quality === 'bad' || age_s < -r.expiresAfter_s ? 'bad' // a time well ahead of the clock cannot be aged
      : age_s > r.expiresAfter_s ? 'stale'
      : out(r.alarm) ? 'alarm' : out(r.normal) ? 'outside' : 'in';
    return { state, age_s };
  };

  /* where x sits on a row's scale, 0 to 1. In every row the normal limits land on 1/3 and 2/3 and the alarm
     limits on 1/6 and 5/6; past them the alarm zone's rate runs on. A side with no alarm limit keeps the
     normal range's own rate. */
  v.limitPosition = ({ normal: [lo, hi], alarm }, x) => {
    const own = (x - lo) / (hi - lo) / 3 + 1 / 3;
    const [edge, limit, at, way] = x > hi ? [hi, alarm?.[1], 2 / 3, 1] : [lo, alarm?.[0], 1 / 3, -1];
    if ((x >= lo && x <= hi) || limit === null || limit === undefined) return own;
    // an alarm limit on the normal limit leaves no zone between them to take a rate from
    return limit === edge ? at + way / 6 + (x - edge) / (hi - lo) / 3 : at + (x - edge) / Math.abs(limit - edge) / 6;
  };

  const clockText = (ms, zone, seconds) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', second: seconds ? '2-digit' : undefined, hourCycle: 'h23' }).format(ms);
  const ageText = (s) => {
    const t = Math.max(0, s);
    const [n, unit] = t < 60 ? [t, 's'] : t < 3600 ? [t / 60, 'min'] : t < 86400 ? [t / 3600, 'h'] : [t / 86400, 'd'];
    return `${Math.floor(n)}\u00a0${unit} ago`;
  };
  // a reading from another day says which
  const whenText = (at_ms, now, zone) => {
    const day = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, day: 'numeric', month: 'short' }).format(ms);
    return `${day(at_ms) === day(now) ? '' : `${nb(day(at_ms))} `}${clockText(at_ms, zone)}`;
  };

  /* lenient: a reading that cannot be checked becomes a row that says why, so it does not take the others with it */
  v.limitSummary = (readings, now, { sort = false, zone = 'UTC', lenient = false } = {}) => {
    if (!Array.isArray(readings) || !readings.length || readings.length > ROWS_MAX) fail(`1 to ${ROWS_MAX} readings`);
    v.num(now, 'limitBank now');
    const names = new Set();
    const rows = readings.map((r, i) => {
      try {
        check(r, i);
        if (names.has(r.name)) fail(`${r.name}: named twice`);
        names.add(r.name);
        return { ...r, ...v.limitState(r, now) };
      } catch (error) {
        if (!lenient) throw error;
        return { ...r, name: r.name || `reading ${i + 1}`, state: 'invalid', age_s: null, error };
      }
    });
    const order = rows.map((_, i) => i);
    if (sort) order.sort((a, b) => RANK[rows[a].state] - RANK[rows[b].state]);
    const of = (test) => rows.filter((r) => test(r.state));
    const alarm = of((s) => s === 'alarm'), outside = of((s) => s === 'outside'), quiet = of((s) => s === 'in'), gone = of((s) => !reporting(s));
    const counts = [
      alarm.length && `${alarm.length} in alarm`,
      outside.length && `${outside.length} outside normal`,
      `${quiet.length} in range`,
      gone.length && `${gone.length} not reporting`,
    ].filter(Boolean).join(', ');
    // the worst few by name; the rows and the table have the rest
    let room = NAMED_MAX;
    const named = [['In alarm', alarm], ['Outside', outside]].map(([label, list]) => {
      const shown = list.slice(0, room);
      room -= shown.length;
      return shown.length && `${label}: ${shown.map((r) => `${r.name} ${amount(r.value, r.unit)}`).join(', ')}`;
    }).filter(Boolean);
    const more = alarm.length + outside.length - (NAMED_MAX - room);
    const invalid = of((s) => s === 'invalid');
    const unread = invalid.length && `Cannot be read: ${invalid.slice(0, NAMED_MAX).map((r) => r.name).join(', ')}${invalid.length > NAMED_MAX ? ` and ${invalid.length - NAMED_MAX} more` : ''}.`;
    const text = [`${counts}.`, named.length && `${named.join('. ')}${more ? ` and ${more} more` : ''}.`, unread].filter(Boolean).join(' ');
    const state = alarm.length ? 'act' : outside.length ? 'look' : gone.length ? 'cannot-tell' : 'quiet';
    return { rows, order, finding: { state, text, asOf: `${clockText(now, zone)} ${zone}` } };
  };

  const limitsText = ({ normal, alarm, unit }) => {
    const n = (x) => amount(x, '');
    const tail = unit && unit !== '%' ? `\u00a0${unit}` : unit;
    const ends = alarm ? [alarm[0] !== null && `<${n(alarm[0])}`, alarm[1] !== null && `>${n(alarm[1])}`].filter(Boolean) : [];
    const band = ends.length ? `alarm\u00a0${ends.join(', ')}` : '';
    return [`${n(normal[0])} to ${n(normal[1])}${tail}`, band].filter(Boolean);
  };
  // why, without the piece and row names the row already shows
  const reason = (r) => r.error.message.replace(`limitBank: ${r.name}: `, '');
  const statusText = (r, now, zone) => {
    if (r.state === 'invalid') return reason(r);
    const when = r.at === undefined ? '' : whenText(Date.parse(r.at), now, zone);
    if (r.state === 'stale') return `last ${when}, ${ageText(r.age_s)}`;
    if (r.state === 'no-data') return when && `since ${when}`;
    if (r.state === 'bad') return `last ${when}`;
    return ageText(r.age_s);
  };

  /* the mark for one reading, on a scale whose corridor runs from 1/3 to 2/3 */
  const draw = (svg, r) => {
    svg.replaceChildren();
    const pc = (p) => `${+(p * 100).toFixed(3)}%`;
    v.svg('rect', { class: 'limit-bank__corridor', x: pc(1 / 3), width: pc(1 / 3), y: 0, height: '100%' }, svg);
    // limits that may be the broken part are not drawn
    if (r.state === 'invalid') return v.svg('line', { class: 'limit-bank__track limit-bank__track--gone', x1: 0, x2: '100%', y1: '50%', y2: '50%' }, svg);
    for (const side of [1 / 3, 2 / 3]) v.svg('line', { class: 'limit-bank__edge', x1: pc(side), x2: pc(side), y1: 0, y2: '100%' }, svg); // drawn in forced colours only
    v.svg('line', { class: `limit-bank__track${reporting(r.state) ? '' : ' limit-bank__track--gone'}`, x1: 0, x2: '100%', y1: '50%', y2: '50%' }, svg);
    // full height, at one place in every row: down the page they read as two lines
    (r.alarm || []).forEach((limit, side) => {
      const at = pc(side ? 5 / 6 : 1 / 6);
      if (limit !== null) v.svg('line', { class: 'limit-bank__limit', x1: at, x2: at, y1: 0, y2: '100%' }, svg);
    });
    if (r.state === 'no-data') return;
    const true_at = v.limitPosition(r, r.value);
    const at = Math.max(0.02, Math.min(0.98, true_at));
    // how far past the corridor, as a bar: the first thing the eye finds
    if (r.state === 'alarm' || r.state === 'outside') {
      v.svg('line', { class: `limit-bank__excess limit-bank__excess--${r.state}`, x1: pc(true_at < 1 / 2 ? 1 / 3 : 2 / 3), x2: pc(at), y1: '50%', y2: '50%' }, svg);
    }
    const spot = v.svg('svg', { x: pc(at), y: '50%', overflow: 'visible' }, svg);
    const cls = `limit-bank__pointer limit-bank__pointer--${r.state}`;
    if (true_at < 0 || true_at > 1) {
      const way = true_at < 0 ? -1 : 1; // off the scale: an arrow that way, not a pointer at a false place
      v.svg('path', { class: cls, d: `M${7 * way} 0L${-5 * way} -7V7Z` }, spot);
    } else if (r.state === 'in') v.svg('rect', { class: cls, x: -1.5, y: -7, width: 3, height: 14 }, spot);
    else if (r.state === 'alarm') v.svg('rect', { class: cls, x: -6.5, y: -6.5, width: 13, height: 13 }, spot);
    else if (r.state === 'outside') v.svg('path', { class: cls, d: 'M0 -8L7 5H-7Z' }, spot);
    else if (r.state === 'stale') v.svg('circle', { class: cls, r: 5.5 }, spot);
    else v.svg('path', { class: cls, d: 'M-5 -5L5 5M5 -5L-5 5' }, spot);
  };

  const printLimits = (node, parts) => {
    node.replaceChildren();
    parts.forEach((part, i) => { if (i) node.append(' \u00b7 '); v.html('span', {}, node, part); });
  };

  v.limitBank = (readings, { now = Date.now(), zone = 'UTC', sort = false, title, lenient = false } = {}) => {
    const first = v.limitSummary(readings, now, { sort, zone, lenient });
    const fig = v.figure('limit-bank', title || `${readings.length} readings against their limits`, title);
    const top = v.html('div', {}, fig);
    const noted = first.rows.some((r) => r.note);
    if (noted) fig.classList.add('limit-bank--noted');
    v.html('p', { class: 'viz__sub limit-bank__note' }, fig, 'Shaded: normal range. Lines beside it: alarm limits. Distance is comparable within a zone, not across units.');
    const box = v.html('div', { class: 'limit-bank__rows' }, fig);
    const head = v.html('div', { class: 'limit-bank__row limit-bank__row--head', 'aria-hidden': 'true' }, box);
    for (const [cls, text] of [['name', 'Reading and limits'], ['limits', ''], ['scale', 'normal'], ['value', 'Value'], ['status', 'State and age'], ...(noted ? [['note-cell', 'Note']] : [])]) {
      v.html('span', { class: `limit-bank__${cls}` }, head, text);
    }
    const list = v.html('div', { class: 'limit-bank__list', role: 'list' }, box);
    const nodes = first.rows.map((r) => {
      const row = v.html('div', { class: 'limit-bank__row', role: 'listitem' }, list);
      v.html('b', { class: 'limit-bank__name' }, row, r.name);
      const limits = v.html('span', { class: 'limit-bank__limits viz__num' }, row);
      const svg = v.plot(row, '100%', { class: 'viz__plot limit-bank__scale', 'aria-hidden': 'true' });
      const value = v.html('span', { class: 'limit-bank__value' }, row);
      const status = v.html('span', { class: 'limit-bank__status' }, row);
      const glyph = v.html('span', { class: 'limit-bank__glyph', 'aria-hidden': 'true' }, status);
      const word = v.html('b', {}, status);
      const age = v.html('span', { class: 'viz__sub' }, status);
      if (noted) v.html('span', { class: 'limit-bank__note-cell' }, row, r.note ?? '');
      return { row, limits, svg, value, glyph, word, age, state: null };
    });
    v.table(fig, ['Reading', 'Value', 'State', 'Read at', 'Normal range', 'Alarm limits', ...(noted ? ['Note'] : [])], first.rows.map((r) => {
      const [normal, alarm = 'none'] = r.state === 'invalid' ? ['', ''] : limitsText(r);
      return [r.name, '', '', '', normal, alarm, ...(noted ? [r.note ?? ''] : [])];
    }));
    const cells = [...fig.querySelectorAll('tbody tr')].map((tr) => [...tr.children]);

    let printed = '', last_ms = now;
    // each fault is raised once, to the console and window.onerror, not once a second
    const raised = new Set();
    const raise = (error) => {
      if (raised.has(error.message)) return;
      raised.add(error.message);
      (g.reportError ?? console.error)(error);
    };
    const show = (summary, at) => {
      last_ms = at;
      fig.classList.remove('limit-bank--stopped');
      const { finding } = summary;
      if (printed !== JSON.stringify(finding)) {
        printed = JSON.stringify(finding);
        top.replaceChildren(v.finding(fig, finding));
      }
      summary.rows.forEach((r, i) => {
        const node = nodes[i];
        const invalid = r.state === 'invalid';
        if (invalid) raise(r.error);
        const value = invalid || r.value === null ? '—' : amount(r.value, r.unit);
        const age = statusText(r, at, zone);
        // drawn again only when the reading or its state moved, not on every tick of the age
        const key = `${r.state} ${r.value} ${r.unit} ${r.normal} ${r.alarm}`;
        if (node.state !== key) {
          node.state = key;
          node.row.dataset.state = r.state;
          node.value.textContent = value;
          node.glyph.textContent = GLYPHS[r.state];
          node.word.textContent = WORDS[r.state];
          // limits and unit may be changed in place too, so the print follows them
          if (!invalid) printLimits(node.limits, limitsText(r));
          draw(node.svg, r);
        }
        node.age.textContent = age;
        const [, valueCell, stateCell, readCell] = cells[i];
        valueCell.textContent = value;
        stateCell.textContent = WORDS[r.state];
        readCell.textContent = invalid || r.at === undefined ? '' : `${whenText(Date.parse(r.at), at, zone)} ${zone}`;
      });
      // moved only when the order differs: moving a node restarts a screen reader's place in the list
      summary.order.forEach((i, k) => { if (list.children[k] !== nodes[i].row) list.insertBefore(nodes[i].row, list.children[k]); });
    };
    show(first, now);
    /* when nothing can be worked out any more, say so: ages and states left standing would read as current */
    fig.stop = (error) => {
      const since = `${clockText(last_ms, zone)} ${zone}`;
      printed = '';
      fig.classList.add('limit-bank--stopped');
      top.replaceChildren(v.finding(fig, { state: 'cannot-tell', text: `Not current since ${since}: the readings could not be updated (${error.message}). Values below are from then.` }));
      for (const node of nodes) {
        node.state = null;
        node.row.dataset.state = 'invalid';
        node.glyph.textContent = GLYPHS.invalid;
        node.word.textContent = 'not current';
        node.age.textContent = '';
      }
      for (const [, , stateCell] of cells) stateCell.textContent = 'not current';
    };
    fig.update = (at, options = {}) => {
      try {
        if (readings.length !== nodes.length) fail('the number of readings changed; set .readings to replace the set');
        const summary = v.limitSummary(readings, at, { sort: options.sort ?? sort, zone, lenient: true });
        show(summary, at);
        return summary;
      } catch (error) {
        fig.stop(error);
        throw error;
      }
    };
    return fig;
  };

  if (!g.customElements) return;
  const TICK_ms = 1000;

  class LimitBank extends HTMLElement {
    static observedAttributes = ['readings', 'zone', 'sort', 'label'];
    #readings = null;
    #clock = () => Date.now();
    #fig = null;
    #live = null;
    #states = new Map();
    #timer = null;
    #seen = true;
    #stop = null;
    #failed = null;

    get readings() { return this.#readings ?? JSON.parse(this.getAttribute('readings')); }
    // setting the readings refuses bad input; every later rebuild shows what has since gone wrong instead
    set readings(value) { this.#readings = value; this.#render({ lenient: false }); }
    get clock() { return this.#clock; }
    set clock(fn) { this.#clock = fn; this.#tick(); }

    connectedCallback() {
      // a property set before the element was defined would hide the accessor
      for (const key of ['clock', 'readings']) if (Object.hasOwn(this, key)) { const own = this[key]; delete this[key]; this[key] = own; }
      this.#render();
      const view = new IntersectionObserver((entries) => { this.#seen = entries.at(-1).isIntersecting; this.#run(); });
      view.observe(this);
      const wake = () => this.#run();
      document.addEventListener('visibilitychange', wake);
      this.#stop = () => { view.disconnect(); document.removeEventListener('visibilitychange', wake); };
      this.#run();
    }

    disconnectedCallback() {
      this.#stop?.();
      this.#stop = null;
      clearInterval(this.#timer);
      this.#timer = null;
    }

    attributeChangedCallback() { if (this.isConnected) this.#render(); }

    /* one timer, running only while the element is on the page, in view and in a visible tab */
    #run() {
      const on = !!this.#stop && this.#seen && !document.hidden;
      if (on && this.#timer === null) {
        this.#tick(); // what was on screen may have expired while stopped
        this.#timer = setInterval(() => this.#tick(), TICK_ms);
      } else if (!on && this.#timer !== null) {
        clearInterval(this.#timer);
        this.#timer = null;
      }
    }

    #render({ lenient = true } = {}) {
      if (!this.isConnected || (this.#readings === null && !this.hasAttribute('readings'))) return;
      if (!this.#live) this.#live = v.html('p', { class: 'viz__sr', 'aria-live': 'polite' });
      const open = !!this.#fig?.querySelector('details')?.open;
      this.#fig = null;
      this.replaceChildren(this.#live);
      this.#fig = v.limitBank(this.readings, { now: this.#clock(), zone: this.getAttribute('zone') || 'UTC', sort: this.getAttribute('sort') === 'attention', title: this.getAttribute('label') || undefined, lenient });
      this.#fig.querySelector('details').open = open;
      this.prepend(this.#fig);
      this.#tick();
    }

    /* redraw ages and states, and say only what changed state */
    #tick() {
      if (!this.#fig) return;
      let rows;
      try {
        ({ rows } = this.#fig.update(this.#clock(), { sort: this.getAttribute('sort') === 'attention' }));
      } catch (error) {
        // update has already stopped the figure's claim; a clock that throws never reached it
        this.#fig.stop(error);
        if (this.#failed === error.message) return;
        this.#failed = error.message;
        this.#live.textContent = 'Readings are not current: they could not be updated.';
        (g.reportError ?? console.error)(error);
        return;
      }
      this.#failed = null;
      const changed = rows.filter((r) => this.#states.has(r.name) && this.#states.get(r.name) !== r.state);
      this.#states = new Map(rows.map((r) => [r.name, r.state]));
      if (!changed.length) return;
      this.#live.textContent = changed.length > NAMED_MAX
        ? `${changed.length} readings changed state.`
        : changed.map((r) => `${r.name}: ${WORDS[r.state]}${r.state === 'alarm' || r.state === 'outside' ? `, ${amount(r.value, r.unit)}` : ''}`).join('. ');
    }
  }
  customElements.define('limit-bank', LimitBank);
})(globalThis);
