/* A view grid of heights: `cols` azimuths by the distances of rows(), in 4 m steps, each predicted from its
   neighbours (left + up - upleft), the residual as one signed byte or -128 and a 16-bit big-endian value,
   then deflate-raw and base64. The build step deflates what pack() returns; the browser calls unpack().
   Heights come from terrarium tiles: https://github.com/tilezen/joerd/blob/master/docs/formats.md */
(function () {
  const N = (globalThis.atelierNature ??= {});
  const STEP_M = 4, NEAR_ROWS = 32, FAR_ROWS = 96;

  /* distances from the eye, m: geometric from 100 m, then even over the last kilometres, where the peak is */
  function rows(dist_m) {
    const from = Math.max(dist_m / 2, dist_m - 5000), to = dist_m + 1500;
    return [
      ...Array.from({ length: NEAR_ROWS }, (_, i) => 100 * (from / 100) ** (i / NEAR_ROWS)),
      ...Array.from({ length: FAR_ROWS }, (_, i) => from + (to - from) * i / (FAR_ROWS - 1)),
    ];
  }

  const predicted = (q, i, cols) => {
    const x = i % cols, l = x ? q[i - 1] : 0, u = i >= cols ? q[i - cols] : 0;
    return l + u - (x && i >= cols ? q[i - cols - 1] : 0);
  };

  function pack(heights_m, cols) {
    const q = Int32Array.from(heights_m, (v) => Math.round(v / STEP_M)), out = [];
    for (let i = 0; i < q.length; i++) {
      const r = q[i] - predicted(q, i, cols);
      if (r >= -127 && r <= 127) out.push(r & 255);
      else if (r >= -32768 && r <= 32767) out.push(128, (r >> 8) & 255, r & 255);
      else throw new RangeError(`height step ${r} does not fit 16 bits`);
    }
    return Uint8Array.from(out);
  }

  async function unpack(base64, cols, count) {
    const zipped = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const b = new Uint8Array(await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    const q = new Int32Array(count);
    let k = 0;
    for (let i = 0; i < count; i++) {
      if (k >= b.length) throw new RangeError(`the grid ends after ${i} of ${count} cells`);
      let r = b[k++] << 24 >> 24;
      if (r === -128) { r = (b[k] << 8 | b[k + 1]) << 16 >> 16; k += 2; }
      q[i] = r + predicted(q, i, cols);
    }
    if (k !== b.length) throw new RangeError(`the grid has ${b.length - k} bytes over`);
    return Int16Array.from(q, (v) => v * STEP_M);
  }

  N.dem = { rows, pack, unpack };
})();
