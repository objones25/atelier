# Live log tail

A bounded log that follows the newest line until the reader scrolls up, then holds their place and counts what arrived. Use for build output, workers and sensor streams. For searching a large history, use a real log tool.

## Use

Copy `log-tail.css` and `log-tail.js`.

```html
<link rel="stylesheet" href="log-tail.css">
<div id="log"></div>
<script src="log-tail.js"></script>
<script>
  const tail = logTail(document.getElementById('log'), { name: 'billing-worker' });
  tail.append({ time: '09:00:12', level: 'error', text: 'missing VAT id, parked for review' });
</script>
```

## Knobs

- CSS: `--log-tail-height` (20rem).
- Options: `name`, `max_lines` (500), `announce_ms` (5000).
- `append(line or line[])`; `level` is `info`, `warn` or `error` and anything else throws. Batch fast streams into one call.
- `following` (read-only), `destroy()`.

## Accessibility and motion

A `role="log"` wrapper around an ordered list, with `aria-live="off"`; a status region names the log and its new errors every few seconds instead; quiet lines are not announced. Pause holds arriving lines (the newest `max_lines`) until Resume. The scroller is focusable, so arrows and Page Up pause it. Filters are native checkboxes. Levels are written out, and errors are also bold. Reduced motion removes the jump button's slide.

## Source

[MDN log role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/log_role).
