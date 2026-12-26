# Cut paper

Stacked paper cut-outs: a scene of hills and a disc for a hero, or two loose sheets behind a card for an empty state. Not behind charts or tables.

## Use
Copy `cut-paper.css` and load after `tokens.css`.

```html
<link rel="stylesheet" href="cut-paper.css">
<header class="cut-paper">
  <span class="cut-paper__layer" style="--cut-paper-tone:40%" aria-hidden="true"></span>
  <div style="padding:var(--space-6)"><h1>Valley walks</h1></div>
</header>
<div class="cut-paper-stack"><section><h2>No walks booked yet</h2></section></div>
```

## Knobs
- `--cut-paper-color: var(--accent)`, `--cut-paper-height: 18rem`, `--cut-paper-ground: 8rem` (space reserved under the text for the hills).
- Per layer: `--cut-paper-x`, `--cut-paper-w`, `--cut-paper-h`, `--cut-paper-tone` (share of the color, 0 to 100%). Later layers sit in front.
- `.cut-paper__disc`: `--cut-paper-x`, `--cut-paper-y`, `--cut-paper-w`.
- `.cut-paper-stack` wraps exactly one child, which becomes the top sheet.

Layer heights are lengths (default `6rem`): keep them at or under `--cut-paper-ground`.

## Accessibility and motion
Shapes are decoration: mark them `aria-hidden`. Nothing moves. Forced colors outlines the shapes.

## Source
Layered paper collage as an illustration technique.
