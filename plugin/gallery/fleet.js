// The fleet review: a kit's pieces as live screens on a curved ring around the viewer. Drag, wheel, swipe or arrow keys
// spin it; the front screen is the real demo. At most three demos are alive on the ring, the rest show the piece's
// space object. "Every theme" deals the front piece out once per theme. wrap, pose, landing and liveSet have no DOM.
import { frameDemo, SETTLE_MS } from './previews.js';

const LIVE_MAX = 3, WARP_MS = 600, SHOWN_SIDES = 4;

// A demo that is about one animal is taller than the screen it shows on, so it is zoomed to the animal and never cut
// off at the foot; every other demo is a page, and stays one. `screen` holds the frame at its own page size.
function frameCreature(screen, frame, bar) {
  if (!frame.contentDocument?.querySelector('.creature__stage')) return;
  const page = { page_w: parseFloat(getComputedStyle(frame).width), page_h: parseFloat(getComputedStyle(screen).height) };
  frameDemo(screen, { frame, bar, ...page });
  screen.classList.add('framed'); // the object painted behind would show round the zoomed demo
}
const onDrawn = (screen, frame, bar) => {
  frameCreature(screen, frame, bar);
  setTimeout(() => { if (frame.isConnected) frameCreature(screen, frame, bar); }, SETTLE_MS); // once its scripts have drawn
};

// How far screen `d` places along sits from the front, the short way round a ring of `n`.
export const wrap = (d, n) => ((d % n) + n * 1.5) % n - n / 2;

// Where a screen `d` places from the front stands, in screen widths: sides turn inward, step back and dim.
export function pose(d) {
  const near = Math.max(-1, Math.min(1, d)), far = d - near;
  return { x: .66 * near + .24 * far, z: -.42 * Math.abs(near) - .2 * Math.abs(far), turn: -52 * near, light: Math.max(.16, 1 - .5 * Math.abs(near) - .12 * Math.abs(far)) };
}

// The screen a flick comes to rest on: `velocity` is in screens per millisecond.
export const landing = (pos, velocity) => Math.round(pos + Math.max(-6, Math.min(6, velocity * 260))) + 0; // + 0: never -0

// Which screens get a live demo: the front one and its neighbours.
export const liveSet = (front, n) => [...new Set([front, front + 1, front - 1].map((i) => ((i % n) + n) % n))].slice(0, LIVE_MAX);

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/* source(frame, id, specimen, theme) points an iframe at a demo; info(id) is {title, line, kit, uses, usedBy};
   portrait(canvas, id, seconds) paints a piece's space object; moved(id) keeps the address; full(id) opens the drawer;
   leave(id) goes back to the chart. */
export function makeFleet(dialog, { source, info, kits, kitName, piecesOf, portrait, themes, setTheme, moved, full, leave }) {
  const q = (s) => dialog.querySelector(s);
  const [warp, emblem, stage, ring, hand, dots, place, every, caption] = ['.fleet__warp', '.fleet__emblem', '.fleet__stage', '.fleet__ring', '.fleet__hand', '.fleet__kits', '.fleet__place', '.fleet__every', '.fleet__caption'].map(q);
  const still = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)'), narrow = matchMedia('(max-width: 50rem)');
  let kit = null, ids = [], screens = [], pos = 0, aim = 0, velocity = 0, front = -1, width = 0;
  let drag = null, raf = 0, before = 0, wheel = 0, warping = 0, asleep = false, dealing = [], engaged = false;

  dots.innerHTML = kits.map((k) => `<button type="button" data-kit="${k}" aria-label="${esc(kitName(k))}" title="${esc(kitName(k))}"><canvas width="64" height="64" aria-hidden="true"></canvas></button>`).join('');
  const pickKit = (area) => dots.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kit === area)));
  const at = (i) => ((i % ids.length) + ids.length) % ids.length;
  const current = () => ids[at(Math.round(aim))];

  function size() {
    const w = dialog.clientWidth, h = dialog.clientHeight, phone = narrow.matches;
    /* never taller than the stage: a wrapped header or a long caption would cut the front screen's foot off */
    const room = stage.clientHeight - 8;
    width = phone ? w - 24 : Math.min(980, w * .6, (h - 330) * 1.6, room * 1.6);
    const height = phone ? Math.min(room, Math.max(240, h - 390)) : width / 1.6;
    const logical = phone ? 390 : 1040;
    ring.style.setProperty('--w', `${width}px`);
    ring.style.setProperty('--h', `${height}px`);
    ring.style.setProperty('--lw', `${logical}px`);
    ring.style.setProperty('--lh', `${logical * height / width}px`);
    ring.style.setProperty('--s', width / logical);
  }

  function screenFor(id) {
    const el = document.createElement('div');
    el.className = 'fleet__screen';
    el.innerHTML = `<canvas width="240" height="180" aria-hidden="true"></canvas><span>${esc(info(id).title)}</span><div class="fleet__cover"></div>`;
    portrait(el.querySelector('canvas'), id);
    ring.append(el);
    return el;
  }
  function build(area) {
    kit = area;
    ids = piecesOf(area);
    ring.replaceChildren();
    screens = ids.map(screenFor);
    pickKit(area);
    front = -1;
  }

  const unload = (i) => { screens[i]?.querySelector('iframe')?.remove(); screens[i]?.style.removeProperty('background'); screens[i]?.classList.remove('framed'); };
  const reframe = () => screens.forEach((el) => { const frame = el.querySelector('iframe'); if (frame) frameCreature(el, frame, true); });
  const unloadAll = () => screens.forEach((_, i) => unload(i));
  function sync() {
    if (asleep || !hand.hidden || !dialog.open || !ids.length) return;
    const want = liveSet(at(Math.round(aim)), ids.length);
    screens.forEach((_, i) => { if (!want.includes(i)) unload(i); }); // first, so that no more than three are ever alive
    for (const i of want) {
      if (screens[i].querySelector('iframe')) continue;
      const frame = document.createElement('iframe');
      frame.title = `Demo of ${info(ids[i]).title}`;
      frame.onload = () => {
        frame.contentWindow?.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
        onDrawn(screens[i], frame, true);
      };
      source(frame, ids[i], false);
      screens[i].insertBefore(frame, screens[i].lastElementChild);
    }
    hold();
  }
  // only the front demo takes focus and clicks
  function hold() {
    screens.forEach((el, i) => {
      const mine = i === front, frame = el.querySelector('iframe');
      el.classList.toggle('front', mine);
      el.classList.toggle('engaged', mine && (engaged || !coarse.matches));
      if (frame) { frame.inert = !mine; frame.tabIndex = mine ? 0 : -1; }
    });
  }

  function describe() {
    const id = ids[front], data = info(id);
    q('h2').textContent = data.title;
    q('.fleet__line').textContent = data.line;
    place.textContent = `${kitName(kit)}, ${front + 1} of ${ids.length}`;
    const chips = (label, list) => (list.length ? `<span>${label}</span>${list.map((o) => `<button type="button" data-warp="${esc(o)}">${esc(info(o).title)}</button>`).join('')}` : '');
    q('.fleet__links').innerHTML = chips('uses', data.uses) + chips('used by', data.usedBy);
  }

  function arrange() {
    if (!ids.length) return; // still in warp
    screens.forEach((el, i) => {
      const d = wrap(i - pos, ids.length), seen = Math.abs(d) <= SHOWN_SIDES;
      el.style.display = seen ? '' : 'none';
      if (!seen) return;
      const p = pose(d);
      el.style.transform = `translate(-50%,-50%) translate3d(${p.x * width}px,0,${p.z * width}px) rotateY(${p.turn}deg)`;
      el.style.setProperty('--dim', 1 - p.light); // a shade, not transparency, so screens never show through
      el.style.zIndex = 100 - Math.round(Math.abs(d) * 10);
    });
    const now = at(Math.round(pos));
    if (now !== front) { front = now; engaged = false; describe(); hold(); }
  }

  function spin(to) {
    aim = to; velocity = 0;
    if (still.matches) { pos = aim; arrange(); rest(); }
    else wake();
  }
  function rest() {
    sync();
    moved(ids[at(Math.round(aim))]);
  }
  function frame(now) {
    raf = 0;
    if (!dialog.open) return;
    const ms = Math.min(50, now - before); before = now;
    if (!drag && !wheel && pos !== aim) {
      pos += (aim - pos) * (1 - Math.exp(-ms / 130));
      if (Math.abs(aim - pos) < .002) { pos = aim; rest(); }
      arrange();
    }
    if (ids.length && !still.matches) portrait(emblem, ids[0], now / 1000);
    if (!still.matches || pos !== aim) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (!raf && dialog.open) { before = performance.now(); raf = requestAnimationFrame(frame); }
  }

  // stars rushing toward the viewer
  function jumpDrive(done) {
    cancelAnimationFrame(warping);
    if (still.matches) return done();
    const c = warp.getContext('2d'), w = (warp.width = dialog.clientWidth), h = (warp.height = dialog.clientHeight);
    const stars = Array.from({ length: 420 }, () => ({ a: Math.random() * Math.PI * 2, d: .04 + Math.random() * .96 }));
    const start = performance.now();
    dialog.classList.add('is-warping');
    let landed = false;
    const step = (now) => {
      const t = Math.min(1, (now - start) / WARP_MS), pace = t * t * t, reach = Math.hypot(w, h) / 2;
      c.clearRect(0, 0, w, h);
      c.lineCap = 'round';
      for (const s of stars) {
        const d0 = (s.d + pace * 1.6) % 1, d1 = Math.min(1, d0 + .02 + pace * .5 * d0);
        c.strokeStyle = `rgba(${s.d > .7 ? '255,226,190' : '190,215,255'},${Math.min(1, d0 * 2.5) * (1 - Math.max(0, t - .8) * 4)})`;
        c.lineWidth = .6 + d0 * 2.2;
        c.beginPath();
        c.moveTo(w / 2 + Math.cos(s.a) * d0 * d0 * reach, h / 2 + Math.sin(s.a) * d0 * d0 * reach);
        c.lineTo(w / 2 + Math.cos(s.a) * d1 * d1 * reach, h / 2 + Math.sin(s.a) * d1 * d1 * reach);
        c.stroke();
      }
      if (t > .7 && !landed) { landed = true; done(); dialog.classList.remove('is-warping'); }
      if (t < 1) warping = requestAnimationFrame(step);
      else c.clearRect(0, 0, w, h);
    };
    warping = requestAnimationFrame(step);
  }

  // Warp to a piece in any kit.
  function jump(id) {
    closeHand(false);
    unloadAll();
    pickKit(info(id).kit);
    jumpDrive(() => {
      const area = info(id).kit;
      if (area !== kit) build(area);
      pos = aim = ids.indexOf(id);
      front = -1;
      size(); arrange(); sync(); wake();
      moved(id);
    });
  }

  function closeHand(resync = true) {
    dealing.forEach(clearTimeout); dealing = [];
    hand.hidden = true; hand.replaceChildren();
    every.setAttribute('aria-pressed', 'false');
    dialog.classList.remove('is-dealt');
    if (resync) sync();
  }
  function deal() {
    if (!ids.length) return;
    const id = ids[front];
    unloadAll();
    every.setAttribute('aria-pressed', 'true');
    dialog.classList.add('is-dealt');
    hand.hidden = false;
    hand.replaceChildren(...themes.map((theme, i) => {
      const card = document.createElement('button');
      card.type = 'button'; card.className = 'fleet__card'; card.dataset.swatch = theme;
      card.style.setProperty('--i', i);
      card.style.setProperty('--col', (i % 8) - 3.5);
      card.style.setProperty('--row', i < 8 ? -1 : 1);
      card.setAttribute('aria-pressed', String(document.documentElement.dataset.theme === theme));
      card.innerHTML = `<span class="fleet__face"></span><b>${theme}</b>`;
      card.onclick = () => { closeHand(false); setTheme(theme); };
      return card;
    }));
    // one at a time, so dealing stays smooth
    [...hand.children].forEach((card, i) => dealing.push(setTimeout(() => {
      const frame = document.createElement('iframe');
      frame.title = `${info(id).title} in ${themes[i]}`;
      frame.tabIndex = -1; frame.inert = true;
      frame.onload = () => onDrawn(card.firstElementChild, frame, false);
      source(frame, id, true, themes[i]);
      card.firstElementChild.append(frame);
    }, 120 + i * 70)));
    void hand.offsetWidth; // so that the cards start from the deck
    hand.classList.add('dealt');
    hand.firstElementChild.focus({ preventScroll: true });
  }

  function close() {
    leave(ids.length ? current() : null); // closed during the first warp there is no piece yet
  }

  every.onclick = () => (hand.hidden ? deal() : closeHand());
  q('.fleet__surprise').onclick = () => {
    const all = kits.flatMap(piecesOf).filter((id) => id !== current());
    jump(all[Math.floor(Math.random() * all.length)]);
  };
  q('.fleet__close').onclick = close;
  q('.fleet__full').onclick = () => full(current());
  q('.fleet__prev').onclick = () => spin(Math.round(aim) - 1);
  q('.fleet__next').onclick = () => spin(Math.round(aim) + 1);
  dots.onclick = (e) => { const b = e.target.closest('[data-kit]'); if (b) jump(piecesOf(b.dataset.kit)[0]); };
  caption.addEventListener('click', (e) => { const chip = e.target.closest('[data-warp]'); if (chip) jump(chip.dataset.warp); });
  dialog.oncancel = (e) => { e.preventDefault(); if (hand.hidden) close(); else closeHand(); };
  dialog.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by || !hand.hidden) return;
    e.preventDefault();
    spin(Math.round(aim) + by);
  });

  // dragging follows the finger, and letting go coasts to a screen
  stage.onpointerdown = (e) => {
    drag = { x: e.clientX, pos, moved: 0, last: e.clientX, t: performance.now(), screen: e.target.closest('.fleet__screen') };
    stage.setPointerCapture(e.pointerId);
    velocity = 0;
  };
  stage.onpointermove = (e) => {
    if (!drag) return;
    const now = performance.now(), per = width * .6;
    velocity = -(e.clientX - drag.last) / per / Math.max(8, now - drag.t);
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x));
    drag.last = e.clientX; drag.t = now;
    if (still.matches) return;
    pos = drag.pos - (e.clientX - drag.x) / per;
    arrange();
  };
  stage.onpointerup = stage.onpointercancel = (e) => {
    if (!drag) return;
    const { screen, moved: far, x } = drag;
    drag = null;
    if (far < 8) {
      const i = screens.indexOf(screen);
      if (i === front) { engaged = true; hold(); } // a tap on the front screen hands it over to the demo
      else if (i >= 0) spin(Math.round(pos + wrap(i - pos, ids.length)));
    } else if (still.matches) spin(Math.round(aim) + (e.clientX < x ? 1 : -1));
    else { const to = landing(pos, performance.now() - (e.timeStamp || 0) > 120 ? 0 : velocity); aim = to; wake(); }
  };
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (still.matches) { if (!wheel) spin(Math.round(aim) + Math.sign(by)); clearTimeout(wheel); wheel = setTimeout(() => { wheel = 0; }, 180); return; }
    clearTimeout(wheel);
    pos += Math.max(-.35, Math.min(.35, by * (e.deltaMode ? 16 : 1) / 420));
    arrange();
    wheel = setTimeout(() => { wheel = 0; aim = Math.round(pos + Math.sign(by) * .3); wake(); }, 130);
  }, { passive: false });
  new ResizeObserver(() => { if (dialog.open) { size(); arrange(); reframe(); } }).observe(stage);

  const paintDots = () => dots.querySelectorAll('button').forEach((b) => portrait(b.firstElementChild, piecesOf(b.dataset.kit)[0]));

  return {
    // Deal the front piece in every theme, once the warp has landed.
    deal() { setTimeout(() => { if (dialog.open && hand.hidden && ids.length) deal(); }, still.matches ? 0 : WARP_MS + 100); },
    get open() { return dialog.open; },
    // Open on a piece, or turn to it when already open.
    show(id) {
      if (!dialog.open) {
        kit = null; ids = []; screens = []; dialog.showModal(); size(); ring.replaceChildren(); q('.fleet__close').focus();
        paintDots();
        return jump(id);
      }
      if (ids.length && current() !== id) {
        if (info(id).kit !== kit) return jump(id);
        spin(Math.round(pos + wrap(ids.indexOf(id) - pos, ids.length)));
      }
      return undefined;
    },
    hide() {
      if (!dialog.open) return;
      cancelAnimationFrame(warping); closeHand(false); unloadAll(); dialog.close();
      dialog.classList.remove('is-warping'); screens = []; ids = []; ring.replaceChildren();
    },
    // Let go of every demo while something covers the ring, and bring them back after.
    suspend(on) { asleep = on; if (on) { closeHand(false); unloadAll(); } else sync(); },
    // The creatures' silhouettes or portraits have arrived after they were painted.
    repaint() {
      if (!dialog.open) return;
      paintDots();
      screens.forEach((el, i) => portrait(el.querySelector('canvas'), ids[i]));
    },
    // The demos wear the page's theme.
    reload() { if (dialog.open) { unloadAll(); sync(); } },
  };
}
