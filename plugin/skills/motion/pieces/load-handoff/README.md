# load-handoff

The moment a skeleton turns into content: each placeholder bar travels to where its value landed and dissolves, and the box eases to its new height, so nothing jumps. For tiles and cards fed by a request. Not for long lists or tables, where an instant swap is calmer.

## Use
Copy `load-handoff.js` and `load-handoff.css`. It reads `[data-ghost]` marks and `data-state="loading"`, the markup of the ghost-tile piece (components kit), and also works with your own skeleton marked that way.

```html
<link rel="stylesheet" href="load-handoff.css">
<article id="temp" data-state="loading"><span data-ghost style="background:var(--line);color:transparent">0.0 C</span></article>
<script src="load-handoff.js"></script>
<script>
  setTimeout(() => loadHandoff(temp, () => {
    temp.firstElementChild.textContent = '4.2 C';
    temp.firstElementChild.style.cssText = '';
    temp.dataset.state = 'ready';
  }), 800);
</script>
```

With ghost-tile: `loadHandoff(el, () => { fillValues(); tile.set('ready'); })`.

## Knobs
`--load-handoff-dur` (`--dur-3`), `--load-handoff-ease` (`--ease-in-out`), `--load-handoff-bar` (`--line`). Bars are matched to values by order. A value whose height differs from its bar by more than 1.6 times only cross-fades. At most 60 bars. `commit` must leave the loading state within 2 s or the promise rejects. The box gets `position: relative` if it has none.

## Accessibility and motion
The bars are `aria-hidden`; announcing "loaded" is the skeleton's job (ghost-tile does). Under reduced motion, or where `--dur-3` is 0, only `commit` runs.

## Source
No external reference.
