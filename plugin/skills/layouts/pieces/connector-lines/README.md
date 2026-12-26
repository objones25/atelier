# connector-lines

Right-angle arrows between elements that are already on the page, routed round them. For a process or data flow made of real HTML cards, where the labels must stay selectable and the layout is yours. It draws no nodes and lays nothing out: use `dependency-tree` or `layer-map` when the graph itself needs arranging.

## Use
Copy `connector-lines.js` and `connector-lines.css`.

```html
<link rel="stylesheet" href="connector-lines.css">
<connector-lines links="gauge>server server>map" draw style="display:flex;gap:4rem">
  <div id="gauge">Ferry Bridge gauge</div>
  <div id="server">Logger server</div>
  <div id="map">Public map</div>
</connector-lines>
<script src="connector-lines.js"></script>
```

## Knobs
- `links`: space-separated `from>to` pairs of element ids inside the host, up to 100. A missing id or a malformed pair throws.
- `draw`: the lines draw once on load, one after another in the order of `links`.
- `--connector-lines-color` (`--line-strong`), `--connector-lines-width` (`--border-w`), `--connector-lines-radius` (`--radius-l`, the elbow).
- A label for the text list is read from `data-label`, `aria-label`, the first heading, then the element's text.
- `data-connector-obstacle` marks any other element lines must go round. Siblings of linked elements are avoided already.
- Leave at least twice 16px between boxes, and padding on the host for lines that go round the outside (the default is `--space-5`). A link with no clear route is left undrawn: the host gets `data-unrouted` and one console warning.
- `connectorLines.route(from, to, obstacles, bounds, { margin })` with boxes `{x, y, w, h}` returns the corner points or `null`.

## Accessibility and motion
The SVG is `aria-hidden`. A visually hidden list says "Logger server connects to Public map" for every link, and nothing takes focus. Under reduced motion and in print the lines are simply there. Lines are made by script, so without it none are drawn; write your own `<ul class="connector-lines__list">` inside the host and it shows as text then, and is used as the hidden list otherwise.

Lines follow size changes, reordering, class and style changes and late fonts. CSS transforms on the boxes are not followed.

## Source
The connected process rows on [linear.app](https://linear.app/) and [stripe.com](https://stripe.com/).
