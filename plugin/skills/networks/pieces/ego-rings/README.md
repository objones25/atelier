# Ego rings

One item in the middle, what is one link away on the first ring, two on the second, three if asked. The ring number is the distance, so it shows how far a change reaches. For a plain list of direct neighbours use neighbourhood; for one chain between two items use path-finder.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `ego-rings.js` and `ego-rings.css`, plus tokens.

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="ego-rings.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="ego-rings.js"></script>
<script>
const data = {
  nodes: ['app', 'router', 'db'].map((id) => ({ id, name: id })),
  links: [{ from: 'app', to: 'router' }, { from: 'router', to: 'db' }],
};
document.getElementById('slot').append(atelierGraph.egoRings(data, { id: 'db', dir: 'in' }));
</script>
```

Signature: `atelierGraph.egoRings(data, {id, depth = 2, dir = "out", verbs}) -> HTMLElement`, with `destroy()`. `depth` is 1 to 3, `dir` is `out`, `in` or `both`. Picking a new centre emits `ego-rings:select` with `{id}`.

Ceiling: 150 items drawn. Past it, the rest of a ring is folded into "+n more" marks, one per group. The graph itself refuses more than 20,000 nodes.

An item sits next to the others reached through the same parent. A spoke is one shortest way to the item, not every link among the items shown.

## Knobs

`--ego-rings-height` (the scroll box), `--ego-rings-guide`, `--ego-rings-link`.

## Accessibility and motion

Each ring is a list of names with its parent, under "Each ring as a list". One button sits on the current item: left and right walk its ring, up goes to the parent, down to the first child, Home to the centre, Enter centres on it, plus and minus change the number of rings. The position is announced. Names glide to their new places over `--dur-3` when the centre changes, and jump under reduced motion.

## Versions

Single version.

## Source

[Kumu focus](https://docs.kumu.io/guides/focus) and the [Obsidian local graph](https://obsidian.md/help/plugins/graph).
