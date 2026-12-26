# Neighbourhood

For one item, what points to it and what it points to, with counts. Each name moves the view there, so it answers "what touches this?" at any graph size, and it is the text view the other network pieces can link to. It shows one step only: use `path-finder` for longer chains and `dependency-tree` for everything underneath.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/graph-core.js`, `net-ui.js` and `net.css`, `neighbourhood.js` and `neighbourhood.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own).

```html
<link rel="stylesheet" href="net.css">
<link rel="stylesheet" href="neighbourhood.css">
<div id="slot"></div>
<script src="graph-core.js"></script>
<script src="net-ui.js"></script>
<script src="neighbourhood.js"></script>
<script>
const data = {
  nodes: ['app', 'router', 'db'].map((id) => ({ id, name: id })),
  links: [{ from: 'app', to: 'router' }, { from: 'router', to: 'db' }],
};
document.getElementById('slot').append(atelierGraph.neighbourhood(data, { id: 'router' }));
</script>
```

Signature: `atelierGraph.neighbourhood(data, options) -> HTMLElement`. Options: `id` (where to start, default the first node), `key` (the address is `#key=id`, default `node`; give each instance on a page its own), `verbs` (`{out, in, noun, link}`), `unit` (printed after each link value). It fires `neighbourhood:select` with `{id}`. `destroy()` removes its address listener.

The names are real links that set `location.hash`, so Back works. In an app with a hash router, pick a `key` that the router ignores, or the two will fight over the address.

Lists show the first 100 rows, heaviest first, with a "Show all" button.

## Knobs

`--neighbourhood-column` (narrowest a list column gets, 16rem), `--neighbourhood-rule` (the line under the name).

## Accessibility and motion

The piece is text: two headed lists, a breadcrumb of visited items (8 at most) and a search box with completion. After following a name, focus moves to the new item's heading. An unknown name or address is said in a status line. Nothing moves.

## Versions

Single version.

## Source

Outgoing and incoming counts as in [hierarchical edge bundling](https://observablehq.com/@d3/hierarchical-edge-bundling); a local view as in [Obsidian's graph](https://obsidian.md/help/plugins/graph).
