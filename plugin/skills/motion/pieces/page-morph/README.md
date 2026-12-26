# Page morph

A title in a list becomes the heading of the detail page, across two real page loads, so the reader sees which row they opened and where Back returns to. For a change inside one document use `view-morph`.

## Use

Copy `page-morph.css` and `page-morph.js` and load both on both pages, the script in `<head>` without `defer` or `type="module"`.

```html
<!-- list page -->
<link rel="stylesheet" href="page-morph.css">
<script src="page-morph.js"></script>
<a href="heron.html"><span data-page-morph>Heron at the weir</span></a>

<!-- heron.html -->
<link rel="stylesheet" href="page-morph.css">
<script src="page-morph.js"></script>
<a href="index.html">All notes</a>
<h1 data-page-morph>Heron at the weir</h1>
```

The script names whichever `data-page-morph` element sits in a link to the other page, else the page's own unlinked one. Keep one unlinked mark per page. A heading built by script must exist before the first paint.

## Knobs

`--page-morph-dur` (`--dur-3`), `--page-morph-ease` (`--ease-in-out`), set on the root element.

## Accessibility and motion

The pages are ordinary documents: links, history, focus and screen readers behave as on any load. The opt-in sits inside `prefers-reduced-motion: no-preference`, so reduced motion gets a plain load. Both pages must be on the same origin, and the navigation must come from the page (or Back and Forward), not the address bar.

## Browser support

As of 2026-12-25, [Can I use](https://caniuse.com/cross-document-view-transitions) lists cross-document view transitions from Chrome and Edge 126, Safari 18.2 and Firefox 162. The title is named in `pageswap`, which [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/pageswap_event) lists from Chrome and Edge 124, Firefox 162 and Safari 26.4; in Safari 18.2 to 26.3 it did not fire for cross-origin navigation. Elsewhere the link is a plain page load. Tested here in Chromium only. The browser's own group animation also eases the box's width and height.

## Source

[Family values](https://benji.org/family-values) ("visible links between screens") and [cross-document view transitions](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@view-transition).
