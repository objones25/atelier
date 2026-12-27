# Agreement plot

Can a new way of measuring replace the old one? The difference of each pair is plotted against its mean, with the bias and the limits of agreement. The difference you could live with is a shaded corridor; a bar at the right edge shows the span of the limits, drawn heavier where it pokes out. This is the Bland and Altman plot.

Use it for two instruments, two methods or an automated grader against a human one, measuring the same items in the same units. It does not cover repeated readings of one item, three or more methods, a bias or spread that changes along the range (other than in proportion, see `ratio`), or how uncertain the limits themselves are. With few pairs they are very uncertain, so a fit near the edge of the corridor is weak evidence.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/viz-core.js` and `viz-core.css`, `agreement-plot.js` and `agreement-plot.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="agreement-plot.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="agreement-plot.js"></script>
<script>
document.getElementById('slot').append(atelierViz.agreementPlot(
  [[494, 512], [395, 430], [516, 520], [434, 428], [476, 500], [557, 600], [413, 364], [442, 380], [650, 658], [433, 445]],
  { names: ['Wright meter', 'mini meter'], unit: 'l/min', acceptable: [-40, 40] }));
</script>
```

Signature: `atelierViz.agreementPlot(pairs, options) -> HTMLElement`. `atelierViz.agreementStats(pairs, options)` returns the numbers without drawing.

`pairs`, 1 to 5000: `[a, b]`. The difference is `a - b`, and the figure says so using `names`. `null` in either place leaves the pair out and the finding counts it. Other non-numbers are refused, naming the pair.

Limits of agreement are bias -/+ `multiplier` times the standard deviation of the differences. A verdict appears only with `acceptable`: "quiet" when both limits are inside it, "look" when either is outside, with by how much. Without it the state is "info". Under 10 complete pairs the state is "cannot tell" and no limits are drawn; 10 is this piece's floor.

## Knobs

CSS: `--agreement-plot-corridor`, `--agreement-plot-limit`, `--agreement-plot-over`. JS: `acceptable` `[low, high]` (must include no difference), `multiplier` (default 1.96; some texts use 2), `ratio` (true when the spread grows with size: works on logs, reports `a / b`, takes `acceptable` as ratios such as `[0.9, 1.1]`, needs readings above 0), `names`, `unit`, `digits` (the fewest decimals; by default enough for the narrower of the limits' width and the acceptable amount, and never so few that a limit or difference reads as the other side of the acceptable line), `height` (px, default 320), `title`, `asOf`. The piece does not judge how old the data is.

## Accessibility and motion

The finding is printed first: the verdict, the overshoot, the limits and the bias. A caption has the multiplier, the number of pairs and how many differ by more than is acceptable. Pairs outside the corridor are hollow rings, the others solid. One tab stop for the points; arrows step through them by mean and each reads both readings and the difference. A "Data" table holds every pair. Nothing animates.

## Versions

Single version.

## Source

Method and the 17-pair peak flow example, which uses 2 rather than 1.96 and rounds before computing its limits: [Bland and Altman](https://www-users.york.ac.uk/~mb55/meas/ba.htm).
