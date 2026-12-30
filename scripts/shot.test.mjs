// Run: node --test scripts/shot.test.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseShot, shoot, frameTimes } from './shot.mjs';

const dir = mkdtempSync(join(tmpdir(), 'atelier-shot-'));
after(() => rmSync(dir, { recursive: true }));
/* a PNG's size is in its header, bytes 16 to 24 */
const size = (file) => { const b = readFileSync(join(dir, file)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const page = (body) => { writeFileSync(join(dir, 'page.html'), `<!doctype html><meta charset="utf-8"><title>t</title><style>body{margin:0}</style>${body}`); return 'page.html'; };

test('the old call still works: a path, a file, a theme, a width and a height', () => {
  const s = parseShot(['plugin/gallery/index.html', 'a.png', 'riso', '390', '700']);
  assert.deepEqual(s.shots, [{ theme: 'riso', width: 390, file: 'a.png' }]);
  assert.equal(s.height, 700);
  assert.equal(s.path, 'plugin/gallery/index.html');
});

test('a piece name stands for its demo page', () => {
  assert.equal(parseShot(['lift-span', 'a.png']).path, 'plugin/skills/structures/pieces/lift-span/demo.html');
  assert.throws(() => parseShot(['no-such-piece', 'a.png']), /no-such-piece/);
});

test('lists of themes and widths make one named file each', () => {
  assert.deepEqual(parseShot(['lift-span', 'out/a.png', 'paper,riso', '1440,390']).shots.map((s) => s.file),
    ['out/a-paper-1440.png', 'out/a-paper-390.png', 'out/a-riso-1440.png', 'out/a-riso-390.png']);
});

test('a misspelt theme, option or number is an error, not a picture of something else', () => {
  assert.throws(() => parseShot(['lift-span', 'a.png', 'papr']), /papr/);
  assert.throws(() => parseShot(['lift-span', 'a.png', 'paper', 'wide']), /width/);
  assert.throws(() => parseShot(['lift-span', 'a.png', '--stripe', '8']), /stripe/);
  assert.throws(() => parseShot(['lift-span', 'a.png', '--strip', '500']), /strip/);
  assert.throws(() => parseShot(['lift-span']), /usage/);
  assert.equal(parseShot(['lift-span', '--time']).shots[0].width, 1440, 'timing needs no file, and the frame limits are set at 1440');
});

test('a shot of one element is that element, and --press comes first', async () => {
  const path = page('<button onclick="box.style.width=\'200px\'">go</button><div id="box" style="width:100px;height:50px;background:teal"></div>');
  await shoot({ path, root: dir, shots: [{ theme: 'paper', width: 400, file: join(dir, 'one.png') }], height: 300, settle_ms: 50, only: '#box' });
  await shoot({ path, root: dir, shots: [{ theme: 'paper', width: 400, file: join(dir, 'two.png') }], height: 300, settle_ms: 50, only: '#box', press: 'button' });
  assert.deepEqual([size('one.png'), size('two.png')], [[100, 50], [200, 50]]);
});

test('a strip is consecutive moments of the page clock, however slow the machine', async () => {
  const path = page(`<div id="box" style="width:120px;height:40px"></div><script>
    window.seen = []; const t0 = performance.now();
    const tick = (t) => { box.textContent = Math.round(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick);</script>`);
  const times = [];
  await shoot({ path, root: dir, shots: [{ theme: 'paper', width: 400, file: join(dir, 'strip.png') }], height: 300, settle_ms: 50, only: '#box', strip: 4, every_ms: 100,
    onFrame: async (p) => times.push(await p.evaluate(() => performance.now())) });
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  assert.deepEqual(gaps, [100, 100, 100]);
  assert.ok(readdirSync(dir).includes('strip.png'));
});

test('frame times: a loop that works for 6 ms is measured as about 6 ms of script', async () => {
  const path = page(`<canvas width="50" height="50"></canvas><script>
    const g = document.querySelector('canvas').getContext('2d');
    const tick = () => { const from = performance.now(); while (performance.now() - from < 6); g.fillRect(0, 0, 50, 50); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);</script>`);
  const t = await frameTimes({ path, root: dir, theme: 'paper', width: 400, height: 300, frames: 30 });
  assert.ok(t.script.mean >= 6 && t.script.mean < 20, `script ${t.script.mean}`);
  assert.ok(t.frame.mean >= t.script.mean, 'the whole frame includes the script');
  assert.equal(t.canvases, 1);
});

test('frame times: a page where nothing moves is an error, not 0 ms', async () => {
  await assert.rejects(frameTimes({ path: page('<p>still</p>'), root: dir, theme: 'paper', width: 400, height: 300, frames: 30, wait_ms: 400 }), /no animation frames/);
});

test('frame times: --only charges one piece, not its neighbour on the same page', async () => {
  const path = page(`<style>div{height:100px}</style><div id="light"><canvas></canvas></div><div id="heavy"><canvas></canvas></div><script>
    for (const [id, ms] of [['light', 1], ['heavy', 12]]) {
      let on = false; const box = document.getElementById(id);
      new IntersectionObserver((e) => { on = e.at(-1).isIntersecting; }).observe(box); // pieces pause offscreen
      const tick = () => { const from = performance.now(); while (on && performance.now() - from < ms); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }</script>`);
  const t = await frameTimes({ path, root: dir, theme: 'paper', width: 400, height: 300, frames: 30, only: '#light' });
  assert.ok(t.script.mean < 8, `script ${t.script.mean}`);
  assert.equal(t.canvases, 1);
});
