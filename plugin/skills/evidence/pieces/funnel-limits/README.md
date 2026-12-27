# Funnel limits

Which clinics, stores, sites or teams differ by more than chance, given their size. Each unit is a dot; the funnel is the range chance alone allows at that number of cases, so it is wide for small units and narrow for large ones. It opens as a league table with that range drawn as a bar behind each dot (darker to the first level, lighter on to the second); switching to the funnel slides each dot and bar to the unit's size, the bars narrowing to hairlines whose ends trace the limit curves. The verdicts are the same in both views.

Use it in place of a ranked bar chart of rates. It does not adjust for case mix (give expected counts from your own model for that), does not correct the limits for overdispersion (it withholds verdicts instead), does not track change over time, and says nothing about why a unit is outside. A unit not outside a limit has not been shown to match the others.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/viz-core.js` and `viz-core.css`, `funnel-limits.js` and `funnel-limits.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="funnel-limits.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="funnel-limits.js"></script>
<script>
document.getElementById('slot').append(atelierViz.funnelLimits([
  { name: 'Ashby', events: 2, n: 14 }, { name: 'Corran', events: 5, n: 41 }, { name: 'Fairlie', events: 11, n: 95 },
  { name: 'Holme', events: 15, n: 131 }, { name: 'Jarrow', events: 19, n: 170 }, { name: 'Kelso', events: 49, n: 196 },
  { name: 'Lowick', events: 25, n: 214 }, { name: 'Marden', events: 28, n: 240 }, { name: 'Newby', events: 30, n: 262 },
  { name: 'Orford', events: 34, n: 301 }, { name: 'Penrith', events: 40, n: 355 }, { name: 'Selby', events: 61, n: 540 },
], { noun: 'clinics', title: 'Missed appointments' }));
</script>
```

Signature: `atelierViz.funnelLimits(rows, options) -> HTMLElement`. `atelierViz.funnelStats(rows, options)` returns the numbers without drawing.

`rows`, 1 to 500: `{ name, events, n }` for proportions, or `{ name, observed, expected }` for counts against expectation, not both in one call. `null` in either number is a gap: the unit is listed as having no data and left out of the benchmark. Anything else that is not a valid count is refused, naming the row.

## The rules

- Benchmark: for proportions, all events over all cases. For observed against expected, 1.
- Limits: exact binomial, or exact Poisson. A count is outside a level when the probability of a count at least that far out is below half of what the level leaves over (0.025 at 95%, 0.001 at 99.8%). The drawn line is interpolated between counts so that the dots strictly beyond it are the ones the rule flags.
- Expected by chance: the sum, over units, of each unit's own probability of being flagged. With counts this is usually below 5% of the units at 95%.
- Dispersion: the mean squared z-score after pulling the lowest and highest tenth in to the 10th and 90th percentiles. Above `1 + 2 * sqrt(2 / units)` the finding is "cannot tell", the limits are drawn faint and no unit is judged. The threshold is this piece's rule of thumb, not a formal test. Pulling the tails in lowers the factor, so mild overdispersion can pass. With fewer than about ten units the trimming removes little, so a single far-out unit can be enough to withhold every verdict.
- Also "cannot tell": one unit with a pooled benchmark, a pooled rate of 0 or 1, or units all too small for any count to be flagged.

## Asking about one unit, and about the whole set

`atelierViz.funnelCuts(kind, size, p, level)` gives the counts at which a unit of that size is flagged: `high` is the first count flagged above, `low` the last flagged below (-1: none). `kind` is `'proportion'` (`size` is n, `p` the rate) or `'ratio'` (`size` is the expected count, `p` the benchmark ratio). `funnelTails(kind, k, size, p)` gives the exact `atLeast` and `atMost` probabilities of a count `k`.

"About 0.4 of 10 expected outside by chance" is an average. A reader usually wants the chance that at least one unit is flagged although all are alike: one minus the chance that none is. One flag at 95% among a dozen units is weak evidence.

```js
const rows = [[2, 14], [5, 41], [11, 95], [15, 131], [19, 170], [49, 196], [25, 214], [28, 240], [30, 262], [34, 301], [40, 355], [61, 540]]
  .map(([events, n], i) => ({ name: `u${i}`, events, n }));
const s = atelierViz.funnelStats(rows);
const p = s.benchmark;

// one unit: how many events would have flagged it at 95%?
const { high } = atelierViz.funnelCuts(s.kind, 41, p, 95);
console.log(`would be flagged at ${high} events, had 5`); // would be flagged at 11 events, had 5

// all units: chance of at least one flag at 95% if every unit had the benchmark rate
const none = s.units.reduce((product, u) => {
  const cut = atelierViz.funnelCuts(s.kind, u.size, p, 95);
  const above = atelierViz.funnelTails(s.kind, cut.high, u.size, p).atLeast;
  const below = atelierViz.funnelTails(s.kind, cut.low, u.size, p).atMost;
  return product * (1 - above - below);
}, 1);
console.log((1 - none).toFixed(3)); // 0.367
```

This treats units as independent and the benchmark as known. With a pooled benchmark, estimated from the same units, it is approximate.

## Knobs

CSS: `--funnel-limits-line` (limit lines), `--funnel-limits-mark` (units outside). JS: `levels` (one or two percentages, ascending, default `[95, 99.8]`), `benchmark`, `noun` (plural, default `units`), `view` (`'league'`, the default, or `'funnel'`), `log` (log x axis, for sizes that span orders of magnitude), `height` (px, default 320), `title`, `asOf`. The piece does not judge how old the data is.

Rates print with one decimal and ratios with two, and with more when that would not show the number (0.0088%). Long unit names wrap under the league table and in the list; beside a dot in the funnel a name that has no room is left to the list, tooltip and table. Limits are exact whatever the size; 500 units of a million cases each take about 0.2 s to work out.

## Accessibility and motion

The finding is printed first and names the units outside, the benchmark and how many are expected outside by chance; a caption under the chart has the pooled count. The first and last of the ranking are named under their columns in the league table, and in the funnel beside their dots only where a name is clear of curves, dots and the other name. When the spread is too wide for verdicts the bars are faint and the caption says so. Outside units differ by shape and size (triangle past the first level, diamond past the second), are numbered, and are listed in a key. Two buttons switch the order. One tab stop for the dots; arrows step through them from highest to lowest rate, and each reads its counts, rank and result. A "Data" table holds every unit. Under reduced motion the dots and bars change place without moving.

## Versions

Single version.

## Source

Exact binomial limits, a benchmark pooled over cases and a check for overdispersion: [guidelines for funnel plots](https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208/) (which recommends 95% and 99%; pass `levels: [95, 99]` for that). 3 sigma limits, the 99.8% here: [PMC1555633](https://pmc.ncbi.nlm.nih.gov/articles/PMC1555633/). The interpolation between counts and the trimmed dispersion factor follow the method usually credited to Spiegelhalter; those papers were not opened for this piece.
