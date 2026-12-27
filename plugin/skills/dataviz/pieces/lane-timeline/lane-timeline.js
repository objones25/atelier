/* lane-timeline: named lanes of to-scale blocks on one time axis, with an optional now line.
   <lane-timeline from="06:00" to="14:00" scale="clock"><ol><li>Lane<ol><li data-start data-end>Block</li></ol></li></ol></lane-timeline>
   Classic script, no dependencies. The time parsing is shared by name and meaning with other pieces that
   take from, to, now and scale: see globalThis.atelierLaneTimeline and the README. */
(function (g) {
  const YEAR = 365, DAY = 1440;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const STARTS = LENGTHS.map((_, i) => LENGTHS.slice(0, i).reduce((a, b) => a + b, 0));
  const mod = (x, n) => ((x % n) + n) % n;
  const pad = (n) => String(n).padStart(2, '0');

  /* clock "HH:MM" (hours to 47) -> minutes; elapsed "m:ss" -> seconds; year "MM" or "MM-DD" -> days.
     A year "end" includes its month or day; 02-29 sits with 1 March. */
  function parseTime(text, scale = 'clock', edge = 'start') {
    if (!['clock', 'elapsed', 'year'].includes(scale)) throw new RangeError(`lane-timeline: scale is clock, elapsed or year, got ${JSON.stringify(scale)}`);
    const fail = () => { throw new RangeError(`lane-timeline: ${JSON.stringify(text)} is not a ${scale} time (${{ clock: 'HH:MM, up to 47:59', elapsed: 'm:ss', year: 'MM or MM-DD' }[scale]})`); };
    if (typeof text !== 'string') fail();
    if (scale === 'year') {
      const m = /^(\d\d)(?:-(\d\d))?$/.exec(text) || fail();
      const month = Number(m[1]) - 1, day = m[2] === undefined ? null : Number(m[2]);
      if (!(month >= 0 && month < 12) || (day !== null && !(day >= 1 && day <= LENGTHS[month] + (month === 1)))) fail();
      if (day === null) return STARTS[month] + (edge === 'end' ? LENGTHS[month] : 0);
      return STARTS[month] + day - (edge === 'end' && !(month === 1 && day === 29) ? 0 : 1);
    }
    const m = (scale === 'clock' ? /^(\d\d?):([0-5]\d)$/ : /^(\d{1,4}):([0-5]\d)$/).exec(text) || fail();
    if (scale === 'clock' && Number(m[1]) > 47) fail();
    return Number(m[1]) * 60 + Number(m[2]);
  }

  /* a start and an end that includes its month or day, so 02-29 to 02-29 would otherwise be empty, then wrap */
  function parsePair(start, end, scale) {
    const a = parseTime(start, scale), b = parseTime(end, scale, 'end');
    return [a, scale === 'year' && start === '02-29' && end === '02-29' ? a + 1 : b];
  }

  function parseRange(from, to, scale = 'clock') {
    let [a, b] = parsePair(from, to, scale);
    if (scale === 'year' && b <= a) b += YEAR;
    if (b <= a) throw new RangeError(`lane-timeline: to (${to}) must be after from (${from}); past midnight is 25:00`);
    return { from: a, to: b, span: b - a };
  }

  /* the drawn parts of one block as [x0, x1] fractions of the axis: two when a season wraps round it */
  function segments(start, end, range, scale = 'clock') {
    const [a, b] = parsePair(start, end, scale);
    const parts = [];
    if (scale === 'year') {
      const s = mod(a - range.from, YEAR), length = mod(b - a, YEAR) || YEAR;
      parts.push([s, s + length]);
      if (s + length > YEAR) parts.push([0, s + length - YEAR]);
    } else {
      if (b <= a) throw new RangeError(`lane-timeline: a block's end (${end}) must be after its start (${start})`);
      parts.push([a - range.from, b - range.from]);
    }
    return parts.map(([x, y]) => [Math.max(0, x), Math.min(range.span, y)]).filter(([x, y]) => y > x).map(([x, y]) => [x / range.span, y / range.span]);
  }

  /* where now sits, in the axis's units: the attribute, else the wall clock. null draws no line. */
  function nowAt(attr, range, scale = 'clock', date = new Date()) {
    if (attr === 'off') return null;
    let t;
    if (attr !== null && attr !== undefined) t = parseTime(attr, scale);
    else if (scale === 'clock') t = date.getHours() * 60 + date.getMinutes();
    else if (scale === 'year') t = STARTS[date.getMonth()] + Math.min(date.getDate(), LENGTHS[date.getMonth()]) - 1;
    else return null;
    const wrap = scale === 'year' ? YEAR : scale === 'clock' ? DAY : 0;
    if (wrap && t < range.from && t + wrap <= range.to) t += wrap;
    else if (scale === 'year' && t > range.to) t -= wrap;
    // a year's `to` already counts its last day, so range.to is the day after
    return t >= range.from && (scale === 'year' ? t < range.to : t <= range.to) ? t : null;
  }

  function timeWords(t, scale = 'clock') {
    if (scale === 'clock') return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
    if (scale === 'elapsed') return `${Math.floor(t / 60)}:${pad(t % 60)}`;
    const d = mod(t, YEAR), month = STARTS.findLastIndex((s) => s <= d);
    return `${d - STARTS[month] + 1}\u00a0${MONTHS[month]}`;
  }

  function durationWords(length, scale = 'clock') {
    if (scale === 'elapsed') return timeWords(length, scale);
    if (scale === 'year') return `${length}\u00a0${length === 1 ? 'day' : 'days'}`;
    const h = Math.floor(length / 60), m = length % 60;
    return [h && `${h}\u00a0h`, (m || !h) && `${m}\u00a0min`].filter(Boolean).join(' ');
  }

  /* labelled times, evenly spaced, at most `max` of them */
  function ticks(range, scale = 'clock', max = 8) {
    const out = [];
    if (scale === 'year') {
      const step = [1, 2, 3, 6, 12].find((m) => Math.round(range.span / (m * 30.4)) <= max) || 12;
      for (let y = 0; y <= 1; y++) for (let m = 0; m < 12; m += step) {
        const t = y * YEAR + STARTS[m];
        if (t >= range.from && t < range.to) out.push({ at: (t - range.from) / range.span, label: MONTHS[m] });
      }
      return out;
    }
    const steps = scale === 'clock' ? [5, 10, 15, 30, 60, 120, 180, 240, 360, 720, 1440] : [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 21600, 86400];
    const count = (s) => Math.floor(range.to / s) - Math.ceil(range.from / s) + 1;
    const step = steps.find((s) => count(s) <= max) || steps.at(-1);
    for (let t = Math.ceil(range.from / step) * step; t <= range.to; t += step) out.push({ at: (t - range.from) / range.span, label: timeWords(t, scale) });
    return out;
  }

  /* a sub-row for every block (each a list of [x0, x1]), so overlapping blocks never cover one another */
  function pack(blocks) {
    const rows = [];
    return blocks.map((parts) => {
      let i = rows.findIndex((taken) => parts.every(([a, b]) => taken.every(([c, d]) => b <= c || a >= d)));
      if (i < 0) i = rows.push([]) - 1;
      rows[i].push(...parts);
      return i;
    });
  }

  function onAndNext(lanes, now, scale = 'clock') {
    const on = [], next = [];
    const year = scale === 'year';
    const until = (b) => (year ? mod(b.start - now, YEAR) : b.start - now);
    for (const lane of lanes) {
      const waiting = [];
      for (const block of lane.blocks) {
        if (block.parts?.length === 0) continue; // wholly off the axis: not drawn, so not said
        const inside = year ? mod(now - block.start, YEAR) < (mod(block.end - block.start, YEAR) || YEAR) : now >= block.start && now < block.end;
        if (inside) on.push({ ...block, lane: lane.name });
        else if (until(block) > 0) waiting.push(block);
      }
      waiting.sort((a, b) => until(a) - until(b));
      if (waiting.length) next.push({ ...waiting[0], lane: lane.name });
    }
    return { on, next };
  }

  g.atelierLaneTimeline = { parseTime, parseRange, segments, nowAt, ticks, pack, timeWords, durationWords, onAndNext };
  if (!g.customElements) return;

  const LANES_MAX = 100, BLOCKS_MAX = 1000;
  const NARROW_px = 576; // 36rem: below this the list is the view
  const TICK_GAP_px = 56, LABEL_px = 40;
  const el = (tag, cls, parent, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = `lane-timeline__${cls}`;
    if (text !== undefined) node.textContent = text;
    parent?.append(node);
    return node;
  };
  const pct = (x) => `${+(x * 100).toFixed(4)}%`;
  const edge = (x) => (x < 0.06 ? 'start' : x > 0.94 ? 'end' : 'mid');
  const nameOf = (li) => {
    const copy = li.cloneNode(true);
    copy.querySelectorAll('ol, time, .lane-timeline__when').forEach((n) => n.remove());
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  class LaneTimeline extends HTMLElement {
    static observedAttributes = ['from', 'to', 'scale', 'now', 'totals', 'inline', 'ruler', 'label'];

    connectedCallback() {
      // parsed from the head, the list is not there yet
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this.isConnected && this.update(), { once: true });
      else this.update();
    }
    /* one redraw for all the attributes set in a task: from and to pass through ranges that are not valid */
    attributeChangedCallback(name) {
      if (!this.isConnected || document.readyState === 'loading') return;
      if (!this._changed) {
        this._changed = new Set();
        queueMicrotask(() => {
          const changed = this._changed;
          this._changed = null;
          if (!this.isConnected) return;
          // only a redraw of the now line keeps focus and the List view
          if (this._drawn && changed.size === 1 && changed.has('now')) this._now();
          else this.update();
        });
      }
      this._changed.add(name);
    }
    disconnectedCallback() { this.destroy(); }

    destroy() {
      this._off?.forEach((off) => off());
      this._off = null;
      this._drawn?.forEach((n) => n.remove());
      this._drawn = null;
      this.querySelectorAll('.lane-timeline__when').forEach((n) => n.remove());
      this.querySelectorAll('.lane-timeline__list a').forEach((a) => a.removeAttribute('tabindex'));
      this.querySelector('.lane-timeline__list')?.classList.remove('lane-timeline__list');
      delete this.dataset.view;
      delete this.dataset.narrow;
    }

    /* redraw: call after changing the list */
    update() {
      const scale = this.getAttribute('scale') || 'clock';
      const range = parseRange(this.getAttribute('from'), this.getAttribute('to'), scale);
      const inline = this.hasAttribute('inline'), rulerOnly = this.hasAttribute('ruler');
      const list = this.querySelector(':scope > ol:not(.lane-timeline__keys)');
      if (!list && !rulerOnly) throw new TypeError('lane-timeline: expected an <ol> of lanes, or the ruler attribute');
      // one unnamed lane may be written without the outer list
      const items = list ? [...list.children] : [];
      const flat = items.length && items[0].hasAttribute('data-start');
      const laneItems = flat ? [null] : items;
      if (laneItems.length > LANES_MAX) throw new RangeError(`lane-timeline: ${laneItems.length} lanes; ${LANES_MAX} at most`);
      let blockCount = 0;
      const lanes = laneItems.map((li) => ({
        name: li ? nameOf(li) : '',
        blocks: (li ? [...li.querySelectorAll(':scope > ol > li')] : items).map((item) => {
          if (++blockCount > BLOCKS_MAX) throw new RangeError(`lane-timeline: ${BLOCKS_MAX} blocks at most`);
          const { start, end, kind = 'fill' } = item.dataset;
          if (!['fill', 'hatch', 'outline'].includes(kind)) throw new RangeError(`lane-timeline: data-kind is fill, hatch or outline, got ${JSON.stringify(kind)}`);
          const link = item.querySelector('a[href]');
          if (link && inline) throw new TypeError('lane-timeline: inline blocks cannot hold links');
          const parts = segments(start, end, range, scale);
          const a = parseTime(start, scale), b = parseTime(end, scale, 'end');
          const last = scale === 'year' ? b - 1 : b;
          const length = scale === 'year' ? mod(b - a, YEAR) || YEAR : b - a;
          return { item, name: nameOf(item), kind, link, parts, start: a, end: b, length, when: `${timeWords(a, scale)} to ${timeWords(last, scale)}` };
        }),
      }));
      if (!rulerOnly) nowAt(this.getAttribute('now'), range, scale); // throws on a bad value

      this.destroy();
      this._drawn = [];
      this._off = [];
      this._state = { scale, range, inline, rulerOnly, list, lanes, pressed: false, width: -1 };
      const add = (node) => { this._drawn.push(node); return node; };

      if (list) {
        list.classList.add('lane-timeline__list');
        for (const { blocks } of lanes) for (const b of blocks) if (!b.item.querySelector('time')) el('span', 'when', b.item, ` ${b.when}`);
      }

      const scroll = add(el('div', 'scroll'));
      const sheet = el('div', 'sheet', scroll);
      sheet.style.setProperty('--_hours', scale === 'year' ? 0 : range.span / (scale === 'clock' ? 60 : 3600));
      if (rulerOnly || !inline) {
        const ruler = el('div', 'ruler', sheet);
        ruler.setAttribute('aria-hidden', 'true');
        if (!inline) el('span', 'name', ruler);
        this._state.ruler = el('span', 'axis', ruler);
      } else this._state.ruler = null;

      for (const lane of lanes) {
        const row = el('div', 'lane', sheet);
        if (!inline) {
          const name = el('span', 'name', row, lane.name);
          name.setAttribute('aria-hidden', 'true');
          if (this.hasAttribute('totals')) el('span', 'total', name, durationWords(lane.blocks.reduce((n, b) => n + (b.parts.length && b.length), 0), scale));
        }
        const track = el('span', 'track', row);
        const rows = pack(lane.blocks.map((b) => b.parts));
        track.style.setProperty('--_rows', Math.max(1, ...rows.map((r) => r + 1)));
        lane.blocks.forEach((b, i) => {
          b.nodes = b.parts.map(([x0, x1], part) => {
            const linked = b.link && part === 0;
            const node = el(linked ? 'a' : 'span', 'block', track);
            node.dataset.kind = b.kind;
            node.style.setProperty('--_x', pct(x0));
            node.style.setProperty('--_w', pct(x1 - x0));
            node.style.setProperty('--_i', rows[i]);
            node.title = `${b.name}, ${b.when}`;
            if (linked) {
              node.href = b.link.getAttribute('href');
              node.setAttribute('aria-label', `${b.name}, ${lane.name}, ${b.when}`);
            } else node.setAttribute('aria-hidden', 'true');
            el('span', 'text', node, b.name);
            return node;
          });
        });
      }

      if (!rulerOnly) this._state.line = el('div', 'now', sheet);
      this._state.line?.setAttribute('aria-hidden', 'true');
      this._state.sheet = sheet;
      this._state.scroll = scroll;

      if (!inline && !rulerOnly) {
        const bar = add(el('div', 'bar'));
        const status = el('p', 'status', bar);
        const jump = el('button', 'button', bar, 'Scroll to now');
        const toggle = el('button', 'button', bar, 'List');
        jump.type = toggle.type = 'button';
        jump.hidden = true;
        toggle.setAttribute('aria-pressed', 'false');
        toggle.addEventListener('click', () => { this._state.pressed = !this._state.pressed; this._view(); });
        jump.addEventListener('click', () => {
          const label = this._state.ruler.offsetLeft;
          scroll.scrollLeft = this._state.line.offsetLeft - label - (scroll.clientWidth - label) / 3;
        });
        const keys = add(el('ol', 'keys'));
        keys.setAttribute('aria-hidden', 'true');
        Object.assign(this._state, { status, jump, toggle, keys });
        this.prepend(scroll, keys, bar);
      } else this.prepend(scroll);

      this._now();
      this._measure(true);
      this._watch();
    }

    _watch() {
      const s = this._state, off = this._off;
      const resize = new ResizeObserver(() => this._measure());
      resize.observe(this);
      off.push(() => resize.disconnect());
      const refit = () => this._off && this._measure(true);
      // a new face changes what fits without changing the width
      document.fonts?.ready.then(refit);
      document.fonts?.addEventListener('loadingdone', refit);
      off.push(() => document.fonts?.removeEventListener('loadingdone', refit));
      const unsubscribe = g.atelier?.onTheme(refit);
      if (unsubscribe) off.push(unsubscribe);
      if (s.rulerOnly || s.scale === 'elapsed') return;
      let seen = true;
      const wake = () => { if (seen && !document.hidden && !this.hasAttribute('now')) this._now(); };
      const view = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; wake(); });
      view.observe(this);
      document.addEventListener('visibilitychange', wake);
      const timer = setInterval(wake, 60000);
      off.push(() => { view.disconnect(); clearInterval(timer); document.removeEventListener('visibilitychange', wake); });
    }

    _now() {
      const s = this._state;
      if (!s.line) return;
      const now = nowAt(this.getAttribute('now'), s.range, s.scale);
      s.line.hidden = now === null;
      this.querySelector('.lane-timeline__flag')?.remove();
      s.at = now === null ? null : (now - s.range.from) / s.range.span;
      if (now !== null) {
        s.line.style.setProperty('--_at', s.at);
        if (s.ruler) {
          const flag = el('span', 'flag', s.ruler, `now ${timeWords(now, s.scale)}`);
          flag.style.setProperty('--_x', pct(s.at));
          flag.dataset.edge = edge(s.at);
        }
      }
      this.toggleAttribute('data-now', now !== null);
      this._jump();
      if (!s.status) return;
      const say = (b, when) => `${b.name} (${b.lane}${when ? `, ${timeWords(b.start, s.scale)}` : ''})`;
      const { on, next } = now === null ? { on: [], next: [] } : onAndNext(s.lanes, now, s.scale);
      s.status.textContent = now === null ? '' : `At ${timeWords(now, s.scale)}. On now: ${on.map((b) => say(b)).join(', ') || 'nothing'}. Next: ${next.map((b) => say(b, true)).join(', ') || 'nothing'}.`;
    }

    _jump() {
      const s = this._state;
      if (s.jump) s.jump.hidden = s.scroll.scrollWidth <= s.scroll.clientWidth + 1 || s.at === null || this.dataset.view === 'list';
    }

    _view() {
      const s = this._state;
      if (s.inline || !s.list) return;
      const narrow = this.hasAttribute('data-narrow');
      const shown = narrow || s.pressed;
      this.dataset.view = shown ? 'list' : 'plot';
      s.toggle.hidden = narrow;
      s.toggle.setAttribute('aria-pressed', String(s.pressed));
      // links in a list nobody can see must not take focus
      for (const a of s.list.querySelectorAll('a')) shown ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1');
    }

    /* everything that depends on width. offset, client and scroll widths ignore CSS transforms. */
    _measure(force = false) {
      const s = this._state, width = this.offsetWidth;
      if (!this._drawn || (!force && width === s.width)) return;
      s.width = width;
      this.toggleAttribute('data-narrow', !s.inline && !s.rulerOnly && width > 0 && width < NARROW_px);
      this._view();
      if (s.list && s.inline) for (const a of s.list.querySelectorAll('a')) a.setAttribute('tabindex', '-1');

      const track = s.ruler || s.sheet.querySelector('.lane-timeline__track');
      const max = Math.max(2, Math.floor((track?.offsetWidth || width) / TICK_GAP_px));
      const major = ticks(s.range, s.scale, max);
      this.style.setProperty('--_grid', major.filter((t) => t.at > 0 && t.at < 1).map((t) => `linear-gradient(var(--line), var(--line)) ${pct(t.at)} 0 / 1px 100% no-repeat`).join(', ') || 'none');
      if (s.ruler) {
        s.ruler.querySelectorAll('.lane-timeline__tick').forEach((n) => n.remove());
        for (const t of ticks(s.range, s.scale, max * 4)) {
          // a label with no room before the end would run off the axis: the mark stays, unnamed
          const labelled = major.some((m) => Math.abs(m.at - t.at) < 1e-9) && (1 - t.at) * (track?.offsetWidth || width) >= LABEL_px;
          const tick = el('span', 'tick', s.ruler, labelled ? t.label : '');
          tick.style.setProperty('--_x', pct(t.at));
          if (labelled) tick.dataset.major = '';
        }
      }

      s.keys?.replaceChildren();
      if (s.keys) for (const lane of s.lanes) for (const b of lane.blocks) for (const node of b.nodes) {
        const text = node.firstChild;
        delete node.dataset.fit;
        text.textContent = b.name;
        if (!node.offsetWidth || text.scrollWidth <= text.clientWidth) continue;
        // too narrow for its name: a number that keys into the line under the plot
        const n = s.keys.children.length + 1;
        text.textContent = n;
        node.dataset.fit = 'key';
        el('li', '', s.keys, `${b.name} (${lane.name}, ${b.when})`);
      }

      if (!s.jump) return;
      const over = s.scroll.scrollWidth > s.scroll.clientWidth + 1;
      this._jump();
      if (over) {
        s.scroll.tabIndex = 0;
        s.scroll.setAttribute('role', 'region');
        s.scroll.setAttribute('aria-label', `${this.getAttribute('label') || 'Timeline'}, scrolls sideways`);
      } else for (const name of ['tabindex', 'role', 'aria-label']) s.scroll.removeAttribute(name);
    }
  }
  customElements.define('lane-timeline', LaneTimeline);
})(globalThis);
