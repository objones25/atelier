# Rank scale

An ordered set of named categories as one line that thickens along the order, with the current category marked. Use it for conservation status, incident severity, maturity or support tiers, where the reader needs to know what lies either side. States that have no place in the order, such as "not assessed", sit apart from the line. Not for a measured value (use `bullet-chart`), for steps being worked through (use `step-form`), or for naming a state in a table row (use `status-tag`).

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/rank-scale/rank-scale.css`. There is no script. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="rank-scale.css">
<div class="rank-scale">
  <ol class="rank-scale__steps" role="list" aria-label="Severity, least first">
    <li>Minor</li><li>Moderate</li><li aria-current="true">Major</li><li>Critical</li>
  </ol>
  <div class="rank-scale__off"><span id="off">Outside the scale</span>
    <ul role="list" aria-labelledby="off"><li>Not assessed</li></ul></div>
</div>
```

Put `aria-current="true"` on exactly one item, and move it when the value changes. A value you can't place goes on an item outside the scale, never on the first step. With no current item nothing is marked, which suits a legend; a page with live values should always mark one. Leave out `rank-scale__off` when every value has a place.

Write the steps from least to most, because the line grows that way. It is drawn for left-to-right pages only. Labels may hold links.

## Knobs

- `--rank-scale-mark` (`--accent`): the current segment, its pointer and the outline outside the scale. Keep it at 3:1 against the background.

The line runs across from 44rem of its own width and down the page below that. Seven steps with names as long as "Critically endangered" fit at 44rem. It fills its parent's width, so set a width on the parent.

## Accessibility and motion

Screen readers get the two lists and hear which item is current. By eye, the mark is a pointer and a heavier label as well as a colour, and the order shows in the line's thickness. Forced colours draw the line in the system's text colour, so the pointer and the label mark the step. Nothing animates.

## Source

The strip under "The Red List assessment" on [IUCN Red List, Lion](https://www.iucnredlist.org/species/15951/115130419). The drawing is not taken from it.
