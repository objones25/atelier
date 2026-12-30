// The gallery as a dashboard built from atelier's own pieces: a live stage, a browser, one instrument per kit, and
// real numbers. Pointing at a piece anywhere shows it on the stage; clicking keeps it there.
const THEMES = window.ATELIER_THEMES;
const root = document.documentElement;
const bundle = window.ATELIER_BUNDLE; // set by scripts/bundle-gallery.mjs, where there are no files to fetch
const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s) => document.querySelector(s);
const make = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

const { kits: allKits } = bundle?.manifest ?? await getJson('manifest.json');
const { nodes } = bundle?.atlas ?? await getJson('atlas.json');
const topicOf = new Map(nodes.map((n) => [n.id, n.topic.split(':').pop()]));
const kits = allKits.filter((k) => k.pieces.length);
const pieces = kits.flatMap((kit) => kit.pieces.map((p) => ({ ...p, kit, kitName: kit.title, topic: topicOf.get(p.name) ?? 'other' })));
const byName = new Map(pieces.map((p) => [p.name, p]));

// ---------- the stage ----------
const screen = $('.stage__screen'), stage = $('.stage');
const FRAMES_MAX = 3, HOVER_MS = 60, LOGICAL_W = 820;
const frames = new Map(); // name -> iframe, least recently shown first
let pinned = null, shown = null, hoverTimer = 0, listed = pieces;
const themeNow = () => root.dataset.theme;
const more = $('.stage__more');
function hint() {
  const doc = frames.get(shown?.name)?.contentDocument?.documentElement;
  more.hidden = !doc || doc.scrollHeight - doc.scrollTop - doc.clientHeight < 8;
}
// the demo fits the stage's width; what is taller scrolls
function fit(frame) {
  const w = screen.clientWidth, h = screen.clientHeight, k = Math.min(1, w / LOGICAL_W);
  Object.assign(frame.style, { width: `${w / k}px`, height: `${h / k}px`, scale: k });
  hint();
}
new ResizeObserver(() => frames.forEach(fit)).observe(screen);
function frameFor(p) {
  let frame = frames.get(p.name);
  if (frame) frames.delete(p.name);
  else {
    frame = make('iframe', { title: `Demo of ${p.title}` });
    const query = `?bare&theme=${themeNow()}`;
    frame.onload = () => {
      frame.dataset.ready = '';
      frame.contentDocument.documentElement.dataset.theme = themeNow();
      frame.contentWindow.addEventListener('scroll', hint, { passive: true });
      if (shown === p) reveal(frame);
      fit(frame);
      setTimeout(() => { if (frame.isConnected) fit(frame); }, 400); // demos that build themselves after load
    };
    if (bundle) frame.srcdoc = bundle.srcdoc(p.demo, query);
    else frame.src = `../${p.demo}${query}`;
    screen.append(frame); // never moved afterwards: moving an iframe reloads it
    fit(frame);
  }
  frames.set(p.name, frame);
  for (const [name, old] of frames) {
    if (frames.size <= FRAMES_MAX) break;
    if (name !== pinned?.name) { old.remove(); frames.delete(name); }
  }
  return frame;
}
// the last demo stays up until the next one has drawn, so the stage is never blank
function reveal(frame) {
  for (const f of frames.values()) f.classList.toggle('on', f === frame);
  screen.querySelector('.stage__wait')?.remove();
}
function show(p) {
  if (shown === p) return;
  shown = p;
  const frame = frameFor(p), live = p === pinned;
  for (const f of frames.values()) { f.inert = f !== frame; f.tabIndex = live && f === frame ? 0 : -1; }
  if ('ready' in frame.dataset) reveal(frame);
  hint();
  stage.classList.toggle('looking', !live);
  $('#stage-name').textContent = p.title;
  $('.stage__where').textContent = `${p.kitName}, ${p.topic === 'other' ? p.id : p.topic}${p.versions ? `, rebuilt ${p.versions} ${p.versions > 1 ? 'times' : 'time'}` : ''}`;
  $('.stage__sum').textContent = p.summary;
  $('.stage__files').replaceChildren(...p.files.map((f) => make('code', { textContent: f })));
  const open = $('.stage__open'), readme = $('.stage__readme');
  open.href = `../${p.demo}`;
  readme.hidden = !p.readme;
  if (p.readme) readme.href = `../${p.readme}`;
  $('.stage__cmd').hidden = true;
  copyButton.textContent = 'Copy files';
  copyButton.hidden = !p.files.length;
}
function pin(p) {
  pinned = p; shown = null;
  show(p);
  if (matchMedia('(max-width: 62rem)').matches) stage.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'nearest' });
}
const look = (p) => { clearTimeout(hoverTimer); hoverTimer = setTimeout(() => show(p), HOVER_MS); };
const lookAway = () => { clearTimeout(hoverTimer); hoverTimer = setTimeout(() => show(pinned), 400); };
stage.onpointerenter = () => clearTimeout(hoverTimer); // moving to the stage keeps what you were looking at
stage.onclick = (e) => { if (stage.classList.contains('looking') && !e.target.closest('button, a')) pin(shown); };
screen.onclick = () => { if (shown !== pinned) pin(shown); };
function step(by) {
  const list = listed.length ? listed : pieces;
  pin(list[(list.indexOf(shown) + by + list.length) % list.length]);
}
$('.stage__prev').onclick = () => step(-1);
$('.stage__next').onclick = () => step(1);

const copyButton = $('.stage__copy');
copyButton.onclick = async () => {
  const code = $('.stage__cmd'), dir = shown.demo.replace(/demo\.html$/, '');
  code.textContent = `cp ${shown.files.map((f) => `${dir}${f}`).join(' ')} your-project/`;
  try { await navigator.clipboard.writeText(code.textContent); copyButton.textContent = 'Copied'; }
  catch (err) { // a frame without clipboard permission: show the command so it can be copied by hand
    if (err.name !== 'NotAllowedError') throw err;
    code.hidden = false;
    getSelection().selectAllChildren(code);
  }
};

// ---------- the browser: one tab stop, arrows move, the row under the pointer or focus is on the stage ----------
const list = $('.browse__list');
const items = new Map(pieces.map((p) => {
  const button = make('button', { type: 'button', tabIndex: -1 }, make('span', { textContent: p.title }), make('small', { textContent: p.kitName }));
  button.piece = p;
  return [p, make('li', {}, button)];
}));
const unique = (key) => [...new Set(pieces.map((p) => p[key]))];
const bar = window.filterBar($('.browse__filter'), {
  label: 'pieces',
  facets: [{ key: 'kitName', label: 'Kit', options: unique('kitName') }, { key: 'topic', label: 'Topic', options: unique('topic').sort() }],
  onChange: (state) => {
    listed = pieces.filter((p) => window.filterBar.match(p, state, ['title', 'kitName', 'topic', 'summary', 'name']));
    list.replaceChildren(...listed.map((p) => items.get(p)));
    list.querySelectorAll('button').forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
    $('.browse__none').hidden = listed.length > 0;
    bar.setCount(listed.length, pieces.length);
    document.querySelectorAll('.kit button').forEach((b) => b.setAttribute('aria-pressed', String(state.facets.kitName?.length === 1 && state.facets.kitName[0] === b.dataset.kit)));
  },
});
bar.set({});
const search = $('.browse__filter .filter-bar__search');
search.placeholder = 'Search pieces';
const mac = /Mac|iP(hone|ad)/.test(navigator.platform);
search.after(make('kbd', { textContent: mac ? '⌘K' : 'Ctrl K' }));
document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() !== 'k' || !(mac ? e.metaKey : e.ctrlKey)) return;
  e.preventDefault();
  search.focus();
});
const rowPiece = (e) => e.target.closest('button')?.piece;
list.addEventListener('pointerover', (e) => { const p = rowPiece(e); if (p && e.pointerType !== 'touch') look(p); });
list.addEventListener('pointerleave', lookAway);
list.addEventListener('focusin', (e) => { const p = rowPiece(e); if (p) look(p); });
list.addEventListener('click', (e) => { const p = rowPiece(e); if (p) pin(p); });
list.addEventListener('keydown', (e) => {
  const buttons = [...list.querySelectorAll('button')], at = buttons.indexOf(e.target);
  const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: buttons.length - 1 }[e.key];
  if (at < 0 || to === undefined || !buttons[to]) return;
  e.preventDefault();
  buttons[at].tabIndex = -1; buttons[to].tabIndex = 0; buttons[to].focus();
});

// ---------- one tile per kit: the same tile, each with a live specimen of one of its pieces ----------
const SHOWPIECE = { // a piece per kit and its main figure
  'foundations': ['theme-forge', '.forge__bars'], 'motion': ['spring-lab', 'figure svg'],
  'materials': ['riso-overprint', '.art'], 'fields': ['field-contour', '#load canvas'],
  'dataviz': ['ridgeline', '.ridge__rows'], 'instruments': ['dial-gauge', '#inc svg'],
  'components': ['paint-grid', '.paint-grid__scroll'], 'layouts': ['iso-stack', '.iso-stack__drawing'],
  'type': ['fit-headline', 'header.front'], 'networks': ['bundled-ring', '#ring svg'],
  'structures': ['elevation-plate', 'elevation-plate svg'], 'creatures': ['creature-dragon', '.creature__stage'],
  'evidence': ['target-path', '#co2 .viz-frame__plot'],
  'vehicles': ['subway-car', '.creature__stage'], 'craft': ['lunar-lander', '.creature__stage'], 'scifi': ['mended-manta', '.creature__stage'], 'nature': ['lake-view', '.creature__stage'],
};
const TILE_W = 420, TILE_PAD = 8;
// scale and move the frame so the figure fills the tile, and clip away the rest of the demo
function fitTile(view) {
  const frame = view.firstChild, w = view.clientWidth, h = view.clientHeight;
  const doc = frame?.contentDocument, figure = doc?.querySelector(view.dataset.figure);
  if (!figure || !w) return;
  frame.style.height = `${Math.max(600, doc.body.scrollHeight)}px`;
  const r = figure.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const k = Math.min((w - 2 * TILE_PAD) / r.width, (h - 2 * TILE_PAD) / r.height);
  frame.style.transform = `translate(${w / 2 - (r.x + r.width / 2) * k}px, ${h / 2 - (r.y + r.height / 2) * k}px) scale(${k})`;
  frame.style.clipPath = `inset(${r.top}px ${TILE_W - r.right}px ${parseFloat(frame.style.height) - r.bottom}px ${r.left}px)`;
  frame.style.visibility = 'visible';
}
const tileSizer = new ResizeObserver((all) => all.forEach((e) => fitTile(e.target)));
function preview(view, p) {
  const frame = make('iframe', { title: `Preview of ${p.title}`, tabIndex: -1, inert: true });
  const query = `?bare&theme=${themeNow()}`;
  frame.style.width = `${TILE_W}px`;
  frame.onload = () => {
    frame.contentDocument.documentElement.dataset.theme = themeNow();
    fitTile(view);
    setTimeout(() => fitTile(view), 900); // demos that build themselves after load
  };
  if (bundle) frame.srcdoc = bundle.srcdoc(p.demo, query);
  else frame.src = `../${p.demo}${query}`;
  view.append(frame);
  tileSizer.observe(view);
}
const previews = kits.map((kit) => {
  const [piece, figure] = SHOWPIECE[kit.kit];
  const hero = byName.get(piece);
  const view = make('div', { className: 'kit__view' });
  view.dataset.figure = figure;
  view.dataset.theme = themeNow(); // the ground behind the figure is the content's
  view.setAttribute('aria-hidden', 'true');
  const name = make('button', { type: 'button' }, kit.title);
  name.setAttribute('aria-label', `${kit.title}, ${kit.pieces.length} pieces: show only these`);
  name.dataset.kit = kit.title;
  name.setAttribute('aria-pressed', 'false');
  name.onclick = () => bar.set({ facets: name.getAttribute('aria-pressed') === 'true' ? {} : { kitName: [kit.title] } });
  const meta = make('div', { className: 'kit__meta' }, name, make('span', { textContent: kit.pieces.length }));
  if (kit.docs !== false) meta.append(make('a', { href: `../skills/${kit.kit}/SKILL.md`, textContent: 'skill' }));
  const tile = make('div', { className: 'panel kit' }, view, meta);
  tile.onpointerenter = (e) => { if (e.pointerType !== 'touch') look(hero); };
  tile.onpointerleave = lookAway;
  name.onfocus = () => look(hero);
  $('.kits').append(tile);
  return [view, hero];
});
// as few even rows as keep every tile wide enough for its kit's name, however many kits there are
const KIT_MIN_PX = 108; // a tile and its gap
new ResizeObserver(([{ target, contentRect }]) => {
  const count = target.children.length, rows = Math.max(1, Math.ceil(count * KIT_MIN_PX / contentRect.width));
  const columns = Math.ceil(count / rows);
  target.style.setProperty('--kit-columns', columns);
  target.style.setProperty('--kit-last', columns * rows - count + 1); // the last tile takes what is left of its row
  target.dataset.rows = Math.min(rows, 2);
}).observe($('.kits'));
// after the page's own work, so the stage is first
const later = (run) => { if (document.readyState === 'complete') run(); else addEventListener('load', run); };
later(() => previews.forEach(([view, p]) => preview(view, p)));

// ---------- themes ----------
const swatches = $('.shell__themes');
const chosen = () => new URLSearchParams(location.search).has('theme') || localStorage.getItem('atelier-theme') !== null;
function wear(theme) {
  document.querySelectorAll('.kit__view').forEach((v) => { v.dataset.theme = theme; });
  // the demos are same-origin: retheme them where they stand, without loading them again
  document.querySelectorAll('iframe').forEach((f) => { if (f.contentDocument?.documentElement) f.contentDocument.documentElement.dataset.theme = theme; });
  swatches.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === theme)));
  $('.shell__theme-name').textContent = `Theme: ${theme}`;
}
function pick(theme, origin) {
  localStorage.setItem('atelier-theme', theme);
  window.themeWipe(theme, { origin });
  wear(theme);
}
for (const t of THEMES) {
  const b = make('button', { type: 'button', className: 'swatch' });
  b.dataset.theme = t; // the swatch wears that theme, so its two halves are the theme's own paints
  b.setAttribute('aria-label', t);
  b.setAttribute('aria-pressed', String(themeNow() === t));
  b.onclick = () => pick(t, b);
  swatches.append(b);
}
$('.shell__theme-name').textContent = `Theme: ${themeNow()}`;

// the dashboard's own light or dark, apart from the themes of what it shows
const mode = $('.shell__mode'), prefersDark = matchMedia('(prefers-color-scheme: dark)');
const darkNow = () => (localStorage.getItem('atelier-shell') ?? (prefersDark.matches ? 'dark' : 'light')) === 'dark';
function paintShell() {
  document.body.style.colorScheme = darkNow() ? 'dark' : 'light';
  mode.setAttribute('aria-pressed', String(darkNow()));
  if (!chosen()) { root.dataset.theme = darkNow() ? 'nocturne' : 'paper'; wear(root.dataset.theme); }
}
mode.onclick = () => { localStorage.setItem('atelier-shell', darkNow() ? 'light' : 'dark'); paintShell(); };
prefersDark.addEventListener('change', paintShell);
paintShell();

// ---------- the atlas, live and small ----------
const map = $('.atlas__map');
new ResizeObserver(() => map.style.setProperty('--k', Math.max(map.clientWidth / 1280, map.clientHeight / 800))).observe(map);
function chart() {
  const frame = make('iframe', { title: 'Atlas, small', tabIndex: -1, inert: true });
  if (bundle) frame.srcdoc = bundle.srcdoc('gallery/atlas.html', `?bare&theme=${themeNow()}`);
  else frame.src = `atlas.html?bare&theme=${themeNow()}`;
  map.append(frame);
}
later(chart);

// ---------- rebuilt pieces and the last QA run ----------
const hoverable = (node, p) => {
  node.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') look(p); });
  node.addEventListener('pointerleave', lookAway);
  node.addEventListener('focus', () => look(p));
  node.addEventListener('click', () => pin(p));
};
if ($('.rebuilt')) {
  for (const p of pieces.filter((p) => p.versions).sort((a, b) => b.versions - a.versions).slice(0, 5)) {
    const row = make('button', { type: 'button' }, make('span', { textContent: p.title }), make('small', { textContent: `v${p.versions + 1}` }));
    hoverable(row, p);
    $('.rebuilt__rows').append(make('li', {}, row));
  }
}
if ($('.health')) {
  const summary = bundle?.qa ?? await getJson('qa-summary.json');
  // after a release run only the pages a change could reach were loaded again, so say so
  const { release } = summary;
  if (release) $('#health-name').textContent = 'Last release QA';
  const count = (n, unit) => `${n}\u00a0${unit}`; // a number never wraps away from its unit
  const totals = [summary.date, count(summary.pages, 'pages'), count(summary.themes.length, 'themes'), count(summary.loads, 'loads'), count(summary.failures, 'failures')].filter(Boolean).join(', ');
  $('.health__line').textContent = `${totals}${release ? `. ${count(release.rerunPages, 'pages')} re-run for changes since ${release.since}, the rest carried over.` : ''}`;
  // a script error or an accessibility finding fails; a layout finding warns
  const KINDS = [['axe', 'Accessibility', 'fail'], ['exception', 'Script errors', 'fail'], ['console', 'Console', 'fail'], ['request', 'Requests', 'fail'],
    ['overflow', 'Overflow', 'warn'], ['overlap', 'Overlap', 'warn'], ['clipped', 'Clipped text', 'warn'], ['font', 'Fonts', 'warn']];
  for (const [id, name, level] of KINDS) {
    const n = summary.byKind[id] ?? 0;
    const row = make('li', { className: n ? level : 'ok' }, make('span', { textContent: name }), make('b', { textContent: n }));
    row.title = n ? level : 'ok';
    $('.health__rows').append(row);
  }
}

pin(byName.get('marey-chart') ?? pieces[0]);
