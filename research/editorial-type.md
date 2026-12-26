# Editorial, data-journalism and type-foundry research

Researched 2026-12-25. Every "seen at" link was opened that day. Build notes, knob names and slop risks are design proposals; none has been prototyped. No code or art was copied.

Shared build rules for all of these: tokens only, knobs as `var()` fallbacks, chart pieces on `viz-core` with its "Data" table and one tab stop, tabular numbers, no status by color alone, no animation unless stated (so reduced motion needs no branch).

What the library already has, so it is not proposed again: sidenotes, drop cap, pull quote, figure captions (`editorial`), linked footnotes (`long-read`), sortable editable grid (`data-table`), single-interval whiskers (`interval-plot`), slope, small multiples, sparklines.

## Proposed new pieces, ranked

### 1. `line-chart` (dataviz)
- Does: multi-series time line with a name at the end of each line, no legend.
- Seen at: [OWID life expectancy](https://ourworldindata.org/grapher/life-expectancy), right edge of the chart, names spread and joined to their line ends by elbow connectors. [FT Covid tracker](https://ig.ft.com/coronavirus-chart/), first chart, country names in the line color at the right end. FT also has linear/log and per-100k/raw toggles above the chart.
- Why: the library has no plain static line chart, the most common form in a report. End labels remove the legend lookup.
- Build: `atelierViz.lineChart(series, {times, highlight, log, unit, title})`. Reuse the label-spreading in `slope-chart`. Highlighted series take `--accent` and a thicker stroke, the rest `--line-strong`. `--line-stroke`, `--line-muted`. Left/right move a cursor, up/down change series. Table of all values. Under 26rem, labels become numbered end markers with a key below.
- Slop risk: low. It turns into slop with a gradient area fill, smoothed curves or six saturated hues.

### 2. `chart-notes` (dataviz)
- Does: numbered callouts, shaded date ranges and threshold lines on a chart, which become a numbered list under it when narrow.
- Seen at: [Datawrapper text annotations](https://www.datawrapper.de/docs/how-to-create-text-annotations), section "Show as key on mobile"; lines and circles under "Draw an arrow/line/circle". [Datawrapper range highlights](https://www.datawrapper.de/blog/better-more-responsive-annotations-in-datawrapper-data-visualizations), "Improved range highlights".
- Why: says what happened at the spike, where the reader is looking, and survives a phone without overlapping text.
- Build: an option object shared by the chart pieces, `notes: [{at, series?, text} | {from, to, text} | {y, text}]`. Text is HTML over the SVG, with a leader line. A container query swaps to numbered markers plus an `<ol>`. The `<ol>` always exists for screen readers. `--note-ink`, `--note-range`.
- Slop risk: low if the caller writes the text. High if a demo annotates "peak" and "low" that are already visible.

### 3. `report-table` (components or type, plain HTML and CSS)
- Does: a read-only table with units in headers, optional in-cell bar or heat column, highlighted row, and its own keyboard-scrollable region.
- Seen at: [Datawrapper table guide](https://www.datawrapper.de/blog/guide-what-to-consider-when-creating-tables), "How to create better tables" (repeated words go in the header, bars only for the key column, one gradient per measure). [Roselli, under-engineered responsive tables](https://adrianroselli.com/2020/11/under-engineered-responsive-tables.html), HTML and CSS sections.
- Why: reports and docs need a good static table far more often than a grid. `data-table` itself says a read-only table should be a plain `<table>`.
- Build: `.report-table` CSS. Wrapper `role="region" aria-labelledby tabindex="0"` with `overflow:auto` and a focus outline. Sticky first column. Bars as a `linear-gradient` sized by `--v` on the cell, with the number as text. `--report-table-bar`, `--report-table-row`. No script. Roselli notes a 2026 update saying the WCAG group no longer requires the role; keeping it costs nothing.
- Slop risk: low. Avoid zebra stripes plus borders plus heat fill together.

### 4. `fan-chart` (dataviz)
- Does: history as a line, then a forecast with graded probability bands and optional named scenario lines.
- Seen at: [OBR, presenting uncertainty](https://obr.uk/box/presenting-uncertainty-in-our-forecasts/), Charts A and B. [Datawrapper confidence intervals](https://www.datawrapper.de/docs/how-to-show-confidence-intervals-in-datawrapper-line-charts), shaded band on a temperature line.
- Why: capacity, spend and ETA forecasts are dashboard staples. OBR reports that 2023 inflation (7.3%) fell outside its March 2023 fan's 80% band, because the bands came from calmer past errors; scenarios were added for that reason.
- Build: `fanChart({history, forecast:[{t, mid, bands:[[lo,hi]...]}], basis, scenarios})`. Require `basis` (how the bands were built), as `interval-plot` requires `interval`. Bands are `color-mix` steps of one ink with hairline edges; forecast line dashed. Table lists mid and every bound.
- Slop risk: medium. A soft gradient cone with made-up bounds is decoration. The required `basis` guards against that.

### 5. `scroll-steps` (layouts)
- Does: a sticky figure that changes state as short text steps scroll past.
- Seen at: [Pudding, sticky scrollytelling](https://pudding.cool/process/scrollytelling-sticky/), "In Action" and "The Code". [Pudding, responsive best practices](https://pudding.cool/process/responsive-scrollytelling/), "To scroll or stack?" (avoid `vh` for triggers). [Scrollytelling design patterns](https://scrollytelling.ai/scrollytelling-design-patterns/), accessibility section (a vendor site, secondary).
- Why: the one editorial form portfolios and write-ups want that the library lacks.
- Build: `<scroll-steps>` with a `figure` and an `ol` of steps; `position:sticky`; `IntersectionObserver` sets `data-step` and fires an event. Never intercept wheel or touch. Reduced motion, narrow container or no script: unstick, and show one static figure state above each step. Steps are focusable, so tabbing also advances the figure. All meaning stays in the step text.
- Slop risk: high if the figure only fades or zooms. Demo must change real data per step.

### 6. `type-tester` (type)
- Does: an editable sample line with size, leading, tracking, weight and OpenType feature toggles.
- Seen at: [Pangram Pangram, Neue Montreal](https://pangrampangram.com/products/neue-montreal), tester blocks with a style menu, Size/Leading/Spacing sliders and `liga`, `case`, `dlig`, `tnum` chips. [GT America specimen](https://www.grillitype.com/typeface/gt-america), "Specimen": a large line with Upright/Italic, weight and size shown above it.
- Why: `type-specimen` only shows; portfolios and theme picking need to try.
- Build: `<type-tester>` with native `input[type=range]`, `select`, checkboxes, and a `contenteditable="plaintext-only"` sample with a label. Read faces from theme tokens. Show a feature toggle only if it changes the measured width or glyphs; `data-numerals` records that the served Google Fonts files mostly lack `onum` and `zero`.
- Slop risk: medium. Pill-shaped controls in a rounded grey card is the generic version; use rules and labels.

### 7. `arrow-plot` (dataviz)
- Does: one row per item, before and after joined by an arrow or a bar, with the gap written.
- Seen at: [Datawrapper arrow and range plots](https://www.datawrapper.de/blog/new-arrow-and-range-plots), both sections and the pay-gap example.
- Why: reads long labels better than a slope chart and shows gap size directly.
- Build: `arrowPlot(rows, {labels, kind:'arrow'|'range', sort})`, `interval-plot` row layout. Direction is the arrowhead plus a signed number. `--arrow-ink`, `--arrow-on`. Table: before, after, change.
- Slop risk: low.

### 8. `quantile-dots` (dataviz)
- Does: draws a predicted distribution as a fixed number of countable dots, with a draggable threshold that reads "7 in 20 above 300 ms".
- Seen at: [Wilke, Visualizing uncertainty](https://clauswilke.com/dataviz/visualizing-uncertainty.html), section 16.1, the quantile dotplot figure.
- Why: a reader counts instead of judging area under a curve. Fits latency, ETA and finish-date estimates.
- Build: `quantileDots(samples, {dots:20, threshold, unit})`. Threshold is a native range input. Dots past it are hollow as well as colored. Table of the quantiles.
- Slop risk: low. Dot fields with no count or axis would read as texture.

### 9. `version-log` (components)
- Does: a release list with version, date, status, what changed and what is next.
- Seen at: [Future Fonts, Name Mono](https://www.futurefonts.com/arrowtype/name-mono), "Version 1.1 Notes" ("What's New" / "What's Next") and "Version History".
- Why: project pages and docs need it, and it shows work that is unfinished without apologising for it.
- Build: plain CSS over an `ol` of `article`, with `time datetime`. Older entries in `details`. Status is a word. No script.
- Slop risk: medium. A dotted vertical timeline with colored "New" pills is a tell. Use rules and a version column.

### 10. `term` (type)
- Does: a dotted-underline term that opens its definition in a popover.
- Seen at: [OWID life expectancy](https://ourworldindata.org/grapher/life-expectancy), "Period life expectancy" underlined in the chart subtitle. [Gwern, sidenotes](https://gwern.net/sidenote), which notes native `abbr` tooltips cover only the simple cases.
- Why: defines a metric where it is used, on dashboards and in docs.
- Build: `<button class="term" popovertarget>` plus `popover`; placement from `anchor-menu`. Click and Enter only, not hover-only; Escape closes natively. Definitions print as a list.
- Slop risk: low. Underlining every noun is noise.

### 11. `footnote-pop` (type, enhancement)
- Does: shows a footnote beside its marker on click, leaving the list at the foot.
- Seen at: [Gwern, sidenotes](https://gwern.net/sidenote), intro and pop-in screenshot caption. [Tufte CSS](https://edwardtufte.github.io/tufte-css/), "Sidenotes" (notes hidden until toggled on small screens).
- Why: `long-read` footnotes make the reader jump to the end and back.
- Build: script copies each target note into a `popover` next to the marker; without script the links work as now. Share the positioning with `term`; one module may serve both.
- Slop risk: low.

### 12. `chart-frame` (dataviz)
- Does: title, one-line subtitle, chart/table switch, source line and CSV download around any chart.
- Seen at: [OWID life expectancy](https://ourworldindata.org/grapher/life-expectancy), Table/Map/Line/Bar tabs; the Table view shows latest value plus a trend sparkline per row. [FT Covid tracker](https://ig.ft.com/coronavirus-chart/), source and update time under the chart.
- Why: every report chart needs a source and date; today only a collapsed "Data" block exists.
- Build: extend `v.figure` with `source`, `updated`, `download`. Table view reuses the `viz-core` table. CSV is a `Blob` link; prefix cells starting `= + - @` to block spreadsheet formula injection.
- Slop risk: medium. Card, icon buttons and a kebab menu around every chart is dashboard filler.

### 13. `series-picker` (components)
- Does: chooses up to N series from a long list, shown as removable chips or a checklist with current values.
- Seen at: [FT Covid tracker](https://ig.ft.com/coronavirus-chart/), "select up to six" chip field. [OWID life expectancy](https://ourworldindata.org/grapher/life-expectancy), right panel: search, sort, checkboxes with values.
- Why: the control that makes a line chart with 200 series usable.
- Build: `<series-picker max="6">`, a search input plus a native checkbox list; chips are buttons named "Remove X". Announce the limit politely.
- Slop risk: low.

### 14. `style-stack` (type)
- Does: every weight and italic of a family set as its own name, one per line, or the same paragraph side by side at three weights with labels.
- Seen at: [Commercial Type, Graphik](https://commercialtype.com/catalog/graphik), family list. [GT America specimen](https://www.grillitype.com/typeface/gt-america), three 16px columns labelled Regular, Medium, Bold.
- Why: shows a family's range faster than a weight table; good for portfolio and brand pages.
- Build: `<style-stack weights="300 400 700" italic>`; real text, labels in mono. Skip weights the face does not have (check `document.fonts`), so nothing is faux-bolded.
- Slop risk: low.

### 15. `tile-map` (dataviz)
- Does: regions as equal squares in rough geography, each holding a value, arrow or sparkline.
- Seen at: [NYT Graphics hub](https://www.nytimes.com/spotlight/graphics), the state-grid map with arrows on the lead story (seen on the hub only). [FlowingData tutorials](https://flowingdata.com/category/tutorials/), "Grid Map with Stacked Areas" (listing only).
- Why: compares regions without large states dominating; also works for datacentres or racks.
- Build: CSS grid from `[{code, col, row, value}]`; caller supplies the layout. Arrow keys follow grid neighbours. Table fallback.
- Slop risk: low, but narrow use. Rank reflects that.

## Refinements to existing pieces

Demos were opened at `http://localhost:8792` in the paper theme. I did not check the other eleven themes, and I read console errors only on the marey and fit-headline demos (none).

1. **`sparkline-table`: change in a percent row is ambiguous.** The demo shows Error rate Low 1.3%, Last 4.4%, Change "▲ +2.1%". That is a difference in points, but it reads as a relative rise. `kpi-tile` already writes "pts" when `unit` is `%`. Change: same rule at `sparkline-table.js:52`; write the test first.
2. **`sparkline-table`: unit repeated in every cell.** "k/day" and "ms" appear four times per row and widen the columns. Change: put the unit once after the row name and print bare numbers. Source: [Datawrapper table guide](https://www.datawrapper.de/blog/guide-what-to-consider-when-creating-tables) (move repeated words to the header).
3. **`data-numerals`: wide table is not keyboard-scrollable, and the README snippet has no wrapper.** In a 390px iframe the demo table is 440px wide and scrolls inside a plain `.scroll` div with no `tabindex` or name; the last column is off screen with no cue. Change: ship the region wrapper in the CSS, demo and README, as in [Roselli](https://adrianroselli.com/2020/11/under-engineered-responsive-tables.html).
4. **`docs-page`: "On this page" never shows where you are.** Scrolled to the end of the demo, no entry is marked. [Astro docs](https://docs.astro.build/en/guides/content-collections/) moves the highlight as the reader scrolls. Change: a short `IntersectionObserver` snippet setting `aria-current="location"`, styled with weight plus a rule.
5. **`interval-plot`: one interval invites reading it as a hard range.** Change: accept an optional inner pair `lo2/hi2` (for example 50% inside 95%) drawn thicker. Source: [Wilke](https://clauswilke.com/dataviz/visualizing-uncertainty.html), graded error bars, section 16.2.
6. **`long-read`: footnote markers open up the line spacing.** In the demo the line carrying marker 2 sits visibly further from the line above than its neighbours. `long-read.css:35` styles `sup a` but not the `sup` line height. Change: `.long-read sup { line-height: 0; }`, as `editorial.css:71` already does.
7. **`ridgeline`: the "p50 / p95" heading sits under the column it names**, at the far bottom right beside the axis. Change: move it above the first row. Source: [OWID table view](https://ourworldindata.org/grapher/life-expectancy), headings above values.
8. **`small-multiples`: no way to point at the panel that matters.** All twelve demo panels look alike; `slope-chart` has `highlight`. Change: add `highlight: [name]` (heavier frame and bold name) and a shared range band repeated in every panel. Source: [Datawrapper annotations](https://www.datawrapper.de/docs/how-to-create-text-annotations), "repeat an annotation in all panels".
9. **`type-specimen`: scale lines show one weight at a time.** Add a three-column same-paragraph comparison across the three weight tokens. Source: [GT America specimen](https://www.grillitype.com/typeface/gt-america).
10. **`editorial` demo: Figure 1 bars have no week labels or axis**, only "41" on the peak, so a sighted reader cannot get the other values (the `aria-label` has them). Change: label weeks and values in the SVG. It is demo markup, not the stylesheet.

## Pages opened and limits

- Also opened, little used: [FT Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary) (link list), [Klim Tiempos Text](https://klim.co.nz/retail-fonts/tiempos-text/) (spec details behind disclosure rows; tester not reached), [Future Fonts home](https://www.futurefonts.com/), [Typographica](https://typographica.org/), [Observable inline labels](https://observablehq.com/@d3/inline-labels) (marked deprecated), [Information is Beautiful](https://informationisbeautiful.net/) home, [Distill momentum](https://distill.pub/2017/momentum/).
- `graphics.reuters.com` redirects to `reuters.com/graphics`; only the index behind a privacy notice was seen, no story.
- NYT: hub page only, no interactive article. A guessed Pudding story URL returned 404.
