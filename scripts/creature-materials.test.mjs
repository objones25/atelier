// The landscape materials of creature-base.js (30 water, 32 bark, 36 leaves, 37 rock, 38 flowing water, 39 needled boughs), drawn on flat plates
// and read back as ink coverage, 0 paper to 1 solid ink.
import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from '../plugin/scripts/serve.mjs';
import { PLUGIN } from './creature-stills.mjs';

describe('landscape materials', () => {
  let server, browser;
  const pages = {};
  before(async () => {
    server = createServer(PLUGIN);
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    browser = await chromium.launch();
    for (const theme of ['paper', 'nocturne']) pages[theme] = await open(theme);
  });
  after(async () => { await browser?.close(); server?.close(); });

  async function open(theme) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce' });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' }));
    await page.goto(`http://127.0.0.1:${server.address().port}/skills/creatures/pieces/creature-trex/demo.html?bare&theme=${theme}`, { waitUntil: 'load' });
    await page.waitForFunction(() => customElements.get('creature-trex'), null, { timeout: 10000 });
    await page.evaluate(() => {
      const C = window.atelierCreature;
      window.plate = {};
      class TestPlate extends C.AtelierCreature {
        get view() { return { yaw: 0, pitch: 0, at: [0, 0, 0], span: [12, 8], radius: 8, ground: false, ...window.plate.view }; }
        get action() { return 'x'; }
        get animal() { return 'Plate'; }
        reset() {} step() {} pose() {}
        describe() { return 'plate'; }
        build(mesh) {
          for (const { at, uvw, n, mat, each } of window.plate.quads) {
            const base = mesh.v.length / 10;
            at.forEach((p, i) => mesh.v.push(...p, ...(each?.[i] ?? n), ...uvw[i], mat));
            mesh.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
          }
          const { water, clock } = window.plate;
          return water ? { water: { ...water, sky: Float32Array.from(water.sky) } } : { clock };
        }
      }
      customElements.define('test-plate', TestPlate);
      const box = document.createElement('div');
      box.style.width = '720px';
      box.innerHTML = '';
      document.body.replaceChildren(box);
      window.box = box;
    });
    return page;
  }

  /* draws a plate; returns the coverage of each region [x0, x1, y0, y1], in world units on screen from the centre */
  const ink = (theme, plate, regions) => pages[theme].evaluate(async ([plate, regions]) => {
    window.plate = plate;
    const el = document.createElement('test-plate');
    window.box.replaceChildren(el);
    while (!el.buffer || !el.colors) await new Promise(requestAnimationFrame);
    el.draw();
    const { width: W, height: H } = el.canvas, g = new OffscreenCanvas(W, H).getContext('2d');
    g.drawImage(el.canvas, 0, 0);
    const data = g.getImageData(0, 0, W, H).data, [dark, light] = el.colors.map((c) => c.map((x) => x * 255));
    const span = el.view.span, unit = Math.min(W / span[0], H / span[1]);
    const long = dark.reduce((s, d, i) => s + (d - light[i]) ** 2, 0);
    el.remove();
    return regions.map(([x0, x1, y0, y1]) => {
      let sum = 0, n = 0;
      for (let y = Math.round(H / 2 - y1 * unit); y < Math.round(H / 2 - y0 * unit); y++) for (let x = Math.round(W / 2 + x0 * unit); x < Math.round(W / 2 + x1 * unit); x++) {
        const o = (y * W + x) * 4, a = data[o + 3] / 255; /* clear canvas counts as paper */
        for (let i = 0; i < 3; i++) sum += a * (data[o + i] - light[i]) * (dark[i] - light[i]) / long;
        n++;
      }
      return sum / n;
    });
  }, [plate, regions]);

  const TOWARD_LIGHT = [-0.41, 0.74, 0.53], AWAY = [0.41, -0.74, -0.53];
  /* a panel facing the camera, uv in world units */
  const panel = (x0, x1, y0, y1, { mat, w, n = TOWARD_LIGHT }) => ({
    at: [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], uvw: [[y0, x0, w], [y0, x1, w], [y1, x1, w], [y1, x0, w]], n, mat });

  const P = 10 * Math.PI / 180;
  const lake = (over = {}) => {
    const { left = 20, right = 0, peak = 0, ...water } = over;
    return {
      view: { pitch: 10, span: [120, 80], radius: 90 },
      quads: [{ at: [[-60, 0, 0], [-60, 0, 190], [60, 0, 190], [60, 0, 0]], uvw: [[-60, 0, 0], [-60, 190, 0], [60, 190, 0], [60, 0, 0]], n: [0, 1, 0], mat: 30 }],
      water: { sinp: Math.sin(P), tanp: Math.tan(P), shore: 0, peakz: -40, wx0: -60, wdx: 120 / 199, rip: 0,
        sky: Array.from({ length: 400 }, (_, i) => (i >= 200 ? peak : i < 100 ? left : right)), ...water },
    };
  };
  const LEFT = [-50, -10, -14, -5], RIGHT = [10, 50, -14, -5]; /* water showing heights of 5 to 14 m on the shore */

  for (const theme of ['paper', 'nocturne']) {
    test(`30 water reflects a tall shore and leaves open water nearly bare, ${theme}`, async () => {
      const [tall, open] = await ink(theme, lake(), [LEFT, RIGHT]);
      assert.ok(tall > 0.2, `under a 20 m shore: ${tall}`);
      assert.ok(open < 0.05, `under open sky: ${open}`);
    });

    test(`32 bark is darker away from the light on paper, lighter on a dark ground, ${theme}`, async () => {
      const q = (x0, x1, n) => panel(x0, x1, -3, 3, { mat: 32, w: -0.5, n });
      const [lit, shaded] = await ink(theme, { quads: [q(-5, -1, TOWARD_LIGHT), q(1, 5, AWAY)] }, [[-4.5, -1.5, -2.5, 2.5], [1.5, 4.5, -2.5, 2.5]]);
      assert.ok(theme === 'paper' ? shaded > lit + 0.3 : lit > shaded + 0.3, `lit ${lit}, shaded ${shaded}`);
    });

    test(`37 massive rock keeps the face toward the light pale, ${theme}`, async () => {
      const q = (x0, x1, n) => panel(x0, x1, -3, 3, { mat: 37, w: -1, n });
      const [lit, shaded] = await ink(theme, { quads: [q(-5, -1, TOWARD_LIGHT), q(1, 5, AWAY)] }, [[-4.5, -1.5, -2.5, 2.5], [1.5, 4.5, -2.5, 2.5]]);
      assert.ok(theme === 'paper' ? lit < 0.15 && shaded > 0.4 : lit > shaded + 0.3, `lit ${lit}, shaded ${shaded}`);
    });
  }

  test('30 water: wind breaks the reflection away', async () => {
    const [calm] = await ink('paper', lake(), [LEFT]), [gale] = await ink('paper', lake({ rip: 1 }), [LEFT]);
    assert.ok(gale > 0.01 && gale < calm * 0.6, `calm ${calm}, gale ${gale}`);
  });

  test('30 water: a peak behind the shore shows only as far down as its height reaches', async () => {
    /* a 20 m peak 40 m back: covered while (z + 40) tan 10 < 20, so to z = 73, 12.7 m down the screen */
    const [near, past] = await ink('paper', lake({ left: 0, peak: 20 }), [[-50, 50, -11, -3], [-50, 50, -30, -15]]);
    assert.ok(near > 0.12 && past < 0.05, `within its height ${near}, past it ${past}`);
  });

  const card = (r, at, mat) => ({ at, uvw: [[-1.25, -1.25, r], [1.25, -1.25, r], [1.25, 1.25, r], [-1.25, 1.25, r]], n: [0, 0, 1], mat });

  test('36 leaves: a clump has no square corners and a dark underside', async () => {
    const s = 3 * 1.25, square = [[-s, -s, 0], [s, -s, 0], [s, s, 0], [-s, s, 0]];
    const [corner, top, under] = await ink('paper', { quads: [card(3, square, 36)] }, [[2.9, 3.7, 2.9, 3.7], [-1.2, 1.2, 1, 2], [-1.2, 1.2, -2, -1]]);
    assert.equal(corner, 0);
    assert.ok(under > top + 0.3, `top ${top}, underside ${under}`);
  });

  test('36 leaves: the shadow has the clump\'s shape, not the card\'s', async () => {
    const s = 1.5, flat = [[-s, 4, s], [s, 4, s], [s, 4, -s], [-s, 4, -s]], view = { pitch: 30, ground: true }, floor = [[0, 5, 0.3, 2.4]];
    const [bare] = await ink('paper', { view, quads: [card(1.2, flat.map(([x, , z]) => [x * 0.01, 4, z * 0.01]), 36)] }, floor);
    const [leaves] = await ink('paper', { view, quads: [card(1.2, flat, 36)] }, floor);
    const [square] = await ink('paper', { view, quads: [card(1.2, flat, 11)] }, floor);
    assert.ok(square > bare + 0.02, `a card shades the ground: ${bare} to ${square}`);
    const share = (leaves - bare) / (square - bare);
    assert.ok(share > 0.3 && share < 0.8, `share of the card's shadow: ${share}`);
  });

  /* a card whose normal says where it sits in a crown: toward the light or away, at the surface (1) or inside */
  const clump = (n) => ({ ...card(3, [[-3.75, -3.75, 0], [3.75, -3.75, 0], [3.75, 3.75, 0], [-3.75, 3.75, 0]], 36), n });
  for (const theme of ['paper', 'nocturne']) {
    test(`36 leaves: the crown's side away from the light, and its inside, are in shade, ${theme}`, async () => {
      const middle = [[-1.8, 1.8, -1.2, 1.2]];
      const [lit] = await ink(theme, { quads: [clump(TOWARD_LIGHT)] }, middle), [away] = await ink(theme, { quads: [clump(AWAY)] }, middle);
      const [inner] = await ink(theme, { quads: [clump(TOWARD_LIGHT.map((x) => x * 0.3))] }, middle);
      /* ink is the shade on paper and the light on a dark ground */
      const sign = theme === 'paper' ? 1 : -1;
      assert.ok(sign * (away - lit) > 0.15, `lit ${lit}, away ${away}`);
      assert.ok(sign * (inner - lit) > 0.08, `surface ${lit}, inside ${inner}`);
    });

    test(`39 a needled bough is pale along the top and dark beneath, with a frayed lower edge, ${theme}`, async () => {
      const bough = { at: [[-5, -3, 0], [5, -3, 0], [5, 3, 0], [-5, 3, 0]], uvw: [[0, 6, 1], [10, 6, 1], [10, 0, 0], [0, 0, 0]], n: [0, 0, 1], mat: 39 };
      const [top, low, edge] = await ink(theme, { quads: [bough] }, [[-4.5, 4.5, 1.6, 2.8], [-4.5, 4.5, -0.8, 0.4], [-4.5, 4.5, -3, -2.7]]);
      assert.ok(theme === 'paper' ? low > top + 0.3 : top > low + 0.3, `top ${top}, low ${low}`);
      /* most of the very edge is cut away, and clear canvas reads as paper */
      assert.ok(edge < (theme === 'paper' ? 0.6 * low : 0.1), `edge ${edge}, low ${low}`);
    });
  }

  test('32 timber more than 100 below zero is wood among foliage and is not ruled round', async () => {
    const limb = (w) => ({ quads: [panel(-1, 1, -3, 3, { mat: 32, w }), { ...panel(-5, 5, -3.5, 3.5, { mat: 36, w: 3 }), at: [[-5, -3.5, -2], [5, -3.5, -2], [5, 3.5, -2], [-5, 3.5, -2]], uvw: [[-0.4, 0.2, 3], [0.4, 0.2, 3], [0.4, 0.6, 3], [-0.4, 0.6, 3]] }], view: { radius: 8, outlineMin: 0.01 } });
    const beside = [[1.01, 1.12, -2, 2], [-1.12, -1.01, -2, 2]];
    const ruled = await ink('paper', limb(-0.5), beside), free = await ink('paper', limb(-100.5), beside);
    assert.ok(ruled[0] + ruled[1] > free[0] + free[1] + 0.3, `ruled ${ruled}, free ${free}`);
  });

  test('32 a trunk between 50 and 100 below zero passes into wood and leaves among foliage without a line', async () => {
    const view = { radius: 8, outlineMin: 0.01 };
    /* the same trunk, unruled wood carrying on above it: the strip just over the joint, where the line is drawn */
    const joint = (w) => ({ view, quads: [panel(-1.5, 1.5, -3, 0, { mat: 32, w }), panel(-1.5, 1.5, 0, 3, { mat: 32, w: -100.5 })] });
    /* a clump hanging in front of it: the strip of trunk beside the clump's edge */
    const leaves = { ...panel(0, 5, -3, 3, { mat: 36, w: 3 }), at: [[0, -3, 2], [5, -3, 2], [5, 3, 2], [0, 3, 2]], uvw: [[-0.4, 0.2, 3], [0.4, 0.2, 3], [0.4, 0.6, 3], [-0.4, 0.6, 3]] };
    const under = (w) => ({ view, quads: [panel(-1.5, 1.5, -3, 3, { mat: 32, w }), leaves] });
    for (const [name, plate, region] of [['joint', joint, [-1, 1, 0.02, 0.1]], ['leaves', under, [-0.1, -0.02, -2, 2]]]) {
      const [ruled] = await ink('paper', plate(-0.5), [region]), [through] = await ink('paper', plate(-50.5), [region]);
      assert.ok(ruled > through + 0.3, `${name}: ruled ${ruled}, collar ${through}`);
    }
    /* against the paper it keeps its outline */
    const alone = (w) => ({ view, quads: [panel(-1, 1, -3, 3, { mat: 32, w })] });
    const [ruled] = await ink('paper', alone(-0.5), [[1.01, 1.12, -2, 2]]), [kept] = await ink('paper', alone(-50.5), [[1.01, 1.12, -2, 2]]);
    assert.ok(Math.abs(ruled - kept) < 0.05, `beside it: ruled ${ruled}, collar ${kept}`);
  });

  test('37 far peak leaves a paper gap of 1 m above the tree line', async () => {
    const { water } = lake({ left: 0, right: 0 });
    const plate = { quads: [panel(-5, 5, -3.5, 3.5, { mat: 37, w: -2, n: AWAY })], water: { ...water, tanp: 0, sky: water.sky.map((_, i) => (i < 200 ? 1 : 0)) } };
    const [gap, above] = await ink('paper', plate, [[-4.5, 4.5, 0.2, 1.8], [-4.5, 4.5, 2.2, 3.3]]);
    assert.ok(gap < 0.005 && above > 0.1, `in the gap ${gap}, above it ${above}`);
  });

  for (const [mat, w] of [[32, -0.5], [37, -1]]) {
    test(`${mat}: the fraction of the material number is distance, and thins the ink`, async () => {
      const q = (x0, x1, m) => panel(x0, x1, -3, 3, { mat: m, w, n: AWAY });
      const [near, far] = await ink('paper', { quads: [q(-5, -1, mat), q(1, 5, mat + 0.45)] }, [[-4.5, -1.5, -2.5, 2.5], [1.5, 4.5, -2.5, 2.5]]);
      assert.ok(far > 0.02 && Math.abs(far / near - 0.4) < 0.1, `far over near is ${far / near}, wanted 0.4`);
    });
  }

  test('outlineMin sets the least outline width as a share of the canvas, and 0 is the default', async () => {
    const quads = [panel(-3, 3, -2, 2, { mat: 37, w: -1 })], frame = [[-3.4, 3.4, -2.4, 2.4]];
    const [none] = await ink('paper', { quads }, frame), [zero] = await ink('paper', { quads, view: { outlineMin: 0 } }, frame);
    const [bold] = await ink('paper', { quads, view: { outlineMin: 0.01 } }, frame);
    assert.equal(none, zero);
    assert.ok(bold > none * 1.5, `default ${none}, at 1% ${bold}`);
  });

  /* 38: a sheet of water facing the camera, flowing to +x at `speed`; nrm = (foam, wave phase, wave envelope) */
  const flow = ({ speed = 1, w = 0, foam = 0, wave = null, clock = 0 } = {}) => ({
    clock,
    quads: [{ at: [[-6, -4, 0], [6, -4, 0], [6, 4, 0], [-6, 4, 0]],
      uvw: [[-6 / speed, -4, w], [6 / speed, -4, w], [6 / speed, 4, w], [-6 / speed, 4, w]],
      n: [foam, 0, 0], mat: 38, ...wave && { each: [-6, 6, 6, -6].map((x) => [foam, x / wave, 1]) } }],
  });
  /* ink in narrow columns over a band a few strokes high */
  const columns = (theme, plate) => ink(theme, plate, Array.from({ length: 160 }, (_, i) => [-4 + i * 0.05, -3.95 + i * 0.05, -1.5, 1.5]));
  const spread = (a) => Math.max(...a) - Math.min(...a);
  const apart = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length;
  /* how far, in metres, b is a moved downstream: the shift of least difference */
  const shift = (a, b) => {
    let best = 0, least = Infinity;
    for (let k = -30; k <= 30; k++) {
      let d = 0;
      for (let i = 30; i < a.length - 30; i++) d += Math.abs(b[i] - a[i - k]);
      if (d < least) { least = d; best = k; }
    }
    return best * 0.05;
  };

  for (const theme of ['paper', 'nocturne']) {
    test(`38 water: strokes travel downstream with the clock at the water's speed, ${theme}`, async () => {
      for (const speed of [0.8, 2]) {
        const a = await columns(theme, flow({ speed, w: 0.9 })), b = await columns(theme, flow({ speed, w: 0.9, clock: 0.4 }));
        assert.ok(spread(a) > 0.15, `no dashes to follow: ${spread(a)}`);
        assert.ok(Math.abs(shift(a, b) - speed * 0.4) <= 0.1, `at ${speed} m/s the pattern moved ${shift(a, b)} m in 0.4 s`);
      }
    });

    test(`38 water: standing waves hold still while the clock runs, ${theme}`, async () => {
      const [a, b] = [await columns(theme, flow({ wave: 2.35 })), await columns(theme, flow({ wave: 2.35, clock: 1.3 }))];
      assert.ok(spread(a) > 0.2, `no wave ridges: ${spread(a)}`);
      /* ridges on the lee side of each crest, bare water between: column i sits at x = -3.975 + 0.05 i */
      const side = (keep) => { const v = a.filter((_, i) => keep(Math.sin(2 * Math.PI * (-3.975 + 0.05 * i) / 2.35 + 0.25))); return v.reduce((t, x) => t + x, 0) / v.length; };
      const [crest, trough] = [side((z) => z > 0.7), side((z) => z < 0)];
      assert.ok(crest > trough + 0.1 && trough < 0.1, `on the crests ${crest}, between them ${trough}`);
      assert.ok(apart(a, b) < 0.01, `they moved: ${apart(a, b)}`);
    });

    test(`38 water: white water is the lightest thing, on the page, ${theme}`, async () => {
      const all = [[-4, 4, -2.5, 2.5]];
      const [foam] = await ink(theme, flow({ foam: 1 }), all), [dark] = await ink(theme, flow({ w: 0.9 }), all), [still] = await ink(theme, flow({}), all);
      /* coverage is of the ink colour: paper shows light in light themes, ink shows light in dark ones */
      const light = (c) => (theme === 'paper' ? 1 - c : c);
      assert.ok(light(foam) > 0.8, `foam ${light(foam)} of the way to the lightest colour`);
      assert.ok(Math.abs(foam - dark) > 0.25, `foam ${foam} against dark water ${dark}`);
      assert.ok(still < 0.12, `open water is nearly bare: ${still}`);
    });

    test(`38 water: foam boils in place and throws flecks downstream, ${theme}`, async () => {
      const at = (foam, clock) => columns(theme, flow({ foam, clock }));
      const [a, b] = [await at(0.5, 0), await at(0.5, 0.5)];
      assert.ok(apart(a, b) > 0.02, `the edge does not stir: ${apart(a, b)}`);
      const [flecked, later, bare] = [await at(0.2, 0), await at(0.2, 0.5), await at(0, 0)];
      assert.ok(apart(flecked, bare) > 0.01, `no flecks below the foam: ${apart(flecked, bare)}`);
      assert.ok(apart(flecked, later) > 0.01, `the flecks do not move: ${apart(flecked, later)}`);
    });
  }

  test('a skyline of the wrong length is refused', async () => {
    await assert.rejects(ink('paper', lake({ sky: [1, 2, 3] }), [LEFT]), /400 heights/);
  });
});
