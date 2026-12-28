# Shift desk

A live desk for one person who looks up from other work every few minutes and needs to know whether anything needs them, since when, and how long they have. A top line answers; under it one large board of readings, and beside it the time left before a limit, the signals behind the current trouble and the shift log. Use it where one person watches many readings alone. For a screen read across a room use `wall-board`; if nobody has a deadline to beat, `ops-grid` is enough.

It is a status display, not an alarm system. It does not page anyone or make a sound, and it must not be what protects samples, plant or people.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/shift-desk/shift-desk.css`. The page needs `tokens.css`, a theme and `<meta name="viewport" content="width=device-width,initial-scale=1">`. The demo fills the regions with `limit-bank`, `threshold-curve` and `signal-stack` from the dataviz kit and `receipt-log` from instruments.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="shift-desk.css">
<main class="shift-desk">
  <div class="shift-desk__areas">
    <header class="shift-desk__head">
      <div class="shift-desk__clock"><h1>Sample store, night desk</h1><b class="shift-desk__time">02:40</b><span>UTC, sample data</span></div>
      <div class="shift-desk__line"><!-- atelierViz.finding(line, atelierViz.headline(figures)) and a link to the panel --></div>
      <p class="shift-desk__said" role="status"><!-- the same without countdowns, read out --></p>
    </header>
    <section class="shift-desk__bank"><h2>Freezers and plant</h2><!-- limit-bank sort="attention" --></section>
    <section class="shift-desk__now"><h2>Time left</h2><p class="shift-desk__left"><b>39 min</b><span>until Freezer B2 reaches its alarm</span></p><!-- threshold-curve --><p class="shift-desk__held"></p><p class="shift-desk__group"><!-- who is not reporting --></p></section>
    <section class="shift-desk__why"><h2>Signals behind it</h2><!-- signal-stack --></section>
    <section class="shift-desk__log" aria-label="Shift log"><!-- receipt-log --></section>
  </div>
</main>
```

The demo's script does these things the CSS does not, and a real page needs them too:

- `threshold-curve` has no finding, so the page works one out for the time-left panel. It is not a forecast, only a straight line. See the rule below.
- With nothing to forecast the panel says how many silent sensors that leaves out, or "Not known" when all with limits are silent.
- A silent sensor gets no countdown, nothing is drawn past its last reading, and the top line names it. One last read past an alarm limit ranks with the alarms.
- A chart is not redrawn while it has keyboard focus. The panel says from when it is held, and it catches up when focus leaves.
- Times in the data block are `HH:MM` counted from midnight of `date`, so `24:05` is five past midnight the next day. A log entry from the evening before takes `"day": -1`.

## The time-left rule

For every live reading with an alarm limit, upper or lower, a least-squares line is fitted over the last 10 minutes and another over the last 3. A slope counts only if it is clear of its own scatter: more than 4 standard errors from flat over 10 minutes, more than 10 over 3, with the reading's last digit counted as scatter. From the current value, the sooner crossing within 60 minutes wins, and the panel names the window it came from. The lead can change from one reading to the next when two are close.

What it misses or gets wrong:

- A drift smaller than the noise is missed, or comes and goes.
- A sudden rise is not seen until about three readings agree, and on a noisy sensor later still.
- A step that has already levelled off can still count over 10 minutes until it leaves the window.
- A curve that is speeding up reaches the limit sooner than the line says.
- Noise can still pass the test. On simulated steady readings 1 to 8 °C below the limit, about 0.1 to 0.2% of sensor-minutes gave a false countdown with noise of 0.2 °C, and up to 0.6% with 0.8 °C. Seventeen sensors at the worst rate would show one about every ten minutes, so measure your own sensors' noise and raise `clear` in `FITS` if they are that noisy.

## Knobs

- `--shift-desk-gap`, `--shift-desk-pad`, `--shift-desk-bank` (52.5rem, the board's width in two columns).
- The board raises `--text-s` and `--text-m` so affected rows read from further off.

## Accessibility and motion

DOM order is the top line, the board, time left, signals, log, which is also the stacked order. From 79rem the board takes the left column and the rest stack beside it. The status region is a second, visually hidden copy of the top line without countdowns, so it is read out when the state or a named reading changes, not each minute. The layout itself does not animate. `receipt-log` prints new lines and stops doing so under reduced motion.

The demo runs a simulated clock from 02:40 to 02:50 and then holds. All its data is sample data.
