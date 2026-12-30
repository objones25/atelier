// The models that take a value from the page, through what a page does to them: a bad value put right, and being
// turned by mouse and keyboard. Nothing here reads pixels, so nothing is painted: GitHub's machines have no
// graphics card. Run: node --test plugin/skills/creatures/assets/model-states.browser.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const MODELS = [
  { piece: 'craft/pieces/schooner', tag: 'lumber-schooner', name: 'progress', bad: '1.5', good: '0.5' },
  { piece: 'craft/pieces/submarine', tag: 'fleet-submarine', name: 'depth', bad: '200', good: '60' },
  { piece: 'craft/pieces/light-plane', tag: 'light-plane', name: 'flaps', bad: '', good: '10', turns: true },
  { piece: 'craft/pieces/rigid-airship', tag: 'rigid-airship', name: 'filled', bad: '17', good: '4', turns: true },
  { piece: 'vehicles/pieces/excavator', tag: 'crawler-excavator', name: 'progress', bad: '-1', good: '0.5', turns: true },
  { piece: 'vehicles/pieces/ladder-truck', tag: 'ladder-truck', name: 'progress', bad: 'half', good: '0.5', turns: true },
];

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

/* the piece's own demo page, emptied, with an element that builds its mesh and says its line but paints nothing */
async function open(t, { piece, tag }) {
  const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
  t.after(() => page.close());
  await page.route(/^https?:/, (route) => route.abort()); /* webfonts */
  const demo = new URL(`../../${piece}/demo.html`, import.meta.url);
  await page.route(demo.href, (route) => route.fulfill({ contentType: 'text/html', body: readFileSync(demo, 'utf8').replace(/<body[\s\S]*<\/body>/, '<body></body>') }));
  await page.goto(demo.href);
  await page.waitForFunction((tag) => customElements.get(tag), tag);
  await page.evaluate((tag) => {
    customElements.get(tag).prototype.draw = function () { if (this.colors) { this.build(globalThis.atelierCreature.createMesh()); this.say(); } };
  }, tag);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { page, errors };
}
const frames = (page, n) => page.evaluate((n) => new Promise((done) => { const next = () => (n-- ? requestAnimationFrame(next) : done()); next(); }), n);

for (const model of MODELS) {
  const { tag, name, bad, good, turns } = model;

  test(`${tag}: a bad ${name} is reported, and it starts once that is put right`, async (t) => {
    const { page, errors } = await open(t, model);
    await page.evaluate(([tag, name, bad]) => { const el = document.createElement(tag); el.setAttribute(name, bad); document.body.append(el); }, [tag, name, bad]);
    await frames(page, 2);
    assert.ok(errors.length, 'nothing was reported');
    errors.length = 0;
    await page.evaluate(([tag, name, good]) => document.querySelector(tag).setAttribute(name, good), [tag, name, good]);
    await page.waitForFunction((tag) => { const el = document.querySelector(tag); return el.raf && el.caption.textContent; }, tag, { timeout: 5000 });
    await page.evaluate((tag) => { const el = document.querySelector(tag); el.remove(); document.body.append(el); }, tag);
    await page.waitForFunction((tag) => document.querySelector(tag).raf, tag, { timeout: 5000 });
    assert.equal(await page.locator(`${tag} .creature__stage`).count(), 1);
    assert.deepEqual(errors, []);
  });

  test(`${tag}: a bad ${name} while it runs is not reported every frame, and it goes on once that is put right`, async (t) => {
    const { page, errors } = await open(t, model);
    await page.evaluate((tag) => document.body.append(document.createElement(tag)), tag);
    await page.waitForFunction((tag) => document.querySelector(tag).raf, tag, { timeout: 5000 });
    await page.evaluate(([tag, name, bad]) => document.querySelector(tag).setAttribute(name, bad), [tag, name, bad]);
    await frames(page, 20);
    assert.ok(errors.length >= 1 && errors.length <= 3, `${errors.length} reports in 20 frames`);
    errors.length = 0;
    await page.evaluate(([tag, name, good]) => document.querySelector(tag).setAttribute(name, good), [tag, name, good]);
    await page.waitForFunction((tag) => document.querySelector(tag).raf, tag, { timeout: 5000 });
    await frames(page, 3);
    assert.deepEqual(errors, []);
  });

  test(`${tag}: paused part way to a new ${name}, setting the same ${name} again moves nothing`, async (t) => {
    const { page } = await open(t, model);
    await page.evaluate((tag) => document.body.append(document.createElement(tag)), tag);
    await page.waitForFunction((tag) => document.querySelector(tag).raf, tag, { timeout: 5000 });
    await page.evaluate(([tag, name, good]) => document.querySelector(tag).setAttribute(name, good), [tag, name, good]);
    await frames(page, 6);
    const moved = await page.evaluate(([tag, name, good]) => {
      const el = document.querySelector(tag), drawn = () => { const mesh = globalThis.atelierCreature.createMesh(); el.build(mesh); return mesh.v.join(); };
      el.paused = true;
      const before = drawn();
      el.setAttribute(name, good);
      return drawn() !== before;
    }, [tag, name, good]);
    assert.equal(moved, false);
  });

  if (!turns) continue;

  test(`${tag}: turning by mouse and keyboard`, async (t) => {
    const { page } = await open(t, model);
    await page.evaluate((tag) => document.body.append(document.createElement(tag)), tag);
    await page.waitForFunction((tag) => document.querySelector(tag).raf, tag, { timeout: 5000 });
    const box = await page.locator(`${tag} .creature__stage`).boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    const now = () => page.evaluate((tag) => { const el = document.querySelector(tag); return { turn: el.turn, slider: Number(el.slider.value), spent: el.spent, press: !!el.press }; }, tag);

    /* pressed, taken straight down off the picture and let go there */
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, box.y + box.height + 40);
    await page.mouse.up();
    await page.mouse.move(x - 60, y);
    await page.mouse.move(x + 60, y);
    assert.equal((await now()).turn, 0, 'it follows a mouse with no button down');

    /* a plain click has been used up: resting on after it does not start the action */
    await page.mouse.down();
    await page.mouse.up();
    assert.deepEqual(await now(), { turn: 0, slider: 0, spent: true, press: false });
    await page.mouse.move(2, 598);
    assert.equal((await now()).spent, false);

    /* both ends of the slider are the same view, and each key stays at its own end */
    const slider = page.locator(`${tag} input[type=range]`);
    await slider.focus();
    await page.keyboard.press('Home');
    assert.equal((await now()).slider, -180);
    await page.keyboard.press('ArrowRight');
    assert.equal((await now()).slider, -175);
    await page.keyboard.press('End');
    assert.equal((await now()).slider, 180);
  });
}
