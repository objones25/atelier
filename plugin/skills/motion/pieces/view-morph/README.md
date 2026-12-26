# view-morph

One function that animates any DOM change between keyed elements with the View Transitions API: list reorder, promote to top, card to detail. Use it when the user should be able to follow where a thing went. Not for high-frequency live updates, because the page does not take input while a transition runs.

## Use
Copy `view-morph.js` and `view-morph.css`.

```html
<link rel="stylesheet" href="view-morph.css">
<button id="promote">Promote last</button>
<ul id="queue"><li data-key="billing">billing-worker</li><li data-key="web">web-frontend</li></ul>
<script src="view-morph.js"></script>
<script>
  const rows = () => [...queue.children].map((li) => [li, li.dataset.key]);
  promote.onclick = () => viewMorph(() => queue.prepend(queue.lastElementChild), rows);
</script>
```

## Knobs
`viewMorph(update, before, after = before)`; `before` and `after` return `[element, key]` pairs. For card to detail, return the card in `before` and the detail box in `after` under the same key. `--view-morph-dur` and `--view-morph-ease` on the first keyed element default to `--dur-3` and `--ease-in-out`.

## Accessibility and motion
Without support or under reduced motion the update runs immediately. Move focus yourself after awaiting the returned promise.

## Source
[Same-document view transitions](https://developer.chrome.com/docs/web-platform/view-transitions/same-document).
