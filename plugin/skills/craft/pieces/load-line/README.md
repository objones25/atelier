# Load line

A freighter's side floats as deep as a value, and the load line mark painted on it shows the limits. Reach for it when one amount has several named limits and which one counts depends on conditions: a season, a plan, a soft and a hard limit. A limit is the top edge of its bar: when the water climbs above the edge of the limit in force, the value is over it.

For the date an allowance runs out use `quota-meter`, for one value against one target `bullet-chart`, and for many readings at once `limit-bank`. Use one large ship to a view, or a few tiles.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/load-line/load-line.js` and `load-line.css`. The page also needs `tokens.css` and a theme. It is SVG and needs none of the kit's WebGL runtime.

```html
<link rel="stylesheet" href="load-line.css">
<script src="load-line.js"></script>

<!-- sample data -->
<load-line name="Pallets stored" value="3850" max="5000" unit="pallets" now="Quarter end"
  limits='[["Normal weeks",4000],["Quarter end",3500],["Holiday peak",4500]]'></load-line>
```

## Knobs

| Attribute | Accepted | Default |
| --- | --- | --- |
| `value` | a number from 0 | none: "No reading", and the hull is drawn dry |
| `limits` | JSON `[["name", number], ...]`, 1 to 6, each from `min` to `max`. The ring marks the first | required |
| `now` | the name of the limit in force | the first limit |
| `max` | capacity, drawn as the deck line above the ring | 100 |
| `min` | the value at the foot of the hull. Raise it when the limits are close together | 0 |
| `name`, `unit`, `note` | text for the heading, after each number, and under the drawing | "Load", none, none |

A value equal to the limit is at it, not over it. Numbers print two decimals, or as many as it takes to tell the value and the limits apart. Past capacity the water comes over the deck and stops short of the forecastle; the words give the amount. Anything else, such as text for a number or a `now` that is not one of the limits, throws a `RangeError` and leaves the element empty. To replace `limits` and `now` together, remove `now` first.

CSS: `--load-line-ink` (`--ink`), `--load-line-water` (`--viz-2`), `--load-line-paper` (`--bg`; set it to the color behind the element), `--load-line-mark` (the paper color). The accent marks one thing, the limit in force.

At 260 px wide and under it is a tile: ship, mark and water, with the words above. The scale numerals need about 600 px and are left out when they don't fit. A limit's name wraps to two lines and is then cut short; the text twin has it whole.

## Accessibility and motion

- The drawing is `role="img"`, labelled with everything it shows, for example "Pallets stored: 3,850 of 5,000 pallets. 350 pallets over the Quarter end limit. Limits: Quarter end 3,500 pallets (in force), Normal weeks 4,000 pallets, Holiday peak 4,500 pallets."
- Over a limit is said in words with a heavy rule under them, and shown by the water above the bar's top edge, never by color alone.
- Nothing in it is interactive, so it takes no tab stop. It does not announce changes; if yours come from a control, put the result in a live region of your own.
- The water moves only when the value does, over `--dur-4`. Under reduced motion, or a theme with no motion, it is at the new level at once.
- Forced colours use `CanvasText`, `Canvas`, `GrayText` and `Highlight`.

## Source

- The mark's proportions: a ring 12 inches across, a line 18 inches long through its centre, and 9-inch lines forward of an upright 21 inches from it: [46 CFR 42.13](https://www.ecfr.gov/current/title-46/chapter-I/subchapter-E/part-42/subpart-42.13).
- What the ring and the seasonal lines mean: [load line](https://en.wikipedia.org/wiki/Load_line_(watercraft)).
- Not true to life: the mark is far larger than on a ship, the bow is much closer to it, a bar gets thinner when another limit is close, and the limits carry your names in place of the real letters. The spacing between limits is to your scale.
