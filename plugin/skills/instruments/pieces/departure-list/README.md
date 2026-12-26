# Departure list

A real table of what is leaving next: scheduled time, expected time or delay, destination, platform, status and a countdown. Use it for buses, release windows or a job queue with due times, where columns, long names and "late by how much" matter. `split-flap` is one fixed-width string per row for rare changes, `ticker-tape` is for things nobody must read, and `flight-strip` is a queue that people reorder.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/instrument.js`, `departure-list.js` and `departure-list.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="departure-list.css">
<departure-list id="stop">
  <table>
    <caption>Buses</caption>
    <thead><tr><th>Due</th><th>Expected</th><th>To</th><th>Platform</th><th>Status</th><th>In</th></tr></thead>
    <tbody>
      <tr data-id="14" data-delay="6">
        <td><time datetime="2026-12-25T18:12:00">18:12</time></td><td data-col="expected">18:18 +6</td>
        <th scope="row">14 Osier Farm</th><td data-col="platform">C</td><td data-col="status">Held at depot</td><td data-col="due"></td>
      </tr>
    </tbody>
  </table>
</departure-list>
<script src="instrument.js"></script>
<script src="departure-list.js"></script>
<script>document.getElementById('stop').update('14', { delay_min: 9, platform: 'A' });</script>
```

Keep the column order above; the narrow layout places the first cell as the time. Write the Expected cell too, so the page is right without script.

## Knobs

- `data-delay`: whole minutes. `0` prints "on time", a positive or negative number prints the new time and the difference, no attribute prints "no live data" and counts down to the timetable.
- `el.update(id, { delay_min, platform, status })`: `delay_min: null` means unknown. An unknown id or a fractional delay throws.
- `now`: an ISO date and time to start the clock at, for demos and replays.
- `--departure-list-late` (warn): the underline on a late time.

## Accessibility and motion

A table with a caption and column headers; rows become two lines when the list is narrower than 36rem, with table roles set so it is still read as a table. The countdown is not in a live region. Changes made through `update` are announced, at most once every 4 s. The timer runs every 10 s, stops while the tab is hidden or the element is removed, and catches up on return. Rows leave one minute after their expected time, unless focus is inside one. Nothing animates.

## Source

Column set from [search.ch departures](https://search.ch/timetable/Z%C3%BCrich%20HB) and the scheduled and updated times of [flight information displays](https://en.wikipedia.org/wiki/Flight_information_display_system).
