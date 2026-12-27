# Map trail

An open site map that closes into the breadcrumb of the page you chose: the section and the page name leave their columns and line up after the site's name. Opening the map sends them back. Use it on a small site, about 8 to 25 pages in two to six sections, where the home page can show the whole map. Don't use it for a larger or deeper site; use a sidebar or `nav-sheet`. If the map never needs to close, `column-nav` is simpler.

## Use

Copy `map-trail.css` and `map-trail.js`.

```html
<link rel="stylesheet" href="map-trail.css">
<header class="map-trail" id="site">
  <div class="map-trail__bar"><a class="map-trail__home" href="#">Harbour Museum</a></div>
  <nav class="map-trail__map" aria-label="Site">
    <div><h2 class="map-trail__section">Visit</h2><ul><li><a href="#hours">Opening hours</a></li></ul></div>
    <div><h2 class="map-trail__section">Library</h2><ul><li><a href="#lending">Lending</a></li></ul></div>
  </nav>
</header>
<main><h1 tabindex="-1">Harbour Museum</h1></main>
<script src="map-trail.js"></script>
<script>
  const trail = mapTrail(document.getElementById('site'));
  document.getElementById('site').addEventListener('click', (e) => {
    const link = e.target.closest('a'); if (!link) return;
    e.preventDefault();
    const page = link.closest('nav') ? link : null;
    const title = document.querySelector('h1');
    trail.show(page, () => { title.textContent = link.textContent; });
    title.focus({ preventScroll: true });
  });
</script>
```

The script adds the path and the "Site map" button. It doesn't touch the URL: to make Back work, change the address yourself and call `show` on `popstate`, as the demo does.

## Knobs

`mapTrail(root, { page })` returns `show(link, update)`, `toggle()` and `destroy()`. `show(null)` is the home page, where the map is always open. `page` is the element that slides with the header, by default the one after it.

`--map-trail-size` (`--text-l`), `--map-trail-dur` (`--dur-3`), `--map-trail-ease` (`--ease-in-out`), `--map-trail-mark` (`--accent`).

## Accessibility and motion

Without the script it is a plain, open site map. The button has `aria-expanded`; the page name in the path and its link in the map have `aria-current="page"`. The section name is a button that opens the map with focus on the current page. The closing map can't be clicked or read. Move focus to the new page's heading after `show`, as above; if you don't, it goes to the map button. A click during the move turns it round from where it is. Under reduced motion the change is instant.

## Source

The map of topics that shrinks to the path you took on [andrewtrousdale.com](https://andrewtrousdale.com/), and the header that becomes the page on [othermeans.us](https://othermeans.us/).
