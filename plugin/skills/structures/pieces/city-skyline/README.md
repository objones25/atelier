# City skyline

A skyline whose light, ground shadows and lit windows follow a date, hour and latitude. Use it as a header that tells the local time of a place, or to compare a few buildings' shadows. The sampled city is not a real one, and the windows are a model, not a reading.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js`, `${CLAUDE_SKILL_DIR}/pieces/city-skyline/city-skyline.js` and `city-skyline.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="city-skyline.css">
<city-skyline clock lat="41.88" lon="-87.63" utc-offset="-6" label="Chicago"></city-skyline>
<script src="facade.js"></script>
<script src="city-skyline.js"></script>
```

## Knobs

- `time` (HH:MM), `date` (YYYY-MM-DD), `lat` (default 41.88). Without `lon` and `utc-offset` the time is local solar time; with both it is clock time. `utc-offset` does not follow daylight saving by itself.
- `clock`: follow the time now, redrawn once a minute. `play`: one hour every 10 seconds for one day, with a pause button.
- `seed`, `label`. Offices are glazed as curtain wall or in bands, homes with punched windows or bands. In the sampled city the low street in front is drawn at twice the towers' scale, as the nearer thing; your own `<li>` buildings share one scale.
- `<ul><li data-height="62" data-kind="office">Name</li></ul>`: your buildings, height in metres, `home` or `office`.
- `--city-skyline-ink`, `--city-skyline-paper`, `--city-skyline-accent`.
- `citySkyline.sun(dayOfYear, solarHour, lat)`, `.shadowRatio(elevation)`, `.offShare(hour)`, `.lit(window, when)`, `.sampleHeight(band, u)`, `.city({ seed })`, `.describe(state)`.

## Accessibility and motion

As the sun goes down the sky is washed with the theme's darkest colour (its ink, or a dark theme's page), so the lit windows carry the picture. A sentence beside the hour control reads "Tuesday 22:00, sun 18 degrees below the horizon, about a third of windows lit". The drawing is one tab stop: arrow keys move between buildings, left to right, and each gives its height, floors and share of windows lit. Under reduced motion and in brutalist a `play` skyline is a still: at `time`, or at dusk if there is none. Playing pauses offscreen and on hidden tabs.

## Source

- Sun: [NOAA solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Shadow length is height over tan(elevation), drawn at most 4 times the height and foreshortened.
- Windows going out: estimated by eye from figure 8 of [Dobler et al.](https://arxiv.org/pdf/1909.05940), one night in New York. Coming on needs someone at home and dusk, after [Richardson et al.](https://repository.lboro.ac.uk/articles/journal_contribution/Domestic_lighting_a_high-resolution_energy_demand_model/9567218); 45% occupancy, 5% never off, the dusk thresholds, the early risers and the office hours are design values.
- Heights: [NYC building footprints](https://data.cityofnewyork.us/resource/5zhs-2jue.json) quantiles for low-rise, [Chicago's tallest buildings](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Chicago) for towers.
