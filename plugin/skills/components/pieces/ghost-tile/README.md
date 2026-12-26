# Ghost tile: loading, empty and failed

A dashboard tile whose skeleton and empty-state example are its own markup, ghosted. The loading shape can't drift from the content, and an empty tile shows what will appear before saying how to get it. Use for any tile fed by a request. Not for waits over about 10 s, which need a `<progress>` estimate.

## Use

Copy `ghost-tile.css` and `ghost-tile.js`. Put example values in the markup, mark each text run or graphic with `data-ghost`, and replace them with real values before `set('ready')`.

```html
<link rel="stylesheet" href="ghost-tile.css">
<article class="ghost-tile" id="deploys" data-state="loading">
  <div class="ghost-tile__content">
    <h3><span data-ghost>Deploys this week</span></h3>
    <p><span data-ghost>23</span></p>
  </div>
  <div class="ghost-tile__note" data-for="empty">
    <p><strong>No deploys yet</strong>Push to main and builds land here. The faded figures above are an example.</p>
    <button type="button" class="ghost-tile__action">Connect a repository</button>
  </div>
  <div class="ghost-tile__note" data-for="failed">
    <p><strong>Deploy history did not load</strong>The CI server timed out.</p>
    <button type="button" class="ghost-tile__action">Try again</button>
  </div>
</article>
<script src="ghost-tile.js"></script>
<script>
  const tile = ghostTile(document.getElementById('deploys'));
  tile.set('empty');
</script>
```

## Knobs

- CSS: `--ghost-tile-bar`, `--ghost-tile-delay` (200ms; keep `SHOW_ms` in the script in step), `--ghost-tile-example` (height of the empty-state example).
- `set('loading'|'ready'|'empty'|'failed')`. A skeleton that has appeared stays at least 400 ms.
- Wire the buttons yourself.

## Accessibility and motion

In every state but `ready` the content is `inert` and `aria-hidden`, so example numbers are never read as data. A status region announces the state. Nothing shows for the first 200 ms of loading. Reduced motion keeps the bars still.

## Source

[NN/g skeletons](https://www.nngroup.com/articles/skeleton-screens/), [NN/g empty states](https://www.nngroup.com/articles/empty-state-interface-design/), [Roselli on accessible skeletons](https://adrianroselli.com/2020/11/more-accessible-skeletons.html).
