# Compare table

Plans or options side by side, one feature per row, with the plan names pinned while you scroll. Use it when limits need comparing on one line. For rows people act on use `data-table`.

## Use

Copy `compare-table.css` and `compare-table.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="compare-table.css">
<div class="compare-table" id="plans">
  <table>
    <caption>What each plan includes</caption>
    <thead><tr><th scope="col">Feature</th><th scope="col">Free</th><th scope="col" data-highlight>Survey<small>Your plan</small></th><th scope="col">Reserve</th></tr></thead>
    <tbody>
      <tr><th scope="colgroup" colspan="4">Recording</th></tr>
      <tr><th scope="row">Sites</th><td data-state="limited">2 sites</td><td data-state="limited">15 sites</td><td data-state="yes">Unlimited</td></tr>
      <tr><th scope="row">API access</th><td data-state="no">Not included</td><td data-state="no">Not included</td><td data-state="yes">Included</td></tr>
    </tbody>
  </table>
</div>
<script src="compare-table.js"></script>
<script>compareTable(document.getElementById('plans'));</script>
```

A group title is a row with one cell. A header's first text is the plan name in the pickers; `data-name` overrides it.

## Knobs

- `--compare-table-top` (0): where the header sticks, for pages with their own fixed bar.
- `--compare-table-bg` (`--bg`): the header's fill; set it to `--surface` inside a panel.
- `--compare-table-highlight` (`--accent-soft`).
- `compareTable(el)` returns `{ destroy() }`.

## Accessibility and motion

A real table with column and row headers. Each cell says "Included", "Not included" or its limit in words; the symbol beside it is drawn by CSS with empty alternative text. The highlighted header has `aria-current="true"`, a top rule and a fill, and should also say why in words ("Your plan"). Under 40rem, with three or more plans, two labelled selects choose which two to show. "Only differences" hides rows where every plan matches and announces the count. The header cannot stick inside an ancestor that clips or scrolls (`overflow` other than `visible`). Nothing animates.

## Versions

Single version.

## Source

[Are.na, compare plans](https://www.are.na/about).
