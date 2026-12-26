# Flight-strip queue

A job queue drawn as racked flight strips: narrow rows with fixed fields that move between bays. Denser than a kanban board, for queues where id, owner and time matter. Not for cards with long descriptions.

## Use

Copy `assets/instrument.js`, `pieces/flight-strip/flight-strip.js` and `pieces/flight-strip/flight-strip.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="flight-strip.css">
<flight-strip id="q" label="Render jobs" bays="queued,running,held,done"></flight-strip>
<script src="instrument.js"></script>
<script src="flight-strip.js"></script>
<script>
  const q = document.getElementById('q');
  q.jobs = [{ id: 'R-1041', title: 'Trailer shot 12', owner: 'mira', eta: '14:20', bay: 'queued' }];
  q.addEventListener('move', (e) => console.log(e.detail)); // {id, from, to, index}
  q.move('R-1041', 'running');
</script>
```

## Knobs

- `el.jobs`: `[{id, title, owner, eta, bay}]`, in rack order. Ids must be unique and bays known, or it throws.
- `el.move(id, bay, index)`, `el.remove(id)`. The `move` event fires only for moves the person makes; if saving fails, call `move` to put the strip back and show the error.
- `bays`, `label`. Bays named `running`, `held` and `done` get their own edge styles.
- `--flight-strip-paper`, `--flight-strip-rail`, `--flight-strip-bay-min`.

## Accessibility and motion

Bays are headed lists with counts. Each strip is a button named with all its fields; Shift with arrows reorders or changes bay, and a native select on the strip does the same for touch and screen readers. Dragging works with a mouse. Moves are announced. Strips glide with view transitions where the browser has them; under reduced motion, or without support, they jump. Themes with no motion (brutalist) are treated like reduced motion.

## Source

[Flight progress strip](https://en.wikipedia.org/wiki/Flight_progress_strip).
