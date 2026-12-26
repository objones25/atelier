# stagger-in

Entrances in two forms. On load, the children of a container arrive one after another. On a long report, blocks rise as they are scrolled into view, rules draw themselves and a bar shows reading progress. Use it once per view, on first load or when a list is replaced. Not on every re-render, and not in dashboards people scan repeatedly.

## Use
Copy `stagger-in.css`.

```html
<link rel="stylesheet" href="stagger-in.css">
<div class="stagger-in__progress" aria-hidden="true"></div>
<ul data-stagger="wipe">
  <li>Harbor dredging contract goes back to council</li>
  <li>Ferry timetable changes from 4 January</li>
</ul>
<hr data-reveal="rule">
<section data-reveal><h2>Rainfall at the dam</h2><p>48 mm from Friday to Sunday.</p></section>
```

## Knobs
`data-stagger`: `rise` (default), `fade`, `wipe`, `stamp`. On the container or a child: `--stagger-in-step` (half of `--dur-1`), `--stagger-in-delay`, `--stagger-in-dur`, `--stagger-in-ease`, `--stagger-in-distance`, `--stagger-in-max` (12), `--stagger-in-stamp-scale`.

`data-reveal` (rise) or `data-reveal="rule"` on an `hr`: `--stagger-in-ease`, `--stagger-in-distance`, `--stagger-in-reveal-end` (`entry 90%`), `--stagger-in-rule`, `--stagger-in-rule-color`. The progress bar takes `--stagger-in-bar` and `--stagger-in-bar-height`; it is `position: sticky`, so make it a direct child of the body or scroll container.

Items past the 13th share the last delay. Without `sibling-index()` support, `:nth-child` rules give the same result and `--stagger-in-max` has no effect. To replay (after replacing a list), remove the `data-stagger` attribute, force a reflow (`el.offsetWidth`), and set it again. Scroll reveals follow the scrollbar, so themes with zero durations still move them; set `--stagger-in-distance: 0` and drop `data-reveal` where nothing should move.

## Accessibility and motion
Under reduced motion no entrance is declared; the progress bar stays because it only moves when the reader scrolls. Content is in the DOM and accessibility tree from the start. Scroll reveals start at 40% opacity, not hidden, and are off in print. Without `animation-timeline` support, blocks are static and the bar is hidden.

## Source
[sibling-index()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/sibling-index) and [scroll-driven animations](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations) on MDN.
