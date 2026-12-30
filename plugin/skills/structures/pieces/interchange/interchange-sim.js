/* The traffic model of <interchange-plan>: a full cloverleaf, right-hand traffic. Pure: no DOM. Load ../../assets/facade.js first.
   Intelligent Driver Model car following and MOBIL lane changes, fixed 0.25 s step, seeded.
   Plan metres from the crossing, x east, y north. The westbound side is built once and turned by quarter turns.
     interchangeSim.create({ volumes, seed })   volumes: { westbound: { through, left, right }, ... } in vehicles per hour
     sim.step(); sim.links; sim.totals; sim.count(); sim.waiting(); sim.queues(); sim.speed(approach)
     interchangeSim.point(linkId, lane, metres) -> [x, y, heading] */
(function (g) {
  const { random } = g.structuresFacade;

  const APPROACHES = ['westbound', 'southbound', 'eastbound', 'northbound'];
  const DT = 0.25, LEN = 4.5, VOLUME_MAX = 5000, SOURCE_MAX = 2000, SLOW = 5;
  const CFG = {
    T: 1.2, a: 1.5, b: 2, s0: 2, a_th: 0.1, b_safe: 4, politeness: 0.2,
    speed: { main: 29, loop: 13.4, outer: 17.9 },
    main_m: 1585.8, loop_m: 75 * 1.5 * Math.PI, taper_m: 91,
    decel: { start: 421.8, end: 521.5 }, weave: { start: 800, end: 971.6 }, accel: { start: 1250.1, end: 1484.8 },
  };
  const ARC = 150 * (Math.PI / 4), STRAIGHT = 203.5 * Math.SQRT2;
  CFG.outer_m = 2 * ARC + STRAIGHT;
  // lanes of a mainline: 0 inner, 1 outer, then the three auxiliary lanes beside lane 1
  const DECEL = 2, WEAVE = 3, ACCEL = 4;
  const ZONES = { [DECEL]: CFG.decel, [WEAVE]: CFG.weave, [ACCEL]: CFG.accel };
  const EXIT_LANE = { R: DECEL, L: WEAVE };

  function idm(v, v0, gap, dv) {
    // a driver over the limit of a slower road eases off at b, not at whatever the fourth power says
    const free = Math.max(-CFG.b, CFG.a * (1 - (v / v0) ** 4));
    if (gap === Infinity) return free;
    const want = CFG.s0 + Math.max(0, v * CFG.T + (v * dv) / (2 * Math.sqrt(CFG.a * CFG.b)));
    return Math.max(-9, free - CFG.a * (want / Math.max(gap, 0.1)) ** 2);
  }

  /* the westbound side and the north-east ramps; everything else is these turned about the crossing */
  const turned = ([x, y, h], k) => {
    for (let i = 0; i < k; i++) [x, y, h] = [-y, x, h + Math.PI / 2];
    return [x, y, h];
  };
  const onArc = (cx, cy, r, from, s) => { const a = from - s / r; return [cx + r * Math.cos(a), cy + r * Math.sin(a), a - Math.PI / 2]; };
  const BASE = {
    main: (lane, s) => [885.8 - s, [3.6, 7.2, 10.8, 10.8, 10.8][lane], Math.PI],
    loop: (lane, s) => onArc(85.8, 85.8, 75, Math.PI, s),
    outer: (lane, s) => {
      if (s <= ARC) return onArc(364.3, 160.8, 150, -Math.PI / 2, s);
      if (s <= ARC + STRAIGHT) { const d = (s - ARC) / Math.SQRT2, p = onArc(364.3, 160.8, 150, -Math.PI / 2, ARC); return [p[0] - d, p[1] + d, (3 * Math.PI) / 4]; }
      return onArc(160.8, 364.3, 150, (5 * Math.PI) / 4, s - ARC - STRAIGHT);
    },
  };
  // loop3 is the north-east loop (northbound to westbound) and outer0 the north-east outer ramp
  const QUARTERS = { main: (a) => a, loop: (a) => (a + 1) % 4, outer: (a) => a };
  function point(id, lane, s) {
    const kind = id.slice(0, -1), a = Number(id.slice(-1));
    return turned(BASE[kind](lane, s), QUARTERS[kind](a));
  }

  function check(volumes, names) {
    for (const name of names) {
      for (const move of ['through', 'left', 'right']) {
        const q = volumes?.[name]?.[move];
        if (!(q >= 0 && q <= VOLUME_MAX)) throw new RangeError(`interchange: ${name}.${move} is ${q}; give vehicles per hour, 0 to ${VOLUME_MAX}`);
      }
    }
  }

  /* lanes are kept leader first; index of the first vehicle at or behind x */
  function behind(lane, x) {
    let lo = 0, hi = lane.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (lane[m].x > x) lo = m + 1; else hi = m; }
    return lo;
  }

  function create({ volumes, seed = 1, only, enter = 0, ring } = {}) {
    const links = [], joins = [], sources = [];
    const link = (id, lanes, length) => { const l = { id, kind: id.slice(0, -1), a: Number(id.slice(-1)), length, lanes: Array.from({ length: lanes }, () => []), from: [], to: [] }; links.push(l); return l; };
    const join = (from, fromLane, fromAt, to, toLane, toAt) => { const j = { from, fromLane, fromAt, to, toLane, toAt }; joins.push(j); from.from[fromLane] = j; if (to) to.to[toLane] = j; };
    const names = only ? [only] : APPROACHES;

    if (ring) {
      const l = link('main0', 1, ring);
      join(l, 0, ring, l, 0, 0);
    } else {
      check(volumes, names);
      const main = names.map((name) => link(`main${APPROACHES.indexOf(name)}`, 5, CFG.main_m));
      for (const m of main) {
        const loop = link(`loop${m.a}`, 1, CFG.loop_m), outer = link(`outer${m.a}`, 1, CFG.outer_m);
        join(m, DECEL, CFG.decel.end, outer, 0, 0);
        join(m, WEAVE, CFG.weave.end, loop, 0, 0);
        sources.push({ link: m, name: APPROACHES[m.a], queue: [], moves: [['T', volumes[APPROACHES[m.a]].through], ['R', volumes[APPROACHES[m.a]].right], ['L', volumes[APPROACHES[m.a]].left]] });
      }
      for (const m of main) {
        const loop = links.find((l) => l.id === `loop${m.a}`), outer = links.find((l) => l.id === `outer${m.a}`);
        join(loop, 0, CFG.loop_m, main.find((o) => o.a === (m.a + 1) % 4) ?? null, WEAVE, CFG.weave.start);
        join(outer, 0, CFG.outer_m, main.find((o) => o.a === (m.a + 3) % 4) ?? null, ACCEL, CFG.accel.start);
      }
      if (only) {
        // one approach on its own: the loop that feeds its weave gets a source instead of an upstream road
        const a = main[0].a, feed = link(`loop${(a + 3) % 4}`, 1, CFG.loop_m);
        join(feed, 0, CFG.loop_m, main[0], WEAVE, CFG.weave.start);
        sources.push({ link: feed, name: 'entering', queue: [], moves: [['T', enter]] });
      }
    }

    const totals = { spawned: 0, exited: 0, turned: 0, capped: 0, missed: [0, 0, 0, 0] };
    let steps = 0, ids = 0;

    const vehicle = (x, v, f, turn) => ({ id: ids++, x, v, f, turn, cool: 0, wait: 0, acc: 0, want: 0 });
    const factor = (id) => 0.9 + 0.2 * random(seed, id, 99);
    const insert = (lane, veh) => lane.splice(behind(lane, veh.x), 0, veh);

    /* the speed this driver wants here: slower on ramps, and easing down along an exit lane */
    function desired(l, li, veh) {
      const top = CFG.speed[l.kind] * veh.f;
      if (l.kind !== 'main' || li < DECEL || veh.turn === 'T') return top;
      const ramp = CFG.speed[li === DECEL ? 'outer' : 'loop'];
      return Math.min(top, (ramp + 0.05 * Math.max(0, ZONES[li].end - veh.x)) * veh.f);
    }

    /* the vehicle ahead across a diverge or merge, placed in this lane's metres */
    function downstream(l, li) {
      const j = l.from[li];
      if (!j?.to) return null;
      const lane = j.to.lanes[j.toLane], last = lane[lane.length - 1];
      return last ? { x: j.fromAt + (last.x - j.toAt), v: last.v } : null;
    }
    /* and the one behind, coming up the ramp that feeds this lane */
    function upstream(l, li) {
      const j = l.to[li];
      const veh = j?.from.lanes[j.fromLane][0];
      return veh ? { x: j.toAt - (j.fromAt - veh.x), v: veh.v, v0: CFG.speed[j.from.kind] * veh.f } : null;
    }

    function leader(l, li, i) {
      const lane = l.lanes[li];
      if (i > 0) return lane[i - 1];
      // a vehicle merging out of an auxiliary lane is not following the diverge at its end
      return li >= DECEL && lane[i].turn === 'T' ? null : downstream(l, li);
    }
    const acc = (veh, v0, lead) => (lead ? idm(veh.v, v0, lead.x - LEN - veh.x, veh.v - lead.v) : idm(veh.v, v0, Infinity, 0));

    /* which lane this vehicle has to reach here, or -1 */
    function mustChange(l, li, veh) {
      if (l.kind !== 'main') return -1;
      if (li >= DECEL) return veh.turn === 'T' ? 1 : -1;
      const to = EXIT_LANE[veh.turn];
      return li === 1 && to && veh.x >= ZONES[to].start && veh.x < ZONES[to].end ? to : -1;
    }

    function mandatory(l, li, veh, to) {
      const zone = ZONES[li >= DECEL ? li : to], lane = l.lanes[to], j = behind(lane, veh.x);
      const lead = j > 0 ? lane[j - 1] : to >= DECEL ? downstream(l, to) : null;
      let back = lane[j], backV0;
      if (back) backV0 = desired(l, to, back);
      else if (to >= DECEL && (back = upstream(l, to))) backV0 = back.v0;
      if (lead && lead.x - LEN - veh.x < 1) return false;
      if (back && veh.x - LEN - back.x < 1) return false;
      const hard = -(2 + (2 * (veh.x - zone.start)) / (zone.end - zone.start));
      if (back && acc(back, backV0, veh) < hard) return false;
      return acc(veh, desired(l, to, veh), lead) >= hard;
    }

    /* MOBIL between the two through lanes */
    function mobil(l, li, veh, i) {
      const from = l.lanes[li], to = l.lanes[1 - li], j = behind(to, veh.x), lead = to[j - 1] ?? null, n = to[j], o = from[i + 1], v0 = desired(l, li, veh);
      if (lead && lead.x - LEN - veh.x < CFG.s0) return false;
      if (n && veh.x - LEN - n.x < CFG.s0) return false;
      let others = 0;
      if (n) {
        const after = acc(n, desired(l, 1 - li, n), veh);
        if (after < -CFG.b_safe) return false;
        others += after - acc(n, desired(l, 1 - li, n), lead);
      }
      const old = leader(l, li, i);
      if (o) others += acc(o, desired(l, li, o), old) - acc(o, desired(l, li, o), veh);
      return acc(veh, v0, lead) - acc(veh, v0, old) + CFG.politeness * others > CFG.a_th;
    }

    function changeLanes(l) {
      for (let li = 0; li < l.lanes.length; li++) {
        const lane = l.lanes[li];
        for (let i = 0; i < lane.length; i++) {
          const veh = lane[i];
          let to = mustChange(l, li, veh);
          if (to >= 0) {
            // an entering vehicle can only move once it is inside its zone, where it always is
            if (!mandatory(l, li, veh, to)) continue;
          } else {
            if (li > 1 || veh.turn !== 'T' || veh.cool > 0 || (veh.id + steps) % 4 || !mobil(l, li, veh, i)) continue;
            to = 1 - li;
          }
          lane.splice(i--, 1);
          insert(l.lanes[to], veh);
          veh.cool = 2;
        }
      }
    }

    /* the nearest vehicle ahead that is trying to get into lane li from beside it */
    function changer(l, li, veh) {
      let found = null;
      for (let from = li === 1 ? DECEL : 1; from <= (li === 1 ? ACCEL : 1); from++) {
        const lane = l.lanes[from];
        for (let i = behind(lane, veh.x + LEN) - 1, seen = 0; i >= 0 && seen < 8; i--, seen++) {
          if (mustChange(l, from, lane[i]) !== li) continue;
          if (!found || lane[i].x < found.x) found = lane[i];
          break;
        }
      }
      return found;
    }

    function accelerate(l) {
      for (let li = 0; li < l.lanes.length; li++) {
        const lane = l.lanes[li];
        for (let i = 0; i < lane.length; i++) {
          const veh = lane[i], v0 = desired(l, li, veh);
          let a = acc(veh, v0, leader(l, li, i));
          if (l.kind === 'main') {
            if (li >= 1) {
              const c = changer(l, li, veh);
              if (c) { const kind = acc(veh, v0, c); if (kind >= -CFG.b && kind < a) a = kind; }
            }
            // the standing wall: the end of the zone for those coming in, 40 m short of it for those going out
            const out = li === 1 ? EXIT_LANE[veh.turn] : undefined;
            let wall = Infinity;
            if (li >= DECEL && veh.turn === 'T') wall = ZONES[li].end - veh.x;
            else if (out && veh.x >= ZONES[out].start - 50 && veh.x < ZONES[out].end - 40) wall = ZONES[out].end - 40 - veh.x;
            if (wall < Infinity) a = Math.min(a, Math.max(-4, idm(veh.v, v0, wall, veh.v)));
            veh.wait = out && wall < 12 && veh.v < 0.5 ? veh.wait + DT : 0;
            if (veh.wait >= 60) { veh.turn = 'T'; veh.wait = 0; totals.missed[l.a]++; }
          }
          veh.acc = a;
        }
      }
    }

    function move(l) {
      for (let li = 0; li < l.lanes.length; li++) {
        for (const veh of l.lanes[li]) {
          const was = veh.x, v = veh.v + veh.acc * DT;
          if (v < 0) { veh.x += -(veh.v ** 2) / (2 * veh.acc); veh.v = 0; }
          else { veh.x += veh.v * DT + (veh.acc * DT * DT) / 2; veh.v = v; }
          veh.cool -= DT;
          if (l.kind !== 'main') continue;
          // an entering vehicle cannot run off the end of its lane
          if (li >= DECEL && veh.turn === 'T' && veh.x > ZONES[li].end) { veh.x = ZONES[li].end; veh.v = 0; }
          const out = li === 1 ? EXIT_LANE[veh.turn] : undefined;
          if (out && was < ZONES[out].end && veh.x >= ZONES[out].end) { veh.turn = 'T'; totals.missed[l.a]++; }
        }
      }
    }

    function transfer(j) {
      const lane = j.from.lanes[j.fromLane];
      while (lane.length && lane[0].x >= j.fromAt && !(j.from.kind === 'main' && lane[0].turn === 'T')) {
        const veh = lane.shift();
        if (j.from.kind !== 'main') {
          totals.turned++;
          if (!j.to) { totals.exited++; continue; }
          veh.turn = 'T';
        }
        veh.x = j.toAt + (veh.x - j.fromAt);
        insert(j.to.lanes[j.toLane], veh);
      }
    }

    function arrive(src, s) {
      src.moves.forEach(([turn, q], m) => {
        if (random(seed, steps, s, m) >= (q * DT) / 3600) return;
        if (src.queue.length >= SOURCE_MAX && src.queue.filter((t) => t === turn).length >= SOURCE_MAX) { totals.capped++; return; }
        src.queue.push(turn);
        totals.spawned++;
      });
    }

    /* the head of the source queue drives on when there is room, at a speed it can stop from */
    function release(src) {
      const l = src.link, used = [];
      for (let n = 0; n < 2 && src.queue.length; n++) {
        const turn = src.queue[0], room = (li) => { const last = l.lanes[li][l.lanes[li].length - 1]; return last ? last.x - LEN : Infinity; };
        const li = l.lanes.length === 1 ? 0 : turn !== 'T' || room(1) > room(0) ? 1 : 0;
        if (used[li]) return;
        const veh = vehicle(0, 0, factor(ids), turn), v0 = CFG.speed[l.kind] * veh.f, last = l.lanes[li][l.lanes[li].length - 1];
        const gap = room(li);
        if (!(gap > CFG.s0 + 0.8 * v0 * CFG.T || (gap > CFG.s0 + 4 && last.v < v0))) return;
        veh.v = last && gap < 150 ? Math.min(v0, Math.sqrt(last.v ** 2 + 2 * CFG.b * (gap - CFG.s0))) : v0;
        l.lanes[li].push(veh);
        src.queue.shift();
        used[li] = true;
      }
    }

    const sim = {
      links, joins: joins.filter((j) => j.to), totals,
      get t() { return steps * DT; },
      step() {
        sources.forEach((src, s) => { arrive(src, s); release(src); });
        for (const l of links) if (l.kind === 'main' && l.lanes.length > 1) changeLanes(l);
        for (const l of links) accelerate(l);
        for (const l of links) move(l);
        for (const j of joins) transfer(j);
        for (const l of links) {
          if (ring) continue;
          for (let li = 0; li < l.lanes.length; li++) {
            const lane = l.lanes[li];
            while (lane.length && lane[0].x >= l.length) { lane.shift(); totals.exited++; }
          }
        }
        steps++;
      },
      add(l, li, x, v = 0, f = 1, turn = 'T') { const veh = vehicle(x, v, f, turn); insert(l.lanes[li], veh); totals.spawned++; return veh; },
      count: () => links.reduce((n, l) => n + l.lanes.reduce((m, lane) => m + lane.length, 0), 0),
      waiting: (a) => sources.reduce((n, s) => n + (a === undefined || s.link.a === a ? s.queue.length : 0), 0),
      speed(a) {
        const l = links.find((x) => x.kind === 'main' && x.a === a);
        let sum = 0, n = 0;
        for (const lane of l?.lanes ?? []) for (const veh of lane) { sum += veh.v; n++; }
        return n ? sum / n : CFG.speed.main;
      },
      /* per road: the longest run of slow vehicles (gaps under 40 m) plus, for a mainline, those waiting to get on; worst first */
      queues() {
        const out = [];
        for (const l of links) {
          const slow = [];
          for (const lane of l.lanes) for (const veh of lane) if (veh.v < SLOW) slow.push(veh.x);
          slow.sort((p, q) => q - p);
          let best = { n: 0, head: 0, tail: 0 };
          for (let i = 0, from = 0; i < slow.length; i++) {
            if (slow[i - 1] - slow[i] > 40) from = i;
            if (i - from + 1 > best.n) best = { n: i - from + 1, head: slow[from], tail: slow[i] };
          }
          const waiting = sources.find((s) => s.link === l)?.queue.length ?? 0;
          if (best.n < 5 && waiting < 5) continue;
          const onRoad = best.n >= 5 ? best : { n: 0, head: 0, tail: 0 };
          const within = (z, lead = 0) => onRoad.head >= z.start - lead && onRoad.head <= z.end;
          const place = l.kind !== 'main' ? `${l.kind} ramp` : !onRoad.n ? 'entry' : within(CFG.weave, 50) ? 'weave' : within(CFG.decel, 50) ? 'exit lane' : within(CFG.accel) ? 'merge' : 'approach';
          out.push({ link: l.id, a: l.a, place, vehicles: onRoad.n + waiting, waiting, head: onRoad.head, tail: onRoad.tail, length_m: onRoad.n ? onRoad.head - onRoad.tail + LEN : 0 });
        }
        return out.sort((p, q) => q.vehicles - p.vehicles);
      },
    };
    return sim;
  }

  g.interchangeSim = { APPROACHES, CFG, DT, LEN, VOLUME_MAX, SOURCE_MAX, idm, point, create };
})(globalThis);
