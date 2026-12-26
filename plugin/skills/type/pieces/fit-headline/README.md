# fit-headline

A line of type that fills its container exactly: mastheads, stacked lockups, one-figure cards. Each element is one line, so stack several for a lockup. Not for long headings or anything a reader has to compare across cards, because the size depends on the length of the words; use the `.fit-headline-balance` class for those.

## Use
Copy `fit-headline.js` and `fit-headline.css`.

```html
<link rel="stylesheet" href="fit-headline.css">
<h1><fit-headline>Ferry runs resume</fit-headline></h1>
<fit-headline max="120">412 queued</fit-headline>
<h2 class="fit-headline-balance">A longer heading that balances its lines instead</h2>
<script src="fit-headline.js"></script>
```

## Knobs
Attributes: `max` (px, default 240), `min` (px, default 24; a line that would need less wraps at `min`). CSS: `--fit-headline-font`, `--fit-headline-weight`, `--fit-headline-tracking`, `--fit-headline-leading`. Optical sizing is `auto`, so faces with an `opsz` axis redraw for the fitted size. Without JavaScript the text is a balanced heading sized from the nearest size container or the viewport.

## Accessibility and motion
The text stays ordinary text inside your heading. It refits to the width, so it does not grow with a text-only zoom; page zoom narrows the container and the line follows it. Nothing animates.

## Versions
`fit-headline.v1.js` measured once at 100px and scaled by the ratio. Text width is not proportional to size when a face has an optical-size axis, so measured over the demo in paper, broadsheet, eink, museum and swiss at 900, 700 and 400px wide, v1 missed the box by up to 175px short and 53px over. It also had no size limits. The current version corrects in a loop of at most 8 passes and in the same measurement never overflows and is at most 1px short.

## Source
[MDN text-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-wrap) for `balance` and its line limits; [MDN clamp()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/clamp) for the fallback size.
