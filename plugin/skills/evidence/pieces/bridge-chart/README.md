# Bridge chart

What moved one total to another: a start total, signed steps, subtotals and an end total. Whatever the steps do not account for is `end - start - sum(steps)`. Over the tolerance it is drawn as its own measured gap before the end column, labelled "Unexplained"; it is never folded into a step, and the piece does not throw on it. Use `flow-bands` for quantities that move between stages. The piece does not split a change into price, volume and mix: bring the steps your analysis produced, and keep the same allocation rule between periods. It says what moved, not why.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/viz-core.js` and `viz-core.css`, then `bridge-chart.js` and `bridge-chart.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="bridge-chart.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="bridge-chart.js"></script>
<script>
document.getElementById('slot').append(atelierViz.bridgeChart({
  start: { label: 'Budget', value: 412 },
  steps: [{ label: 'Steel price', value: 21 }, { label: 'Scope removed', value: -44 }],
  end: { label: 'Outturn', value: 390 },
}, { good: 'down', unit: 'k€', tolerance: 1 }));
</script>
```

Signature: `atelierViz.bridgeChart(data, options) -> HTMLElement`. The arithmetic alone: `atelierViz.bridge(data, options) -> { rows, residual, state, text, largestRise, largestFall }`.

`data`: `{ start: {label, value}, steps, end: {label, value} }`. A step is `{ label, value, good? }` or `{ label, subtotal: true }`, 1 to 40 rows. Any row, and `start` and `end`, may carry a `note` (a ledger entry, a reference): it sits under the label, is in the table, and takes its own line when narrow. A `null` value is a gap: the finding is "cannot tell", and later steps are listed but not placed.

Options:

- `tolerance` (default 0, plus a floating point allowance): how large a remainder still counts as closed. A remainder inside it is still stated.
  For rounded inputs, allow half a rounding unit for each number that enters the sum (start, every step, end; not subtotals). Six figures rounded to 1k can be off by at most 6 x 0.5 = 3k, so `tolerance: 3` with values in thousands, and a remainder of 5k is real.
- `good`: `'up'` (default) or `'down'`, overridden per step.
- `layout`: `'rows'` (default) or `'columns'`. Columns become rows under 34rem.
- `broken` (default true): when the steps move over less than a quarter of the total, start with a broken axis. A button switches to zero. Only all-positive bridges can break.
- `title`, `unit`, `digits`, `format`, `asOf`.

`unit` goes after the number. For a currency written before it, pass `format` instead, which then draws every value, including the axis ticks. Signs are added in front, so a step reads "+EUR 5k":

```js
atelierViz.bridgeChart(data, { format: (x) => `EUR ${x.toLocaleString('en-US')}k` });
```

The finding is `quiet` when the steps close, `look` when they do not, and `cannot-tell` with a gap. It is on `figure.finding`.

## Knobs

CSS: `--bridge-step`, `--bridge-total`, `--bridge-gap`, `--bridge-gap-fill`, `--bridge-label` (label column width in rows), `--bridge-height` (column height).

## Accessibility and motion

Favourable steps are solid and adverse ones hatched; each value carries a sign and an arrow, and tooltips and the table say favourable or adverse in words. A broken axis is drawn with a break mark and stated in text. One tab stop; arrow keys move between rows. The "Data" table lists every row and the remainder, including when it is zero. Nothing animates. In print the axis button is hidden and the note about a broken axis stays.

## Versions

Single version.

## Source

The form is the [waterfall or bridge chart](https://en.wikipedia.org/wiki/Waterfall_chart). The tests reproduce the [Verallia 2025 results](https://live.euronext.com/en/products/equities/company-news/2026-02-24-verallia-2025-annual-results-organic-volume-growth-free) and the remainder of 1 in the [OBR forecast evaluation report](https://obr.uk/forecast-evaluation-report-june-2026/).
