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
      <div class="shift-desk__line" role="status"><!-- atelierViz.finding(line, atelierViz.headline(figures)) and a link to the panel --></div>
    </header>
    <section class="shift-desk__bank"><h2>Freezers and plant</h2><!-- limit-bank sort="attention" --></section>
    <section class="shift-desk__now"><h2>Time left</h2><p class="shift-desk__left"><b>39 min</b><span>until Freezer B2 reaches its alarm</span></p><!-- threshold-curve --><p class="shift-desk__group"><!-- who is not reporting --></p></section>
    <section class="shift-desk__why"><h2>Signals behind it</h2><!-- signal-stack --></section>
    <section class="shift-desk__log" aria-label="Shift log"><!-- receipt-log --></section>
  </div>
</main>
```

The demo's script does three things the CSS does not, and a real page needs them too:

- `threshold-curve` has no finding, so the page works one out for the time-left panel: a straight line from the last 10 minutes to the alarm limit, stated as an assumption beside the number. It is not a forecast.
- A silent sensor in the watched group is named in the top line and under the chart, and keeps the finding from being quiet.
- A panel is not redrawn while it has keyboard focus. It catches up when focus leaves.

## Knobs

- `--shift-desk-gap`, `--shift-desk-pad`, `--shift-desk-bank` (51rem, the board's width in two columns).
- The board raises `--text-s` and `--text-m` so affected rows read from further off.

## Accessibility and motion

DOM order is the top line, the board, time left, signals, log, which is also the stacked order. From 79rem the board takes the left column and the rest stack beside it. The top line is a status region, so it is read out when it changes, which is at least once a minute while time is counting down. The layout itself does not animate. `receipt-log` prints new lines and stops doing so under reduced motion.

The demo runs a simulated clock from 02:40 to 02:50 and then holds. All its data is sample data.
