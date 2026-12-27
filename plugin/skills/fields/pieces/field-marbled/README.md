# field-marbled

Each entry is a drop of ink whose area is its amount. Every later drop pushes the earlier ones outward without changing their area, so the newest is a clean round spot and the older ones are squeezed into bent bands around it. Use it where the story is who took part and in what order: a feature page, a sponsors page, a year in review, a list of contributors. Don't use it to compare amounts precisely, because bent bands cannot be compared by eye (use a bar list), or on a dashboard people read every day, where the entrance gets in the way.

The key beside the drawing lists every label, amount and date. It is part of the piece: pointing at or focusing a row outlines its band, and pointing at or tapping a band marks its row. A finger marks by tapping, so a swipe across the drawing scrolls the page. The label on the drawing names the newest entry, and follows whichever band is marked. It sits on the drop when the drop can hold it, and otherwise clear of all ink with a thin leader to the drop. The key reads down one column and then the next, oldest first.

A tiny share may be too small to see: a drop much smaller than the rest can be under a pixel wide. It is still in the key, and marking it shows its label with a leader ending on the spot.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/field-base.js` and `${CLAUDE_SKILL_DIR}/pieces/field-marbled/field-marbled.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="field-base.js"></script>
<script src="field-marbled.js"></script>

<field-marbled prefix="£" label="Who paid for the library roof" drops='[
  {"label":"Founding grant","value":90000,"group":"Trusts","date":"Jan 2024"},
  {"label":"Alumni appeal","value":34000,"group":"People","date":"Feb 2024"},
  {"label":"City council","value":62000,"group":"Public","date":"Mar 2024"},
  {"label":"Your street","value":34000,"group":"People","date":"today"}]'>
  <h2>Who paid for the library roof</h2>
</field-marbled>
```

## Knobs

- `drops` (property or JSON attribute, 1 to 2,000 entries, oldest first): `label` (text), `value` (number above 0), and optionally `group` and `date` (text, shown as written). Bad input, including JSON that does not parse, throws a `TypeError`. Setting `drops` again plays the entrance again, and a focused key row stays on the same entry.
- At most 24 drops are drawn. With more, the oldest are summed into one "Earlier" drop (in `--line-strong`), and each of them is still listed for screen readers.
- `prefix` and `unit` go before and after every amount. `label` names the drawing for screen readers. `seed` (default 7) moves the small jitter around each group's source point. `speed="0"`, or `paused` before the entrance starts, shows the last frame. The entrance always ends within 4.5 s, so a low `speed` slows it only that far.
- `pause-button` adds one button under the drawing: it pauses and plays the entrance, and afterwards replays it. A band marked while it is paused is outlined as it stands.
- `--field-marbled-height` (default `min(32rem, 92vw + 4.5rem)`, never under 10rem), `--field-marbled-edge` (the outline between drops, `--bg`; set it to the panel's colour on a panel), `--field-intensity` 1.

Drops take `--viz-1` to `--viz-6` by group, lighter for every second and third drop of a group. Past six groups the hues repeat, and the key still names the group.

The drawing is scaled to fit its box whole, above a strip kept free for the label, so areas compare within one marbling and not between two.

## Accessibility and motion

- The canvas, the label and its leader are `aria-hidden`. The key is real text and buttons: Tab moves through it and marks each band. A hidden sentence gives the count, the total and the newest entry.
- A marked band has a heavy outline and the others fade, so it does not rest on colour. Parts of a band thinner than about 2px get no outline. In forced colours all drops are `Canvas` with `CanvasText` outlines, and the marked one is filled `Highlight`.
- Entrance, once: older drops land 120 ms apart (closer when there are many, so they finish by 2.4 s), everything holds for 400 ms, then the newest spreads over 900 ms and its label appears. Then nothing moves. These timings are our own. While drops move the canvas is drawn at 1.25 pixels per CSS pixel to save GPU time; a resting or paused frame is drawn at full resolution.
- Reduced motion, also when turned on part way, brutalist, and `paused` from the start show the last frame.
- The shape needs WebGL. Without it the element reports an error, the drawing's box is removed and the key still shows.
- On a right-to-left page amounts keep their own order. A long name wraps in the key and is cut at three lines in the label on the drawing.
- A copy made with `cloneNode` builds its own drawing and key. It has the data only if `drops` was given as an attribute.

## Source

The displacement is A. Jaffer's: a drop of radius r at C moves a point P to `C + (P - C) * sqrt(1 + r^2 / |P - C|^2)`, which preserves areas away from C ([Dropping Paint](http://people.csail.mit.edu/jaffer/Marbling/Dropping-Paint)). The shader runs the inverse for each pixel, newest drop first.

A real drop also spreads fast and then slows: in [an ebru video by the Rumi Kunst Instituut](https://www.youtube.com/watch?v=LH9NnLHP_rE) (from 30.1 s) it reaches about 72% of its 1 s width 0.4 s after the first reading, read by eye. Our curve is not fitted to that and is quicker: 91% of the final radius 0.4 s after it starts from nothing.
