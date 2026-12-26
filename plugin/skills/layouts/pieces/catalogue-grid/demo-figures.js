/* Sample still lifes for the demos, drawn as flat tones so they follow every theme. Not part of any piece.
   <svg data-figure="coat" role="img" aria-label="..."></svg>, then this script at the end of <body>.
   Classes: a darkest to d lightest, p is the plate colour (for openings and seams), s is a stroke in a. */
(function () {
  const floor = (y, rx) => `<ellipse class="d" cx="200" cy="${y}" rx="${rx}" ry="7"/>`;
  const coatBody = '<path class="b" d="M160 80L126 92 88 118 62 300 94 306 120 176 108 430H292L280 176 306 306 338 300 312 118 274 92 240 80Z"/>';
  const FIGURES = {
    coat: `${floor(432, 110)}${coatBody}<path class="a" d="M160 80L200 196 240 80 222 74H178Z"/><path class="p" d="M178 78L200 150 222 78Z"/><path class="c" d="M198 196h4v234h-4z"/><path class="a" d="M128 300h46v5h-46zM226 300h46v5h-46z"/>`,
    'coat-back': `${floor(432, 110)}${coatBody}<path class="a" d="M160 80Q200 100 240 80L232 74H168Z"/><path class="c" d="M108 224h184v14H108z"/><path class="c" d="M199 372h3v58h-3z"/>`,
    trousers: `${floor(432, 90)}<path class="a" d="M132 70h136l14 360h-58L200 190 176 430h-58Z"/><path class="c" d="M132 92h136v4H132zM164 100l-14 330h3l15-330zM236 100l14 330h-3l-15-330z"/>`,
    'trousers-fold': `${floor(392, 130)}<path class="a" d="M92 190h216v196H92z"/><path class="b" d="M92 150h216v40H92z"/><path class="c" d="M92 270h216v3H92zM150 160h100v4H150z"/>`,
    knit: `${floor(402, 110)}<path class="c" d="M166 96L120 112 78 156 58 372l38 6 36-176-6 198h148l-6-198 36 176 38-6-20-216-42-44-46-16Q200 128 166 96Z"/><path class="b" d="M126 382h148v18H126zM58 356l40 6-2 16-38-6zM342 356l-40 6 2 16 38-6z"/><path class="p" d="M170 98Q200 126 230 98Q200 84 170 98Z"/>`,
    'knit-detail': `<path class="c" d="M0 0h400v500H0z"/><path class="s" d="${Array.from({ length: 8 }, (_, i) => Array.from({ length: 13 }, (_, j) => `M${16 + i * 52} ${j * 40}l12 24 12-24`).join('')).join('')}"/>`,
    shirt: `${floor(412, 100)}<path class="d" d="M164 90L118 106 84 146 70 330l34 4 24-150-4 226h152l-4-226 24 150 34-4-14-184-34-40-46-16Z"/><path class="b" d="M164 90l36 24 36-24-10-14h-52zM198 114h4v296h-4z"/><path class="a" d="M197 150h6v6h-6zM197 206h6v6h-6zM197 262h6v6h-6zM197 318h6v6h-6zM224 188h34v3h-34z"/>`,
    scarf: `${floor(432, 80)}<path class="b" d="M136 90q64-40 128 0l-8 40q-56-30-112 0z"/><path class="c" d="M140 104h46l-6 300h-48zM214 104h46l10 270h-48z"/><path class="s" d="M136 404v22M148 404v22M160 404v22M172 404v22M225 374v22M237 374v22M249 374v22M261 374v22"/>`,
    bag: `${floor(402, 130)}<path class="s" d="M146 214C146 80 254 80 254 214"/><path class="a" d="M96 206h208l22 194H74Z"/><path class="b" d="M96 206h208l3 26H93Z"/><path class="c" d="M192 254h16v10h-16z"/>`,
    'bag-open': `${floor(402, 130)}<path class="a" d="M96 206h208l22 194H74Z"/><ellipse class="d" cx="200" cy="206" rx="104" ry="34"/><path class="c" d="M130 214l34-92 52 16-26 90z"/><path class="b" d="M232 222l8-112 16 2-6 112z"/><path class="a" d="M96 206q104 66 208 0l-2 14q-102 62-204 0z"/>`,
    shoe: `${floor(352, 160)}<path class="a" d="M56 250q4-40 46-52l52 40q40 26 108 40t82 40q6 22-14 30H70q-18-4-16-30z"/><path class="c" d="M56 348h282q10-2 12-10H54z"/><path class="p" d="M102 208q30 34 70 40-36 8-78-6z"/>`,
    jug: `${floor(412, 100)}<path class="s" d="M268 190c70 0 70 130 4 140"/><path class="b" d="M150 110h100l-12 70q52 46 46 130-6 90-44 100h-80q-38-10-44-100-6-84 46-130Z"/><path class="a" d="M150 110l-30-14 52 0zM150 110h100v10H150z"/><path class="c" d="M120 300q80 24 160 0v10q-80 26-160 0z"/>`,
    'jug-top': `<circle class="c" cx="200" cy="262" r="126"/><circle class="b" cx="200" cy="250" r="120"/><circle class="a" cx="200" cy="250" r="72"/><path class="b" d="M112 190l-46-30 70 4z"/><path class="s" d="M318 226q52 24 0 48"/>`,
    bowl: `${floor(372, 110)}<path class="a" d="M62 232h276q-6 112-92 130v8h-92v-8q-86-18-92-130z"/><ellipse class="c" cx="200" cy="232" rx="138" ry="22"/><ellipse class="b" cx="200" cy="236" rx="118" ry="14"/>`,
    'bowl-stack': `${floor(402, 120)}<path class="a" d="M80 312h240q-8 70-78 84h-84q-70-14-78-84z"/><path class="b" d="M96 260h208q-6 60-66 72h-76q-60-12-66-72z"/><path class="c" d="M112 214h176q-6 48-56 58h-64q-50-10-56-58z"/><ellipse class="d" cx="200" cy="214" rx="88" ry="12"/>`,
    chair: `${floor(432, 120)}<path class="a" d="M118 80h14v350h-14zM268 80h14v350h-14z"/><path class="b" d="M126 92h148v34H126zM126 164h148v12H126zM108 262h184v22H108z"/><path class="c" d="M150 284h9v128h-9zM241 284h9v128h-9zM132 364h136v7H132z"/>`,
    'chair-side': `${floor(432, 110)}<path class="a" d="M140 80h16l8 182-6 168h-14l6-168zM262 284h14l18 146h-14z"/><path class="b" d="M148 262h136v22H148z"/><path class="c" d="M132 96h16v64h-12zM158 360h116v7H158z"/>`,
    bottle: `${floor(422, 70)}<path class="c" d="M178 100h44v70q34 22 34 66v168q0 16-16 16h-80q-16 0-16-16V236q0-44 34-66z"/><path class="a" d="M176 78h48v24h-48z"/><path class="p" d="M160 272h80v70h-80z"/><path class="b" d="M174 296h52v4h-52zM182 312h36v3h-36z"/>`,
    lamp: `${floor(422, 90)}<path class="c" d="M140 96h120l44 112H96z"/><path class="a" d="M196 208h8v204h-8z"/><path class="b" d="M140 412q60-30 120 0v8H140z"/><ellipse class="d" cx="200" cy="208" rx="104" ry="8"/>`,
  };
  const ink = (pct) => `color-mix(in oklch, var(--ink) ${pct}%, var(--surface-2))`;
  const style = document.createElement('style');
  style.textContent = `svg[data-figure] .a{fill:${ink(82)}}svg[data-figure] .b{fill:${ink(60)}}svg[data-figure] .c{fill:${ink(34)}}svg[data-figure] .d{fill:${ink(13)}}` +
    `svg[data-figure] .p{fill:var(--surface-2)}svg[data-figure] .s{fill:none;stroke:${ink(70)};stroke-width:7}`;
  document.head.append(style);
  for (const svg of document.querySelectorAll('svg[data-figure]')) {
    const shapes = FIGURES[svg.dataset.figure];
    if (!shapes) throw new RangeError(`no sample figure "${svg.dataset.figure}"`);
    svg.setAttribute('viewBox', '0 0 400 500');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.innerHTML = shapes;
  }
})();
