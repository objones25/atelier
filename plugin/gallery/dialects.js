// Dialects: one scene, every theme. A "screen" is a themed box holding a fixed-width scene scaled to fit it.
(function () {
  const THEMES = window.ATELIER_THEMES;
  const $ = (sel, root = document) => root.querySelector(sel);
  const make = (tag, cls, parent) => { const n = document.createElement(tag); n.className = cls; parent?.append(n); return n; };
  const phone = matchMedia('(max-width: 48rem)');
  const WIDTH = 960, WIDTH_PHONE = 420, PEEK_DELAY_MS = 150;
  // an overview tile is a crop: a narrower layout of each scene's most telling part, so type stays near 0.6 scale
  const WIDTH_TILE = 560;
  const widthOf = (s) => (phone.matches ? WIDTH_PHONE : s.tile ? WIDTH_TILE : WIDTH);
  // paper is the token defaults, so nothing from a saved theme leaks into a screen through inheritance
  document.documentElement.dataset.theme = 'paper';

  /* ---------- scenes: fill a cloned template, return its cleanup ---------- */
  const BUILD = [6.1, 6.4, 6.0, 6.8, 7.2, 6.9, 7.6, 8.1, 7.9, 8.4, 8.0, 8.6];
  const day = (i) => new Date(Date.UTC(2026, 10, 24 + i)).toISOString().slice(0, 10);
  const status = (svc, i) => (svc === 'Billing' && i === 21) ? { status: 'down', downtime_min: 52, note: 'Ledger lock' } : (svc === 'Search' && (i === 9 || i === 10)) ? { status: 'degraded', downtime_min: 18, note: 'Reindex' } : { status: 'ok' };
  const SERVICES = ['API', 'Search', 'Billing'].map((name) => ({ name, days: Array.from({ length: 30 }, (_, i) => ({ date: day(i), ...status(name, i) })) }));
  const LOG = [
    ['14:02:11', 'info', 'api 2026.12.24-1 promoted to 100%'],
    ['14:06:40', 'warn', 'billing canary error rate 0.8% (limit 0.5%)'],
    ['14:07:02', 'info', 'billing rollout paused by release-bot'],
    ['14:10:15', 'info', 'web 4.18.0 canary at 10%'],
    ['14:12:58', 'error', 'billing: ledger lock timeout after 30s'],
  ];
  const HOURS = Array.from({ length: 12 }, (_, i) => `${String(i * 2).padStart(2, '0')}:00`);
  const QUEUES = [['build', [4, 3, 3, 5, 11, 19, 24, 18, 15, 12, 8, 5]], ['unit tests', [2, 2, 3, 4, 9, 14, 17, 16, 11, 9, 6, 3]], ['e2e tests', [1, 1, 2, 3, 6, 8, 12, 21, 27, 19, 9, 4]],
    ['image push', [1, 1, 1, 2, 4, 6, 5, 7, 6, 4, 2, 1]], ['migrations', [0, 0, 1, 0, 2, 3, 2, 1, 4, 2, 1, 0]], ['deploy', [0, 1, 0, 1, 3, 5, 8, 6, 9, 7, 3, 1]]].map(([name, values]) => ({ name, values }));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const SCENES = {
    desk(root) {
      const [p95, open] = root.querySelectorAll('digit-readout');
      p95.value = 218; open.value = 2;
      $('.slot-kpi', root).append(atelierViz.kpiTile({ label: 'Median build time', values: BUILD, unit: 'min', digits: 1, good: 'down', range: [5.8, 7.5], period: '12 builds ago' }));
      $('.slot-uptime', root).append(atelierViz.uptimeStrip(SERVICES, { title: 'Last 30 days' }));
      const tail = logTail($('.desk__log', root), { name: 'deploys' });
      LOG.forEach(([time, level, text]) => tail.append({ time, level, text }));
      return () => tail.destroy();
    },
    article(root) {
      const notes = footnotePop(root);
      return () => notes.destroy();
    },
    settings(root) {
      // the in-page links have nowhere to scroll inside a screen
      $('.settings-page__nav', root).addEventListener('click', (e) => e.preventDefault());
      const check = formCheck($('form', root), { async onSubmit() { $('[role="status"]', root).textContent = 'Saved.'; } });
      return () => check.destroy();
    },
    charts(root) {
      const ahead = ['Jan ’27', 'Feb ’27', 'Mar ’27', 'Apr ’27'].map((t, i) => {
        const mid = [67, 69.5, 72, 74][i];
        return { t, mid, bands: [0.7, 1.4, 2.4].map((s) => [+(mid - s * (i + 1)).toFixed(1), +(mid + s * (i + 1)).toFixed(1)]) };
      });
      $('.slot-fan', root).append(atelierViz.fanChart({ history: months.map((t, i) => ({ t, value: [41, 43, 44, 47, 48, 51, 52, 55, 58, 59, 63, 65][i] })), forecast: ahead },
        { levels: [50, 80, 95], unit: 'TB', digits: 1, title: 'Object storage used', height: 230, method: 'Errors of this trend model over the previous 24 months. Sample data.' }));
      $('.slot-multiples', root).append(atelierViz.smallMultiples(QUEUES, { times: HOURS, title: 'Jobs waiting, by queue', panelHeight: 56 }));
      return () => {};
    },
  };

  /* ---------- screens ---------- */
  let content = 'desk', serial = 0;
  const screens = new Map();

  // every copy of a scene needs its own ids and radio groups
  function unique(root) {
    const n = ++serial;
    for (const el of root.querySelectorAll('[id]')) el.id += `-${n}`;
    for (const el of root.querySelectorAll('[for]')) el.htmlFor += `-${n}`;
    for (const el of root.querySelectorAll('a[href^="#"]')) el.setAttribute('href', `${el.getAttribute('href')}-${n}`);
    for (const el of root.querySelectorAll('input[type="radio"]')) el.name += `-${n}`;
  }

  function screen(parent, theme, tile = false) {
    const s = { el: make('div', 'dx-screen', parent), tile, scene: null, content: null, cleanup: null, k: 0 };
    s.el.dataset.theme = theme;
    s.watch = new ResizeObserver(() => { fit(s); const mate = s.mate?.(); if (mate) fit(mate); });
    s.watch.observe(s.el);
    screens.set(s.el, s);
    return s;
  }

  function build(s) {
    if (s.content === content) return fit(s);
    if (s.scene) { s.cleanup(); s.watch.unobserve(s.scene); s.scene.remove(); }
    s.content = content;
    s.scene = make('div', 'dx-scene');
    s.scene.append($(`#t-${content}`).content.cloneNode(true));
    unique(s.scene);
    s.scene.classList.toggle('dx-crop', s.tile && !phone.matches);
    s.scene.style.width = `${widthOf(s)}px`;
    s.el.append(s.scene);
    s.cleanup = SCENES[content](s.scene);
    s.watch.observe(s.scene);
    s.k = 0;
    fit(s);
  }

  // scale the whole scene into its box, never cropping. On a phone the box takes the scene's height instead.
  function fit(s) {
    if (!s.scene || !s.el.clientWidth) return;
    const width = widthOf(s);
    s.scene.classList.toggle('dx-crop', s.tile && !phone.matches);
    s.scene.style.width = `${width}px`;
    // two themes under a wipe share one scale, or their layouts would not line up
    const mate = s.mate?.();
    const height = Math.max(s.scene.offsetHeight, mate?.scene?.offsetHeight ?? 0), box = s.el.clientWidth;
    const k = phone.matches ? box / width : Math.min(box / width, s.el.clientHeight / height);
    s.el.style.height = phone.matches ? `${Math.ceil(height * k) + 2}px` : '';
    const x = (box - width * k) / 2, y = phone.matches ? 0 : (s.el.clientHeight - height * k) / 2;
    s.scene.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    if (k === s.k) return;
    s.k = k;
    // margin-mark measures in screen pixels; dialects.css scales its drawing back by --k, then it redraws
    s.scene.style.setProperty('--k', k);
    for (const m of s.scene.querySelectorAll('margin-mark')) m.setAttribute('seed', m.getAttribute('seed') ?? m.querySelector('mark').textContent);
  }

  /* ---------- overview: build what is near the viewport, one scene a frame ---------- */
  const grid = $('.dx-grid'), queue = new Set();
  let pumping = false;
  function pump() {
    const [s] = queue;
    if (!s) { pumping = false; document.body.dataset.ready = 'true'; return; }
    queue.delete(s);
    build(s);
    requestAnimationFrame(pump);
  }
  const want = (s) => { queue.add(s); if (!pumping) { pumping = true; requestAnimationFrame(pump); } };
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const s = screens.get(e.target);
      s.near = e.isIntersecting;
      if (s.near && s.content !== content) want(s);
    }
  }, { rootMargin: '50%' });

  const dot = (theme, parent) => { const i = make('i', 'dx-dot', parent); i.dataset.theme = theme; };
  function name(button, s) {
    const face = getComputedStyle(s.el).getPropertyValue('--font-display').split(',')[0].replace(/["']/g, '').trim();
    $('.dx-face', button).textContent = `· ${face}`;
    button.setAttribute('aria-label', `${s.el.dataset.theme} · ${face}: open this theme`);
  }
  const tiles = THEMES.map((theme) => {
    const li = make('li', 'dx-tile', grid);
    const open = make('button', 'shell dx-open', li);
    open.type = 'button';
    dot(theme, open);
    open.append(theme);
    make('span', 'dx-face', open);
    const s = screen(li, theme, true);
    name(open, s);
    s.el.inert = true;
    s.el.setAttribute('aria-hidden', 'true');
    near.observe(s.el);
    open.addEventListener('click', () => focus(theme));
    li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') peekSoon(li, theme); });
    li.addEventListener('pointerleave', unpeek);
    open.addEventListener('focus', () => { if (open.matches(':focus-visible')) peekSoon(li, theme); });
    open.addEventListener('blur', unpeek);
    return { li, open, s };
  });

  // theme stylesheets may still be loading when the tiles are made
  addEventListener('load', () => tiles.forEach((t) => name(t.open, t.s)));

  grid.addEventListener('keydown', (e) => {
    const i = tiles.findIndex((t) => t.open === document.activeElement);
    const cols = phone.matches ? 1 : 4;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    if (e.key === 'Escape') unpeek();
    if (i < 0 || !step) return;
    e.preventDefault();
    tiles[i + step]?.open.focus();
  });

  /* ---------- hover preview: one live screen that changes theme ---------- */
  const peek = $('.dx-peek');
  let peekScreen, peekTimer = 0;
  function peekSoon(li, theme) {
    clearTimeout(peekTimer);
    if (phone.matches) return;
    peekTimer = setTimeout(() => {
      peek.hidden = false;
      peekScreen ??= screen(peek, theme);
      peekScreen.el.dataset.theme = theme;
      const tile = li.getBoundingClientRect(), box = peek.getBoundingClientRect();
      const right = tile.left + tile.width / 2 < innerWidth / 2;
      const left = right ? Math.min(tile.right + 12, innerWidth - box.width - 8) : Math.max(8, tile.left - box.width - 12);
      peek.style.left = `${left}px`;
      peek.style.top = `${Math.max(8, Math.min(tile.top + tile.height / 2 - box.height / 2, innerHeight - box.height - 8))}px`;
      build(peekScreen);
    }, PEEK_DELAY_MS);
  }
  function unpeek() { clearTimeout(peekTimer); peek.hidden = true; }
  addEventListener('scroll', unpeek, { passive: true }); // not capture: log tails scroll themselves

  /* ---------- focus: one theme, or two under a wipe ---------- */
  const view = $('.dx-focus'), wipe = $('.dx-wipe'), withGroup = $('.dx-with'), none = $('.dx-none');
  const [before, after] = wipe.querySelectorAll('[data-compare]');
  let theme = THEMES[0], other = null, first, second, wiper = null;

  const swatches = THEMES.map((t) => {
    const b = make('button', 'swatch', withGroup);
    b.type = 'button';
    b.dataset.theme = t;
    b.setAttribute('aria-label', `Compare with ${t}`);
    b.onclick = () => { other = t; paint(); };
    withGroup.insertBefore(b, none);
    return b;
  });
  none.onclick = () => { other = null; paint(); };

  function paint() {
    if (other === theme) other = null;
    $('.dx-name').replaceChildren();
    dot(theme, $('.dx-name'));
    $('.dx-name').append(theme);
    for (const b of swatches) { b.setAttribute('aria-pressed', String(b.dataset.theme === other)); b.disabled = b.dataset.theme === theme; }
    none.setAttribute('aria-pressed', String(!other));
    $('.shell__theme-name', withGroup).textContent = other ? `Compare: ${other}` : 'Compare with';
    first ??= screen(before, theme);
    first.el.dataset.theme = theme;
    after.hidden = !other;
    if (other) {
      second ??= screen(after, other);
      second.el.dataset.theme = other;
      wiper ??= compareWipe(wipe, { label: 'Theme comparison' });
    } else if (wiper) {
      wiper.destroy();
      wiper = null;
    }
    $(':scope > figcaption', wipe).textContent = other ? `${theme} on the left, ${other} on the right` : 'Arrow keys change theme. Escape returns to all themes.';
    build(first);
    if (other) {
      build(second);
      first.mate = () => (other ? second : null);
      second.mate = () => first;
      fit(second);
    }
    fit(first);
  }

  function focus(t) {
    unpeek();
    theme = t;
    grid.hidden = true;
    view.hidden = false;
    paint();
    $('.dx-back').focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  function overview() {
    view.hidden = true;
    grid.hidden = false;
    for (const t of tiles) if (t.s.near && t.s.content !== content) want(t.s);
    tiles[THEMES.indexOf(theme)].open.focus();
  }
  function step(by) {
    let i = THEMES.indexOf(theme);
    do { i = (i + by + THEMES.length) % THEMES.length; } while (THEMES[i] === other);
    theme = THEMES[i];
    paint();
  }
  $('.dx-back').onclick = overview;
  $('.dx-prev').onclick = () => step(-1);
  $('.dx-next').onclick = () => step(1);
  addEventListener('keydown', (e) => {
    if (view.hidden || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || $(':popover-open')) return;
    if (e.key === 'Escape') return overview();
    // fields, sliders and charts keep their own arrows
    if (e.target.closest('input, select, textarea, [role="slider"], [role="log"], .dx-content')) return;
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (by) { e.preventDefault(); step(by); }
  });

  /* ---------- content and light/dark ---------- */
  $('.dx-content').addEventListener('change', (e) => {
    content = e.target.value;
    document.body.dataset.ready = 'false';
    if (view.hidden) { for (const t of tiles) if (t.s.near) want(t.s); } else paint();
  });
  phone.addEventListener('change', () => { for (const s of screens.values()) { s.k = 0; fit(s); } });

  const mode = $('.shell__mode'), prefersDark = matchMedia('(prefers-color-scheme: dark)');
  const dark = () => (localStorage.getItem('atelier-shell') ?? (prefersDark.matches ? 'dark' : 'light')) === 'dark';
  const shade = () => { document.body.style.colorScheme = dark() ? 'dark' : 'light'; mode.setAttribute('aria-pressed', String(dark())); };
  mode.onclick = () => { localStorage.setItem('atelier-shell', dark() ? 'light' : 'dark'); shade(); };
  prefersDark.addEventListener('change', shade);
  shade();
})();
