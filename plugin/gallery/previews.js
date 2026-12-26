// What hovering shows: for a piece, a live view of its demo in a frame that takes its kit's character, joined to its
// object by a line; for a kit, its actions on an arc around it. `source(frame, id, specimen)` points an iframe at a
// piece's demo. fitRect has no DOM.
const CARD_FRAMES = 3; // live previews held at once, shown or cached
export const SETTLE_MS = 350;
const SHOW_MS = 90, HIDE_MS = 260, ARC_HIDE_MS = 600;
const VIEW_W = 960, VIEW_H = 600, HEIGHT_MAX = 2400, ZOOM_MAX = 2.6; // the demo's page, in its own pixels
const BEZELS = { 'components': 'porthole', 'dataviz': 'eyepiece' };

// Fit a part of the demo's page, whole, into a frame: the scale and the shift that centre it. It is never cut off, and
// a small part is enlarged no more than ZOOM_MAX times over the whole page's scale.
export function fitRect(part, frame, page_w = VIEW_W) {
  const k = Math.min(frame.width / part.width, frame.height / part.height, ZOOM_MAX * frame.width / page_w);
  return { k, x: (frame.width - part.width * k) / 2 - part.x * k, y: (frame.height - part.height * k) / 2 - part.y * k };
}

// The part worth showing: what the demo marks with data-preview-focus, else its first heading and what follows it, as
// much as fits the shape of the frame.
export function focusOf(doc) {
  const box = (el) => el.getBoundingClientRect();
  const join = (a, b) => ({ left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) });
  // a creature is the point of its demo, and is too tall to be gathered up with the headline
  const marked = doc.querySelector('[data-preview-focus], .creature__stage');
  if (marked) return box(marked);
  const heading = doc.querySelector('h1, h2');
  let start = heading ?? doc.body.firstElementChild;
  // a heading alone in a header: its content follows the header
  while (start && !start.nextElementSibling && start.parentElement && start.parentElement !== doc.body) start = start.parentElement;
  // what follows in reading order; something too tall to fit is entered instead, while little has been gathered
  const after = (el) => { while (el && el !== doc.body && !el.nextElementSibling) el = el.parentElement; return el === doc.body ? null : el?.nextElementSibling; };
  let out = null;
  for (let el = start, seen = 0; el && seen < 60; seen++) {
    const r = box(el);
    if (!r.width || !r.height || /^(SCRIPT|STYLE|DIALOG|TEMPLATE)$/.test(el.tagName)) { el = after(el); continue; }
    const next = out ? join(out, r) : join(r, r);
    if (out && next.bottom - next.top > (next.right - next.left) * VIEW_H / VIEW_W) {
      if (out.bottom - out.top > (out.right - out.left) * .35 || !el.firstElementChild) break;
      el = el.firstElementChild;
      continue;
    }
    out = next;
    el = after(el);
  }
  return out ?? box(doc.body);
}

/* Zooms a demo's `frame`, a page `page_w` wide and `page_h` high, so that its focus sits whole in `view`. A creature
   shows as its drawing alone, or with `bar` as the whole element: caption and buttons shrunk to a card are unreadable. */
export function frameDemo(view, { frame = view.firstElementChild, page_w = VIEW_W, page_h = VIEW_H, bar = false } = {}) {
  const doc = frame.contentDocument;
  if (!doc?.body) return;
  let found = focusOf(doc);
  const stage = doc.querySelector('.creature__stage');
  if (stage && !doc.querySelector('[data-preview-focus]')) {
    if (bar) found = stage.parentElement.getBoundingClientRect();
    else stage.parentElement.querySelector('.creature__bar').style.visibility = 'hidden';
  }
  const top = Math.max(0, found.top - 12), left = Math.max(0, found.left - 12);
  const part = { x: left, y: top, width: Math.min(page_w, found.right + 12) - left, height: Math.min(HEIGHT_MAX, found.bottom + 12) - top };
  if (part.width < 40 || part.height < 20) return; // nothing measurable: the page as it is
  const tall = Math.max(page_h, Math.ceil(part.y + part.height));
  const { k, x, y } = fitRect(part, { width: view.clientWidth, height: view.clientHeight }, page_w);
  frame.style.height = `${tall}px`;
  frame.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  // only the part in question shows, on the demo's own ground, so nothing sits half in the frame
  frame.style.clipPath = `inset(${part.y}px ${page_w - part.x - part.width}px ${tall - part.y - part.height}px ${part.x}px)`;
  view.style.background = getComputedStyle(doc.body).backgroundColor;
}

export function makeCard({ source, info }) {
  const card = document.createElement('div');
  card.className = 'atlas__card';
  card.hidden = true;
  card.innerHTML = '<div class="atlas__bezel"><div class="atlas__views"></div></div><p><a></a><span></span></p>';
  const wire = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  wire.setAttribute('class', 'atlas__wire');
  wire.setAttribute('aria-hidden', 'true');
  wire.innerHTML = '<line/><circle r="3"/>';
  wire.style.display = 'none';
  document.body.append(wire, card);
  const [bezel, views, link, line] = ['.atlas__bezel', '.atlas__views', 'a', 'span'].map((s) => card.querySelector(s));
  const cache = new Map(); // id -> its view, least recently shown first
  let showing = null, timer = 0;

  // Beside the object, on the side away from the rest of its kit, or wherever it fits without covering the object.
  function put(place) {
    const w = card.offsetWidth, h = card.offsetHeight, gap = place.r + 48;
    const away = Math.atan2(place.y - (place.from?.y ?? innerHeight / 2), place.x - (place.from?.x ?? innerWidth / 2));
    const at = (angle) => {
      const c = Math.cos(angle), s = Math.sin(angle), reach = gap + Math.min(w / 2 / Math.max(.01, Math.abs(c)), h / 2 / Math.max(.01, Math.abs(s)));
      const x = Math.max(8, Math.min(innerWidth - w - 8, place.x + c * reach - w / 2)), y = Math.max(64, Math.min(innerHeight - h - 8, place.y + s * reach - h / 2));
      const covers = place.x > x - place.r && place.x < x + w + place.r && place.y > y - place.r && place.y < y + h + place.r;
      return { x, y, covers };
    };
    const tries = [0, .6, -.6, 1.2, -1.2, 2, -2, Math.PI].map((turn) => at(away + turn));
    const { x, y } = tries.find((t) => !t.covers) ?? tries[0];
    card.style.transform = `translate(${x}px,${y}px)`;
    const port = bezel.getBoundingClientRect();
    const end = { x: Math.max(port.left, Math.min(port.right, place.x)), y: Math.max(port.top, Math.min(port.bottom, place.y)) };
    const d = Math.hypot(end.x - place.x, end.y - place.y) || 1, start = { x: place.x + (end.x - place.x) / d * (place.r + 4), y: place.y + (end.y - place.y) / d * (place.r + 4) };
    const [stroke, dot] = wire.children;
    for (const [k, v] of Object.entries({ x1: start.x, y1: start.y, x2: end.x, y2: end.y })) stroke.setAttribute(k, v);
    dot.setAttribute('cx', start.x); dot.setAttribute('cy', start.y);
    wire.style.display = d > place.r + 4 ? '' : 'none';
  }

  function render() {
    const { id, place } = showing, data = info(id);
    let view = cache.get(id);
    card.hidden = false;
    document.body.classList.add('is-previewing');
    card.dataset.bezel = BEZELS[data.kit] ?? 'squircle';
    if (view) cache.delete(id);
    else {
      view = document.createElement('div');
      view.className = 'atlas__view';
      const frame = document.createElement('iframe');
      frame.title = `Preview of ${data.title}`;
      frame.tabIndex = -1; frame.inert = true; // a demo must not take focus or clicks from the atlas
      const el = view;
      // once when the page is there, and again when its scripts have drawn
      frame.onload = () => { frameDemo(el); setTimeout(() => { if (el.isConnected && !el.hidden) frameDemo(el); }, SETTLE_MS); };
      view.append(frame);
      source(frame, id, false);
      views.append(view); // never moved afterwards: moving an iframe reloads it
    }
    cache.set(id, view);
    while (cache.size > CARD_FRAMES) {
      const [oldest, el] = cache.entries().next().value;
      el.remove(); cache.delete(oldest);
    }
    for (const el of cache.values()) el.hidden = el !== view;
    Object.assign(link, { href: `#item/${id}`, textContent: data.title });
    line.textContent = data.line;
    put(place);
  }

  const api = {
    get open() { return !card.hidden; },
    show(id, place) {
      clearTimeout(timer);
      timer = setTimeout(() => { showing = { id, place }; render(); }, card.hidden ? SHOW_MS : 40);
    },
    hide() { clearTimeout(timer); timer = setTimeout(api.close, HIDE_MS); },
    close() { clearTimeout(timer); card.hidden = true; wire.style.display = 'none'; document.body.classList.remove('is-previewing'); },
    // Drop the frames, so they load again in the new theme.
    reset() { api.close(); views.replaceChildren(); cache.clear(); },
  };
  card.addEventListener('pointerenter', () => clearTimeout(timer));
  card.addEventListener('pointerleave', api.hide);
  addEventListener('scroll', api.close, { passive: true });
  return api;
}

const ICONS = {
  fleet: '<path d="M3 7l5 1v8l-5 1zM10 5h4v14h-4zM21 7l-5 1v8l5 1z"/>',
  themes: '<path d="M4 9l9-4 5 12-9 4zM10 4h9v13"/>',
  surprise: '<path d="M12 3l2 6.5 6.5 2.5-6.5 2.5L12 21l-2-6.5L3.500 12 10 9.500z"/>',
};

// The actions of a kit on an arc over the whole cluster (under it when there is no room above), with its counts.
export function makeArc({ actions }) {
  const arc = document.createElement('div');
  arc.className = 'atlas__arc';
  arc.hidden = true;
  arc.setAttribute('role', 'group');
  arc.innerHTML = `${actions.map((a, i) => `<button type="button" data-act="${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[a.icon]}</svg>${a.label}</button>`).join('')}<p></p>`;
  document.body.append(arc);
  const buttons = [...arc.querySelectorAll('button')], caption = arc.querySelector('p');
  let timer = 0, subject = null;
  const api = {
    get open() { return !arc.hidden; },
    show(area, place, text) {
      clearTimeout(timer);
      subject = area;
      arc.hidden = false;
      arc.setAttribute('aria-label', text);
      caption.textContent = text;
      const R = Math.max(90, Math.min(place.r + 22, 260)), up = place.y - R > 130;
      const x = Math.max(200, Math.min(innerWidth - 200, place.x)), y = Math.max(R + 130, Math.min(innerHeight - R - 90, place.y));
      arc.style.transform = `translate(${up ? x : Math.max(200, Math.min(innerWidth - 200, place.x))}px,${up ? Math.max(R + 100, place.y) : y}px)`;
      const spread = Math.min(1.1, 150 / R); // wide enough apart that the labels never touch
      buttons.forEach((b, i) => {
        const turn = (i - (buttons.length - 1) / 2) * spread;
        b.style.setProperty('--x', `${Math.sin(turn) * R}px`);
        b.style.setProperty('--y', `${(up ? -1 : 1) * Math.cos(turn) * R}px`);
        b.style.setProperty('--i', i);
      });
      caption.style.top = `${up ? -R - 58 : R + 36}px`;
    },
    hide() { clearTimeout(timer); timer = setTimeout(api.close, ARC_HIDE_MS); },
    close() { clearTimeout(timer); arc.hidden = true; },
  };
  arc.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { api.close(); actions[b.dataset.act].run(subject); } });
  arc.addEventListener('pointerenter', () => clearTimeout(timer));
  arc.addEventListener('pointerleave', api.hide);
  return api;
}
