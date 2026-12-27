# Month close

A dashboard for closing one period's revenue, read on a laptop and then on paper. The order is answer, then the figure that explains the total (a bridge, the largest panel), then two figures that test it: is the biggest driver outside its usual range, and are recent customers staying. It reads down the page. Use it when someone has ten minutes and a fixed set of questions; for a screen that is watched while things change, use `ops-grid`.

The demo's data is invented. It includes a remainder the drivers do not account for and an unfinished cohort, and the page says both.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/month-close/month-close.css`. The page needs `tokens.css`, a theme and `<meta name="viewport" content="width=device-width,initial-scale=1">`. `demo.html` shows how the three evidence pieces go in and how the top line is taken from their findings with `atelierViz.headline`. When the bridge leads, the demo words the line from the bridge's own numbers, and keeps the figure's finding when it cannot tell.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="month-close.css">
<main class="month-close">
  <header class="month-close__head"><h1>February 2026 revenue close</h1><p>Sample data.</p></header>
  <section class="month-close__answer" aria-label="Answer">
    <div class="month-close__top" aria-live="polite"><!-- atelierViz.finding(this, atelierViz.headline(figures)) --></div>
    <dl class="month-close__follow">
      <div><dt>Is it more than the usual wobble?</dt><dd><strong>Yes, for churn.</strong> Two weeks above the upper limit.</dd></div>
      <div><dt>Will it last?</dt><dd><strong>Not known yet.</strong> One week is back inside.</dd></div>
    </dl>
  </section>
  <section class="month-close__lead"><h2>Recurring revenue</h2><div><!-- bridge chart --></div></section>
  <div class="month-close__support">
    <section><h2>Churn by week</h2><!-- control chart --></section>
    <section><h2>Customers still paying</h2><!-- cohort grid --></section>
  </div>
</main>
```

## Knobs

- `--month-close-width` (82rem), `--month-close-gap` (`--space-7`).
- `--month-close-lead-height` (12rem): the plot height of a column bridge in the lead.
- `--month-close-split`: the two support columns, from 72rem. The default gives the second a little more, so a six-column cohort table fits at 1280.

## Accessibility and motion

The DOM order is the reading order at every width. The top line is a polite live region and links to the panel it came from. In print the page is black on white in every theme, on two A4 pages for the demo's data, with figures kept whole and controls left out; the closed data tables do not print. Nothing animates.

## Source

[CSS fragmentation, `break-inside`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/break-inside).
