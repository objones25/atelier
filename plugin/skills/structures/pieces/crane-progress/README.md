# Crane progress

A tower crane sets a building floor by floor; progress is floors finished. The ground floor has shopfronts, the first floor tall windows under pediments, the floors above are banded, and the cornice arrives with the last floor. The pile beside the building holds one slab for each floor still to set. Use it for builds, uploads, migrations and onboarding that take long enough to watch and have steps worth naming. Do not use it for a wait of a few seconds, or where the share done is unknown.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/facade.js`, `${CLAUDE_SKILL_DIR}/pieces/crane-progress/crane-progress.js` and `crane-progress.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="crane-progress.css">
<crane-progress value="2" max="4" label="Release 4.2">
  <ol><li data-done="14:02">Install</li><li data-done="14:09">Test</li><li>Deploy</li><li>Announce</li></ol>
</crane-progress>
<script src="facade.js"></script>
<script src="crane-progress.js"></script>
```

Set `el.value` as work finishes. The optional `<ol>` names the floors, first item at the bottom, with `data-done` for when each finished.

## Knobs

- `value`, `max` (default 100): the data. `floors` (1 to 40): how many the building has; defaults to `max` when that is a whole number up to 40, else 20.
- `bays` (3, 5 or 7), `seed`, `label`.
- `--crane-progress-ink`, `--crane-progress-paper`, `--crane-progress-accent`.
- `craneProgress.floorsDone(value, max, floors)`, `.catchUp(shown, target)`, `.lift(site)`, `.pose(lift, t_s)`, `.describe(value, max, floors)` work without the element.

A rise of up to three floors is lifted one at a time; anything further behind appears at once. A fall removes floors at once. Lifts run at 10 times crane speed, and the caption says so: a lift still takes 5 to 30 seconds, so the count above the drawing, not the crane, is the live number.

## Accessibility and motion

The count is a `role="progressbar"` with `aria-valuetext` such as "Floor 14 of 22 finished". The drawing is one tab stop: arrow keys, Home and End move between floors, and the line below reads the floor's name and state. Lifts pause offscreen, on hidden tabs, and with the pause button. Under reduced motion and in a theme with no motion (brutalist) the building stands at its current height with the hook parked over the next floor.

## Source

Crane sizes and speeds (mast 1.6 m, counter-jib 13.7 m, hoist 0.57 m/s loaded and 1.37 m/s empty, trolley 1.05 m/s): [Potain MCT 78 data sheet](https://freecranespecs.com/Potain-MCT-78(1).pdf). The jib is drawn 31 m, within the sheet's 52 m. Storeys of 3.2 m are a design value. Above 51 m the mast is drawn tied to the building; the sheet's heights are freestanding.
