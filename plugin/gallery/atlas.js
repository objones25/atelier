// The atlas page: a chart of space filling the window, with a few small controls over it. Every page is an address
// after #: a piece's address opens its demo in a panel, a fleet address opens the ring of a kit's demos, and a hidden
// list names everything on the chart.
import { makeOrrery, orbitOrder, kitName, parseQuery } from './orrery.js';
import { makeCard, makeArc } from './previews.js';
import { makeSearch } from './search.js';
import { makeFleet, esc } from './fleet.js';
import { makePortraits } from './portraits.js';
import { LEAD } from './sky.js';

const inBundle = window.ATELIER_ATLAS; // set by scripts/bundle-gallery.mjs, where there are no files to fetch
const atlas = inBundle ?? await (await fetch('atlas.json')).json();
const root = document.documentElement;
const $ = (s) => document.querySelector(s);
const [stage, movesBox, findBox, status, index] = ['.atlas__stage', '.atlas__moves', '.find', '.atlas__status', '.atlas__index'].map($);
const [showAll, drawer, ring] = ['.atlas__all', '.atlas__drawer', '.fleet'].map($);

const byId = new Map(atlas.nodes.map((n) => [n.id, n]));
const kits = orbitOrder(atlas.nodes); // innermost first
const tokensOf = (area) => new Set(atlas.nodes.filter((n) => n.area === area).flatMap((n) => [...n.tokens, ...n.viaCore])).size;
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const readers = (token) => atlas.nodes.filter((n) => n.tokens.includes(token) || n.viaCore.includes(token));

const href = {
  item: (id) => `#item/${id}`, token: (t) => `#token/${t}`,
  kit: (area) => `#kit/${kitName(area)}`, topic: (t) => `#topic/${encodeURIComponent(t)}`,
};
const a = (to, text) => `<a href="${to}">${esc(text)}</a>`;
const itemList = (items) => `<ul class="atlas__list">${items.map(({ id, note = '' }) => `<li>${a(href.item(id), byId.get(id).title)}<small>${esc(note)}</small></li>`).join('')}</ul>`;
const tokenList = (tokens) => `<ul class="atlas__tokens">${tokens.map((t) => `<li><a href="${href.token(t)}"><code>${t}</code></a></li>`).join('')}</ul>`;

const usedCount = new Map();
atlas.links.forEach((l) => usedCount.set(l.dst, (usedCount.get(l.dst) ?? 0) + 1));
const kitPieces = (area) => atlas.nodes.filter((n) => n.area === area).map((n) => n.id)
  .sort((x, y) => (usedCount.get(y) ?? 0) - (usedCount.get(x) ?? 0) || x.localeCompare(y)); // the most used first

// inside the single-file bundle there is no file to fetch; the gallery around this frame composes the demo
function source(frame, id, specimen, theme = root.dataset.theme) {
  const query = `?bare&${specimen ? 'specimen&' : ''}theme=${theme}`;
  if (inBundle) frame.srcdoc = window.parent.ATELIER_BUNDLE.srcdoc(byId.get(id).demo, query);
  else frame.src = `../${byId.get(id).demo}${query}`;
}
const info = (id) => ({
  title: byId.get(id).title, kit: byId.get(id).area,
  line: byId.get(id).summary.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? byId.get(id).summary,
  uses: atlas.links.filter((l) => l.src === id).map((l) => l.dst),
  usedBy: atlas.links.filter((l) => l.dst === id).map((l) => l.src),
});
const toFleet = (id) => { location.hash = `fleet/${id}`; };
const card = makeCard({ source, info });
const surprise = (area) => { const all = kitPieces(area); toFleet(all[Math.floor(Math.random() * all.length)]); };
const arc = makeArc({ actions: [
  { icon: 'themes', label: 'Every theme', run: (area) => { toFleet(kitPieces(area)[0]); fleet.deal(); } },
  { icon: 'fleet', label: 'Fleet review', run: (area) => toFleet(kitPieces(area)[0]) },
  { icon: 'surprise', label: 'Surprise me', run: surprise },
] });

const orrery = makeOrrery(stage, atlas.nodes, atlas.links, {
  pick: (id) => { location.hash = (byId.has(id) ? href.item(id) : href.kit(id)).slice(1); },
  href: (id) => byId.has(id) ? href.item(id) : href.kit(id),
  say: (words) => { status.textContent = `${words}. Enter opens it.`; },
  near: (area) => { if (area === 'creatures') sitForPortraits(true); },
  obstacles: () => [...document.querySelectorAll('.atlas__bar h1, .find, .atlas__tools, .atlas__moves')].map((el) => el.getBoundingClientRect()),
  peek(id, place) {
    if (!id) { card.hide(); arc.hide(); }
    else showPreview(id, place);
  },
});
function showPreview(id, place) {
  if (byId.has(id)) { arc.close(); card.show(id, place); }
  else { card.close(); arc.show(id, place, `${kitName(id)}, ${count(kitPieces(id).length, 'piece')}, ${count(tokensOf(id), 'token')}`); }
}

const fleet = makeFleet(ring, {
  source, info, kits, kitName, piecesOf: kitPieces, themes: window.ATELIER_THEMES, setTheme: (t) => setTheme(t),
  portrait: (canvas, id, time) => orrery.portrait(canvas, id, time),
  moved: (id) => { if (location.hash.startsWith('#fleet/') && location.hash !== `#fleet/${id}`) location.replace(`#fleet/${id}`); },
  full: (id) => { location.hash = href.item(id).slice(1); },
  leave: (id) => { location.hash = id ? href.kit(byId.get(id).area).slice(1) : ''; },
});
orrery.ready.then(() => fleet.repaint());
const sitForPortraits = makePortraits({
  ids: atlas.nodes.filter((n) => n.area === 'creatures').map((n) => n.id), source,
  theme: () => root.dataset.theme,
  show: (id, picture) => orrery.still(id, picture),
  clear: () => orrery.clearStills(),
  done: () => fleet.repaint(),
});
let inView = 'components';
showAll.onclick = () => toFleet(kitPieces(inView)[0]);

// what the chart shows: a kit flown to, and what glows
function view(area, lit = null, through = [], dim = true) {
  inView = area ?? inView;
  orrery.choose(area);
  orrery.light(lit, through, dim);
}

const WHY = { loads: 'loads its file', uses: 'calls it in JS', needs: 'README asks for it' };
function edges(id, from, to) {
  return atlas.links.filter((l) => l[from] === id).map((l) => ({ id: l[to], note: l.kinds.map((k) => WHY[k]).join(', ') }));
}

function tokenReaders(token) {
  const all = readers(token), own = all.filter((n) => n.tokens.includes(token)).length;
  view(null, all.map((n) => n.id), all.filter((n) => !n.tokens.includes(token)).map((n) => n.id));
  status.textContent = `${token} is read by ${count(all.length, 'piece')}${own === all.length ? '' : `, ${all.length - own} through shared kit code`}`;
}

// Each says what the chart shows for an address, and answers whether it knew it.
const views = {
  token(token) {
    if (!atlas.tokens.includes(token)) return false;
    tokenReaders(token);
    return true;
  },
  kit(name) {
    const area = name;
    if (!kits.includes(area)) return false;
    view(area);
    status.textContent = `${name}, ${count(kitPieces(area).length, 'piece')}`;
    return true;
  },
  topic(topic) {
    const mine = atlas.nodes.filter((n) => n.topic === topic);
    if (!mine.length) return false;
    view(mine[0].area, mine.map((n) => n.id));
    status.textContent = `${atlas.topics[topic]}, ${count(mine.length, 'piece')}`;
    return true;
  },
};

// Everything on the chart, from the centre out, for Tab and screen readers. Focusing one marks it on the chart.
index.innerHTML = `<ul>${kits.map((k) => `<li>${a(href.kit(k), `${kitName(k)}, ${count(kitPieces(k).length, 'piece')}`)} ${a(`#fleet/${kitPieces(k)[0]}`, `Fleet review of ${kitName(k)}`)}<ul>${kitPieces(k).map((id) => `<li>${a(href.item(id), byId.get(id).title)}</li>`).join('')}</ul></li>`).join('')}</ul>`;
index.addEventListener('focusin', (e) => {
  const [, kind, name] = e.target.hash?.match(/^#(\w+)\/(.*)$/) ?? [];
  if (kind) orrery.mark(kind === 'kit' ? name : decodeURIComponent(name));
});
index.addEventListener('focusout', () => { card.hide(); arc.hide(); orrery.mark(null); });

/* The drawer: one piece, running, with what it uses beside it. It is a modal dialog, so focus stays in it. */
let shownHash = null, returnTo = '#', opener = null, openItem = null;
const parts = Object.fromEntries(['where', 'prev', 'next', 'close', 'view', 'about'].map((k) => [k, drawer.querySelector(`[data-part=${k}]`)]));
function openDrawer(id) {
  const n = byId.get(id);
  const mine = atlas.nodes.filter((m) => m.area === n.area).map((m) => m.id), i = mine.indexOf(id);
  const uses = edges(id, 'src', 'dst'), usedBy = edges(id, 'dst', 'src');
  parts.where.textContent = `${kitName(n.area)}, ${i + 1} of ${mine.length}`;
  parts.prev.dataset.to = mine[(i + mine.length - 1) % mine.length];
  parts.next.dataset.to = mine[(i + 1) % mine.length];
  parts.about.innerHTML = `<p class="atlas__path">${a(href.kit(n.area), kitName(n.area))} / ${a(href.topic(n.topic), atlas.topics[n.topic])}</p>
    <h2 id="atlas-piece">${esc(n.title)}</h2>
    <p>${esc(n.summary)}</p>
    <h3>Uses</h3>${uses.length ? itemList(uses) : '<p>No other piece.</p>'}
    <h3>Used by</h3>${usedBy.length ? itemList(usedBy) : '<p>No other piece.</p>'}
    <h3>Tokens it reads</h3>${n.tokens.length ? tokenList(n.tokens) : '<p>None in its own files.</p>'}
    ${n.viaCore.length ? `<h3>Through shared kit code</h3>${tokenList(n.viaCore)}` : ''}`;
  parts.about.scrollTop = 0;
  $('#atlas-help').hidePopover();
  const frame = document.createElement('iframe'); // a new one each time, so it adds no history entry
  frame.title = `Demo of ${n.title}`;
  frame.onload = () => frame.contentWindow?.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
  source(frame, id, false);
  parts.view.replaceChildren(frame);
  openItem = id;
  card.close();
  orrery.pause(true);
  if (!drawer.open) { opener = document.activeElement; drawer.showModal(); parts.close.focus(); }
}
function shut() { location.hash = returnTo.slice(1); }
drawer.oncancel = (e) => { e.preventDefault(); shut(); };
drawer.onclose = () => { if (location.hash.startsWith('#item/')) shut(); }; // a browser may close it on its own
parts.close.onclick = shut;
parts.prev.onclick = parts.next.onclick = (e) => { location.replace(href.item(e.currentTarget.dataset.to)); };
drawer.onkeydown = (e) => {
  const to = { ArrowLeft: parts.prev, ArrowRight: parts.next }[e.key];
  if (to) { e.preventDefault(); to.click(); }
};
function closeDrawer() {
  if (!drawer.open) return;
  drawer.close();
  parts.view.replaceChildren();
  orrery.pause(fleet.open);
  if (fleet.open) return;
  // back to where the piece was opened from, or to its moon
  if (opener?.isConnected && opener !== document.body && opener !== stage) opener.focus();
  else { stage.focus({ preventScroll: true }); orrery.mark(openItem, false); }
}

function render(hash) {
  const [, kind = '', rest = ''] = hash.match(/^#(\w+)\/(.*)$/) ?? [];
  clearSearch();
  card.close();
  arc.close();
  if (!(Object.hasOwn(views, kind) && views[kind](decodeURIComponent(rest)))) {
    view(null);
    if (hash.length > 1) status.textContent = `Nothing at ${hash}`;
  }
  shownHash = hash || '#';
}
let lastHash = '#';
function route() {
  const [, kind, rest] = location.hash.match(/^#(item|fleet)\/(.*)$/) ?? [];
  const id = rest && decodeURIComponent(rest);
  if (kind === 'item' && byId.has(id)) {
    if (shownHash === null) render(href.kit(byId.get(id).area));
    if (!lastHash.startsWith('#item/')) returnTo = shownHash === null || !fleet.open ? shownHash : lastHash;
    lastHash = location.hash;
    fleet.suspend(true);
    card.close(); arc.close();
    return openDrawer(id);
  }
  lastHash = location.hash || '#';
  const covered = drawer.open;
  closeDrawer();
  fleet.suspend(false);
  if (kind === 'fleet' && byId.has(id)) {
    if (shownHash === null) render(href.kit(byId.get(id).area));
    card.reset();
    orrery.pause(true);
    if (byId.get(id).area === 'creatures') sitForPortraits(true);
    return fleet.show(id);
  }
  if (fleet.open) { fleet.hide(); orrery.pause(false); stage.focus({ preventScroll: true }); }
  else if (covered && lastHash === shownHash) return undefined;
  return render(location.hash);
}

function clearSearch() {
  clearTimeout(flight);
  find.clear();
  status.textContent = '';
}
let flight = 0;
const find = makeSearch(findBox, {
  status, source,
  data: () => ({
    tokens: atlas.tokens,
    pieces: atlas.nodes.map((n) => ({ id: n.id, title: n.title, kitName: kitName(n.area) })),
    kits: kits.map((k) => ({ id: k, title: kitName(k), count: kitPieces(k).length, hero: kitPieces(k)[0] })),
  }),
  portrait: (canvas, id) => orrery.portrait(canvas, id, 0),
  preview(id) {
    clearTimeout(flight);
    view(null, [id], [], false);
    // on a phone the preview would cover the results, so the chart only flies there
    flight = setTimeout(() => orrery.fly(id, (place) => { if (!matchMedia('(max-width: 50rem)').matches) card.show(id, place); }), 120);
  },
  choose(type, id) {
    clearTimeout(flight);
    if (type === 'piece') location.hash = href.item(id).slice(1);
    else if (type === 'kit') location.hash = href.kit(id).slice(1);
    else if (type === 'token') { location.hash = href.token(id).slice(1); render(location.hash); }
    else location.hash = '';
  },
});
// the theme choices get out of the way once attention moves to the chart
stage.addEventListener('pointerdown', () => { $('.atlas__themes').open = false; });

// theme picker: the gallery's swatches, each wearing its own theme
const grid = $('.themes__grid');
function setTheme(t) {
  root.dataset.theme = t;
  localStorage.setItem('atelier-theme', t);
  $('[data-theme-name]').textContent = t;
  grid.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === t)));
  orrery.repaint();
  document.fonts.ready.then(() => orrery.repaint());
  card.reset(); // previews and the open demo wear the page's theme
  // the lead wears it now, for the title screen; the rest when next looked at, or now if their ring is open
  sitForPortraits(fleet.open && byId.get(decodeURIComponent(location.hash.split('/')[1] ?? ''))?.area === 'creatures' ? true : [LEAD]);
  if (drawer.open) openDrawer(openItem);
  else fleet.reload();
}
for (const t of window.ATELIER_THEMES) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.theme = t; b.className = 'swatch';
  b.innerHTML = `<span class="swatch__chip" aria-hidden="true"><i></i><i></i><i></i></span><span class="swatch__name">${t}</span>`;
  b.onclick = () => setTheme(t);
  grid.append(b);
}

// buttons and keys: / searches, arrows move, Enter opens, Escape goes back, plus and minus zoom, 0 shows everything
function move(kind) {
  if (kind === 'in' || kind === 'out') orrery.zoom(kind === 'in' ? 1.6 : 1 / 1.6);
  else if (location.hash.length > 1) location.hash = '';
  else { render(''); orrery.settle(); }
}
movesBox.onclick = (e) => { const b = e.target.closest('[data-move]'); if (b) move(b.dataset.move); };
addEventListener('keydown', (e) => {
  if (drawer.open || fleet.open || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  const kind = { '+': 'in', '=': 'in', '-': 'out', 0: 'whole' }[e.key];
  const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (e.key === '/') find.focus();
  else if (kind) move(kind);
  else if (e.key === 'Escape') { if (card.open || arc.open) { card.close(); arc.close(); } else move('whole'); }
  else if (e.target !== stage) return; // elsewhere Enter follows links
  else if (by) orrery.step(by);
  else if (e.key === 'Enter') orrery.open();
  else return;
  e.preventDefault();
});
addEventListener('hashchange', route);

setTheme(root.dataset.theme);
route();
addEventListener('load', () => document.fonts.ready.then(() => orrery.repaint()));
