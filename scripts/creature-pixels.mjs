/* The pure sums behind creature-stills.mjs and the golden stills. */

/* RGBA arrays of the same size: how many pixels have a channel more than `level` apart */
export function countDiff(a, b, level) {
  if (a.length !== b.length) throw new RangeError(`images differ in size: ${a.length / 4} and ${b.length / 4} pixels`);
  let n = 0;
  for (let i = 0; i < a.length; i += 4) {
    for (let c = 0; c < 4; c++) if (Math.abs(a[i + c] - b[i + c]) > level) { n++; break; }
  }
  return n;
}

/* [x, y, width, height] in fractions of a w by h picture -> a clip in whole pixels, held inside it */
export function cropBox([fx, fy, fw, fh], w, h) {
  const x0 = Math.max(0, Math.round(fx * w)), y0 = Math.max(0, Math.round(fy * h));
  const x1 = Math.min(w, Math.round((fx + fw) * w)), y1 = Math.min(h, Math.round((fy + fh) * h));
  if (x1 <= x0 || y1 <= y0) throw new RangeError(`crop ${[fx, fy, fw, fh]} lies outside the picture`);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

export function meanP95(xs) {
  if (!xs.length) throw new RangeError('no samples');
  const sorted = [...xs].sort((a, b) => a - b);
  return { mean: xs.reduce((s, x) => s + x, 0) / xs.length, p95: sorted[Math.ceil(sorted.length * 0.95) - 1] };
}

/* A head's landmarks (world units) on a w by h stage -> a box in fractions of it, a little wider than the
   radius. The same orthographic camera as creature-base.js draw(). */
export function headBox({ centre, radius }, { yaw, pitch, at, span }, w, h, scale) {
  const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
  const right = [Math.cos(y), 0, -Math.sin(y)];
  const up = [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)];
  const unit = Math.min(w / span[0], h / span[1]) * scale;
  const along = (axis) => axis.reduce((s, a, i) => s + a * (centre[i] - at[i]), 0);
  const half = radius * unit * 1.3;
  const cx = w / 2 + along(right) * unit, cy = h / 2 - along(up) * unit;
  return [(cx - half) / w, (cy - half) / h, 2 * half / w, 2 * half / h];
}
