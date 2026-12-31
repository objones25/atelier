# Hold count

A countdown with two clocks. L− is wall time to the scheduled moment; T− is work still to do. When the count holds, T− stops and L− goes on, and the panel says why and how late it will be. Under the clocks, one bar from now shows the work left, solid, with the built-in holds hatched where they fall. A line marks the scheduled time, and whatever runs past it is filled with upright stripes and labelled with how late it is. The line above it adds them up (work + planned hold = time needed), to be read against L−. During an unplanned hold the bar shows what remains if released now; after zero it goes, every milestone is listed with the time it was reached, and the holds you recorded are listed with their reasons. Use it for a release, cutover or maintenance window that can pause but still has a time it was promised for. For a timetable of many departures use `departure-list`; for a countdown that cannot pause, a line of text is enough.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/instrument.js`, `hold-count.js` and `hold-count.css`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="hold-count.css">
<hold-count id="cutover" label="Database cutover" at="2026-12-30T16:00:00Z">
  <ol>
    <li data-t="60" data-hold="20">Go or no-go</li>
    <li data-t="15">Switch the connection string</li>
    <li data-t="0">Open writes</li>
  </ol>
</hold-count>
<script src="instrument.js"></script>
<script src="hold-count.js"></script>
<script>
  const count = document.getElementById('cutover');
  // call these when your system pauses and restarts the work:
  // count.hold('Replica lag');   // T- stops
  // count.resume();
</script>
```

## Rescheduling

To move the time, replace the element with a new one that has the new `at`. The new count is planned backwards from the new `at`, so work left and the "done" times are worked out again: it doesn't know what the old one had finished. Work left stays the same only when the new `at` is now plus the time the old panel said was needed (the total of `old.snapshot.ahead`), as in this example, where 1:50:00 was needed at 14:30. With an earlier `at`, the panel shows work as done that isn't. With a later one, the spare time counts as work left and finished milestones can come due again.

If the count is still holding, call `hold(reason)` on the new one with no back-dated `at`, so the hold delays the new time only from then; "Holding since" shows that moment.

```js
const old = document.getElementById('cutover');
const next = old.cloneNode(true);
next.setAttribute('at', '2026-12-30T16:20:00Z');
old.replaceWith(next);
next.hold('Replica lag'); // only if the old count was still holding
```

The copy starts with no holds. Record on it only what should count against the new time. If you use `now`, set it again, or the copy's clock starts over from it.

Changing or removing `at` on an element that has drawn (or has been built by `hold()`) throws "replace the element" and leaves the clocks, holds, timer and announcements as they were. The attribute keeps the new value. Like any error in `attributeChangedCallback`, it is reported to `window` (`onerror`), not thrown to the code that called `setAttribute`. Setting the same instant does nothing.

If the first draw fails (an `at` that can't be read, say), correcting the attribute alone does nothing: replace the element.

## Knobs

- `at`: the scheduled time of zero, ISO with `Z` or an offset (`2026-12-30T16:00:00+01:00`). `label`: the event's name, which also starts every announcement. `label` may change after load. `at` is fixed once the element has drawn (see Rescheduling). Changing `now` or the list of milestones after load is not supported; make a new element.
- `el.snapshot.ahead`: what the bar draws, `[{ kind: 'work' | 'hold', ms }]` from now.
- `el.snapshot.reached`: a `Map` from a milestone's work left (ms) to the wall time it was reached. That is the arrival at the milestone, when T− got there, not the end of a built-in hold at it. A finished row reads `done 14:52`.
- `data-t`: minutes of work left when the milestone is reached. `data-hold`: minutes of built-in hold there, which starts and ends by itself. `data-hold` on `data-t="0"` throws.
- `el.hold(reason, { at })` and `el.resume({ at })`: pass `at` to replay holds your server recorded, oldest first. Text times need `Z` or an offset, like `at`. Times in the future or out of order throw, as does holding twice.
- Every text instant must name a day that exists: `2026-02-30` throws, and so does `24:00` (write `00:00` on the next day).
- A copy made with `cloneNode(true)` or `innerHTML` draws from the copied markup and attributes. It starts with no holds, so record them on it again.
- `now`: an ISO time, with `Z` or an offset, to start the clock at, for demos and replays.
- `--hold-count-held` (warn): the hatch on the stopped clock. `--hold-count-late` (bad): the line beside a late status and the stripes over the overrun.

Times are shown in the viewer's own time zone, named once beside the scheduled time. Any time that isn't today carries its date.

The header names the zone in force at the scheduled time; a daylight-saving change between now and then is not marked.

After zero, L− or L+ stops at the moment zero was reached.

Lateness is shown in whole minutes, rounded down, so 1 min 59 s reads "1 min late". Under a minute it reads in seconds, never "on schedule".

The count assumes a built-in hold always runs its full length; it is not shortened to win back lost time.

## Accessibility and motion

The clocks are not a live region. The bar is hidden from screen readers, which get the sum, the scheduled time and the status as text. Planned holds are hatched and named, and the overrun is striped and written out, so none of it rests on colour. A milestone, a hold, a release and zero are announced politely, each starting with the count's `label`; when several milestones pass at once, all are named. The wording is English only, so the whole panel reads left to right, in right-to-left pages too. Every milestone stays in the list for screen readers; only the next three, and the one whose built-in hold still has time to run (also during an unplanned hold inside it), are drawn. While an unplanned hold is open, the times beside them read "earliest". A hold shows as the word "holding", a sentence with the reason, and a hatched clock. Nothing animates. One timer, stopped while the tab is hidden, the panel is offscreen or removed. After zero it wakes only at midnight, to add the date to times that are no longer today's.

While the panel is offscreen or the tab hidden nothing is redrawn or announced, including after `hold()` or `resume()`, and `el.snapshot` keeps what was last drawn. On return it is redrawn at once from the current time, and the change since is announced then. Do not read `snapshot` to learn whether your own `hold()` took effect.

## Source

The L− and T− clocks and built-in holds in NASA's [Artemis III countdown explainer](https://www.nasa.gov/missions/artemis/nasas-artemis-iii-short-stack-tanking-test-countdown-explained/).
