# Changelog

Releases newest first, with the date in a rail that stays beside its entry, prose for the big change and a tagged list for the small ones. With script it filters by tag. Use a plain list for a feed of one-line notices.

## Use

Copy `changelog.css`, and `changelog.js` if you want the filter. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="changelog.css">
<div class="changelog" id="log">
  <ol class="changelog__list">
    <li class="changelog__entry" id="r-3-2">
      <div class="changelog__rail"><time datetime="2026-12-18">18 Dec 2026</time><span class="changelog__version">3.2.0</span></div>
      <article>
        <h2><a href="#r-3-2">Rollouts can pause</a></h2>
        <p>A rollout now stops at a failing check and waits.</p>
        <ul class="changelog__changes">
          <li data-tag="feature"><span class="changelog__tag">Feature</span><span>Pause on failure</span></li>
          <li data-tag="fix"><span class="changelog__tag">Fix</span><span>Log follow survives restarts</span></li>
        </ul>
      </article>
    </li>
  </ol>
</div>
<script src="changelog.js"></script>
<script>changelog(document.getElementById('log'));</script>
```

`data-tag` is any lowercase word; `feature` and `breaking` have their own look. The entry `id` is its link. Releases with no tagged changes show only under "All". `changelog(root)` returns `{ destroy() }`.

## Knobs

`--changelog-rail` (10rem), `--changelog-top` (sticky offset), `--changelog-dot`.

## Accessibility and motion

An ordered list of articles with headings and `time` elements. Filter buttons are toggle buttons with `aria-pressed`, and the number of matches is announced. Each tag is a word, and "Breaking" also has a double border. A link to a filtered-out release clears the filter. Under 40rem of its own width the date stacks above the entry and no longer sticks. Nothing animates.

## Versions

Single version.

## Source

[Linear changelog](https://linear.app/changelog) and [Stripe changelog](https://docs.stripe.com/changelog).
