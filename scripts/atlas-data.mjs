#!/usr/bin/env node
// Reads the library's real files into gallery/atlas.json: one node per piece, one link per dependency found in the code.
//   node scripts/atlas-data.mjs
import { readFileSync, readdirSync, existsSync, writeFileSync, realpathSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

// No kit SKILL.md groups its pieces under headings, so the grouping is kept here. It decides which moons sit together.
// A piece missing from this list lands in "other" and is named on stderr.
const TOPICS = {
  components: {
    'commands and keys': 'command-palette key-hint shortcut-sheet anchor-menu fan-menu radial-menu',
    'navigation': 'nav-rail view-switch file-tree link-peek folder-tabs nav-sheet',
    'tables and filtering': 'data-table report-table compare-table filter-bar range-filter action-bar run-status',
    'forms and input': 'form-check answer-review file-drop scrub-number tune-panel paint-grid sheet-drawer tray-steps',
    'feedback and undo': 'toast-stack undo-action undo-history ghost-tile timeout-warning status-tag task-list',
    'text and records': 'log-tail diff-view code-block cite-box param-list history-chain date-phrase speech-bubble scroll-edge',
    'comparison': 'compare-ab compare-wipe',
    'pictures': 'installation-view peek-swap',
  },
  dataviz: {
    'single values': 'kpi-tile bullet-chart quota-meter waffle-chart inline-spark scale-bar size-compare rank-scale',
    'time series': 'line-chart fan-chart horizon-chart small-multiples sparkline-table chart-notes',
    'time and state': 'calendar-heatmap uptime-strip marey-chart string-timetable date-span',
    'schedules': 'lane-timeline threshold-curve train-formation',
    'monitoring': 'signal-stack limit-bank',
    'distributions and change': 'ridgeline quantile-dots interval-plot slope-chart',
  },
  instruments: {
    'readouts': 'split-flap digit-readout tally-counter departure-list ticker-tape hold-count',
    'gauges and signals': 'dial-gauge strip-chart level-meter annunciator dial-knob tick-ruler',
    'paper and boards': 'receipt-log punch-card flight-strip',
  },
  layouts: {
    'page skeletons': 'app-shell ops-grid long-read settings-page docs-page wall-board',
    'indexes and galleries': 'bar-list catalogue-grid column-nav index-menu split-plates viewing-room',
    'dashboards and reports': 'shift-desk month-close public-account',
    'page patterns': 'step-figure step-form record status-page changelog line-diagram connector-lines iso-stack ticket-stub strip-map',
  },
  materials: {
    'print': 'riso-overprint halftone-fill engraving-hatch hatch-patterns-svg press-reveal letterpress-deboss heading-overprint',
    'surfaces and screens': 'paper-grain tone-screen cut-paper crt-screen drafting-sheet',
    'line art': 'drawing-pens pen-stroke',
  },
  motion: {
    'entrances': 'stagger-in press-registration load-handoff draw-in page-morph',
    'change': 'change-wake digit-roll rank-shift view-morph theme-wipe label-morph index-ruler figure-walk map-trail route-follow',
    'feel': 'spring-lab press-feel saved-confirm interlock',
  },
  fields: { 'data fields': 'field-contour field-flow field-rain field-tide field-stripes field-units field-marbled', 'quiet fields': 'field-dots field-engrave' },
  type: {
    'display': 'type-specimen fit-headline live-weight kinetic-line type-tester title-lockup',
    'reading and figures': 'editorial data-numerals figure-words footnote-pop margin-marks mid-truncate xref clauses',
  },
  networks: {
    'paths and neighbours': 'neighbourhood path-finder dependency-tree',
    'whole graph': 'layer-map adjacency-matrix ego-rings arc-diagram icicle flow-bands reading-map bundled-ring hive-plot',
  },
  creatures: { 'animals': 'creature-rattlesnake creature-trex creature-dragon creature-grizzly creature-shark creature-stegosaurus creature-bat creature-rabbit creature-beaver creature-orca creature-turtle creature-eagle creature-hummingbird creature-chameleon creature-octopus creature-owl creature-horse creature-elephant creature-sling-strider' },
  structures: {
    'buildings': 'crane-progress elevation-plate cutaway-house slab-block',
    'streets and skylines': 'city-skyline skyline-years street-lots',
    'bridges and roads': 'lift-span truss-span interchange',
  },
  vehicles: { 'rail': 'subway-car diesel-switcher', 'road and site': 'excavator ladder-truck' },
  craft: { 'water': 'schooner submarine load-line', 'air': 'light-plane rigid-airship', 'space': 'lunar-lander' },
  nature: { 'trees': 'engraved-tree', 'water': 'lake-view mountain-stream river-gauge', 'mountains': 'peak-plate', 'sky': 'daylight-year' },
  scifi: { 'ships and robots': 'pulse-ship line-brachiator', 'status and schedules': 'job-orrery airlock-gate', 'mended animals': 'courier-beetle mended-manta' },
  foundations: { 'themes': 'theme-forge' },
  evidence: {
    'signal or chance': 'control-chart funnel-limits season-envelope agreement-plot',
    'time and targets': 'survival-steps cohort-grid forecast-record target-path',
    'parts and overlaps': 'bridge-chart set-matrix',
  },
};

const read = (path) => readFileSync(path, 'utf8');
const list = (path) => existsSync(path) ? readdirSync(path, { withFileTypes: true }) : [];
const ownCode = (f) => /\.(css|js|mjs)$/.test(f) && !/\.v\d+\./.test(f) && !/(^|[.-])test(\.|$)/.test(f) && !/^demo/.test(f);
const PIECE_PATH = /^skills\/[\w-]+\/pieces\/([^/]+)\//;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Comments name other pieces and tokens without depending on them.
export function stripComments(code, type) {
  const s = code.replace(/\/\*[\s\S]*?\*\//g, ' ');
  return type === 'js' ? s.replace(/(^|[^:\\'"`])\/\/.*$/gm, '$1') : s;
}

export function tokensRead(code, type, names) {
  const s = stripComments(code, type);
  const found = [...s.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
  for (const [, prefix] of s.matchAll(/var\(\s*(--[\w-]+-)\$\{/g)) found.push(...[...names].filter((t) => t.startsWith(prefix) && !t.slice(prefix.length).includes('-')));
  // canvas and SVG pieces ask by name: atelier.token(el, '--ink'), getPropertyValue('--line'), or a table of names
  if (type === 'js') for (const m of s.matchAll(/(setProperty\(\s*)?(['"`])(--[\w-]+)\2/g)) if (!m[1]) found.push(m[3]);
  return [...new Set(found)].filter((t) => names.has(t)).sort();
}

function globalsDefined(js) {
  const s = stripComments(js, 'js');
  const found = [...s.matchAll(/\b(?:window|globalThis)\.([A-Za-z_]\w*)\s*=(?!=)/g)].map((m) => ({ name: m[1] }));
  if (s.includes('atelierViz')) for (const m of s.matchAll(/\b(?:v|atelierViz)\.([a-z]\w*)\s*=(?!=)/g)) found.push({ name: m[1], viz: true });
  for (const m of s.matchAll(/customElements\.define\(\s*['"]([\w-]+)['"]/g)) found.push({ name: m[1], tag: true });
  return found.filter((g) => !/^(atelier|atelierViz|instrument)$|^on[a-z]+$/.test(g.name));
}

function usesGlobal(code, { name, tag, viz }) {
  const n = esc(name);
  if (viz) return new RegExp(`\\b(?:v|atelierViz)\\.${n}\\b`).test(code);
  if (tag) return new RegExp(`(?<![\\w.#/-])${n}(?![\\w-]|\\.(?:js|css))`).test(code);
  if (new RegExp(`\\b(?:function|const|let|var|class)\\s+${n}\\b`).test(code)) return false; // its own local of the same name
  return new RegExp(`\\b(?:window|globalThis|atelierViz)\\.${n}\\b|(?<![\\w$.'"-])${n}\\s*(?:\\?\\.)?[.(]`).test(code);
}

// A piece's display name: its README heading, or its folder name in words when the heading is only the folder name.
export function displayName(readme, id) {
  const heading = readme.match(/^#\s+(.+)$/m)?.[1].trim().replace(/`/g, '');
  if (heading && heading !== id) return heading;
  const words = id.replace(/-/g, ' ');
  return words[0].toUpperCase() + words.slice(1);
}

function summary(md) {
  const para = md.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !/^(#|<!--|```|\|)/.test(p)) ?? '';
  return para.replace(/\s+/g, ' ').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*?([^*]+)\*\*?/g, '$1');
}

function readPieces(root) {
  const skills = join(root, 'skills');
  return list(skills).filter((k) => k.isDirectory()).flatMap((k) =>
    list(join(skills, k.name, 'pieces')).filter((p) => p.isDirectory() && existsSync(join(skills, k.name, 'pieces', p.name, 'demo.html'))).map((p) => {
      const dir = `skills/${k.name}/pieces/${p.name}`;
      const code = readdirSync(join(root, dir)).filter(ownCode).sort().map((f) => ({ path: `${dir}/${f}`, type: f.endsWith('.css') ? 'css' : 'js', text: read(join(root, dir, f)) }));
      const readme = join(root, dir, 'README.md');
      return { id: p.name, kit: k.name, dir, code, demo: read(join(root, dir, 'demo.html')), readme: existsSync(readme) ? read(readme) : '' };
    })).sort((a, b) => a.kit.localeCompare(b.kit) || a.id.localeCompare(b.id));
}

export function buildAtlas(root) {
  const foundation = join(root, 'skills/foundations/assets');
  const sheets = [join(foundation, 'tokens.css'), ...list(join(foundation, 'themes')).map((f) => join(foundation, 'themes', f.name))];
  const names = new Set(sheets.flatMap((f) => [...stripComments(read(f), 'css').matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)].map((m) => m[1])));
  const pieces = readPieces(root);
  const ids = new Set(pieces.map((p) => p.id));
  const warnings = [];

  const globals = new Map(); // name -> { id, name, tag }, or null when two pieces define it
  for (const p of pieces) for (const f of p.code.filter((c) => c.type === 'js')) for (const g of globalsDefined(f.text)) {
    const had = globals.get(g.name);
    if (had === undefined) globals.set(g.name, { ...g, id: p.id });
    else if (had && had.id !== p.id) { warnings.push(`global ${g.name} is defined by ${had.id} and ${p.id}; not used for links`); globals.set(g.name, null); }
  }

  const links = new Map();
  const add = (src, dst, kind) => {
    if (src === dst) return;
    if (!ids.has(dst)) { warnings.push(`${src}: ${kind} "${dst}", which is not a piece; link dropped`); return; }
    const key = `${src}>${dst}`;
    const link = links.get(key) ?? links.set(key, { src, dst, kinds: [] }).get(key);
    if (!link.kinds.includes(kind)) link.kinds.push(kind);
  };

  const topics = {};
  const nodes = pieces.map((p) => {
    // files the demo or js loads, resolved from where they are loaded
    const refs = (from, text) => [...text.matchAll(/["'`](\.\.?\/[^"'`\s?#]+\.(?:m?js|css))["'`?#]/g)].map((m) => posix.join(posix.dirname(from), m[1]));
    const fromDemo = refs(`${p.dir}/demo.html`, p.demo.replace(/<!--[\s\S]*?-->/g, ''));
    const fromCode = p.code.flatMap((f) => refs(f.path, stripComments(f.text, f.type)));
    for (const path of [...fromDemo, ...fromCode]) { const other = path.match(PIECE_PATH)?.[1]; if (other) add(p.id, other, 'loads'); }

    const js = p.code.filter((c) => c.type === 'js').map((c) => stripComments(c.text, 'js')).join('\n');
    for (const g of globals.values()) if (g && g.id !== p.id && usesGlobal(js, g)) add(p.id, g.id, 'uses');

    const readme = p.readme.replace(/\n## Versions\n[\s\S]*?(?=\n## |$)/g, '\n');
    for (const m of readme.matchAll(/(?<![\w-])([a-z][\w-]*)\.(?:css|js)\b/g)) if (ids.has(m[1])) add(p.id, m[1], 'needs');
    for (const m of readme.matchAll(/\bNeeds (?:the )?`([a-z][\w-]*)`/g)) add(p.id, m[1], 'needs');

    const reads = (files) => [...new Set(files.flatMap((f) => tokensRead(f.text, f.type, names)))].filter((t) => !t.startsWith(`--${p.id}-`)).sort();
    const tokens = reads(p.code);
    // shared kit code the demo loads (viz-core, instrument, field-base) reads tokens for the piece
    const core = [...new Set(fromDemo)].filter((path) => path.startsWith(`skills/${p.kit}/`) && !PIECE_PATH.test(path) && !/\/demo\.css$/.test(path) && existsSync(join(root, path)));
    const viaCore = reads(core.map((path) => ({ type: path.endsWith('.css') ? 'css' : 'js', text: read(join(root, path)) }))).filter((t) => !tokens.includes(t));

    const kit = p.kit;
    const topic = Object.entries(TOPICS[kit] ?? {}).find(([, members]) => members.split(' ').includes(p.id))?.[0];
    if (!topic) warnings.push(`${p.id}: no topic in atlas-data.mjs, put under "other"`);
    topics[`${kit}:${topic ?? 'other'}`] = topic ?? 'other';

    const basis = kit === 'layouts' ? [...new Set(fromDemo.map((path) => path.match(PIECE_PATH)?.[1]).filter((id) => id !== p.id && ids.has(id)))] : [];
    return {
      id: p.id, area: p.kit, topic: `${kit}:${topic ?? 'other'}`, title: displayName(p.readme, p.id),
      summary: summary(p.readme), demo: `${p.dir}/demo.html`, tokens, viaCore, ...(basis.length && { basis }),
    };
  });

  const inOrder = (a, b) => a.src.localeCompare(b.src) || a.dst.localeCompare(b.dst);
  return { tokens: [...names].sort(), topics, nodes, links: [...links.values()].sort(inOrder), warnings };
}

export function writeAtlas(root) {
  const { warnings, ...atlas } = buildAtlas(root);
  warnings.forEach((w) => console.error(`atlas: ${w}`));
  writeFileSync(join(root, 'gallery/atlas.json'), `${JSON.stringify(atlas)}\n`);
  return atlas;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { nodes, links } = writeAtlas(fileURLToPath(new URL('../plugin/', import.meta.url)));
  console.log(`gallery/atlas.json: ${nodes.length} pieces, ${links.length} links`);
}
