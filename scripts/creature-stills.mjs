// Stills, frame strips and frame times for the creatures kit, and before/after sheets of two runs.
//   node scripts/creature-stills.mjs [name ...] --out <dir> [--theme paper,nocturne,riso] [--root <plugin dir>]
//   node scripts/creature-stills.mjs --compare <dirA> <dirB> [--out <dir>]     (default <dirB>/compare)
// Names are piece folders of any kit in KITS (subway-car; creature-trex, or just trex); the default is every creature.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadavg } from 'node:os';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { createServer } from '../plugin/scripts/serve.mjs';
import { cropBox, headBox, meanP95 } from './creature-pixels.mjs';

export const PLUGIN = fileURLToPath(new URL('../plugin', import.meta.url));
const THEMES = ['paper', 'nocturne', 'riso'];
// the strip spans STRIP_s so it shows a motion cycle (models.md), not one frame's jitter
const WIDTH_px = 720, FRAME_s = 1 / 60, MID_s = 1.5, STRIP = 8, STRIP_s = 2.4, WARMUP = 20, TIMED = 180;

export const creatureNames = (root) => readdirSync(join(root, 'skills/creatures/pieces'))
  .filter((d) => d.startsWith('creature-')).sort();

/* the kits whose pieces are models on the creatures runtime */
const KITS = ['creatures', 'vehicles', 'craft', 'scifi'];
export function findModel(root, given) {
  for (const name of [given, `creature-${given}`]) {
    const kit = KITS.find((k) => existsSync(join(root, 'skills', k, 'pieces', name, 'demo.html')));
    if (kit) return { kit, name };
  }
  throw new Error(`no model ${given}`);
}

/* the custom element a piece defines, read from its script: it need not be the folder's name */
export function tagOf(root, given) {
  const { kit, name } = findModel(root, given);
  const tag = readFileSync(join(root, 'skills', kit, 'pieces', name, `${name}.js`), 'utf8').match(/AtelierCreature\.define\(\s*'([a-z0-9-]+)'/)?.[1];
  if (!tag) throw new Error(`${name}.js defines no element`);
  return tag;
}

/* A browser and a server for `root`. `gpu` draws on the real GPU (for times that mean something);
   without it Chromium draws in software, which gives the same pixels from run to run. */
export async function openStudio({ root = PLUGIN, gpu = false } = {}) {
  const server = createServer(root);
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: gpu && process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] });

  /* one creature alone on its demo page, drawn and not running; with `reduced`, its reduced-motion still */
  async function mount(name, theme, { reduced = false } = {}) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    /* only the canvas is captured, so no web font is needed and no run depends on the network */
    await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/skills/${findModel(root, name).kit}/pieces/${name}/demo.html?bare&theme=${theme}`, { waitUntil: 'load' });
    const tag = tagOf(root, name);
    await page.waitForFunction((n) => customElements.get(n), tag, { timeout: 10000 });
    await page.evaluate(([n, width]) => {
      const box = document.createElement('div');
      box.style.width = `${width}px`;
      const el = document.createElement(n);
      el.setAttribute('paused', '');
      box.append(el);
      document.body.replaceChildren(box);
    }, [tag, WIDTH_px]);
    const el = await page.$(tag);
    await page.waitForFunction((e) => e.ready && e.buffer && e.colors, el, { timeout: 30000 });
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    if (errors.length) throw new Error(`${name} in ${theme}: ${errors.join('; ')}`);
    const stage = await el.$('.creature__stage');
    return {
      page, el,
      shot: () => stage.screenshot(),
      /* what the element's own tick does, with a fixed frame time */
      advance: (frames) => el.evaluate((e, [n, dt_s]) => {
        for (let i = 0; i < n; i++) {
          e.burst_s = Math.max(0, e.burst_s - dt_s);
          e.step(dt_s * e.knobs.speed, e.held);
          e.draw();
        }
      }, [frames, FRAME_s]),
      /* press the action button, then stop the clock so only advance() moves it */
      act: () => el.evaluate((e) => { e.act.click(); e.paused = true; }),
      close: () => context.close(),
    };
  }

  return { browser, mount, close: async () => { await browser.close(); server.close(); } };
}

/* rows of labelled pictures, as one PNG; a missing file is shown as missing */
export async function sheet(browser, file, rows, cell_px) {
  const page = await browser.newPage({ viewport: { width: 200, height: 200 } });
  const src = (p) => `data:image/png;base64,${Buffer.isBuffer(p) ? p.toString('base64') : readFileSync(p).toString('base64')}`;
  const cell = ([label, p]) => `<figure>${Buffer.isBuffer(p) || existsSync(p) ? `<img src="${src(p)}">` : '<div>missing</div>'}<figcaption>${label}</figcaption></figure>`;
  await page.setContent(`<!doctype html><style>
    body { margin: 0; width: max-content; background: gray; font: 14px system-ui; }
    main > div { display: flex; width: max-content; gap: 8px; margin: 8px; } figure { margin: 0; flex: none; width: ${cell_px}px; }
    img { width: 100%; display: block; } figcaption { background: white; color: black; padding: 2px 6px; }
  </style><main>${rows.map((r) => `<div>${r.map(cell).join('')}</div>`).join('')}</main>`);
  await page.screenshot({ path: file, fullPage: true });
  await page.close();
}

async function stills(studio, name, themes, out, unmarked) {
  for (const theme of themes) {
    const file = (kind) => join(out, `${name}-${theme}-${kind}.png`);
    const still = await studio.mount(name, theme, { reduced: true });
    writeFileSync(file('still'), await still.shot());
    const box = await (await still.el.$('.creature__stage')).boundingBox();
    const marked = await still.el.evaluate((e) => e.mesh?.marks ? { head: e.headLandmarks(), view: e.view, scale: e.knobs.scale } : null);
    if (!marked) unmarked.add(name);
    const head = cropBox(marked ? headBox(marked.head, marked.view, box.width, box.height, marked.scale) : [0, 0, 1, 1], box.width, box.height);
    await still.page.screenshot({ path: file('face'), clip: { ...head, x: box.x + head.x, y: box.y + head.y } });
    await still.close();

    const live = await studio.mount(name, theme);
    await live.act();
    await live.advance(Math.round(MID_s / FRAME_s));
    writeFileSync(file('mid'), await live.shot());
    const strip = [];
    for (let i = 0; i < STRIP; i++) { if (i) await live.advance(Math.round(STRIP_s / STRIP / FRAME_s)); strip.push([`${(i * STRIP_s / STRIP).toFixed(1)} s`, await live.shot()]); }
    await sheet(studio.browser, file('strip'), [strip.slice(0, STRIP / 2), strip.slice(STRIP / 2)], 360);
    await live.close();
  }
}

/* script time of step() and draw(), one a frame, through the action */
async function timing(studio, name, theme) {
  const live = await studio.mount(name, theme);
  await live.act();
  const ms = await live.el.evaluate((e, [warmup, n, dt_s]) => new Promise((done) => {
    const out = [];
    const tick = () => {
      const from_ms = performance.now();
      e.burst_s = Math.max(0, e.burst_s - dt_s);
      e.step(dt_s * e.knobs.speed, e.held);
      e.draw();
      out.push(performance.now() - from_ms);
      if (out.length < warmup + n) requestAnimationFrame(tick); else done(out.slice(warmup));
    };
    requestAnimationFrame(tick);
  }), [WARMUP, TIMED, FRAME_s]);
  await live.close();
  return meanP95(ms);
}

async function render(names, themes, root, out) {
  mkdirSync(out, { recursive: true });
  const studio = await openStudio({ root, gpu: true });
  const unmarked = new Set(); /* no headLandmarks(), as in a --root copy from before they existed */
  try {
    const probe = await studio.browser.newPage();
    const renderer = await probe.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    });
    await probe.close();
    const load = () => loadavg().map((x) => x.toFixed(2)).join(' ');
    const rows = [`Script time per frame, ${TIMED} frames from the action, ${WIDTH_px} px wide, ${themes[0]}.`,
      `Renderer: ${renderer}. Load average at start: ${load()}.`, '', '| creature | mean ms | p95 ms | load (1 min) |', '|---|---|---|---|'];
    for (const name of names) {
      const t = await timing(studio, name, themes[0]);
      rows.push(`| ${name} | ${t.mean.toFixed(2)} | ${t.p95.toFixed(2)} | ${loadavg()[0].toFixed(2)} |`);
      await stills(studio, name, themes, out, unmarked);
      console.log(rows.at(-1));
    }
    rows.push('', `Load average at end: ${load()}.`, '',
      `Face crops follow each creature's headLandmarks(). Having none, so the whole stage: ${[...unmarked].join(', ') || 'none'}.`);
    writeFileSync(join(out, 'timings.md'), rows.join('\n') + '\n');
  } finally { await studio.close(); }
}

async function compare(names, themes, a, b, out) {
  mkdirSync(out, { recursive: true });
  const found = names.filter((n) => themes.some((t) => existsSync(join(a, `${n}-${t}-still.png`)) || existsSync(join(b, `${n}-${t}-still.png`))));
  if (!found.length) throw new Error(`no stills of ${names.join(', ')} in ${a} or ${b}`);
  const pair = (file, label) => [[`before: ${label}`, join(a, file)], [`after: ${label}`, join(b, file)]];
  const browser = await chromium.launch();
  try {
    for (const name of found) {
      const rows = themes.flatMap((t) => ['still', 'mid', 'face', 'strip'].map((k) => pair(`${name}-${t}-${k}.png`, `${name} ${t} ${k}`)));
      await sheet(browser, join(out, `compare-${name}.png`), rows, 720);
    }
    await sheet(browser, join(out, 'compare-faces.png'), found.map((n) => themes.flatMap((t) => pair(`${n}-${t}-face.png`, `${n} ${t}`))), 240);
  } finally { await browser.close(); }
  console.log(`${found.length} creature sheets and compare-faces.png in ${out}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    out: { type: 'string' }, theme: { type: 'string' }, root: { type: 'string' }, compare: { type: 'boolean' } } });
  const root = resolve(values.root ?? PLUGIN);
  const themes = values.theme?.split(',') ?? THEMES;
  for (const t of themes) if (!existsSync(join(root, `skills/foundations/assets/themes/${t}.css`))) throw new Error(`no theme ${t}`);
  const all = creatureNames(root);
  const pick = (given) => given.length ? given.map((n) => findModel(root, n).name) : all;
  if (values.compare) {
    if (positionals.length !== 2) throw new Error('--compare takes two folders: before, then after');
    const [a, b] = positionals.map((d) => resolve(d));
    const models = [...all, ...KITS.slice(1).flatMap((k) => readdirSync(join(root, 'skills', k, 'pieces')))];
    await compare(models, themes, a, b, resolve(values.out ?? join(b, 'compare')));
  } else {
    if (!values.out) throw new Error('--out <dir> says where the pictures go');
    await render(pick(positionals), themes, root, resolve(values.out));
  }
}
