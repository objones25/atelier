/* v1: the "big number plus arrow" tile. Kept for comparison; use kpi-tile.js. */
(function (g) {
  const v = g.atelierViz;
  v.kpiTileV1 = ({ label, values, previous, unit }) => {
    const fmt = v.formatter({ unit });
    const now = values.at(-1);
    const fig = v.figure('kpi1', `${label}: ${fmt(now)}`);
    v.html('div', { class: 'viz__sub' }, fig, label);
    v.html('div', { class: 'kpi1__value' }, fig, fmt(now));
    const up = now >= previous;
    v.html('div', { class: `kpi1__delta kpi1__delta--${up ? 'up' : 'down'}` }, fig, `${up ? '↑' : '↓'} ${Math.abs(((now - previous) / previous) * 100).toFixed(1)}%`);
    const plot = v.stretch(v.plot(fig, 32), values.length - 1, 1);
    const lo = Math.min(...values), hi = Math.max(...values);
    v.svg('path', { class: 'kpi1__line', d: v.path(values.map((y, i) => [i, 1 - (y - lo) / (hi - lo || 1)])) }, plot);
    return fig;
  };
})(globalThis);
