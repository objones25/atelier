# Lane timeline

Named lanes of blocks on one time axis, to scale, with gaps left blank and an optional "now" line. Use it for an oven or room board, a programme grid, set lengths, on and off sequences, or sowing and picking seasons inside table rows. It is not a project planner: there are no dependencies, dragging or editing. For dates that are uncertain or spread over many years use `date-span`.

## Use

Copy `lane-timeline.js` and `lane-timeline.css` from `${CLAUDE_SKILL_DIR}/pieces/lane-timeline/`. The page needs `tokens.css` and a theme, and must be UTF-8. No viz-core.

```html
<link rel="stylesheet" href="lane-timeline.css">
<lane-timeline from="06:00" to="12:00" label="Rooms">
  <ol>
    <li>Hall
      <ol>
        <li data-start="06:30" data-end="08:00">Opening talk</li>
        <li data-start="08:30" data-end="09:00" data-kind="outline">Break</li>
        <li data-start="09:00" data-end="11:30">Workshop</li>
      </ol>
    </li>
    <li>Studio
      <ol>
        <li data-start="07:00" data-end="10:00" data-kind="hatch">Set up</li>
      </ol>
    </li>
  </ol>
</lane-timeline>
<script src="lane-timeline.js"></script>
```

The list reads as a schedule without script if each item carries its times, as `<li data-start="06:30" data-end="08:00"><time>06:30 to 08:00</time> Opening talk</li>`. A `<time>` is left out of the block's name. Items with no `<time>` get the times added by the script. Write blocks in time order: the list is shown as written.

One row inside a table cell, with a ruler for the column head. Cells with the same `from` and `to` line up:

```html
<lane-timeline inline ruler scale="year" from="01" to="12"></lane-timeline>
<lane-timeline inline scale="year" from="01" to="12"><ol>
  <li data-start="03" data-end="04" data-kind="hatch">Sow</li>
  <li data-start="08" data-end="09">Pick</li>
</ol></lane-timeline>
```

### Attributes

| On `<lane-timeline>` | Meaning |
| --- | --- |
| `from`, `to` | required: the ends of the axis, in the scale's notation |
| `scale` | `clock` (default), `elapsed` or `year` |
| `now` | a time in the same notation, or `off`. Without it, `clock` and `year` use the reader's clock, updated once a minute; `elapsed` draws no line. A time outside the axis draws no line. Changing only `now` moves the line and the sentence; focus and the List view stay |
| `inline` | no lane names, ruler, buttons or block names |
| `ruler` | draws the axis of an element that has no list |
| `totals` | prints each lane's summed block length under its name |
| `label` | names the scrolling region |

On a block: `data-start`, `data-end`, and `data-kind` = `fill` (default), `hatch` or `outline`. A linked block holds an `<a href>`; inline blocks cannot. Say the kind in the name too ("Sow", "Break") where it matters, since the list shows names only.

For a key, use `<i class="lane-timeline__swatch"></i>`, with `lane-timeline__swatch--hatch` or `--outline`.

A block wholly outside the axis is not drawn, counted in `totals` or named in the status sentence; it stays in the list, so switch to the list to reach its link. One that is partly outside is clipped and counts in full. Past midnight is `25:00`, not `01:00`.

Attribute changes redraw in a microtask, so `from` and `to` can be set one after the other. A bad value throws and leaves the last drawing in place.

Call `element.update()` after changing the list, `element.destroy()` to get the plain list back. Limits: 100 lanes, 1000 blocks. Bad input throws a `RangeError` or `TypeError`.

### Time notation, shared with other pieces on the same axis

| `scale` | Written | `parseTime` returns |
| --- | --- | --- |
| `clock` | `H:MM` or `HH:MM`, hours 0 to 47; past midnight is `25:00` | minutes from 00:00 |
| `elapsed` | `m:ss`, minutes up to 4 digits | seconds |
| `year` | `MM` or `MM-DD`, two digits each | days from 1 January of a 365-day year |

As a `to` or `data-end`, a year value includes its month or day (`data-end="09"` runs to 30 September). A season may wrap past December (`09` to `02`), and so may the axis. 29 February sits with 1 March, except that `02-29` to `02-29` is one day. A reader's clock on 29 February shows 28 February.

The script exports `globalThis.atelierLaneTimeline`:

- `parseTime(text, scale = 'clock', edge = 'start')`
- `parseRange(from, to, scale)` returns `{ from, to, span }`
- `nowAt(nowAttribute, range, scale, date)` returns the position in the same units, or `null`
- `timeWords(t, scale)`, `durationWords(length, scale)`, `ticks(range, scale, max)`

To stack another chart on the same axis, start its plot `--lane-timeline-label` in from the left (8rem unless set) and end it at the element's right edge, with no gap. This holds while the timeline is not scrolled and is at least 36rem wide.

## Knobs

- `--lane-timeline-label` (8rem): lane name column.
- `--lane-timeline-row` (2.25rem, inline 0.875rem): height of a row of blocks.
- `--lane-timeline-px-per-hour` (0, fit the width): minimum scale for `clock` and `elapsed`; a wider plot scrolls and gets a "Scroll to now" button.
- `--lane-timeline-now` (accent), `--lane-timeline-fill` (viz-1), `--lane-timeline-hatch` (viz-2), `--lane-timeline-outline` (ink-3), `--lane-timeline-surface` (surface, behind the pinned names).

## Accessibility and motion

The source list is the text twin. It is visually hidden while the plot is drawn, shown under the plot by the "List" button, and replaces the plot below 36rem. A sentence under the plot says what is on now and what is next in each lane. Linked blocks are in the tab order with their lane and times in the name. A name too long for its block becomes a number, listed under the plot. Blocks that overlap in a lane take separate rows. Kinds differ by solid, hatch and dashed outline, including in forced colours. Nothing animates: the line moves once a minute, and the timer is skipped while the element is offscreen or the tab hidden.

## Source

Grids and bands drawn to scale: [Radio Times listings](https://www.radiotimes.com/tv/tv-listings/), the [FOSDEM room strips](https://archive.fosdem.org/2025/schedule/room/janson/), [NASA's Artemis II timeline](https://www.nasa.gov/wp-content/uploads/2026/01/artemis-ii-overview-timeline-public-final.pdf) and the [WWF school garden calendar](https://www.wwf.org.uk/sites/default/files/2016-10/Plant2Plate_Calendar.pdf).
