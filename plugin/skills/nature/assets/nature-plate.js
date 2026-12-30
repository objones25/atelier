/* Small helpers for the SVG pieces of the nature kit. Pure: no DOM. Attaches atelierNature.plate.
     random(seed)                          -> () => number in [0, 1), the same run for the same seed
     hachures(points, { depth, gap, seed }) -> [{ x, y, x2, y2, w }]
   A hachure starts on the polyline and runs into the band on its right (below a line drawn left to right,
   in screen coordinates), no further than `depth` from it; w is its width where it starts. Strokes come in
   clusters that share a slant, so length, weight and spacing all vary. */
(function () {
  const N = (globalThis.atelierNature ??= {});
  const STROKES_MAX = 3000;

  /* mulberry32 */
  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hachures(points, { depth, gap, seed }) {
    if (!(points?.length >= 2)) throw new RangeError('hachures: needs at least two points');
    if (!(gap > 0 && depth > 0)) throw new RangeError(`hachures: gap ${gap}, depth ${depth}`);
    const r = random(seed), marks = [];
    let left = 0, slant = 0, long = 0, at = gap * r();
    for (let i = 1; i < points.length && marks.length < STROKES_MAX; i++) {
      const [x0, y0] = points[i - 1], [x1, y1] = points[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (!len) continue;
      const tx = (x1 - x0) / len, ty = (y1 - y0) / len, nx = -ty, ny = tx;
      while (at < len && marks.length < STROKES_MAX) {
        if (!left) { left = 2 + Math.floor(r() * 5); slant = 0.45 + r() * 0.55; long = 0.5 + r() * 0.5; }
        const d = depth * long * (0.55 + r() * 0.45), x = x0 + tx * at, y = y0 + ty * at;
        marks.push({ x, y, x2: x + (nx - tx * slant) * d, y2: y + (ny - ty * slant) * d, w: 0.8 + r() * 1.4 });
        left--;
        at += gap * (left ? 0.6 + r() * 0.5 : 1.7 + r() * 1.4);
      }
      at -= len;
    }
    return marks;
  }

  N.plate = { random, hachures };
})();
