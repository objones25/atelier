# Skylines that grow over time: form and data study for `skyline-years`

Researched 2026-12-28. Question: how should the `structures` kit draw a skyline in which each building is one dated item (`{name, date, size}`) and its drawn height is the size, so a reader can scrub through the years and see what was added when, and how big it was?

This replaces the usual list of proposals: one piece, studied in depth. Numbers are tagged **[S]** sourced (link), **[C]** computed from sourced numbers, **[E]** estimated by eye from a named drawing or photo, **[D]** design (my choice, no source).

## What `city-skyline` cannot draw

From the demo (nocturne, 1440) and `city-skyline.js`:

- No dates. Your `<li>` buildings are spaced evenly in list order at equal width (`0.76 / n`), so nothing says when one was added, and the scrubber is the hour of one day.
- Drawn height is not the value. Crowns sit above `data-height`: a spire adds about 0.9 of the top width, a step crown 9 px, a slant 0.5 of the width.
- Form ignores age. Setbacks and crowns are random (setbacks only over 90 m), so a 1890 block can get a slant roof.
- No removal or replacement, and no ground trace.
- It is a canvas with one slider role for the drawing; buildings are not separate focusable elements.

Reuse from [`facade.js`](../plugin/skills/structures/assets/facade.js): `random`, `hatch`, `split`, `glazing`. Draw the new piece in SVG.

## What makes one skyline differ from another

Three photographs, looked at full width:

| | [Chicago from the south lakefront](https://en.wikipedia.org/wiki/File:Chicago_Skyline_Sunrise_March_15_2026_-_02.jpg) | [Hong Kong Island from Kowloon](https://commons.wikimedia.org/wiki/File:HK_wyspa_panorama_z_brzegu_1.jpg) | [City of London from Waterloo Bridge](https://commons.wikimedia.org/wiki/File:City_of_London_skyline_viewed_from_Waterloo_Bridge.jpg) |
|---|---|---|---|
| Foreground | flat water, a lit park edge | wide flat water | river, trees, a bridge |
| Behind | bare sky | a mountain ridge higher than most towers | bare sky |
| Heights **[E]** | ragged; a few towers about twice their neighbours, one tallest near an end | an even, dense wall with one spike | low old fabric, then one tight cluster |
| Spacing **[E]** | continuous, denser in two places | continuous, no gaps | clumps with sky between; the cathedral dome stands alone |
| Crowns **[E]** | mostly flat; twin antennae, a diamond slant, a few points | flat or small points, one tapered top | very unlike each other: wedge, flaring curved top, blade, dome |

Numbers for the same cities:

- Chicago, 134 buildings over 150 m: median 175, p90 251, max 442 m **[C]** (from [the list](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Chicago), as computed in [structures.md](structures.md)).
- Hong Kong, 157 parsed rows from 178.8 m up: median 196, p90 236, max 484 m **[C]** ([list](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Hong_Kong)). Half of those rows are within 17 m of the list's 178.8 m cut-off: the wall.
- London, 146 parsed rows from 100 m up: median 128, p90 199, max 310 m **[C]** ([list](https://en.wikipedia.org/wiki/List_of_tallest_buildings_and_structures_in_London); it includes structures).

For a data-driven skyline the heights and order are fixed by the data, so identity can only come from: the foreground line (water rules or a street), an optional ridge behind, crown variety, and the gaps. **[D]** Offer `ground="street|water"`. Do not add a mountain: it competes with the values.

## Forms by era

### Sourced facts to draw from

- **Masonry block.** Monadnock, Chicago, 66 m: load-bearing walls 1.8 m thick at the base and 0.46 m at the top, a north half that flares gently at base and top, continuous oriel bays; lot 21 x 61 m **[S]** ([article](https://en.wikipedia.org/wiki/Monadnock_Building)).
- **Early frame.** Reliance, Chicago, per [HABS IL-1029 data pages](https://tile.loc.gov/storage-services/master/pnp/habshaer/il/il0000/il0041/data/il0041data.pdf): plan 17.0 x 25.9 m, 15 storeys, 61 m, so 4.06 m a storey **[S/C]**; perimeter columns 12-13 ft (3.7-4.0 m) on centre; projecting bays 23.5 ft (7.2 m) and 26 ft (7.9 m) wide, standing out about 3 ft; "Chicago windows" (one wide fixed pane, a narrow sash each side); flat roof; a cornice (since removed) slightly deeper than the bays **[S]**.
- **1916 New York setback** ([resolution text](https://biotech.law.lsu.edu/cphl/history/laws/1916NYCode_clean.pdf), sections 8 and 9) **[S]**: the street wall may rise 1, 1.25, 1.5, 2 or 2.5 times the street width (width counted between 50 and 100 ft). Above that, each 1 ft set back from the street line buys 2, 2.5, 3, 4 or 5 ft more height, respectively. Bulkheads and dormers may break the limit on up to 60% of the frontage. Over any level where the building covers no more than 25% of the lot, the tower may rise to any height. This is a New York rule; I did not check what governed Chicago's towers of those years.
- **1961 slab and plaza.** The allowed sheer tower grew from 25% to 40% of the lot, with floor-area bonuses for plazas **[S]** ([Skyscraper Museum](https://old.skyscraper.org/EXHIBITIONS/DOWNTOWN_NEW_YORK/CONTENT/dny_law21.htm)). UN Secretariat: plan 22 x 87 m, roof 154 m, 39 floors **[S]** ([article](https://en.wikipedia.org/wiki/United_Nations_Secretariat_Building)). Seagram: curtain wall of bronze mullions and spandrels, set back behind a plaza, no setbacks in the shaft **[S]** ([article](https://en.wikipedia.org/wiki/Seagram_Building)).
- **Postmodern crowns** **[S]**: [550 Madison](https://en.wikipedia.org/wiki/550_Madison_Avenue), a broken pediment with a circular opening; [900 North Michigan](https://en.wikipedia.org/wiki/900_North_Michigan), four lit lanterns; [Two Prudential Plaza](https://en.wikipedia.org/wiki/Two_Prudential_Plaza), stacked chevron setbacks, a pyramid turned 45 degrees and a 24 m spire; [311 South Wacker](https://en.wikipedia.org/wiki/311_South_Wacker_Drive), a 32 m crown.
- **Taper, bundle, supertall.** 875 North Michigan narrows from 40,000 to 18,000 sq ft of floor ([PBS](https://www.pbs.org/wgbh/buildingbig/wonder/structure/john_hancock.html), seen in a search result, page not opened), so each side is about 0.67 of the base at the top **[C]**, with exposed X-bracing **[S]** ([article](https://en.wikipedia.org/wiki/John_Hancock_Center)). Willis: nine 23 m square tubes making a 69 m square, seven stopping lower, 442 m **[S]** ([article](https://en.wikipedia.org/wiki/Willis_Tower)). 432 Park: 28 m (93 ft) square for 426 m (1,396 ft), about 1:15; engineers call 1:10 to 1:12 and up "slender" **[S]** ([Skyscraper Museum](https://skyscraper.org/super-slenders/slenderness/)).

Height over front width **[C]**: Reliance 2.4 (long face) to 3.6; Monadnock 1.1 to 3.1; UN 1.8 (broad) or 7.0 (narrow); Board of Trade 3.5 (53 m face, [article](https://en.wikipedia.org/wiki/Chicago_Board_of_Trade_Building)); Willis 6.4; 432 Park 15.

Storeys: 4.06 m (Reliance) and 4.02 m (Willis, 442 / 110) **[C]**; Chicago median over 150 m 3.76 m ([structures.md](structures.md)). CTBUH's estimator is reported to assume 3.9 m for offices and 3.1 m for homes (seen only in a search result quoting a third-party copy; unverified). Use 4 m up to 1950 and 3.8 m after **[D]**.

### Drawing recipes

`H` is drawn height, `W` base width, in metres. Everything, crown included, stays inside `H`. All recipe numbers are **[D]** unless marked.

| form | years | W | body | crown (inside H) | silhouette |
|---|---|---|---|---|---|
| `block` | to 1915 | clamp(H/2.5, 16, 34) | straight; thick 2-storey base; 3 bays, each 0.22 W, projecting 1 m as a second vertical line | flat cornice 2 m high, oversailing 1 m each side | a squat box with a lip |
| `setback` | 1916-1949 | clamp(H/3.5, 20, 50) | full width to min(H, 46) (1.5 x 30 m street **[C]**); then steps 12 m high, each 4 m in from both sides (3 up per 1 in **[S]** ratio) until width is 0.5 W (square tower on 25% of a square lot **[C]**); then shaft | pyramid 0.12 H high, or a 3-step cap | a wedding cake with a spike |
| `slab` | 1950-1979 | clamp(H/4, 18, 55) | one extrusion; 2-storey open piloti base; vertical mullions every 1.5 m | flat, with a 4 m plant floor drawn as louvres | a ruled rectangle |
| `crown` | 1980-1999 | clamp(H/5.5, 24, 50) | shaft with one notch at 0.75 H | by hash: pediment with a round notch; pyramid with 2 chevrons; four lanterns; a drum. 0.12 H high | a hat |
| `taper` | 2000 on | clamp(H/8, 20, 55) | sides converge linearly to 0.67 W at top **[C]**, or 3 stepped tubes of unequal height | sloped cut or open screen, 0.05 H | a needle |

Below 45 m every form is its own base only (no setback, no taper) with the era's roof line. Within a form, a seeded hash picks bay count, window type (`glazing`) and crown, so two neighbours differ. Engraving follows [structures.md](structures.md): one hatched side face, shade under cornices and setbacks, silhouette heavier than detail.

Most data is not about buildings. A release history from 2019 to 2026 mapped by calendar year would be all `taper`. So **[D]**: `era="calendar"` uses the item's year (real buildings); the default `era="span"` maps the data's own first-to-last dates onto 1885-2025, so early items look old. Say which in the caption.

## Demo data: Chicago, 1885 to 2023

29 buildings from English Wikipedia, opened 2026-12-28. Text licence [CC BY-SA 4.0](https://en.wikipedia.org/wiki/Wikipedia:Copyrights): credit and link it in the demo. CTBUH's criteria page showed no terms of use; its data was not copied.

`L` = [the Chicago list](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Chicago); otherwise the linked article's infobox or text.

| name | year | m | basis | source |
|---|---|---|---|---|
| Home Insurance (demolished 1931) | 1885 | 55 | after two added floors | [a](https://en.wikipedia.org/wiki/Home_Insurance_Building) |
| Rookery | 1888 | 55 | roof | [a](https://en.wikipedia.org/wiki/Rookery_Building) |
| Auditorium | 1889 | 73 | tower | [a](https://en.wikipedia.org/wiki/Auditorium_Building) |
| Monadnock | 1893 | 66 | roof | [a](https://en.wikipedia.org/wiki/Monadnock_Building) |
| Reliance | 1895 | 61 | roof (200 ft) | [HABS](https://tile.loc.gov/storage-services/master/pnp/habshaer/il/il0000/il0041/data/il0041data.pdf) |
| Wrigley | 1921 | 134 | spire (roof 130) | [a](https://en.wikipedia.org/wiki/Wrigley_Building) |
| Tribune Tower | 1925 | 141 | roof (mast 151) | [a](https://en.wikipedia.org/wiki/Tribune_Tower) |
| 35 East Wacker | 1927 | 159 | roof | [a](https://en.wikipedia.org/wiki/35_East_Wacker) |
| Carbide & Carbon | 1929 | 153 | roof | [a](https://en.wikipedia.org/wiki/Carbide_%26_Carbon_Building) |
| Merchandise Mart | 1930 | 104 | roof | [a](https://en.wikipedia.org/wiki/Merchandise_Mart) |
| Board of Trade | 1930 | 184 | stated height | L, [a](https://en.wikipedia.org/wiki/Chicago_Board_of_Trade_Building) |
| Field Building (on Home Insurance's site) | 1934 | 163 | roof | [a](https://en.wikipedia.org/wiki/Field_Building_(Chicago)) |
| Inland Steel | 1958 | 101 | roof | [a](https://en.wikipedia.org/wiki/Inland_Steel_Building) |
| Daley Center | 1965 | 198 | architectural | L |
| Lake Point Tower | 1968 | 197 | roof | L |
| Marina City (1964-68) | 1968 | 179 | roof | [a](https://en.wikipedia.org/wiki/Marina_City) |
| 875 North Michigan | 1969 | 344 | architectural (tip 457) | L, [a](https://en.wikipedia.org/wiki/875_North_Michigan_Avenue) |
| Chase Tower | 1969 | 265 | roof | L |
| Aon Center | 1973 | 346 | architectural | L |
| Willis Tower | 1974 | 442 | architectural | L |
| 333 Wacker | 1983 | 149 | roof | [a](https://en.wikipedia.org/wiki/333_Wacker_Drive) |
| One Magnificent Mile | 1983 | 205 | stated height | L |
| 900 North Michigan | 1989 | 266 | stated height | L |
| 311 South Wacker | 1990 | 293 | architectural | L |
| Two Prudential Plaza | 1990 | 303 | architectural | L |
| Aqua | 2009 | 262 | stated height | L |
| Trump Tower | 2009 | 423 | spire | L |
| St. Regis | 2020 | 363 | L says 363, its article 365 | L |
| Salesforce Tower | 2023 | 255 | stated height | L |

Heights are rounded to 1 m. "Roof", "stated height" and "architectural" are the source's own labels and are not one standard; before shipping the demo as fact, check the pre-1950 rows against a second source. The demolished [Morrison Hotel](https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Chicago) (1925-1965, 160 m, from L's demolished table) is a second removal if wanted.

## Data honesty

CTBUH measures three ways from the lowest main entrance ([criteria](https://skyscrapercenter.com/criteria)) **[S]**: architectural top (spires count; antennae, signs and flagpoles do not), highest occupied floor, and tip (anything). It counts a building completed when topped out, clad and at least partly occupiable.

Rules for the piece, all **[D]**:

- **The highest inked point equals the value.** One linear scale from the ground line. Pyramids, spires and lanterns are carved out of `H`, never added. No antennae, cranes, flags or tanks above it. In the demo use architectural height and say so.
- **Width carries nothing.** It comes from the form. Say "height shows size; width is drawing". Readers still see area, so keep widths in the clamps above and never widen a building to hold a label.
- **Overlap:** every building shows its roof and at least half its width. A shorter building may stand in front of a taller one only if it is under 0.75 of its height; otherwise shift sideways by the least amount, and draw a tick on the year axis with a leader to the true year.
- **Two items in one year:** side by side in input order, the taller in the back row. Past 4 in a year, narrow them; past what fits at 3 px each, throw and ask for a wider element.
- **Very small:** draw its true height even if that is 1 px, with a 12 px wide hit and focus target and the value in the label. Never a minimum height, log scale or broken axis.
- **Very large:** the scale follows the largest item of the whole data set and does not rescale while scrubbing. A 100:1 outlier flattens the rest; that is the data.
- **Removed:** optional `removed` date. After it the building becomes a dashed footprint on the ground; its row stays in the table with both years. A replacement is a separate item in front or beside.
- **Bad input** (no name, unparseable date, size not finite or negative, `removed` before `date`) throws. Size 0 draws a footprint.
- **Units:** `unit="m"` draws a metre scale bar. Any other unit: recipes use notional metres `size / max x 400`, and the scale bar shows the author's unit.

## How existing graphics work and fail

- [SkyscraperPage city diagram](https://skyscraperpage.com/diagrams/?cityID=1): common ground line, metre rules, one detailed drawing per building, status by ground-line colour. Ordered by height, 25 per page with horizontal scroll, so there is no time and no whole skyline. Its ["timeline" set](https://skyscraperpage.com/diagrams/?searchID=200&timeline=1) states that ordering is by official height, ignoring antennae; ads covered much of the chart when opened.
- [Ten & Taller, 1874-1900](https://old.skyscraper.org/tenandtaller/chart/): every Manhattan building of ten storeys or more as a bar, grouped by year, coloured by use. Time and height read at once, and boom years show as dense blocks. But bars have no identity or name, years have unequal widths, and use is colour alone.
- [1884 "Principal high buildings" diagram](https://commons.wikimedia.org/wiki/File:Worlds_tallest_buildings,_1884.jpg): monuments nested one behind another to a common base, numbered to a key. Rich to look at; heights of the hidden ones can't be read and the key is a long walk. (Its own file page lists errors.)
- [Skyscraper Museum skyline slider](https://www.skyscraper.org/skyline/slider/): a wipe between two photographs of one view. Change is obvious, but it shows two moments only and names and measures nothing.

So: keep the common ground and scale bar, place by year, name each building on demand, and hide no roofs.

## Recommended layout and motion (all **[D]**)

- **Order:** left to right by date, at true position on a linear year axis, so a quiet decade is an empty lot. `spacing="even"` packs by date order for clustered data, with year labels under each building.
- **Rows:** at most two. Back row ink `--ink-2`, lighter hatch; front row `--ink`. Ground line heaviest. Sky is bare `--surface`. Accent on one building only: the focused one, or the latest built at the scrubbed year.
- **Labels:** the tallest, the latest and the focused. Value in tabular figures at the roof. Scale bar on the left.
- **Scrubber:** a native range from first to last year, step one year, `accent-color` from the theme, with a play button that stops at the end. Items dated after the scrubbed year are absent; later plots are not reserved with ghosts. Starts at the last year, so the static page shows everything.
- **Under construction:** a building appearing during play or a forward scrub shows its final outline dashed at once, and fills with solid linework from the ground up over `--dur-4`. The value is readable from the first frame. No crane above the roof. If the data gives `start`, hold it dashed, hatched to mid-height, between `start` and `date`, labelled "building" (the fill is not a percentage). More than 5 arriving together appear without the rise.
- **Reduced motion and brutalist:** no rise, no autoplay; scrubbing swaps states. Still = last year.
- **Keyboard and focus:** the range, then one tab stop for the buildings; left and right move by date, Home and End jump. Focus shows name, year, value, rank at that year.
- **Text twin:** a real table (name, date, size, removed) that is the source markup, e.g. `<li data-date="1974" data-size="442">Willis Tower</li>`, plus `describe()`: "By 1974: 20 buildings, tallest Willis Tower, 442 m".
- **Forced colours:** strokes `CanvasText`, fills `Canvas`.
- **64 px:** ground line, silhouettes only (no windows, hatching or labels), crowns kept, at least 3 px wide with 1 px gaps. Recognition comes from unequal heights, the stepped, flat, hatted and tapered tops, and one accent building. If more than about 30 items do not fit, show the tallest 30 and say "30 of 214" in the text twin.
- **Caption:** "Height shows size. Width and architecture are drawing; forms follow the date span."

## Weakest numbers

Every width clamp, step size and crown proportion (design); the era boundaries other than 1916 and 1961; 875 North Michigan's taper (search snippet of floor areas); storey heights by use (unverified); the photo readings (by eye, one viewpoint per city); the demo's mixed height bases.

## Pages opened

Rendered in Chrome: the local city-skyline demo; SkyscraperPage (three diagrams); the three skyline photographs and Commons searches; Commons 1884 diagram; Ten & Taller chart; Skyscraper Museum slider; CTBUH criteria; Wikipedia Chicago list.

Read as text (same-origin fetch, WebFetch or PDF text layer): the Wikipedia articles linked above, the Hong Kong and London lists, Wikipedia:Copyrights, HABS IL-1029 data pages, the 1916 resolution, two Skyscraper Museum pages.

Failed or empty: skydb.net/diagrams (404); nyc.gov copy of the 1916 resolution (returned a stub page, LSU copy used); Skyscraper Museum John Hancock page (no dimensions); Wikipedia Reliance article (no dimensions, HABS used). Not opened: HABS measured drawings, SkyscraperPage drawing rules, CTBUH's height calculator. No cookie banner was accepted. No injection attempts seen.
