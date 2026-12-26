/* <field-flow> v1: a grid of short tapered strokes turning with a slow noise wind, like a weather chart or iron filings.
   `heading` and `gust` let a real reading steer it. */
(function () {
  const STROKES_MAX = 3500;

  class FieldFlow extends AtelierField {
    static observedAttributes = [...AtelierField.observedAttributes, 'heading', 'gust', 'spacing'];

    colors() {
      this.stroke = atelier.token(this, '--field-flow-stroke');
      this.head = atelier.token(this, '--field-flow-head');
    }

    draw(t) {
      const noise = AtelierField.noise;
      const gap = Math.max(10, this.num('spacing', 22), Math.sqrt((this.w * this.h) / STROKES_MAX));
      const heading = (this.num('heading', 90) - 90) * Math.PI / 180; // compass degrees: 90 points right
      const gust = Math.min(1, Math.max(0, this.num('gust', 0.5)));
      const g = this.canvas.getContext('2d');
      g.setTransform(this.px, 0, 0, this.px, 0, 0);
      g.clearRect(0, 0, this.w, this.h);
      g.lineCap = 'round';
      const dots = new Path2D();
      g.strokeStyle = this.stroke;
      g.lineWidth = 1.2;
      g.beginPath();
      for (let row = 0, y = gap / 2; y < this.h; y += gap * 0.866, row++) {
        for (let x = row % 2 ? gap : gap / 2; x < this.w; x += gap) {
          const a = heading + (noise(x / 280 - t * 0.05, y / 280, t * 0.04) - 0.5) * 5 * gust;
          const len = gap * (0.2 + 0.75 * noise(x / 150 - t * 0.12, y / 150, 3));
          const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
          g.moveTo(x - dx, y - dy);
          g.lineTo(x + dx, y + dy);
          dots.moveTo(x + dx + 1.4, y + dy);
          dots.arc(x + dx, y + dy, 1.4, 0, Math.PI * 2);
        }
      }
      g.stroke();
      g.fillStyle = this.head;
      g.fill(dots);
    }
  }
  AtelierField.define('field-flow', FieldFlow,
    '--field-intensity: 0.75; --field-flow-stroke: var(--ink-3); --field-flow-head: var(--accent);');
})();
