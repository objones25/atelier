# Figure walk

A small table that turns into a chart: each figure slides along its own row to its place on a scale and stays there as the label, then the marks are drawn. Use it for one or two figures per row and up to about 20 rows, when people want both the exact numbers and the shape. Don't use it for a time series (`line-chart`), for more than two figures a row, or where the reader only ever needs one of the two forms.

## Use

Copy `figure-walk.css` and `figure-walk.js`.

```html
<link rel="stylesheet" href="figure-walk.css">
<button onclick="walk.show('chart')">Chart</button> <button onclick="walk.show('table')">Table</button>
<div class="figure-walk" id="levels"><table>
  <thead><tr><th scope="col">Reservoir</th><th scope="col">2025</th><th scope="col">2026</th></tr></thead>
  <tbody>
    <tr><th scope="row">Ashmere</th><td>38%</td><td>71%</td></tr>
    <tr><th scope="row">Blackwater</th><td>82%</td><td>64%</td></tr>
  </tbody>
</table></div>
<script src="figure-walk.js"></script>
<script>const walk = figureWalk(document.getElementById('levels'));</script>
```

Write figures as `38%`, `1,240 kB`, `-$40` or `.5`, all in one unit, which the axis repeats. A comma separates thousands and a point the decimals. Leave a missing figure empty or use a dash; it shows in the table and is left out of the chart. Anything else in a figure's cell (a range, brackets, `$40k` beside `$1M`) is an error rather than a guess, and so is a `tfoot`, a second `tbody` or a joined cell. With one column the chart draws bars from zero, with two a line between two dots.

## Knobs

`figureWalk(root, { min, max })` returns `show('table' | 'chart')` and `destroy()`. The scale starts at zero and ends on a round number unless you set `min` or `max`; a figure outside them is an error, and one column always needs zero on its scale. `figureWalk.scale(values, { min, max })` returns that scale.

`--figure-walk-dur` (0.8 of `--dur-4`), `--figure-walk-ease` (`--ease-in-out`), `--figure-walk-mark` (`--accent`), `--figure-walk-name` (width of the first column), `--figure-walk-inset` (`3.6rem`, the room kept for a label at each end; raise it for long figures). On a phone, two columns have room for figures of about six characters.

## Accessibility and motion

It is the same table in both forms, with its roles set outright, so the chart is its own text version; the marks and the axis are hidden from screen readers. The later figure is bold and its dot is filled, so the two never differ by colour alone. Mark the chosen button with `aria-pressed`. Pressing the other button midway turns the figures round. When the second figure is the lower one, the two pass through each other on the way. The rows and the scale run left to right on right-to-left pages too. Under reduced motion the form changes at once.

## Source

The ruled lines that become a building in the [North by Northwest titles](https://www.artofthetitle.com/title/north-by-northwest/), and code that travels to its new place in [Shiki Magic Move](https://shiki-magic-move.netlify.app/). In a [2007 study of 24 people](https://idl.cs.washington.edu/files/2007-AnimatedTransitions-InfoVis.pdf), animated changes between charts made objects easier to track than instant ones; it did not test this piece.
