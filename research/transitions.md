# Transitions between views

Researched 2026-12-27. Question: which transitions between views and states are memorable and also show the reader where things went?

Scope: page to page, list to detail, section to section, open and close, filter and sort, loading to loaded, theme change. Entrances, hovers and ambient loops are out.

How it was done: each transition was triggered in headless Chromium at 1280x800 and saved as a strip of timestamped frames, kept outside the repo under the id in the table. "json" means the browser reported the duration; "frames" means it was read off frame times on a busy machine and is rough. Judgments of common and rare come from this sample.

## What the kit lacks

| Job | Today |
|---|---|
| List to detail | `view-morph`, `page-morph`. Neither leaves anything of the list behind |
| Filter | `rank-shift` and `view-morph` move what stays. Nothing shows what was removed |
| Next and previous in a set | Nothing shows direction or position |
| Section to section | Nothing |
| Table to chart | Nothing |
| Loading to loaded | `load-handoff`, for tiles and cards; its README advises against lists and tables |
| Open and close in place | Nothing in the motion kit |
| Theme | `theme-wipe` |

## What the sample shows

**The useful ones leave something behind.** tiger.exposed keeps the whole index beside the project. andrewtrousdale.com keeps the path to the chosen node. rauno.me cuts the page and moves only a small map. A reader who missed the motion can still see where they are, and so can one who has motion turned off. Curtains, scrambles and circular reveals leave nothing.

**Ideas that are now common:** a card or thumbnail growing into the page, a circular theme reveal, an overlay that covers the swap, fade through blank, tiles flying to new places after a filter, text scramble.

**Ideas that were rare here:** siblings squeezed into a seam (sunburst), a map pruned to your path, an index that scrolls to your choice, a header that grows into the page, a single word carried across an empty page, figures or tokens that travel to a new layout.

**Reduced motion is mostly ignored.** Only a few recordings honoured it, among them antfu.me, the arene theme toggle and the HTTP 203 playlist.

**Second clicks are often dropped.** Most view-transition pages ignored a click made during the move. Several script-driven ones turned round from where they were.

**Evidence that motion helps is real but narrow.** In [Heer and Robertson 2007](https://idl.cs.washington.edu/files/2007-AnimatedTransitions-InfoVis.pdf), 24 people tracked objects through chart changes with significantly less error when the change was animated over 1.25 s than when it was instant. Those were charts, not page navigation, so using it for the other ideas is inference.

**Browser support.** Cross-document view transitions became Baseline on 2026-12-08 with Firefox 162 ([web status](https://api.webstatus.dev/v1/features/cross-document-view-transitions), [Firefox 162 notes](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/162)).

## Proposed pieces, ranked

Proposals 1 to 4 were tried as rough prototypes, each beside a baseline; the prototypes are not kept in the repo. Under reduced motion all of them change at once and keep the part that stays behind.

**Result of the A/B round, 2026-12-27.** The owner preferred 2, 3 and 4 to their baselines and the baseline to 1. The rule set beforehand also asked for a sentence on what each one showed; the answer was that they looked nicer, so by that rule the round failed. The owner then dropped that half of the rule, and 2, 3 and 4 were built as `index-ruler`, `figure-walk` and `map-trail`. The evidence is weak: one person, and the shuffle put the new version on side A in all four pairs, which also opened first. Balance the sides next time.

### 1. row-seam (motion): filter
- **This shows the user that** rows were removed, how many, and from where.
- **Does:** a filtered-out row closes down to its own bottom rule. A run of them becomes a stack of rules between the rows that stayed, one rule per hidden row, with "4 hidden". Pressing the stack opens those rows in place.
- **Sources:** the closing seam in the [zoomable sunburst](https://observablehq.com/@d3/zoomable-sunburst); the size of what is left on [Histography](https://histography.io/); guide cards that keep their place in a [card catalogue](https://www.gutenberg.org/files/55887/55887-h/55887-h.htm).
- **Differs from:** `rank-shift`, which moves rows that all remain, and `filter-bar`, which is the control and says nothing in the list.
- **Build:** CSS transitions on row height, so a second click turns round by itself. Closed rows are `inert`; the stack is a button with `aria-expanded`.
- **Annoying when:** hundreds of rows are hidden between two matches, or the reader only wants the matches. Needs a cap on rules and a way to drop the seams.

### 2. index-ruler (motion or layouts): list to detail, next and previous
- **This shows the user that** they are at the sixth of fourteen, and what sits on each side.
- **Does:** open a row and the list closes up beside the article: each row's rule shortens to a tick, and the chosen name grows into the heading. The ticks are the same links in the same order. Next and previous move the mark and bring the page in from that side.
- **Sources:** the index that stays on [tiger.exposed](https://tiger.exposed/), the ruler on [rauno.me](https://rauno.me/), the name carried alone on [joffreyspitzer.com](https://joffreyspitzer.com/), the position box on [aristidebenoist.com](https://aristidebenoist.com/).
- **Differs from:** `page-morph` and `view-morph`, which carry the title and drop the list; `tick-ruler`, which picks a value on a scale.
- **Build:** measure, change the layout, animate from the old place with the Web Animations API. The place is read mid-flight, so Back during the move does not jump.
- **Annoying when:** the list is over about 30 rows or has no meaningful order. Ticks need names on hover and focus.

### 3. figure-walk (motion or dataviz): table to chart
- **This shows the user that** this mark is that number.
- **Does:** each figure slides along its own row from its column to its place on the scale and stays there as the label. Then the dots and the line between them are drawn. Rows never move vertically.
- **Sources:** the ruled grid that becomes a building in the [North by Northwest titles](https://www.artofthetitle.com/title/north-by-northwest/); tokens travelling in [Shiki Magic Move](https://shiki-magic-move.netlify.app/); Heer and Robertson above.
- **Differs from:** `slope-chart` and `interval-plot`, which are finished charts with no table to come from.
- **Build:** one CSS transition on `translate`, one stage after it for the marks. The table's roles and text stay in the page, so it is its own text twin.
- **Annoying when:** people switch often; two figures in one row also pass through each other when the value fell.

### 4. map-trail (motion or layouts): section to section
- **This shows the user that** the breadcrumb is the path they just took through the map.
- **Does:** the open site map closes onto the two words that were chosen, section and page, which slide together into the breadcrumb. Opening the map sends them back to their columns.
- **Sources:** the graph pruned to a path on [andrewtrousdale.com](https://andrewtrousdale.com/); the header that becomes the page on [othermeans.us](https://othermeans.us/).
- **Differs from:** `column-nav`, which never closes, and `nav-sheet`, a modal menu that leaves no path.
- **Build:** as 2, plus an inert copy of the closing map that fades.
- **Annoying when:** the site has more than about twenty pages, or people arrive by deep link and never see the map.

### 5. turn-up (motion): open in place
- **This shows the user that** the detail came out of this row and will go back into it.
- **Does:** a row opens above and below while its own line stays exactly where it was; closing is the reverse.
- **Source:** [turn-up books](https://blogs.bodleian.ox.ac.uk/theconveyor/harlequinades/), where flaps change the picture around a fixed middle.
- **Differs from:** a plain `details`, which pushes everything down and can move the row being read.
- **Build:** height transitions with the scroll position corrected so the row holds still.
- **Annoying when:** rows above shift upward out of view. No paper shadows or hinges.

### 6. ruled-in (motion): loading a table
- **This shows the user that** the frame they were looking at is the table that has now arrived.
- **Does:** rules and headings are drawn first at their final places; values then print into the cells and no line moves.
- **Source:** the North by Northwest titles; the rows ruling themselves in on [arnaudrocca.fr](https://arnaudrocca.fr/).
- **Differs from:** `load-handoff`, for tiles and cards; `ghost-tile`, a skeleton for one tile.
- **Build:** fixed row height and count, or it breaks its promise.
- **Annoying when:** data arrives in under about 200 ms (untested figure). Never hold data back to finish drawing.

### 7. sheet-key (layouts): page to neighbouring page
- **This shows the user where** this page sits and what is on each side.
- **Does:** a small drawn key of the pages around this one, as in a map margin. Moving to a neighbour moves the mark, and the page comes in from that side.
- **Source:** the adjoining-sheets diagram on [USGS topographic maps](https://ask.ifas.ufl.edu/publication/FR432).
- **Differs from:** `strip-map` and `line-diagram`, which draw a route as the content.
- **Build:** links in a grid, cross-document view transitions with types for direction.
- **Annoying when:** the pages have no real layout. A made-up map misleads.

### 8. bar-to-page (motion): open a section from the header
- **This shows the user that** the section lies over the page they were on.
- **Does:** the header grows downward to hold the section, with the page still visible at the edges.
- **Source:** [othermeans.us](https://othermeans.us/).
- **Differs from:** `nav-sheet`, which holds links, and `sheet-drawer`, which enters from an edge.
- **Build:** `clip-path` on a sheet below the bar.
- **Annoying when:** the section is long enough to deserve its own page.

## Refinements to existing pieces

- **view-morph, used for filtering:** in the prototype baseline, rows on their way out are still visible while kept rows slide across them, so text overlaps for about 300 ms (frames). Letting the leavers fade first would fix it. The [Chrome trail demo](https://view-transitions.chrome.dev/off-the-beaten-path/mpa/) does this: others fade for 350 ms, then the chosen card moves (json).
- **view-morph, card to detail:** the outgoing list and incoming article also overlap in the baseline. Same change.

## Transitions studied

| Id | URL | Do | What stays, and how | Time | Here |
|---|---|---|---|---|---|
| `pf-rocca-next` | https://arnaudrocca.fr/ | click a progress bar | header; title changes letter by letter as the film floods in | about 1.5 s, frames | mixed |
| `pf-rocca-index` | https://arnaudrocca.fr/ | "INDEX" | header; a list rules itself in | about 3 s, frames | common |
| `pf-spitzer-gridlist` | https://joffreyspitzer.com/ | "Grid" | the same thumbnails walk to new places | about 0.45 s, frames | common |
| `pf-spitzer-project` | https://joffreyspitzer.com/ | a project image | one name, alone, becomes the title | about 1.65 s, frames | rare |
| `pf-vitasovic-project` | https://stefanvitasovic.dev/projects | a project name | nav; rows break into loading words | about 1.8 s, frames | unusual |
| `pf-dennis-curve` | https://dennissnellenberg.com/ | "About" | nothing; a curtain names the destination | about 1.7 s, frames | common |
| `pf-aristide-about` | https://aristidebenoist.com/ | "ABOUT" | corner text; headline built from slats | about 1.4 s, frames | rare |
| `pf-aristide-project` | https://aristidebenoist.com/ | a gallery strip | the image, and a ruler that marks its place | about 1.2 s, frames | rare |
| `pf-antfu-theme` | https://antfu.me/ | sun icon | everything; old theme shrinks into the switch | 400 ms, json | common |
| `pf-rauno-minimap` | https://rauno.me/ | a tick group (by script) | the ruler, which moves while the page cuts | about 0.55 s, frames | rare |
| `pf-locomotive-work` | https://locomotive.ca/en | "Work" | header; text scrambles, cuts, unscrambles | about 0.45 s, frames | mixed |
| `pf-exoape-contact` | https://exoape.com/ | "Contact" | nav dot; new page slides over, tilted | about 0.55 s, frames | common |
| `ui-video-carry` | https://view-transitions.chrome.dev/video/mpa/ | "Make it bigger" | the playing video, across a page load | 250 ms, json | rare |
| `ui-trail-detail` | https://view-transitions.chrome.dev/off-the-beaten-path/mpa/ | a trail card | photo and title, in three beats | about 1.26 s, json | common |
| `ui-album-reorder` | https://view-transitions.chrome.dev/sortable/v-t-group/ | "REORDER" | rows, clipped by their frame | 1 s, json | uncommon |
| `ui-sunburst-zoom` | https://observablehq.com/@d3/zoomable-sunburst | a wedge | the branch; siblings close into a seam | about 0.75 s, frames | uncommon |
| `ui-tree-branch` | https://observablehq.com/@d3/collapsible-tree | a node | the tree; children come out of the parent | about 250 ms, frames | common in trees |
| `ui-grid-filter` | https://isotope.metafizzy.co/filtering.html | "metal" | matching tiles fly, others shrink in place | 600 ms, json | common |
| `ui-code-morph` | https://shiki-magic-move.netlify.app/ | "Toggle Examples" | shared tokens travel | about 1.3 s, json | uncommon |
| `ui-theme-heart` | https://www.arene.style/studio | heart, then the card | everything; new theme opens from the click | 700 ms, json | shape is rare |
| `ui-history-filter` | https://histography.io/ | "WARS" | time axis and matching dots; the rest scatter | about 1.6 s, frames | rare |
| `ui-nav-morph` | https://stripe.com/ | hover two menus | one panel changes size and content | 300 ms height, json | common |
| `ed-gpu-index` | https://page-transitions-with-webgpu-vanilla-js.crnacura.workers.dev/ | "Index" | the same photos regroup | about 0.55 s, frames | uncommon |
| `ed-gpu-detail` | https://page-transitions-with-webgpu-vanilla-js.crnacura.workers.dev/ | middle photo | the photo; the others leave | about 0.7 s, frames | common |
| `ed-interlude-typewriter` | https://interlude.crnacura.workers.dev/ | "typewriter" | nothing; an overlay types and erases | about 2.7 s, frames | common structure |
| `ed-records-album` | https://astro-records.pages.dev/ | an album | the sleeve, then a disc slides out | 250 ms, then 600 ms, json | rare second part |
| `ed-http203-video` | https://http203-playlist.netlify.app/ | a thumbnail | the thumbnail becomes the player | 300 ms, json | common |
| `ed-playlist` | https://live-transitions.pages.dev/ | a card | each part of the card moves on its own | 250 ms, json | common |
| `ed-lusion-project` | https://lusion.co/projects | first tile | the tile fills the screen, then dark | about 2.7 s, frames | common |
| `ed-a24-film` | https://a24films.com/films | "Backrooms" | logo; the rest clears and returns | not steady | common |
| `ed-om-nav` | https://othermeans.us/ | "Information" | the header, which grows into the page | about 0.4 s, frames | uncommon |
| `ed-om-menu` | https://othermeans.us/ | "Other Means" | the bar; its sentence becomes the menu | 350 ms, json | uncommon |
| `ed-tiger-project` | https://tiger.exposed/ | "Earth" | the whole index, scrolled to the choice | about 0.6 s, frames | rare |
| `ed-trousdale-node` | https://andrewtrousdale.com/ | "more information" | the path to the node | 800 ms panel, json | rare |
| `ed-tt-slab` | https://www.typotheque.com/fonts | "Slab" | old results dim until new ones arrive | 200 ms, json | common |

## Pages opened

The 26 sites above, and the sources linked in the proposals. No page text tried to give instructions.

Failed: neal.fun/size-of-space (403), the Codrops RepeatingImageTransition demo (403), cydstumpel.nl inner page (403), the.pudding.cool (did not resolve), olgaprudka.com (TLS error), oliverdupuy.com list view (no frames).

Opened with no transition worth recording: studiodumbar.com, jhey.dev sort, lynnandtonic.com mode toggle, klim.co.nz, paco.me/writing, an Our World in Data line to bar switch (all cuts or near cuts); toggles.dev (duplicate of the theme reveal); obys.agency (only the intro was captured).

Off the web, everything was read or seen as stills; no video was watched. No game menu source could be opened.
