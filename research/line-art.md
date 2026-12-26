# Line art: single-weight illustration, plotter drawing and drawn animation

Researched 2026-12-25. Pages opened are linked where they are used. Demos of engraving-hatch, hatch-patterns-svg, drafting-sheet, field-engrave, field-contour, step-figure, line-diagram, line-chart and inline-spark were served locally and screenshotted in paper.

## Build rules that apply to every piece below

- Draw-in is `pathLength="1"`, `stroke-dasharray: 1 1` and `stroke-dashoffset` 1 to 0 ([MDN pathLength](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/pathLength), [CSS-Tricks](https://css-tricks.com/svg-line-animation-works/)). Keep the finished drawing as the base style and put the hidden start only inside `@media (prefers-reduced-motion: no-preference)`; round caps can leave a dot at full offset ([Stockio](https://stockio.com/blog/svg-line-drawing-stroke-animation)).
- Do not combine that with `vector-effect="non-scaling-stroke"` on a scaled SVG. Tested in Playwright Chromium on a 100-unit viewBox stretched to 800 px: at offset .5 the plain path drew one 360 px run, the non-scaling path broke into dashes (longest run 90 px). Firefox and WebKit were not installed, so untested there. Scale the geometry in JS, or set stroke widths in viewBox units.
- Jitter is seeded and smooth along the stroke, never `Math.random()` per vertex.
- One stroke weight per drawing unless the weights mean something.

## Proposed pieces, ranked

### 1. `connector-lines` (layouts)
- Does: draws rounded right-angle lines, with arrowheads, between elements already on the page, from `<connector-lines links="a>b b>c">`.
- Seen: [linear.app](https://linear.app/), the Intake, Plan, Build, Review row under "Build on a shared foundation"; [stripe.com](https://stripe.com/), the diagram under "Connect to existing systems".
- Why: turns real HTML cards into a flow diagram without a layout engine, and the labels stay selectable text. dependency-tree and layer-map draw their own nodes.
- Build: absolute SVG behind the children, `ResizeObserver`, elbow radius `--connector-lines-radius: var(--radius-l)`, stroke `var(--line-strong)`. A visually hidden list states each link. No focus stops. Optional draw-in in source order.
- Slop risk: travelling dots and glowing wires. Ship neither.

### 2. `draw-in` (motion)
- Does: wraps any stroked inline SVG and draws its paths once when it enters view, in DOM order, duration proportional to path length.
- Seen: [CSS-Tricks](https://css-tricks.com/svg-line-animation-works/), "How SVG Line Animation Works"; [Stockio](https://stockio.com/blog/svg-line-drawing-stroke-animation), "Coordinate several pen strokes intentionally".
- Why: one tested primitive for diagrams, signatures and spot art; saved-confirm only does this for a check mark.
- Build: `<draw-in speed="160" replay-button>`; `getTotalLength()` once, `IntersectionObserver` once, Web Animations API, `--dur-*` for gaps, total capped (say 4 s) and path count capped. `data-step` groups strokes. Reduced motion, print and no script show the finished drawing. The SVG keeps its own `<title>`.
- Slop risk: high if every icon redraws on scroll. README: diagrams where order means something.

### 3. `pen-stroke` (materials)
- Does: `penPath(d, {seed, roughness})` returns a slightly hand-drawn version of a line, box or ellipse, identical on every render.
- Seen: [Preet Shihn, algorithms behind RoughJS](https://shihn.ca/posts/2020/roughjs-algorithms/), "Lines" (bowing from points near 50% and 75%, offsets damped by length) and "Ellipses" (ends that do not quite meet).
- Why: marks a diagram or chart as sketch or estimate, which is information. Stable output survives re-renders and visual tests.
- Build: pure function, small seeded PRNG, one pass by default (the source draws twice), roughness clamped. Straight geometry remains the fallback. Unit test: same seed, same string; endpoints within the bound. Write it fresh.
- Slop risk: sketchy everything is a recognizable library look. Use it only for drafts and estimates.

### 4. `margin-marks` (type)
- Does: circles, underlines, brackets or points an arrow at a phrase in running text, with an optional short note.
- Seen: [Metal, Jean Jullien interview](https://metalmagazine.eu/en/post/jean-jullien-cartoons-for-grownups-amrita-pal), on brush line as a way of saying something; [The New Yorker on Saul Steinberg](https://www.newyorker.com/books/page-turner/saul-steinbergs-masterful-language-of-lines). These support the value of an opinionated line; neither shows this component.
- Why: reports and docs need "this number here". chart-notes covers charts only.
- Build: `<margin-mark kind="circle" note="up from 4%">`; SVG sized from `getClientRects()` (handles wrapping), uses pen-stroke, `var(--accent)`. Real `<mark>` inside, note in the accessibility tree. No motion needed; draw-in optional.
- Slop risk: hand-circled hero words. Cap at one or two per screen.

### 5. `iso-stack` (layouts)
- Does: turns an ordered list into an isometric line drawing of stacked plates, discs or boxes, one highlighted.
- Seen: [Overflow Design, isometric line art](https://www.overflow.design/blog/isometric-line-art-figma/), "Two numbers", "Three layers give it depth", "One line weight makes it a set".
- Why: architecture stacks for docs and portfolios, built from data. The source's recipe (rotate 45 degrees, height x 0.577, page-colored fills hide back lines) is a few lines of SVG and keeps stroke width even.
- Build: compute projected points in JS (no CSS 3D transform: the source shows it thins lines), fill `var(--bg)`, stroke `var(--ink)`, one `var(--accent)` part. The `<ol>` stays in the DOM as the text twin and keyboard path.
- Slop risk: floating cubes with no labels. Require a label per layer.

### 6. `drawing-pens` (materials)
- Does: four stroke-weight classes (cut, edge, detail, hatch) with matching dash types for hidden and dimension lines.
- Seen: [Life of an Architect, line weight](https://www.lifeofanarchitect.com/architectural-graphics-101-line-weight/) (profile .53, heavy .4, medium .3, light .15, hatch .09; read from the search excerpt); [First in Architecture](https://www.firstinarchitecture.co.uk/architectural-line-weights-and-line-types/), same excerpt-only caveat.
- Why: a diagram reads by depth and importance without color. Every SVG piece could share it.
- Build: plain CSS, `--drawing-pens-unit: var(--border-w)` times 3, 2, 1.25, 0.75. Weight must not be the only carrier: label cut and hidden parts.
- Slop risk: low.

### 7. `dimension-line` (materials)
- Does: draws a labelled dimension or leader across an element or between two points ("120 mm", "p95 219 ms").
- Seen: [First in Architecture](https://www.firstinarchitecture.co.uk/architectural-line-weights-and-line-types/), "Dimension Lines" and "Leader Lines" (search excerpt). The drafting-sheet demo hand-writes these as raw path data.
- Why: replaces that hand-authored geometry; useful over screenshots and figures.
- Build: `<dimension-line axis="x">120.0 mm</dimension-line>`, CSS borders and ticks, real text. No script.
- Slop risk: decoration with invented measurements. The label must be a real value.

### 8. `spot-kit` (components)
- Does: composes empty-state and error spot drawings from about 12 original parts (page, box, cabinet, plug, magnifier, envelope).
- Seen: [Overflow Design](https://www.overflow.design/blog/isometric-line-art-figma/), database on a plate; conventions from the [Lucide design language](https://lucide.dev/contribute/icon-design-guide) (one width, round caps and joins, 2 px minimum gaps, shared base shapes reused unchanged).
- Why: a matching set for empty states, no dependency. ghost-tile and cut-paper are not drawings.
- Build: `<spot-kit parts="cabinet magnifier">`, `currentColor` plus one accent part, `aria-hidden`; the message stays in text. Draw the parts from scratch.
- Slop risk: the largest here. Weak drawings look like clip art. Build it only with time to draw well.

### 9. `field-streamline` (fields)
- Does: draws a vector grid as evenly spaced pen streamlines.
- Seen: [Tyler Hobbs, Flow Fields](https://www.tylerxhobbs.com/words/flow-fields), "Drawing Curves Through The Field" and "Mixing With Other Techniques" (stop a curve that comes too close to another).
- Why: shows the shape of a flow that field-flow's separate arrows leave the reader to join up.
- Build: extend FieldBase; bounded steps and seed count, minimum separation via a spatial grid, arrowheads for direction, same text twin as field-flow. Still by default.
- Slop risk: Hobbs says noise flow fields are overdone. Require `vectors`; no noise backdrop.

### 10. `one-line` (materials)
- Does: draws a supplied single-path drawing as one continuous stroke, with a small set of original objects.
- Seen: [LineSVG one-line generator](https://linesvg.ai/tools/one-line-drawing), "What One line drawing produces" (open strokes, no fill).
- Why: portfolio and about-page illustration that animates cleanly because it is one path.
- Build: a preset of draw-in with constant speed; `role="img"` with a label. Accept the user's SVG and reject multiple subpaths loudly.
- Slop risk: generic face-profile art. Ship objects, not faces.

### 11. `wall-drawing` (fields)
- Does: generates a report or project cover from a written rule and real counts ("one line per commit, from the midpoint of each side"), and prints the rule under it.
- Seen: [MASS MoCA, Wall Drawing 289](https://massmoca.org/event/walldrawing289/) and the [retrospective index](https://massmoca.org/sol-lewitt/) (rules such as ten thousand short lines covering the wall evenly).
- Why: the caption makes the art checkable, and the same data always draws the same cover.
- Build: three or four rules of our own, seeded, SVG, line cap (say 5,000), `--line-strong`. Caption is the text twin. Do not copy LeWitt's instructions or attribute output to him.
- Slop risk: medium. Without real counts it is wallpaper; refuse to render without them.

### 12. `pen-plot` (dataviz)
- Does: an option that makes a chart draw as a plotter would, series by series, with a replay button.
- Seen: [Matt DesLauriers, Pen Plotter Art part 1](https://mattdesl.svbtle.com/pen-plotter-1), everything reduced to polylines.
- Why: only worth it in a presented report, where drawing the comparison series first and the highlighted one last carries the argument.
- Build: apply draw-in to line-chart paths; no new chart piece.
- Slop risk: gratuitous on a dashboard. Off by default.

Not worth building: an icon set (Lucide, [Tabler](https://docs.tabler.io/icons) and [Phosphor](https://phosphoricons.com/) exist; the Phosphor home page text gave no weight rules), sand-spline textures ([inconvergent](https://inconvergent.net/generative/sand-spline/), dot density art with no data) and [patchwork hulls](https://mattdesl.svbtle.com/pen-plotter-2).

## Refinements to existing pieces

1. **field-contour: facets and a spike.** In the demo the data rings show corners and the hero backdrop has a jagged pinch near the right edge. Lines are chains of `lineTo`. Draw through segment midpoints with `quadraticCurveTo`. Source: [Hobbs](https://www.tylerxhobbs.com/words/flow-fields) on steps small enough to show no sharp points.
2. **field-contour demo: lines cross the text.** Accent contours run behind the hero paragraph and behind "412 mm" and its caption. Move the hero mask stop past the text and add a mask to the card, as the fields SKILL.md already asks.
3. **hatch-patterns-svg and engraving-hatch: hatch as heavy as outlines.** In the bar demo the texture competes with the edges. Default hatch weight 1px and outline bars at 1.5px, then recheck that patterns still differ on a phone. Source: [Life of an Architect](https://www.lifeofanarchitect.com/architectural-graphics-101-line-weight/), hatches get the lightest pen.
4. **drafting-sheet demo: two weights only.** The part outline is 2 units; holes and dimensions share the default 1. Give dimensions a lighter weight than the holes. Same source; goes away with `drawing-pens`.
5. **step-figure: new strokes could draw in.** Let paths marked `data-draw` in the incoming state use draw-in, so the reader sees what changed. User-initiated, off under reduced motion. Source: [Stockio](https://stockio.com/blog/svg-line-drawing-stroke-animation), "Match replay behavior to the artwork's purpose".

## Two themes

Both pass all 23 pairs in `scripts/check.mjs` (computed in Chromium with the same pair list; lowest margin 1.34x fineliner, 1.49x crayon). They were not viewed on demos. The listed font URL families returned HTTP 200. Only colors differ from the contract defaults below; the rest is given as intent.

**fineliner**: a modern minimal sheet, black fineliner and one blue pen. Inter Tight and IBM Plex Mono. Radius 2px, no shadows, no grain, `--frame: var(--border-w) solid var(--line-strong)`.

**crayon**: a black wall with white crayon and one yellow, after the look described for Wall Drawing 289. Space Grotesk and IBM Plex Mono. No shadows, slow `--dur-3: 720ms`.

```css
[data-theme="fineliner"] {
  color-scheme: light;
  --bg: oklch(98.5% 0.003 95); --surface: oklch(100% 0 0); --surface-2: oklch(95.5% 0.004 95);
  --ink: oklch(20% 0.01 265); --ink-2: oklch(36% 0.01 265); --ink-3: oklch(49% 0.01 265);
  --line: oklch(89% 0.004 95); --line-strong: oklch(20% 0.01 265);
  --accent: oklch(47% 0.17 262); --accent-ink: oklch(99% 0.003 95); --accent-soft: oklch(93% 0.03 262); --focus: oklch(47% 0.17 262);
  --good: oklch(49% 0.11 155); --warn: oklch(54% 0.12 70); --bad: oklch(52% 0.19 27);
  --viz-1: oklch(47% 0.17 262); --viz-2: oklch(55% 0.19 30); --viz-3: oklch(50% 0.11 155); --viz-4: oklch(52% 0.15 350); --viz-5: oklch(56% 0.11 75); --viz-6: oklch(30% 0.01 265);
  --viz-seq-lo: oklch(94% 0.02 262); --viz-seq-hi: oklch(38% 0.15 262);
}
[data-theme="crayon"] {
  color-scheme: dark;
  --bg: oklch(17% 0.004 90); --surface: oklch(20.5% 0.004 90); --surface-2: oklch(25% 0.005 90);
  --ink: oklch(95% 0.008 90); --ink-2: oklch(83% 0.008 90); --ink-3: oklch(70% 0.008 90);
  --line: oklch(32% 0.005 90); --line-strong: oklch(66% 0.008 90);
  --accent: oklch(84% 0.14 92); --accent-ink: oklch(18% 0.02 90); --accent-soft: oklch(30% 0.05 92); --focus: oklch(84% 0.14 92);
  --good: oklch(76% 0.12 155); --warn: oklch(78% 0.13 65); --bad: oklch(68% 0.18 27);
  --viz-1: oklch(84% 0.14 92); --viz-2: oklch(70% 0.12 250); --viz-3: oklch(68% 0.17 27); --viz-4: oklch(76% 0.11 155); --viz-5: oklch(74% 0.11 330); --viz-6: oklch(92% 0.008 90);
  --viz-seq-lo: oklch(30% 0.02 92); --viz-seq-hi: oklch(88% 0.13 92);
}
```

## Gaps

- The Generative Design [site](http://www.generative-gestaltung.de/2/) returned only its section index (P.2 Shape, M.1 noise and so on), no sketches.
- The linear.app and stripe.com screenshots showed connector diagrams and small line icons on the home pages, no large line illustrations. Older or deeper pages were not checked.
- No fetched page tried to give instructions that were followed; some carried agent-facing metadata (Tabler docs, scraper hints), which was ignored.
