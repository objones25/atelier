# Public account

A report that asks whether a public body is keeping its promise, and lets three figures answer in order: the published target and the pace so far (the largest), whether any district differs by more than chance, and how good the body's own past forecasts were. One line at the top, beside the title when there is room, carries the worst finding in a resident's words and links to its section. Use it for a reader who has never seen the data and may want to challenge the body. It is not a live operations screen (use `ops-grid` or `wall-board`), and it says nothing about cause.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/public-account/public-account.css`. The page needs `tokens.css`, one theme file and `<meta name="viewport" content="width=device-width,initial-scale=1">`. The demo fills the regions with `target-path`, `funnel-limits` and `forecast-record`, and draws the top line with `atelierViz.headline`.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="public-account.css">
<main class="public-account">
  <div class="public-account__sheet">
    <div class="public-account__top">
      <header class="public-account__head"><h1>The question, in plain words</h1><p>What the data covers, up to when.</p></header>
      <div class="public-account__answer"><!-- atelierViz.finding(this, atelierViz.headline(figures)) --></div>
    </div>
    <section class="public-account__promise" id="promise">
      <h2>Is it keeping its promise?</h2>
      <div class="public-account__promised">
        <blockquote class="public-account__pledge"><p>The promise, word for word.</p><footer>Where it was published</footer></blockquote>
        <p class="public-account__so-far">What has happened to it so far.</p>
      </div>
      <div class="public-account__figure"><!-- target path --></div>
      <div class="public-account__notes"><p>How to read it.</p><p><strong>What this can't show:</strong> ...</p></div>
    </section>
    <section class="public-account__places" id="places">
      <div class="public-account__intro"><h2>Is any district really different?</h2><p>The method in one sentence.</p></div>
      <div class="public-account__figure"><!-- funnel limits --></div>
    </section>
    <section class="public-account__record" id="record">
      <div class="public-account__intro"><h2>Were they right last time?</h2><p>...</p></div>
      <div class="public-account__figure"><!-- forecast record --></div>
    </section>
    <footer class="public-account__note"><p>Source.</p></footer>
  </div>
</main>
```

## Words you write, words the page computes

A public report is written by a person, so the demo computes only what must be true for any data.

| Written by you, in the HTML | Computed from the data |
|---|---|
| the quotation, the missed-promise line, the island sentence, the forecast sentence, the headings and the method notes | the top line, the line naming missing figures, the figures and their findings |

Mark each sentence that depends on the data with `data-written-for="<last period> <target>@<when> <interim>@<when>"`, for example `2026-09 75@2028-09 70@2026-03`. When the data's last period or either promise differs, or any figure is missing, the demo hides those sentences and says the commentary isn't written yet. It does not notice figures revised within the same period: recheck your sentences against the raw counts when you change them, and judge on the counts, not on rounded shares. The demo's test does this.

## Knobs

- `--public-account-width` (68rem): the report's widest measure.
- `--public-account-head` (19rem): the column each section's question hangs in, at 62rem and wider.

## Accessibility and motion

Reading order is DOM order: the question, the top line, then the three sections, largest first. Each section is labelled by its heading in the demo, and each figure brings its own keyboard stops and data table. The top line states its finding with a glyph and a word as well as colour, and changes when a figure's finding changes. The layout animates nothing; the figures follow their own reduced-motion rules.

## Sample data

The demo's service and county are invented. The page derives every figure from one table of calls and reached-in-time counts by district and quarter, so the panels agree. A district with a missing quarter leaves no county figure for that quarter, is named under the top line and blocks an all-clear. A chart that cannot be drawn says so in its place.
