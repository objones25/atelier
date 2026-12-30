// The objects of the atlas, drawn procedurally on 2D canvases: ships, stations, comets, UFOs, asteroids, nebulae,
// beings, satellites, lattices, helmets, settlements, lenses, wheels, airships, walkers and planted moons. Every painter draws around (0, 0) with the object's radius as 1. `light` is the
// unit direction toward the black hole, in canvas axes, so each thing is lit from the centre of the chart.
const TAU = Math.PI * 2;

export function seeded(seed) {
  let s = (seed % 2147483646) + 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const disc = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const poly = (c, points, fill, stroke) => {
  c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.stroke(); }
};
const radial = (c, x, y, r, stops) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  return g;
};
// a metal that is bright on the side facing the light and near black away from it
const metal = (c, light, hue, sat, size = 1) => {
  const g = c.createLinearGradient(light[0] * size, light[1] * size, -light[0] * size, -light[1] * size);
  g.addColorStop(0, hsl(hue, sat, 82)); g.addColorStop(.45, hsl(hue, sat, 46)); g.addColorStop(1, hsl(hue, sat + 6, 11));
  return g;
};
export const glow = (c, x, y, r, hue, alpha = .9) => {
  c.save(); c.globalCompositeOperation = 'lighter';
  disc(c, x, y, r, radial(c, x, y, r, [[0, hsl(hue, 100, 88, alpha)], [.3, hsl(hue, 100, 62, alpha * .55)], [1, hsl(hue, 100, 50, 0)]]));
  c.restore();
};

/* ---------- ships and stations: nose toward +x ---------- */
function windows(c, rnd, x0, x1, y, n) {
  for (let i = 0; i < n; i++) if (rnd() > .3) disc(c, x0 + (x1 - x0) * i / n, y, .022, rnd() > .8 ? '#9fe3ff' : '#ffe2a0');
}
function dart(c, rnd, light, hue) {
  for (const s of [-1, 1]) poly(c, [[-.15, s * .1], [-.95, s * .78], [-.72, s * .16]], metal(c, light, hue, 22), 'rgba(0,0,0,.5)');
  poly(c, [[1.15, 0], [.25, -.2], [-.75, -.26], [-.75, .26], [.25, .2]], metal(c, light, hue, 10), 'rgba(0,0,0,.55)');
  poly(c, [[.62, 0], [.2, -.085], [-.05, 0], [.2, .085]], radial(c, .25, -.03, .4, [[0, '#d9f6ff'], [1, '#14435f']]));
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(-.7, 0); c.lineTo(-.05, 0); c.stroke();
  for (const y of [-.14, .14]) { poly(c, [[-.75, y - .08], [-.9, y - .055], [-.9, y + .055], [-.75, y + .08]], '#1a1d24'); glow(c, -.95, y, .25, 200); }
}
function freighter(c, rnd, light, hue) {
  c.fillStyle = metal(c, light, hue, 8); c.fillRect(-.85, -.07, 1.6, .14);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const x = -.62 + i * .38;
    poly(c, [[x, s * .08], [x + .32, s * .08], [x + .32, s * .4], [x, s * .4]], metal(c, light, (hue + 25 + Math.floor(rnd() * 3) * 90) % 360, 28), 'rgba(0,0,0,.6)');
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 1; k < 4; k++) c.fillRect(x + k * .08, s > 0 ? .08 : -.4, .012, .32);
  }
  poly(c, [[.62, -.22], [.95, -.14], [1.1, 0], [.95, .14], [.62, .22]], metal(c, light, hue, 12), 'rgba(0,0,0,.55)');
  windows(c, rnd, .72, 1, -.04, 5);
  poly(c, [[-.85, -.25], [-1, -.18], [-1, .18], [-.85, .25]], '#20242c');
  for (const y of [-.12, 0, .12]) glow(c, -1.03, y, .17, 28);
}
function station(c, rnd, light, hue) {
  const ring = (from, to) => {
    for (const [w, style] of [[.2, metal(c, light, hue, 14)], [.05, 'rgba(255,255,255,.25)']]) {
      c.strokeStyle = style; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, 1, .46, -.3, from, to); c.stroke();
    }
  };
  ring(Math.PI, TAU);
  c.strokeStyle = hsl(hue, 10, 40); c.lineWidth = .05;
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .4, x = Math.cos(a), y = Math.sin(a) * .46; c.beginPath(); c.moveTo(0, 0); c.lineTo(x * .955 + y * .295, y * .955 - x * .295); c.stroke(); }
  disc(c, 0, 0, .3, radial(c, light[0] * .15, light[1] * .15, .45, [[0, hsl(hue, 12, 85)], [1, hsl(hue, 20, 14)]]));
  c.fillStyle = hsl(hue, 8, 55); c.fillRect(-.035, -.72, .07, .46); c.fillRect(-.035, .26, .07, .38);
  glow(c, 0, -.74, .12, 0);
  ring(0, Math.PI);
  c.lineWidth = .02;
  for (let i = 1; i < 16; i++) { const a = i / 16 * Math.PI, x = Math.cos(a), y = Math.sin(a) * .46; disc(c, x * .955 + y * .295, y * .955 - x * .295, .022, rnd() > .35 ? '#ffe2a0' : '#38414f'); }
}
function cruiser(c, rnd, light, hue) {
  poly(c, [[1.15, .04], [-.9, -.5], [-.72, -.08], [-.9, .34]], metal(c, light, hue, 12), 'rgba(0,0,0,.55)');
  poly(c, [[1.15, .04], [-.72, -.08], [-.9, .34]], 'rgba(0,0,0,.35)');
  poly(c, [[-.2, -.26], [-.52, -.5], [-.66, -.45], [-.6, -.3]], metal(c, light, hue, 10), 'rgba(0,0,0,.5)');
  c.strokeStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 6; i++) { const x = -.6 + i * .22; c.beginPath(); c.moveTo(x, -.3 + i * .05); c.lineTo(x + .08, -.02); c.stroke(); }
  windows(c, rnd, -.55, .5, -.14, 16); windows(c, rnd, -.55, -.3, -.42, 5);
  for (const y of [-.34, -.04, .22]) glow(c, -.93, y, .2, 212);
}

/* ---------- motion ---------- */
function comet(c, rnd) { // head at the origin, tails streaming toward +x
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) { // dust tail, warm and curving
    const t = i / 70, x = t * 2.6, y = .55 * t * t + (rnd() - .5) * .5 * t;
    disc(c, x, y, .1 + .24 * t, radial(c, x, y, .1 + .24 * t, [[0, hsl(36, 90, 72, .13 * (1 - t))], [1, hsl(36, 90, 60, 0)]]));
  }
  for (let i = 0; i < 9; i++) { // ion tail, blue and straight
    const spread = (rnd() - .5) * .42, g = c.createLinearGradient(0, 0, 2.8, 0);
    g.addColorStop(0, hsl(198, 100, 78, .42)); g.addColorStop(1, hsl(210, 100, 60, 0));
    c.strokeStyle = g; c.lineWidth = .018 + rnd() * .03; c.beginPath(); c.moveTo(0, 0); c.lineTo(2.3 + rnd() * .5, spread - .12); c.stroke();
  }
  c.restore();
  glow(c, 0, 0, .62, 190, .95);
  disc(c, 0, 0, .15, '#f4fdff');
}
function ufo(c, rnd, light, hue) {
  const beam = c.createLinearGradient(0, .1, 0, 1.15);
  beam.addColorStop(0, hsl(130, 90, 70, .4)); beam.addColorStop(1, hsl(130, 90, 60, 0));
  poly(c, [[-.28, .2], [.28, .2], [.6, 1.15], [-.6, 1.15]], beam);
  c.fillStyle = radial(c, -.12, -.42, .6, [[0, 'rgba(230,255,250,.98)'], [.5, hsl(170, 70, 55, .85)], [1, hsl(200, 60, 18, .95)]]);
  c.beginPath(); c.ellipse(0, -.12, .42, .44, 0, Math.PI, TAU); c.fill();
  disc(c, 0, -.27, .09, 'rgba(8,30,24,.75)'); // the pilot
  c.beginPath(); c.ellipse(0, -.14, .055, .12, 0, 0, TAU); c.fill();
  c.fillStyle = metal(c, [light[0], -.9], hue, 14); c.beginPath(); c.ellipse(0, .02, 1.1, .3, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(0, .13, .72, .16, 0, 0, Math.PI); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .02; c.beginPath(); c.ellipse(0, -.02, .8, .17, 0, .15, Math.PI - .15); c.stroke();
  glow(c, 0, .24, .34, 140, .8);
}

/* ---------- materials and fields ---------- */
function asteroid(c, rnd, light) {
  const stretch = .68 + rnd() * .25, lumps = Array.from({ length: 6 }, () => [rnd() * TAU, rnd()]);
  const edge = Array.from({ length: 40 }, (_, i) => {
    const a = i / 40 * TAU, r = .84 + lumps.reduce((t, [p, k], n) => t + .07 * k * Math.cos(a * (n + 2) + p), 0) + (rnd() - .5) * .08;
    return [Math.cos(a) * r * 1.12, Math.sin(a) * r * stretch];
  });
  const hue = 18 + rnd() * 26, sat = 8 + rnd() * 22;
  poly(c, edge, radial(c, light[0] * .65, light[1] * .65, 1.9, [[0, hsl(hue, sat, 70)], [.4, hsl(hue, sat, 36)], [.75, hsl(hue, sat, 12)], [1, hsl(hue, sat, 5)]]));
  c.save(); c.clip();
  for (let i = 0; i < 16; i++) { // craters: a dark floor and a rim that catches the light
    const x = (rnd() - .5) * 1.7, y = (rnd() - .5) * 1.4, r = .04 + rnd() ** 3 * .28;
    disc(c, x, y, r, 'rgba(0,0,0,.34)');
    c.strokeStyle = 'rgba(255,240,220,.28)'; c.lineWidth = r * .22;
    const far = Math.atan2(-light[1], -light[0]); c.beginPath(); c.arc(x, y, r * .92, far - 1.3, far + 1.3); c.stroke();
  }
  for (let i = 0; i < 160; i++) disc(c, (rnd() - .5) * 2.2, (rnd() - .5) * 1.7, .008 + rnd() * .022, rnd() > .5 ? 'rgba(0,0,0,.35)' : 'rgba(255,240,215,.18)');
  c.restore();
}
function nebula(c, rnd) {
  const hue = [285, 190, 335, 160, 225, 18][Math.floor(rnd() * 6)];
  // a filament is a wandering curve, painted as many soft dabs
  const strand = (dabs, size, paint) => {
    let x = (rnd() - .5) * .7, y = (rnd() - .5) * .5, way = rnd() * TAU;
    for (let i = 0; i < dabs; i++) {
      way += (rnd() - .5) * .9;
      x = x * .985 + Math.cos(way) * .045; y = y * .985 + Math.sin(way) * .033;
      const r = size * (.5 + rnd()) * Math.sin((i + 1) / (dabs + 1) * Math.PI);
      disc(c, x, y, r, radial(c, x, y, r, paint()));
    }
    return [x, y];
  };
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const x = (rnd() - .5) * 1.1, y = (rnd() - .5) * .8, r = .3 + rnd() * .5; disc(c, x, y, r, radial(c, x, y, r, [[0, hsl(hue + 30 * (rnd() - .5), 80, 34, .09)], [1, hsl(hue, 80, 30, 0)]])); }
  for (let n = 0; n < 8; n++) { const tint = hue + (rnd() - .5) * 110; strand(46, .12, () => [[0, hsl(tint, 90, 62, .15)], [1, hsl(tint, 90, 45, 0)]]); }
  for (let n = 0; n < 6; n++) strand(40, .016, () => [[0, hsl(hue + 50, 100, 86, .55)], [1, hsl(hue + 50, 100, 70, 0)]]); // bright fronts
  c.restore();
  for (let n = 0; n < 5; n++) strand(38, .085, () => [[0, 'rgba(8,4,12,.55)'], [.6, 'rgba(10,5,14,.3)'], [1, 'rgba(10,5,14,0)']]); // dust lanes across it
  for (let i = 0; i < 34; i++) {
    const x = (rnd() - .5) * 1.8, y = (rnd() - .5) * 1.3, big = i < 4;
    if (big) {
      glow(c, x, y, .17, hue + 40);
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .01;
      c.beginPath(); c.moveTo(x - .18, y); c.lineTo(x + .18, y); c.moveTo(x, y - .18); c.lineTo(x, y + .18); c.stroke();
    }
    disc(c, x, y, big ? .03 : .005 + rnd() * .014, '#fff');
  }
}

/* ---------- instruments ---------- */
function panel(c, x, y, w, h, light) {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, light[0] < 0 ? '#5b86d6' : '#0e1c44'); g.addColorStop(1, light[0] < 0 ? '#0e1c44' : '#5b86d6');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.strokeStyle = 'rgba(205,220,255,.55)'; c.lineWidth = .012;
  for (let i = 0; i <= 6; i++) { c.beginPath(); c.moveTo(x + w * i / 6, y); c.lineTo(x + w * i / 6, y + h); c.stroke(); }
  for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(x, y + h * i / 2); c.lineTo(x + w, y + h * i / 2); c.stroke(); }
}
function dish(c, x, y, r, tilt, light) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.fillStyle = radial(c, light[0] * r * .5, light[1] * r * .5, r * 1.6, [[0, '#f4f6fa'], [1, '#39404f']]);
  c.beginPath(); c.ellipse(0, 0, r, r * .48, 0, 0, TAU); c.fill();
  c.strokeStyle = '#aab3c4'; c.lineWidth = .025; c.beginPath(); c.moveTo(-r * .6, 0); c.lineTo(0, -r * .75); c.lineTo(r * .6, 0); c.stroke();
  disc(c, 0, -r * .75, .045, '#ffd77a');
  c.restore();
}
function satellite(c, rnd, light) {
  c.fillStyle = '#8c95a8'; c.fillRect(-1.2, -.025, 2.4, .05);
  panel(c, -1.3, -.24, .92, .48, light); panel(c, .38, -.24, .92, .48, light);
  const foil = c.createLinearGradient(light[0] * .3, light[1] * .3, -light[0] * .3, -light[1] * .3);
  foil.addColorStop(0, '#ffe7a3'); foil.addColorStop(.5, '#b7822c'); foil.addColorStop(1, '#3a2708');
  c.fillStyle = foil; c.fillRect(-.3, -.36, .6, .72);
  c.strokeStyle = 'rgba(70,40,0,.55)'; c.lineWidth = .012;
  for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(-.3 + rnd() * .6, -.36 + rnd() * .72); c.lineTo(-.3 + rnd() * .6, -.36 + rnd() * .72); c.stroke(); }
  dish(c, 0, -.6, .34, .25 * (rnd() - .5), light);
  disc(c, .12, .14, .1, radial(c, .09, .11, .14, [[0, '#8fd6ff'], [1, '#05121f']]));
  glow(c, -.2, .42, .1, 0);
}
function probe(c, rnd, light) {
  c.strokeStyle = '#98a1b4'; c.lineWidth = .035;
  for (const [x, y] of [[1.25, .55], [-1.2, .75], [.15, 1.15]]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke(); }
  for (let i = 1; i < 9; i++) disc(c, -1.2 * i / 9, .75 * i / 9, .035, '#c7cede');
  c.fillStyle = metal(c, light, 30, 8, .3); c.fillRect(1.05, .42, .34, .26); // power source
  c.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 1; i < 5; i++) c.fillRect(1.05 + i * .068, .42, .018, .26);
  poly(c, Array.from({ length: 8 }, (_, i) => [Math.cos(i / 8 * TAU) * .34, Math.sin(i / 8 * TAU) * .24 + .08]), metal(c, light, 42, 45, .34), 'rgba(0,0,0,.5)');
  dish(c, -.06, -.34, .72, -.3, light);
  disc(c, .15, 1.15, .09, '#20293a'); glow(c, 1.25, .55, .1, 28);
}

/* ---------- networks: a star inside a lattice ---------- */
function dyson(c, rnd) {
  const hue = [42, 190, 265, 150][Math.floor(rnd() * 4)], turn = rnd() * 3, tip = .5 + rnd() * .5;
  const ring = (lat, lon) => { // a point of the sphere, turned and tipped
    const x = Math.cos(lat) * Math.cos(lon + turn), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon + turn);
    return [x, y * Math.cos(tip) - z * Math.sin(tip), y * Math.sin(tip) + z * Math.cos(tip)];
  };
  const curves = [-.9, -.45, 0, .45, .9].map((lat) => Array.from({ length: 49 }, (_, i) => ring(lat, i / 48 * TAU)))
    .concat(Array.from({ length: 6 }, (_, m) => Array.from({ length: 49 }, (_, i) => { const a = i / 48 * TAU; return ring(Math.asin(Math.sin(a)), m / 6 * Math.PI + (Math.cos(a) < 0 ? Math.PI : 0)); })));
  const draw = (front) => {
    for (const curve of curves) for (let i = 1; i < curve.length; i++) {
      const [a, b] = [curve[i - 1], curve[i]];
      if ((a[2] + b[2] > 0) !== front) continue;
      c.strokeStyle = front ? hsl(hue, 70, 78, .9) : hsl(hue, 60, 45, .45); c.lineWidth = front ? .032 : .022;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    }
  };
  draw(false); glow(c, 0, 0, .85, hue, 1); disc(c, 0, 0, .24, '#fffdf2'); draw(true);
  for (let i = 0; i < 14; i++) { const [x, y, z] = ring((rnd() - .5) * 2.4, rnd() * TAU); if (z > 0) disc(c, x, y, .035, '#fff'); }
}

/* ---------- creatures: an empty helmet, for one that silhouettes.js has no shape for yet ---------- */
function helmet(c, rnd, light) {
  const hue = Math.floor(rnd() * 360), wide = .15 + rnd() * .09;
  // the tether, trailing from the collar
  c.strokeStyle = hsl(hue, 30, 70, .75); c.lineWidth = .045; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-.45, .78); c.bezierCurveTo(-1.25, 1, -.8 - rnd() * .5, .15, -1.35, -.15 + rnd() * .5); c.stroke();
  disc(c, 0, -.05, .86, radial(c, 0, 0, .95, [[0, 'rgba(14,24,42,.96)'], [1, 'rgba(34,56,92,.9)']]));
  // the glass: a rim lit from the centre of the chart and two reflections
  c.lineWidth = .05; c.strokeStyle = 'rgba(190,225,255,.5)'; c.beginPath(); c.arc(0, -.05, .86, 0, TAU); c.stroke();
  const toward = Math.atan2(light[1], light[0]);
  c.lineWidth = .09; c.strokeStyle = 'rgba(240,250,255,.85)'; c.beginPath(); c.arc(0, -.05, .8, toward - .6, toward + .6); c.stroke();
  c.lineWidth = .06; c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(0, -.05, .66, -2.5, -1.75); c.stroke();
  poly(c, [[-.68, .56], [.68, .56], [.56, .92], [-.56, .92]], metal(c, light, hue, 16), 'rgba(0,0,0,.55)');
  for (let i = -2; i <= 2; i++) disc(c, i * .24, .74, .035, i === 0 ? hsl(hue, 90, 70) : 'rgba(0,0,0,.5)');
}

/* ---------- vehicles: a wheel rolling on its own length of rail ---------- */
function wheel(c, rnd, light) {
  const hue = Math.floor(rnd() * 360), spokes = 5 + Math.floor(rnd() * 8), tyre = .14 + rnd() * .14, lean = rnd() * TAU;
  disc(c, 0, -.08, 1, metal(c, light, hue, 10));
  disc(c, 0, -.08, 1 - tyre, '#0b0e14');
  c.lineCap = 'round'; c.strokeStyle = metal(c, light, hue, 30); c.lineWidth = .06 + rnd() * .05;
  for (let i = 0; i < spokes; i++) {
    const a = lean + i / spokes * TAU;
    c.beginPath(); c.moveTo(0, -.08); c.lineTo(Math.cos(a) * (1.02 - tyre), -.08 + Math.sin(a) * (1.02 - tyre)); c.stroke();
  }
  disc(c, 0, -.08, .24, metal(c, light, hue, 40, .24));
  disc(c, Math.cos(lean) * .12, -.08 + Math.sin(lean) * .12, .05, hsl(hue, 90, 70));
  // the rail and a few uneven sleepers
  c.fillStyle = metal(c, light, 215, 8, 1.2); c.fillRect(-1.25, .91, 2.5, .09);
  c.fillStyle = hsl(28, 25, 26);
  for (let x = -1.15; x < 1.05; x += .3 + rnd() * .18) c.fillRect(x, 1.01, .12, .1);
}

/* ---------- craft: an airship, nose toward +x ---------- */
function airship(c, rnd, light) {
  const hue = Math.floor(rnd() * 360), fat = .34 + rnd() * .18, ribs = 3 + Math.floor(rnd() * 4);
  for (const s of [-1, 1]) poly(c, [[-.75, s * fat * .5], [-1.28, s * (fat + .3)], [-1.05, s * .06]], metal(c, light, hue, 45), 'rgba(0,0,0,.5)');
  c.fillStyle = metal(c, light, hue, 14, .8); c.beginPath(); c.ellipse(0, 0, 1.18, fat, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .016;
  for (let i = 1; i <= ribs; i++) { c.beginPath(); c.ellipse(0, 0, 1.18, fat * i / (ribs + 1), 0, 0, TAU); c.stroke(); }
  const x = -.2 + rnd() * .3;
  poly(c, [[x - .3, fat * .93], [x + .3, fat * .93], [x + .18, fat + .17], [x - .22, fat + .17]], metal(c, light, hue, 24), 'rgba(0,0,0,.55)');
  for (const dx of [-.14, -.02, .1]) disc(c, x + dx, fat + .07, .03, '#ffe2a0');
}

/* ---------- scifi: a three-legged walker with a lit visor ---------- */
function walker(c, rnd, light, hue) {
  rnd(); rnd(); // a small seed's first draws are all small
  const form = Math.floor(rnd() * 3); // a dome, a flat lens or a tall pod
  const wide = [.55, .82, .34][form] + rnd() * .12, high = [.62, .34, .92][form] + rnd() * .1;
  const knee = .72 + rnd() * .3, lean = (rnd() - .5) * .3, hip = -.18, top = hip - .08 - high;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // the far leg first, thinner and darker, then the two near ones
  for (const [from, bend, foot, w] of [[lean * .5, lean * 1.4, lean * 2, .085], [-wide * .6, -knee, -knee - .22 - rnd() * .12, .13], [wide * .6, knee, knee + .22 + rnd() * .12, .13]]) {
    c.strokeStyle = metal(c, light, hue, w < .1 ? 8 : 16); c.lineWidth = w;
    c.beginPath(); c.moveTo(from, hip); c.lineTo(bend, .3 + rnd() * .12); c.lineTo(foot, 1.04); c.stroke();
    disc(c, bend, .34, w * .62, metal(c, light, hue, 30, .2));
    c.fillStyle = metal(c, light, hue, 12); c.fillRect(foot - .14, 1.01, .28, .09);
  }
  // hull over a flat belly
  c.fillStyle = metal(c, light, hue, 18);
  c.beginPath(); c.ellipse(0, hip - .08, wide + .14, high, 0, Math.PI, TAU); c.closePath(); c.fill();
  poly(c, [[-wide - .14, hip - .08], [wide + .14, hip - .08], [wide * .6, hip + .14], [-wide * .6, hip + .14]], metal(c, light, hue, 30), 'rgba(0,0,0,.5)');
  const y = hip - .08 - high * .48, lamp = (hue + 180) % 360;
  if (rnd() < .5) {
    c.strokeStyle = '#0b0e14'; c.lineWidth = .17; c.beginPath(); c.moveTo(-wide * .7, y); c.quadraticCurveTo(0, y + .1, wide * .7, y); c.stroke();
    glow(c, (rnd() - .5) * wide * .8, y + .05, .3, lamp, .95);
  } else {
    disc(c, 0, y, .17, '#0b0e14'); glow(c, 0, y, .34, lamp, .95);
  }
  c.strokeStyle = hsl(hue, 12, 62); c.lineWidth = .035;
  for (let i = 0, n = 1 + Math.floor(rnd() * 3); i < n; i++) {
    const x = (rnd() - .5) * wide, tip = top - .14 - rnd() * .12;
    c.beginPath(); c.moveTo(x * .6, top + .06); c.lineTo(x, tip); c.stroke();
    disc(c, x, tip, .045, i ? '#9fe3ff' : '#ffd98a');
  }
}

/* ---------- nature: a small moon with woods, one old tree or a range of peaks standing on it ---------- */
function pine(c, h, light, hue) {
  c.fillStyle = '#2a1c14'; c.fillRect(-.02, -h * .1, .04, h * .12);
  for (let i = 0; i < 3; i++) { // three tiers, each lit on one half
    const y = -h * (.05 + i * .28), w = h * (.27 - i * .06), top = y - h * .37;
    poly(c, [[-w, y], [w, y], [0, top]], hsl(hue, 34, light > 0 ? 15 : 34), 'rgba(0,0,0,.35)');
    poly(c, [[light > 0 ? w : -w, y], [0, y - h * .03], [0, top]], hsl(hue, 38, 48));
  }
}
function bough(c, rnd, length, width, depth) {
  c.lineWidth = width; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -length); c.stroke();
  if (!depth) return;
  for (const turn of [-.5 - rnd() * .3, .4 + rnd() * .35]) { c.save(); c.translate(0, -length); c.rotate(turn); bough(c, rnd, length * (.66 + rnd() * .14), width * .62, depth - 1); c.restore(); }
}
export const MOONLETS = 3;
function moonlet(c, rnd, light, _, variant = 0) {
  const r = [.58, .42, .58][variant], hue = 90 + rnd() * 60;
  c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = .02;
  c.translate(0, variant === 1 ? .62 : .42); // what grows stands on the upper side: trees all round read as a virus
  const stand = (a, draw) => { c.save(); c.rotate(a); c.translate(0, -r * .97); draw(light[0] * Math.cos(a) + light[1] * Math.sin(a)); c.restore(); };
  if (variant === 0) for (const a of [-1.25, 1.2, -.85, .8, -.45, .42, 0]) stand(a + (rnd() - .5) * .16, (side) => pine(c, .95 - Math.abs(a) * .34 + rnd() * .2, side, hue));
  if (variant === 1) stand((rnd() - .5) * .4, () => { c.strokeStyle = metal(c, light, 28, 26); bough(c, rnd, .4, .15, 5); });
  if (variant === 2) for (const a of [-1, .98, -.5, .52, 0]) stand(a + (rnd() - .5) * .14, (side) => {
    const h = .8 - Math.abs(a) * .36 + rnd() * .2, w = .27 + rnd() * .06, lean = (rnd() - .5) * .1;
    poly(c, [[-w, .08], [w, .08], [lean, -h]], hsl(215, 14, 24), 'rgba(0,0,0,.4)');
    poly(c, [[side > 0 ? w : -w, .08], [lean * .4, .08], [lean, -h]], hsl(215, 14, 54));
    const at = (s, k) => lean + (s * w - lean) * k;
    poly(c, [[lean, -h], [at(1, .42), -h * .52], [at(.4, .34), -h * .6], [at(0, .46), -h * .46], [at(-.45, .34), -h * .6], [at(-1, .42), -h * .52]], '#eef4fb');
  });
  disc(c, 0, 0, r, radial(c, light[0] * r * .7, light[1] * r * .7, r * 1.9, [[0, hsl(hue, 34, 62)], [.45, hsl(hue, 34, 30)], [1, hsl(hue, 40, 6)]]));
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  // woods as dark patches, then a lake
  for (let i = 0; i < 26; i++) disc(c, (rnd() - .5) * 2 * r, (rnd() - .5) * 2 * r, .03 + rnd() * .1, hsl(hue, 40, 10, .32));
  {
    const x = (rnd() - .5) * r, y = (rnd() - .3) * r, w = .13 + rnd() * .08, tilt = (rnd() - .5) * .8;
    for (const [grow, colour] of [[.02, 'rgba(0,0,0,.35)'], [0, '#5f9fbd']]) { c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, w + grow, w * .5 + grow, tilt, 0, TAU); c.fill(); }
  }
  disc(c, 0, 0, r, radial(c, light[0] * r * .7, light[1] * r * .7, r * 1.9, [[.4, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.75)']]));
  c.restore();
  if (variant === 1) stand(0, () => { c.strokeStyle = '#3a2a1e'; c.lineWidth = .05; for (const x of [-.17, -.06, .08, .19]) { c.beginPath(); c.moveTo(x * .3, -.02); c.quadraticCurveTo(x, .02, x * 1.5, .16); c.stroke(); } });
}

/* ---------- structures: a town on a rock of its own, each a different sort ---------- */
const lamp = (rnd) => (rnd() > .82 ? '#9fe3ff' : '#ffd98a');
function lights(c, rnd, x, top, w, foot, share = .5) {
  for (let y = top + .08; y < foot - .08; y += .14) for (let k = x + .05; k < x + w - .08; k += .11) {
    if (rnd() < share) { c.fillStyle = lamp(rnd); c.fillRect(k, y, .065, .075); }
  }
}
function block(c, rnd, fill, x, top, w, foot, share) { c.fillStyle = fill; c.fillRect(x, top, w, foot - top); lights(c, rnd, x, top, w, foot, share); }
// Each sort has a silhouette of its own, so they are told apart at the size the chart draws them.
const SKYLINES = [
  function towers(c, rnd, light, hue, ground) {
    for (let x = -.9; x < .7;) {
      const w = .24 + rnd() * .14, foot = ground(x + w / 2);
      block(c, rnd, metal(c, light, hue, 18), x, foot - .45 - rnd() * .9 * (1 - Math.abs(x) * .5), w, foot);
      x += w + .06;
    }
  },
  function domes(c, rnd, light, hue, ground) {
    c.strokeStyle = hsl(hue, 30, 70); c.lineWidth = .1;
    c.beginPath(); c.moveTo(-.75, ground(-.75) - .12); c.lineTo(.75, ground(.75) - .12); c.stroke();
    for (const [x, r] of [[-.62, .34], [.05, .6], [.72, .27]]) {
      const foot = ground(x);
      c.fillStyle = radial(c, x + light[0] * r * .5, foot - r * .6, r * 1.5, [[0, hsl(hue, 70, 90, .95)], [.5, hsl(hue, 60, 55, .9)], [1, hsl(hue, 50, 18, .95)]]);
      c.beginPath(); c.arc(x, foot, r, Math.PI, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = .025;
      for (const k of [.35, .7]) { c.beginPath(); c.ellipse(x, foot, r * k, r, 0, Math.PI, TAU); c.stroke(); }
      for (let i = -2; i <= 2; i++) disc(c, x + i * r * .34, foot - .08, .035, lamp(rnd));
    }
  },
  function village(c, rnd, light, hue, ground) {
    const roof = [8, 22, 165, 350][Math.floor(rnd() * 4)];
    for (const [x, w, h] of [[-.98, .42, .26], [-.5, .36, .38], [.22, .44, .3], [.7, .32, .22]]) {
      const foot = ground(x + w / 2);
      block(c, rnd, hsl(38, 30, 72), x, foot - h, w, foot, .4);
      poly(c, [[x - .07, foot - h], [x + w / 2, foot - h - .3], [x + w + .07, foot - h]], hsl(roof, 62, 48));
    }
    const foot = ground(0);
    block(c, rnd, hsl(38, 30, 80), -.1, foot - .82, .28, foot, .35);
    poly(c, [[-.16, foot - .82], [.04, foot - 1.5], [.24, foot - .82]], hsl(roof, 62, 40));
  },
  function beacon(c, rnd, light, hue, ground) {
    const foot = ground(0);
    poly(c, [[-.26, foot], [-.12, -1.05], [.12, -1.05], [.26, foot]], '#f2eee4', 'rgba(0,0,0,.5)');
    c.fillStyle = hsl(4, 70, 50);
    for (const y of [-.82, -.42]) poly(c, [[-.14 - (y + 1.05) * .09, y], [.14 + (y + 1.05) * .09, y], [.16 + (y + 1.25) * .09, y + .2], [-.16 - (y + 1.25) * .09, y + .2]], hsl(4, 70, 50));
    for (const way of [-1, 1]) poly(c, [[way * .14, -1.14], [way * 1.25, -1.42], [way * 1.25, -.86]], hsl(48, 100, 72, .3));
    glow(c, 0, -1.14, .34, 48);
    poly(c, [[-.18, -1.24], [0, -1.45], [.18, -1.24]], hsl(hue, 30, 35));
    for (const x of [-.82, .58]) block(c, rnd, metal(c, light, hue, 14), x, ground(x + .15) - .3, .3, ground(x + .15), .7);
  },
  function bridge(c, rnd, light, hue, ground) {
    const deck = -.36;
    c.strokeStyle = hsl(30, 35, 68); c.lineWidth = .11;
    for (const x of [-.68, 0, .68]) { c.beginPath(); c.moveTo(x - .34, ground(x - .34)); c.bezierCurveTo(x - .34, deck - .06, x + .34, deck - .06, x + .34, ground(x + .34)); c.stroke(); }
    c.fillStyle = hsl(30, 35, 74); c.fillRect(-1.2, deck - .08, 2.4, .13);
    for (let x = -1.05; x < .9; x += .42) {
      const h = .2 + rnd() * .3;
      block(c, rnd, metal(c, light, hue, 30), x, deck - .08 - h, .26, deck - .08, .8);
      poly(c, [[x - .04, deck - .08 - h], [x + .13, deck - .28 - h], [x + .3, deck - .08 - h]], hsl(hue + 150, 50, 45));
    }
  },
  function ziggurat(c, rnd, light, hue, ground) {
    let top = ground(0);
    for (const [half, h] of [[.98, .3], [.72, .3], [.47, .3], [.24, .3]]) {
      poly(c, [[-half, top], [-half + .1, top - h], [half - .1, top - h], [half, top]], metal(c, light, 36, 45), 'rgba(0,0,0,.55)');
      for (let x = -half + .2; x < half - .2; x += .19) { c.fillStyle = lamp(rnd); c.fillRect(x, top - h * .65, .07, .1); }
      top -= h;
    }
    glow(c, 0, top - .12, .34, 188);
  },
];
function settlement(c, rnd, light, _, variant = 0) {
  const hue = 190 + rnd() * 90, ground = (x) => .22 + .2 * x * x; // the rock's upper face curves away
  poly(c, [[-1.15, ground(-1.15)], ...[-.7, -.25, .25, .7].map((x) => [x, ground(x) - .03]), [1.15, ground(1.15)],
    [.8, .62 + rnd() * .25], [.2 + rnd() * .2, .9 + rnd() * .25], [-.45, .76 + rnd() * .3], [-.9, .66]],
    radial(c, light[0] * .6, light[1] * .6, 1.9, [[0, hsl(24, 14, 56)], [.5, hsl(250, 12, 24)], [1, hsl(250, 20, 8)]]), 'rgba(0,0,0,.5)');
  SKYLINES[variant](c, rnd, light, hue, ground);
}

/* ---------- evidence: a reading glass, each holding a different figure ---------- */
const stroke = (c, points, colour, width = .05) => {
  c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
};
const across = (n, from = -.52, to = .52) => Array.from({ length: n }, (_, i) => from + (to - from) * i / (n - 1));
const dash = (c, points, colour) => { c.setLineDash([.08, .07]); stroke(c, points, colour, .035); c.setLineDash([]); };
// drawn inside a circle of radius .72; `ink` is the data, `mark` is the finding
const FIGURES = [
  function agreement(c, rnd, ink, mark) {
    c.fillStyle = 'rgba(190,225,255,.16)'; c.fillRect(-.72, -.24, 1.44, .48);
    for (const x of across(11)) disc(c, x, (rnd() - .5) * .38, .045, ink);
    disc(c, .24, -.42, .075, mark);
  },
  function bridge(c, rnd, ink, mark) {
    [[-.5, .05, .4], [-.29, -.2, .05], [-.08, -.34, -.2], [.13, -.34, -.08], [.34, -.08, .4]].forEach(([x, top, foot], i) => { c.fillStyle = i === 3 ? mark : ink; c.fillRect(x, top, .16, foot - top); });
  },
  function cohort(c, rnd, ink, mark) {
    for (let r = 0; r < 5; r++) for (let k = 0; k < 5 - r; k++) { c.fillStyle = r === 1 && k === 2 ? mark : `rgba(226,240,255,${.95 - k * .17})`; c.fillRect(-.47 + k * .2, -.47 + r * .2, .16, .16); }
  },
  function control(c, rnd, ink, mark) {
    const points = across(9).map((x, i) => [x, i === 6 ? -.46 : (rnd() - .5) * .3]);
    for (const y of [-.29, .29]) dash(c, [[-.64, y], [.64, y]], 'rgba(190,225,255,.75)');
    stroke(c, points, ink);
    c.fillStyle = mark; c.fillRect(points[6][0] - .075, -.535, .15, .15);
  },
  function forecast(c, rnd, ink, mark) {
    const actual = across(5).map((x, i) => [x, .3 - i * .12 - (i % 2) * .1]);
    actual.slice(0, -1).forEach(([x, y]) => dash(c, [[x, y], [x + .28, y - .24 - rnd() * .12]], mark));
    stroke(c, actual, ink, .07);
  },
  function funnel(c, rnd, ink, mark) {
    for (const way of [-1, 1]) stroke(c, across(12, -.46, .6).map((x) => [x, way * .17 / (x + .72) ** .9]), 'rgba(190,225,255,.75)', .035);
    for (const x of across(8, -.3, .52)) disc(c, x, (rnd() - .5) * .2 / (x + .72), .045, ink);
    disc(c, .26, -.42, .075, mark);
  },
  function season(c, rnd, ink, mark) {
    const xs = across(11, -.66, .66), mid = (x) => -.18 * Math.sin(x * 4);
    poly(c, [...xs.map((x) => [x, mid(x) - .2]), ...xs.reverse().map((x) => [x, mid(x) + .2])], 'rgba(190,225,255,.25)');
    stroke(c, across(7, -.62, .2).map((x, i) => [x, mid(x) - i * .055]), mark, .07);
  },
  function sets(c, rnd, ink, mark) {
    [[0, 1, 2], [0, 2], [1], [0, 1]].forEach((on, col) => {
      const x = -.39 + col * .26, y = (row) => -.26 + row * .26;
      stroke(c, [[x, y(on[0])], [x, y(on.at(-1))]], col === 0 ? mark : ink);
      for (let row = 0; row < 3; row++) disc(c, x, y(row), on.includes(row) ? .085 : .04, on.includes(row) ? (col === 0 ? mark : ink) : 'rgba(190,225,255,.4)');
    });
  },
  function survival(c, rnd, ink, mark) {
    stroke(c, [[-.55, -.4], [-.34, -.4], [-.34, -.2], [-.08, -.2], [-.08, 0], [.2, 0], [.2, .22], [.55, .22]], ink, .07);
    dash(c, [[-.6, -.05], [-.08, -.05], [-.08, .46]], mark);
    for (const [x, y] of [[-.22, -.2], [.08, 0], [.4, .22]]) stroke(c, [[x, y - .08], [x, y + .08]], ink, .035);
  },
  function target(c, rnd, ink, mark) {
    stroke(c, [[-.55, -.32], [-.38, -.24], [-.2, -.2], [-.02, -.08]], ink, .07);
    dash(c, [[-.02, -.08], [.46, .36]], 'rgba(190,225,255,.8)'); dash(c, [[-.02, -.08], [.46, .02]], mark);
    stroke(c, [[.46, .02], [.46, .36]], mark); disc(c, .46, .36, .07, ink);
  },
];
function lens(c, rnd, light, hue, variant = 0) {
  const brass = 30 + rnd() * 20, turn = .55 + rnd() * .5, rim = .86;
  c.save(); c.rotate(turn);
  c.fillStyle = metal(c, light, brass, 40); c.fillRect(rim - .02, -.09, .2, .18);
  c.fillStyle = hsl(hue, 30, 22); c.fillRect(rim + .18, -.12, .36, .24);
  c.restore();
  disc(c, 0, 0, rim, radial(c, light[0] * .25, light[1] * .25, 1.15, [[0, hsl(hue + 25, 45, 30)], [1, hsl(hue + 40, 55, 9)]]));
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.scale(1.06, 1.06);
  FIGURES[variant](c, rnd, '#e6f2ff', hsl(40, 100, 64));
  c.restore();
  c.lineWidth = .13; c.strokeStyle = metal(c, light, brass, 45); c.beginPath(); c.arc(0, 0, rim, 0, TAU); c.stroke();
  const toward = Math.atan2(light[1], light[0]);
  c.lineWidth = .05; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, 0, rim - .13, toward - .5, toward + .5); c.stroke();
}
export const LENSES = FIGURES.length;

/* ---------- beings: these move, so they are drawn every frame ---------- */
function jelly(c, t, seed) {
  const hue = 250 + (seed % 110), pulse = Math.sin(t * 1.7 + seed);
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    let x = (i - 3) * .2, y = .05;
    for (let s = 1; s <= 7; s++) {
      const nx = (i - 3) * (.2 + s * .035) + Math.sin(t * 2.1 - s * .8 + i * 1.7) * .03 * s, ny = .05 + s * .19;
      c.strokeStyle = hsl(hue + s * 9, 90, 68, .8 - s * .095); c.lineWidth = .085 - s * .01; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
      [x, y] = [nx, ny];
    }
    disc(c, x, y, .028, hsl(hue + 80, 100, 82, .8));
  }
  const w = .78 + pulse * .07, h = .82 - pulse * .08;
  c.fillStyle = radial(c, 0, -.38, .95, [[0, hsl(hue + 40, 100, 86, .85)], [.5, hsl(hue, 85, 52, .5)], [1, hsl(hue - 30, 80, 35, .18)]]);
  c.beginPath(); c.moveTo(-w, .1); c.bezierCurveTo(-w, -h, w, -h, w, .1); c.quadraticCurveTo(0, -.14 + pulse * .05, -w, .1); c.fill();
  c.strokeStyle = hsl(hue + 20, 100, 80, .75); c.lineWidth = .025; c.stroke();
  for (let i = 0; i < 4; i++) disc(c, (i - 1.5) * .22, -.22 - (i % 3 === 0 ? 0 : .09), .055, hsl(hue + 100, 100, 75, .55 + .4 * Math.sin(t * 2 + i)));
  c.restore();
}
function watcher(c, t, seed) {
  const hue = 95 + (seed % 90);
  c.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * TAU + seed;
    let x = Math.cos(a) * .55, y = Math.sin(a) * .55;
    for (let s = 1; s <= 8; s++) {
      const b = a + Math.sin(t * 1.3 + i * 2.1 - s * .55) * .07 * s, d = .55 + s * .11, nx = Math.cos(b) * d, ny = Math.sin(b) * d;
      c.strokeStyle = hsl(285 - s * 6, 45, 40 - s * 2.4); c.lineWidth = .17 - s * .018; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
      [x, y] = [nx, ny];
    }
  }
  disc(c, 0, 0, .68, radial(c, -.2, -.24, .95, [[0, '#8d6aa8'], [.55, '#3a2352'], [1, '#12081f']]));
  const open = Math.min(1, Math.abs(Math.sin(t * .45 + seed)) * 9); // a rare blink
  c.save(); c.scale(1, Math.max(.06, open));
  disc(c, 0, 0, .46, radial(c, 0, 0, .46, [[0, '#fff6c2'], [.35, hsl(hue, 95, 55)], [.85, hsl(hue - 45, 90, 24)], [1, '#08060c']]));
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .012;
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * .16, Math.sin(a) * .16); c.lineTo(Math.cos(a) * .42, Math.sin(a) * .42); c.stroke(); }
  const look_ = Math.sin(t * .7 + seed) * .07;
  c.fillStyle = '#050208'; c.beginPath(); c.ellipse(look_, 0, .075, .33, 0, 0, TAU); c.fill();
  disc(c, -.14, -.16, .07, 'rgba(255,255,255,.85)');
  c.restore();
}
function tesseract(c, t, seed) { // the shadow of a turning four-cube
  const hue = 165 + (seed % 140), a = t * .4 + seed, b = t * .27;
  const points = Array.from({ length: 16 }, (_, i) => {
    let [x, y, z, w] = [0, 1, 2, 3].map((k) => (i >> k & 1) * 2 - 1);
    [x, w] = [x * Math.cos(a) - w * Math.sin(a), x * Math.sin(a) + w * Math.cos(a)];
    [y, z] = [y * Math.cos(b) - z * Math.sin(b), y * Math.sin(b) + z * Math.cos(b)];
    const k = 1.75 / (3 - w);
    [x, y, z] = [x * k, y * k, z * k];
    const p = 1 / (1 - z * .12);
    return [x * p * .74, (y * .94 - z * .33) * p * .74, w];
  });
  c.save(); c.globalCompositeOperation = 'lighter';
  glow(c, 0, 0, .95 + .1 * Math.sin(t * 1.4 + seed), hue, .55);
  for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) {
    const j = i ^ (1 << k);
    if (j < i) continue;
    const [p, q] = [points[i], points[j]], near = (p[2] + q[2] + 2) / 4;
    for (const [width, alpha] of [[.11, .14], [.032, .45 + near * .5]]) {
      c.strokeStyle = hsl(hue + near * 70, 100, 72, alpha); c.lineWidth = width; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
    }
  }
  for (const [x, y] of points) disc(c, x, y, .05, '#fff');
  c.restore();
}

// Painted once: kind -> painter(context, random, light, hue). `half` is how far it reaches, in radii.
export const SPRITES = {
  dart: { paint: dart, half: 1.3 }, freighter: { paint: freighter, half: 1.3 }, station: { paint: station, half: 1.15 }, cruiser: { paint: cruiser, half: 1.3 },
  comet: { paint: comet, half: 3 }, ufo: { paint: ufo, half: 1.25 }, asteroid: { paint: asteroid, half: 1.15 }, nebula: { paint: nebula, half: 1.45 },
  helmet: { paint: helmet, half: 1.45 }, settlement: { paint: settlement, half: 1.3 }, lens: { paint: lens, half: 1.45 },
  wheel: { paint: wheel, half: 1.3 }, airship: { paint: airship, half: 1.35 }, walker: { paint: walker, half: 1.3 }, moonlet: { paint: moonlet, half: 1.35 },
  satellite: { paint: satellite, half: 1.35 }, probe: { paint: probe, half: 1.45 }, dyson: { paint: dyson, half: 1.1 },
};
export const TOWNS = SKYLINES.length;
export const BEINGS = { jelly, watcher, tesseract }; // painted every frame: (context, seconds, seed)
