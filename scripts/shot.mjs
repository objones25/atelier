// Pictures, frame strips and frame times of any piece or page.
//   node scripts/shot.mjs <piece | path from the repo root> <out.png> [themes] [widths] [height] [options]
// Themes and widths are comma lists (default paper, 1280, or 1440 for --time, and 900); more than one picture gets -<theme>-<width> in its name.
//   --only <css>     that element alone, not the whole page
//   --press <css>    click it first
//   --reduced        reduced motion          --forced   forced colours
//   --strip <n>      n consecutive frames in one sheet, on the page's own clock, so a slow machine shows the same ones.
//   --every <ms>     time between them (default 100). CSS animations keep real time and can't be stepped.
//   --time           no picture: print ms per frame at the first theme and width: script, and script plus canvas flush, on the GPU.
//                    Without --only it adds up every piece on the screen
import { mkdirSync, existsSync } from 'node:fs';
import { cpus, loadavg } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { createServer, piecePath } from '../plugin/scripts/serve.mjs';
import { meanP95 } from './creature-pixels.mjs';
import { sheet } from './creature-stills.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const USAGE = 'usage: node scripts/shot.mjs <piece | path> <out.png> [themes] [widths] [height] [--only css] [--press css] [--strip n] [--every ms] [--reduced] [--forced] [--time]';
const STRIP_MAX = 60, WARMUP = 20;

export function parseShot(argv) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: {
    only: { type: 'string' }, press: { type: 'string' }, strip: { type: 'string' }, every: { type: 'string', default: '100' },
    reduced: { type: 'boolean' }, forced: { type: 'boolean' }, time: { type: 'boolean' } } });
  const [page, out, themes = 'paper', widths = values.time ? '1440' : '1280', height = '900'] = positionals;
  if (!page || !(out || values.time)) throw new Error(USAGE);
  const whole = (name, text, most) => {
    const n = Number(text);
    if (!Number.isInteger(n) || n < 1 || n > most) throw new Error(`${name} is a whole number from 1 to ${most}, not "${text}"`);
    return n;
  };
  const cells = themes.split(',').flatMap((theme) => widths.split(',').map((w) => ({ theme, width: whole('width', w, 8000) })));
  for (const { theme } of cells) if (!existsSync(join(ROOT, `plugin/skills/foundations/assets/themes/${theme}.css`))) throw new Error(`no theme "${theme}"`);
  return {
    path: /[./]/.test(page) ? page.replace(/^\//, '') : `plugin${piecePath(join(ROOT, 'plugin'), page)}`,
    shots: cells.map((c) => ({ ...c, file: out && cells.length > 1 ? out.replace(/(\.png)?$/, `-${c.theme}-${c.width}.png`) : out })),
    height: whole('height', height, 8000), only: values.only, press: values.press, reduced: values.reduced, forced: values.forced, time: values.time,
    strip: values.strip && whole('strip', values.strip, STRIP_MAX), every_ms: whole('every', values.every, 60000),
  };
}

async function serve(root, gpu, use) {
  const server = createServer(root);
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  let browser;
  try {
    browser = await chromium.launch({ args: gpu && process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [] });
    return await use(browser, (path, theme) => `http://127.0.0.1:${server.address().port}/${path}${path.includes('?') ? '&' : '?'}theme=${theme}`);
  } finally { await browser?.close(); server.close(); }
}

export async function shoot({ path, root = ROOT, shots, height, only, press, reduced, forced, strip, every_ms, onFrame, settle_ms = 800 }) {
  await serve(root, false, async (browser, url) => {
    for (const { theme, width, file } of shots) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference', forcedColors: forced ? 'active' : 'none' });
      page.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
      page.on('pageerror', (e) => console.log('pageerror:', e.message));
      if (strip) await page.clock.install();
      await page.goto(url(path, theme), { waitUntil: 'networkidle' });
      const at = only && page.locator(only).first();
      await at?.scrollIntoViewIfNeeded();
      await page.waitForTimeout(settle_ms); // entrances settle
      const take = (o) => (at ? at.screenshot(o) : page.screenshot({ fullPage: !strip, ...o }));
      mkdirSync(dirname(file), { recursive: true });
      if (strip) await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
      if (press) await page.locator(press).first().click();
      if (strip) {
        const frames = [];
        for (let i = 0; i < strip; i++) {
          if (i) await page.clock.runFor(every_ms);
          await onFrame?.(page);
          frames.push([`${i * every_ms} ms`, await take()]);
        }
        const rows = [];
        while (frames.length) rows.push(frames.splice(0, 4));
        await sheet(browser, file, rows, 360);
      } else {
        if (press) await page.waitForTimeout(settle_ms);
        await take({ path: file });
      }
      await page.close();
    }
  });
}

/* Everything animating on the screen; with `only`, the rest of the page is hidden, so one piece is charged for. The flush reads one
   pixel of a side canvas: reading the visible canvas would move it to the CPU and slow it down. */
export async function frameTimes({ path, root = ROOT, theme, width, height, only, press, frames = 240, wait_ms = 5000 }) {
  return serve(root, true, async (browser, url) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window), side = document.createElement('canvas').getContext('2d');
      const log = window.shotFrames = new Map();
      window.requestAnimationFrame = (cb) => raf((t) => {
        const from = performance.now();
        try { cb(t); } finally {
          const ran = performance.now();
          for (const c of document.querySelectorAll('canvas')) if (c.width && c.height && c.checkVisibility()) side.drawImage(c, 0, 0, 1, 1);
          side.getImageData(0, 0, 1, 1);
          const was = log.get(t) ?? { script: 0, frame: 0 };
          log.set(t, { script: was.script + ran - from, frame: was.frame + performance.now() - from });
        }
      });
    });
    await page.goto(url(path, theme), { waitUntil: 'networkidle' });
    if (only) await page.locator(only).first().evaluate((el) => {
      for (let at = el; at !== document.body; at = at.parentElement) for (const other of at.parentElement.children) if (other !== at) other.style.setProperty('display', 'none', 'important');
    });
    if (press) await page.locator(press).first().click();
    await page.waitForTimeout(200); // the hidden neighbours notice and pause
    await page.evaluate(() => window.shotFrames.clear());
    const reach = (n, timeout, why) => page.waitForFunction((least) => window.shotFrames.size >= least, n, { timeout, polling: 100 })
      .catch((e) => { throw e.name === 'TimeoutError' ? new Error(why) : e; });
    await reach(1, wait_ms, 'no animation frames: nothing moves on this page, or it needs --press');
    await reach(frames + WARMUP, frames * 100, `fewer than ${frames} frames: the motion stopped, or the machine is too busy to time`);
    const got = (await page.evaluate(() => [...window.shotFrames.values()])).slice(WARMUP);
    const about = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info');
      return { canvases: [...document.querySelectorAll('canvas')].filter((c) => c.checkVisibility()).length, renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'no WebGL2' };
    });
    return { script: meanP95(got.map((f) => f.script)), frame: meanP95(got.map((f) => f.frame)), ...about };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let job;
  try { job = parseShot(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  if (job.time) {
    const { theme, width } = job.shots[0], load = () => loadavg()[0].toFixed(1), before = load();
    const t = await frameTimes({ ...job, theme, width });
    const row = ({ mean, p95 }) => `mean ${mean.toFixed(2)} ms, p95 ${p95.toFixed(2)} ms`;
    console.log(`script       ${row(t.script)}\nwhole frame  ${row(t.frame)}\n${theme}, ${width} wide, ${t.canvases} canvas, ${t.renderer}\nload ${before} before, ${load()} after, on ${cpus().length} cores`);
  } else {
    await shoot(job);
    for (const s of job.shots) console.log(s.file);
  }
}
