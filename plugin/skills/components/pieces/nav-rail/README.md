# Nav rail

Sidebar navigation with folding groups that collapses to a narrow rail of short labels, with no icon font. Use it in the side column of an app. For under six destinations, a plain row of links is enough.

## Use

Copy `nav-rail.css` and `nav-rail.js`. It drops into the `app-shell__side` slot of the app-shell layout, or any `<nav>`.

```html
<link rel="stylesheet" href="nav-rail.css">
<nav aria-label="Main">
  <div class="nav-rail" id="rail">
    <ul class="nav-rail__list">
      <li><details class="nav-rail__group" open><summary>Delivery</summary><ul class="nav-rail__items">
        <li><a class="nav-rail__link" href="#deploys" aria-current="page"><span class="nav-rail__label">Deploys</span><span class="nav-rail__count">3</span></a></li>
        <li><a class="nav-rail__link" href="#services"><span class="nav-rail__label">Services</span></a></li>
      </ul></details></li>
    </ul>
  </div>
</nav>
<script src="nav-rail.js"></script>
<script>navRail(document.getElementById('rail'));</script>
```

## Knobs

- CSS: `--nav-rail-collapsed` (4.5rem), `--nav-rail-current`. Inside app-shell the side column follows the rail at 4.5rem.
- Options: `collapsed`, `onToggle(collapsed)` (save the choice there). `toggle(force)`, `destroy()`.
- The rail label is the initials, or the first two letters of a one-word label. Set `data-short` when two collide.
- The page sets `aria-current="page"`; the group holding it starts open.

## Accessibility and motion

Links and native `<details>` groups, so Tab, Enter and Space work unaided. Up and Down, Home and End move among links and headings; Left folds the group, Right opens it. Collapsed, the full label stays the accessible name and shows as a tooltip, every link is visible, and the group headings leave the Tab order. The current page has a fill, a border and heavier type. Reduced motion stops the chevron's turn.

## Source

[`<details>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details).
