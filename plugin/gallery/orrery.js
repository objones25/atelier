// The orrery: the library as a region of space. A black hole, the foundations, is at the centre; each kit is a system
// around it, the kit that reads the most tokens nearest; each piece is one object of that system, larger the more pieces
// depend on it. Every object and arc is data from atlas.json, and places are computed, never random. sky.js paints the
// objects; this file lays them out and handles the view, the names and the pointer. The layout functions have no DOM.
import { makeSky, thingFor, hashName, LEAD } from './sky.js';

const HOLE = 'foundations';
const GOLDEN = 2.399963;
const HERO = 50, HOLE_SIZE = 72, SIZE_MIN = 15, SIZE_MAX = 22; // model units, about screen pixels at 1440 wide
const BULK = { creatures: 1.35 }; // a whole animal needs more room than a moon to be told apart
const ROOM = 1.5, LEAD_ROOM = 1.8; // a portrait reaches past the body it stands for, so animals are packed looser
const BULK_HERO = 3.2, BULK_VARY = .1; // an animal's hero against the median of the others, and how much those differ
const PORTRAIT_REACH = 1.2; // how far from its middle a portrait answers to the pointer, in radii
const PORTRAIT_DEPTH = .9; // and how far above and below it keeps names off: most animals are wider than tall
const NEIGHBOURS = 3; // pointing at a piece names this many beside it
const CLOSE = .3; // a kit reaching this far across the screen's shorter side is being looked at
const SPREAD = 1.2; // the chart is wider than the screen's shape, to reach its edges
const PACK_MAX = 600; // passes to separate the pieces of one kit
const GAP = 8, LABEL = 34, RELAX = 700, DEPTH = .17; // nearer kits, lower on the screen, are drawn a little larger
const REST_MS = 30000, AMBIENT_MS = 32; // objects move at 30 frames a second, and rest after half a minute untouched
const NAMED_MAX = 6; // a kit in view names its largest pieces; the rest are named when pointed at
const K_MAX = 6, TOP_PX = 64; // the controls across the top

const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// The black hole first, then kits by how many foundation tokens their pieces read, most first; ties go by name.
export function orbitOrder(nodes) {
  const reads = new Map();
  for (const n of nodes) {
    const set = reads.get(n.area) ?? reads.set(n.area, new Set()).get(n.area);
    for (const t of [...n.tokens, ...n.viaCore]) set.add(t);
  }
  return [...reads.keys()].sort((a, b) => (b === HOLE) - (a === HOLE) || reads.get(b).size - reads.get(a).size || byName(a, b));
}

// Where each kit's pieces gather around its hero, so that no two kits are composed alike. `i` of `n`, with `u` and `v`
// fixed random numbers for the piece; the answer is a place around (0, 0) and the way it faces.
const inner = HERO + SIZE_MAX + 12;
const COMPOSE = {
  spiral: (i) => { const a = i * GOLDEN, r = inner + 17 * Math.sqrt(i) + i * 1.4; return [r * Math.cos(a), r * Math.sin(a) * .78, a + Math.PI / 2]; },
  arms: (i, n, u, v) => { const arm = i % 2, t = Math.floor(i / 2), a = arm * Math.PI + t * .48 - .4, r = inner + t * 11 + v * 14; return [r * Math.cos(a) * 1.15 + (u - .5) * 22, r * Math.sin(a) * .8, a + Math.PI / 2]; },
  belt: (i, n, u, v) => { const a = i / n * Math.PI * 2 + u * .5, r = inner + 18 + (v - .5) * 52, x = r * Math.cos(a) * 1.55, y = r * Math.sin(a) * .58; return [x * .94 + y * .34, y * .94 - x * .34, a]; },
  flocks: (i, n, u, v) => { // wedges of five, each flying its own way
    const flocks = Math.ceil(n / 5), f = Math.floor(i / 5), place = i % 5, a = f / flocks * Math.PI * 2 + (f % 2) * .35, r = inner + 34 + (f % 3) * 46;
    const way = a + Math.PI / 2 * (f % 2 ? 1 : -1) + .3, rank = Math.ceil(place / 2), side = place % 2 ? 1 : -1;
    const back = -rank * 30, across = side * rank * 22 + (u - .5) * 8;
    return [r * Math.cos(a) * 1.2 + back * Math.cos(way) - across * Math.sin(way), r * Math.sin(a) * .85 + back * Math.sin(way) + across * Math.cos(way) + (v - .5) * 8, way];
  },
  crescent: (i, n, u, v) => { const t = n < 2 ? .5 : i / (n - 1), a = -.35 + t * Math.PI * 1.55, r = inner + 20 + (i % 2) * 48 + v * 10; return [r * Math.cos(a) * 1.25, r * Math.sin(a) * .9, a + Math.PI / 2]; },
  cloud: (i, n, u, v) => { const a = i * GOLDEN + u, r = inner + v * (30 + n * 5); return [r * Math.cos(a) * 1.2, r * Math.sin(a) * .85, a]; },
  filament: (i, n, u, v) => { const t = n < 2 ? .5 : i / (n - 1) - .5, x = t * (110 + n * 30); return [x, Math.sin(t * 5.5) * 62 + (t < 0 ? -1 : 1) * 38 + (v - .5) * 26, u]; },
  orbits: (i, n, u, v) => { // two tilted orbits, evenly shared, the outer one turned half a step
    const lane = i % 2, a = (Math.floor(i / 2) + lane / 2) / Math.ceil(n / 2) * Math.PI * 2 + (u - .5) * .2, r = inner + 12 + lane * 52 + (v - .5) * 8;
    const x = r * Math.cos(a) * 1.3, y = r * Math.sin(a) * .72;
    return [x * .95 - y * .3, y * .95 + x * .3, a];
  },
  horizon: (i) => { const side = i % 2 ? 1 : -1, t = Math.floor(i / 2); return [side * (inner + 8 + t * 50), 14 + t * 16, 0]; }, // neighbours along a skyline
  funnel: (i, n, u, v) => { const side = i % 2 ? 1 : -1, t = Math.floor(i / 2); return [inner + t * 44 - 40, side * (34 + 96 / (1 + t * .7)) + (v - .5) * 8, 0]; }, // two limits closing in
};
const COMPOSED = { layouts: 'spiral', components: 'flocks', motion: 'arms', dataviz: 'arms', networks: 'cloud', fields: 'filament', materials: 'belt', type: 'cloud', instruments: 'crescent', creatures: 'orbits', structures: 'horizon', evidence: 'funnel' };

// Nudge pieces apart until none overlaps another or the hero, which stays put.
function pack(members) {
  for (let pass = 0; ; pass++) {
    let moved = false;
    for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) {
      const a = members[i], b = members[j], dx = b.dx - a.dx, dy = b.dy - a.dy, d = Math.hypot(dx, dy) || 1;
      const short = (a.room ?? a.size) + (b.room ?? b.size) + 4 - d;
      if (short <= 0) continue;
      moved = true;
      const share = i === 0 ? 0 : .5, push = short + .5;
      a.dx -= dx / d * push * share; a.dy -= dy / d * push * share;
      b.dx += dx / d * push * (1 - share); b.dy += dy / d * push * (1 - share);
    }
    if (!moved) return;
    if (pass === PACK_MAX) throw new Error(`the pieces around ${members[0].id} will not come apart`);
  }
}

// Push circles apart until none overlap, drawing them toward an ellipse of the screen's shape as long as there is room.
function settleSystems(bodies, sx, sy) {
  const separate = () => {
    let moved = false;
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const short = a.room + b.room + GAP - d;
      if (short <= 0) continue;
      moved = true;
      const share = i === 0 ? 0 : .5, push = short + .5; // the black hole stays put; a little extra so that it ends
      a.x -= dx / d * push * share; a.y -= dy / d * push * share;
      b.x += dx / d * push * (1 - share); b.y += dy / d * push * (1 - share);
    }
    return moved;
  };
  for (let i = 0; i < RELAX; i++) {
    for (const b of bodies.slice(1)) { b.x *= 1 - .004 / (sx * sx); b.y *= 1 - .007 / sy; }
    separate();
  }
  for (let i = 0; separate(); i++) if (i > RELAX) throw new Error('the systems of the atlas will not come apart');
}

// `aspect` is the width of the screen over its height: the chart is stretched to fill it.
export function layout(nodes, links, aspect = 1.6) {
  const dependents = new Map();
  for (const l of links) dependents.set(l.dst, (dependents.get(l.dst) ?? 0) + 1);
  const needed = (id) => dependents.get(id) ?? 0;
  const sx = Math.sqrt(aspect) * (aspect > 1 ? SPREAD : 1 / SPREAD / SPREAD), sy = 1 / sx;
  const kits = orbitOrder(nodes).map((area) => {
    const kit = area, hole = area === HOLE;
    // the hero is the piece most others depend on (the creatures have a chosen lead); the rest sit by subject
    const mine = nodes.filter((n) => n.area === area).sort((a, b) => (b.id === LEAD) - (a.id === LEAD) || needed(b.id) - needed(a.id) || byName(a.id, b.id));
    const rest = mine.slice(1).sort((a, b) => byName(a.topic, b.topic) || byName(a.id, b.id));
    const names = mine.map((n) => n.id).sort(byName);
    const compose = COMPOSE[COMPOSED[kit] ?? 'spiral'];
    const members = [mine[0], ...rest].map((n, m) => {
      const h = hashName(n.id), u = (h % 997) / 997, v = ((h >>> 10) % 991) / 991;
      const [dx, dy, heading] = m ? compose(m - 1, rest.length, u, v) : [0, 0, -.25];
      return {
        id: n.id, area, hero: m === 0, dx, dy, heading,
        size: m === 0 ? (hole ? HOLE_SIZE : HERO) : Math.min(SIZE_MAX, SIZE_MIN + 2.5 * Math.sqrt(needed(n.id))) * (BULK[kit] ?? 1),
        look: thingFor(n.id, kit, names.indexOf(n.id), m === 0),
      };
    });
    if (BULK[kit]) { // animals are told apart by their shape, so they are of a size, whatever depends on them
      for (const m of members) m.size = SIZE_MIN * BULK[kit] * (1 - BULK_VARY + 2 * BULK_VARY * (hashName(`${m.id}/size`) % 101) / 100);
      const others = members.slice(1).map((m) => m.size).sort((a, b) => a - b);
      members[0].size = BULK_HERO * (others[others.length >> 1] ?? SIZE_MIN * BULK[kit]);
      for (const m of members) m.room = m.size * (m.hero ? LEAD_ROOM : ROOM);
    }
    pack(members);
    const extent = Math.max(hole ? HOLE_SIZE * 3.3 : HERO * 1.3, ...members.map((t) => Math.hypot(t.dx, t.dy) + t.size));
    return { area, mine, members, extent };
  });
  // the kits start around an ellipse, clockwise from the upper left in orbit order, each with room for its size
  const around = kits.filter((k) => k.area !== HOLE), total = around.reduce((sum, k) => sum + k.extent, 0);
  const R = total / Math.PI;
  let turned = 0;
  for (const k of around) {
    k.angle = -Math.PI * .8 + (turned + k.extent / 2) / total * Math.PI * 2;
    turned += k.extent;
  }
  const bodies = kits.map((k) => {
    const hole = k.area === HOLE, scale = hole ? 1 : 1 + DEPTH * Math.sin(k.angle);
    const extent = k.extent * scale;
    return { area: k.area, pieces: k.members.map((t) => t.id), tokens: new Set(k.mine.flatMap((n) => [...n.tokens, ...n.viaCore])).size,
      scale, extent, room: extent + LABEL / 2, x: hole ? 0 : R * sx * Math.cos(k.angle), y: hole ? 0 : R * sy * Math.sin(k.angle), strings: [] };
  });
  settleSystems(bodies, sx, sy);
  const things = new Map();
  kits.forEach((k, i) => {
    const body = bodies[i];
    for (const t of k.members) {
      things.set(t.id, { id: t.id, area: k.area, hero: t.hero, size: t.size * body.scale, x: body.x + t.dx * body.scale, y: body.y + t.dy * body.scale,
        heading: t.heading, look: t.look });
    }
    if (k.area === 'networks') { // constellation lines: each to the nearest one before it
      body.strings = body.pieces.slice(1).map((id, n) => {
        const here = things.get(id);
        const near = body.pieces.slice(0, n + 1).map((o) => things.get(o)).sort((a, b) => Math.hypot(a.x - here.x, a.y - here.y) - Math.hypot(b.x - here.x, b.y - here.y))[0];
        return [near.id, id];
      });
    }
    const lowest = Math.max(...k.members.map((t) => t.dy + t.size)) * body.scale; // the name sits just under the cluster
    body.label = { x: body.x, y: body.y + (k.area === HOLE ? HOLE_SIZE * 1.9 : lowest + LABEL / 2) };
    delete body.room;
  });
  return { bodies, things };
}

export function fitSystem({ bodies }, width, height) {
  const x0 = Math.min(...bodies.map((b) => b.x - b.extent)), x1 = Math.max(...bodies.map((b) => b.x + b.extent));
  const y0 = Math.min(...bodies.map((b) => b.y - b.extent)), y1 = Math.max(...bodies.map((b) => b.label.y + LABEL / 2));
  const foot = width < 600 ? 64 : 12; // on a phone the zoom buttons have a strip of their own
  const k = Math.min((width - 16) / (x1 - x0), (height - TOP_PX - foot) / (y1 - y0));
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - (TOP_PX - foot + 12) / 2 / k, k };
}

// What the search field asks for: a token ("token: accent", "--accent"), or words from a piece's name.
export function parseQuery(words) {
  const text = words.trim().toLowerCase();
  const token = text.match(/^(?:token:\s*|(?=--))(.*)$/);
  if (token) return { token: `--${token[1].replace(/^-+/, '')}` };
  return { words: text.replace(/[\s-]+/g, ' ') }; // "split flap" finds split-flap
}

// Items come most important first: an anchor x, y, the radius to keep clear of and the label's w, h. Each gets the
// first free side (`sides` orders them), or null: a name that would cover another is left out. One marked `always`
// is named even over a body, and in a last resort over the edge of its own.
export function placeLabels(items, width, height, obstacles = []) {
  const taken = [...obstacles], names = [];
  const free = (box, others) => box.x >= 2 && box.y >= 2 && box.x + box.w <= width - 2 && box.y + box.h <= height - 2
    && !others.some((t) => box.x < t.x + t.w + 3 && t.x < box.x + box.w + 3 && box.y < t.y + t.h + 1 && t.y < box.y + box.h + 1);
  return items.map(({ x, y, r, w, h, always, sides = ['below', 'above', 'right', 'left'] }) => {
    // the named sides at the asked distance first, then closer in, the corners, and a step further out
    const spots = [r, r * .6, r * 1.3, r * .25].flatMap((reach) => [...sides, 'below right', 'below left', 'above right', 'above left'].map((side) => {
      const across = side.includes('right') ? 1 : side.includes('left') ? -1 : 0, down = side.includes('below') ? 1 : side.includes('above') ? -1 : 0;
      const off = across && down ? reach * .7 : reach + 3;
      return { x: x - w / 2 + across * (w / 2 + off), y: y - h / 2 + down * (h / 2 + off), w, h };
    }));
    let box = spots.find((c) => free(c, taken));
    // nearest place clear of the other names, stepping away from the anchor
    for (let i = 0; !box && always && i < 24; i++) {
      const near = i ? [1, -1].flatMap((up) => [0, -.6, .6].map((across) => ({ x: x - w / 2 + across * w, y: y - h / 2 + up * i * h / 2, w, h }))) : spots;
      box = near.find((c) => free(c, names));
    }
    if (!box) return null;
    taken.push(box); names.push(box);
    return box;
  });
}

// The `n` of `ids` closest to one of them; `at` gives each its place.
export function nearest(id, ids, at, n) {
  const here = at.get(id), far = (o) => Math.hypot(at.get(o).x - here.x, at.get(o).y - here.y);
  return ids.filter((o) => o !== id).sort((a, b) => far(a) - far(b)).slice(0, n);
}

/* ---------- the view ---------- */

export const kitName = (area) => area;
const escapeName = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const svgPart = (parent, tag, cls) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  el.setAttribute('class', cls);
  parent.append(el);
  return el;
};
const setAll = (el, attrs) => { for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); };

/* pick(id) gets a kit's area or a piece's id; href(id) is its address; say(text) speaks the keyboard's place;
   peek(id, place) asks for a preview beside something at a place in the window, and peek(null) takes it away.
   near(area) says a kit is being looked at: flown or zoomed to, or pointed at. */
export function makeOrrery(stage, nodes, links, { pick, href, say, peek, obstacles, near: lookingAt }) {
  const svg = stage.querySelector('.atlas__lines'), board = stage.querySelector('.atlas__labels'), surface = stage.querySelector('.atlas__bodies');
  const sky = makeSky(stage.querySelector('.atlas__stars'), surface);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const title = new Map(nodes.map((n) => [n.id, n.title]));
  let system = null, body = null, aspect = 0;

  const arcs = svgPart(svg, 'g', 'orrery__arcs');
  const cursorRing = svgPart(svg, 'circle', 'orrery__cursor');

  let W = 0, H = 0, clock = 0, view = { x: 0, y: 0, k: 1 }, aim = null, manual = false, solidBars = [];
  let chosen = null, lit = null, via = new Set(), cursor = null, over = null, drag = null, paused = false, dimming = true;
  let raf = 0, touched = performance.now(), before = 0, drawn = 0, visible = true, dirty = true;

  // the chart fills the shape of the screen, so it is laid out again when the shape changes much
  function arrange(shape) {
    const next = Math.round(Math.max(.55, Math.min(1.9, shape)) * 5) / 5;
    if (next === aspect) return false;
    aspect = next;
    system = layout(nodes, links, aspect);
    body = new Map(system.bodies.map((b) => [b.area, b]));
    sky.forget();
    return true;
  }
  arrange(1.6);
  const ready = sky.ready.then(() => wake()); // silhouettes decode after the first frame, which may be the only one

  const kitOf = (id) => (body.has(id) ? id : system.things.get(id)?.area);
  const place = (id) => body.get(id) ?? system.things.get(id);
  // A piece draws all its dependencies; a kit only those among its own pieces, or the lines leave the view to nowhere.
  const linked = (id) => links.filter((l) => (body.has(id) ? body.get(id).pieces.includes(l.src) && body.get(id).pieces.includes(l.dst) : l.src === id || l.dst === id));
  const whole = () => fitSystem(system, W, H);

  // Where the view should be for what is chosen.
  function target() {
    if (!chosen) return whole();
    const b = body.get(kitOf(chosen));
    const kitK = Math.max(whole().k, Math.min(K_MAX, Math.min(W - 24, H - TOP_PX - 24) / (2 * b.extent)));
    const k = chosen === b.area ? kitK : Math.min(K_MAX, Math.max(kitK, 1.3));
    const spot = place(chosen);
    return { x: spot.x, y: spot.y - TOP_PX / 2 / k, k };
  }
  const screen = (p) => ({ x: W / 2 + (p.x - view.x) * view.k, y: H / 2 + (p.y - view.y) * view.k });
  const radius = (size) => size * Math.min(view.k, view.k ** .8); // objects grow more slowly than the distances
  const sizeOf = (id) => (body.has(id) ? system.things.get(body.get(id).pieces[0]).size : system.things.get(id).size);
  // Where something is in the window, and where the middle of its kit is, so that what opens can keep off its neighbours.
  const placeOf = (id) => {
    const p = screen(place(id)), r = svg.getBoundingClientRect(), mid = screen(body.get(kitOf(id)));
    return { x: r.left + p.x, y: r.top + p.y, r: body.has(id) ? body.get(id).extent * view.k : radius(sizeOf(id)), from: { x: r.left + mid.x, y: r.top + mid.y } };
  };

  /* Names are links kept over the drawing; which fit is decided on every draw. */
  const tags = new Map();
  function tag(id) {
    let t = tags.get(id);
    if (!t) {
      const b = body.get(id), el = document.createElement('a');
      el.href = href(id); el.tabIndex = -1; el.draggable = false;
      el.className = b ? 'orrery__name orrery__name--kit' : 'orrery__name';
      el.innerHTML = b ? `${escapeName(kitName(id)[0].toUpperCase() + kitName(id).slice(1))}<small>${b.pieces.length}</small>` : escapeName(title.get(id));
      // a name is as good to point at as the thing it names
      el.onpointerenter = (e) => { if (e.pointerType !== 'touch') { hover(id); wake(); } };
      el.onpointerleave = (e) => { if (e.relatedTarget !== svg) leave(); };
      el.onclick = (e) => { if (e.pointerType === 'touch' && over !== id) { e.preventDefault(); hover(id); } };
      board.append(el);
      tags.set(id, t = { el, w: el.offsetWidth, h: el.offsetHeight });
    }
    return t;
  }

  function writeNames() {
    const want = new Set([cursor, over, chosen].filter(Boolean));
    system.bodies.forEach((b) => want.add(b.area));
    const near = over && !body.has(over) ? over : cursor && !body.has(cursor) ? cursor : null;
    if (near) {
      linked(near).forEach((l) => { want.add(l.src); want.add(l.dst); });
      nearest(near, body.get(kitOf(near)).pieces, system.things, NEIGHBOURS).forEach((id) => want.add(id));
    }
    if (chosen) body.get(kitOf(chosen)).pieces.map((id) => system.things.get(id)).sort((a, b) => b.size - a.size).slice(0, NAMED_MAX).forEach((t) => want.add(t.id));
    if (lit && lit.size <= NAMED_MAX) lit.forEach((id) => want.add(id));
    const list = [];
    for (const id of want) {
      const b = body.get(id), p = screen(b ? b.label : place(id));
      if (p.x < -40 || p.y < -20 || p.x > W + 40 || p.y > H + 20) continue;
      const t = tag(id);
      if (b) list.push({ t, ...p, r: 0, w: t.w, h: t.h, always: true, sides: ['centre', 'below', 'above'] });
      else list.push({ t, ...p, r: radius(sizeOf(id)), w: t.w, h: t.h });
    }
    const solid = [...system.things.values()].map((o) => { const p = screen(o), r = radius(o.size) * (o.look.kind === 'blackhole' ? 1.4 : o.look.kind === 'helmet' ? PORTRAIT_REACH : 1), deep = o.look.kind === 'helmet' ? r * PORTRAIT_DEPTH / PORTRAIT_REACH : r; return { x: p.x - r, y: p.y - deep, w: 2 * r, h: 2 * deep }; });
    const boxes = placeLabels(list, W, H, [...solidBars, ...solid]);
    const on = new Set();
    list.forEach((item, i) => {
      const box = boxes[i];
      if (!box) return;
      on.add(item.t.el);
      item.t.el.style.transform = `translate(${box.x}px,${box.y}px)`;
    });
    const spot = over ?? cursor;
    for (const [id, { el }] of tags) { el.classList.toggle('on', on.has(el)); el.classList.toggle('is-over', id === spot); }
  }

  function draw() {
    const back = (t) => (t.kind === 'blackhole' ? 0 : t.kind === 'nebula' ? 1 : 2); // the large soft things go behind
    const things = [...system.things.values()].map((o) => {
      const d = Math.hypot(o.x, o.y) || 1;
      return { ...o.look, key: o.id, ...screen(o), r: radius(o.size), depth: o.y, hero: o.hero, heading: o.heading,
        light: [-o.x / d, o.y / d, .6 - .45 * o.y / d], // from the centre, a little toward us so no face is all night
        glow: lit?.has(o.id) ? (via.has(o.id) ? .45 : 1) : o.id === over || o.id === cursor ? .55 : 0,
        dim: lit && dimming ? !lit.has(o.id) && o.area !== HOLE : false };
    }).sort((a, b) => back(a) - back(b) || a.depth - b.depth);
    const halos = system.bodies.filter((b) => b.area !== HOLE).map((b) => ({ ...screen(b), r: b.extent * view.k * 1.35, area: b.area }));
    sky.draw({ width: W, height: H, time: clock, things, halos, centre: { ...screen({ x: 0, y: 0 }), r: 620 * view.k }, pan: { x: view.x * view.k, y: view.y * view.k },
      strings: system.bodies.flatMap((b) => b.strings.map((pair) => pair.map((id) => screen(system.things.get(id))))) });

    arcs.replaceChildren();
    const source = over && !body.has(over) ? over : chosen;
    for (const l of source ? linked(source) : []) {
      const a = screen(system.things.get(l.src)), b = screen(system.things.get(l.dst)), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const ra = radius(sizeOf(l.src)), rb = radius(sizeOf(l.dst));
      setAll(svgPart(arcs, 'path', body.has(source) || source === l.src ? 'orrery__arc' : 'orrery__arc orrery__arc--in'),
        { d: `M${a.x + dx / d * ra} ${a.y + dy / d * ra}Q${(a.x + b.x) / 2 + dy * .18} ${(a.y + b.y) / 2 - dx * .18} ${b.x - dx / d * rb} ${b.y - dy / d * rb}` });
    }
    cursorRing.style.display = cursor ? '' : 'none';
    if (cursor) { const p = screen(place(cursor)); setAll(cursorRing, { cx: p.x, cy: p.y, r: body.has(cursor) ? body.get(cursor).extent * view.k : radius(sizeOf(cursor)) * 1.35 + 4 }); }
    writeNames();
  }

  // which kits are being looked at, told once the view has arrived
  function notice() {
    if (aim) return;
    const spot = over ?? cursor, reach = CLOSE * Math.min(W, H);
    for (const b of system.bodies) {
      const p = screen(b), close = b.extent * view.k > reach && p.x > 0 && p.y > 0 && p.x < W && p.y < H;
      if (b.area !== HOLE && (close || (spot && kitOf(spot) === b.area))) lookingAt(b.area);
    }
  }

  const resting = (now) => still.matches || paused || !visible || document.hidden || now - touched >= REST_MS;
  function frame(now) {
    raf = 0;
    if (!surface.isConnected || !W) return;
    const moving = !!aim || !!drag || dirty, ambient = !resting(now);
    if (moving || now - drawn >= AMBIENT_MS) {
      const ms = Math.min(50, Math.max(0, now - before)); before = now; drawn = now; dirty = false;
      if (aim) {
        const ease = still.matches ? 1 : 1 - .9 ** (ms / 16);
        view = { x: view.x + (aim.x - view.x) * ease, y: view.y + (aim.y - view.y) * ease, k: view.k * (aim.k / view.k) ** ease };
        if (Math.abs(Math.log(aim.k / view.k)) + Math.hypot(aim.x - view.x, aim.y - view.y) * view.k / 500 < .004) { view = aim; aim = null; }
      }
      if (ambient) clock += ms / 1000;
      if (!paused) { draw(); notice(); }
    }
    if (aim || dirty || !resting(now)) raf = requestAnimationFrame(frame);
  }
  function wake() {
    touched = performance.now(); dirty = true;
    if (!raf) { before = touched; raf = requestAnimationFrame(frame); }
  }
  function settle() { manual = false; aim = W ? target() : null; wake(); }

  new ResizeObserver(() => {
    const r = svg.getBoundingClientRect(), first = !W;
    W = r.width; H = r.height;
    if (!W || !H) return;
    const moved = arrange(W / H);
    solidBars = obstacles().map((c) => ({ x: c.left - r.left, y: c.top - r.top, w: c.width, h: c.height }));
    setAll(svg, { viewBox: `0 0 ${W} ${H}` });
    sky.resize(W, H);
    if (!manual || first || moved) { view = target(); aim = null; }
    wake();
  }).observe(svg);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(svg);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  still.addEventListener('change', wake);

  /* Hand controls. Zooming keeps what is under the pointer where it is. */
  function zoom(by, x = W / 2, y = H / 2) {
    const v = aim ?? view;
    const k = Math.max(whole().k * .7, Math.min(K_MAX, v.k * by));
    view = { x: v.x + (x - W / 2) * (1 / v.k - 1 / k), y: v.y + (y - H / 2) * (1 / v.k - 1 / k), k };
    aim = null; manual = true;
    peek(null);
    wake();
  }
  const from = (e) => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const under = (x, y) => {
    let best = null, reach = 8;
    for (const o of system.things.values()) {
      const q = screen(o), d = Math.hypot(q.x - x, q.y - y) - radius(o.size) * (o.look.kind === 'blackhole' ? 1.6 : o.look.kind === 'helmet' ? PORTRAIT_REACH : 1);
      if (d < reach) { best = o.id; reach = d; }
    }
    // between a kit's pieces, the pointer is on the kit
    return best ?? system.bodies.find((b) => b.area !== HOLE && Math.hypot(screen(b).x - x, screen(b).y - y) < b.extent * view.k)?.area ?? null;
  };
  function hover(id) {
    if (id === over) return;
    over = id;
    svg.style.cursor = id ? 'pointer' : '';
    // a kit's menu stands around its hero, a piece's preview beside it
    peek(id, id && placeOf(id));
    wake();
  }
  const leave = () => { hover(null); wake(); };
  svg.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; svg.setPointerCapture(e.pointerId); wake(); };
  svg.onpointermove = (e) => {
    if (drag) {
      const x = e.clientX - drag.x, y = e.clientY - drag.y;
      drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(x) + Math.abs(y) };
      if (drag.moved >= 6) {
        const v = aim ?? view;
        view = { x: v.x - x / v.k, y: v.y - y / v.k, k: v.k }; aim = null; manual = true;
        hover(null);
      }
    } else if (e.pointerType !== 'touch') hover(under(...from(e)));
    wake();
  };
  svg.onpointerup = (e) => {
    const click = drag && drag.moved < 6;
    drag = null;
    if (click) {
      const id = under(...from(e));
      if (e.pointerType === 'touch' && id !== over) hover(id); // a first tap shows it, a second opens it
      else if (id) pick(id);
    }
    wake();
  };
  svg.onpointercancel = () => { drag = null; };
  svg.onpointerleave = (e) => { if (e.pointerType !== 'touch' && !board.contains(e.relatedTarget)) leave(); };
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const y = Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 16 : 1)));
    zoom(Math.exp(-y * (e.ctrlKey ? .012 : .003)), ...from(e)); // a Chrome trackpad pinch is a wheel with ctrl
  }, { passive: false });
  let pinch = 1; // Safari reports a pinch this way
  stage.addEventListener('gesturestart', (e) => { e.preventDefault(); pinch = 1; });
  stage.addEventListener('gesturechange', (e) => { e.preventDefault(); zoom(e.scale / pinch, ...from(e)); pinch = e.scale; });
  stage.addEventListener('gestureend', (e) => e.preventDefault());

  // Put the keyboard's mark on a kit or piece, bring it into view and show it.
  function mark(id, show = true) {
    cursor = id;
    if (!id) return wake();
    say(body.has(id) ? `${kitName(id)}, ${body.get(id).pieces.length} pieces` : title.get(id));
    const p = screen(place(id));
    if (p.x < 30 || p.y < TOP_PX || p.x > W - 30 || p.y > H - 30) { view = { x: place(id).x, y: place(id).y, k: view.k }; aim = null; manual = true; }
    if (show) peek(id, placeOf(id));
    return wake();
  }
  // Arrows walk the systems, or the pieces of the kit in view; Enter opens the one marked.
  function step(by) {
    const here = chosen && kitOf(chosen);
    const ring = here ? body.get(here).pieces : system.bodies.map((b) => b.area);
    const i = ring.indexOf(cursor ?? chosen);
    mark(ring[i < 0 ? (by > 0 ? 0 : ring.length - 1) : (i + by + ring.length) % ring.length]);
  }

  return {
    ready,
    zoom,
    settle,
    step,
    mark,
    open() { if (cursor) pick(cursor); },
    // A creature's portrait has been drawn: show it in place of its silhouette. clearStills() goes back to those.
    still(id, picture) { sky.still(id, picture); wake(); },
    clearStills() { sky.clearStills(); wake(); },
    // Paint one piece's object by itself, for the fleet review.
    portrait(canvas, id, time = 0) { sky.portrait(canvas, system.things.get(id).look, id, time); },
    // The kit or piece in view, or null for everything. A piece is flown to.
    choose(id) { chosen = id; cursor = null; over = null; peek(null); settle(); },
    // Fly to a piece and show it when the view arrives.
    fly(id, done) {
      chosen = id; cursor = id; over = null; settle();
      if (!W) return;
      if (still.matches) view = aim;
      const arrive = () => { if (cursor !== id) return; if (aim) requestAnimationFrame(arrive); else done(placeOf(id)); };
      requestAnimationFrame(arrive);
    },
    // Stop drawing while something covers the scene.
    pause(on) { paused = on; if (!on) wake(); },
    // Glow what a token or a search found; `through` marks those that read it only through shared kit code.
    light(ids, through = [], dim = true) { lit = ids ? new Set(ids) : null; via = new Set(through); dimming = dim; wake(); },
    // Names are measured in the theme's face, so a theme or font change measures them again.
    repaint() { tags.forEach((t) => t.el.remove()); tags.clear(); wake(); },
  };
}
