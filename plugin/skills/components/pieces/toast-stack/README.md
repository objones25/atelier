# Toast stack

Passive confirmations in a `popover` stack, each also written to a history list. Use for "saved", "published", "restored". Don't use it as the only place for an error the person must act on, or the only route to an action.

## Use

Copy `toast-stack.css` and `toast-stack.js`.

```html
<link rel="stylesheet" href="toast-stack.css">
<ul class="toast-stack__history" id="history"></ul>
<script src="toast-stack.js"></script>
<script>
  const toasts = toastStack({ history: document.getElementById('history') });
  toasts.push({ kind: 'good', title: 'Story is live', body: 'Pushed to web and app.' });
</script>
```

## Knobs

- CSS: `--toast-stack-width` (23rem), `--toast-stack-inset` (both edges), `--toast-stack-inset-block` (bottom only), `--toast-stack-inset-inline` (side only).
- Options: `parent`, `history`, `max` (4), `duration_ms` (6000).
- `push({ title, body, kind: 'info'|'good'|'warn'|'bad', action: { label, run }, duration_ms, onClose })`, which returns `{ node, dismiss() }`. `onClose` runs once, however the toast goes.
- `bad` toasts and toasts with an action stay until dismissed and are never evicted by `max`. The history keeps the last 100.
- The stack takes its place in the top layer when it opens. A popover or dialog opened while toasts are showing sits above them.

## Accessibility and motion

Messages go to a `role="status"` region that exists before the first one. Each kind has its own icon shape and spoken word. Hover, focus or a hidden tab pauses every timer. Dismissing a focused toast moves focus to another, or after the last one back to where it came from. When one leaves, the others slide into its place over `--dur-2`. Reduced motion shows, removes and moves toasts with no slide.

## Source

[Roselli on toasts](https://adrianroselli.com/2020/01/defining-toast-messages.html), [NN/g notifications](https://www.nngroup.com/articles/indicators-validations-notifications/), [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API).
