/* <run-status><time datetime="2026-11-25">25 November</time> to <time datetime="2027-01-24">24 January</time></run-status>
   Says where a run stands: "Opens 30 Jan", "Now open", "Through 24 Jan", "Last chance", "Closed".
   One <time> means no end date. Attributes: last-days (14), new-days (7), time-zone (the reader's), keep-dates.
   The date logic is pure: runStatus.{todayIn, classify, phrase, group}. */
(function () {
  const DAY = 864e5, REPAINT_MS = 15 * 60e3;

  function day(ymd) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(ymd);
    const ms = m ? Date.UTC(+m[1], m[2] - 1, +m[3]) : NaN;
    // Date rolls 30 February into March, so the written day has to survive a round trip
    if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== ymd) throw new TypeError(`run-status: not a date (YYYY-MM-DD): "${ymd}"`);
    return ms / DAY;
  }

  // the calendar day at an instant, in a zone (the reader's when none is given)
  function todayIn(now_ms, timeZone) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(now_ms).map((p) => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function classify(start, end, today, { lastDays = 14, newDays = 7 } = {}) {
    for (const n of [lastDays, newDays]) if (!(Number.isInteger(n) && n >= 0)) throw new RangeError(`run-status: a day count must be 0 or more, got ${n}`);
    const from = day(start), now = day(today), to = end == null ? Infinity : day(end);
    if (to < from) throw new RangeError(`run-status: ends ${end} before it starts ${start}`);
    const daysLeft = to - now;
    const state = now > to ? 'closed' : now < from ? 'upcoming' : from === to ? 'today'
      : daysLeft < lastDays ? 'last' : end != null && now - from < newDays ? 'new' : 'open';
    return { state, group: state === 'closed' ? 'past' : state === 'upcoming' ? 'upcoming' : 'current', daysLeft };
  }

  function phrase(start, end, today, locale, options) {
    const { state, daysLeft } = classify(start, end, today, options);
    const date = (ymd) => new Intl.DateTimeFormat(locale, {
      day: 'numeric', month: 'short', timeZone: 'UTC', year: ymd.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
    }).format(day(ymd) * DAY);
    switch (state) {
      case 'upcoming': return `Opens ${date(start)}`;
      case 'today': return 'Today only';
      case 'closed': return `Closed ${date(end)}`;
      case 'last': return daysLeft === 0 ? 'Last chance, closes today' : `Last chance, through ${date(end)}`;
      case 'new': return `Now open, through ${date(end)}`;
      default: return end == null ? 'Now open' : `Through ${date(end)}`;
    }
  }

  // items need .start and .end (null when open-ended). Current: closing soonest first. Past: latest first.
  function group(items, today, options) {
    const out = { current: [], upcoming: [], past: [] };
    for (const item of items) out[classify(item.start, item.end, today, options).group].push(item);
    const end = (r) => r.end ?? '9999-99-99';
    out.current.sort((a, b) => end(a).localeCompare(end(b)));
    out.upcoming.sort((a, b) => a.start.localeCompare(b.start));
    out.past.sort((a, b) => end(b).localeCompare(end(a)));
    return out;
  }

  globalThis.runStatus = { todayIn, classify, phrase, group };
  if (!globalThis.customElements) return;

  const live = new Set();
  let timer = 0;
  const paintAll = () => live.forEach((el) => el.paint());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') paintAll(); });

  class RunStatus extends HTMLElement {
    connectedCallback() {
      // children are not parsed yet when the script is loaded in <head>
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.text) this.build();
      this.paint();
      live.add(this);
      timer ||= setInterval(paintAll, REPAINT_MS);
    }

    disconnectedCallback() {
      live.delete(this);
      if (!live.size) { clearInterval(timer); timer = 0; }
    }

    build() {
      const times = this.querySelectorAll('time[datetime]');
      if (times.length < 1 || times.length > 2) throw new TypeError('run-status: needs one or two <time datetime> inside');
      [this.start, this.end = null] = [...times].map((t) => t.getAttribute('datetime'));
      const dates = document.createElement('span');
      dates.className = 'run-status__dates';
      dates.append(...this.childNodes);
      this.text = document.createElement('span');
      this.text.className = 'run-status__text';
      this.append(this.text, ' ', dates);
    }

    paint() {
      const number = (name) => (this.hasAttribute(name) ? Number(this.getAttribute(name)) : undefined);
      const options = { lastDays: number('last-days'), newDays: number('new-days') };
      const today = todayIn(Date.now(), this.getAttribute('time-zone') || undefined);
      this.dataset.state = classify(this.start, this.end, today, options).state;
      this.text.textContent = phrase(this.start, this.end, today, this.closest('[lang]')?.lang || undefined, options);
    }
  }
  customElements.define('run-status', RunStatus);
})();
