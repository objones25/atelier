# Title lockup

A page head where name, title and dates are all large and told apart by tone or size, with no label above them. For exhibitions, projects, releases, reports and case studies. Not for dense app screens. Set it on the page ground, not over a photograph.

## Use

Copy `title-lockup.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="title-lockup.css">
<header class="title-lockup title-lockup--stepped">
  <h1><span class="title-lockup__name">River Ardle</span> <span class="title-lockup__title">One wet autumn at the stage gauge</span></h1>
  <p class="title-lockup__meta">Readings from <time datetime="2026-09-01">1 September</time> to <time datetime="2026-11-30">30 November 2026</time></p>
</header>
```

## Knobs

- `--stepped` (also the default): name largest, title one step down, a hairline above the small dates.
- `--stacked-equal`: all three lines at one size; only the third is grey.
- `--title-lockup-name-size`, `--title-lockup-title-size`, `--title-lockup-meta-size`, `--title-lockup-title-ink`, `--title-lockup-meta-ink`. Sizes follow the container's width.
- Use `h2` or `h3` instead of `h1` in listings. A theme's section rule on `h2` still applies.

## Accessibility and motion

Name and title are both inside the heading, so the heading list reads them together. Nothing animates.

## Versions

Single version.

## Source

The heads on [Whitney](https://whitney.org/exhibitions/coumba-samba), [White Cube](https://www.whitecube.com/gallery-exhibitions/anselm-kiefer-bermondsey-2026) and [MoMA](https://www.moma.org/calendar/exhibitions/5912) exhibition pages.
