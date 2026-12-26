# Index menu

A list of destinations set very large, with one figure beside it that follows the hovered or focused item. Use it for a portfolio or chapter index of about three to eight entries with a real picture each. Without pictures the large type has nothing behind it; use `column-nav`. Looks best today in swiss, paper and broadsheet.

## Use

Copy `index-menu.css`. No script.

```html
<link rel="stylesheet" href="index-menu.css">
<nav class="index-menu" aria-label="Projects">
  <ul class="index-menu__list">
    <li class="index-menu__item">
      <a class="index-menu__link" href="/hall-chair">Hall chair</a>
      <div class="index-menu__figure"><img src="chair.jpg" alt="Spindle-back chair"></div>
    </li>
    <li class="index-menu__item">
      <a class="index-menu__link" href="/low-lamp">Low lamp</a>
      <div class="index-menu__figure"><img src="lamp.jpg" alt="Lamp with a cone shade"></div>
    </li>
  </ul>
</nav>
```

The first figure shows while nothing is pointed at or focused. Narrower than 36rem the figures are hidden and only the list remains, so the titles must make sense alone.

## Knobs

- `--index-menu-size` (`--text-3xl`).
- `--index-menu-figure-width` (34cqi). The figure is 4 / 5.
- `--index-menu-plate` (`--surface-2`).

## Accessibility and motion

A list of links. Each figure follows its link in the source, outside it, so the link name stays the title and the alt text is read after it. On touch screens a tap follows the link; do not rely on the figure being seen. The crossfade is off under reduced motion.

## Source

The menu of [Our Legacy](https://www.ourlegacy.com). The figure following the pointer is an addition, not something observed there.
