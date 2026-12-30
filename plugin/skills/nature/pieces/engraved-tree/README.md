# Engraved tree

A tree drawn as an engraved plate: an oak with a dome of leaf clumps (or bare, down to its twigs), a spruce in drooping sprays of needles, or a snag with a splintered top. It stands on a flared, rooted foot in a few tufts of grass, sways a little, and leans and swings back when a gust is sent. Reach for it on a landing hero, an about page, an empty state or a 404, with the headline in the sky beside the crown. It shows no data: `height_m` may follow a running total, but where the branches go means nothing. It is not a chart, and it is not for drawings under about 200 px wide, where the texture merges into tone.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`; `creature-geom.js`, `machine-geom.js` and `creature-base.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`; `${CLAUDE_SKILL_DIR}/assets/tree-geom.js`; and `${CLAUDE_SKILL_DIR}/pieces/engraved-tree/engraved-tree.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="tree-geom.js"></script>
<script src="engraved-tree.js"></script>

<engraved-tree style="max-width: 44rem"></engraved-tree>
<engraved-tree bare style="max-width: 44rem"></engraved-tree>
<engraved-tree form="snag" style="max-width: 24rem"></engraved-tree>
```

## Knobs

| Attribute | Accepted | Default |
| --- | --- | --- |
| `form` | `oak`, `spruce`, `snag` | `oak` |
| `height_m` | oak 6 to 20; spruce and snag 3 to 60 (a snag's is the height before it broke; 0.68 of it stands) | oak 14, others 15 |
| `seed` | whole number | oak 7, spruce 3, snag 11 |
| `bare` | present for the oak without leaves; oak only | absent (in leaf) |
| `lean` | 0 to 1, a steady wind's set; not a wind speed | 0 |

Anything else throws a `RangeError`. The drawing uses the shared creature runtime, so its styling knobs are `--creature-*`: `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-speed` 1 (0 holds the still), `--creature-scale` 1, `--creature-light` -38 degrees, `--creature-line` (stroke spacing in px), `--creature-aspect`. The `paused` attribute freezes it. The accent is not used.

## Accessibility and motion

- The drawing is `role="img"` with a label, and the same line is shown under it: the form, its height, whether the oak is in leaf or bare and how often it sways.
- "Send a gust" and "Pause motion" are buttons with a visible focus ring. Hovering the drawing sends a gust too.
- Under reduced motion, `--creature-speed: 0` or a theme with no motion, it is a still tree, leaning at least 0.1 downwind. The snag never moves and has no buttons.
- Forced colours use `CanvasText` and `Canvas`. It stops offscreen and on hidden tabs. Needs WebGL2.

## Source

- Crown: space colonization, [Runions, Lane and Prusinkiewicz 2007](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf).
- Thickness: the area rule, [Eloy 2011](https://ar5iv.labs.arxiv.org/html/1105.2591).
- Sway: oak 0.26 Hz (one sycamore) and broadleaf damping, [Jackson et al. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6597771/); spruce, the Moore and Maguire 2004 conifer fit, read secondhand [here](https://mdpi.com/1999-4907/11/9/915).
- Silhouettes, estimated from photographs: [winter oak](https://commons.wikimedia.org/wiki/File:Oak_tree,_winter_-_geograph.org.uk_-_651885.jpg), [spruce](https://commons.wikimedia.org/wiki/File:Picea_abies_Beskid_%C5%BBywiecki.JPG), [snags](https://commons.wikimedia.org/wiki/File:Tree_snags_at_Mount_St._Helens.jpg).
- Design values, not measured: every branching number, leaf and needle shape, the roots and grass, the camera, the gust's kicks and travel, the limbs' lag, the clumps' stir and the spruce's damping.
