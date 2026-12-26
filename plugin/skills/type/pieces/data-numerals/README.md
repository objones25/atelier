# data-numerals

Numeral handling for dashboards and reports: a table that lines up decimal points (CSS has no `text-align: "."` that you can rely on), small muted units, built fractions, and tabular or proportional figure classes. Data cells use the mono token, because not every display or body face can set tabular figures.

## Use
Copy `data-numerals.css`, plus `data-numerals.js` for decimal alignment.

```html
<link rel="stylesheet" href="data-numerals.css">
<table class="data-numerals-table" data-align-decimals>
  <thead><tr><th scope="col">Sensor</th><th scope="col">Temperature</th></tr></thead>
  <tbody>
    <tr><td>Freezer B</td><td>-18.4<span class="data-numerals__unit">°C</span></td></tr>
    <tr><td>Incubator</td><td>37.02<span class="data-numerals__unit">°C</span></td></tr>
  </tbody>
</table>
<p>Use <span class="data-numerals__fraction"><sup>3</sup>&#x2044;<sub>4</sub></span> inch ply.</p>
<script src="data-numerals.js"></script>
```

Each number must be the first text in its cell, with any unit in an element after it. After changing values, rewrite the cell's content and call `dataNumerals.align(table)`.

## Knobs
`data-decimal=","` on the table for comma decimals. `--data-numerals-font` (`--font-mono`). Classes: `data-numerals-tabular`, `data-numerals-proportional`, `data-numerals-oldstyle`, `data-numerals-zero`, `data-numerals__unit`, `data-numerals__fraction`. For units and currency from code, use `Intl.NumberFormat` and keep the number as the leading text.

`oldstyle` and `zero` change nothing with the Google Fonts files the themes load (checked 2026-12-24 in Chromium: none of the faces tried had either feature). They work with self-hosted full font files that include `onum` and `zero`.

## Accessibility and motion
If the table can be wider than its container, wrap it in `<div style="overflow-x:auto" tabindex="0" role="region" aria-label="...">` so keyboard users can scroll it. Under 30rem the cells tighten and row names wrap. A normal table; splitting a number into two spans does not change its text. Built fractions are read as superscript, slash, subscript; add words where that would be ambiguous. Nothing animates.

## Source
[MDN font-variant-numeric](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-variant-numeric).
