# Cutaway house

A foursquare house in true isometric with the near walls and most of the roof cut away, drawn in line on a section of earth. Its eight rooms are each one named part of a system, with a status. Use it to answer "which part is affected?" for a system people can picture as places: services, departments, the rooms of a real house. Do not use it for more than eight parts, for parts whose links matter (use a network view), or for numbers.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js`, `${CLAUDE_SKILL_DIR}/pieces/cutaway-house/cutaway-house.js` and `cutaway-house.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="cutaway-house.css">
<cutaway-house label="Orchard Books">
  <ul>
    <li data-room="living">Storefront</li>
    <li data-room="kitchen" data-state="warn" data-note="queue 4 min behind">Order worker</li>
    <li data-room="cellar" data-state="bad" data-note="disk 97% full">Orders database</li>
  </ul>
</cutaway-house>
<script src="facade.js"></script>
<script src="cutaway-house.js"></script>
```

One `<li>` per part. `data-room` is `attic`, `bathroom`, `study`, `bedroom`, `kitchen`, `dining`, `living` or `cellar`; a record without it takes the next free room in that order. `data-state` is `ok` (the default), `off` (bare floorboards, no furniture), `warn` (striped floor, a blind half down) or `bad` (cross-hatched floor inside a heavy frame). The words are the same as in `slab-block`. A warn or bad room's number and window mark share one plate. A room with no record is bare with a dashed outline and reads "No record". More than eight records, a blank name, an unknown room or state, or two records for one room raise an error, and the element shows the message in place of the drawing. Any `<ul>` that is a direct child is read, whatever its class. Changes to the list redraw the house, and focus stays on the same record.

## Knobs

- `label`, `seed` (grass, earth stipple, shingles, books).
- `--cutaway-house-ink`, `--cutaway-house-paper`, `--cutaway-house-accent` (the chosen room only).
- `el.select(room)`, `el.clear()`, `el.describe()`.

A line joins a room to its label only while that room is hovered, focused or selected. Beside the drawing, labels with long notes are spaced further apart, and the element grows if they need the room. Under 640 px wide the labels go below the drawing, paired by number. Under 200 px the drawing becomes a plain flat section of the house with no labels.

## Accessibility and motion

The labels are a list of buttons with `aria-pressed`, one per room; choosing one, or clicking its room, lifts every floor above it by one storey, and choosing it again or pressing Escape lowers them. The drawing is hidden from screen readers; `describe()` gives the count and each affected part, and names it on the thumbnail. Status is told by floor pattern, window mark and words, not colour. The lift takes `--dur-4`; under reduced motion nothing travels and the floors above are removed. Forced colours use system colours.

## Numbers

From the Roanoke and DC foursquare pattern books, [American Foursquare](https://dallascityhall.com/departments/pnv/PublishingImages/Pages/Guides/Foursquare.pdf) and [CHASE Pattern Book](https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/140318_CHASEPatternBook-LO_Part1_0.pdf): 29 ft (8.84 m) square plan, two storeys, hip roof at 8:12, a dormer about 2.4 m wide (estimated from a drawing), windows 0.91 by 1.78 m, a chimney at an end wall through the eave. [Isometric projection](https://en.wikipedia.org/wiki/Isometric_projection): yaw 45, pitch 35.264.

Design values, with no source: the 0.7 m ground floor, 2.9 and 2.7 m storeys and 6.3 m eave; 0.6 m overhang; 0.3 m walls and 0.25 m floors; the cellar; where the roof is cut; 0.9 m partition stubs and the stair; the one-storey 3 m lift; the chimney's size; every room's size, place and use; all furniture and floorboard widths; the dormer's place on a side slope rather than over the front; no porch or door, since both are on the walls cut away.

The sun is to the right, as in the kit's other plates: faces turned left carry upright strokes, window recesses are dark under the head and down the right jamb.

## Source

The cut-away axonometric of the [HAER measured drawings](https://commons.wikimedia.org/wiki/File:Cutaway_Axonometric,_Control_Center_Section,_and_Missile_Silo_Section_-_Titan_One_Missile_Complex_2A,_.3_miles_west_of_129_Road_and_1.5_miles_north_of_County_Line_Road,_HAER_CO-89_(sheet_3_of_3).png).
