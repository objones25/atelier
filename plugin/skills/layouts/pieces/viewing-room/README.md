# Viewing room

A paced sequence: a short passage about one item, then the item large with its facts beside it, then a wide gap and the next. For a portfolio, a collection or a product walk-through where each item deserves a screen. It needs real caption facts; without them it reads as a generic feature list. For one figure that changes use `step-figure`.

## Use

Copy `viewing-room.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="viewing-room.css">
<section class="viewing-room" aria-label="Works in Low water">
  <article class="viewing-room__item">
    <p class="viewing-room__passage">Painted from the same window for a year.</p>
    <figure class="viewing-room__work"><img src="low-water.jpg" alt="Grey-blue water under a red sun" width="1200" height="900"></figure>
    <dl class="viewing-room__facts">
      <dt>Artist</dt><dd>Ines Marrowby</dd>
      <dt>Title</dt><dd><cite>Low water (dusk)</cite></dd>
      <dt>Year</dt><dd>2026</dd>
    </dl>
  </article>
</section>
```

Give every image `width` and `height` so its space is held while it loads. The first `dd` is set large.

## Knobs

- `--viewing-room-gap` (`--space-8`), `--viewing-room-mat` (`--surface-2`), `--viewing-room-mat-space`, `--viewing-room-measure` (34rem), `--viewing-room-height` (75vh, tallest a work gets).
- Stacks when its container is under 42rem.

## Accessibility and motion

Reading order is passage, work, facts. The `dt` labels are hidden on screen and read aloud. Images are never cropped. No script, no scroll effects.

## Versions

Single version.

## Source

The [Hauser & Wirth viewing room for Louise Bourgeois](https://www.hauserwirth.com/viewing-room/louise-bourgeois-sculptures-and-works-on-paper/).
