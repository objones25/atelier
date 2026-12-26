# Strip map

A route or a roadmap drawn to scale as ribbons, after Ogilby's road books: each strip runs bottom to top and the next carries on from it, places are towns at their true distance or date, side work is a road leading off, a freeze or a risk is a river across the way, and the road already covered is filled in up to "now". Use it when order, spacing and progress all matter and there are more stops than a line holds. For up to about seven evenly spaced stops use `line-diagram`; for many runs against time use `marey-chart`.

## Use

Copy `strip-map.js` and `strip-map.css` from `${CLAUDE_SKILL_DIR}/pieces/strip-map/`, `route-follow.js` and `.css` from `${CLAUDE_PLUGIN_ROOT}/skills/motion/pieces/route-follow/`, and `scale-bar.js` and `.css` from `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/pieces/scale-bar/`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="route-follow.css">
<link rel="stylesheet" href="scale-bar.css">
<link rel="stylesheet" href="strip-map.css">
<strip-map unit="week" now="4">
  <ol>
    <li data-at="0">Kick-off</li>
    <li data-at="3">Design agreed</li>
    <li data-at="6" data-kind="ford">Code freeze</li>
    <li data-at="8" data-kind="branch">To the mobile spike</li>
    <li data-at="12"><a href="#launch">Launch</a> <small id="launch">All regions</small></li>
  </ol>
</strip-map>
<script src="route-follow.js"></script>
<script src="scale-bar.js"></script>
<script src="strip-map.js"></script>
```

## Knobs

- `unit` (required): `mile`, `km`, `week`. `units` is its plural, `unit` plus "s" by default (set `units="km"`).
- `now`: how far along, in the same unit. Without it there is no traveller and no filled road.
- `length`: the whole route; the last place by default.
- `per-strip`: distance on one strip; a round number giving two to four strips by default. `ticks`: distance between marks (1, 2 or 5, at most six to a strip, by default). `seed`: the shape of the wander.
- On each `li`: `data-at` (required, ascending), `data-kind` (`town`, `ford`, `branch`), `data-state` (`done`, `current`, `next`, `skipped`; places behind `now` are done unless said), `data-side` (`left`, `right`), `data-bearing` (degrees the route heads from there). A `<small>` is a note kept to the list. A strip gets a compass only if it has bearings, pointing by their mean.
- `--strip-map-ribbon` (16rem): narrowest strip before they wrap. `--strip-map-height` (30rem): shortest strip; strips grow together when labels need the room. `--strip-map-road` (9px), `--strip-map-wander` (10px, 0 for a straight road).

Scale is along the height of the sheet. The road's sideways bends are decoration and are not to scale.

## Accessibility and motion

The drawing is `aria-hidden`. The `<ol>` stays visible as the key and the text twin: each place gets its distance, and its state in words, and a sentence above says where "now" is. Links in the list tab in route order; focusing one outlines that place on the map. States differ by shape as well as fill: solid square, hollow square, ringed square, dashed square with a struck-out name.

The covered road draws once when the map comes into view, at 400 px a second and at most 4 s, then stays. Under reduced motion, in a theme with no motion (brutalist) and in print it is simply there.

## Source

[John Ogilby, the road from London to Bristol, 1675](https://commons.wikimedia.org/wiki/File:John_Ogilby_-_The_Road_from_London_to_the_City_of_Bristol_(1675).jpg): ribbons, curled ends, a compass to each strip, side roads cut off as "to ...", rivers crossing, and the itinerary repeated in words.
