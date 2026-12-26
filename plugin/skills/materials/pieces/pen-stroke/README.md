# pen-stroke

A slightly hand-drawn version of a line, box or ellipse, identical on every render. Use it to say "estimate", "proposed" or "draft" in a chart or plan, next to ruled lines that are measured. Also say so in words. Not for decoration, and not for a whole interface.

## Use
Copy `pen-stroke.js`.

```html
<svg viewBox="0 0 200 60" style="fill:none;stroke:currentColor;width:200px">
  <rect data-pen="build" x="10" y="10" width="120" height="20"/>
</svg>
<script src="pen-stroke.js"></script>
<script>penStroke.apply();</script>
```

## Knobs
- `penStroke.path(d, opts)` (absolute `M L H V Z` only; curves throw), `penStroke.box(x, y, w, h, opts)`, `penStroke.ellipse(cx, cy, rx, ry, opts)`. Each returns a path `d` string.
- `opts`: `seed` (number or string, 1), `roughness` (1, clamped 0 to 3; 0 is straight), `passes` (1 or 2). No point strays more than twice the roughness from the ideal line.
- `penStroke.apply(root)` redraws every `line`, `rect`, `circle`, `ellipse` or `path` carrying `data-pen="seed"`, with `data-roughness` and `data-passes`. Each element becomes a `path` and keeps its other attributes.
- Stroke colour and width come from your CSS.

## Accessibility and motion
It only changes geometry, so give the SVG its label as usual. Without script the shapes stay straight and ruled: keep the word "estimate" in the text. Nothing moves.

## Source
Bowed lines and open ellipses after [Preet Shihn on the RoughJS algorithms](https://shihn.ca/posts/2020/roughjs-algorithms/); written fresh.
