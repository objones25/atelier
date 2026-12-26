# Tune panel

A dense inspector: labelled rows in collapsible groups, each number draggable by its label or its value, a reset on any row that has changed, and "Copy values" as JSON. For explorables, chart options and theme tuning, where many values sit beside the thing they change. For settings that are saved, use a roomy form such as the `settings-page` layout.

## Use

Needs the `scrub-number` piece. Copy `scrub-number.css`, `scrub-number.js`, `tune-panel.css` and `tune-panel.js`.

```html
<link rel="stylesheet" href="scrub-number.css">
<link rel="stylesheet" href="tune-panel.css">
<tune-panel id="chart" label="Chart settings">
  <details open><summary>Line</summary>
    <div class="tune-panel__row"><span class="tune-panel__label">Width</span><scrub-number name="width" value="2" min="0.5" max="8" step="0.5" unit="px" label="Line width">2.0 px</scrub-number></div>
    <div class="tune-panel__row"><label for="grid">Grid</label><input id="grid" type="checkbox" name="grid" checked></div>
    <div class="tune-panel__row"><label for="shape">Shape</label><select id="shape" name="shape"><option value="smooth">Smooth</option><option value="straight">Straight</option></select></div>
  </details>
</tune-panel>
<script src="scrub-number.js"></script>
<script src="tune-panel.js"></script>
<script>
  const panel = document.getElementById('chart');
  panel.addEventListener('input', () => console.log(panel.values));
</script>
```

Load both scripts after the markup, `scrub-number.js` first. Each row holds one control with a `name` unique in the panel: `scrub-number`, `input` (number, range, checkbox, color, text), `select` or `textarea`. Use `<label for>` for native controls and `<span class="tune-panel__label">` beside a `scrub-number`.

## Knobs

- `values`: `{ name: value }`, numbers and booleans typed, `null` for an empty number field. Setting it is partial, fires no events, and throws on an unknown name or option.
- A row's default is the value it had when the panel started.
- CSS: `--tune-panel-label-width` (40%), `--tune-panel-row-gap` (vertical padding of a row), plus the `scrub-number` knobs.

## Accessibility and motion

Rows are native controls and `scrub-number` spinbuttons; the arrows are the keyboard path for numbers, and dragging the label is a pointer shortcut only. Reset buttons are named by row and default ("Reset Width to 2.0 px"), take no place in the tab order until the row differs, and hand focus back to the control. If the clipboard is refused, the JSON appears selected with a line saying what to press. No animation.

## Source

[lil-gui](https://lil-gui.georgealways.com/examples/kitchen-sink/), [Tweakpane bindings](https://tweakpane.github.io/docs/input-bindings/) and [Figma's scrub fields](https://help.figma.com/hc/en-us/articles/360039956914-Adjust-alignment-rotation-position-and-dimensions).
