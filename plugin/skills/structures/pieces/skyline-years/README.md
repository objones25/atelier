# Skyline years

One building for each dated item: its height is the item's size, and a range input walks through the years. Use it to show what was added when and how big it was: buildings, releases, grants, datasets. Do not use it to compare widths or areas (they carry nothing), for more than a few dozen items, or for negative values.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js`, `${CLAUDE_SKILL_DIR}/pieces/skyline-years/skyline-years.js` and `skyline-years.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="skyline-years.css">
<skyline-years unit="MB" noun="releases" label="Releases">
  <table>
    <thead><tr><th>Release</th><th>Date</th><th>Installer (MB)</th><th>Withdrawn</th></tr></thead>
    <tbody>
      <tr><th scope="row">1.0</th><td>2019-03</td><td>18</td><td></td></tr>
      <tr><th scope="row">2.0</th><td>2020-09</td><td>46</td><td></td></tr>
      <tr><th scope="row">3.0</th><td>2022-02</td><td>88</td><td></td></tr>
    </tbody>
  </table>
</skyline-years>
<script src="facade.js"></script>
<script src="skyline-years.js"></script>
```

The table is the data. Cells are name, date (`YYYY`, `YYYY-MM` or `YYYY-MM-DD`), size and, optionally, the date it was removed; further cells are yours (a basis, a source). `data-start` on a row draws the item as under construction from then until its date. A missing name, a date that does not parse, a size that is not 0 or more, or a removal before the date throws. Removal is counted by year, so an item built and removed in the same calendar year is never drawn standing.

## Knobs

- `unit` (`m` draws a metre scale; anything else labels the scale with your unit), `noun` (default `items`), `removed` (the word for what is gone; default `removed`, or say `withdrawn` or `closed`), `label`.
- `era="calendar"` takes each form from the item's year. The default, `era="span"`, maps the data's own first to last date onto 1885 to 2025, and the caption says so.
- `ground="water"` (default is a street), `year` (the year shown: rounded and held to the data's range, like `el.year`; not a number throws; without it, the last).
- `--skyline-years-ink`, `--skyline-years-paper`, `--skyline-years-accent`.
- `el.year`, `el.describe()`. `skylineYears.parse`, `.stateAt`, `.describe`, `.formOf`, `.formYear`, `.widthM`, `.building`, `.layout`, `.yearScale`, `.fit` work without the element.

## What the drawing keeps true

- Height is linear in size on one scale set by the largest item, which never changes while scrubbing. Spires, lanterns and cornices are part of the height, never above it.
- A tiny item keeps its true height and gets a target at least 12 px wide and tall.
- A removed item leaves a dashed footprint and stays in the table.
- Buildings stand in date order, and the year scale is bent to fit them: each year mark sits between the buildings it separates, and the space between two buildings grows with the time between them. The scale is not even, and the caption says so. A shorter building may stand in front of a taller one from about the same years by a quarter of its width.
- A label never sits on another building; it rises above everything under it, or is left out.
- When 3 px a building will not fit, only the tallest are drawn and the line above says how many. One year can hold at most a quarter as many items as the drawing is wide in pixels (about 80 on a phone); beyond that the element says so in place of the drawing, throws, and draws again once it is wider.
- The year axis runs from the first year to the last, the same range as the slider, including a `data-start` or a removal outside the build years.
- A name too long for the drawing is shortened there; the readout and table have it in full.
- Under 640 px windows and hatching are left out. Under 200 px a simpler drawing shows at most six buildings, the tallest of each form first, as bare silhouettes at their true heights.

## Accessibility and motion

The table is the text twin. The line above the drawing reads, for example, "By 1974: 19 buildings standing, 1 removed; tallest Willis Tower, 442 m". The buildings are one tab stop: left and right move by date, Home and End jump, and each reads its name, year, size and rank. The year is a native range; Play steps a year at a time and stops at the last. A new building shows its outline at once and fills from the ground. Under reduced motion and in a theme with no motion there is no play button and no rise.

## Sources

- Setbacks: 3 up for each 1 back, towers on a quarter of the lot, a street wall of 1.5 times the street ([1916 New York resolution](https://biotech.law.lsu.edu/cphl/history/laws/1916NYCode_clean.pdf)). The street is taken as 30 m.
- Taper to 0.67 of the base: from floor areas of 875 North Michigan quoted by [PBS](https://www.pbs.org/wgbh/buildingbig/wonder/structure/john_hancock.html), read in a search result only.

Design values, with no source: the eras (block to 1915, setback to 1949, slab to 1979, crown to 1999, taper after); widths from height over front (2.5, 3.5, 6, 5.5, 6.5), their limits in metres (16 to 34, 20 to 50, 20 to 44, 24 to 50, 22 to 55) and the seeded narrowing of slabs; steps 12 m high and 4 m in; the 45 m below which a form is only its base and roof; storeys of 4 m and 3.8 m; crowns of 0.12 of the height and every crown's proportions; cornice, piloti (7.6 m), plant floor (4 m), bay, window and hatching spacing; the slab tops; the sloped cut and tapered tubes of the last era; the silhouettes of the small drawing.
