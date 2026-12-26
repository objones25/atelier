# Dashboard components, data-viz patterns and unusual UI objects

Researched 2026-12-24. Target: plain HTML/CSS/vanilla JS, no build step.
Source links were opened on that date. They support the pattern or the platform fact next to them. Build notes and complexity (S/M/L) are design proposals and have not been prototyped.

## Shared rules (apply to every piece)

- Numbers that get compared: `font-variant-numeric: tabular-nums`. Never signal status by color alone. Announce async updates with polite `aria-live`. Honor `prefers-reduced-motion`. ([Vercel guidelines](https://vercel.com/design/guidelines))
- Every chart takes plain data (`number[]` or `[{t, v}]`) and reads colors from CSS custom properties, so one theme file restyles the library.
- Every SVG or canvas chart gets an accessible name stating the takeaway ("CPU 62%, rising") and a `<details>` table of the values.
- Decorative objects (tubes, paper, flaps) are `aria-hidden`; the real value sits next to them as text.

## Baseline support (MDN, as of 2026-12-24)

| Feature | Status | Use for |
|---|---|---|
| [`<dialog>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) | Widely (since March 2022; some parts vary) | command palette, confirm |
| [`:has()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:has) | Widely (December 2023) | tile reacts to its own contents |
| [`@container`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@container) | Widely (February 2023; some parts vary) | tiles that resize themselves |
| [`conic-gradient()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/gradient/conic-gradient) | Widely (November 2020) | dials |
| [`offset-path`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/offset-path) | Widely (March 2022) | dot travelling a pipeline |
| [`@starting-style`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@starting-style) | Newly (August 2024) | toast entry without JS timing |
| [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API) | Newly (January 2025) | menus, tooltips |
| [`startViewTransition()`](https://developer.mozilla.org/en-US/docs/Web/API/Document/startViewTransition) | Newly (October 2025) | tile reorder, expand |
| [`anchor-name`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/anchor-name), [`position-area`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position-area) | Newly (January 2026; some parts vary) | chart tooltips |
| [`field-sizing`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/field-sizing) | Newly (June 2026) | auto-width filter inputs |
| [`animation-timeline`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-timeline) | Newly (October 2026) | scroll-linked scrubber |

"Newly" means older devices may lack it. Give anchored tooltips a fixed-position fallback.

## Charts and tiles

### 1. Context sparkline tile
- Shows: current value, trend, and whether it is normal. Use instead of the "big number plus arrow" tile.
- Build: SVG `polyline`, a gray `rect` for the normal range, one accent dot on the latest point, min/max as small text. CSS grid tile with `@container` to drop extras when narrow.
- Complexity: S
- A11y: label reads value, range and direction. The dot is not the only cue for out-of-range; add the word.
- Source: [Tufte, sparkline theory](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/) (word-sized graphics, gray normal band, accented latest reading)

### 2. Bullet chart
- Shows: one measure against a target and qualitative bands. Budget used, coverage, SLO.
- Build: CSS only. `linear-gradient` background for bands, a bar at about 1/3 height, a 2px target tick; positions from `--value` and `--target`. Bands are shades of one hue.
- Complexity: S
- A11y: single-hue bands stay legible with color blindness; label "72 of target 80, satisfactory".
- Source: [Few, bullet graph spec (PDF)](https://www.perceptualedge.com/articles/misc/Bullet_Graph_Design_Spec.pdf) (text read via search extract)

### 3. Horizon chart
- Shows: dozens of time series in about 25px each. Per-host or per-service load.
- Build: clip one area path and draw it N times, offset by band height, darker each time. SVG `<use>` as in D3, or canvas for many rows.
- Complexity: M
- A11y: needs a hover/focus readout of the real value, since banding has to be learned. Diverging data needs a non-hue cue.
- Source: [D3 horizon chart](https://observablehq.com/@d3/horizon-chart/2)

### 4. Ridgeline
- Shows: how a distribution or daily shape differs across many groups. Trades occlusion for height.
- Build: one SVG area per row, rows overlapping, opaque fill in the background color with a line on top. Latency by hour or by endpoint.
- Complexity: M
- A11y: occlusion hides values; offer the table and highlight the focused row.
- Source: [D3 ridgeline plot](https://observablehq.com/@d3/ridgeline-plot)

### 5. Small multiples grid
- Shows: the same measure for many entities without overlapping lines.
- Build: CSS grid of the tile-1 sparkline with a shared y domain; ghost the all-series average behind each panel.
- Complexity: S
- A11y: one heading per panel, DOM order equals visual order, state that scales are shared.
- Source: [Datawrapper multiple line charts](https://academy.datawrapper.de/article/77-how-to-create-small-multiple-line-charts)

### 6. Calendar heatmap
- Shows: daily values over months. Commits, runs, spend, incidents.
- Build: CSS grid, `grid-auto-flow: column`, 7 rows, one cell per day. Diverging scale for signed values.
- Complexity: S
- A11y: `role="grid"` with arrow-key movement, date and value in each cell name, pattern or glyph for extremes.
- Source: [D3 calendar](https://observablehq.com/@d3/calendar/2)

### 7. Waffle chart
- Shows: a part of 100 that people can count. Test pass share, quota.
- Build: 10x10 CSS grid, fill the first N cells.
- Complexity: S
- A11y: the whole grid is one image with a text label; separate categories by texture as well as color.
- Source: [eagereyes on waffle charts](https://eagereyes.org/blog/2008/engaging-readers-with-square-pie-waffle-charts)

### 8. Uptime strip
- Shows: 90 days of service health, one bar per day, with the percentage.
- Build: flex row of 90 bars; a popover per day, anchor-positioned, with the incident note.
- Complexity: S
- A11y: degraded and down differ in height or pattern, not only color. One tab stop, arrow keys between days.
- Source: [Statuspage uptime showcase](https://support.atlassian.com/statuspage/docs/display-historical-uptime-of-components/) (90-day display)

### 9. Marey "train schedule" for jobs (surprise)
- Shows: items moving through stages over time: CI jobs, orders, batch pipelines. Slope is speed; a flat segment is a stall.
- Build: SVG, y = stages, x = time, one polyline per item; highlight on hover.
- Complexity: M
- A11y: table of slowest items; lines keyboard-focusable.
- Source: [Tufte, graphical timetables](https://www.edwardtufte.com/notebook/graphical-timetables/)

## Instruments and physical objects

### 10. Strip-chart recorder (surprise)
- Shows: a live signal as ink on scrolling paper, with event annotations in the margin. Better than a redrawing line chart for "what just happened".
- Build: canvas; shift the image left each tick, draw the new segment, CSS grid-paper background, a pen nib at the right edge.
- Complexity: M
- A11y: pause button; reduced motion steps once per second; latest value as text.
- Source: [Chart recorder](https://en.wikipedia.org/wiki/Chart_recorder)

### 11. Oscilloscope trace
- Shows: waveforms, request jitter, audio. Phosphor persistence shows variance.
- Build: canvas; each frame paint a low-alpha background over the old one, then stroke the new trace. `requestAnimationFrame`, stopped when off-screen.
- Complexity: S
- A11y: decorative unless paired with min/max/last text; freeze control; no animation under reduced motion.
- Source: [MDN, Web Audio visualizations](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Visualizations_with_Web_Audio_API)

### 12. Segment and nixie readouts
- Shows: one hero number: countdown, queue depth, build time.
- Build: 7-segment via the DSEG font (SIL OFL 1.1) with a faint all-segments-on layer behind. Nixie: stacked digit glyphs at low opacity, the lit one orange with `text-shadow`.
- Complexity: S
- A11y: the glyph layers are `aria-hidden`; real text is visually hidden beside them. Check contrast of the unlit layer does not muddy digits.
- Sources: [DSEG](https://github.com/keshikan/DSEG), [Nixie tube](https://en.wikipedia.org/wiki/Nixie_tube), [segment displays](https://en.wikipedia.org/wiki/Seven-segment_display)

### 13. Split-flap board
- Shows: a small table of statuses that change rarely: deploys, departures, queue. The flip draws the eye to what changed.
- Build: per character, two halves with `rotateX` keyframes, cycling the alphabet to the target. Flip changed cells only.
- Complexity: M
- A11y: a real `<table>` holds the text; flaps are `aria-hidden`; instant swap under reduced motion.
- Source: [Clicktorelease split-flap](https://www.clicktorelease.com/blog/split-flap-display/) (2012; take the idea, rewrite the code)

### 14. Receipt-printer run log (surprise)
- Shows: a finished run as an itemized receipt: steps, durations, cost, total. Good for agent runs and invoices.
- Build: monospace column, torn edge with a CSS `mask`, lines revealed with `steps()` animation; print stylesheet for a real 80mm print.
- Complexity: S
- A11y: it is plain ordered text; animation never delays access to content.
- Source: [receiptline](https://github.com/receiptline/receiptline) (receipt markup language, for layout conventions)

### 15. Punch-card matrix (surprise)
- Shows: a boolean matrix: feature flags by environment, test by platform, permissions.
- Build: card shape with a clipped corner; CSS grid of real checkboxes styled as holes; `:has(:checked)` lights the row label.
- Complexity: S
- A11y: native checkboxes keep keyboard and state; visible row and column headers.
- Source: [masswerk virtual keypunch](https://www.masswerk.at/keypunch/)

### 16. Flight-strip queue (surprise)
- Shows: work items as narrow racked strips with fixed fields (id, owner, ETA, state) that move between bays. A denser kanban.
- Build: fixed-column grid per strip; view transitions on move; drag plus "move to" menu in a popover.
- Complexity: M
- A11y: the menu is the keyboard path; announce moves politely.
- Source: [Flight progress strip](https://en.wikipedia.org/wiki/Flight_progress_strip)

## Interaction and state patterns

### 17. Command palette
- Shows: every action, searchable. Include each command's shortcut in `<kbd>` chips.
- Build: `<dialog>` + input with combobox/listbox roles + substring filter over an array. No open animation: it is used too often.
- Complexity: M
- A11y: follow the APG combobox keys and `aria-activedescendant`; restore focus on close; platform-correct modifier symbols.
- Sources: [APG combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [Rauno on command menus](https://rauno.me/craft/interaction-design), [`<kbd>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/kbd), [cmdk](https://github.com/dip/cmdk) (React; behavior reference only)

### 18. Timeline scrubber with density
- Shows: pick a moment in logs or run history; bars behind the thumb show where events cluster.
- Build: native `<input type="range">` over an SVG histogram; `<datalist>` for ticks.
- Complexity: S
- A11y: native keyboard support; set `aria-valuetext` to the readable time.
- Source: [MDN range input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/range)

### 19. Live log tail
- Shows: newest lines, follow mode, pause on scroll-up, "N new lines" chip, level filter.
- Build: `<ol role="log">`, cap the DOM at a fixed line count, follow only if already at the bottom.
- Complexity: M
- A11y: `log` is polite by default; add `aria-live="off"` on fast streams and announce a periodic summary instead.
- Source: [MDN log role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/log_role)

### 20. Loading ladder: nothing, spinner, skeleton, estimate
- Shows: under 1 s nothing; 1 to 10 s spinner for one tile or skeleton for a page; over 10 s an estimated progress bar.
- Build: `<progress>` (no `value` means indeterminate); one skeleton class. Delay spinners 150-300 ms and keep them 300-500 ms to avoid flicker.
- Complexity: S
- A11y: hide skeleton shapes from screen readers and give a visually hidden "Loading"; do not rely on `aria-busy`.
- Sources: [NN/g skeletons](https://www.nngroup.com/articles/skeleton-screens/), [Vercel guidelines](https://vercel.com/design/guidelines), [Roselli, accessible skeletons](https://adrianroselli.com/2020/11/more-accessible-skeletons.html), [`<progress>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/progress)

### 21. Empty state that teaches
- Shows: why it is empty, what will appear, one action. Separate variants for never-configured, no-results and failed.
- Build: static block, optionally a ghosted sample chart labelled "example".
- Complexity: S
- A11y: real heading and button; the ghost chart is `aria-hidden`.
- Source: [NN/g empty states](https://www.nngroup.com/articles/empty-state-interface-design/)

### 22. Toast with a paper trail
- Shows: passive confirmations only, never errors that need action. Each also lands in a persistent history drawer.
- Build: `popover="manual"` + `@starting-style`; a live region present before the message is inserted.
- Complexity: S
- A11y: pause the timer on hover and focus; no sole action inside a vanishing toast.
- Sources: [Roselli, toast messages](https://adrianroselli.com/2020/01/defining-toast-messages.html), [NN/g notifications](https://www.nngroup.com/articles/indicators-validations-notifications/)

### 23. Diff view
- Shows: what changed in config, prompts or snapshots; unified or side by side by container width.
- Build: line diff to a two-column grid. diff2html renders unified diffs if a script tag is acceptable; computing a diff in-house is the extra work.
- Complexity: M (rendering S with diff2html)
- A11y: `+`/`-` gutter and `<ins>`/`<del>`, not only red and green.
- Source: [diff2html](https://diff2html.xyz/)

## Gauges done well

Prefer the bullet chart (#2). For a single bounded value use native [`<meter>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meter) with `low`, `high` and `optimum`; MDN says [not to use meter for progress or unbounded values](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/meter_role). An analog dial (conic-gradient arc plus a rotated needle) is for instrument-panel themes only: put the number in text under it.

## Top 6 picks

1. **Context sparkline tile (#1).** Smallest code, used on every dashboard, and the base for small multiples.
2. **Bullet chart (#2).** CSS only; replaces gauges and progress bars.
3. **Uptime strip (#8).** Reuses for health, test history and cron runs; exercises popover and anchor positioning.
4. **Command palette with kbd chips (#17).** Turns any project dashboard into an app.
5. **Strip-chart recorder (#10).** The signature live-data object.
6. **Receipt-printer run log (#14).** Cheap, surprising, and fits run or cost summaries.

## Not covered

Mobbin-like galleries and Stripe writeups were not used. The Linear redesign post was opened but supplied no component idea. Nothing was built or tested in a browser.
