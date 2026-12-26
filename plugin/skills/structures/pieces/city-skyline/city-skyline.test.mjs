// Run: node --test plugin/skills/structures/pieces/city-skyline/city-skyline.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open } from '../../assets/page.mjs';
await import('../../assets/facade.js');
await import('./city-skyline.js');
const { sun, shadowRatio, offShare, lit, sampleHeight, city, describe } = globalThis.citySkyline;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} is not ${b} +/- ${tol}`);
const JUNE = 172, DEC = 355, CHICAGO = 41.88;

test('NOAA equations at 41.88 N: noon and 16:00 solar on the solstices', () => {
  near(sun(JUNE, 12, CHICAGO).elevation, 71.6, 0.1);
  near(sun(JUNE, 16, CHICAGO).elevation, 37.4, 0.1);
  near(sun(DEC, 12, CHICAGO).elevation, 24.7, 0.1);
  near(sun(DEC, 16, CHICAGO).elevation, 4.4, 0.1);
});

test('NOAA azimuth: east of south in the morning, south at noon, west after; equation of time in minutes', () => {
  near(sun(JUNE, 12, CHICAGO).azimuth, 180, 0.5);
  assert.ok(sun(JUNE, 9, CHICAGO).azimuth < 180 && sun(JUNE, 9, CHICAGO).azimuth > 60);
  assert.ok(sun(JUNE, 17, CHICAGO).azimuth > 250);
  near(sun(307, 12, 0).eqtime_min, 16.4, 0.3, 'early November');
  near(sun(43, 12, 0).eqtime_min, -14.6, 0.5, 'mid February');
});

test('shadow is height over tan(elevation), drawn no longer than 4 times', () => {
  near(shadowRatio(71.6), 0.33, 0.01);
  near(shadowRatio(24.7), 2.17, 0.01);
  assert.equal(shadowRatio(4.4), 4);
  assert.equal(shadowRatio(-10), 0);
});

test('turn-off curve, Dobler et al. figure 8: off by 22:00 10%, 23:00 37%, 00:00 65%, 01:00 83%, 02:00 91%, 05:00 all', () => {
  for (const [h, share] of [[21.5, 0], [22, 0.1], [23, 0.37], [0, 0.65], [1, 0.83], [2, 0.91], [5, 1], [20, 0]]) near(offShare(h), share, 1e-9, `${h}h`);
  near(offShare(22.5), 0.235, 1e-9);
});

const homes = Array.from({ length: 6000 }, (_, i) => ({ kind: 'home', building: i % 30, floor: Math.floor(i / 300), bay: i % 10, floors: 20 }));
const share = (hour, elevation, day = 10) => homes.filter((w) => lit(w, { hour, elevation, day })).length / homes.length;

test('homes: dark at noon, about 45% at the evening peak, then off along the curve, 5% never', () => {
  assert.ok(share(12, 40) < 0.07);
  near(share(21, -20), 0.475, 0.05, 'peak');
  const at = [21, 22, 23, 0, 1, 2, 4].map((h) => share(h, -20));
  for (let i = 1; i < at.length; i++) assert.ok(at[i] < at[i - 1], `${at}`);
  near(share(0, -20), 0.05 + 0.45 * 0.35, 0.05, 'midnight');
  near(share(5.5, -20), 0.05, 0.02, 'small hours: the ones never off');
});

test('a window needs someone and dusk: each has its own threshold between +10 and -6 degrees', () => {
  const dusk = [12, 8, 4, 0, -4, -8].map((e) => share(19, e));
  for (let i = 1; i < dusk.length; i++) assert.ok(dusk[i] >= dusk[i - 1], `${dusk}`);
  assert.ok(dusk[2] > dusk[0] && dusk[2] < dusk.at(-1));
});

test('neighbouring windows of one flat switch together, and the day reseeds which', () => {
  const at = { hour: 23, elevation: -20, day: 10 };
  for (let bay = 0; bay < 40; bay += 2) assert.equal(lit({ kind: 'home', building: 1, floor: 3, bay }, at), lit({ kind: 'home', building: 1, floor: 3, bay: bay + 1 }, at));
  const on = (day) => homes.map((w) => lit(w, { ...at, day })).join();
  assert.notEqual(on(10), on(11));
});

test('offices go by whole floors, empty 17:30 to 20:00, then one cleaning floor moves up', () => {
  const floorLit = (floor, hour) => {
    const s = new Set(Array.from({ length: 12 }, (_, bay) => lit({ kind: 'office', building: 4, floor, bay, floors: 30 }, { hour, elevation: -20, day: 1 })));
    assert.equal(s.size, 1, 'whole floor');
    return [...s][0];
  };
  const count = (h) => Array.from({ length: 30 }, (_, i) => floorLit(i, h)).filter(Boolean).length;
  assert.equal(count(17.4), 30);
  assert.ok(count(18.75) < 30 && count(18.75) > 1);
  assert.ok(count(20.1) <= 2);
  const cleaning = (h) => Array.from({ length: 30 }, (_, i) => i).filter((i) => floorLit(i, h));
  assert.equal(cleaning(20.5).length, 1);
  assert.ok(cleaning(22.5)[0] > cleaning(20.5)[0]);
});

test('heights follow the cited quantiles: NYC footprints and Chicago towers', () => {
  for (const [u, h] of [[0.1, 11], [0.5, 18], [0.9, 44], [0.99, 126]]) near(sampleHeight('low', u), h, 1e-9);
  for (const [u, h] of [[0.25, 159], [0.5, 175], [0.9, 251], [1, 442]]) near(sampleHeight('tower', u), h, 1e-9);
});

test('a city: low front band, towers behind and denser off centre, no two towers alike', () => {
  const c = city({ seed: 5 });
  const towers = c.filter((b) => b.band === 'back' && b.height_m >= 150), front = c.filter((b) => b.band === 'front');
  assert.ok(towers.length >= 6 && front.length >= 20);
  assert.ok(towers.filter((b) => Math.abs(b.x + b.w / 2 - 0.66) < 0.2).length > towers.length / 2);
  assert.equal(new Set(towers.map((b) => [b.height_m.toFixed(0), b.w.toFixed(3), b.crown, b.tiers.length].join())).size, towers.length);
  assert.ok(c.every((b) => b.x >= 0 && b.x + b.w <= 1 + 1e-9 && b.floors >= 1));
  assert.deepEqual(city({ seed: 5 }), c);
});

test('text twin', () => {
  assert.equal(describe({ date: new Date(Date.UTC(2026, 11, 22)), hour: 22, elevation: -18.2, share: 0.33 }), 'Tuesday 22:00, sun 18 degrees below the horizon, about a third of windows lit');
  assert.match(describe({ date: new Date(Date.UTC(2026, 5, 21)), hour: 12, elevation: 71.6, share: 0.02 }), /72 degrees up, almost no windows lit/);
});

test('in the page: the hour control restates the sky, arrows move between buildings left to right', async () => {
  const { browser, page, errors } = await open('city-skyline', '<city-skyline date="2026-12-21" time="12:00" lat="41.88"><ul><li data-height="90">East</li><li data-height="40">West</li></ul></city-skyline>');
  try {
    assert.match(await page.locator('output').textContent(), /^Monday 12:00, sun 25 degrees up, almost no windows lit$/);
    await page.locator('input[type=range]').fill('1200');
    assert.match(await page.locator('output').textContent(), /^Monday 20:00.*below the horizon/);
    const slider = page.locator('[role=slider]');
    await slider.focus();
    assert.match(await slider.getAttribute('aria-valuetext'), /^East: 90\u00a0m, 24\u00a0floors/);
    await slider.press('ArrowRight');
    assert.match(await slider.getAttribute('aria-valuetext'), /^West/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('a played day is one dusk still under reduced motion', async () => {
  const { browser, page, errors } = await open('city-skyline', '<city-skyline play date="2026-12-21" lat="41.88"></city-skyline>', { reducedMotion: 'reduce' });
  try {
    assert.match(await page.locator('output').textContent(), /^Monday 1[67]:\d\d, sun 3 degrees below the horizon/);
    assert.equal(await page.locator('.city-skyline__pause').isVisible(), false);
    assert.ok(await page.locator('city-skyline').evaluate((el) => !el.raf && el.boxes.reduce((n, b) => n + b.windows.length, 0) <= 10000));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('towers are glazed by type, offices as curtain wall or banded, homes punched or banded', () => {
  const c = city({ seed: 5 });
  assert.deepEqual([...new Set(c.filter((b) => b.height_m > 90).map((b) => b.glazing))].sort(), ['banded', 'curtain', 'punched']);
  for (const b of c) assert.ok((b.kind === 'office' ? ['curtain', 'banded'] : ['punched', 'banded']).includes(b.glazing), `${b.kind} ${b.glazing}`);
});

test('at night the sky is dark in a light theme and a dark one; the near street is drawn at twice the scale', async () => {
  const { browser, page, errors } = await open('city-skyline', '<city-skyline date="2026-12-21" time="12:00" lat="41.88" seed="5"></city-skyline>');
  try {
    // mean luminance of the top rows of sky
    const sky = () => page.locator('canvas').evaluate((c) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, 20).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += 0.21 * d[i] + 0.72 * d[i + 1] + 0.07 * d[i + 2];
      return sum / (d.length / 4);
    });
    const at = (time) => page.locator('city-skyline').evaluate((el, t) => el.setAttribute('time', t), time);
    const day = await sky();
    await at('22:00');
    assert.ok(day > 190 && await sky() < 90, `light theme: day ${day}, night ${await sky()}`);
    await page.locator('city-skyline').evaluate((el) => { el.style.setProperty('--ink', 'rgb(235 230 220)'); el.style.setProperty('--surface', 'rgb(40 36 32)'); el.restyle(); });
    assert.ok(await sky() <= 42, `dark theme: no lighter than its paper, ${await sky()}`);
    const scale = await page.locator('city-skyline').evaluate((el) => ['front', 'back'].map((band) => { const b = el.boxes.find((x) => x.b.band === band); return b.h / b.b.height_m; }));
    assert.ok(Math.abs(scale[0] / scale[1] - 2) < 1e-9, `${scale}`);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

// cached layers: a key holds only what its paint reads, so an unchanged key means identical pixels
const { layerKeys } = globalThis.citySkyline;

test('layer keys: nothing moves once night has fallen, whatever the sun does below the horizon', () => {
  assert.deepEqual(layerKeys({ elevation: -7, azimuth: 250 }), layerKeys({ elevation: -40, azimuth: 30 }));
});

test('layer keys: by day a moving sun repaints what is under the towers, the towers only when the hatched face turns', () => {
  const a = layerKeys({ elevation: 30, azimuth: 100 }), b = layerKeys({ elevation: 40, azimuth: 130 }), west = layerKeys({ elevation: 30, azimuth: 260 });
  assert.equal(a.towers, b.towers);
  assert.notEqual(a.under, b.under);
  assert.notEqual(a.towers, west.towers);
});

test('layer keys: twilight repaints every layer by the half degree', () => {
  const a = layerKeys({ elevation: -1, azimuth: 250 }), b = layerKeys({ elevation: -2, azimuth: 250 });
  for (const k of ['towers', 'under']) assert.notEqual(a[k], b[k], k);
});

// counts tower repaints and canvas blits while the hour is set and drawn
const counted = (page, hours) => page.locator('city-skyline').evaluate((el, hs) => {
  const ctx = el.canvas.getContext('2d'), band = el.paintBand, blit = ctx.drawImage;
  const n = { towers: 0, blits: 0 };
  el.paintBand = function (...a) { n.towers++; return band.apply(this, a); };
  ctx.drawImage = function (...a) { n.blits++; return blit.apply(this, a); };
  for (const h of hs) { el.hour = h; el.draw(); }
  delete el.paintBand; delete ctx.drawImage;
  return n;
}, hours);

test('towers are painted once and reused; a theme change repaints them', async () => {
  const { browser, page, errors } = await open('city-skyline', '<city-skyline date="2026-12-21" time="11:00" lat="41.88" seed="5"></city-skyline>');
  try {
    assert.equal((await counted(page, [10, 10.5, 11])).towers, 0, 'morning');
    await counted(page, [22]);
    assert.equal((await counted(page, [22.5, 23, 23.5])).towers, 0, 'night');
    const themed = await page.locator('city-skyline').evaluate((el) => {
      let n = 0; const band = el.paintBand;
      el.paintBand = function (...a) { n++; return band.apply(this, a); };
      el.restyle();
      return n;
    });
    assert.equal(themed, 2);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('a frame in which nothing changes leaves the canvas alone', async () => {
  const { browser, page, errors } = await open('city-skyline', '<city-skyline date="2026-12-21" time="12:00" lat="41.88" seed="5"></city-skyline>');
  try {
    assert.equal((await counted(page, [12, 12.001])).blits, 0, 'noon in a light theme');
    const marked = await page.locator('city-skyline').evaluate((el) => {
      let n = 0; const ctx = el.canvas.getContext('2d'), blit = ctx.drawImage;
      ctx.drawImage = function (...a) { n++; return blit.apply(this, a); };
      el.choose(2, true); el.choose(2, false);
      return n;
    });
    assert.equal(marked, 4, 'marking and unmarking both redraw');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('a change of device pixel ratio resizes the backing stores', async () => {
  const { browser, page, errors } = await open('city-skyline', '<city-skyline date="2026-12-21" time="12:00"></city-skyline>', { viewport: null });
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 2, mobile: false });
    await page.waitForFunction(() => { const el = document.querySelector('city-skyline'); return el.canvas.width === el.W * 2 && el.back.width === el.W * 2; }, null, { timeout: 2000 });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
