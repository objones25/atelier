/* train formation: coaches in platform order against lettered sectors, with class, facilities and how full each is.
   atelierViz.trainFormation({ label, coaches, sectors?, front?, asOf? }) -> <figure>
   coaches, front of the train first: { label, sector?: 'A' | ['A', 'B'], class?: '1' | '2' | '1/2' | other,
     facilities?: [text], occupancy?: a GTFS Realtime OccupancyStatus, percentage?: share of capacity, -1 for no data }
   sectors: the platform's sector names, left to right on the drawing. front: 'left' | 'right', needed only when
   every coach is in one sector.
   atelierViz.formationPlan(same) -> { front, columns, ruler, empty, coaches, finding } */
(function (g) {
  const v = g.atelierViz;
  const COACHES_MAX = 40;
  const UNITS = 2; // grid units a coach, so a sector boundary can fall at its middle
  // GTFS: the statuses are in order but not on a linear scale, so they are steps and never a percentage
  const STATUS = new Map([
    ['EMPTY', { step: 0, word: 'Nearly empty' }],
    ['MANY_SEATS_AVAILABLE', { step: 1, word: 'Many seats' }],
    ['FEW_SEATS_AVAILABLE', { step: 2, word: 'Few seats' }],
    ['STANDING_ROOM_ONLY', { step: 3, word: 'Standing room' }],
    ['CRUSHED_STANDING_ROOM_ONLY', { step: 4, word: 'Little standing room' }],
    ['FULL', { step: 5, word: 'Full' }],
    ['NOT_ACCEPTING_PASSENGERS', { closed: true, word: 'Not boarding' }],
    ['NOT_BOARDABLE', { closed: true, word: 'Not for passengers' }],
  ]);
  const STEPS = 5;
  const CLASS = new Map([['1', '1st'], ['2', '2nd'], ['1/2', '1st and 2nd']]);
  const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
  const named = (one, many, list) => `${list.length > 1 ? many : one} ${and(list)}`;
  const inSectors = (list) => named('sector', 'sectors', list);
  const ofCoaches = (list) => named('coach', 'coaches', list.map((c) => c.label));
  const lower = (s) => s[0].toLowerCase() + s.slice(1);
  const className = (c) => CLASS.get(c) ?? c;

  const load = ({ occupancy, percentage }) => {
    const none = { step: null, share: null, closed: false };
    const known = STATUS.get(occupancy);
    if (known?.closed) return { ...none, ...known };
    if (Number.isFinite(percentage) && percentage >= 0) return { ...none, step: known?.step ?? null, share: Math.round(percentage), word: `${Math.round(percentage)}% full` };
    if (known) return { ...none, ...known };
    const silent = (percentage ?? -1) === -1 && (occupancy ?? 'NO_DATA_AVAILABLE') === 'NO_DATA_AVAILABLE';
    return { ...none, word: silent ? 'No data' : 'Unreadable' };
  };
  const isKnown = (c) => c.step !== null || c.share !== null;
  const place = (c) => c.sectors.length ? `, ${inSectors(c.sectors)}` : '';

  /* the least full of some coaches that all take passengers */
  const compare = (open) => {
    const known = open.filter(isKnown);
    if (!known.length) return { text: 'No occupancy data', best: [] };
    const key = ['share', 'step'].find((k) => known.every((c) => c[k] !== null));
    if (!key) return { text: 'Occupancy is given in two ways that cannot be compared', best: [] };
    const least = Math.min(...known.map((c) => c[key]));
    const best = known.filter((c) => c[key] === least);
    const how = `(${lower(best[0].word)})`;
    if (best.length === known.length && known.length > 1) return { text: `The same in every coach ${known.length < open.length ? 'with data ' : ''}${how}`, best: [] };
    const sectors = best.every((c) => c.sectors.length) ? [...new Set(best.flatMap((c) => c.sectors))] : [];
    const where = `${ofCoaches(best)}${place({ sectors })} ${how}`;
    return known.length === 1 ? { text: `C${where.slice(1)}`, best: [] } : { text: `Most room in ${where}`, best };
  };
  const findRoom = (coaches) => {
    const open = coaches.filter((c) => !c.closed);
    if (!open.length) return { text: 'No coach is taking passengers.', best: [] };
    if (!open.some(isKnown)) return { text: 'No occupancy data for this train.', best: [] };
    const classes = (c) => (c.class === '1/2' ? ['1', '2'] : [c.class ?? '']);
    const groups = [...new Set(open.flatMap(classes))].sort((a, b) => !a - !b || a.localeCompare(b));
    const found = groups.map((name) => {
      const { text, best } = compare(open.filter((c) => classes(c).includes(name)));
      if (groups.length === 1 && !name) return { text: `${text}.`, best };
      return { text: `${name ? `${className(name)} class` : 'Other coaches'}: ${lower(text)}.`, best };
    });
    const silent = open.filter((c) => !isKnown(c));
    const missing = silent.length ? [`No data for ${ofCoaches(silent)}.`] : [];
    return { text: [...found.map((f) => f.text), ...missing].join(' '), best: found.flatMap((f) => f.best) };
  };

  v.formationPlan = ({ label, coaches, sectors = [], front }) => {
    const fail = (why) => { throw new RangeError(`train-formation: ${why}`); };
    if (!label) fail('label is required');
    if (!coaches?.length || coaches.length > COACHES_MAX) fail(`needs 1 to ${COACHES_MAX} coaches, got ${coaches?.length ?? 0}`);
    if (new Set(sectors).size !== sectors.length) fail('a sector is listed twice');
    if (![undefined, 'left', 'right'].includes(front)) fail(`front is 'left' or 'right', got "${front}"`);

    let row = coaches.map((c, i) => {
      if (!c.label) fail(`coach ${i + 1} has no label`);
      const on = [c.sector ?? []].flat().map((name) => {
        const s = sectors.indexOf(name);
        if (s < 0) fail(`coach ${c.label} is in sector "${name}", which is not in sectors`);
        return s;
      }).sort((a, b) => a - b);
      if (on.length > 2 || (on.length === 2 && on[1] - on[0] !== 1)) fail(`coach ${c.label} can stand in one sector or across two neighbours`);
      return { label: `${c.label}`, class: c.class === undefined || c.class === null ? null : `${c.class}`, facilities: c.facilities ?? [], ...load(c), on };
    });

    const placed = row.filter((c) => c.on.length);
    const middle = (c) => (c.on[0] + c.on.at(-1)) / 2;
    const run = placed.length ? Math.sign(middle(placed.at(-1)) - middle(placed[0])) : 0;
    const derived = run ? (run > 0 ? 'left' : 'right') : undefined;
    if (derived && front && derived !== front) fail(`front is '${front}', but the coaches' sectors put it on the ${derived}`);
    if (!derived && !front && sectors.length) fail("the sectors do not show which way the train leaves; pass front: 'left' or 'right'");
    front = derived ?? front ?? 'left';
    if (front === 'right') row.reverse();

    // walk the platform: order must hold, and a coach without a sector gets one only if its neighbours agree on it
    row.forEach((c, i) => {
      if (!c.on.length) return;
      const before = row.slice(0, i).findLastIndex((x) => x.on.length);
      if (before < 0) return;
      const step = c.on[0] - row[before].on.at(-1);
      if (step < 0) fail(`coach ${c.label} is out of sector order`);
      // a coach reaches at most two sectors, so k unplaced ones can fill 2k between their neighbours
      if (step > 2 * (i - before - 1) + 1) fail(`the train has a gap between sectors ${sectors[row[before].on.at(-1)]} and ${sectors[c.on[0]]}`);
      if (step === 0) for (let k = before + 1; k < i; k++) row[k].on = [c.on[0]];
    });

    // sectors past an end coach are empty; past an unplaced one they may not be
    const ahead = row[0].on.length ? sectors.slice(0, row[0].on[0]) : [];
    const behind = row.at(-1).on.length ? sectors.slice(row.at(-1).on.at(-1) + 1) : [];
    const ruler = ahead.map((name, i) => ({ name, from: i * UNITS, to: (i + 1) * UNITS, empty: true }));
    const start = ahead.length * UNITS;
    const extend = (name, from, to) => {
      const last = ruler.at(-1);
      if (last && last.name === name) last.to = to;
      else ruler.push({ name, from, to, empty: false });
    };
    row = row.map((c, i) => ({ ...c, start: start + i * UNITS }));
    if (sectors.length) for (const c of row) {
      if (c.on.length === 2) {
        extend(sectors[c.on[0]], c.start, c.start + 1);
        extend(sectors[c.on[1]], c.start + 1, c.start + UNITS);
      } else extend(c.on.length ? sectors[c.on[0]] : null, c.start, c.start + UNITS);
    }
    const end = start + row.length * UNITS;
    behind.forEach((name, i) => ruler.push({ name, from: end + i * UNITS, to: end + (i + 1) * UNITS, empty: true }));

    const out = row.map(({ on, ...c }) => ({ ...c, sectors: on.map((s) => sectors[s]) }));
    const room = findRoom(front === 'right' ? [...out].reverse() : out);
    for (const c of out) c.best = room.best.includes(c);
    return { front, columns: end / UNITS + behind.length, ruler, empty: [...ahead, ...behind], coaches: out, finding: room.text };
  };

  v.trainFormation = (o) => {
    const p = v.formationPlan(o);
    const { front, coaches } = p;
    const fig = v.figure('train-formation', `${o.label} formation`, o.label);
    v.finding(fig, { state: 'info', text: p.finding, asOf: o.asOf });

    const track = v.html('div', { class: 'train-formation__track', dir: 'ltr' }, v.html('div', { class: 'train-formation__scroll' }, fig));
    const isStub = (column) => p.ruler.some((r) => r.empty && r.from === column * UNITS);
    track.style.gridTemplateColumns = Array.from({ length: p.columns }, (_, i) => `repeat(${UNITS}, var(--_${isStub(i) ? 'stub' : 'coach'}))`).join(' ');
    const across = (node, from, to) => { node.style.gridColumn = `${from + 1} / ${to + 1}`; };

    for (const r of p.ruler) {
      const cell = v.html('div', { class: `train-formation__sector${r.empty ? ' train-formation__sector--empty' : ''}`, 'aria-hidden': 'true' }, track);
      v.html('b', {}, cell, r.name ?? '?');
      across(cell, r.from, r.to);
    }
    const list = v.html('ol', { class: 'train-formation__coaches' }, track);
    across(list, coaches[0].start, coaches.at(-1).start + UNITS);
    const lead = front === 'left' ? coaches[0] : coaches.at(-1);
    const marks = coaches.map((c) => {
      const kind = c.closed ? 'closed' : c.share !== null ? 'share' : c.step !== null ? 'steps' : 'unknown';
      const cls = ['train-formation__coach', `train-formation__coach--${kind}`];
      if (c.best) cls.push('train-formation__coach--best');
      if (c === lead) cls.push(`train-formation__coach--front-${front}`);
      const node = v.html('div', { class: cls.join(' ') }, v.html('li', {}, list));
      const shell = v.html('div', { class: 'train-formation__shell', 'data-class': c.class ?? undefined }, node);
      v.html('b', { class: 'train-formation__label', dir: 'auto' }, shell, c.label);
      if (c.class) v.html('span', { class: 'train-formation__class', dir: 'auto' }, shell, className(c.class).replace(' and ', ', '));
      const windows = v.html('div', { class: 'train-formation__windows' }, shell);
      if (kind === 'steps') for (let i = 0; i < STEPS; i++) v.html('i', i < c.step ? { class: 'is-taken' } : {}, windows);
      if (kind === 'share') v.html('i', { style: `width:${Math.min(100, c.share)}%` }, windows);
      v.html('span', { class: 'train-formation__word', dir: 'auto' }, node, c.word);
      if (c.facilities.length) {
        const extras = v.html('span', { class: 'train-formation__facilities' }, node);
        for (const f of c.facilities) v.html('span', { dir: 'auto' }, extras, f);
      }
      const text = [`Coach ${c.label}${place(c)}`, c.class && `${className(c.class)} class`, c.word].filter(Boolean).join(', ');
      return { node, text: c.facilities.length ? `${text}. ${c.facilities.join(', ')}` : text };
    });
    v.html('div', { class: `train-formation__way train-formation__way--${front}`, 'aria-hidden': 'true' }, track, front === 'left' ? '◀ Front' : 'Front ▶');

    const key = v.html('ul', { class: 'viz__key', 'aria-hidden': 'true' }, fig);
    const entry = (sample, text) => {
      const li = v.html('li', {}, key);
      v.html('span', { class: `train-formation__swatch train-formation__swatch--${sample}` }, li);
      li.append(text);
    };
    if (coaches.some((c) => c.share === null && c.step !== null)) entry('steps', 'more filled windows: fuller, in steps, not a percentage');
    if (coaches.some((c) => c.share !== null)) entry('share', 'share of capacity taken');
    if (coaches.some((c) => !c.closed && !isKnown(c))) entry('unknown', 'no reading');
    if (coaches.some((c) => c.best)) entry('best', coaches.some((c) => c.class) ? 'most room in its class' : 'most room');

    const note = [`Front of the train is on the ${front}${lead.sectors.length ? `, in ${inSectors(front === 'left' ? lead.sectors.slice(0, 1) : lead.sectors.slice(-1))}` : ''}.`];
    if (p.empty.length) note.push(`No coach stops in ${inSectors(p.empty)}.`);
    note.push('Coaches are drawn the same length.');
    v.html('p', { class: 'train-formation__note viz__sub' }, fig, note.join(' '));

    v.table(fig, ['coach', 'sector', 'class', 'facilities', 'occupancy'], coaches.map((c) => [
      c.label, and(c.sectors) || 'none given', c.class ? className(c.class) : 'none given', c.facilities.join(', ') || 'none listed', c.word]));
    v.marks(fig, [marks]);
    return fig;
  };
})(globalThis);
