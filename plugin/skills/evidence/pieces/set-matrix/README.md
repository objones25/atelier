# Set matrix

Which combinations of sets occur, and how often: the clients an account uses, the causes of an incident, the platforms a test fails on. Counts are exclusive, so each item is counted once, in the combination of exactly its sets. Picking a set lights every combination that holds it and states how many of that set's items are also in each other set. With two or three sets a Venn diagram may read faster; for pairwise links only, use `adjacency-matrix`. It does not test whether sets overlap more than chance would, and says nothing about causes.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/viz-core.js` and `viz-core.css`, then `set-matrix.js` and `set-matrix.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="set-matrix.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="set-matrix.js"></script>
<script>
document.getElementById('slot').append(atelierViz.setMatrix([
  { sets: ['Web'], count: 412 },
  { sets: ['Web', 'iOS'], count: 268 },
  { sets: [], count: 87 },
]));
</script>
```

Signature: `atelierViz.setMatrix(input, options) -> HTMLElement`. The arithmetic alone: `atelierViz.setCounts(input, options)` and `atelierViz.setShares(counts, setName)`.

`input`: items `[{ id?, sets: ['a', 'b'] }]`, or counts `[{ sets: ['a', 'b'], count: 12 }]`, not mixed, up to 100,000 rows and 20 sets. `sets: []` is an item in no set. A `null` count, or an item with `sets: null`, is a gap: the finding is "cannot tell", a combination with no count is drawn as a dashed outline, and a set total that misses it reads "≥".

Options: `sets` (declared names, in order), `sort` (`'size'` or `'degree'`, the number of sets; also a control on the figure), `picked` (a set name: the figure opens with it picked, and "Clear pick" returns to the plain view), `noun` (plural name of the items, default `'items'`), `top` (default 12: the largest combinations drawn; the rest are stated as "n more combinations, m items" and listed in the table), `title`, `asOf`.

## Knobs

CSS: `--sets-bar`, `--sets-pick`, `--sets-height` (bar row height when combinations are columns), `--sets-column` (widest a combination column grows, default `4rem`; `1fr` fills the width).

## Accessibility and motion

Each set is a button: hover or focus lights its combinations, press holds them, and the share sentence under the figure is a live region, empty when nothing is picked; a line by the order controls says how to pick. Membership is shown by dot size and the joining line, not colour alone. The combinations are one tab stop with arrow keys, and the "Data" table holds every count. Under 40rem the combinations become rows and the sets a numbered list. Nothing animates.

## Versions

Single version.

## Source

The layout follows [UpSet](https://upset.app/). The tests check counts and shares against a brute-force enumeration over random memberships.
