# Annunciator panel

A grid of labelled warning lamps that latch until someone acknowledges them, so an alarm that came and went is still seen. For a fixed, known set of conditions, roughly 4 to 30. For open-ended events use a log; do not use it for ordinary status.

## Use

Copy `assets/instrument.js`, `pieces/annunciator/annunciator.js` and `pieces/annunciator/annunciator.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="annunciator.css">
<annunciator-panel id="room" label="Cold room 3" lamps="temp:Temperature high,door:Door open:warn"></annunciator-panel>
<script src="instrument.js"></script>
<script src="annunciator.js"></script>
<script>
  const room = document.getElementById('room');
  room.set('door', true);   // the condition is present
  room.set('door', false);  // gone, but the lamp waits to be seen
  room.addEventListener('acknowledge', (e) => console.log(e.detail.ids));
</script>
```

## Knobs

- `lamps`: comma-separated `id:Name:tone`, tone `bad` (default) or `warn`. Read once on connect.
- `el.set(id, active)`, `el.acknowledge(id?)`, `el.state` (`normal`, `new`, `acked`, `cleared`). Unknown ids throw.
- The `acknowledge` event fires for clicks only. State lives in the element: persist it yourself if it must survive a reload.
- `--annunciator-min`, `--annunciator-flash`.

## Accessibility and motion

Each lamp is a button whose name and visible text carry the state. New alarms and clears are announced politely; for safety alarms also use a channel that does not depend on this page. Lamps flash below 3 times a second; under reduced motion an unacknowledged lamp has a double border instead. Themes with no motion (brutalist) are treated like reduced motion.

## Source

[Annunciator panel](https://en.wikipedia.org/wiki/Annunciator_panel).
