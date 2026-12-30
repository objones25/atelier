# Street lots

A residential street where each house is one record: the house type is its category, the lot's frontage is a quantity in four bands with the exact value printed under it, and closed blinds, an unlit porch lamp, an empty drive and an open ring on the number plate mean inactive. Use it for up to 40 members, sites or accounts where the question is who is there, what kind they are and who is active. Do not use it to compare quantities: the widest lot is only 1.7 times the narrowest. The detached street holds up to four categories and the attached street two; a third or fifth is an error, as is a key that names a house type or a category twice.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js` and, from `${CLAUDE_SKILL_DIR}/pieces/street-lots/`, `street-lots-house.js` (the house and lot grammar), `street-lots.js` and `street-lots.css`. The page needs `tokens.css` and a theme, and must be UTF-8. Load the scripts in this order.

```html
<link rel="stylesheet" href="street-lots.css">
<street-lots label="Delivery round" bands="10,25,50" unit="boxes">
  <ul>
    <li data-category="Household" data-value="14">R. Okafor</li>
    <li data-category="Café" data-value="31">Linden Café</li>
    <li data-category="School" data-value="8" data-inactive>Hill School</li>
  </ul>
</street-lots>
<script src="facade.js"></script>
<script src="street-lots-house.js"></script>
<script src="street-lots.js"></script>
```

## Knobs

- `bands="a,b,c"` (required): the three values where a lot gets wider. A value equal to a limit takes the wider lot.
- Each `<li>`: the name as text, `data-category`, `data-value` (0 or more), and `data-inactive` if not active.
- `street`: `detached` (default: ranch, bungalow, foursquare, Queen Anne) or `attached` (brick rowhouse, Amsterdam neck-gable house). One street never mixes the two.
- `key="ranch=Household, bungalow=Café"`: which house a category gets. Categories left out take the free types in order of first appearance.
- `label`, `unit`, `seed` (a whole number; the same number draws the same street).
- `--street-lots-ink`, `--street-lots-paper`, `--street-lots-accent`. Set the width on the element or its container. Under 200 px it draws a small three-house sign with no lots.
- `el.describe()`; `el.refresh()` after changing the list.
- Bad data (more than 40 records, a value that is not a number) throws. The element shows the message and your own list in place of the street, `describe()` gives the message, and the next good data draws the street again. With no records, `describe()` says the street has no houses.

## Accessibility and motion

Each lot is a focusable group on one tab stop, named like "Lot 5 of 12: Ada, bakery, 420 orders, inactive, 70 ft lot". Left and right move along the street, up and down between rows, Home and End to the ends of a row. Focus rings the whole lot, drawing and caption, and draws its lot lines in the accent. A real table under "Table of the street" repeats every record, and its caption is `describe()`. State is never colour: it is the blinds, the lamp, the drive, the ring and the word. Nothing moves, so reduced motion shows the same drawing.

## Source

Sizes with a source (each has a test named with its URL):

- Ranch: 38 x 24 ft plan and a 21 ft 4 in garage, [92 Low Cost Ranch Homes](https://archive.org/details/HomePlannnersInc92RanchHomes).
- Bungalow and foursquare: widths, pitches, eaves, porch, windows and doors, the Roanoke pattern books for the [bungalow](https://dallascityhall.com/departments/pnv/PublishingImages/Pages/Guides/Bungalow.pdf) and [foursquare](https://dallascityhall.com/departments/pnv/PublishingImages/Pages/Guides/Foursquare.pdf).
- Queen Anne: proportions scaled down from [HABS IL-1215](https://www.loc.gov/pictures/item/il0905/).
- Street: front yard, strip, walk, paving and the 50 ft lot floor, [FHA Technical Bulletin 5](https://babel.hathitrust.org/cgi/pt?id=umn.31951d03595284l); side yard and setback variation, [Planning Profitable Neighborhoods](https://archive.org/stream/planningprofitab00unitrich/planningprofitab00unitrich_djvu.txt).
- Drive width, [Bloomington MN](https://www.bloomingtonmn.gov/sites/default/files/2021-07/Driveway%20Private%20Handout.pdf); street light height, [Larimer County CO](https://www.larimer.gov/sites/default/files/uploads/2021/ch15_proposed_revisions_6-10-21.pdf).
- Attached street: lot widths anchored on a survey of [Linden Street, Brooklyn](https://data.cityofnewyork.us/resource/64uk-42ks.json); front yard estimated from [landmark report LP-2665](https://s-media.nyc.gov/agencies/lpc/lp/2665.pdf); sidewalk and roadway from the NYC [City Map](https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/DCM_Street_Center_Line/FeatureServer/0/query) and [street centerline](https://data.cityofnewyork.us/resource/inkn-q76z.json) data; rowhouse fractions estimated from the NYC [Rowhouse Styles](https://www.brownstoner.com/wp-content/uploads/2016/04/Rowhouse-Styles-.pdf) drawings; neck gable estimated from [Caspar Philips's Grachtenboek](https://commons.wikimedia.org/wiki/Special:FilePath/Philips,_Jan_Caspar_(1700-1775),_Afb_010097012561.jpg).
- Street trees: 20 ft or more apart, 7 ft from a driveway and 20 ft from a street light (the standards ask 25 ft, or 20 ft for smaller tree species like these), [NYC Parks planting standards](https://www.nycgovparks.org/pagefiles/217/NYCP26245-Tree-Planting-Standards-04__6a63c0684bc8e.pdf).

Design values, with no source: the 60, 70 and 85 ft steps; every storey height outside the foursquare's; ranch roof pitch, overhang, windows and depth; dormer sizes; posts, piers, knee walls, steps and stoop; detached garage, car, tree and lamp sizes; hedge, picket fence and area railing heights; brick course spacing; how many yards have trees; the three tree shapes, the grass tufts and the planting along the back of a lot; lot depth, the 300 m bend and the front-true oblique at half depth.

Trees and planting: street trees stand in the planting strip of the detached street only, and are left out wherever a crown would cover a window, door, lamp, car or number plate. The attached street has trees behind its houses only.
