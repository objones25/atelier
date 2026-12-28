# Job orrery

Scheduled jobs as a clockwork orrery. Each job is a ball on its own arm: one turn of the arm is one period, and the job fires when the ball passes the striker at the front of the dial. The dark arc on the dial, starting at the striker, is how long it runs. "Wind forward 24 h" runs the day and rests under the striker at each collision. Reach for it on an ops page or a status page with a handful of jobs that can get in each other's way. For more than eight jobs, or for run history, use a table or a timeline. Give it at least 320 px of width: much smaller and the arms fade and it stops reading as an orrery.

An arm whose job runs in the next 24 h carries a slim rod down to its own lane of the dial, so a ball at the striker stands on its arc; a job with no run in that window has neither rod nor arc. A run of minutes is only a few degrees of a day, so under the drawing the runs behind the next overlap are shown again on their own time scale, labelled as enlarged. With no overlap, that strip says so and keeps its place.

**A collision is counted only at the striker**: a job fires while another is still running, or two fire together. Two balls at the same angle anywhere else fire at different times and mean nothing.

## Use

Copy `atelier.js`, `creature-geom.js`, `machine-geom.js`, `creature-base.js` and `job-orrery.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="machine-geom.js"></script>
<script src="creature-base.js"></script>
<script src="job-orrery.js"></script>

<job-orrery time-zone="UTC"></job-orrery>
<script>
  const soon = (s) => new Date(Date.now() + s * 1000).toISOString();
  addEventListener('load', () => {
    document.querySelector('job-orrery').data = { as_of: soon(0), jobs: [
      { id: 'backup', label: 'Backup', period_s: 86400, next_at: soon(3600), duration_s: 2400, last: 'ok' },
      { id: 'reindex', label: 'Reindex', period_s: 43200, next_at: soon(4500), duration_s: 1500, last: 'ok' },
    ] };
  });
</script>
```

`data` is `{ as_of, jobs }`, or `null` for none. Set it again whenever you read the source: the same jobs leave a wind running, changed jobs end it.

| Field | Meaning |
|---|---|
| `as_of` | when this was read, ISO 8601 with `Z` or an offset |
| `id`, `label` | non-empty strings; ids are unique |
| `period_s` | seconds between firings, above 0 |
| `next_at` | the next firing, ISO 8601 with `Z` or an offset |
| `duration_s` | how long a run takes, 0 or more |
| `last` | `ok`, `failed`, `late` or `never` |

Invalid data, or more than 8 jobs, throws a `RangeError` and leaves the plate as it was. A time without an offset is invalid, because a local time can happen twice or not at all when the clocks change.

What the shapes mean:

- a failed job's ball is an open wire cage;
- a job that has never run is a ball not yet turned true: flat facets, and the stub the lathe held it by;
- a late job has a cotter through its arm. While its `next_at` is ahead it keeps turning and is forecast like any other; once `next_at` has passed it is overdue, pinned just past the striker and left out of every forecast;
- a job with a period under 24 h / 6.7 (about 3 h 35 min) would spin faster than once a second in the wind, so it is a small fixed wheel on its own stem beside the base. It has one tooth for each firing in 24 h, drawn up to 24, and it is not checked for overlaps. A failed one is snapped with the piece fallen, a never-run one is a blank with no teeth, a late one has a cotter through it;
- stale data stops the mechanism where it was and hangs a paper tag over it with the time of the last reading;
- no data leaves bare arms with empty seats.

The forecast assumes every period is fixed. It parses no cron expressions, so a daily job across a clock change is right for its next firing only.

The gears under the dial are a meshed pair for up to three of the arms. Each wheel to pinion ratio is that arm's period over the arbor's, to within 1%. An arm with no such whole-tooth pair has no gear. During the wind a pair may be drawn slower than its arm so that its teeth do not alias.

## Knobs

- Attributes: `time-zone` (IANA name; the browser's by default), `stale-after` (seconds, 180 by default: set it to about three times your polling interval), `now` (ISO time to run the clock from, for samples and replays), `paused`.
- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`, on the striker's hammer only).
- `--creature-speed` 1 (0 holds the still), `--creature-scale` 1 (0.3 to 3), `--creature-light` -38 (degrees), `--creature-line` (stroke spacing in px).
- `--creature-aspect` (2.34 / 2.1).

`atelierCreature.orrery` holds the pure functions, `collisions(jobs, now_ms)` among them.

## Accessibility and motion

- The drawing has a label, and the same sentence is under it: how many jobs, the next one, the first overlap, and what failed, is late or never ran.
- A table under it gives each job's letter, state, next firing, period, run length and overlap. The letters match the tags over the balls.
- Focusing or hovering a job's name in the table lifts its arm and arc; Tab moves between jobs and Escape clears.
- Times within a week carry a weekday, later ones the date too, and a time that happens twice at a clock change carries its offset.
- Pausing stops the motion; the times and countdown still update. If the buttons go away while focused, focus moves to the caption.
- Under `prefers-reduced-motion`, with `--creature-speed: 0` or in a theme with no motion, it shows the moment of the next collision, and the caption gives that time, or now if there is none. The buttons are hidden.
- Each state is a shape and a word, never a colour alone. Forced colours use `CanvasText` and `Canvas`.
- It stops offscreen and on hidden tabs. Needs WebGL2 for the drawing; without it the caption, strip and table still tell everything, the two buttons are hidden, and the missing-WebGL2 error is still thrown.

## Source

Idea: the orrery, a mechanical model of relative positions (https://en.wikipedia.org/wiki/Orrery), with a graduated ring like an armillary sphere's horizon (https://en.wikipedia.org/wiki/Armillary_sphere). Every dimension, timing and threshold is a design value. States are told by shape after WCAG 1.4.1 (https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).
