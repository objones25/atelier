# Museum, library and archive collections

Researched 2026-12-25. Pages were read through a scraper (text, and screenshots for Rijksmuseum, Europeana, MoMA, Wayback and Are.na), so hover, focus and motion behaviour on those sites was not tested. Already proposed elsewhere and not repeated here: `doc-meta`, `filter-index`, `compare-wipe`, `range-filter`, `answer-review`, `release-download`.

Could not use: `collection.cooperhewitt.org/objects/18189625/` redirects to a Smithsonian landing page, `sketchbook.cooperhewitt.org` did not resolve, and one Rijksmuseum object URL returned 404 (a second one loaded). MoMA provenance was not on the scraped object page.

Uses outside museums are marked **Also for** on each piece.

## Proposed new pieces, ranked

### 1. `record` (layouts, plain CSS)
- Does: one page for one thing: identifier, title, a short "tombstone" of key facts, then named groups of fields, rights, permalink and "record updated" date.
- Seen: [Getty, Bacchus and Ariadne](https://www.getty.edu/art/collection/object/103RKV) (object number above the title; summary at top, "Full Artwork Details" below, then "APIs & other identifiers" and "Last updated" with a sentence saying what that date means); [V&A, Strawberry Thief](https://collections.vam.ac.uk/item/O78889/strawberry-thief-furnishing-fabric-morris-william/) ("Object details" two-column table; "About this object record" with created date, record URL, JSON and IIIF downloads); [Smithsonian, Peacock Side Chair](https://www.si.edu/object/peacock-side-chair:chndm_1968-137-1-c) ("Catalogue Status: Research in Progress", record ID).
- Why: the reader gets the answer in five lines and the rest stays scannable. It says how complete and how old the data is.
- Build: `article.record` with a header (`.record__id` in `--font-mono`, `h1`, `dl.record__lead`) and `section`s each holding a `dl` in a two-column grid that stacks under 34rem. A field with no value prints "Not recorded". The label column is `--record-label-width`. No script, no motion. Screen readers get headings and definition lists. Share the `dl` row styles with `answer-review` if that gets built.
- Slop risk: none if rules separate rows. High if each field becomes a card.
- **Also for:** a service, model, dataset, run, customer or package page; a portfolio project page.

### 2. `cite-box` (components)
- Does: shows ready-made citations or attribution lines in a few formats, each with a copy button.
- Seen: [Library of Congress item](https://www.loc.gov/item/2017762891/), "Cite This Item" (Chicago, APA, MLA) with a note that they are generated and may be wrong; [Wikipedia Cite This Page](https://en.wikipedia.org/w/index.php?title=Special:CiteThisPage&page=Catalogue_raisonn%C3%A9&id=1240000000&wpFormIdentifier=titleform) (seven styles plus BibTeX, each pointing at a fixed revision).
- Why: reports, datasets and benchmark results get quoted; a fixed-version link and date keep the quote checkable. The LOC output also shows the trap: its Chicago string reads "1936. March." and repeats the place names, because it concatenates raw catalogue fields.
- Build: `<cite-box>` wrapping author-written `<pre data-format="APA">` blocks, so nothing is generated and nothing can be garbled. Radio group for format, one copy button, "Copied" in `role="status"`. Without script all formats show stacked. No motion.
- Slop risk: low.
- **Also for:** docs ("cite this version"), dataset and model cards, portfolio publications, image credit lines.

### 3. `date-span` (dataviz)
- Does: rows of dated intervals on one axis where "about", "before", "either" and "still running" look different from exact.
- Seen: [British Library archives search](https://searcharchives.bl.uk/?q=map&search_field=all_fields), "Date Range" ("[c 1900]", "c 1924", "1809-1820", "Unspecified"); [V&A](https://collections.vam.ac.uk/item/O78889/strawberry-thief-furnishing-fabric-morris-william/) header ("1883 (designed), 1883-1919 (made)"); [Rijksmuseum](https://www.rijksmuseum.nl/en/collection/object/The-Night-Watch-Militia-Company-of-District-II-under-the-Command-of-Captain-Frans-Banninck-Cocq--3137deb45cd7765f9a76084a16c99544), "Discover more" ("c. 1660 - c. 1662"). Notation: [LOC EDTF specification](https://www.loc.gov/standards/datetime/) (`1984?`, `2004-06~`, `201X`, `1985/..` open end, `1985/` unknown end, `[..1760]` on or before).
- Why: a plain Gantt draws a guess as sharp as a fact. Open end and unknown end mean different things.
- Build: data `[{label, from, to}]` as EDTF strings. Parse only level 0, `?`, `~`, `%`, trailing `X`, `..` and empty; throw on anything else. Exact ends get a square cap, approximate ends a hatched fade over a stated width (`--date-span-fuzz`), open ends an arrow, unknown ends a broken bar. Each row also prints the words ("about 1700 to 1744"), and `viz` `table` gives the data twin. Arrow keys move between rows. No motion.
- Slop risk: low. Do not draw it as a dotted vertical rail with dots.
- **Also for:** roadmaps with soft dates, incident reconstruction, employment history on a portfolio, data coverage.

### 4. `history-chain` (components)
- Does: who held something from when to when, how it passed on, and where the record has gaps.
- Seen: [Getty](https://www.getty.edu/art/collection/object/103RKV), "History of this Artwork", provenance ("by 1967 - 1983 David Peel (London) sold to Daniel Katz, 1983"), and "Previous Attribution" in the details.
- Why: each row carries the transfer method, so "why is it ours now" is answered. "by 1967" says the start is only a latest bound.
- Build: plain CSS on an `ol`; each `li` has `time`, holder and "how". `.history-chain__gap` is a written row ("No record 2024 to 2025") with a dashed rule. Superseded values use `<s>` plus the word "was". No script or motion.
- Slop risk: medium if it grows timeline dots and icons. Keep it a ruled list.
- **Also for:** service ownership, dataset lineage, incident custody, model versions.

### 5. `zoom-view` (components)
- Does: pan and zoom one large image (map, diagram, screenshot) with buttons, keys, wheel and drag.
- Seen: [Europeana item](https://www.europeana.eu/en/item/91609/SMVK_VKM_fotografi_113695), viewer toolbar (rotate, zoom in, reset, zoom out, full screen, "1/2" thumbnail rail); [OpenSeadragon keyboard example](https://openseadragon.github.io/examples/ui-keyboard-navigation/) (arrows pan, `+`/`-` zoom, `0` home). Requirement: [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) needs a non-drag way to pan, and names up/down/left/right buttons on a map as the example.
- Why: reports are full of images too dense for their column.
- Build: `<zoom-view>` around an `img` with real `alt`; CSS `transform` from `--zoom-view-scale`, `-x`, `-y`. Visible zoom, reset and four pan buttons; a percentage readout; keys only while focused; wheel zooms only with Ctrl or after focus, so page scroll is not trapped. Cap scale at twice natural size. Optional `data-detail` list of named regions gives buttons that jump there, which is also the text route for people who cannot see the image. Reduced motion: jumps without easing. No tile pyramid, and say so in the README.
- Slop risk: low. It needs two realistic uses (a dense diagram and a scanned map).
- **Also for:** docs diagrams, dashboard flame graphs saved as images, portfolio work.

### 6. `rights-tag` (components, plain CSS)
- Does: a text tag saying what may be done with this item, plus one sentence and a link.
- Seen: [Europeana item](https://www.europeana.eu/en/item/91609/SMVK_VKM_fotografi_113695) (licence chip above the title); [Smithsonian object](https://www.si.edu/object/peacock-side-chair:chndm_1968-137-1-c) (a plain sentence, "You can copy, modify, and distribute this work", and separate lines for media rights and metadata usage); [RightsStatements.org](https://rightsstatements.org/page/1.0/) (three groups: in copyright, no copyright, unclear).
- Why: the sentence answers "can I use this?", which is also the facet label Europeana uses. Worth noting: that Europeana item shows CC BY-NC-ND on the chip while its metadata lists CC0, so data and media need separately labelled tags.
- Build: `.rights-tag[data-state="open|limited|closed|unknown"]`: a glyph per state, the short name in words, the sentence beside it. Never colour alone. Do not copy the Creative Commons icons.
- Slop risk: low; a row of decorative badges would be slop.
- **Also for:** data classification (public, internal, restricted), package licences, asset reuse on a portfolio.

### 7. `wall-label` (type, plain CSS)
- Does: a fixed hierarchy for captioning a piece of work: title, date, maker, one short paragraph, medium, identifier.
- Seen: [V&A gallery text guide](http://media.vam.ac.uk/media/documents/gallery_text_writing_guide_updated.pdf), section one "After" label and section two (50 to 60 words per object label, first sentence under 16 words); [Getty interpretive guide](https://www.getty.edu/education/museum_educators/downloads/aaim_completeguide.pdf), object labels (field order; title 24 pt semibold, dates and body 18 pt, media 14 pt, accession number 8 pt).
- Why: it is a tested order for "what is this" in under 30 seconds, the reading time the V&A guide designs for.
- Build: `figure` plus `figcaption.wall-label` with `__title`, `__date`, `__maker`, `__text`, `__facts`, `__id`; the sizes map to `--text-l`, `--text-s`, `--text-xs`. `max-width: 34ch`. A `--wall-label-side` variant puts it beside the figure when there is room. No script or motion.
- Slop risk: low. It becomes pastiche if used on things nobody made.
- **Also for:** portfolio work, screenshot captions, gallery pages, the atelier gallery itself.

### 8. `palette-strip` (dataviz)
- Does: the main colours of an image as a bar sized by share, each with a name and a percentage.
- Seen: [Cooper Hewitt Labs, "All your color are belong to Giv"](https://labs.cooperhewitt.org/2013/giv-do/) (up to five colours per object, snapped to 121 CSS3 colours, shown on the object page and used to browse; 2013 post); the [Europeana search](https://www.europeana.eu/en/search?query=map&view=grid) has a "Colour" filter (behind "additional filters" in the current screenshot).
- Why: it lets a person find things by look, and checks that a theme or image set holds together.
- Build: draw to a small canvas, cluster into at most five buckets with a bounded loop, output a `ul` of swatches with name and share, each optionally a button that filters. Cross-origin images throw with a clear message. No motion.
- Slop risk: medium: purely decorative swatches. Ship it only with the filtering use in the demo.
- **Also for:** design portfolios, asset libraries.

### 9. `related-shelf` (components)
- Does: related items grouped under the reason they are related.
- Seen: [Met, object 436532](https://www.metmuseum.org/art/collection/search/436532), "More Artwork" tabs (Visually similar, Curator's picks, By Vincent van Gogh, In the same gallery, In the same medium, From the same time and place).
- Why: "related" with no reason is noise; a named reason lets the reader pick.
- Build: `section` per reason with a heading and a `ul` in an `overflow-x` scroller with scroll snap, plus previous and next buttons; no autoplay. Without script every group is a heading and list. Reduced motion: instant scroll.
- Slop risk: medium: a carousel of big image cards. Keep compact rows of title, date, one line.
- **Also for:** docs "see also" by reason, related incidents, more projects.

### 10. `appears-in` (components)
- Does: the collections that contain this item, each with its size.
- Seen: [LOC item](https://www.loc.gov/item/2017762891/), "Part of" ("Lot 344 (214)"); [Are.na channel](https://www.are.na/cab/arena-influences), "This channel appears in" (collapsed after a few lines) and a connection count on each block.
- Why: backlinks with counts show whether a parent is a tight set or a huge bucket before you click.
- Build: plain `ul` of links with a tabular count and a `details` for the overflow. No script.
- Slop risk: none.
- **Also for:** "used by" on a component or table, wiki backlinks.

### 11. `block-shelf` (layouts)
- Does: a collection of mixed things (image, quote, link, file) in equal squares with a caption under each, switchable to a table.
- Seen: [Are.na channel](https://www.are.na/cab/arena-influences) (header columns Info, Collaborators, View: Grid or Table; text blocks fade when cut).
- Why: equal cells let unlike items sit together without ranking one over another; the table answers sorting questions.
- Build: one `ul`, `grid-template-columns: repeat(auto-fill, minmax(var(--block-shelf-cell, 12rem), 1fr))`, `aspect-ratio: 1`; `view-switch` sets `data-view="table"`. Order is DOM order. Clipped text carries "more" in words.
- Slop risk: medium. Equal cells only; mixed sizes make it a bento grid, which is out.
- **Also for:** research notes, mood boards, portfolio index, attachment lists.

## Refinements to existing pieces

Checked with headless Chrome screenshots of the demos (paper theme; `filter-bar`, `long-read` and `type-specimen` also in museum). Menus and keyboard behaviour were not exercised.

1. **`filter-bar`: options give no idea how much each would keep.** Options are bare strings and only the total says "4 of 24 shown". Change: show a tabular count after each option, computed with the other facets applied, and mute (do not hide) zeros. Accept counts from the caller so server-side lists work. Better: [LOC item](https://www.loc.gov/item/2017762891/), "Part of" entries with counts (a list, not a filter; the pattern is the count beside the choice).
2. **`calendar-heatmap`: up to three years is one long sideways scroller.** The code draws every week in one SVG and opens on the latest (read in `calendar-heatmap.js`; the demos cover a year or less). Change: above 53 weeks, draw a one-bar-per-week overview strip with year labels, and show one year's grid for the chosen year; the years are buttons. Better: [Wayback Machine calendar](https://web.archive.org/web/20240000000000*/example.com), year histogram above the month grids.
3. **dataviz `viz.table` (the "Data" disclosure): values can be read but not taken away.** Change: add "Copy CSV" and "Download CSV (n rows)" inside the disclosure, once in `viz-core.js`, so every chart gets it. Escape cells starting with `=`, `+`, `-`, `@` when they are text. Better: [V&A](https://collections.vam.ac.uk/item/O78889/strawberry-thief-furnishing-fabric-morris-william/), "Download as: JSON"; [Europeana item](https://www.europeana.eu/en/item/91609/SMVK_VKM_fotografi_113695), download button stating format and size.
4. **`type-specimen`: a variable weight range prints as two numbers.** In the museum theme the faces read "weights 400 700" and "weights 400 900", while the mono face reads "400, 500". `loadedWeights` returns the FontFace range string unchanged. Change: replace the space with an en dash ("400–700"). Source: the [Getty guide](https://www.getty.edu/education/museum_educators/downloads/aaim_completeguide.pdf) specifies en dashes for inclusive ranges (there, dates).
5. **`museum` theme: it has no label hierarchy of its own.** Its header describes "a gallery wall and its object labels", but the demos show only a grey ground and white panels, and `long-read` prose sits straight on the grey. Change: build `wall-label` (piece 7) and use it as this theme's demo case; optionally give `long-read` a `--long-read-sheet` background that museum sets to `--surface`. Better: the label order in the [Getty guide](https://www.getty.edu/education/museum_educators/downloads/aaim_completeguide.pdf).

## Pages opened

Smithsonian: [Cooper Hewitt redirect](https://www.si.edu/collections/cooper-hewitt), [Open Access](https://www.si.edu/openaccess), [object](https://www.si.edu/object/peacock-side-chair:chndm_1968-137-1-c). [Cooper Hewitt Labs](https://labs.cooperhewitt.org/2013/giv-do/). Rijksmuseum object. Met [object](https://www.metmuseum.org/art/collection/search/436532) and [chronology index](https://www.metmuseum.org/toah/chronology/) (a list of links, nothing used). [Wellcome work](https://wellcomecollection.org/works/mm9ry5ku). LOC [item](https://www.loc.gov/item/2017762891/), [EDTF](https://www.loc.gov/standards/datetime/). V&A object and text guide. Getty object and guide. MoMA [work](https://www.moma.org/collection/works/79802) and [collection](https://www.moma.org/collection/) (type and year "from through" selects, which `range-filter` covers). British Library archives. Europeana search and item. Internet Archive [item](https://archive.org/details/alicesadventures19033gut) and Wayback. Are.na. [OpenSeadragon](https://openseadragon.github.io/) and [Mirador](https://projectmirador.org/). WCAG 2.5.7. RightsStatements.org. [CC chooser](https://creativecommons.org/chooser/). Wikipedia cite page.
