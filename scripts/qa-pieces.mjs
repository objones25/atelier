// Layout-integrity check: every piece demo, every width, all themes, after seeded interaction.
// Run: node scripts/qa-pieces.mjs [--piece name,name] [--theme t,t] [--widths 1024,390] [--jobs 8] [--out dir]
//      [--quick]          4 contrasting themes at 1440 and 390 only (combine with --piece or --changed)
//      [--changed [ref]]  only the pages, and themes, that files changed since ref (default HEAD, plus untracked) can reach,
//                         including pages that use those files
//      [--failed]         re-run only the cells that failed in review/qa-pieces.json and merge the result into it
//      [--release]        with --changed <last release tag>: a release run. Runs what changed since the tag, or since the
//                         report in review/qa-pieces.json was made, keeps that report's results for every other page,
//                         and writes it and the shipped summary. Needs a report from a full or release run.
// A full run covers widths 1440, 1280, 1180, 1024 and 390, the in-between ones 720 or 800 tall
// (panels have collided there while both ends passed). It takes over half an hour in software rendering;
// on macOS the GPU is used.
// Writes review/qa-pieces.{md,json} and, on a full, --failed or --release run, plugin/gallery/qa-summary.json; screenshots of failures go to --out. Exits 1 on any failure.
//
// Intended exceptions are marked in the page, each with a comment at the mark saying why:
//   data-qa-overlap  text inside may sit on other text
//   data-qa-clip     text inside may be cut off (marquees, scrubbed windows)
//   data-qa-overflow content may stick out of this box
import { readFileSync, readdirSync, existsSync, statSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { tmpdir, cpus } from 'node:os';
import { chromium } from 'playwright';
import { inspectLoaded } from './qa-inspect.mjs';
import { execFileSync } from 'node:child_process';
import { unknownArgs, scopeFromFiles, referencesIn, changedSince, assertBaseline, releaseMerge, failedCells, mergeReport, QUICK_THEMES, QUICK_WIDTHS } from './qa-plan.mjs';

const ROOT = new URL('../plugin/', import.meta.url).pathname;
const REVIEW = new URL('../review', import.meta.url).pathname;
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const THEMES = readdirSync(join(ROOT, 'skills/foundations/assets/themes')).map((f) => f.replace(/\.css$/, '')).sort();
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const flag = (name) => process.argv.includes(`--${name}`);
const unknown = unknownArgs(process.argv.slice(2));
if (unknown.length) throw new Error(`unknown argument ${unknown.join(', ')}`);
const QUICK = flag('quick'), CHANGED = flag('changed'), FAILED = flag('failed'), RELEASE = flag('release');
// each run gets its own folder, so parallel runs don't overwrite each other's reports; fonts are shared
const CACHE = join(tmpdir(), 'atelier-qa');
const OUT = arg('out', join(CACHE, `run-${process.pid}`));
const FONTS = join(CACHE, 'fonts');
const WIDTHS = { 1440: 900, 1280: 800, 1180: 720, 1024: 720, 390: 844 }; // width: height
const widths = arg('widths')?.split(',').map(Number) ?? (QUICK ? QUICK_WIDTHS : Object.keys(WIDTHS).map(Number));
if (widths.some((w) => !Number.isInteger(w) || w <= 0)) throw new Error(`bad --widths ${arg('widths')}`);
const themes = arg('theme') ? THEMES.filter((t) => arg('theme').split(',').includes(t)) : QUICK ? THEMES.filter((t) => QUICK_THEMES.includes(t)) : THEMES;
const JOBS = Number(arg('jobs', Math.min(8, cpus().length)));
const ROUNDS = 3, ACTIONS_MAX = 8, TABS = 8;
mkdirSync(join(OUT, 'shots'), { recursive: true });
mkdirSync(FONTS, { recursive: true });

const dirs = (p) => existsSync(p) ? readdirSync(p).filter((d) => statSync(join(p, d)).isDirectory()) : [];
const allPages = [{ name: 'gallery', path: 'gallery/index.html' },
  { name: 'atlas', path: 'gallery/atlas.html' }, { name: 'atlas-item', path: 'gallery/atlas.html#item/step-form' }, { name: 'atlas-kit', path: 'gallery/atlas.html#kit/components' }, { name: 'atlas-token', path: 'gallery/atlas.html#token/--ink' }];
for (const kit of dirs(join(ROOT, 'skills'))) for (const p of dirs(join(ROOT, 'skills', kit, 'pieces'))) {
  const demo = join(ROOT, 'skills', kit, 'pieces', p, 'demo.html');
  if (existsSync(demo)) allPages.push({ name: p, path: relative(ROOT, demo) });
}
if (FAILED && (CHANGED || arg('piece'))) throw new Error('--failed re-runs exactly the failed cells; it does not combine with --piece or --changed');
const REPO = new URL('..', import.meta.url).pathname;
const git = (...a) => execFileSync('git', a, { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean);
const after = process.argv[process.argv.indexOf('--changed') + 1];
const ref = CHANGED && after && !after.startsWith('--') ? after : 'HEAD';
if (RELEASE && (ref === 'HEAD' || FAILED || QUICK || arg('piece') || arg('theme') || arg('widths'))) throw new Error('--release goes with --changed <last release tag> and none of --failed, --quick, --piece, --theme or --widths');
/* what a report was run against: every plugin file that git would ship, by content */
const hashFiles = () => Object.fromEntries(git('ls-files', '--cached', '--others', '--exclude-standard', 'plugin')
  .filter((f) => existsSync(join(REPO, f))).map((f) => [f, createHash('sha1').update(readFileSync(join(REPO, f))).digest('hex')]));
const files = hashFiles(); /* before the run, so an edit made during it counts as a change next time */
const reportFile = join(REVIEW, 'qa-pieces.json');
const baseline = RELEASE ? (existsSync(reportFile) ? JSON.parse(readFileSync(reportFile, 'utf8')) : null) : null;
if (RELEASE) assertBaseline(baseline);
function changedFiles() {
  try { git('rev-parse', '--verify', ref); } catch { throw new Error(`--changed: no commit ${ref} to compare with; use --piece or a full run`); }
  return [...git('diff', '--name-only', ref), ...git('ls-files', '--others', '--exclude-standard'), ...(RELEASE ? changedSince(baseline.files, files) : [])];
}
function scopeOfChanges() {
  const changed = changedFiles();
  const known = new Set([...Object.keys(files), ...changed]); /* a deleted file is still named by its users */
  const refs = new Map(Object.keys(files).filter((f) => /\.(html|css|m?js)$/.test(f))
    .map((f) => [f, referencesIn(f, readFileSync(join(REPO, f), 'utf8'), known)]));
  return scopeFromFiles(changed, allPages, refs);
}
const scope = CHANGED ? scopeOfChanges() : null;
const lastReport = FAILED ? JSON.parse(readFileSync(join(REVIEW, 'qa-pieces.json'), 'utf8')) : null;
const cells = FAILED ? failedCells(lastReport) : null;
const only = arg('piece')?.split(',') ?? (scope ? [...scope.keys()] : cells ? [...new Set(cells.map((c) => c.piece))] : undefined);
const pages = only ? allPages.filter((p) => only.includes(p.name)) : allPages;
if (FAILED && !cells.length) { console.log('review/qa-pieces.json has no failures to re-run'); process.exit(0); }
if (CHANGED && !RELEASE && !pages.length) { console.log('no changed file reaches a page; nothing to run'); process.exit(0); }
if (!RELEASE && !pages.length) throw new Error(`no piece matches --piece ${arg('piece')}`);

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const p = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (p === join(ROOT, 'favicon.ico')) { res.writeHead(204); return res.end(); }
  if (!p.startsWith(ROOT) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}).listen(0);
const base = `http://localhost:${server.address().port}`;

// Google Fonts are fetched once and kept on disk, so runs are fast and do not flake on the network.
const fontCache = new Map();
function fontResponse(route, attempt = 1) {
  const url = route.request().url();
  if (!fontCache.has(url)) fontCache.set(url, (async () => {
    const file = join(FONTS, createHash('sha1').update(url).digest('hex'));
    const type = url.includes('googleapis') ? 'text/css' : 'font/woff2';
    if (existsSync(file)) return { body: readFileSync(file), contentType: type, headers: { 'access-control-allow-origin': '*' } };
    /* not route.fetch: that belongs to the page that asked first, and if it closes mid-download
       every later page waits forever on the cached promise */
    const r = await fetch(url, { headers: { 'user-agent': route.request().headers()['user-agent'] }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`font request ${r.status} ${url}`);
    const body = Buffer.from(await r.arrayBuffer());
    writeFileSync(`${file}.${process.pid}`, body);
    renameSync(`${file}.${process.pid}`, file); /* a parallel run never reads half a font */
    return { body, contentType: type, headers: { 'access-control-allow-origin': '*' } };
  })());
  return fontCache.get(url).then((r) => route.fulfill(r), () => {
    fontCache.delete(url);
    if (attempt < 3) return fontResponse(route, attempt + 1);
    return route.abort();
  });
}

/* one round of use: seeded, so a failure replays */
function interact({ seed, max }) {
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647);
  const els = [];
  const collect = (root) => {
    els.push(...root.querySelectorAll('button, [role=button], [role=tab], [role=switch], [role=option], [role=menuitem], summary, input:not([type=file]), select, textarea, a[href^="#"], [tabindex="0"]'));
    for (const el of root.querySelectorAll('*')) if (el.shadowRoot) collect(el.shadowRoot);
  };
  collect(document);
  for (let i = els.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [els[i], els[j]] = [els[j], els[i]]; }
  const words = ['deploy', 'Quarterly capacity review for eu-central', 'a', 'Ada Lovelace', '42', 'zzzz no such thing', ''];
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  for (const el of els.slice(0, max)) {
    if (!el.isConnected || el.disabled) continue;
    el.focus?.();
    if (/^(INPUT|TEXTAREA)$/.test(el.tagName)) el.dataset.qaTyped = '1';
    if (el.tagName === 'SELECT') { el.selectedIndex = Math.floor(rnd() * el.options.length); fire(el, 'input'); fire(el, 'change'); }
    else if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|email|url|tel|password)$/.test(el.type))) { el.value = pick(words); fire(el, 'input'); fire(el, 'change'); }
    else if (el.tagName === 'INPUT' && /^(range|number)$/.test(el.type)) { const lo = Number(el.min || 0), hi = Number(el.max || 100); el.value = String(lo + rnd() * (hi - lo)); fire(el, 'input'); fire(el, 'change'); }
    else {
      const at = el.getBoundingClientRect();
      const init = { bubbles: true, composed: true, clientX: at.x + at.width / 2, clientY: at.y + at.height / 2, button: 0, pointerId: 1, isPrimary: true };
      el.dispatchEvent(new PointerEvent('pointerdown', init));
      el.dispatchEvent(new PointerEvent('pointerup', init));
      el.click?.();
    }
  }
}
const settle = () => new Promise((done) => {
  /* jump finite animations to their end so a half-rolled digit is not reported */
  const finish = () => { for (const a of document.getAnimations()) { if (a.effect?.getTiming().iterations !== Infinity) { try { a.finish(); } catch { /* scroll timelines cannot finish */ } } } };
  setTimeout(() => { finish(); requestAnimationFrame(() => requestAnimationFrame(async () => { finish(); await document.fonts.ready; requestAnimationFrame(() => done()); })); }, 120);
});

const hash = (s) => createHash('sha1').update(s).digest().readUInt32BE(0);
const failures = new Map();
let shots = 0;

async function run(browser, job) {
  const { page: target, width, theme, mode } = job;
  const context = await browser.newContext({
    viewport: { width, height: WIDTHS[width] ?? 900 },
    reducedMotion: mode === 'reduced-motion' ? 'reduce' : 'no-preference',
    forcedColors: mode === 'forced-colors' ? 'active' : 'none',
    colorScheme: mode === 'forced-colors' ? 'dark' : 'light',
  });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, fontResponse);
  const page = await context.newPage();
  const found = [];
  let round = 'load';
  const note = (kind, at, detail) => found.push({ kind, at, detail, round });
  page.on('console', (m) => m.type() === 'error' && note('console', 'console', m.text().slice(0, 200)));
  page.on('pageerror', (e) => note('exception', 'script', e.message.slice(0, 200)));
  page.on('requestfailed', (r) => r.failure()?.errorText !== 'net::ERR_ABORTED' && note('request', r.url().replace(base, ''), r.failure()?.errorText));
  page.on('response', (r) => r.status() >= 400 && note('request', r.url().replace(base, ''), String(r.status())));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  const check = async () => {
    await page.evaluate(settle);
    for (const f of await inspectLoaded(page)) found.push({ ...f, round });
  };
  try {
    const [file, route] = target.path.split('#');
    await page.goto(`${base}/${file}?bare&theme=${theme}${route ? `#${route}` : ''}`, { waitUntil: 'load', timeout: 20000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await check();
    for (let i = 1; i <= ROUNDS; i++) {
      round = `round ${i}`;
      await page.evaluate(interact, { seed: hash(`${target.name}:${i}`), max: ACTIONS_MAX });
      if (i === 2) { await page.keyboard.press('Control+k'); await page.keyboard.type('de'); }
      for (let t = 0; t < TABS; t++) await page.keyboard.press('Tab');
      for (const input of await page.locator('input[type=file]').all()) await input.setInputFiles({ name: 'quarterly-capacity-review-eu-central-final-v3.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2\n') });
      await check();
      if (i < ROUNDS) await page.keyboard.press('Escape');
    }
    round = 'final';
    await page.addScriptTag({ content: AXE });
    /* a mark still fading in has no settled contrast yet */
    await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important; }' });
    const axe = await page.evaluate((forced) => window.axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      /* in forced colors the system palette replaces ours, so axe's contrast maths measures nothing we control */
      rules: forced ? { 'color-contrast': { enabled: false } } : {},
    }), mode === 'forced-colors');
    for (const v of axe.violations) for (const n of v.nodes.slice(0, 5)) note('axe', n.target.join(' '), `${v.id} (${v.impact}): ${n.failureSummary.split('\n').slice(1, 2).join('').trim()}`);
  } catch (e) {
    note('harness', 'page', e.message.split('\n')[0]);
  }
  if (found.length) {
    const shot = join(OUT, 'shots', `${target.name}--${theme}--${width}--${mode}.png`);
    await page.screenshot({ path: shot, fullPage: true }).then(() => shots++, () => {});
    for (const f of found) {
      const key = `${target.name}|${f.kind}|${f.at}|${f.kind === 'axe' ? f.detail.split(' ')[0] : ''}`;
      const hit = failures.get(key) || failures.set(key, { piece: target.name, path: target.path, kind: f.kind, at: f.at, detail: f.detail, screenshot: shot, round: f.round, where: new Set() }).get(key);
      hit.where.add(`${width}/${theme}${mode === 'normal' ? '' : '/' + mode}`);
    }
  }
  await context.close();
}

function matrix(list, reachOf) {
  const out = [];
  for (const page of list) {
    const reach = reachOf?.get(page.name);
    const pageThemes = reach && reach !== 'all' ? themes.filter((t) => reach.has(t)) : themes;
    if (!pageThemes.length) continue;
    for (const width of widths) {
      for (const theme of pageThemes) out.push({ page, width, theme, mode: 'normal' });
      for (const mode of ['reduced-motion', 'forced-colors']) out.push({ page, width, theme: pageThemes[0] === 'almanac' && pageThemes.includes('paper') ? 'paper' : pageThemes[0], mode });
    }
  }
  return out;
}
const jobs = cells ? cells.map((c) => ({ page: pages.find((p) => p.name === c.piece), width: c.width, theme: c.theme, mode: c.mode })) : matrix(pages, scope);

const started = Date.now();
// the creature and atlas pages draw with WebGL, which headless Chromium otherwise runs in software
const browser = await chromium.launch({ args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] });
let next = 0;
await Promise.all(Array.from({ length: JOBS }, async () => { while (next < jobs.length) await run(browser, jobs[next++]); }));
await browser.close();
server.close();
const seconds = Math.round((Date.now() - started) / 1000);

const rows = [...failures.values()].map((f) => ({ ...f, where: [...f.where].sort() })).sort((a, b) => a.piece.localeCompare(b.piece) || a.kind.localeCompare(b.kind));
const tally = (key) => rows.reduce((t, r) => ({ ...t, [r[key]]: (t[r[key]] || 0) + 1 }), {});
let summary = { date: new Date().toISOString().slice(0, 10), pages: pages.length, loads: jobs.length, themes, widths, seconds, failures: rows.length, byKind: tally('kind'), byPiece: tally('piece') };
const partial = !FAILED && !RELEASE && (only || arg('theme') || arg('widths') || QUICK);
// what a later --release run needs beside the results
let record = { pageNames: allPages.map((p) => p.name), files };
// a --failed or --release run is folded into the last report, so it updates the shipped summary too
if (FAILED || RELEASE) {
  const merged = FAILED ? mergeReport(lastReport, cells, rows, summary.date) : releaseMerge(baseline, {
    cells: jobs.map((j) => ({ piece: j.page.name, width: j.width, theme: j.theme, mode: j.mode })), rows,
    pageNames: record.pageNames, themes, loads: matrix(allPages).length, date: summary.date, since: ref, files,
  });
  summary = merged.summary;
  record = { pageNames: merged.pageNames, files: merged.files };
  rows.splice(0, rows.length, ...merged.failures);
}
const reportDir = partial ? OUT : REVIEW;
mkdirSync(reportDir, { recursive: true });
writeFileSync(join(reportDir, 'qa-pieces.json'), JSON.stringify({ summary, failures: rows, ...record }, null, 2));
// the gallery ships in the plugin, so it reads counts from inside it: no paths, no screenshots
if (!partial) writeFileSync(join(ROOT, 'gallery', 'qa-summary.json'), `${JSON.stringify({ date: summary.date, pages: summary.pages, themes: summary.themes, loads: summary.loads, failures: summary.failures, byKind: summary.byKind, release: summary.release }, null, 2)}\n`);
const table = (t) => Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, n]) => `| ${k} | ${n} |`).join('\n');
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
writeFileSync(join(reportDir, 'qa-pieces.md'), [
  '# Piece layout-integrity report', '',
  `\`node scripts/qa-pieces.mjs\`: ${pages.length} pages${RELEASE ? ` re-run for changes since ${ref}, ${summary.pages - pages.length} carried over,` : ','} ${jobs.length} loads (widths ${widths.join(', ')}; ${themes.length} themes; plus reduced-motion and forced-colors), ${ROUNDS} rounds of seeded interaction each, ${seconds} s.`,
  'Each theme fixes its own colour scheme, so there is no separate light/dark pass.', '',
  rows.length ? `${rows.length} distinct failures.` : 'No failures.', '',
  ...(rows.length ? ['| Kind | Count |', '|---|---|', table(summary.byKind), '', '| Piece | Count |', '|---|---|', table(summary.byPiece), '',
    '| Piece | Kind | Where in the page | Detail | Seen in | Screenshot |', '|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.piece} | ${r.kind} | ${cell(r.at)} | ${cell(r.detail)} | ${r.where.length}: ${r.where.slice(0, 3).join(', ')} | ${r.screenshot} |`)] : []),
  '',
].join('\n'));
console.log(`${jobs.length} loads in ${seconds}s, ${shots} screenshots`);
console.log('by kind', summary.byKind, '\nby piece', summary.byPiece);
console.log(`report: ${join(reportDir, 'qa-pieces.md')}`);
process.exit(rows.length ? 1 : 0);
