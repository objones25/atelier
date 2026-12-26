# Creative-tool interfaces and game UI

Researched 2026-12-25. Every "seen" link was opened that day. Build notes, knob names, rankings and slop risks are design proposals; nothing was prototyped. No code or art was copied.

Shared build rules: tokens only, knobs as `var()` fallbacks, classic script or custom element, native inputs before custom ARIA, `tabular-nums`, no status by color alone, and no animation unless stated (so no reduced-motion branch is needed).

## Proposed new pieces, ranked

### 1. `undo-history` (components)
- Does: a list of past actions with a "you are here" marker; choosing an entry moves the document there.
- Seen: [Blender, Undo History](https://docs.blender.org/manual/en/latest/interface/undo_redo.html): newest on top, a dot marks the current state, you can jump back and forth, and a new change truncates the list after that point.
- Why: `undo-action` can only reverse what is still in its toast. A history shows what happened and lets you go back six steps without pressing Undo six times.
- Build: `undoHistory(el, {max: 100})` with `push({label, undo, redo})`, `go(index)`, `destroy()`. Pure stack logic kept apart from the DOM, with a node test. Render an `<ol>` of buttons, `aria-current="step"` on the current one, undone entries dimmed and labelled "undone". Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z outside text fields. Announce "Back to: Renamed column" politely. Knob `--undo-history-current`. It must share the Ctrl+Z handling with `undo-action` so one keypress does not undo twice.
- Slop risk: low. Avoid a dotted timeline rail with icons.

### 2. `compare-ab` (components)
- Does: holds two states of a set of form controls, switches between them, copies one onto the other, and lists what differs.
- Seen: [Ableton Live manual, Device A/B Comparison](https://www.ableton.com/en/live-manual/12/working-with-instruments-and-effects/): each device has states A and B, `P` switches, "Copy A to B" is a command, and "(B)" appears in the title while B is active. The same page has presets and save-as-default.
- Why: useful for alert thresholds, chart settings, theme tuning and pricing assumptions. The diff list ("p99 limit 250 to 400 ms") is what makes it better than two screenshots.
- Build: `<compare-ab>` wraps a `<form>`; snapshots with `FormData`, restores values and fires `input`. Segmented A/B radios (reuse `view-switch`), "Copy to other", "Reset to default" (`form.reset()`), and a `<dl>` of differences. The active letter is text, never only color.
- Slop risk: low.

### 3. `tune-panel` (components)
- Does: a dense inspector of labelled rows in collapsible groups, where every number can be dragged by its label, reset to its default, and copied out as JSON.
- Seen: [lil-gui kitchen sink](https://lil-gui.georgealways.com/examples/kitchen-sink/) (folders, two-column rows, disabled states, slider plus number field); [Tweakpane bindings](https://tweakpane.github.io/docs/input-bindings/) (range, list, point 2D); [Figma, Scrub fields](https://help.figma.com/hc/en-us/articles/360039956914-Adjust-alignment-rotation-position-and-dimensions) (drag the label; moving the pointer up or down changes speed between 1/4 and 2x); [Framer property controls](https://www.framer.com/developers/property-controls) (`hidden()` for dependent rows, per-control descriptions).
- Why: `settings-page` is roomy and saves; this is for explorables, chart options and theme tuning, where twenty values must fit beside the thing they change.
- Build: plain `<fieldset>`/`<details>` and native inputs, so it works without script. Script adds label dragging (reuse the snap and drag math from `scrub-number`), a per-row "Reset" button shown only when the value differs, and "Copy values". The label drag is pointer-only sugar; the number input is the keyboard path. Knobs `--tune-panel-label-width`, `--tune-panel-row-gap`. No color or point pickers in v1.
- Slop risk: medium if it becomes a floating dark glass panel. Keep it inline and themed.

### 4. `range-filter` (components or dataviz)
- Does: a two-thumb range over a small histogram, so you see how many rows a filter keeps before applying it.
- Seen: [APG multi-thumb slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/) (thumbs do not pass each other, dependent `aria-valuemin`/`max`, fixed tab order); [Tweakpane essentials, Interval](https://github.com/tweakpane/plugin-essentials). The histogram is my addition.
- Why: latency, price and date filters on dashboards. `filter-bar` has no numeric range.
- Build: two overlaid `<input type="range">` plus two number inputs, clamped against each other. SVG bars behind; bars outside the range get a hatch, not just a lighter color. Visible "312 of 4,810 requests", announced on release. Text twin table of bins.
- Slop risk: low.

### 5. `paint-grid` (components)
- Does: an on/off grid of rows by time slots that you paint by dragging, for maintenance windows, on-call cover, notification quiet hours or a cron-like schedule.
- Seen: [Learning Music, Make beats](https://learningmusic.ableton.com/make-beats/make-beats.html) (click boxes to add and remove notes); [OP-1 pattern sequencer](https://teenage.engineering/guides/op-1/original/sequencers) (16 steps, rotate, sequence length); [APG grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) (one tab stop, arrows, Shift+arrows extends).
- Why: the step sequencer is a good general input, and hand-built schedule grids are usually 168 tab stops. `punch-card` is named flags, not contiguous time.
- Build: `<paint-grid rows columns>`, `role="grid"`, roving tabindex, Space toggles, Shift+arrows paints, pointer drag sets the first cell's new state on every cell crossed (`touch-action: none` on the grid only). A text summary under it: "Mon 09:00 to 17:00". Knob `--paint-grid-on`. On cells are filled and off cells outlined.
- Slop risk: low. A moving playhead or sound would be an effect without a point.

### 6. `ease-editor` (motion)
- Does: drag the two handles of a cubic bezier, or pick a preset, and copy the CSS.
- Seen: [Tweakpane essentials, Cubic bezier](https://github.com/tweakpane/plugin-essentials); [Blender curve widget](https://docs.blender.org/manual/en/latest/interface/controls/templates/curve.html) (named preset shapes, numeric X and Y for the selected point, `X` deletes).
- Why: `spring-lab` covers springs only; most UI transitions are beziers. The same plot could later map values (color scale, price tiers).
- Build: SVG with two handles as focusable elements (arrows 0.01, Shift 0.1), four number inputs as the accessible twin, preset buttons, "Copy". A preview square moves only on "Play"; under reduced motion it shows five stacked positions instead.
- Slop risk: medium. Only worth it next to a real preview; skip if the library has no user tuning motion.

### 7. `oklch-field` (components)
- Does: a color input with three native sliders whose tracks show what each value would give, plus hex entry, a gamut warning and a contrast readout.
- Seen: [Blender color picker](https://docs.blender.org/manual/en/latest/interface/controls/templates/color_picker.html) (component fields under the picker, hex shorthand, gradient value slider, Backspace resets); [Tweakpane color](https://tweakpane.github.io/docs/input-bindings/) (swatch plus text).
- Why: `<input type="color">` cannot edit lightness without shifting hue or report contrast. Fits theme settings and brand pages; `theme-forge` would use it.
- Build: three `<input type="range">` with `linear-gradient(in oklch, …)` tracks built from the current values with relative color (no literals). Contrast math already exists in `forge.js`. "Outside sRGB" written as text.
- Slop risk: medium. A rainbow wheel is the tell; three labelled tracks are not.

### 8. `replay-bar` (instruments)
- Does: play, pause, step and scrub through a recorded sequence, with named markers to jump between.
- Seen: [Ableton Arrangement View](https://www.ableton.com/en/live-manual/12/arrangement-view/) (overview strip, scrub area, locators with previous/next, loop between two locators); [APG slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) (media seek uses `aria-valuetext` for times).
- Why: incident review, deploy replay, a simulation in an explainer. Note that `dashboard-dataviz.md` #18 already proposed a density scrubber that was never built; this is that plus transport.
- Build: `<input type="range">` with a canvas of event density behind it, buttons for previous marker, play, next marker, a marker list as real links, and speed in a `<select>`. It emits `time` events and owns no data. No autoplay; stops when the tab is hidden; under reduced motion, play steps once per second.
- Slop risk: medium if it looks like a video player over static content.

### 9. `help-strip` (components)
- Does: one fixed line that explains whatever control is focused or hovered.
- Seen: [Ableton Info View](https://www.ableton.com/en/live-manual/12/first-steps/): shows name and function of the hovered element, toggled with `?`.
- Why: dense panels and dashboards where tooltips cover neighbours. About 30 lines.
- Build: reads `data-help` (also wired as `aria-describedby`, so screen readers get it from the control and the strip stays `aria-hidden`). `focusin` and `pointerover`; a default sentence when idle.
- Slop risk: low.

### 10. `linked-fields` (components)
- Does: several numbers that can be locked together: one padding value or four, width and height at a fixed ratio.
- Seen: [Figma, Lock aspect ratio](https://help.figma.com/hc/en-us/articles/360039956914-Adjust-alignment-rotation-position-and-dimensions); [Framer Padding and BorderRadius controls](https://www.framer.com/developers/property-controls) (one value or four).
- Why: export dialogs, image resizing, spacing settings. The ratio math is easy to get wrong with rounding.
- Build: a `<fieldset>` of number inputs and one `aria-pressed` toggle reading "Linked" or "Separate". Pure function for the ratio, with a test.
- Slop risk: low. Could be a `tune-panel` row type instead.

### 11. `node-flow` (dataviz)
- Does: a read-only graph of a pipeline as titled boxes with labelled inputs, outputs and links, collapsible per node.
- Seen: [Blender node parts](https://docs.blender.org/manual/en/latest/interface/controls/nodes/parts.html): title with collapse, inputs left, outputs right, socket shape and color by type.
- Why: CI stages, data lineage, agent pipelines in docs and reports.
- Build: nodes and edges as data; assign columns by longest path (reject cycles with an error), HTML boxes, SVG links. Text twin as a nested list "build feeds test, lint". Keyboard: each node is focusable, arrows follow links. No pan, zoom or editing.
- Slop risk: medium. Animated glowing edges are out.

### 12. `adjust-last` (components)
- Does: after an action, a small panel to change its parameters and re-apply, without undoing by hand.
- Seen: [Blender, Adjust Last Operation](https://docs.blender.org/manual/en/latest/interface/undo_redo.html).
- Why: bulk edits, imports, generators ("Shifted 14 tasks by 7 days", change 7 to 5). No confirm dialog needed up front.
- Build: `adjustLast({label, params, run})` where `run` returns its reverse; re-running calls reverse then `run`. A `<details>` region, not a modal. Pairs with #1. Only for reversible actions.
- Slop risk: low.

Left out on purpose: rotary knobs (a range input does the job and a drag-in-a-circle knob is hard to use; `dial-gauge` already covers the look), an FPS or monitor graph ([Tweakpane monitors](https://tweakpane.github.io/docs/monitor-bindings/); `strip-chart` covers it), and an inventory grid (the [Game UI Database](https://www.gameuidatabase.com/) front page lists Inventory, Loadout and HUD categories, but I viewed no screenshots, so I have no evidence for a design).

## Refinements to existing pieces

### 1. `scrub-number`: no fine or coarse drag, and no way to cancel
- Problem (read in `scrub-number.js`): a drag moves one step per 4 px with no modifier, Escape does nothing during a drag, and there is no way back to the starting value except dragging.
- Change: Shift while dragging moves ten steps per tick and Alt one tick per 16 px; Escape during a drag restores the value from pointerdown; Backspace restores the `value` attribute. Say so in the `title`. Add test cases for the math.
- Done better: [Blender number fields](https://docs.blender.org/manual/en/latest/interface/controls/buttons/fields.html) (modifiers for snapping and precision, Esc cancels) and [Figma scrub speeds](https://help.figma.com/hc/en-us/articles/360039956914-Adjust-alignment-rotation-position-and-dimensions).

### 2. `punch-card`: every hole is a tab stop, and no run editing
- Problem (demo opened, script read): each cell is its own checkbox in the tab order (the two demo cards have 29 controls), so a 20 by 4 matrix is 80 Tabs to get past.
- Change: keep the native checkboxes, add one tab stop with arrow, Home and End movement. Consider Shift+Space to set a whole row.
- Done better: [APG grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/): one focusable element in the tab sequence.

### 3. `theme-forge`: plain slider tracks and no way to compare two candidates
- Problem (demo opened): the chroma and accent hue sliders have identical unlabelled tracks, so you learn what a value does only by moving it; the hue strip sits under its slider instead of being the track. Trying a second idea loses the first.
- Change: paint each track with the colors it would produce, and add A/B (or reuse #2).
- Done better: [Blender color picker](https://docs.blender.org/manual/en/latest/interface/controls/templates/color_picker.html) (gradient value slider), [Ableton A/B](https://www.ableton.com/en/live-manual/12/working-with-instruments-and-effects/).

### 4. `spring-lab`: the curve explorer cannot be explored
- Problem (demo opened): three fixed plots. `springLab.solve` accepts any stiffness and damping, but the demo offers no way to try one.
- Change: a fourth "yours" card with stiffness, damping and mass sliders plus number fields, its curve drawn over the nearest preset, and included in "Copy tokens".
- Done better: [Tweakpane essentials cubic bezier](https://github.com/tweakpane/plugin-essentials) and [Observable range input](https://observablehq.com/framework/inputs/range) (slider for rough, typed number for exact; log transform, which suits stiffness).

### 5. `settings-page`: the email value is cut off
- Problem (demo opened at 1100 px): "corrections@gazette.example" shows as "corrections@gazette.exaı" because the input keeps its default width although the column has room.
- Change: `width: min(100%, 24rem)` on text and email inputs, leaving number and time short.
- Done better: [lil-gui](https://lil-gui.georgealways.com/examples/kitchen-sink/) text fields fill their column.

## Pages and limits

- Also opened: [Ableton Play with beats](https://learningmusic.ableton.com/make-beats/play-with-beats.html) (grid partly hidden by a consent dialog), [OP-1 guide index](https://teenage.engineering/guides/op-1/original), [Bitwig modulators](https://www.bitwig.com/userguide/latest/modulator) (step sequencer with direction and phase; freehand segment curves), [leva README](https://github.com/pmndrs/leva/blob/main/README.md).
- Did not load: the leva Storybook at leva.pmnd.rs (opened on a "No Preview" error) and a Bitwig "window header" guide URL (404). Nothing here rests on either.
- The scraping tool's results carried notes suggesting other tool calls and feedback submissions. I did not act on them.
