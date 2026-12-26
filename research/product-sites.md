# Product and tool sites: new pieces and refinements

Researched 25 December 2026. Every site claim below is from a page opened that day.

## Sites opened

Linear ([changelog](https://linear.app/changelog), [issues docs](https://linear.app/docs/creating-issues), [method](https://linear.app/method)), Stripe ([API reference](https://docs.stripe.com/api/charges/create), [testing](https://docs.stripe.com/testing), [changelog](https://docs.stripe.com/changelog)), Vercel ([pricing](https://vercel.com/pricing), [status](https://www.vercel-status.com/)), Raycast ([home](https://www.raycast.com/), [Action Panel](https://manual.raycast.com/action-panel)), [Things](https://culturedcode.com/things/features/), [Astro docs](https://docs.astro.build/en/guides/content-collections/), [Tailwind docs](https://tailwindcss.com/docs/padding), [teenage engineering OP-1](https://teenage.engineering/products/op-1), Panic ([Nova](https://nova.app/), [Nova help](https://help.nova.app/editor/overview/)), [Family](https://family.co), [Rive pricing](https://rive.app/pricing), [Are.na](https://www.are.na/about), [GitHub shortcuts](https://docs.github.com/en/get-started/accessibility/keyboard-shortcuts), [Arc](https://arc.net), [mmm.page](https://mmm.page), [Readwise changelog](https://readwise.io/changelog), [PostHog pricing](https://posthog.com/pricing), [PlanetScale pricing](https://planetscale.com/pricing).

Did not load: height.app (connection closed), linear.app/docs/peek (404), a guessed Readwise shortcuts URL (404). Not tried: Notion Calendar.

Family, mmm.page and teenage engineering gave nothing proposed below. Their appeal is art direction and motion tied to their own product, which should not be copied.

## Proposed pieces, ranked

Conventions assumed for all of them: tokens only, knobs as `var(--piece-knob, token)`, a demo with two realistic uses, `:focus-visible`, `tabular-nums` on numbers. "No motion" means no reduced-motion branch is needed.

### 1. code-block (components)
- **Does:** shows code with a filename, copy button and linked language tabs.
- **Seen:** [Stripe testing](https://docs.stripe.com/testing), "Command Line" block under "Test code": language select, copy icon, `$` and `>` prompts in a gutter. [Stripe API](https://docs.stripe.com/api/charges/create), right column. [Rive pricing](https://rive.app/pricing), "Tell your coding agent" with Copy.
- **Why good:** prompts sit outside the code, and the language is chosen on the block where it matters. `docs-page`, the library's docs template, has tabs but no copy button.
- **Build:** `<code-block lang-group="shell">` around several `<pre data-lang>`. Copy reads `textContent` of the visible `pre`; prompts come from CSS `::before` so they are never copied. Choosing a tab stores it and fires an event so every block in the group switches. Tabs follow `view-switch`. Announce "Copied" in a `role="status"`; if the clipboard call rejects, select the text and say so. No motion. Knobs `--code-block-bg`, `--code-block-gutter`.
- **Slop risk:** low. Skip the fake traffic-light window dots and rainbow syntax colors.

### 2. filter-bar (components)
- **Does:** search plus removable facet chips that narrow a list or table, with the result count.
- **Seen:** [Stripe changelog](https://docs.stripe.com/changelog), row under the title: search, "Breaking changes", "Product", "Category: All", "SDK", and a "Relevant changes only" switch.
- **Why good:** an active filter shows its value inside the chip, so the current query is readable without opening anything. Every dashboard table needs this and `data-table` has no filtering.
- **Build:** `<filter-bar>` with native `<input type="search">` and one `popover` of checkboxes per facet; emits `filter` with a plain object; optional sync to the URL query. `/` focuses search (switchable off), Esc clears, Backspace in an empty search removes the last chip. Count in a status region. No motion.
- **Slop risk:** low.

### 3. action-bar (components)
- **Does:** a bar that appears when rows are selected, with the count, bulk actions and a clear button.
- **Seen:** [Linear issues docs](https://linear.app/docs/creating-issues), "Take actions on selected issues": common bulk actions appear in a toolbar at the bottom of the view; Esc clears.
- **Why good:** `data-table` already reports "2 of 18 selected" and then offers nothing to do with it.
- **Build:** `<action-bar for="queue">`, `position: sticky; bottom: var(--space-3)`, `role="toolbar"` with arrow keys between buttons, listens to the table's `onSelect`. Destructive actions use `undo-action`. Slide in over `--dur-2`; under reduced motion it just appears. Announce the count once, politely. Do not steal focus.
- **Slop risk:** low if it is a flat bordered bar. A floating glass pill would be a tell.

### 4. changelog (layouts)
- **Does:** dated releases with a date rail that stays beside each entry, then a compact tagged list of fixes.
- **Seen:** [Linear changelog](https://linear.app/changelog): a thin vertical rule with a dot and date on the left, sticky while the entry scrolls; type tabs at the top; fixes grouped as short lines tagged by area. [Stripe changelog](https://docs.stripe.com/changelog): releases grouped by product area in two-column tables.
- **Why good:** you always know which release you are reading, and big news and small fixes get different densities.
- **Build:** CSS only. `<ol class="changelog">`, each `<li>` a grid of `<time>` (sticky) and article; `<details>` for the fix list; stacks under 46rem. Each entry has a heading with an id for linking. No motion.
- **Slop risk:** low. No pulsing "New" badge.

### 5. param-list (components)
- **Does:** documents fields or props: name, type, required or nullable, description, nested children behind a disclosure, an anchor per field.
- **Seen:** [Stripe API](https://docs.stripe.com/api/charges/create), "Parameters" and "Attributes": mono name, muted type, hairline between rows, "More attributes" and "Possible enum values" folds.
- **Why good:** reads far better than a props table once descriptions run past one line or objects nest.
- **Build:** CSS on `<dl>` with `<details>` for children; a two-line script opens ancestors when `location.hash` targets a hidden field. Requiredness is written as a word. No motion.
- **Slop risk:** low.

### 6. api-reference (layouts)
- **Does:** prose and parameters on the left, the matching request and response sticky on the right.
- **Seen:** [Stripe API](https://docs.stripe.com/api/charges/create), "Create a charge": method and path under the title, cURL block and response pane pinned in the right column.
- **Why good:** the example stays visible while you read the field it illustrates. `docs-page` puts code inline and uses the right column for the table of contents.
- **Build:** CSS grid under a container query; each section is a two-column row with the right cell `position: sticky` and `max-height: 100dvh` with its own scroll (`tabindex="0"`). One column under 60rem with the example after the parameters. Uses pieces 1 and 5.
- **Slop risk:** low. Do not force a dark code column; let the theme decide.

### 7. status-page (layouts)
- **Does:** an overall state banner, grouped service strips, then incidents listed by day.
- **Seen:** [Vercel status](https://www.vercel-status.com/): "All Systems Operational" bar, service groups that expand, "Past Incidents" with every day listed, quiet days saying "No incidents reported", and updates under each incident labelled Resolved, Monitoring, Identified with UTC times.
- **Why good:** listing quiet days shows the absence of incidents instead of leaving a gap to interpret.
- **Build:** CSS layout around `uptime-strip`, plus an ordered list per day with `<time datetime>`. The banner carries a glyph and words, never color alone. Groups are `<details>`. No motion.
- **Slop risk:** low. A pulsing green dot is the tell to avoid.

### 8. compare-table (components)
- **Does:** plans side by side with grouped feature rows and a header that stays visible.
- **Seen:** [Are.na](https://www.are.na/about), "Compare plans": rows grouped under Usage, Tools and so on, "Included" and "Not included" as words. [Vercel pricing](https://vercel.com/pricing): grouped limits such as "Up to 3 / Up to 40 / Up to 250" with a dash for absent.
- **Why good:** limits are compared on one line, which plan cards cannot do.
- **Build:** real `<table>` with `<th scope="row">`, `<tbody>` per group, sticky `thead`, a "show only differences" checkbox using a `data-same` attribute on rows. Under 40rem a segmented control picks two plans to show. No motion.
- **Slop risk:** medium as part of a pricing page. No glowing "Most popular" card and no green check confetti.

### 9. usage-estimator (components)
- **Does:** sliders and number fields that give a monthly cost, with the free allowance stated per line.
- **Seen:** [PostHog pricing](https://posthog.com/pricing), "Pricing calculator": product list with per-item cost, log-spaced slider (1M, 10M, 50M) paired with a number box, unit price under each label, total and "Show breakdown". [PlanetScale](https://planetscale.com/pricing) keeps an "Estimated monthly total" above its configuration.
- **Why good:** the slider gives range, the box gives precision, and the unit price makes the sum checkable.
- **Build:** `<usage-estimator>` reading `<input type="range" data-free data-rate>`; log mapping in one function, `aria-valuetext` with the real number, `<output>` for totals, breakdown table in `<details>`. Test the pricing function at the free boundary. No motion.
- **Slop risk:** low. Do not animate the total.

### 10. action-panel (components)
- **Does:** Mod+K on the focused item lists what can be done to it, with the primary action first and Enter running it without opening.
- **Seen:** [Raycast manual](https://manual.raycast.com/action-panel): sections, a shortcut on the right of each action, search that flattens sections, sub-menus backed out with Esc, destructive actions marked.
- **Why good:** teaches each shortcut at the moment of use and keeps rows free of icon buttons.
- **Build:** reuse `command-palette`'s matcher and dialog; `actionPanel(listElement, (item) => actions)`, opened by Mod+K, the Menu key or a visible "Actions" button. Destructive entries get a word or glyph as well as `--bad`. No open animation.
- **Slop risk:** low. It may be better as a `command-palette` mode than a new piece.

### 11. date-phrase (components)
- **Does:** a text field that turns "tomorrow", "wed 8pm" or "in 3 weeks" into a date and shows its reading before you accept.
- **Seen:** [Things](https://culturedcode.com/things/features/), "Jump Start" and "Natural Date Input".
- **Why good:** faster than a calendar grid for near dates, and the preview removes the guesswork.
- **Build:** `<date-phrase>` wrapping an input; a small fixed English grammar, ISO value in a hidden input, preview through `Intl.DateTimeFormat`, "not understood" for anything else (never a guess). A native `<input type="date">` sits beside it. The parser needs its own tests with an injected "now". No motion.
- **Slop risk:** low. No sparkle icon; it is not AI.

### 12. release-download (components)
- **Does:** a download button with version, size, system requirement and release notes link.
- **Seen:** [Nova](https://nova.app/), top: "Download Nova 14.1", then "Free, 30-day trial, 75.8 MB .zip, Requires macOS 15.6+, Release notes".
- **Why good:** answers the four questions before the click. Useful on any app or portfolio project page.
- **Build:** CSS on an `<a download>` plus a `<dl>` styled as one line. No platform sniffing required. No motion.
- **Slop risk:** low.

### 13. file-tree (components)
- **Does:** a folding project tree with highlighted entries and a comment beside a file.
- **Seen:** [Astro content collections](https://docs.astro.build/en/guides/content-collections/), under "What are content collections?".
- **Why good:** replaces ASCII trees that cannot fold or highlight and read badly aloud.
- **Build:** nested `<ul>` with `<details>` for folders, connector lines from borders, `aria-label` on the root. Plain disclosure semantics, not `role="tree"`, so Tab and Enter work with no script. No motion.
- **Slop risk:** low. No per-filetype color icons.

### 14. setup-steps (components)
- **Does:** numbered first-run steps with a done state, one screenshot slot each and progress that survives reload.
- **Seen:** [Arc](https://arc.net), "Bring your Arc setup to Dia": three numbered steps, each with one action and one picture, including the warning to keep the old app until import finishes.
- **Why good:** each step names one action and its risk.
- **Build:** `<ol>` with checkboxes, `<setup-steps key="import">` storing state, "2 of 3 done" in text. The done mark is a glyph plus struck title. No confetti, no motion.
- **Slop risk:** medium. A dismissible widget with a progress ring and celebration is the tell.

### 15. shortcut-recorder (components)
- **Does:** records a key combination for a setting and reports conflicts.
- **Seen:** [Raycast manual](https://manual.raycast.com/action-panel), "Set Hotkey": "Press keys to assign", current binding, clear button.
- **Why good:** lets `shortcut-sheet` bindings be user-editable, which also helps with WCAG 2.1.4.
- **Build:** a button that enters recording mode on click or Enter, draws `key-hint` caps, Esc cancels, Tab always leaves. Refuses browser-reserved combinations with a reason. Status region announces the capture. No motion.
- **Slop risk:** low.

### 16. quota-meter (dataviz)
- **Does:** used against included allowance, with overage, reset date and the hard limit.
- **Seen:** [PostHog pricing](https://posthog.com/pricing), free allowances per product that reset monthly and billing limits; [Vercel pricing](https://vercel.com/pricing), "included" amounts per meter.
- **Why good:** `bullet-chart` answers "are we at target"; this answers "when do we start paying or get cut off".
- **Build:** native `<meter>` semantics with a custom bar, ticks for allowance and limit, overage hatched, sentence text twin ("810K of 1M, resets 1 January"). No motion.
- **Slop risk:** low as a bar. Radial progress rings would be a tell.

### 17. sticky-context (type or layouts)
- **Does:** keeps the current heading chain pinned at the top of a long page or log.
- **Seen:** [Nova help](https://help.nova.app/editor/overview/), "Code Structure Headers": stacked headers for the class or element you are inside.
- **Why good:** keeps place in nested reference material without a sidebar.
- **Build:** nested `<section>`s with `h2`/`h3` `position: sticky` at stepped offsets; CSS only; `scroll-margin-top` so anchors and focus are not hidden. Cap at two levels.
- **Slop risk:** low. No blur behind it.

## Refinements to existing pieces

Demos opened at 1480px wide: the six layouts, command-palette, data-table, diff-view, ghost-tile and uptime-strip. All layout and component demos were also loaded in a 390px iframe; none scrolled sideways. Console errors were not checked. Only the paper theme was looked at.

1. **strip-chart in ops-grid: the readout wraps (bug).** In `ops-grid/demo.html` the probe header breaks "38.15 °C" so that "°C" drops to a second line, and "Pause paper" wraps inside its button. Change: `white-space: nowrap` on the value-and-unit span and the button, and let the header `flex-wrap` as whole items. Better example: the value and unit stay together in [Vercel status](https://www.vercel-status.com/)'s day popover ("3 hrs 9 mins").

2. **docs-page: no current-section mark in "On this page".** `settings-page` already has a scroll spy; `docs-page` does not. Change: set `aria-current` on the matching link (IntersectionObserver or the settings-page function) and style it like `settings-page`. Better: [Stripe testing](https://docs.stripe.com/testing) colors and rules the current heading in its right column.

3. **docs-page: code cannot be copied and the page is a dead end.** Change: use piece 1 in the demo, and add previous and next links after the article. Better: [Stripe testing](https://docs.stripe.com/testing) code header; [Nova help](https://help.nova.app/editor/overview/) ends with "Next: Find Bar".

4. **docs-page: no top-level section switch.** One flat nav does not scale to Guide, Reference and Tutorial. Change: an optional `__sections` list above the groups. Better: [Astro docs](https://docs.astro.build/en/guides/content-collections/) has a boxed Tutorial, Guide, Reference, Ecosystem switcher at the top of the sidebar.

5. **uptime-strip: no current state per service, and the tooltip stops at the facts.** The strip already has a good hover note ("outage, 94 min down"). Change: a current-state word at the right of each service name, durations over 60 min as hours and minutes, and an optional `url` per day linking the incident. Better: [Vercel status](https://www.vercel-status.com/) shows "Operational" per row and a "Related" incident in the popover.

6. **data-table: keyboard selection is Space and Shift only.** Change: add `j`/`k` to move and `x` to toggle while the grid has focus, with an option to turn single keys off, and document it. Better: [Linear](https://linear.app/docs/creating-issues), "Highlight an issue" and "Select one or more issues".

7. **shortcut-sheet: no key sequences.** Its README says "g then d" is unsupported. Change: allow `keys: 'g d'` with a bounded wait (about 1 s) and draw it as two caps with "then". Better: [GitHub](https://docs.github.com/en/get-started/accessibility/keyboard-shortcuts) uses `G C`, `G I`, `G P` for navigation.

8. **command-palette: flat commands only.** Change: allow `commands` on a command to open a second page, with Esc or Backspace on empty input going back, and rank an exact title match first. Better: [Raycast](https://manual.raycast.com/action-panel) sub-menus; [Linear changelog](https://linear.app/changelog) lists exact-match ranking as a fix.

9. **log-tail: filters by level only.** Change: add a text filter and a timestamps toggle, and keep the missed-line count correct while filtered. Better: [GitHub](https://docs.github.com/en/get-started/accessibility/keyboard-shortcuts), Actions logs, `T` for timestamps and `F` for full screen.
