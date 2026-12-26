# Column nav

A masthead that is the whole sitemap, in short static columns with no dropdowns. Use it for a site with under about twenty destinations: a shop, a portfolio, a documentation site. Past that, use a sidebar or `nav-sheet`. Narrower than 40rem it folds into one "Menu" disclosure. Looks best today in paper, swiss and kinari.

## Use

Copy `column-nav.css` and `column-nav.js`.

```html
<link rel="stylesheet" href="column-nav.css">
<nav class="column-nav" aria-label="Shop">
  <a class="column-nav__mark" href="/">Sedge &amp; Rowe</a>
  <details class="column-nav__fold" open>
    <summary>Menu</summary>
    <div class="column-nav__groups">
      <ul aria-label="Clothes"><li><a href="/coats" aria-current="page">Coats</a></li><li><a href="/knit">Knitwear</a></li></ul>
      <ul aria-label="Studio"><li><a href="/repairs">Repairs</a></li></ul>
    </div>
  </details>
</nav>
<script src="column-nav.js"></script>
```

Keep `open` in the HTML. Without the script the links are all shown at every width and the narrow layout still has a working "Menu" toggle.

## Knobs

- `--column-nav-mark-width` (12rem), `--column-nav-min` (8rem, narrowest column).
- `columnNav(nav)` wires a masthead added after load and returns a function that stops watching.

## Accessibility and motion

A labelled `nav`; each list carries its group name in `aria-label`, since the groups are separated by space only. The current page is underlined and marked `aria-current="page"`. Nothing moves.

## Source

The headers of [Lemaire](https://www.lemaire.fr) and [Margaret Howell](https://www.margarethowell.co.uk).
