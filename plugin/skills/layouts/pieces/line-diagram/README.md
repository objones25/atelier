# Line diagram

A route as a list of stops on one line: done, you are here, ahead, skipped and closed. Use it for a release pipeline, an order, onboarding or a real route, where the question is "where am I and what is left". For many runs against time use `marey-chart`; for one state at a time use `step-figure`. It does not draw branches or interchanges; write a change of line in the stop's note.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/line-diagram/line-diagram.css`. No script. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="line-diagram.css">
<div class="line-diagram-box">
  <ol class="line-diagram line-diagram--across">
    <li data-state="done"><span class="line-diagram__name">Build</span> <span class="line-diagram__sr">done</span></li>
    <li data-state="skipped"><span class="line-diagram__name">Load test</span> <span class="line-diagram__state">Skipped</span></li>
    <li data-state="current" aria-current="step"><span class="line-diagram__name">Canary</span> <span class="line-diagram__state">You are here</span> <span class="line-diagram__note">5% of requests</span></li>
    <li data-state="closed"><span class="line-diagram__name">Legacy region</span> <span class="line-diagram__state">Closed</span></li>
    <li data-state="next"><span class="line-diagram__name">All regions</span> <span class="line-diagram__sr">ahead</span></li>
  </ol>
</div>
```

Always write the state in words: `__state` shows it, `__sr` keeps it for screen readers where the shape is enough on screen.

## Knobs

- `--line-diagram-color` (accent): the finished line and dots.
- `--line-diagram-dot` (1rem).
- `.line-diagram--across` runs horizontally when the `.line-diagram-box` around it is at least 44rem wide, and vertically below that. Keep it to about seven stops across.

A link on a stop's name needs no class. Give a link anywhere else in a stop `line-diagram__link` so it takes the stop's colour.

## Accessibility and motion

A plain ordered list, with `aria-current="step"` on the current stop. State is carried by shape and text, not colour: filled disc, double ring, hollow ring, broken ring, crossbar. All are drawn with borders, so forced colours keep them. A linked stop is in the normal tab order. Nothing animates.

## Source

The line strip on a platform panel in [Mijksenaar's metro sign study](https://www.mijksenaar.com/wp-content/uploads/2025/07/ENG_2025-June_-MijksenaarLab_MetroSign-1.pdf) and the station dots on the [KickMap](https://www.kickmap.com/about.html).
