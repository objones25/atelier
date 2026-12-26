# Link peek

A small card that shows where an in-site link goes, on hover or keyboard focus: a title, a line of metadata and the first few lines. Use it in docs, incident reports and changelogs where readers check a reference without losing their place. Don't put it on navigation or on every link, and never put anything in it that the target page does not also have, since touch readers get no card.

## Use

Copy `link-peek.css` and `link-peek.js`.

```html
<link rel="stylesheet" href="link-peek.css">
<main>
  <p>The <a data-peek href="#cause">expired certificate</a> was rotated with the <a data-peek="rotate" href="/runbooks/rotate">runbook</a>.</p>
  <section id="cause"><h2>The cause</h2><p>The broker's certificate expired at 02:14 UTC.</p></section>
</main>
<script src="link-peek.js"></script>
<script>
  linkPeek(document.querySelector('main'), {
    registry: { rotate: { title: 'Rotate an internal certificate', meta: 'Runbook', text: 'Issue the new certificate, then revoke the old one.' } },
  });
</script>
```

`data-peek` holds a registry key; when empty the `href` is used. `meta` is the optional line under the title (a kind, date or owner). It comes only from a `registry` entry: a card read from an `#id` on the page has none. An `#id` that is not in the registry is read from the page: its heading and first paragraph. A link with nothing to show throws when the piece starts.

## Knobs

- Options: `registry` (`{ key: { title, text, meta } }`), `delay_ms` (400, hover only). `destroy()`.
- CSS: `--link-peek-width` (20rem), `--link-peek-lines` (4).
- Links added after the call get the card but not the dotted underline; add the class `link-peek__link`.

## Accessibility and motion

The card is a `tooltip` that describes its link while open. Keyboard focus opens it at once; a resting pointer opens it after the delay; the pointer can move onto it; Escape, leaving or clicking closes it. Touch opens nothing and the link just works. Everything is written as text and nothing is fetched. It fades in; reduced motion shows it at once.

## Source

The annotated-link popups on [gwern.net](https://gwern.net/design) and details on demand in [Distill](https://distill.pub/2020/communicating-with-interactive-articles/).
