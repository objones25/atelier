# Speech bubble

A popover drawn as a speech bubble with a tail that points at its button, above by default and below when there is no room. Use it for comments, notes and answers that come from someone. For a one-line hint use the tooltip in anchor-menu.

## Use

Copy `speech-bubble.css` and `speech-bubble.js`.

```html
<link rel="stylesheet" href="speech-bubble.css">
<button type="button" popovertarget="note">Ana's note</button>
<div id="note" popover aria-label="Ana's note"><p>Can we say "about 1835"?</p></div>
<script src="speech-bubble.js"></script>
<script>speechBubble(document.getElementById('note'));</script>
```

## Knobs

- CSS: `--speech-bubble-width` (18rem), `--speech-bubble-fill`, `--speech-bubble-radius` (1.5rem), `--speech-bubble-corner` (`round`).
- JS: `speechBubble(popover, { fallback })`; `fallback: true` forces the script positioning used where anchor positioning is missing.

## Accessibility and motion

A native popover: the button exposes expanded state, Esc and an outside click close it. The tail is `aria-hidden`. Reduced motion removes the pop. Forced colours keep the border on bubble and tail.

## Source

[`position-area`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position-area) and [`position-try-fallbacks`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position-try-fallbacks).
