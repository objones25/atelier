// Browser check for strip-map and the route-follow it drives. Run from the repo root: node plugin/skills/layouts/pieces/strip-map/test.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const follow = '../../../motion/pieces/route-follow/route-follow';
const bar = '../../../dataviz/pieces/scale-bar/scale-bar';
const styles = ['../../../foundations/assets/tokens.css', `${follow}.css`, `${bar}.css`, 'strip-map.css'];
const scripts = [`${follow}.js`, `${bar}.js`, 'strip-map.js'];

const browser = await chromium.launch();
const errors = [];
const open = async (markup, options = {}) => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, ...options });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.route('http://piece.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><body></body>' }));
  await page.goto('http://piece.test/');
  await page.evaluate((m) => { document.body.innerHTML = m; }, markup);
  for (const s of styles) await page.addStyleTag({ path: file(s) });
  for (const s of scripts) await page.addScriptTag({ path: file(s) });
  return page;
};
const places = '<li data-at="0"><a href="#a">Ash</a></li><li data-at="1" data-kind="branch">To Elm</li><li data-at="2">Oak</li><li data-at="3">Yew</li><li data-at="9" data-kind="ford">River</li><li data-at="20" data-state="skipped">Box</li><li data-at="40">Fir</li>';
const map = `<strip-map unit="mile" now="25" per-strip="20"><ol>${places}</ol></strip-map>`;

// still: under reduced motion the road is covered up to now at once, with the traveller there
let page = await open(map, { reducedMotion: 'reduce' });
const still = () => page.evaluate(() => [...document.querySelectorAll('.strip-map__strip')].map((s) => ({
  here: s.classList.contains('strip-map__strip--here'), at: document.querySelector('strip-map').shown, progress: s.querySelector('route-follow').progress })));
let now = await still();
assert.deepEqual(now.map((s) => s.here), [false, true]);
assert.equal(now[0].progress, 1);
assert.ok(now[1].progress > 0.2 && now[1].progress < 0.3, `5 of 20 miles into strip 2: ${now[1].progress}`);
assert.equal(now[0].at, 25);
// the traveller is at the true height for mile 25
assert.ok(await page.evaluate(() => {
  const strip = document.querySelectorAll('.strip-map__strip')[1];
  const y = Number(strip.querySelector('[data-subject]').getAttribute('transform').match(/ (-?[\d.]+)\)/)[1]);
  const ticks = Object.fromEntries([...strip.querySelectorAll('.strip-map__mile')].map((t) => [t.textContent, Number(t.getAttribute('y')) - 4]));
  return Math.abs(y - ticks['25']) < 1;
}));

// crowded places keep their labels apart
const clashes = () => page.evaluate(() => [...document.querySelectorAll('.strip-map__sheet')].flatMap((sheet) => {
  const boxes = [...sheet.querySelectorAll('.strip-map__label')].map((l) => l.getBoundingClientRect());
  return boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5));
}).length);
assert.equal(await clashes(), 0);
await page.setViewportSize({ width: 390, height: 900 });
await page.waitForTimeout(150);
assert.equal(await clashes(), 0, 'and on a phone');
assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390));

// the list is the text twin, in order, with distance and state in words
const tree = await page.locator('body').ariaSnapshot();
assert.match(tree, /Now at mile.25 of 40\. 63% of the way, between Yew and Fir/, 'a skipped place is not one you are between');
assert.match(tree, /mile.0[\s\S]*Ash[\s\S]*mile.20 Box skipped/);
assert.doesNotMatch(tree, /Strip 1/, 'the drawing is hidden');

// focusing a place in the list lights it on the map
await page.keyboard.press('Tab');
assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Ash');
assert.ok(await page.locator('.strip-map__town.is-lit').count() === 1);

// inside a scaled frame the layout is the same as unscaled
const tops = () => page.evaluate(() => [...document.querySelectorAll('.strip-map__label')].map((l) => l.style.top).join());
const before = await tops();
await page.evaluate(() => { const s = document.querySelector('strip-map'); s.style.transform = 'scale(0.5)'; s.render(); });
assert.equal(await tops(), before);
await page.close();

// with motion, the road draws from the start and stops at now
page = await open(map);
await page.waitForTimeout(150);
const early = await page.evaluate(() => document.querySelector('strip-map').shown);
assert.ok(early > 0 && early < 25, `part way through drawing: ${early}`);
await page.waitForFunction(() => document.querySelector('strip-map').shown === 25, null, { timeout: 5000 });
await page.close();

// route-follow: a timed run can be paused, and is a finished still under reduced motion
const run = '<route-follow duration="20" loop pause-button trail style="width:300px"><svg viewBox="0 0 100 20"><path data-route d="M0 10H100"/><circle data-subject r="2"/></svg></route-follow>';
page = await open(run);
const rf = () => page.evaluate(() => document.querySelector('route-follow').progress);
await page.waitForTimeout(600);
assert.ok(await rf() > 0.01 && await rf() < 0.1, `constant speed: ${await rf()}`);
await page.getByRole('button', { name: 'Pause motion' }).click();
const held = await rf();
await page.waitForTimeout(200);
assert.equal(await rf(), held);
assert.match(await page.locator('body').ariaSnapshot(), /% of the way/);
await page.close();
page = await open(run, { reducedMotion: 'reduce' });
assert.equal(await rf(), 1);
assert.equal(await page.locator('button').count(), 0);
assert.match(await page.locator('circle').getAttribute('transform'), /^translate\(100\.00 10\.00\)/);
// a theme switch must not move a timed run or a data value back to the start
await page.evaluate(() => { const r = document.querySelector('route-follow'); r.removeAttribute('duration'); r.progress = 0.5; r.reset(); });
assert.equal(await rf(), 0.5);
await page.close();

await browser.close();
assert.deepEqual(errors, []);
console.log('strip-map: all checks passed');
