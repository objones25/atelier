// Each creature's own engraved still in its glass helmet, for the chart: its demo page draws it in one hidden frame,
// one creature at a time, and the picture is kept as an image. Only one WebGL context is ever alive for this.
// Drawing costs seconds of the main thread, so only the lead is drawn for the title screen; the rest wait until the
// creatures are looked at.
import { hashName, PORTRAIT_HALF, LEAD } from './sky.js';

const PORTRAIT_PX = 448, DEFINE_MS = 15000;
const LEAD_SCALE = 1.5; // the lead shows about this much larger than the rest, so it is drawn with more pixels

// What a creature's demo stands it on or beside, by the box and index count of each separate part: out here it floats without.
const PROPS = {
  'creature-chameleon': (lo, hi) => hi[1] < -.1 || hi[0] - lo[0] > 5 || lo[0] > 2, // branch, twigs, leaves; the fly
  'creature-hummingbird': (lo) => lo[0] > 1, // the flower
  'creature-octopus': (lo, hi, n) => n === 288 && hi[1] < .11, // the sea floor's pebbles: its suckers lie as low, but are cut finer
  'creature-owl': (lo) => lo[1] < -.25, // the post and the splits in its wood
};

export function dropProps(id, mesh) {
  const isProp = PROPS[id];
  if (!isProp) return;
  const up = Array.from({ length: mesh.v.length / 10 }, (_, i) => i);
  const root = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < mesh.i.length; i += 3) for (const k of [1, 2]) up[root(mesh.i[i + k])] = root(mesh.i[i]);
  const boxes = new Map();
  for (const k of mesh.i) {
    const at = root(k), box = boxes.get(at) ?? boxes.set(at, { lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity], n: 0 }).get(at);
    box.n++;
    for (let j = 0; j < 3; j++) { box.lo[j] = Math.min(box.lo[j], mesh.v[k * 10 + j]); box.hi[j] = Math.max(box.hi[j], mesh.v[k * 10 + j]); }
  }
  const gone = new Set([...boxes].filter(([, b]) => isProp(b.lo, b.hi, b.n)).map(([at]) => at));
  mesh.i = mesh.i.filter((k) => !gone.has(root(k)));
}

// How one creature is caught: acting or at rest, how far into it, and how far the view is swung round.
export function poseFor(id) {
  const h = hashName(`${id}/pose`);
  return { held: h % 2 === 0, steps: 1 + ((h >>> 3) % 150), turn: ((h >>> 11) % 21) - 10 };
}

// The square of the drawing to keep: the whole animal and its helmet, with a margin all round.
export function frameAround(body, { x, y, r }) {
  const x0 = Math.min(body.x0, x - r), x1 = Math.max(body.x1, x + r), y0 = Math.min(body.y0, y - r), y1 = Math.max(body.y1, y + r);
  const side = Math.max(x1 - x0, y1 - y0) * 1.04;
  return { x: (x0 + x1 - side) / 2, y: (y0 + y1 - side) / 2, side };
}

// The box of everything drawn: the animal, and the helmet's collar, which reaches past the dome. Every pixel is
// looked at, because a shrunk copy loses whiskers and tail tips.
function bounds(...canvases) {
  const { width: w, height: h } = canvases[0];
  const g = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
  for (const canvas of canvases) g.drawImage(canvas, 0, 0);
  const data = g.getImageData(0, 0, w, h).data;
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] < 16) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
  }
  if (x0 > x1) throw new Error('a creature drew nothing');
  return { x0, x1, y0, y1 };
}

// The picture: a breath of paper inside the glass, the animal, its helmet, and the chart's own light on the rim,
// which is what shows the glass against space.
function compose(el, side_px) {
  const out = Object.assign(document.createElement('canvas'), { width: side_px, height: side_px });
  const g = out.getContext('2d'), frame = frameAround(bounds(el.canvas, el.dome), el.disc), k = side_px / frame.side;
  const x = (el.disc.x - frame.x) * k, y = (el.disc.y - frame.y) * k, r = el.disc.r * k;
  const paint = (canvas) => g.drawImage(canvas, -frame.x * k, -frame.y * k, canvas.width * k, canvas.height * k);
  g.globalAlpha = 0.2; g.fillStyle = el.inks[1];
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1;
  paint(el.canvas);
  paint(el.dome);
  g.lineCap = 'round';
  for (const [radius, width, from, to, colour] of [[1, 4, 0, 2, 'rgba(160,200,255,.75)'], [.9, 7, 1.08, 1.42, 'rgba(240,250,255,.9)']]) {
    g.strokeStyle = colour; g.lineWidth = width * side_px / PORTRAIT_PX;
    g.beginPath(); g.arc(x, y, r * radius, from * Math.PI, to * Math.PI); g.stroke();
  }
  return out;
}

async function sit(frame, id, source) {
  await new Promise((done) => { frame.onload = done; source(frame, id, false); });
  const win = frame.contentWindow, doc = frame.contentDocument;
  await Promise.race([win.customElements.whenDefined(id),
    new Promise((_, fail) => setTimeout(() => fail(new Error(`${id} was not defined in ${DEFINE_MS} ms`)), DEFINE_MS))]);
  const el = doc.createElement(id);
  win.customElements.upgrade(el);
  el.setAttribute('helmet', '');
  el.setAttribute('paused', '');
  el.style.setProperty('--creature-line', '3'); // fine enough to average into a tone when the chart draws it small
  /* adrift: there is no ground out here to stand on, and nothing to perch on */
  const { get } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'view');
  Object.defineProperty(el, 'view', { get: () => ({ ...get.call(el), ground: false }) });
  const build = el.build;
  el.build = (mesh) => { const extra = build.call(el, mesh); dropProps(id, mesh); return extra; };
  const box = doc.createElement('div');
  const scale = id === LEAD ? LEAD_SCALE : 1;
  box.style.width = `${640 * scale}px`;
  box.append(el);
  doc.body.replaceChildren(box);
  const pose = poseFor(id);
  el.setAttribute('turn', pose.turn);
  el.reset();
  for (let i = 0; i < pose.steps; i++) el.step(1 / 30, pose.held);
  el.draw(); // copied in this same task, while the drawing is still on its canvas
  const picture = compose(el, PORTRAIT_PX * scale);
  box.remove();
  return picture;
}

// The hidden frame creatures sit in, made when the first one does.
function studio(source) {
  let frame = null;
  return {
    async sit(id) {
      // the chart comes first: a frame added while the page loads would hold its load event until every sitting is done
      if (document.readyState !== 'complete') await new Promise((done) => addEventListener('load', done, { once: true }));
      if (!frame) {
        frame = document.createElement('iframe');
        Object.assign(frame, { tabIndex: -1, inert: true, className: 'atlas__studio' });
        frame.setAttribute('aria-hidden', 'true');
        document.body.append(frame);
      }
      return sit(frame, id, source);
    },
    close() { frame?.remove(); },
  };
}

// Returns draw(wanted). Called when the theme may have changed or the creatures are looked at: it shows the pictures
// already drawn in this theme through show(id, canvas), and draws the missing ones that are wanted (true for all of
// them, or a list of ids, which go first). clear() goes back to the placeholders; a newer theme takes over.
export function makePortraits({ ids, source, show, clear, done, theme, sit: sitter }) {
  const kept = new Map(); // theme -> id -> picture
  const asked = new Set(); // in the order asked for
  let shown, run = 0, drawing = 0;
  return async function draw(wanted) {
    const now = theme(), cache = kept.get(now) ?? kept.set(now, new Map()).get(now);
    if (now !== shown) {
      if (shown !== undefined) { clear(); for (const [id, picture] of cache) show(id, picture); }
      shown = now;
      run++;
      asked.clear();
      delete document.documentElement.dataset.portraits;
    }
    for (const id of wanted === true ? ids : wanted || []) asked.add(id);
    const mine = run, next = () => [...asked].find((id) => !cache.has(id));
    if (drawing === mine || !next()) return;
    drawing = mine;
    document.documentElement.dataset.portraits = 'drawing';
    const room = sitter ? { sit: sitter, close() {} } : studio(source);
    try {
      for (let id = next(); id; id = next()) {
        await new Promise((resume) => setTimeout(resume)); // the chart gets a frame between sittings
        if (mine !== run) return;
        const picture = await room.sit(id);
        if (mine !== run) return;
        cache.set(id, picture);
        show(id, picture);
      }
      if (ids.every((id) => cache.has(id))) document.documentElement.dataset.portraits = 'ready';
      else delete document.documentElement.dataset.portraits;
      done();
    } finally {
      room.close();
      if (drawing === mine) drawing = 0;
    }
  };
}
