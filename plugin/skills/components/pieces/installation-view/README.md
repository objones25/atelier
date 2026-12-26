# Installation view

One large picture at a time with previous and next, a "2 / 5" count, optional thumbnails and a caption with credit. For exhibition views, screenshots in a case study, or several details of one thing. To compare two versions use `compare-wipe`.

## Use

Copy `installation-view.css` and `installation-view.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="installation-view.css">
<section class="installation-view" aria-label="Installation views of Low water" data-thumbs>
  <ol class="installation-view__track">
    <li><figure><img src="east-room.jpg" alt="Two paintings on the east wall" width="1200" height="800">
      <figcaption>East room.<span class="installation-view__credit">Photo: name of photographer</span></figcaption></figure></li>
    <li><figure><img src="north-wall.jpg" alt="A pair of tall paintings" width="1200" height="800">
      <figcaption>North wall.</figcaption></figure></li>
  </ol>
</section>
<script src="installation-view.js"></script>
<script>installationView(document.querySelector('.installation-view'));</script>
```

## Knobs

- `data-thumbs`: a thumbnail button per view. Every slide then needs an `<img>`.
- `--installation-view-ratio` (3 / 2), `--installation-view-mat` (`--surface-2`), `--installation-view-thumb`, `--installation-view-current`.
- `installationView(el)` returns `{ go(index), destroy() }`. At most 40 views; more throws. One view gets no controls.

## Accessibility and motion

The strip is focusable: Left, Right, Home and End move it. Buttons stay focusable at the ends and are marked `aria-disabled`. The count is a polite status read as "View 2 of 5", announced once per move. Thumbnails mark the current one with `aria-current`. Every alt text and caption stays in the page. Without script it is a swipeable, scrollable strip. Under reduced motion, or in a theme with no motion, it jumps. No autoplay.

## Versions

Single version.

## Source

Installation views on [Lisson](https://lisson.com/exhibitions/myth-migration), [White Cube](https://www.whitecube.com/gallery-exhibitions/anselm-kiefer-bermondsey-2026) and [Gagosian](https://gagosian.com/exhibitions/2026/georg-baselitz-meine-schule/).
