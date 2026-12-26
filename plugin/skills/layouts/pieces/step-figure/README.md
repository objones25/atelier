# Step figure

One figure read one state at a time, with Previous, Next and a scrubber. For a rollout, a retry ladder, an algorithm. Nothing plays by itself and the ends do not loop. With `layout="scrolly"` in a box at least 720px wide, the figure sticks while the step text scrolls past it. Do not use it when the states make more sense side by side.

## Use

Copy `step-figure.css` and `step-figure.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="step-figure.css">
<step-figure label="Retries" layout="scrolly">
  <section data-step="First call">
    <svg data-art viewBox="0 0 100 20" role="img" aria-label="One attempt, failed"><text x="4" y="14">x</text></svg>
    <p>The first call fails. The client waits 1 s.</p>
  </section>
  <section data-step="Second call">
    <svg data-art viewBox="0 0 100 20" role="img" aria-label="Two attempts, both failed"><text x="4" y="14">x x</text></svg>
    <p>The second fails. The wait doubles.</p>
  </section>
</step-figure>
<script src="step-figure.js"></script>
```

2 to 30 steps. Each needs `data-step` (its short name) and, as its first child, an element marked `data-art`. Draw each state in full; avoid repeated `id`s across states.

The element has a settable `index` and fires `step` with `detail.index`.

## Knobs

`--step-figure-top` (where the figure sticks, default 22vh), `--step-figure-step` (scroll length of a step, default 60vh), `--step-figure-gap`.

## Accessibility and motion

Two buttons and a native range input. The range reads "2 of 5" and the step's name, and using a control announces the step's text politely. At the ends the buttons are `aria-disabled`, so focus stays on them. Hidden states are removed from the accessibility tree. Without script, and in scrolly layout under reduced motion or in a narrow box, every figure shows in order with its text. The stepper stays a stepper under reduced motion and swaps without a cross-fade. Printing shows all steps.

## Versions

Single version.

## Source

[Previous and next step controls at nan.fyi](https://www.nan.fyi/magic-motion), [a scrubbed simulation at samwho.dev](https://samwho.dev/memory-allocation/), and [The Pudding on sticky scrollytelling](https://pudding.cool/process/scrollytelling-sticky/).
