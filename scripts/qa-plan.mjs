// Decides which harness cells a QA run needs, without a browser, so the choices are testable.
// A scope maps a page name to 'all' themes or a Set of theme names.

import { posix } from 'node:path';

export const QUICK_THEMES = ['paper', 'nocturne', 'riso', 'brutalist'];
export const QUICK_WIDTHS = [1440, 390];

const GALLERY_PAGE = (p) => p.path.startsWith('gallery/');
const kitOf = (p) => p.path.match(/^skills\/([^/]+)\/pieces\//)?.[1];

function add(scope, name, themes) {
  const have = scope.get(name);
  if (have === 'all' || themes === 'all') return scope.set(name, 'all');
  scope.set(name, new Set([...(have || []), ...themes]));
}

const themeOf = (f) => f.match(/^plugin\/skills\/foundations\/assets\/themes\/([^/]+)\.css$/)?.[1];
const pieceOf = (f) => f.match(/^plugin\/skills\/[^/]+\/pieces\/([^/]+)\//)?.[1];

// The files among `known` that a source file names: quoted paths and CSS url()s, relative to it.
// shortcut: a path built at run time (the gallery's iframes, themes/${t}.css) is not seen; the
// directory rules below cover the themes, and each piece is checked on its own page.
export function referencesIn(file, text, known) {
  const found = new Set();
  for (const [, src, path] of text.matchAll(/(\bsrc\s*=\s*)?(?:["'`]|url\()((?:\.{1,2}\/)*[\w@./-]+\.\w+)(?:[?#][^"'`)\s]*)?(?=["'`)])/g)) {
    const to = posix.join(posix.dirname(file), path);
    // a link to a page is navigation; only an embedded page (src=) can break the one naming it
    if (to !== file && known.has(to) && (src || !to.endsWith('.html'))) found.add(to);
  }
  return [...found];
}

// Which pages, in which themes, a set of changed repo-relative files can affect.
// `refs` maps a file to the files it names, so a change also reaches whatever uses it.
export function scopeFromFiles(files, pages, refs = new Map()) {
  const usedBy = new Map();
  for (const [from, tos] of refs) for (const to of tos) usedBy.set(to, [...(usedBy.get(to) || []), from]);
  const scope = new Map();
  const every = (themes) => pages.forEach((p) => add(scope, p.name, themes));
  const gallery = () => pages.filter(GALLERY_PAGE).forEach((p) => add(scope, p.name, 'all'));
  const piece = (name, themes) => { if (pages.some((p) => p.name === name)) add(scope, name, themes); };

  for (const f of files) {
    if (!f.startsWith('plugin/') || /\.md$|(^|\/)test\.mjs$|\.test\.mjs$/.test(f)) continue;
    const rel = f.slice('plugin/'.length);
    const theme = themeOf(f);
    const themes = theme ? [theme] : 'all';
    if (theme || rel.startsWith('skills/foundations/') || rel === 'gallery/demo-chrome.js') every(themes);
    else if (rel.startsWith('gallery/')) gallery();
    else if (pieceOf(f)) piece(pieceOf(f), 'all');
    else {
      const kit = rel.match(/^skills\/([^/]+)\//)?.[1];
      if (kit) pages.filter((p) => kitOf(p) === kit).forEach((p) => add(scope, p.name, 'all'));
    }
    // everything that names this file, directly or through other files; `seen` bounds the walk
    const seen = new Set([f]);
    for (const at of seen) for (const user of usedBy.get(at) || []) {
      if (/\.test\.mjs$|(^|\/)test(\.mjs$|\/)/.test(user)) continue;
      seen.add(user);
      if (user === 'plugin/gallery/demo-chrome.js' || user.startsWith('plugin/skills/foundations/assets/')) every(themes);
      else if (user.startsWith('plugin/gallery/')) gallery();
      else if (pieceOf(user)) piece(pieceOf(user), themes);
    }
  }
  return scope;
}

// Every distinct (piece, width, theme, mode) that failed in a report.
export function failedCells(report) {
  const seen = new Map();
  for (const r of report.failures) for (const w of r.where) {
    const [width, theme, mode = 'normal'] = w.split('/');
    seen.set(`${r.piece} ${w}`, { piece: r.piece, width: Number(width), theme, mode });
  }
  return [...seen.values()];
}

const tallyBy = (rows, key) => rows.reduce((t, r) => ({ ...t, [r[key]]: (t[r[key]] || 0) + 1 }), {});
const byPieceThenKind = (a, b) => a.piece.localeCompare(b.piece) || a.kind.localeCompare(b.kind);
const cellKey = (c) => `${c.piece} ${c.width}/${c.theme}${c.mode === 'normal' ? '' : '/' + c.mode}`;

// Fold a re-run of some cells into a full report: the re-run is the truth for those cells only.
export function mergeReport(old, rerunCells, freshRows, date) {
  const rerun = new Set(rerunCells.map(cellKey));
  const kept = old.failures
    .map((r) => ({ ...r, where: r.where.filter((w) => !rerun.has(`${r.piece} ${w}`)) }))
    .filter((r) => r.where.length);
  const rows = [...kept, ...freshRows].sort(byPieceThenKind);
  return { ...old, summary: { ...old.summary, failures: rows.length, byKind: tallyBy(rows, 'kind'), byPiece: tallyBy(rows, 'piece'), rechecked: date }, failures: rows };
}

// Paths added, removed or edited between two { path: content hash } maps.
export function changedSince(before, now) {
  return [...new Set([...Object.keys(before), ...Object.keys(now)])].filter((f) => before[f] !== now[f]);
}

// Throws unless `report` records what it was run against, which only full and release runs write.
export function assertBaseline(report) {
  if (!report?.files || !report.pageNames) throw new Error('--release has no usable baseline in review/qa-pieces.json (missing, or written before it recorded what it tested): do a full run, node scripts/qa-pieces.mjs');
}

// A release run is the baseline with the cells it re-ran replaced; pages it did not reach keep their last result.
export function releaseMerge(baseline, { cells, rows, pageNames, themes, loads, date, since, files }) {
  assertBaseline(baseline);
  const ran = new Set(cells.map((c) => c.piece));
  const unchecked = pageNames.filter((p) => !ran.has(p) && !baseline.pageNames.includes(p));
  if (unchecked.length) throw new Error(`no result for ${unchecked.join(', ')}: do a full run`);
  const current = {
    summary: baseline.summary,
    failures: baseline.failures
      .map((r) => ({ ...r, where: r.where.filter((w) => themes.includes(w.split('/')[1])) }))
      .filter((r) => r.where.length && pageNames.includes(r.piece)),
  };
  const { failures } = mergeReport(current, cells, rows, date);
  const { rechecked, seconds, ...kept } = baseline.summary;
  const summary = { ...kept, date, pages: pageNames.length, loads, themes, failures: failures.length,
    byKind: tallyBy(failures, 'kind'), byPiece: tallyBy(failures, 'piece'), release: { since, rerunPages: ran.size } };
  return { summary, failures, pageNames, files };
}

// Arguments the harness would skip over, which would otherwise widen the run to everything.
export function unknownArgs(argv) {
  const takesValue = ['--piece', '--theme', '--widths', '--jobs', '--out', '--changed'], alone = ['--quick', '--failed', '--release'];
  return argv.filter((a, i) => !takesValue.includes(a) && !alone.includes(a) && !(takesValue.includes(argv[i - 1]) && !a.startsWith('--')));
}
