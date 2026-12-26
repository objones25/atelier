/* <field-units>: one dot per thing, and a cross for each one in the marked subset.
   <field-units total="4810" marked="312" unit="requests" marked-label="failed" label="Checkout, last hour"> */
(function () {
  const UNITS_MAX = 20000;
  const PITCH_MAX_PX = 16; // a dozen units stay dots, not balls
  const PITCH_MIN_PX = 5; // below this a cross and a dot look alike, so the area grows instead
  const STEPS_MAX = 100000;

  class FieldUnits extends AtelierField {
    static observedAttributes = [...AtelierField.observedAttributes, 'total', 'marked', 'label', 'unit', 'marked-label'];

    /* the largest pitch at which a grid of square cells holds `total` units in width by height */
    static layout(total, width, height) {
      let pitch = Math.min(PITCH_MAX_PX, Math.sqrt((width * height) / total));
      for (let step = 0; step < STEPS_MAX; step++) {
        const cols = Math.floor(width / pitch + 1e-9), rows = Math.floor(height / pitch + 1e-9);
        if (cols * rows >= total) return { pitch, cols };
        // the next smaller pitch that fits one more column or row
        pitch = Math.max(width / (cols + 1), height / (rows + 1));
      }
      throw new RangeError(`<field-units> cannot fit ${total} units in ${width} by ${height}`);
    }

    static heightFor(total, width) {
      return Math.ceil(total / Math.max(1, Math.floor(width / PITCH_MIN_PX))) * PITCH_MIN_PX;
    }

    get motionless() { return true; }

    counts() {
      if (!this.hasAttribute('total')) return null;
      const total = this.num('total'), marked = this.num('marked', 0);
      if (!Number.isInteger(total) || total < 0 || total > UNITS_MAX) {
        throw new RangeError(`<field-units> total="${total}" must be a whole number from 0 to ${UNITS_MAX}; show larger counts another way`);
      }
      if (!Number.isInteger(marked) || marked < 0 || marked > total) {
        throw new RangeError(`<field-units> marked="${marked}" must be a whole number from 0 to total (${total})`);
      }
      return { total, marked };
    }

    setup() {
      this.twin = document.createElement('span');
      this.twin.className = 'field__sr';
      this.canvas.after(this.twin);
      this.describe();
    }

    describe() {
      if (!this.twin) return;
      const c = this.counts();
      if (!c) { this.twin.textContent = ''; return; }
      const say = (v) => v.toLocaleString('en-US');
      const unit = this.getAttribute('unit') || 'units';
      const share = c.total ? (c.marked / c.total * 100).toLocaleString('en-US', { maximumFractionDigits: 1 }) : '0';
      this.twin.textContent = `${this.getAttribute('label') || 'Count'}: `
        + (this.hasAttribute('marked')
          ? `${say(c.marked)} of ${say(c.total)} ${unit} ${this.getAttribute('marked-label') || 'marked'} (${share}%).`
          : `${say(c.total)} ${unit}.`);
    }

    attributeChangedCallback(name) {
      this.describe();
      super.attributeChangedCallback(name);
    }

    colors() {
      this.dot = atelier.token(this, '--_field-units-dot');
      this.mark = atelier.token(this, '--_field-units-marked');
    }

    draw() {
      const g = this.canvas.getContext('2d');
      g.setTransform(this.px, 0, 0, this.px, 0, 0);
      g.clearRect(0, 0, this.w, this.h);
      const c = this.counts();
      if (!c?.total) return;
      // the dots live in the ::after block below your content, so nothing can cover one
      const box = getComputedStyle(this);
      const left = parseFloat(box.paddingLeft);
      const width = this.w - left - parseFloat(box.paddingRight);
      const height = parseFloat(getComputedStyle(this, '::after').height);
      const top = this.h - parseFloat(box.paddingBottom) - height;
      const need = `${FieldUnits.heightFor(c.total, width)}px`;
      // later, not now: resizing from inside the ResizeObserver callback raises a browser error
      if (need !== this.style.getPropertyValue('--_field-units-need')) {
        setTimeout(() => this.style.setProperty('--_field-units-need', need));
      }

      const { pitch, cols } = FieldUnits.layout(c.total, width, height);
      const dots = new Path2D(), crosses = new Path2D();
      const r = pitch * 0.32, arm = pitch * 0.34;
      for (let i = 0; i < c.total; i++) {
        const x = left + (i % cols + 0.5) * pitch;
        const y = top + (Math.floor(i / cols) + 0.5) * pitch;
        if (i < c.total - c.marked) {
          dots.moveTo(x + r, y);
          dots.arc(x, y, r, 0, 2 * Math.PI);
        } else {
          crosses.moveTo(x - arm, y - arm); crosses.lineTo(x + arm, y + arm);
          crosses.moveTo(x + arm, y - arm); crosses.lineTo(x - arm, y + arm);
        }
      }
      g.fillStyle = this.dot;
      g.fill(dots);
      g.strokeStyle = this.mark;
      g.lineWidth = Math.max(1, pitch * 0.17);
      g.stroke(crosses);
    }
  }
  AtelierField.define('field-units', FieldUnits, `    --_field-intensity: var(--field-intensity, 1);
    --_field-units-dot: var(--field-units-dot, var(--line-strong));
    --_field-units-marked: var(--field-units-marked, var(--bad));
    &::after { content: ''; display: block; margin-top: var(--space-3);
      height: max(var(--field-units-height, 12rem), var(--_field-units-need, 0px)); }`);
})();
