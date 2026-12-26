// The search of the atlas: a combobox with its own panel, matching pieces, kits and tokens. Each token shows its value
// as a picture, each piece a small live view and its object. fuzzy, suggest, tokenKind and easingPath have no DOM.
import { esc } from './fleet.js';

const RESULTS_MAX = 8, THUMBS_MAX = 5, THUMB_MS = 220;
const flat = (s) => s.toLowerCase().replace(/[\s_-]+/g, ' ').trim();

// How well `query` matches `text`: its letters in order, better when together and at the start of words. 0 is no match.
export function fuzzy(query, text) {
  const q = flat(query).replaceAll(' ', ''), t = flat(text);
  if (!q) return 0;
  const joined = t.replaceAll(' ', '');
  if (joined.startsWith(q)) return 1000 - joined.length;
  const at = t.indexOf(flat(query));
  if (at >= 0) return 800 - at - t.length / 100 + (t[at - 1] === ' ' || at === 0 ? 50 : 0);
  let score = 0, from = 0, last = -2;
  for (const letter of q) {
    const i = t.indexOf(letter, from);
    if (i < 0) return 0;
    score += i === last + 1 ? 8 : i === 0 || t[i - 1] === ' ' ? 6 : 1;
    last = i; from = i + 1;
  }
  return score >= q.length * 3 ? score : 0; // scattered single letters are noise
}

// At most eight results in groups. A query starting with -- or "token:" asks only for tokens.
export function suggest(query, { pieces, kits, tokens }) {
  const wanted = query.trim().match(/^(?:token:\s*|(?=--))(.*)$/i);
  const q = wanted ? wanted[1].replace(/^-+/, '') : query;
  const best = (items, name, limit) => items.map((item) => [wanted && !q ? 1 : fuzzy(q, name(item)), item]).filter(([score]) => score)
    .sort((a, b) => b[0] - a[0] || (name(a[1]) < name(b[1]) ? -1 : 1)).slice(0, limit).map(([, item]) => item);
  const found = [
    ['Pieces', 'piece', wanted ? [] : best(pieces, (p) => p.title, 5)],
    ['Kits', 'kit', wanted ? [] : best(kits, (k) => k.title, 2)],
    ['Tokens', 'token', best(tokens, (t) => t.slice(2), RESULTS_MAX)],
  ];
  let room = RESULTS_MAX;
  return found.map(([label, type, items]) => { const take = items.slice(0, room); room -= take.length; return { label, type, items: take }; }).filter((g) => g.items.length);
}

export function tokenKind(name, value) {
  if (/^--dur/.test(name)) return 'duration';
  if (/^--ease/.test(name)) return 'easing';
  if (/^--font/.test(name)) return 'font';
  if (/^--(text|weight|leading|tracking)/.test(name)) return 'type';
  if (/^--radius/.test(name)) return 'radius';
  if (/^--shadow/.test(name)) return 'shadow';
  if (/^--space/.test(name)) return 'space';
  if (name === '--border-w' || name === '--frame' || /rule/.test(name)) return 'line';
  return /^(#|rgb|hsl|oklch|oklab|lab|lch|color)/i.test(value.trim()) ? 'colour' : 'value';
}

// An easing as an SVG path in a 40 by 24 box, from cubic-bezier() or linear(); '' when it is neither.
export function easingPath(value) {
  const bezier = value.match(/cubic-bezier\(([^)]+)\)/);
  const at = (x, y) => `${+(x * 40).toFixed(2)} ${+(22 - y * 18).toFixed(2)}`;
  if (bezier) {
    const [a, b, c, d] = bezier[1].split(',').map(Number);
    return `M${at(0, 0)}C${at(a, b)} ${at(c, d)} ${at(1, 1)}`;
  }
  const linear = value.match(/linear\(([^)]+)\)/);
  if (!linear) return '';
  const stops = linear[1].split(',').map((s) => s.trim().split(/\s+/));
  return `M${stops.map(([y, x], i) => at(x ? parseFloat(x) / 100 : i / (stops.length - 1), Number(y))).join('L')}`;
}

function picture(token) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const kind = tokenKind(token, value), v = `var(${token})`;
  const inner = {
    colour: `<i class="sw" style="background:${v}"></i>`,
    duration: `<i class="dur"><b style="animation-duration:max(${v},1ms)"></b></i>`,
    easing: `<svg viewBox="0 0 40 24"><path d="${esc(easingPath(value))}"/></svg>`,
    font: `<i class="ff" style="font-family:${v}">Ag</i>`,
    type: `<i class="ff" style="${/weight/.test(token) ? 'font-weight' : /text/.test(token) ? 'font-size' : /leading/.test(token) ? 'line-height' : 'letter-spacing'}:${v}">Ag</i>`,
    radius: `<i class="box" style="border-radius:${v}"></i>`,
    shadow: `<i class="box box--shade" style="box-shadow:${v}"></i>`,
    space: `<i class="bar" style="width:${v}"></i>`,
    line: `<i class="rule" style="border-top:${token === '--frame' ? v : `${/border-w/.test(token) ? v : '2px'} solid currentColor`}"></i>`,
    value: '<i class="dot"></i>',
  }[kind];
  return `<span class="find__pic" aria-hidden="true">${inner}</span><span class="find__name">${token}<small>${esc(value.length > 34 ? `${value.slice(0, 33)}…` : value)}</small></span>`;
}

/* data() gives {pieces:[{id,title,kit}], kits:[{id,title,count}], tokens}; portrait(canvas,id) paints a piece's object;
   source(frame,id,specimen) loads its demo; preview(id) shows a highlighted piece on the chart; choose(type,id) goes. */
export function makeSearch(root, { data, portrait, source, preview, choose, status }) {
  const input = root.querySelector('input'), list = root.querySelector('[role=listbox]'), opener = root.querySelector('.find__open');
  let options = [], at = -1, timer = 0;

  const expand = (on) => root.classList.toggle('open', on);
  function close() {
    clearTimeout(timer);
    list.hidden = true; list.replaceChildren(); options = []; at = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  function highlight(i, show = true) {
    if (!options.length) return;
    options[at]?.setAttribute('aria-selected', 'false');
    at = (i + options.length) % options.length;
    const el = options[at];
    el.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', el.id);
    el.scrollIntoView({ block: 'nearest' });
    if (show && el.dataset.type === 'piece') preview(el.dataset.id);
  }
  const rows = {
    piece: (p) => `<span class="find__thumb" aria-hidden="true"></span><canvas width="56" height="56" aria-hidden="true"></canvas><span class="find__name">${esc(p.title)}<small>${esc(p.kitName)}</small></span>`,
    kit: (k) => `<canvas width="56" height="56" aria-hidden="true"></canvas><span class="find__name">${esc(k.title)}<small>${k.count} pieces</small></span>`,
    token: picture,
  };
  function render() {
    clearTimeout(timer);
    const groups = suggest(input.value, data());
    list.innerHTML = groups.map((g, n) => `<div role="group" aria-labelledby="find-g${n}"><div class="find__head" id="find-g${n}" role="presentation">${g.label}</div>${g.items.map((item, i) => {
      const id = g.type === 'token' ? item : item.id;
      return `<div role="option" id="find-${n}-${i}" aria-selected="false" data-type="${g.type}" data-id="${esc(id)}">${rows[g.type](item)}</div>`;
    }).join('')}</div>`).join('');
    options = [...list.querySelectorAll('[role=option]')];
    at = -1;
    list.hidden = !options.length;
    input.setAttribute('aria-expanded', String(!!options.length));
    input.removeAttribute('aria-activedescendant');
    status.textContent = !input.value.trim() ? '' : options.length ? `${options.length} results` : 'Nothing matches';
    for (const el of options) {
      const canvas = el.querySelector('canvas');
      if (canvas) portrait(canvas, el.dataset.type === 'kit' ? data().kits.find((k) => k.id === el.dataset.id).hero : el.dataset.id);
    }
    highlight(0, false);
    // the live views and the flight wait until the typing stops
    timer = setTimeout(() => {
      options.filter((el) => el.dataset.type === 'piece').slice(0, THUMBS_MAX).forEach((el) => {
        const frame = document.createElement('iframe');
        frame.title = ''; frame.tabIndex = -1; frame.inert = true;
        source(frame, el.dataset.id, true);
        el.querySelector('.find__thumb').append(frame);
      });
      if (options[at]?.dataset.type === 'piece') preview(options[at].dataset.id);
    }, THUMB_MS);
  }
  function go(el) {
    const { type, id } = el.dataset;
    close();
    input.value = type === 'token' ? id : '';
    if (type !== 'token') { input.blur(); expand(false); }
    choose(type, id);
  }

  opener.onclick = () => { expand(true); input.focus(); };
  input.onfocus = () => { expand(true); if (input.value) render(); };
  input.oninput = () => render();
  input.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) render(); else highlight(at + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Enter' && options[at]) { e.preventDefault(); go(options[at]); }
    else if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      if (!list.hidden) close();
      else { input.value = ''; input.blur(); expand(false); choose('none'); }
    }
  };
  list.onpointerdown = (e) => e.preventDefault(); // the input keeps focus
  list.onclick = (e) => { const el = e.target.closest('[role=option]'); if (el) go(el); };
  list.onpointermove = (e) => { const i = options.indexOf(e.target.closest('[role=option]')); if (i >= 0 && i !== at) highlight(i); };
  input.onblur = () => { close(); if (!input.value) expand(false); };

  return { close, focus() { expand(true); input.focus(); }, clear() { close(); input.value = ''; if (document.activeElement !== input) expand(false); } };
}
