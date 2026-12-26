/* <field-stripes>: one vertical band per period, tinted by how far its value sits from a neutral point.
   <field-stripes values="[8.1,8.4,9.2]" mid="8.5" periods="[2021,2022,2023]" label="Lake surface" unit="°C"> */
(function () {
  const VALUES_MAX = 2000;
  const TABLE_ROWS_MAX = 600; // beyond this the text twin is a summary

  class FieldStripes extends AtelierField {
    static observedAttributes = [...AtelierField.observedAttributes, 'values', 'mid', 'periods', 'label', 'unit'];

    /* one band per value until they outnumber the pixel columns; then each column is the mean of its values */
    static bins(values, columns) {
      const n = values.length;
      if (n <= columns) return values;
      return Array.from({ length: columns }, (_, i) => {
        const run = values.slice(Math.floor(i * n / columns), Math.floor((i + 1) * n / columns));
        return run.reduce((a, b) => a + b, 0) / run.length;
      });
    }

    /* -1..1, with the same scale below and above mid, so equal distances look equally strong */
    static shares(values, mid) {
      const span = values.reduce((most, v) => Math.max(most, Math.abs(v - mid)), 0) || 1;
      return values.map((v) => (v - mid) / span);
    }

    get values() { return this.series ?? null; }

    set values(value) {
      if (value !== null && !(Array.isArray(value) && value.length >= 2 && value.length <= VALUES_MAX && value.every(Number.isFinite))) {
        throw new TypeError(`<field-stripes> values needs 2 to ${VALUES_MAX} finite numbers`);
      }
      this.series = value;
      this.describe();
      this.refresh();
    }

    get mid() { return this.num('mid', this.series.reduce((a, b) => a + b, 0) / this.series.length); }

    get motionless() { return true; }

    names() {
      const raw = this.getAttribute('periods');
      if (raw === null) return this.series.map((_, i) => i + 1);
      const names = JSON.parse(raw);
      if (!Array.isArray(names) || names.length !== this.series.length) {
        throw new TypeError(`<field-stripes> periods needs one name for each of the ${this.series.length} values`);
      }
      return names;
    }

    setup() {
      this.twin = document.createElement('div');
      this.twin.className = 'field__sr';
      this.canvas.after(this.twin);
      // a page script may have set the property before the element was defined
      if (Object.hasOwn(this, 'values')) {
        const early = this.values;
        delete this.values;
        this.values = early;
      } else this.describe();
    }

    attributeChangedCallback(name) {
      if (name === 'values') this.values = JSON.parse(this.getAttribute(name));
      else this.describe();
      super.attributeChangedCallback(name);
    }

    describe() {
      const s = this.series;
      const names = s && this.names();
      if (!this.twin) return;
      this.twin.textContent = '';
      if (!s) return;
      const unit = this.getAttribute('unit');
      const say = (v) => `${v.toLocaleString('en-US', { maximumFractionDigits: 3 })}${unit ? ` ${unit}` : ''}`;
      const lo = Math.min(...s), hi = Math.max(...s);
      const summary = document.createElement('p');
      summary.textContent = `${this.getAttribute('label') || 'Series'}: ${s.length} periods, ${names[0]} to ${names.at(-1)}. `
        + `First ${say(s[0])}, last ${say(s.at(-1))}, lowest ${say(lo)} (${names[s.indexOf(lo)]}), highest ${say(hi)} (${names[s.indexOf(hi)]}). `
        + `Bands are neutral at ${say(this.mid)}.`;
      this.twin.append(summary);
      if (s.length > TABLE_ROWS_MAX) return;
      const table = document.createElement('table');
      s.forEach((v, i) => {
        const tr = table.insertRow();
        tr.append(Object.assign(document.createElement('th'), { textContent: names[i] }),
          Object.assign(document.createElement('td'), { textContent: say(v) }));
      });
      this.twin.append(table);
    }

    colors() {
      this.low = atelier.token(this, '--_field-stripes-low');
      this.zero = atelier.token(this, '--_field-stripes-mid');
      this.high = atelier.token(this, '--_field-stripes-high');
    }

    draw() {
      const g = this.canvas.getContext('2d');
      const { width, height } = this.canvas;
      g.clearRect(0, 0, width, height);
      if (!this.series) return;
      // in device pixels with whole-pixel edges, so bands neither gap nor blur
      const bands = FieldStripes.bins(FieldStripes.shares(this.series, this.mid), width);
      bands.forEach((share, i) => {
        const x = Math.round(i * width / bands.length);
        const w = Math.round((i + 1) * width / bands.length) - x;
        g.globalAlpha = 1;
        g.fillStyle = this.zero;
        g.fillRect(x, 0, w, height);
        g.globalAlpha = Math.abs(share);
        g.fillStyle = share < 0 ? this.low : this.high;
        g.fillRect(x, 0, w, height);
      });
      g.globalAlpha = 1;
    }
  }
  AtelierField.define('field-stripes', FieldStripes, `    --_field-intensity: var(--field-intensity, 1);
    --_field-stripes-low: var(--field-stripes-low, var(--viz-2));
    --_field-stripes-mid: var(--field-stripes-mid, var(--surface));
    --_field-stripes-high: var(--field-stripes-high, var(--viz-1));
    & > :where(:not([class^='field__'])) { width: fit-content; background: var(--field-stripes-backing, var(--bg)); }`);
})();
