// Decides which harness cells a QA run needs, without a browser, so the choices are testable.
// A scope maps a page name to 'all' themes or a Set of theme names.

export const QUICK_THEMES = ['paper', 'nocturne', 'riso', 'brutalist'];
export const QUICK_WIDTHS = [1440, 390];

const GALLERY_PAGE = (p) => p.path.startsWith('gallery/');
const kitOf = (p) => p.path.match(/^skills\/([^/]+)\/pieces\//)?.[1];

function add(scope, name, themes) {
  const have = scope.get(name);
  if (have === 'all' || themes === 'all') return scope.set(name, 'all');
  scope.set(name, new Set([...(have || []), ...themes]));
}

// Which pages, in which themes, a set of changed repo-relative files can affect.
export function scopeFromFiles(files, pages) {
  const scope = new Map();
  const every = (themes) => pages.forEach((p) => add(scope, p.name, themes));
  for (const f of files) {
    if (!f.startsWith('plugin/') || /\.md$|(^|\/)test\.mjs$|\.test\.mjs$/.test(f)) continue;
    const rel = f.slice('plugin/'.length);
    const theme = rel.match(/^skills\/foundations\/assets\/themes\/([^/]+)\.css$/)?.[1];
    if (theme) { every([theme]); continue; }
    if (rel.startsWith('skills/foundations/') || rel === 'gallery/demo-chrome.js') { every('all'); continue; }
    if (rel.startsWith('gallery/')) { pages.filter(GALLERY_PAGE).forEach((p) => add(scope, p.name, 'all')); continue; }
    const piece = rel.match(/^skills\/[^/]+\/pieces\/([^/]+)\//)?.[1];
    if (piece) { if (pages.some((p) => p.name === piece)) add(scope, piece, 'all'); continue; }
    const kit = rel.match(/^skills\/([^/]+)\//)?.[1];
    if (kit) pages.filter((p) => kitOf(p) === kit).forEach((p) => add(scope, p.name, 'all'));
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

const cellKey = (c) => `${c.piece} ${c.width}/${c.theme}${c.mode === 'normal' ? '' : '/' + c.mode}`;

// Fold a re-run of some cells into a full report: the re-run is the truth for those cells only.
export function mergeReport(old, rerunCells, freshRows, date) {
  const rerun = new Set(rerunCells.map(cellKey));
  const kept = old.failures
    .map((r) => ({ ...r, where: r.where.filter((w) => !rerun.has(`${r.piece} ${w}`)) }))
    .filter((r) => r.where.length);
  const rows = [...kept, ...freshRows].sort((a, b) => a.piece.localeCompare(b.piece) || a.kind.localeCompare(b.kind));
  const tally = (key) => rows.reduce((t, r) => ({ ...t, [r[key]]: (t[r[key]] || 0) + 1 }), {});
  return { summary: { ...old.summary, failures: rows.length, byKind: tally('kind'), byPiece: tally('piece'), rechecked: date }, failures: rows };
}
