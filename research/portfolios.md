# Details from personal sites and portfolios

Researched 2026-12-25. Site claims come from the HTML of pages fetched with curl that day, read as text and class names. The sites were not rendered in a browser, so nothing here says how a remote interaction looks or feels beyond what its author wrote. Atelier refinements were checked against the code and, where noted, Playwright (Chromium) screenshots of the demos served locally.

Pages opened that informed this: rauno.me (craft index and essays), paco.me, emilkowal.ski (five essays), joshwcomeau.com, ciechanow.ski (watch, GPS), maggieappleton.com (home, patterns, colophon, two essays), lynnandtonic.com (about, archive), brittanychiang.com, devouringdetails.com, linus.zone, thesephist.com, robinrendle.com, sarah.dev, ishadeed.com, nan.fyi, samwho.dev (two essays), redblobgames.com (three pages), cassidoo.co, jhey.dev (home, index), benji.org (five posts), henry.codes, gwern.net/design, brandur.org, ericwbailey.website, wattenberger.com, distill.pub, awwwards.com/websites/portfolio.

Did not load: siteinspire.com (429), tympanus.net/codrops (403). The awwwards page returned only its filter chrome, and notes.andymatuschak.org only an intro, so neither is a source below.

## Proposed new pieces, ranked

Knobs below are `var()` fallbacks, for example `var(--copy-code-bg, var(--surface-2))`.

### 1. copy-code (components)
- Does: a code or command block with a copy button that confirms in place.
- Seen: a "Copy to clipboard" button on the install command at https://www.benji.org/liveline and https://www.benji.org/agentation; "Copy email" at https://rauno.me/.
- Why: the docs-page demo has code blocks and no way to copy them (checked: zero copy buttons). Its rollout command does not fit at 1100px and has to be scrolled.
- Build: `<copy-code>` wraps a `pre`; adds a real button, `navigator.clipboard.writeText`, label changes to "Copied" with a tick for about 2s, announced by `role="status"`. A rejected write selects the text and says "Press Cmd+C". Optional `data-prompt` draws `$ ` with CSS so it is never copied. Knobs `--copy-code-bg`, `--copy-code-inset`. Reduced motion: label swaps with no transition.
- Slop risk: low. Avoid a morphing-icon flourish.

### 2. link-peek (components)
- Does: hovering or focusing an in-site link shows a card with that target's title, date and first lines.
- Seen: https://gwern.net/design, "Feature Overview" (annotated links open a mini page with metadata and abstract; popups can be turned off). https://distill.pub/2020/communicating-with-interactive-articles/ describes the same as details-on-demand.
- Why: readers check a reference without losing their place; useful in docs, changelogs and incident reports.
- Build: `<a data-peek="#id">` or `data-peek-title` / `data-peek-text`, shown in a `popover` placed with the anchor-menu code. No fetching of remote pages, no HTML injection (`textContent` only). Open after `--link-peek-delay_ms` 400, close on Esc, leave or blur, pointer can move onto it (WCAG 1.4.13). Touch: no peek, the link just works. Mark peekable links with a dotted underline. No recursion. Reduced motion: no fade.
- Slop risk: low if it carries real metadata; high if it is a thumbnail card on every link.

### 3. figure-words (type or layouts)
- Does: words in the prose are keyed to parts of a figure; each shares its mark, and hovering or focusing either one highlights both.
- Seen: https://ciechanow.ski/mechanical-watch/ (84 `color_blue`, 75 `color_yellow`, 55 `color_red` spans in the article text). https://www.redblobgames.com/making-of/little-things/, sections 1.1 "Inline legend" and 1.2 "Color in diagrams match text".
- Why: removes the trip to a legend. Works for dashboard explanations ("p95 rose while the median held").
- Build: `<span data-part="p95">` and SVG/HTML elements with the same `data-part`; a small script toggles `data-active` across both and dims others with `opacity: var(--figure-words-dim, .35)`. Each key gets `--viz-n` plus a distinct underline style (solid, dashed, dotted, double), so color is not alone. Words are `tabindex="0"` with `aria-describedby`. Reduced motion: instant.
- Slop risk: medium if every noun is colored. Cap at four keys per figure.

### 4. scrub-number (components)
- Does: a number inside a sentence that you drag or arrow to change, with dependent values recomputing.
- Seen: https://www.redblobgames.com/making-of/draggable/, the intro ("dragging this number left/right").
- Why: capacity and cost docs ("at [12] replicas this costs $X") become a calculator without a form.
- Build: `<scrub-number min max step value name>`, `role="spinbutton"`, pointer capture with `touch-action: pan-y`, arrows, PageUp/Down, Home, End, double-click or Enter to type. Emits `input`. Dotted underline and `ew-resize` cursor as the affordance. Knob `--scrub-number-px-per-step`. No motion.
- Slop risk: low. Do not use for settings that save.

### 5. step-figure (layouts)
- Does: one figure with Previous/Next and a scrubber, so a process is read one state at a time.
- Seen: https://www.nan.fyi/magic-motion ("Previous step / Next step" under the FLIP figures); https://samwho.dev/memory-allocation/ (slider moves a simulation forward and back).
- Why: explains a deploy, retry ladder or queue without autoplay; reader controls pace.
- Build: `<step-figure>` with children `data-step`; a native `range` plus two buttons, caption per step in an `aria-live="polite"` region, no autoplay, no loop. Hidden steps use `hidden`; printing shows all in order. Reduced motion: hard swap (otherwise `--dur-2` cross-fade).
- Slop risk: low. It is slop if the steps are decorative.

### 6. compare-wipe (components)
- Does: before and after stacked, with a draggable divider that clips the top one.
- Seen: https://emilkowal.ski/ui/the-magic-of-clip-path (comparison slider built with `clip-path` rather than resizing boxes).
- Why: visual regression, redesigns, chart before and after a change. diff-view covers text only.
- Build: two children in one grid cell, `clip-path: inset(0 0 0 var(--compare-wipe-at, 50%))`, a visually hidden native `range` driving the variable (keyboard and screen reader for free), visible handle, both sides labelled in text. No motion.
- Slop risk: medium on a marketing hero; fine for real screenshots.

### 7. range-measure (dataviz)
- Does: drag across a line chart to read the change between two points (difference, percent, duration).
- Seen: adjacent ideas at https://rauno.me/craft/graph-slider (indicator on the line, fixed label, rest of the path grayed with `clip-path`) and https://www.benji.org/liveline (scrub crosshair). Neither page describes two-point measuring; that part is my proposal.
- Why: "how much did it rise between the deploy and now" is the question a single-point tooltip can't answer.
- Build: add to `viz` scrub: pointer drag or Shift+arrows sets an anchor, a band uses `--accent-soft`, readout in text with sign and units, Esc clears. Announce on release only.
- Slop risk: low.

### 8. inline-spark (dataviz)
- Does: a word-sized sparkline or legend swatch inside running text.
- Seen: https://www.redblobgames.com/making-of/little-things/, section 1.1 (small SVGs sized in em inside sentences; it names sparklines as related).
- Why: status reports and docs can show shape beside the number. sparkline-table needs a table.
- Build: `<inline-spark values="..." label="...">`, `width: var(--inline-spark-w, 4em); height: 1em`, last point marked, `role="img"` with first, last, min and max in the label. No motion.
- Slop risk: low.

### 9. doc-meta (layouts)
- Does: a header strip saying how finished a page is, when it was first written and last revised, and who it is for.
- Seen: https://maggieappleton.com/ai-dark-forest ("Planted", "Last tended", "Assumed Audience"); https://maggieappleton.com/colophon, "Growth Stages".
- Why: internal docs and notes go stale silently; this shows it.
- Build: plain CSS on a `dl` with `time` elements; stage is a word plus a 1-to-3 segment glyph. Name stages "draft / working / settled" rather than copying the garden metaphor. No JS, no motion.
- Slop risk: low; high if the plant emoji come with it.

### 10. filter-index (components)
- Does: an archive list with a search box focused by "/", a Recent / A-Z switch, grouped rows and an empty state that says what to try.
- Seen: https://jhey.dev/index ("Search titles and file names", "Recent · A–Z", "Nothing matches ... Try a word from a title, a file name or a year", `kbd` hint in the field).
- Why: portfolios, changelogs and runbook indexes. command-palette is a modal for actions; data-table is for queues.
- Build: enhances a plain `ul` with `data-date`; "/" ignored while typing elsewhere; result count in `role="status"`; view-switch for the order. Without JS it is the full list. Reduced motion: no change, nothing animates.
- Slop risk: low.

### 11. sibling-focus (motion or type, CSS only)
- Does: hovering or focusing one row of a list dims the others.
- Seen: https://brittanychiang.com/, Experience and Projects lists (classes `lg:group-hover/list:opacity-50` and `lg:hover:!opacity-100`, 14 of each).
- Why: holds the eye on one multi-line entry in a work history or release list.
- Build: `@media (hover:hover){ .sib:has(>li:is(:hover,:focus-within)) > li:not(:hover,:focus-within){ opacity: var(--sibling-focus-dim,.55) } }`; transition `--dur-2`, instant under reduced motion. Check contrast of the dimmed text in all themes.
- Slop risk: medium: this site is widely imitated. Skip its cursor glow entirely.

### 12. reading-mark (layouts)
- Does: a small button drops a marker at your scroll position and returns to it.
- Seen: https://rauno.me/craft/interaction-design, "Scroll Landmarks" (a prototype: double-tap the scrollbar).
- Why: long docs and reports, where you scroll up to check a definition and lose your place.
- Build: a button and the `M` key (not the scrollbar, which scripts can't own), a tick on a thin rail at the saved fraction, "Back to mark" button, `sessionStorage`. `scrollTo` smooth only without reduced motion.
- Slop risk: low. Value is unproven; it is one author's prototype.

### 13. outline-rail (layouts)
- Does: a column of short ticks, one per heading, showing where you are; labels appear on hover or focus.
- Seen: https://devouringdetails.com/ lists a "Line Minimap" prototype; https://rauno.me/craft/minimap exists but its text holds only the title. I did not see either rendered.
- Why: table of contents for widths with no room for one.
- Build: real links in a `nav`, tick length by heading level, current one via `IntersectionObserver` and `aria-current`, text always in the accessibility tree. No magnify effect.
- Slop risk: medium. Do not add dock-style swelling.

### 14. detail-levels (type)
- Does: one switch that shows a document as summary, standard or full.
- Seen: https://gwern.net/design, "Semantic Zoom" (title, abstract, margin notes, body, collapsed sections).
- Why: incident reports read by both managers and on-call.
- Build: `data-level="1|2|3"` on blocks, view-switch radios, CSS `:has()` to hide, `hidden="until-found"` where supported so find-in-page still works. No motion.
- Slop risk: low. Authoring cost is the catch.

### 15. version-footer (layouts, plain CSS)
- Does: a colophon line with build or version, date and links to earlier versions.
- Seen: https://lynnandtonic.com/archive/ (v. I to v. XIX by year); https://jhey.dev/ ("Rev" plus a commit hash); https://robinrendle.com/ (version number in the header).
- Why: tells a reader and a bug reporter which build they see.
- Build: a `footer` with `time`, `code` and a `details` list. No motion.
- Slop risk: low. A fake hash or invented weather readout would be a tell.

## Refinements to existing pieces

### 1. view-switch: the new label vanishes while the marker travels
- Problem: the checked option takes `--accent-ink` at once, but the marker takes `--dur-2` to arrive. With the transition slowed, "7 days" was invisible on the plain background (Chromium screenshot).
- Change: draw the selected-color labels as a second `aria-hidden` layer clipped by `clip-path: inset()` that animates with the marker, so ink changes exactly where the marker is. Cheaper fallback: transition `color` over `--dur-2`, which is still imperfect.
- Done better: https://emilkowal.ski/ui/the-magic-of-clip-path, the tabs example.

### 2. anchor-menu: tooltips open with no delay
- Problem: `anchorTip` calls `showPopover()` on `pointerenter`, so sweeping a toolbar flashes tips.
- Change: open after `--anchor-menu-tip-delay_ms` (about 400, focus stays immediate); if another tip closed within about 300ms, open at once with no fade.
- Done better: https://emilkowal.ski/ui/7-practical-animation-tips, tip 3.

### 3. toast-stack: timers run in a hidden tab
- Problem: there is no `visibilitychange` handling, so a 6s toast can expire unseen.
- Change: `hold(document.hidden)` on `visibilitychange`, combined with the hover and focus holds.
- Done better: https://emilkowal.ski/ui/building-a-toast-component (pauses when `document.hidden`).

### 4. toast-stack: no swipe to dismiss on touch
- Problem: the only route is the small close button.
- Change: pointer drag with capture; dismiss past a distance or a velocity (the source uses 0.11 px/ms); `touch-action` set so page scroll survives. Keep the button. Reduced motion: no fly-out. Collapsed stacking is not worth adding with `max` 4.
- Done better: same essay.

### 5. docs-page: "On this page" never marks the current section
- Problem: no `aria-current` in the TOC after scrolling to the end of the demo (checked). settings-page already has a scroll spy in its demo.
- Change: move that spy into a small `docs-page.js` and style `[aria-current="location"]` with a bar plus weight.
- Done better: the need is argued at https://maggieappleton.com/historical-trails (active items tell readers where they are).

### 6. kpi-tile: the scrub tooltip covers the delta
- Problem: hovering the sparkline draws the tooltip over "+3.3 min ... worse" (screenshot), and the headline keeps showing today's value beside a past one.
- Change: while scrubbing, write the past value and date into the headline and delta lines, restore on leave. Keep the slider's `aria-valuetext`. Dim the line right of the cursor.
- Done better: https://rauno.me/craft/graph-slider (label position stays fixed; the path past the pointer is grayed).

### 7. long-read: charts and prose are not linked
- Problem: the demo's text refers to stops that appear in separate small-multiple panels with no connection.
- Change: ship figure-words (proposal 3) and use it in this demo.
- Done better: https://ciechanow.ski/mechanical-watch/.

## Looked at and left out

Cursor spotlight (brittanychiang.com), momentum arrows with particles and chart shake (benji.org/liveline, "Degen mode"), confetti and QR ripples (benji.org/family-values): effects without a job here. Command palettes without open animation (emilkowal.ski/ui/you-dont-need-animations) are already what command-palette does.
