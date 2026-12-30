// The space scene of the atlas, on one 2D canvas over a starfield: every piece is its own object, painted once into a
// sprite (spheres and the black hole by a WebGL fragment shader, the rest by art.js) and animated by moving the sprite.
// It is its own world, so nothing here reads the theme. thingFor() and hashName() have no DOM.
import { SPRITES, BEINGS, TOWNS, LENSES, MOONLETS, seeded, glow } from './art.js';
import { SILHOUETTES } from './silhouettes.js';

export const PORTRAIT_HALF = 1.9; // how far a creature's portrait reaches, in its object's radii
export const LEAD = 'creature-trex'; // the creatures' hero, the one portrait drawn for the title screen

export function hashName(name) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return h;
}

const PLANETS = { // shader kind, two surface colours and the atmosphere's
  gas: [0, '#e2bd8c', '#8a4f2e', '#ffd9a8'], storm: [0, '#8fb8e8', '#33508f', '#a8d0ff'], rocky: [1, '#b9684a', '#5e2f25', '#e69a7a'],
  ice: [2, '#e4f4f8', '#6fa8bd', '#bfeaff'], ringed: [3, '#e6d3a4', '#9b8256', '#f3e3b8'], ocean: [4, '#1f5b93', '#5f7d46', '#8fc8ff'], dune: [5, '#d99a4e', '#7a4a24', '#ffc98a'],
};
const SPECTRA = [['#dce6ff', '#4f74ff'], ['#e8f0ff', '#7ea6ff'], ['#ffffff', '#b9ccff'], ['#fffdf0', '#ffe9a8'], ['#fff0b0', '#ffb72e'], ['#ffd9a0', '#ff7a1c'], ['#ffb99a', '#e0401c']]; // O B A F G K M
// what each kit's pieces are; a kit added later gets planets
const FAMILY = {
  foundations: ['blackhole'], layouts: Object.keys(PLANETS), components: ['dart', 'freighter', 'station', 'cruiser'], motion: ['comet', 'ufo'],
  dataviz: ['star'], networks: ['dyson'], fields: ['nebula'], materials: ['asteroid'], type: ['jelly', 'watcher', 'tesseract'], instruments: ['satellite', 'probe'],
  creatures: ['helmet'], structures: ['settlement'], evidence: ['lens'], vehicles: ['wheel'], craft: ['airship'], scifi: ['walker'], nature: ['moonlet'],
};

// what stands at the middle of each kit, and the colour of the light around it
const HEROES = { layouts: 'ringed', components: 'station', motion: 'ufo', dataviz: 'star', networks: 'dyson', fields: 'nebula', materials: 'asteroid', type: 'watcher', instruments: 'satellite', creatures: 'helmet', structures: 'settlement', evidence: 'lens', vehicles: 'wheel', craft: 'airship', scifi: 'walker', nature: 'moonlet' };
const HUES = { layouts: 32, components: 205, motion: 150, dataviz: 20, networks: 46, fields: 290, materials: 24, type: 270, instruments: 222, creatures: 100, structures: 240, evidence: 180, vehicles: 8, craft: 175, scifi: 325, nature: 130 };
// What one piece looks like, from its name and kit alone, so it stays the same as the library grows. `index` is its
// place among its kit's names, which spreads a kit evenly over its variants.
export function thingFor(id, kit, index, hero = false) {
  const h = hashName(id), family = FAMILY[kit] ?? FAMILY.layouts;
  const kind = (hero && HEROES[kit]) || family[index % family.length];
  const thing = { kind, seed: h % 9973, family: kit, ...(kind === 'settlement' && { variant: index % TOWNS }), ...(kind === 'lens' && { variant: index % LENSES }), ...(kind === 'moonlet' && { variant: index % MOONLETS }) };
  if (PLANETS[kind]) return { ...thing, sphere: PLANETS[kind] };
  if (kind === 'star') {
    const [a, b] = SPECTRA[h % SPECTRA.length];
    return { ...thing, sphere: [7, a, b, b], binary: h % 4 === 0, scale: .72 + ((h >>> 8) % 60) / 100 };
  }
  return thing;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const SPRITE_PX = 256, HERO_PX = 384, HOLE_PX = 512, HOLE_HALF = 4.2, RING_HALF = 2.35, STAR_HALF = 2.6, PLANET_HALF = 1.35;

const VERTEX = `attribute vec2 corner; uniform float half_; varying vec2 v;
void main() { v = corner * half_; gl_Position = vec4(corner, 0.0, 1.0); }`;

const FRAGMENT = `precision highp float;
varying vec2 v;
uniform float radius, kind, seed, time;
uniform vec3 colA, colB, air, light;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
float craters(vec3 p) { // a bowl with a raised rim in some of the cells around p
  vec3 i = floor(p); float h = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = i + vec3(float(x), float(y), float(z));
    float size = 0.2 + 0.35 * hash(c + 7.1);
    float d = length(p - c - vec3(hash(c), hash(c + 3.3), hash(c + 5.9))) / size;
    if (hash(c + 9.7) > 0.45 && d < 1.35) h += d < 1.0 ? (d * d - 1.0) * 0.55 + 0.1 * d : 0.45 * (1.35 - d);
  }
  return h;
}
vec3 surface(vec3 p) {
  vec3 q = p + seed;
  if (kind < 0.5 || (kind > 2.5 && kind < 3.5)) { // gas giant: warped latitude bands and a storm
    float warp = fbm(q * 2.6);
    float lat = p.y * 9.0 + (warp - 0.5) * 3.2;
    vec3 c = mix(colB, colA, 0.5 + 0.32 * sin(lat) + 0.18 * sin(lat * 2.7 + seed));
    c = mix(c, vec3(1.0, 0.95, 0.86), smoothstep(0.62, 0.8, fbm(vec3(q.x * 3.0, lat, q.z * 3.0))) * 0.45);
    float storm = length((p - normalize(vec3(0.35, -0.32, 0.88))) * vec3(1.0, 2.0, 1.0));
    return mix(c, colB * 1.15, smoothstep(0.3, 0.12, storm + 0.08 * warp) * step(kind, 0.5));
  }
  if (kind < 1.5) { // cratered rock
    float h = fbm(q * 2.4);
    return mix(colB, colA, smoothstep(0.3, 0.72, h)) * (0.85 + 0.3 * fbm(q * 9.0)) + (craters(q * 3.4) + 0.5 * craters(q * 7.5)) * 0.3;
  }
  if (kind < 2.5) { // ice with blue fractures
    float ridge = 1.0 - abs(noise(q * 4.0 + fbm(q * 3.0) * 2.0) * 2.0 - 1.0);
    return mix(mix(colA, colB, smoothstep(0.35, 0.75, fbm(q * 2.0)) * 0.7), colB * 0.7, smoothstep(0.86, 0.99, ridge));
  }
  if (kind < 4.5) { // seas, land, ice caps and weather
    float h = fbm(q * 2.2 + fbm(q * 4.0));
    vec3 c = mix(colA * (0.6 + 0.6 * h), mix(colB, vec3(0.72, 0.62, 0.45), smoothstep(0.62, 0.75, h)), smoothstep(0.52, 0.55, h));
    c = mix(c, vec3(0.93), smoothstep(0.78, 0.86, abs(p.y) + 0.1 * h));
    return mix(c, vec3(1.0), smoothstep(0.52, 0.78, fbm(q * vec3(3.0, 6.0, 3.0))) * 0.8);
  }
  float h = fbm(q * vec3(2.0, 5.0, 2.0) + fbm(q * 3.0)); // dunes and dust
  return mix(colB, colA, smoothstep(0.3, 0.7, h)) * (0.9 + 0.2 * noise(q * 20.0));
}
// hot gas of an accretion disk: streaks that turn faster near the middle
vec3 disk(float r, float a) {
  float swirl = a + time * 2.2 / (r * sqrt(r)) + r * 0.9;
  float n = fbm(vec3(cos(swirl) * 2.2, sin(swirl) * 2.2, r * 5.5));
  float streak = 0.45 + 1.1 * smoothstep(0.3, 0.75, n);
  vec3 c = mix(vec3(1.0, 0.97, 0.9), vec3(1.0, 0.55, 0.12), smoothstep(1.3, 2.2, r));
  c = mix(c, vec3(0.62, 0.14, 0.05), smoothstep(2.4, 3.8, r));
  return c * streak * (1.0 - 0.42 * cos(a)); // the side coming toward us is brighter
}
vec4 hole() {
  float d = length(v), a = atan(v.y, v.x);
  vec3 c = vec3(1.0, 0.72, 0.35) * exp(-max(0.0, d - 1.0) * 1.5) * 0.22;
  float alpha = smoothstep(1.06, 0.98, d); // the shadow
  c *= 1.0 - alpha;
  // light from behind the hole bends over the top and under the bottom
  float bent = smoothstep(1.05, 1.16, d) * smoothstep(v.y > 0.0 ? 2.15 : 1.55, 1.2, d);
  bent *= 0.35 + 0.65 * (v.y > 0.0 ? smoothstep(-0.1, 0.7, v.y / d) : 0.5 * smoothstep(0.1, 0.8, -v.y / d));
  vec3 halo = disk(1.3 + (d - 1.1) * 2.4, a * 1.0) * bent;
  c += halo; alpha = max(alpha, bent * 0.85);
  c += vec3(1.0, 0.86, 0.62) * exp(-abs(d - 1.09) * 45.0) * 0.9; // photon ring
  // the disk itself, seen nearly edge on: its near half crosses in front of the shadow
  vec2 q = vec2(v.x, v.y / 0.24);
  float r = length(q);
  float band = smoothstep(1.28, 1.5, r) * smoothstep(3.95, 2.6, r);
  if (band > 0.0 && (v.y < 0.0 || d > 1.04)) {
    vec3 gas = disk(r, atan(q.y, q.x));
    float cover = band * 0.94;
    c = c * (1.0 - cover) + gas * cover; alpha = alpha * (1.0 - cover) + cover;
  }
  return vec4(c, alpha);
}
void main() {
  float d = length(v), px = 1.6 / radius;
  vec4 col = vec4(0.0); // premultiplied: alpha 0 with colour adds light
  if (kind > 7.5) { gl_FragColor = hole(); return; }
  if (kind > 6.5) { // a star, coloured by its class
    if (d < 1.0 + px) {
      float mu = sqrt(max(0.0, 1.0 - d * d));
      vec3 n = vec3(v, mu);
      float grain = fbm(n * 7.0 + seed), spots = fbm(n * 3.0 + seed * 2.0);
      vec3 c = mix(colB, colA, pow(mu, 0.6)) * (0.8 + 0.4 * grain) * (1.0 - 0.3 * smoothstep(0.66, 0.8, spots));
      col = vec4(c, 1.0) * smoothstep(1.0 + px, 1.0 - px, d);
    }
    float out_ = max(0.0, d - 1.0), ang = atan(v.y, v.x);
    float ray = fbm(vec3(cos(ang) * 4.0, sin(ang) * 4.0, d * 1.6 + seed));
    float corona = (exp(-out_ * 5.0) * 0.8 + exp(-out_ * 2.0) * 0.8 * ray * ray) * smoothstep(2.6, 1.6, d) * step(1.0, d + px);
    col.rgb += colB * corona * (1.0 - col.a);
    gl_FragColor = col; return;
  }
  vec3 L = normalize(light);
  if (d < 1.0 + px) {
    vec2 s = v / max(1.0, d);
    vec3 n = vec3(s, sqrt(max(0.0, 1.0 - dot(s, s))));
    float tip = 0.35;
    vec3 p = vec3(n.x, n.y * cos(tip) - n.z * sin(tip), n.y * sin(tip) + n.z * cos(tip));
    p = vec3(p.x * cos(seed) + p.z * sin(seed), p.y, p.z * cos(seed) - p.x * sin(seed));
    vec3 c = surface(p) * (0.05 + 1.15 * max(0.0, dot(n, L)) * smoothstep(-0.08, 0.25, dot(n, L))); // soft terminator
    c += air * pow(1.0 - n.z, 2.5) * smoothstep(-0.3, 0.6, dot(n, L)) * 0.95;
    col = vec4(c, 1.0) * smoothstep(1.0 + px, 1.0 - px, d);
  }
  if (d > 1.0 - px) // thin atmosphere past the limb, on the day side
    col.rgb += air * exp(-(d - 1.0) * 16.0) * 0.5 * smoothstep(-0.3, 0.8, dot(v / d, L.xy)) * (1.0 - col.a);
  if (kind > 2.5 && kind < 3.5) { // rings: an ellipse, the far half behind the planet
    vec2 q = vec2(v.x * 0.94 + v.y * 0.34, v.y * 0.94 - v.x * 0.34);
    float rr = length(vec2(q.x, q.y / 0.3));
    float band = smoothstep(1.3, 1.36, rr) * smoothstep(2.25, 2.15, rr) * (1.0 - 0.85 * smoothstep(0.04, 0.0, abs(rr - 1.82)));
    if (band > 0.0 && (q.y < 0.0 || d > 1.0)) {
      float a = band * (0.35 + 0.55 * noise(vec3(rr * 24.0, seed, 0.0)));
      col = col * (1.0 - a) + vec4(mix(colB, colA, noise(vec3(rr * 11.0, 0.0, seed))), 1.0) * a;
    }
  }
  gl_FragColor = col;
}`;

const sheet = (size) => Object.assign(document.createElement('canvas'), { width: size, height: size });

// Draws one sphere or the black hole with the shader; null when there is no WebGL.
function shaderPainter() {
  const canvas = sheet(SPRITE_PX);
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`atlas shader: ${gl.getShaderInfoLog(s)}`);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`atlas shader: ${gl.getProgramInfoLog(program)}`);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(program, name);
  return ({ kind, half, size, seed = 1, time = 0, a = [1, 1, 1], b = a, air = a, light = [0, 0, 1] }) => {
    if (canvas.width !== size) canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
    for (const [name, value] of [['kind', kind], ['half_', half], ['seed', seed], ['time', time], ['radius', size / 2 / half]]) gl.uniform1f(at(name), value);
    for (const [name, value] of [['colA', a], ['colB', b], ['air', air], ['light', light]]) gl.uniform3fv(at(name), value);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return canvas;
  };
}

const SMALLEST_PX = 112;
// A picture and its halvings. Shrinking hatching in one step aliases into stripes; halving averages it into tone.
function halvings(picture) {
  const levels = [picture];
  while (levels.at(-1).width >= SMALLEST_PX * 2) {
    const from = levels.at(-1), half = sheet(from.width / 2);
    half.getContext('2d').drawImage(from, 0, 0, half.width, half.height);
    levels.push(half);
  }
  return levels;
}

const halfOf = (t) => (t.kind === 'blackhole' ? HOLE_HALF : t.kind === 'ringed' ? RING_HALF : t.kind === 'star' ? STAR_HALF : PLANET_HALF);

// Without WebGL: spheres from radial gradients, and the black hole from ellipses.
function flatSphere(c, t, light) {
  const [, a, b] = t.sphere;
  const g = c.createRadialGradient(light[0] * .5, light[1] * .5, 0, 0, 0, 1.3);
  g.addColorStop(0, a); g.addColorStop(.55, b); g.addColorStop(1, t.kind === 'star' ? b : '#0a0a12');
  if (t.kind === 'star') glow(c, 0, 0, 2.2, t.seed % 60, .5);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill();
  if (t.kind === 'ringed') { c.strokeStyle = a; c.lineWidth = .28; c.beginPath(); c.ellipse(0, 0, 1.8, .55, -.35, 0, Math.PI); c.stroke(); }
}
function flatHole(c) {
  glow(c, 0, 0, 2.4, 28, .45);
  c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill();
  for (const [rx, ry, w, from, to] of [[1.35, 1.35, .22, Math.PI, 0], [2.6, .62, .5, 0, Math.PI]]) {
    c.strokeStyle = '#ffb45a'; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, from, to || Math.PI * 2); c.stroke();
  }
}

export function makeSky(starCanvas, canvas) {
  const ctx = canvas.getContext('2d'), shader = shaderPainter();
  const sprites = new Map(), holeSheet = sheet(HOLE_PX);
  const stills = new Map(); // creature id -> its portrait (portraits.js), shown in place of its silhouette
  const shapes = new Map(Object.entries(SILHOUETTES).map(([id, src]) => [id, Object.assign(new Image(), { src })]));
  let dpr = 1, holeAt = '';

  function sprite(t) {
    if (t.kind === 'helmet') {
      const id = t.key.replace('portrait:', ''), px = PORTRAIT_HALF * 2 * t.r * dpr;
      // the smallest halving that is not stretched to fill its place
      const still = stills.get(id)?.findLast((level) => level.width >= px * .8) ?? stills.get(id)?.[0] ?? shapes.get(id);
      if (still) return { el: still, half: PORTRAIT_HALF };
    }
    let s = sprites.get(t.key);
    if (s) return s;
    const art = SPRITES[t.kind], half = art ? art.half : halfOf(t);
    const px = t.hero ? HERO_PX : SPRITE_PX, el = sheet(px), c = el.getContext('2d');
    const flat = [t.light[0], -t.light[1]]; // canvas axes
    const length = Math.hypot(...flat) || 1;
    if (art) {
      c.translate(px / 2, px / 2);
      c.scale(px / 2 / half, px / 2 / half);
      c.lineWidth = .02;
      art.paint(c, seeded(t.seed), [flat[0] / length, flat[1] / length], (t.seed * 47) % 360, t.variant);
    } else if (shader) {
      const [kind, a, b, air] = t.sphere;
      c.drawImage(shader({ kind, half, size: px, seed: (t.seed % 997) / 37, a: rgb(a), b: rgb(b), air: rgb(air), light: t.light }), 0, 0);
    } else {
      c.translate(px / 2, px / 2);
      c.scale(px / 2 / half, px / 2 / half);
      flatSphere(c, t, flat);
    }
    sprites.set(t.key, s = { el, half });
    return s;
  }
  const stampOn = (ctx, s, x, y, r, turn = 0, stretch = 1) => {
    const half = s.half * r;
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(1, stretch);
    ctx.drawImage(s.el, -half, -half, half * 2, half * 2);
    ctx.restore();
  };

  function thing(t, time, ctx) {
    const { x, y, r, kind, seed } = t, phase = seed % 628 / 100;
    const stamp = (...args) => stampOn(ctx, ...args);
    if (kind === 'blackhole') {
      // the costliest thing to paint, so it is painted at the size it shows and ten times a second
      const px = Math.min(HOLE_PX, Math.max(128, Math.round(r * HOLE_HALF * 2 * dpr / 64) * 64)), at = `${px}:${Math.floor(time * 10)}`;
      if (at !== holeAt) {
        holeAt = at;
        if (holeSheet.width !== px) holeSheet.width = holeSheet.height = px;
        const c = holeSheet.getContext('2d');
        c.clearRect(0, 0, px, px);
        if (shader) c.drawImage(shader({ kind: 8, half: HOLE_HALF, size: px, time }), 0, 0);
        else { c.save(); c.translate(px / 2, px / 2); c.scale(px / 2 / HOLE_HALF, px / 2 / HOLE_HALF); flatHole(c); c.restore(); }
      }
      return stamp({ el: holeSheet, half: HOLE_HALF }, x, y, r, -.12);
    }
    if (BEINGS[kind]) {
      const breathe = 1 + .06 * Math.sin(time * 1.1 + phase);
      ctx.save(); ctx.translate(x, y + Math.sin(time * .6 + phase) * r * .1); ctx.scale(r * breathe, r * breathe);
      BEINGS[kind](ctx, time + phase, seed);
      return ctx.restore();
    }
    const s = sprite(t);
    if (kind === 'ufo') return stamp(s, x + Math.sin(time * .9 + phase) * r * .25, y + Math.sin(time * 2.3 + phase) * r * .16, r, Math.sin(time * 1.6 + phase) * .2);
    if (kind === 'comet') return stamp(s, x, y, r, Math.atan2(-t.light[1], t.light[0]) + Math.PI, 1 + .08 * Math.sin(time * 5 + phase)); // tails point away from the centre
    if (kind === 'asteroid') return stamp(s, x, y, r * 1.2, time * (.08 + seed % 7 / 40) * (seed % 2 ? 1 : -1) + phase);
    if (kind === 'nebula') return stamp(s, x, y, r * (t.hero ? 2.1 : 1.6), time * .025 * (seed % 2 ? 1 : -1) + phase);
    if (kind === 'dyson') return stamp(s, x, y, r * (1 + .03 * Math.sin(time * 2 + phase)), Math.sin(time * .2 + phase) * .25);
    if (kind === 'star') {
      const size = r * t.scale * (1 + .025 * Math.sin(time * 2.4 + phase));
      if (!t.binary) return stamp(s, x, y, size);
      const a = time * .5 + phase, dx = Math.cos(a) * r * .75, dy = Math.sin(a) * r * .3;
      const pair = [() => stamp(s, x + dx, y + dy, size * .66), () => stamp(s, x - dx, y - dy, size * .42)];
      return (dy > 0 ? pair.reverse() : pair).forEach((draw) => draw());
    }
    // the lead stands in a light of its own, like the other kits' heroes
    if (kind === 'helmet' && t.hero) glow(ctx, x, y, r * 2.2, 190, .34);
    // a helmet tumbles slowly as it drifts; a settlement turns only enough to show it floats
    if (kind === 'helmet') return stamp(s, x + Math.sin(time * .37 + phase) * r * .12, y + Math.sin(time * .53 + phase) * r * .14, r, Math.sin(time * .29 + phase) * .28);
    if (kind === 'settlement') return stamp(s, x, y + Math.sin(time * .4 + phase) * r * .05, r, Math.sin(time * .18 + phase) * .07);
    if (s.half === PLANET_HALF || s.half === RING_HALF) return stamp(s, x, y, r);
    // ships, stations and satellites ride slowly, each at its own heading
    const tilt = kind === 'station' || kind === 'satellite' || kind === 'probe' ? .35 : .28;
    ctx.save(); ctx.translate(x, y + Math.sin(time * .8 + phase) * r * .09);
    const ship = kind === 'dart' || kind === 'cruiser' || kind === 'freighter';
    const turn = (ship && t.heading !== undefined ? t.heading : Math.sin(phase * 7) * tilt) + Math.sin(time * .35 + phase) * .06;
    ctx.rotate(turn);
    ctx.drawImage(s.el, -s.half * r, -s.half * r, s.half * r * 2, s.half * r * 2);
    ctx.restore();
    if (ship) // the engines flicker
      glow(ctx, x - Math.cos(turn) * r, y - Math.sin(turn) * r, r * (.26 + .07 * Math.sin(time * 17 + phase)), kind === 'freighter' ? 28 : 208, .6);
    return undefined;
  }

  const paintStars = stars(starCanvas), wash = sheet(1);
  let washed = '';
  const soft = (c, x, y, r, inner, outer) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, inner); g.addColorStop(.45, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const random = seeded(77), dust = Array.from({ length: 70 }, () => ({ x: random(), y: random(), z: .05 + random() ** 2 * .45 }));
  return {
    resize(width, height) {
      dpr = Math.min(1.5, devicePixelRatio || 1); // more pixels cost frame time and add little
      canvas.width = width * dpr; canvas.height = height * dpr;
      paintStars(width, height, dpr);
    },
    // One object by itself in the middle of a canvas, lit from the upper left.
    portrait(target, look, id, time) {
      const c = target.getContext('2d'), half = halfOf(look), reach = look.kind === 'helmet' ? PORTRAIT_HALF : SPRITES[look.kind]?.half ?? (BEINGS[look.kind] ? 1.5 : half);
      c.clearRect(0, 0, target.width, target.height);
      const r = Math.min(target.width, target.height) / 2 / (look.binary ? 2.2 : Math.min(reach, 2.6));
      // the black hole is wider than tall, so it fills the width
      thing({ ...look, key: `portrait:${id}`, light: [-.6, .5, .6], x: target.width / 2, y: target.height / 2, r: look.kind === 'blackhole' ? target.width / 8.2 : r }, time, c);
    },
    still(id, picture) { stills.set(id, halvings(picture)); },
    clearStills() { stills.clear(); },
    ready: Promise.all([...shapes.values()].map((image) => image.decode())),
    // Positions changed, so the light on each thing did too.
    forget() { sprites.clear(); },
    draw({ width, height, time, strings, things, halos, centre, pan }) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingQuality = 'high'; // hatching shimmers into stripes when it is shrunk carelessly
      ctx.lineWidth = 1;
      // the far stars barely move, the near dust moves more: depth
      starCanvas.style.transform = `scale(1.08) translate(${Math.max(-30, Math.min(30, -pan.x * .02))}px,${Math.max(-20, Math.min(20, -pan.y * .02))}px)`;
      // the glows are soft, so they are painted small, and only again when the view moves
      const key = [width, height, centre.x, centre.y, centre.r].map(Math.round).join();
      if (key !== washed) {
        washed = key;
        wash.width = Math.max(1, width >> 2); wash.height = Math.max(1, height >> 2);
        const w = wash.getContext('2d');
        w.scale(wash.width / width, wash.height / height);
        w.globalCompositeOperation = 'lighter';
        soft(w, centre.x, centre.y, centre.r, 'rgba(255,168,80,.2)', 'rgba(190,90,60,.06)'); // the light of the black hole
        for (const h of halos) soft(w, h.x, h.y, h.r, `hsla(${HUES[h.area] ?? 220},80%,55%,.14)`, `hsla(${(HUES[h.area] ?? 220) + 25},70%,40%,.06)`);
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(wash, 0, 0, width, height);
      for (const d of dust) {
        const x = ((d.x * (width + 80) - pan.x * d.z + time * 2 * d.z) % (width + 80) + width + 80) % (width + 80) - 40;
        const y = ((d.y * (height + 80) - pan.y * d.z) % (height + 80) + height + 80) % (height + 80) - 40;
        ctx.fillStyle = `rgba(190,210,255,${.1 + d.z * .5})`;
        ctx.beginPath(); ctx.arc(x, y, .5 + d.z * 3, 0, 7); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(150,200,255,.28)'; // constellation lines
      for (const points of strings) { ctx.beginPath(); points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); }
      for (const t of things) {
        const reach = t.r * 5;
        if (t.x + reach < 0 || t.y + reach < 0 || t.x - reach > width || t.y - reach > height) continue;
        ctx.globalAlpha = t.dim ? .2 : 1;
        if (t.glow) glow(ctx, t.x, t.y, t.r * (t.kind === 'blackhole' ? 4.5 : 2.6), 44, .75 * t.glow);
        thing(t, time, ctx);
        ctx.globalAlpha = 1;
      }
    },
  };
}

// A sparse, fixed starfield with a faint band of dust, painted once for each size.
function stars(canvas) {
  const ctx = canvas.getContext('2d');
  return (width, height, dpr) => {
    canvas.width = width * dpr; canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rnd = seeded(20);
    for (let i = 0; i < 46; i++) {
      const t = rnd(), x = t * width, y = height * (.85 - .7 * t) + (rnd() - .5) * height * .3, r = 60 + rnd() * 150;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `hsla(${215 + rnd() * 75},60%,45%,.045)`); g.addColorStop(1, 'hsla(230,60%,40%,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < Math.min(1100, width * height / 1700); i++) {
      const bright = rnd() ** 4;
      ctx.fillStyle = `rgba(${rnd() > .8 ? '255,226,190' : '205,222,255'},${.18 + .7 * bright})`;
      ctx.beginPath(); ctx.arc(rnd() * width, rnd() * height, .3 + 1.1 * bright, 0, 7); ctx.fill();
    }
  };
}
