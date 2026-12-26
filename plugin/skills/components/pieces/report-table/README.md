# report-table

A read-only table for reports and docs: units once in the headers, tabular figures aligned right, an optional bar under one column's numbers, one marked row, and a row name that stays put while a narrow screen scrolls the rest. Plain HTML and CSS. For sorting, selecting or editing use `data-table`; for a trend per row use `sparkline-table`.

## Use
Copy `report-table.css`. No script. The wrapper needs `role="region"`, `tabindex="0"` and `aria-labelledby` pointing at the caption, so keyboard users can scroll it.

```html
<link rel="stylesheet" href="report-table.css">
<div class="report-table" role="region" aria-labelledby="bus" tabindex="0">
  <table>
    <caption id="bus"><span class="report-table__title">Night bus boardings, November</span></caption>
    <thead><tr><th scope="col">Route</th><th scope="col" class="report-table__num">Boardings <span class="report-table__unit">riders</span></th></tr></thead>
    <tbody>
      <tr><th scope="row">N9 Hospital</th><td class="report-table__num report-table__bar" style="--v:1">15,120</td></tr>
      <tr class="report-table__row--mark"><th scope="row">N12 University</th><td class="report-table__num report-table__bar" style="--v:.847">12,804</td></tr>
    </tbody>
  </table>
</div>
<p class="report-table__note">Sample data.</p>
```

The title span keeps the caption in view and wrapping while the table scrolls.

`--v` is the value divided by the largest in that column, worked out when the page is built. Bars start at zero and have no form for negative values; use a chart for those. Give bars to one column, the one the text is about.

## Knobs
`--report-table-bar` (`--accent`), `--report-table-row` (marked row fill, `--accent-soft`), `--report-table-bg` (`--surface`: the sticky column's ground, set it to whatever the table sits on).

## Accessibility and motion
A real table with a caption and row and column headers. The number is always text; the bar only repeats it. The marked row is bold with a rule at its start, so it does not rest on the tint. Say why it is marked in the text beside the table, because a screen reader does not hear the styling. Nothing animates. Bars are borders, so forced colors keeps them.

## Source
[Datawrapper table guide](https://www.datawrapper.de/blog/guide-what-to-consider-when-creating-tables) and [Roselli, under-engineered responsive tables](https://adrianroselli.com/2020/11/under-engineered-responsive-tables.html).
