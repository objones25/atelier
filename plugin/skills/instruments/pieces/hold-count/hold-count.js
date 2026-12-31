/* <hold-count label="Database cutover" at="2026-12-30T16:00:00Z" now?="…"> <ol>
     <li data-t="60" data-hold="30">Go or no-go</li>   <- minutes of work left; data-hold: a built-in hold, in minutes
   </ol></hold-count>
   el.hold(reason, {at}) stops the work clock, el.resume({at}) restarts it; `at` defaults to now.
   Every instant given as text needs Z or an offset. Times are shown in the viewer's zone, named in the header,
   with the date when it is not today. `label` may change; `at` is fixed once drawn.
   el.snapshot is what is drawn: the clocks, the status, the bar of what is still ahead
   (snapshot.ahead: [{kind: 'work'|'hold', ms}] from now, as if any unplanned hold were released now)
   and when each milestone was reached (snapshot.reached: Map of t_ms to wall ms, arrival, not the end of a hold).
   Offscreen or in a hidden tab nothing is redrawn or announced until it is seen again. Needs ../../assets/instrument.js and hold-count.css.
   holdCount.count(), .clock() and .span() are the same logic without a page. */
(function (g) {
  const MIN = 60_000;

  // plan: {at_ms, marks: [{t_ms, hold_ms}]}; holds: [{from_ms, to_ms|null, reason}] in order, not overlapping
  function count(plan, holds, now_ms) {
    const built = plan.marks.filter((m) => m.hold_ms > 0).map((m) => ({ t: m.t_ms, left: m.hold_ms })).sort((a, b) => b.t - a.t);
    const top = Math.max(...plan.marks.map((m) => m.t_ms));
    const planned_start = plan.at_ms - top - built.reduce((sum, b) => sum + b.left, 0);
    let wall = Math.min(planned_start, holds[0]?.from_ms ?? now_ms, now_ms);
    let t = top + (planned_start - wall), done_ms = null;
    const reached = new Map(); // when work left arrived at each mark: the start of its hold, not the end
    if (t === top) reached.set(top, wall);
    if (!t) done_ms = wall; // a plan with only a zero mark, at or after its time

    const advance = (until, stopped) => {
      // each turn finishes a hold, reaches a mark or arrives at `until`
      for (let turn = 0; turn <= 2 * built.length + 1 && wall < until && done_ms === null; turn++) {
        const next = built.find((b) => b.left > 0 && b.t <= t);
        if (next?.t === t) { // a built-in hold runs on wall time, stopped count or not
          const dt = Math.min(next.left, until - wall);
          next.left -= dt; wall += dt;
        } else if (stopped) wall = until;
        else {
          const dt = Math.min(until - wall, t - (next?.t ?? 0));
          for (const m of plan.marks) if (m.t_ms < t && m.t_ms >= t - dt) reached.set(m.t_ms, wall + t - m.t_ms);
          t -= dt; wall += dt;
          if (!t) done_ms = wall;
        }
      }
    };
    for (const h of holds) {
      if (h.from_ms > now_ms) break;
      advance(h.from_ms, false);
      advance(Math.min(h.to_ms ?? now_ms, now_ms), true);
    }
    advance(now_ms, false);

    // what is still to come from now with nothing stopping it: work, broken by the built-in holds left
    const ahead = [];
    if (done_ms === null) {
      let from = t;
      for (const b of built.filter((b) => b.t <= t && b.left > 0)) {
        if (from > b.t) ahead.push({ kind: 'work', ms: from - b.t });
        ahead.push({ kind: 'hold', ms: b.left });
        from = b.t;
      }
      if (from) ahead.push({ kind: 'work', ms: from });
    }

    // when work left will reach `mark`, if nothing is holding it from now on
    const due = (mark) => (done_ms !== null || mark >= t ? null
      : now_ms + (t - mark) + built.reduce((sum, b) => sum + (b.t <= t && b.t > mark ? b.left : 0), 0));
    const open = done_ms === null && holds.find((h) => h.from_ms <= now_ms && (h.to_ms === null || h.to_ms > now_ms));
    const inside = done_ms === null && built.find((b) => b.t === t && b.left > 0);
    const held = open ? { kind: 'unplanned', reason: open.reason, since_ms: open.from_ms }
      : inside ? { kind: 'planned', until_ms: now_ms + inside.left } : null;
    const zero = done_ms ?? (t ? due(0) : now_ms);
    const waiting_ms = inside ? inside.t : null; // the mark whose built-in hold has time left, held or not
    return { waiting_ms, t_ms: t, l_ms: plan.at_ms - (done_ms ?? now_ms), late_ms: zero - plan.at_ms, held, done_ms, due, ahead, reached };
  }

  const two = (n) => String(n).padStart(2, '0');
  function clock(ms) {
    const s = Math.floor(Math.abs(ms) / 1000), days = Math.floor(s / 86400);
    return `${days ? `${days}\u00a0d ` : ''}${Math.floor(s / 3600) % 24}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  }
  function span(ms) {
    if (!ms) return '0';
    if (ms < MIN) return `${Math.round(ms / 1000)}\u00a0s`;
    const min = Math.floor(ms / MIN), h = Math.floor(min / 60);
    return [h && `${h}\u00a0h`, min % 60 && `${min % 60}\u00a0min`].filter(Boolean).join(' ');
  }
  g.holdCount = { count, clock, span };
  if (!g.customElements) return;

  // the one way a time is written: the date is added when it is not today's
  function when(ms, now_ms) {
    const d = new Date(ms), now = new Date(now_ms);
    const hhmm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === now.toDateString()) return hhmm;
    const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' }) });
    return `${date} ${hhmm}`.replaceAll(' ', '\u00a0');
  }
  const zone = (ms) => new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' }).formatToParts(ms).find((p) => p.type === 'timeZoneName').value;
  const add = (tag, cls, parent) => { const n = document.createElement(tag); n.className = cls; parent.append(n); return n; };
  const time = (value, what) => {
    if (value === null) throw new RangeError(`hold-count: needs an \`${what}\``);
    const ms = typeof value === 'number' ? value : Date.parse(value);
    if (!Number.isFinite(ms)) throw new RangeError(`hold-count: ${what}="${value}" is not a date`);
    if (typeof value === 'string' && !/T.*(Z|[+-]\d\d(:?\d\d)?)$/i.test(value)) throw new RangeError(`hold-count: ${what}="${value}" needs a time and Z or an offset such as +00:00, or it is a different moment for each viewer`);
    if (typeof value === 'string') {
      // Date.parse rolls 30 February into March and takes 24:00 as the next day
      const [, year, month, day, hour] = /^(\d{4})-(\d\d)-(\d\d)T(\d\d)/.exec(value) ?? [];
      if (!(day <= new Date(Date.UTC(year, month, 0)).getUTCDate() && hour < 24)) throw new RangeError(`hold-count: ${what}="${value}" is not a date`);
    }
    return ms;
  };
  const minutes = (li, name, fallback) => {
    const raw = li.getAttribute(name) ?? fallback;
    if (!/^\d+$/.test(raw ?? '')) throw new RangeError(`hold-count: ${name}="${raw}" must be a whole number of minutes`);
    return Number(raw) * MIN;
  };
  const lateness = (ms) => (ms > 0 ? `${span(ms)} late` : 'on schedule');
  const sentence = (s, at) => {
    if (s.done_ms !== null) return `Zero reached at ${at(s.done_ms)}, ${lateness(s.late_ms)}.`;
    if (s.held?.kind === 'unplanned') return `Holding since ${at(s.held.since_ms)}: ${s.held.reason.replace(/\.$/, '')}. ${lateness(s.late_ms).replace(/^on/, 'On')} if released now.`;
    const rest = `${lateness(s.late_ms).replace(/^on/, 'On')}.`;
    return s.held ? `Holding: planned hold until ${at(s.held.until_ms)}. ${rest}` : `Counting. ${rest}`;
  };

  class HoldCount extends HTMLElement {
    static observedAttributes = ['at', 'label'];

    attributeChangedCallback(name) {
      if (!this.plan) return;
      if (name === 'label') return this.name();
      const raw = this.getAttribute('at') ?? '';
      if (/(Z|[+-]\d\d(:?\d\d)?)$/i.test(raw) && Date.parse(raw) === this.plan.at_ms) return;
      throw new Error('hold-count: `at` is fixed once drawn; replace the element to reschedule');
    }

    name() {
      const label = this.getAttribute('label') || 'Countdown';
      this.setAttribute('aria-label', label);
      this.title_.textContent = label;
    }

    // true while the parser is still inside this element, so the list may be incomplete
    parsing() {
      if (this.plan || document.readyState !== 'loading') return false;
      for (let n = this; n; n = n.parentNode) if (n.nextSibling) return false;
      return true;
    }

    connectedCallback() {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', () => this.isConnected && this.connectedCallback(), { once: true }); return; }
      if (!this.plan) this.build();
      this.visible = true;
      this.observer = new IntersectionObserver((entries) => { this.visible = entries.at(-1).isIntersecting; this.watch(); });
      this.observer.observe(this);
      document.addEventListener('visibilitychange', this.watch);
      this.watch();
    }

    disconnectedCallback() {
      clearTimeout(this.timer);
      this.observer?.disconnect();
      document.removeEventListener('visibilitychange', this.watch);
    }

    build() {
      const list = this.querySelector(':scope > ol');
      const items = [...(list?.querySelectorAll(':scope > li') ?? [])]; // a list may hold scripts too
      if (!items.length) throw new TypeError('hold-count: needs an <ol> of milestones');
      const at_ms = time(this.getAttribute('at'), 'at');
      const start = this.getAttribute('now');
      // a fixed `now` still runs forward in real time, which is what a demo or a replay needs
      const offset = start === null ? 0 : time(start, 'now') - Date.now();
      this.raw = () => Date.now() + offset;
      const marks = items.map((li) => ({ li, t_ms: minutes(li, 'data-t'), hold_ms: minutes(li, 'data-hold', '0') })).sort((a, b) => b.t_ms - a.t_ms);
      if (marks.some((m) => !m.t_ms && m.hold_ms)) throw new RangeError('hold-count: data-hold on data-t="0" would hold a count that has finished');
      this.plan = { at_ms, marks };
      this.holds ??= [];

      // a copy made by cloneNode or innerHTML arrives already drawn: take that drawing off and start from the markup
      for (const old of this.querySelectorAll(':scope > [class^="hold-count__"]:not(ol), :scope > [aria-live]')) old.remove();
      for (const { li } of marks) {
        const what = li.querySelector(':scope > .hold-count__what');
        what?.querySelector(':scope > .hold-count__built')?.remove();
        if (what) li.replaceChildren(...what.childNodes);
      }

      this.classList.add('hold-count');
      this.setAttribute('role', 'group');
      const head = document.createElement('div');
      head.className = 'hold-count__head';
      this.title_ = add('span', 'hold-count__name', head);
      this.scheduled = add('span', 'hold-count__at', head);
      this.name();
      const clocks = document.createElement('div');
      clocks.className = 'hold-count__clocks';
      this.readouts = ['wall', 'work'].map((kind) => {
        const box = add('div', `hold-count__clock hold-count__clock--${kind}`, clocks);
        const name = add('span', 'hold-count__label', box);
        return { sign: add('b', 'hold-count__sign', name), words: add('span', '', name), value: add('span', 'hold-count__value', box) };
      });
      this.status = document.createElement('p');
      this.status.className = 'hold-count__status';
      this.ahead = document.createElement('div');
      this.ahead.className = 'hold-count__ahead';
      this.sum = add('p', 'hold-count__sum', this.ahead);
      const bar = add('div', 'hold-count__bar', this.ahead);
      bar.setAttribute('aria-hidden', 'true'); // the sum, the label below and the status say it in words
      this.track = add('div', 'hold-count__track', bar);
      this.past = add('i', 'hold-count__past', bar);
      add('i', 'hold-count__target', bar);
      // two lines, so the labels can't meet however small the overrun is
      const line = () => add('span', '', add('p', 'hold-count__scale', this.ahead));
      this.dueWords = line();
      this.dueWords.className = 'hold-count__when-due';
      this.over = line();
      this.over.className = 'hold-count__over';
      this.prepend(head, clocks, this.ahead, this.status);
      list.classList.add('hold-count__marks');
      for (const m of marks) {
        const name = document.createElement('span');
        name.className = 'hold-count__what';
        m.name = m.li.textContent.replace(/\s+/g, ' ').trim();
        name.append(...m.li.childNodes);
        add('span', 'hold-count__mark', m.li).textContent = `T−${span(m.t_ms)}`;
        m.li.append(name);
        if (m.hold_ms) add('span', 'hold-count__built', name).textContent = `, then a ${span(m.hold_ms)} hold`;
        m.when = add('span', 'hold-count__when', m.li);
        list.append(m.li);
      }
      this.tally = add('p', 'hold-count__tally', this);
      this.twin = instrument.twin(this, 2000);
      // names reached but not yet spoken: the twin keeps only its latest sentence
      this.pending = [];
      new MutationObserver(() => { if (this.twin.node.textContent) this.pending = []; }).observe(this.twin.node, { childList: true });
      this.watch = () => {
        clearTimeout(this.timer);
        if (!this.isConnected || document.visibilityState === 'hidden' || !this.visible) return;
        this.paint();
        const now = new Date(this.raw());
        // after zero only the dates can change, at midnight; before it, wake on the next whole second of the count
        const wait_ms = this.snapshot.done_ms !== null
          ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now + 1000
          : (((this.plan.at_ms - now) % 1000) + 1000) % 1000 || 1000;
        this.timer = setTimeout(this.watch, wait_ms);
      };
    }

    // whole seconds from the scheduled zero, so both clocks turn over together
    now() { return this.plan.at_ms - Math.ceil((this.plan.at_ms - this.raw()) / 1000) * 1000; }

    stamp(value) {
      const now = this.now();
      const at = value === undefined ? now : this.plan.at_ms - Math.ceil((this.plan.at_ms - time(value, 'at')) / 1000) * 1000;
      if (at > now) throw new RangeError('hold-count: a hold or resume cannot be in the future');
      const last = this.holds.at(-1);
      if (last && at < (last.to_ms ?? last.from_ms)) throw new RangeError('hold-count: that is earlier than the last hold or resume');
      return at;
    }

    // from a script inside the list, the call waits for the rest of it
    later(call) { document.addEventListener('DOMContentLoaded', call, { once: true }); }

    hold(reason, { at } = {}) {
      if (this.parsing()) return this.later(() => this.hold(reason, { at }));
      if (!this.plan) this.build();
      if (typeof reason !== 'string' || !reason.trim()) throw new TypeError('hold-count: hold() needs a reason');
      if (this.holds.at(-1)?.to_ms === null) throw new Error('hold-count: already holding');
      const from_ms = this.stamp(at);
      if (count(this.plan, this.holds, from_ms).done_ms !== null) throw new Error('hold-count: the count has already reached zero');
      this.holds.push({ from_ms, to_ms: null, reason: reason.trim() });
      this.watch();
    }

    resume({ at } = {}) {
      if (this.parsing()) return this.later(() => this.resume({ at }));
      if (!this.plan) this.build();
      const open = this.holds.at(-1);
      if (open?.to_ms !== null) throw new Error('hold-count: not holding');
      open.to_ms = this.stamp(at);
      this.watch();
    }

    paint() {
      const now_ms = this.now();
      const s = count(this.plan, this.holds, now_ms);
      const at = (ms) => when(ms, now_ms);
      const before = this.snapshot;
      this.snapshot = s;
      const [wall, work] = this.readouts;
      const past = s.l_ms < 0;
      wall.sign.textContent = past ? 'L+' : 'L−';
      wall.words.textContent = past ? ' past the scheduled time' : ' to the scheduled time';
      wall.value.textContent = clock(s.l_ms);
      work.sign.textContent = 'T−';
      work.words.textContent = s.held ? ' of work left, holding' : ' of work left';
      work.value.textContent = clock(s.t_ms);
      if (s.held) this.dataset.held = s.held.kind;
      else delete this.dataset.held;
      this.toggleAttribute('data-late', s.late_ms > 0);
      this.toggleAttribute('data-days', Math.max(Math.abs(s.l_ms), s.t_ms) >= 86_400_000);
      this.scheduled.textContent = `Scheduled ${at(this.plan.at_ms)} ${zone(this.plan.at_ms)}`;
      this.status.textContent = sentence(s, at);
      this.paintAhead(s, at);

      let done = 0, later = 0, near = 0;
      for (const m of this.plan.marks) {
        const passed = s.t_ms <= m.t_ms;
        const here = m.t_ms === s.waiting_ms;
        m.li.dataset.state = here ? 'here' : passed ? 'done' : 'next';
        const show = s.done_ms !== null || here || (!passed && near++ < 3);
        m.li.toggleAttribute('data-near', show);
        m.when.textContent = here ? 'holding here' : passed ? `done ${at(s.reached.get(m.t_ms))}` : `${s.held?.kind === 'unplanned' ? 'earliest' : 'due'} ${at(s.due(m.t_ms))}`;
        if (!show) passed ? done++ : later++;
      }
      // after zero the list is the record, and the holds say why it ran when it did
      this.tally.textContent = s.done_ms !== null
        ? this.holds.map((h) => `Held ${at(h.from_ms)} to ${at(h.to_ms)}: ${h.reason.replace(/\.$/, '')}.`).join(' ')
        : [done && `${done} done`, later && `${later} more after these`].filter(Boolean).join(', ');

      // ticks are never announced: only milestones, a hold, a release and zero
      const held_anew = this.holds.length > this.told; // also one that ended before it was ever drawn
      this.told = this.holds.length;
      if (!before) return;
      // by time, so two milestones with one name are two; every one passed since the last drawing is named
      const passed = this.plan.marks.filter((m) => s.t_ms <= m.t_ms && before.t_ms > m.t_ms);
      const state = (x) => `${x.held?.kind}|${x.held?.reason}|${x.done_ms !== null}`;
      if (state(before) === state(s) && !held_anew && !passed.length) return;
      this.pending.push(...passed.map((m) => m.name));
      const reached = this.pending.length ? `${this.pending.join(', ')} reached. ` : '';
      const released = (before.held || held_anew) && !s.held && s.done_ms === null ? 'Resumed. ' : '';
      this.twin.say(`${this.getAttribute('label') || 'Countdown'}: ${reached}${released}${sentence(s, at)}`.replace(/\u00a0/g, ' '));
    }

    paintAhead(s, at) {
      this.ahead.hidden = !s.ahead.length;
      if (!s.ahead.length) return;
      const total = (kind) => s.ahead.reduce((ms, x) => ms + (!kind || x.kind === kind ? x.ms : 0), 0);
      const needed = total(), left = Math.max(0, s.l_ms);
      const scale = Math.max(left, needed); // one wall-time scale from now

      const term = (kind, words) => {
        const n = document.createElement('span');
        n.className = `hold-count__term${kind ? ` hold-count__term--${kind}` : ''}`;
        n.textContent = words;
        return n;
      };
      const hold = total('hold');
      const words = `planned hold${s.ahead.filter((x) => x.kind === 'hold').length > 1 ? 's' : ''}${s.ahead[0].kind === 'hold' ? ' left' : ''}`;
      this.sum.replaceChildren(
        ...(s.held?.kind === 'unplanned' ? ['If released now: '] : []),
        ...(hold ? [term('work', `${clock(total('work'))} work`), ' + ', term('hold', `${clock(hold)} ${words}`), ' = ', term('', `${clock(needed)} needed`)]
          : [term('work', `${clock(needed)} work needed`)]),
      );
      this.track.replaceChildren(...s.ahead.map((x) => {
        const n = document.createElement('i');
        n.className = 'hold-count__seg';
        n.dataset.kind = x.kind;
        n.style.width = `${(x.ms / scale) * 100}%`;
        return n;
      }));
      const share = left / scale;
      this.ahead.style.setProperty('--_at', share);
      // an overrun too thin to see moves the mark in a little; it never runs past the end of the bar
      this.ahead.style.setProperty('--_mark', needed > left ? `min(${share * 100}%, 100% - 12px)` : `${share * 100}%`);
      this.past.hidden = needed <= left;
      this.dueWords.textContent = `${at(this.plan.at_ms)}${s.l_ms > 0 ? '' : ' passed'}`;
      this.over.textContent = s.late_ms > 0 ? `${span(s.late_ms)} late` : '';
    }
  }
  customElements.define('hold-count', HoldCount);
})(globalThis);
