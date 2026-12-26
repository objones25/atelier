# Data fields and type elements

Researched 2026-12-25. Question: which further data fields (`fields` kit) and type elements (`type` kit) would help someone building dashboards, docs, reports, portfolios and apps?

"Fields" is read as the `fields` kit (backdrops and data fields), not form inputs. Every "seen at" page was opened in a browser that day. Build notes, knob names and slop risks are proposals; nothing was prototyped. No code or art was copied.

Shared rules for all of these: tokens only, knobs as `var()` fallbacks, no dependencies. Fields extend `AtelierField`, give a `.field__sr` text twin, throw on bad data, and draw one still frame. None below needs animation, so reduced motion shows the same picture. A keyboard note appears only where something is interactive.

## Proposed pieces, ranked

### 1. `mid-truncate` (type)
- Does: shortens a long ID, path, branch or URL in the middle, so both ends stay readable.
- Seen: [Geist MiddleTruncate](https://vercel.com/geist/middle-truncate), the examples list (branch, preview URL, deployment ID, commit SHA, file path) and the width slider under it. [Primer Truncate](https://primer.style/product/components/truncate/) offers only a trailing ellipsis (page intro).
- Why: the ends of a hash or path are what tell two rows apart, and an end ellipsis removes one of them. Fits tables, log views and deploy lists.
- Build: `<mid-truncate>` around the text; keep the full string in the DOM as the accessible and copyable text, draw the shortened one with `aria-hidden`, refit on `ResizeObserver` with a bounded binary search on canvas `measureText`. Copying a selection must give the full string. `--mid-truncate-tail` (characters kept at the end). Full value on focus or hover, focusable only when truncated.
- Slop risk: low. Wrong for prose and names.

### 2. `field-stripes` (fields)
- Does: one vertical band per period, tinted by value, behind a report cover or section head.
- Seen: [Show Your Stripes, globe](https://showyourstripes.info/s/globe), the large panel (annual bands 1850-2025, no axes; tabs add labels and scale). The page shows a Creative Commons attribution licence and names Ed Hawkins; credit him.
- Why: a long series reads as one shape at a glance, and it is real data where a gradient hero would be decoration.
- Build: `values` (2 to 2,000), `mid` (the neutral point), bands mixed with `color-mix` from `--viz-seq-lo` to `--viz-seq-hi` around `--surface`. `--field-mask` under text, or text on a solid plate. Twin: first, last, min, max, table up to 600. Hue is the only channel, so the README must say to print the key figures and test forced colors.
- Slop risk: medium. Without a caption naming the series it is a gradient.

### 3. `xref` (type, or components)
- Does: numbers figures, tables and sections, and writes "Figure 3" into each reference from its target.
- Seen: [Quarto cross-references](https://quarto.org/docs/authoring/cross-references.html), "Overview" (a labelled figure and the sentence that refers to it) and the right-hand list of referenceable kinds.
- Why: hand-typed numbers go wrong when a figure is added. Reports and docs in plain HTML have no numbering of this kind.
- Build: `xref(root)` walks `[data-xref="figure"]` in document order and fills `<a data-xref-to="id">`. A missing target throws. Links are ordinary links with `:focus-visible`; the target gets `tabindex="-1"` and takes focus. `--xref-link`. No animation.
- Slop risk: low.

### 4. `clauses` (type, plain CSS plus a small script)
- Does: numbered, nested, individually linkable clauses (4, 4(2), 4(2)(a)) for policies, terms and specs.
- Seen: [Equality Act 2010, section 4](https://www.legislation.gov.uk/ukpga/2010/15/section/4), the provision text: section number hung left of the title, items indented in two levels, previous/next provision under it. The inserted-provisions box above uses `s. 78(3A)(3B)` references. The item letters did not show in my render.
- Why: people cite a clause, so each needs a stable number and a link. `long-read` and `docs-page` do not give this.
- Build: nested `ol` with CSS counters, numbers in the margin, real `id` per item written in the HTML (stable across edits), a "copy link" button shown on focus and hover. Put the number in real text, not only `::marker`, so it copies and the harness sees it. `--clauses-indent`, `--clauses-number`.
- Slop risk: low.

### 5. `field-units` (fields)
- Does: draws one dot per thing ("4,810 requests, 312 failed"), with the subset in a second shape and colour.
- Seen: [Dot distribution map](https://en.wikipedia.org/wiki/Dot_distribution_map), lead paragraph and the one-to-one type in the contents.
- Why: shows the size of a count that a percentage hides. `waffle-chart` is for shares of 100; this is for raw counts.
- Build: `total`, `marked`, `label`, `unit`; cap drawn dots at 20,000 and throw above it rather than sample silently; `--field-units-dot` (`--line-strong`), `--field-units-marked` (`--bad`). Marked dots are crosses, as in `field-rain`. Twin: the two counts and the share.
- Slop risk: medium. Use only when "one dot is one thing" is true, and say so in the caption.

### 6. `redline` (type, plain CSS plus a toggle)
- Does: shows tracked changes in running prose, with "marked", "old" and "new" views.
- Seen: [MDN ins](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/ins), the "Try it" example pairing `del` and `ins`. [Equality Act, section 4](https://www.legislation.gov.uk/ukpga/2010/15/section/4), the "Latest available / Original" switch in the left column.
- Why: `diff-view` is for code lines. Policy, pricing and contract changes are sentences.
- Build: authored `del`/`ins`, no diffing. Strike and underline plus visually hidden "removed:" and "added:", colour from `--bad`/`--good`. Three radio buttons for the view; change count in text.
- Slop risk: low.

### 7. `equation-key` (type)
- Does: a MathML formula whose symbols are keyed to their definitions, highlighted together.
- Seen: [Distill, Why momentum really works](https://distill.pub/2017/momentum/), the gradient descent equation in the body; [MDN math](https://developer.mozilla.org/en-US/docs/Web/MathML/Reference/Element/math) (marked Baseline widely available).
- Why: docs and explainers lose readers at symbols. Native MathML needs no math library.
- Build: same contract as `figure-words` (key, colour plus underline style, hover and focus, four keys at most) applied to `<mi data-key>`. The definition list is the text twin. No animation.
- Slop risk: low. Check how the theme fonts render math before building; this is the main unknown.

### 8. `field-daylight` (fields)
- Does: one 24-hour band per place, showing its day, twilight and night, with a "now" line.
- Seen: [Every Time Zone](https://everytimezone.com/), the stacked city bars and the vertical current-time line; [timeanddate day and night map](https://www.timeanddate.com/worldclock/sunearth.html), the shaded twilight steps.
- Why: answers "is it night where they are" for on-call rosters, team pages and status pages. No coastline data needed in the row form.
- Build: `lat`, `lon`, `zone` (IANA), `time` for a fixed still; solar elevation computed locally (formula source not yet checked). Night is hatched as well as darker. Twin: local time and "daylight" or "night" per place.
- Slop risk: low.

### 9. `leaders` (type, plain CSS)
- Does: rows of name, dot leader, value for price lists, spec sheets and contents pages.
- Seen: [W3C dot leaders](https://www.w3.org/Style/Examples/007/leaders.en.html), the menu example at the top.
- Why: joins a label to a far value without a full table.
- Build: `dl` with a flex pseudo-element border between `dt` and `dd`, `--leaders-style` (`dotted`), `--leaders-line` (`--line-strong`), wraps cleanly at 390px. The harness does not see pseudo-element text, so use a border, not typed dots.
- Slop risk: low.

### 10. `link-mark` (type, plain CSS)
- Does: a small mark after a link saying where it goes (another site, a PDF, a section of this page).
- Seen: [Gwern design page](https://gwern.net/design), links in the abstract and epigraph (different icons after site, GitHub, Wikipedia and file links).
- Why: tells the reader before the click. Useful in docs and changelogs.
- Build: attribute selectors (`[href$=".pdf"]`, `[href^="#"]`, `[rel~="external"]`), masked inline SVG in `currentColor`, three kinds only, hidden words added in the markup for screen readers. No per-site logos.
- Slop risk: medium; more than three marks becomes confetti.

### 11. `field-stipple` (fields)
- Does: redraws your own photo as ink stipples in the theme colours.
- Seen: [Voronoi stippling](https://observablehq.com/@mbostock/voronoi-stippling), the portrait under the intro.
- Why: one portrait works in all sixteen themes, including e-ink and print. For portfolios and about pages.
- Build: `src` (same origin) and required `alt`; weighted Lloyd relaxation with a fixed iteration cap, seeded, still; a load failure shows the plain `img` and logs the error. `--field-stipple-ink` (`--ink`).
- Slop risk: medium. A tainted or low-contrast image gives mush.

### 12. `field-seal` (fields)
- Does: a small symmetric mark generated from a string, for telling projects, services or accounts apart.
- Seen: [Jdenticon](https://jdenticon.com/), the preview square and name box in the header.
- Why: a stable recognisable tile with no uploaded image.
- Build: hash `value`, symmetric grid of our own shapes, `--viz-1..6`. `aria-hidden` beside a printed name, which is required. Never the only identifier.
- Slop risk: medium. Skip it if names alone are enough.

## Refinements to existing pieces

1. `field-tide`, demo bug. In the demo's "db-primary disk" card the text says "Over the 80% line" but no threshold line or hatching is visible: `.tile` sets `--field-mask: linear-gradient(transparent 45%, black 75%)`, which hides the top of the canvas where 80 of 100 falls. Seen at `/skills/fields/pieces/field-tide/demo.html` (nocturne, 1480px). Change the demo's mask or `max` so the line shows, and warn about it in the README. Stripes-style fields that keep data unmasked and text on a plate ([Show Your Stripes](https://showyourstripes.info/s/globe)) do not have this problem.
2. `field-rain`: in the demo's "Image resizer" row, streaks and crosses run through "2,710 req/s, 14% errors since 09:12", even at `--field-intensity: 0.3`. Give it the solid backing on direct children that `field-tide` has (`--field-rain-backing`). The kit's own taste rule warns about this.
3. `field-contour` with data: `rows` and `columns` feed only the hidden table, so the demo types hour labels by hand and has no day labels. Draw the names at the left and bottom edges when given. [Plot raster](https://observablehq.com/plot/marks/raster) shows both axes on its first heatmap.
4. `field-contour`: accept `points` ([x, y] pairs) and contour their density, for scatter too dense to read. Source: [Plot density](https://observablehq.com/plot/marks/density), the first figure (contours over dots).
5. `editorial`: add an epigraph (quote and right-set source opening a section). Source: [Tufte CSS](https://edwardtufte.github.io/tufte-css/#epigraphs).
6. `fit-headline`: in the demo's three cards the fitted figures start at visibly different heights under the card edge. Try `text-box-trim` ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/text-box-trim), marked newly available in 2026) with the current layout as fallback. The fix is untested.

## Already researched, still not built

Not re-proposed. `term`, `style-stack` (editorial-type.md), `wall-text`, `rule-arrow` (galleries.md), `detail-levels` (portfolios.md), `line-badge` (maps-wayfinding.md), `field-streamline`, `wall-drawing` (line-art.md). If "fields" meant form inputs: `date-fields`, `char-count`, `inline-edit` (public-design-systems.md).

## Pages opened

Used above: showyourstripes.info/s/globe, vercel.com/geist/middle-truncate, primer.style truncate, quarto.org cross-references, legislation.gov.uk/ukpga/2010/15/section/4, en.wikipedia.org Dot_distribution_map, MDN `ins`, MDN `math`, distill.pub/2017/momentum, everytimezone.com, timeanddate.com sunearth, W3C leaders, gwern.net/design, the Voronoi stippling notebook, jdenticon.com, Plot density, Plot raster, Tufte CSS, MDN `text-box-trim`.

Opened, gave nothing: [MDN formatRange](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/formatRange) (too small for a piece), [Leipzig glossing rules](https://www.eva.mpg.de/lingua/resources/glossing-rules.php) (interlinear gloss is too niche), [Practical Typography, hyphenation](https://practicaltypography.com/hyphenation.html), [GOV.UK style guide](https://www.gov.uk/guidance/style-guide/a-to-z), [OWID factory farming](https://ourworldindata.org/how-many-animals-are-factory-farmed), [Draftable](https://www.draftable.com/compare) (landing page only), [pudding.cool](https://pudding.cool/), [neal.fun deep sea](https://neal.fun/deep-sea/).

Failed: `mkorostoff.github.io/1-pixel-wealth/` (404), `legislation.gov.uk/ukpga/2018/12/section/45` (page not found).

Injection attempts: none seen. Cookie banners and ads were left untouched.
