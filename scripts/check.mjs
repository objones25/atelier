// Atelier checker. Exits 1 on any failure. Run: npm run check  (add --quick to skip screenshots)
// 1. structure + frontmatter   2. no color literals in pieces   3. reduced-motion branch where pieces animate
// 4. theme contrast (WCAG 2) measured in Chromium   5. every demo loads with zero console errors
import { readFileSync, readdirSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { createServer } from 'node:http';
import { chromium } from 'playwright';
import { buildAtlas } from './atlas-data.mjs';

const ROOT = new URL('../plugin/', import.meta.url).pathname;
const REVIEW = new URL('../review', import.meta.url).pathname;
const SKILLS = join(ROOT, 'skills');
const THEMES = readdirSync(join(ROOT, 'skills/foundations/assets/themes')).map((f) => f.replace(/\.css$/, ''));
const quick = process.argv.includes('--quick');
const failures = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);
const dirs = (p) => existsSync(p) ? readdirSync(p).filter((d) => statSync(join(p, d)).isDirectory()) : [];

// ---------- 1-3 static ----------
const pieces = [];
const kits = dirs(SKILLS).filter((k) => k !== 'atelier'); // the router has no pieces
for (const kit of dirs(SKILLS)) {
  const skillMd = join(SKILLS, kit, 'SKILL.md');
  if (!existsSync(skillMd)) { fail(kit, 'missing SKILL.md'); continue; }
  const fm = readFileSync(skillMd, 'utf8').match(/^---\n([\s\S]*?)\n---/);
  const name = fm?.[1].match(/^name:\s*(.+)$/m)?.[1].trim();
  const desc = fm?.[1].match(/^description:\s*(.+)$/m)?.[1].trim();
  if (name !== kit) fail(kit, `frontmatter name "${name}" must equal folder name`);
  if (!desc || desc.length > 1024) fail(kit, 'description missing or over 1024 chars');
  for (const p of dirs(join(SKILLS, kit, 'pieces'))) {
    const dir = join(SKILLS, kit, 'pieces', p);
    pieces.push({ kit, name: p, dir });
    const files = readdirSync(dir);
    if (!files.includes('demo.html')) fail(p, 'missing demo.html');
    const readme = files.includes('README.md') ? readFileSync(join(dir, 'README.md'), 'utf8') : '';
    if (!readme) fail(p, 'missing README.md');
    else if (!/```html\n[\s\S]+?```/.test(readme)) fail(p, 'README has no ```html snippet');
    const code = files.filter((f) => ['.css', '.js'].includes(extname(f)) && !/\.v\d+\./.test(f));
    if (!code.length) fail(p, 'no .css or .js piece file');
    let animates = false, reduced = false;
    for (const f of code) {
      const src = readFileSync(join(dir, f), 'utf8');
      const bare = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
      const lit = bare.match(/#[0-9a-fA-F]{3,8}\b(?![-\w])|\brgba?\(\s*\d|\bhsla?\(\s*\d|\bokl(?:ch|ab)\(\s*[\d.]/);
      // '#id' selectors in JS look like hex only when 3-8 hex chars; flag anyway, rename the id if it trips
      if (lit) fail(`${p}/${f}`, `color literal "${lit[0]}" (use tokens)`);
      if (/@keyframes|transition\s*:|animation\s*:|requestAnimationFrame|startViewTransition|animate\(/.test(bare)) animates = true;
      if (/prefers-reduced-motion|reducedMotion\(\)/.test(src)) reduced = true;
    }
    if (animates && !reduced) fail(p, 'animates but has no prefers-reduced-motion branch');
  }
}

// every piece has a row in its kit's table (named in the first cell, or by its own path) and a topic on the atlas
for (const p of pieces) {
  const named = new RegExp(`^\\|[^|]*(?<![\\w-])${p.name}(?![\\w-])|^\\|.*pieces/${p.name}/`, 'm');
  if (!named.test(readFileSync(join(SKILLS, p.kit, 'SKILL.md'), 'utf8'))) fail(p.name, `no row in ${p.kit}/SKILL.md`);
}
for (const w of buildAtlas(ROOT).warnings) if (w.includes('no topic')) fail('atlas', w);

// ---------- 1b every theme sets each token whose default is built from var() ----------
// (a var() inside a custom property resolves where it is declared, so a nested theme would inherit the outer theme's value)
const TOK = readFileSync(join(SKILLS, 'foundations/assets/tokens.css'), 'utf8');
const derived = [...TOK.matchAll(/(--[\w-]+):\s*[^;]*var\(/g)].map((m) => m[1]);
for (const t of THEMES) {
  const css = readFileSync(join(SKILLS, `foundations/assets/themes/${t}.css`), 'utf8');
  for (const name of derived) if (!new RegExp(`${name}\\s*:`).test(css)) fail(`theme ${t}`, `does not set ${name} (its default uses var(), so it must be set per theme)`);
}

// ---------- server ----------
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const path = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!path.startsWith(ROOT) || !existsSync(path) || statSync(path).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
  res.end(readFileSync(path));
}).listen(0);
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();

// ---------- 4 contrast ----------
const PAIRS = [
  ['--ink', '--bg', 4.5], ['--ink-2', '--bg', 4.5], ['--ink-3', '--bg', 4.5],
  ['--ink', '--surface', 4.5], ['--ink-2', '--surface', 4.5], ['--ink-3', '--surface', 4.5],
  ['--ink', '--surface-2', 4.5], ['--ink-2', '--surface-2', 4.5],
  ['--accent-ink', '--accent', 4.5], ['--ink', '--accent-soft', 4.5],
  ['--accent', '--bg', 3], ['--line-strong', '--bg', 3], ['--focus', '--bg', 3],
  ['--good', '--bg', 3], ['--warn', '--bg', 3], ['--bad', '--bg', 3],
  ...[1, 2, 3, 4, 5, 6].map((i) => [`--viz-${i}`, '--bg', 3]), ['--viz-seq-hi', '--bg', 3],
];
const contrastPage = await browser.newPage();
await contrastPage.setContent(`<link rel="stylesheet" href="${base}/skills/foundations/assets/tokens.css">` +
  THEMES.map((t) => `<link rel="stylesheet" href="${base}/skills/foundations/assets/themes/${t}.css">`).join('') +
  THEMES.map((t) => `<div data-theme="${t}" id="t-${t}"></div>`).join(''));
await contrastPage.waitForLoadState('load');
const contrast = await contrastPage.evaluate(({ THEMES, PAIRS }) => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
  const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const out = {};
  for (const t of THEMES) {
    const cs = getComputedStyle(document.getElementById(`t-${t}`));
    out[t] = PAIRS.map(([fg, bg, min]) => {
      const a = lum(rgb(cs.getPropertyValue(fg).trim())), b = lum(rgb(cs.getPropertyValue(bg).trim()));
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return { fg, bg, min, ratio: Math.round(ratio * 100) / 100 };
    });
  }
  return out;
}, { THEMES, PAIRS });
for (const [t, rows] of Object.entries(contrast)) {
  const bad = rows.filter((r) => r.ratio < r.min);
  bad.forEach((r) => fail(`theme ${t}`, `${r.fg} on ${r.bg} = ${r.ratio}:1 (needs ${r.min})`));
  console.log(`contrast ${t.padEnd(10)} ${bad.length ? 'FAIL' : 'ok  '}  ink/bg ${rows[0].ratio}  ink-3/bg ${rows[2].ratio}  accent-ink/accent ${rows[8].ratio}  min ${Math.min(...rows.map((r) => r.ratio / r.min)).toFixed(2)}x`);
}

// ---------- 4b reduced motion beats every theme's own durations ----------
{
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const pg = await ctx.newPage();
  await pg.setContent(`<link rel="stylesheet" href="${base}/skills/foundations/assets/tokens.css">` +
    THEMES.map((t) => `<link rel="stylesheet" href="${base}/skills/foundations/assets/themes/${t}.css">`).join('') +
    THEMES.map((t) => `<div data-theme="${t}" id="t-${t}"></div>`).join(''));
  await pg.waitForLoadState('load');
  const durs = await pg.evaluate((THEMES) => Object.fromEntries(THEMES.map((t) => [t, ['--dur-1', '--dur-2', '--dur-3', '--dur-4'].map((d) => getComputedStyle(document.getElementById(`t-${t}`)).getPropertyValue(d).trim())])), THEMES);
  for (const [t, v] of Object.entries(durs)) if (v.some((x) => x !== '0ms')) fail(`theme ${t}`, `under reduced motion --dur-* are ${v.join(' ')} (must all be 0ms)`);
  await ctx.close();
}

// ---------- 5 demos ----------
const JOBS = 2; // pages open at once: at one the library outgrew CI's 20 minutes, at four its heaviest page took over a minute to load there
const shots = join(REVIEW, 'screens');
mkdirSync(shots, { recursive: true });
const pages = [{ name: 'gallery', url: '/gallery/index.html' }, ...pieces.map((p) => ({ name: p.name, url: '/' + relative(ROOT, join(p.dir, 'demo.html')) }))];
for (const motion of ['no-preference', 'reduce']) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: motion });
  const loads = pages.filter((pg) => existsSync(join(ROOT, pg.url))).flatMap((pg) => (motion === 'reduce' ? ['paper'] : ['paper', 'phosphor']).map((theme) => ({ pg, theme })));
  let next = 0;
  const worker = async () => {
    while (next < loads.length) {
      const { pg, theme } = loads[next++];
      const page = await ctx.newPage();
      const errors = [];
      page.on('console', (m) => m.type() === 'error' && !/fonts\.g(oogleapis|static)/.test(m.text()) && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${base}${pg.url}?theme=${theme}&bare`, { waitUntil: 'load', timeout: 60000 }).catch((e) => errors.push(e.message));
      await page.waitForTimeout(motion === 'reduce' ? 300 : 600);
      // a checkbox, radio or range left to the browser stays blue in every theme
      if (theme === 'paper' && motion === 'no-preference' && pg.name !== 'gallery') {
        const blue = await page.evaluate(() => [...document.querySelectorAll('input[type=checkbox], input[type=radio], input[type=range], progress')]
          .filter((e) => { const s = getComputedStyle(e); return s.accentColor === 'auto' && s.appearance !== 'none' && s.opacity !== '0' && e.getBoundingClientRect().width > 2; }).length);
        if (blue) fail(pg.name, `${blue} form control(s) without accent-color: var(--accent)`);
      }
      errors.forEach((e) => fail(`${pg.name} [${theme}, ${motion}]`, e.slice(0, 200)));
      /* without a graphics card a heavy page (the gallery draws for over 4 seconds) holds the browser, and Chromium then
         refuses to capture the page beside it: that one error is worth waiting out, any other is not */
      for (let tries = 1; !quick; tries++) {
        const error = await page.screenshot({ path: join(shots, `${pg.name}--${theme}${motion === 'reduce' ? '--reduced' : ''}.png`) }).then(() => null, (e) => e);
        if (!error) break;
        if (tries === 20 || !error.message.includes('Unable to capture screenshot')) throw new Error(`screenshot of ${pg.name} [${theme}, ${motion}], try ${tries}: ${error.message}`);
        console.log(`screenshot of ${pg.name} [${theme}, ${motion}] refused, try ${tries}`);
        await page.waitForTimeout(500);
      }
      await page.close();
    }
  };
  await Promise.all(Array.from({ length: JOBS }, worker));
  await ctx.close();
}
await browser.close();
server.close();

console.log(`\n${pieces.length} pieces in ${kits.length} kits, ${THEMES.length} themes`);
if (failures.length) { console.log(`\n${failures.length} failure(s):\n` + failures.map((f) => '  - ' + f).join('\n')); process.exit(1); }
console.log('all checks passed');
