# Networks, hierarchies and flows

Researched 2026-12-25. The question was how to make linked data readable at 50 to 5,000 nodes, without a library. Node ceilings and complexities below are my estimates from the algorithm and the drawing method. None of them is benchmarked.

## Rules for the whole kit

These follow the toolkit's `brain-map` skill and the sources below.

- Every mark is a real item and every line a real link. No filler nodes.
- Nearly monochrome: `--ink`, `--ink-3` and `--line`, with `--accent` for the selection only. Show direction with a word, arrowhead or line style, never hue alone.
- Positions are computed from the data, not random, so a place stays learnable between visits. [Hive plots](https://www.hiveplot.com/) list unstable, stochastic layouts among the faults of hairballs. The [UCSD Map of Science](https://pmc.ncbi.nlm.nih.gov/articles/PMC3395643/) uses one fixed base map and lays data over it.
- No force-directed layout.
- Text first. For a complex image, [W3C](https://www.w3.org/WAI/tutorials/images/complex/) advises a short description plus a structured long one, available to everyone. So each piece has a visible `<details>` table or list, as the dataviz kit already does.

Build a new kit, `atelier-networks`, with one `graph-core.js`: input `{ nodes: [{ id, name, group?, size?, date? }], links: [{ from, to, value? }] }`. It throws on a duplicate id or a link to a missing node (brain-map does the same), and provides neighbours, breadth-first search, cycle detection (Tarjan, O(V+E)) and the text table.

## Proposed pieces, by how much they help someone understand a real dataset

### 1. neighbourhood
- Kit: networks.
- Does: for one item, lists what points to it and what it points to, with counts, and each name moves the view there.
- Seen: [edge bundling](https://observablehq.com/@d3/hierarchical-edge-bundling), where each name's tooltip gives outgoing and incoming counts; [Obsidian's local graph](https://obsidian.md/help/plugins/graph), with a depth slider.
- Why: it answers "what touches this?" at any graph size, and it is the accessible twin every other piece here can link to.
- Build: `<atelier-neighbourhood>` with two headed lists and a breadcrumb of visited items; search box with `<datalist>`; emits `neighbourhood:select`. Knob `--neighbourhood-column`. No motion. Links are real `<a href="#id">`, so Back works.
- Text alternative: the piece is text.
- Ceiling: any graph that fits in memory; cap each list at 100 rows with "show all".
- Layout: adjacency index, O(V+E) once, O(degree) per view.
- Slop risk: low. Avoid turning rows into cards.

### 2. path-finder
- Kit: networks.
- Does: pick A and B and get the shortest chains between them as a line of named steps.
- Seen: [GitHub's dependency graph](https://docs.github.com/en/code-security/concepts/supply-chain-security/about-the-dependency-graph), "Show paths" for how a transitive dependency got in; [`cargo tree -i`](https://doc.rust-lang.org/cargo/commands/cargo-tree.html); [Connected Papers](https://www.connectedpapers.com/about) highlights the shortest path to the origin paper.
- Why: "why do we ship this package?" and "how is this paper related to that one?" have one short answer that a picture of the whole graph hides.
- Build: two inputs, a direction toggle, then up to five paths as `<ol>`s styled like `line-diagram`, each step labelled with its relation. "No path" is stated, and so is the reverse direction if only that one exists.
- Text alternative: ordered lists, result count announced with `role="status"`.
- Ceiling: 50,000 links (estimate).
- Layout: BFS keeping all shortest predecessors, O(V+E); stop enumerating at the path cap.
- Slop risk: low. No animated dot travelling along the path.

### 3. dependency-tree
- Kit: networks.
- Does: a foldable outline of what a root depends on, where a repeat is marked and not expanded, with an inverted mode for "who depends on this".
- Seen: [`cargo tree`](https://doc.rust-lang.org/cargo/commands/cargo-tree.html) (`(*)` de-duplication, `--invert`, `--depth`); [collapsible tree](https://observablehq.com/@d3/collapsible-tree).
- Why: dependency graphs are not trees. Without the repeat marker the outline explodes; with it, one screen stays honest.
- Build: the WAI-ARIA tree behaviour already in `file-tree.js`, moved to shared code or imported; children rendered on first open; a repeated row gets "shown above" and a button that jumps to it; a cycle gets the word "cycle". Knobs `--dependency-tree-indent`, `--dependency-tree-guide`. No motion.
- Text alternative: it is a tree of text.
- Ceiling: 5,000 unique nodes with lazy children.
- Layout: depth-first with a seen set, O(V+E).
- Slop risk: low.

### 4. layer-map
- Kit: networks.
- Does: stacks modules in layers so that dependencies point downward, and calls out every link that points back up.
- Seen: [ELK Layered](https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-layered.html), whose options cover cycle breaking, layering, crossing minimisation, node placement and edge routing.
- Why: for a codebase's imports, the upward links are the finding. A list of them is actionable.
- Build: collapse strongly connected components, assign longest-path layers, order each layer by barycenter for a fixed four sweeps. HTML boxes in CSS grid rows, one SVG behind for links; only the focused box's links at full weight. Sentence above: "7 of 212 imports point upward", followed by the list.
- Text alternative: each layer is a headed list; upward links and cycles are their own list.
- Ceiling: 150 boxes; group by folder above that.
- Layout: O(V+E) for components and layers, O(4(V log V + E)) for ordering.
- Slop risk: medium. It can look like any box-and-arrow diagram; square boxes, hairlines and the finding sentence keep it specific.

### 5. adjacency-matrix
- Kit: networks.
- Does: rows and columns are the items, a cell is a link, and a menu reorders them by name, degree or cluster.
- Seen: [Les Misérables co-occurrence](https://bost.ocks.org/mike/miserables/), which says ordering decides whether it works and that paths are harder to follow than in node-link drawings.
- Why: no line crossings at any density. Blocks show modules; a filled column shows the thing everyone depends on. Pair it with `path-finder` for the path weakness.
- Build: canvas, `atelier.rgb`, redraw on theme change; weight as opacity; sticky HTML labels; arrow keys move a crosshair cell announced as "a imports b, 3 times". Cluster order: optimal-leaf-ordered hierarchical clustering scored best on block patterns in [ReorderBench](https://arxiv.org/html/2408.12169v2) but is heavier; ship reverse Cuthill-McKee or group-then-degree first and say so. Plain barycenter averaged poorly there.
- Text alternative: a table of links sorted by weight, plus per-item degree. Not a V by V table.
- Ceiling: 500 items on canvas (250,000 cells, about 1.5px each at 800px, so zoom or aggregate by group above about 200).
- Layout: degree O(V log V+E); RCM about O(E log d); hierarchical leaf ordering at least O(V²), so cap it.
- Slop risk: low. Use one ink ramp, not a rainbow heatmap.

### 6. ego-rings
- Kit: networks.
- Does: one item in the middle, direct neighbours on the first ring, theirs on the second.
- Seen: [Kumu focus](https://docs.kumu.io/guides/focus) (degrees, in/out/all, `+` and `-` keys); [Obsidian local graph](https://obsidian.md/help/plugins/graph).
- Why: shows how far a change reaches. Ring number means distance, so position carries data.
- Build: SVG; angle from the first-ring parent, neighbours of a parent kept together; depth and direction controls; click recentres, with a `--dur-3` position transition and none under reduced motion. Arrow keys walk ring and siblings.
- Text alternative: one list per ring, the same data as `neighbourhood`.
- Ceiling: 150 drawn; beyond that a ring shows "+n more" by group.
- Layout: depth-limited BFS plus angular subdivision, O(V+E).
- Slop risk: medium. A centred constellation is the generic "AI network" picture. Labels on every node or don't draw it.

### 7. arc-diagram
- Kit: networks.
- Does: items on one line, links as arcs, orderable by name, group or degree.
- Seen: [D3 arc diagram](https://observablehq.com/@d3/arc-diagram), which also dims everything but the hovered node's links.
- Why: labels stay horizontal and readable, it reads down a docs column, and a narrow phone is fine in the vertical form.
- Build: HTML list for the labels with one SVG of semicircles beside it; for ordered data (chapters, pipeline stages), arcs on one side mean forward and the other back. Focus on a label raises its arcs.
- Text alternative: each label's `aria-describedby` names its neighbours; link table in `<details>`.
- Ceiling: 150 items.
- Layout: sort, O(V log V+E).
- Slop risk: medium. It is pretty by default. Refuse it when order means nothing.

### 8. icicle
- Kit: networks.
- Does: a hierarchy as nested bars sized by a number (lines, bytes, budget), three levels at a time, click to go in.
- Seen: [zoomable icicle](https://observablehq.com/@d3/zoomable-icicle), with the [sunburst](https://observablehq.com/@d3/zoomable-sunburst) as the radial variant.
- Why: "where is the weight?" for thousands of files. Rectangles hold horizontal labels, which rings do not, so skip the sunburst.
- Build: positioned `<button>`s for the visible levels only, percentages in CSS; breadcrumb to go up; `Escape` goes up.
- Text alternative: nested list with size and share of parent.
- Ceiling: 10,000 in data, about 500 rendered; slivers under 1px merge into "n small items".
- Layout: partition, O(n).
- Slop risk: low in one ink ramp; high with a rainbow per branch.

### 9. flow-bands (sankey)
- Kit: networks.
- Does: quantities moving between stages as bands whose width is the amount.
- Seen: [D3 sankey](https://observablehq.com/@d3/sankey/2), with alignment and link colour options and a `source → target, value` title on each band.
- Why: funnels, spend, request routing. Losses are visible.
- Build: columns by longest path; order by barycenter, fixed six passes (`d3-sankey` also [defaults to six](https://github.com/d3/d3-sankey)); SVG stroked cubics; a cycle throws; an unbalanced node says by how much.
- Text alternative: from, to, amount table with node totals.
- Ceiling: 60 nodes, 200 bands.
- Layout: O(k(V log V+E)).
- Slop risk: high. Gradient bands are the slop form. Single ink at low opacity, accent for the traced path.

### 10. reading-map
- Kit: networks.
- Does: places items by date (x) and a chosen number (y), draws citations between them, so position means something on both axes.
- Seen: [Litmaps axes](https://docs.litmaps.com/en/articles/9181490-use-and-edit-litmaps-visualization) (date, citation count, connectivity within the map).
- Why: for a reading list or decision log it separates foundations from recent work with no layout algorithm to trust.
- Build: SVG scatter; `<select>` for y; links faint until an item is focused; title beside the selection.
- Text alternative: sortable table with title, date, value, cites, cited by.
- Ceiling: 500 points.
- Layout: two scales, O(V+E).
- Slop risk: low.

### 11. bundled-ring
- Kit: networks.
- Does: leaves of a hierarchy on a circle, links routed along the tree so they bundle; hover shows in and out.
- Seen: [hierarchical edge bundling](https://observablehq.com/@d3/hierarchical-edge-bundling).
- Why: shows which packages talk across boundaries, at class level. A [chord diagram](https://observablehq.com/@d3/chord-dependency-diagram/2) only gives package totals, which the matrix already does, so no chord piece.
- Build: path through the lowest common ancestor, straightened by a `--bundled-ring-tension` factor, as SVG splines.
- Text alternative: the `neighbourhood` list plus a package-to-package table.
- Ceiling: 250 leaves (labels), 1,500 links.
- Layout: O(V + E·depth).
- Slop risk: high. It is the poster shape. It needs a real hierarchy and visible labels.

### 12. hive-plot
- Kit: networks.
- Does: three axes by role (only depends, only depended on, both), position along each by degree or package, links as curves.
- Seen: [hiveplot.com](https://www.hiveplot.com/); [Bostock's dependency example](https://bost.ocks.org/mike/hive/).
- Why: two releases can be compared because positions come from stated rules.
- Build: SVG; assignment rules are options and printed as axis labels; the "both" axis is doubled to show links within it, as in Bostock's example.
- Text alternative: the three groups as lists with in and out counts.
- Ceiling: 1,000 nodes, 3,000 links.
- Layout: O(V log V+E).
- Slop risk: high for newcomers, who will see string art. Ship it last, with a one-line "how to read this".

## Refinements

1. **file-tree** has no way to show one path from outside: `fileTree(ul)` returns only `destroy()`, so search results or a path chain cannot open the tree at a file. Add `reveal('a/b/c')`, which opens the ancestors, focuses the row and throws on an unknown path. [npmgraph's `select` parameter](https://github.com/npmgraph/npmgraph) highlights a named module from outside the graph.
2. **line-diagram** describes stops but not what joins them, so it cannot render a chain like "app imports router imports path-to-regexp". Add an optional `.line-diagram__link` text on the segment. Each [sankey band](https://observablehq.com/@d3/sankey/2) names its source, target and amount.
3. **link-peek** cards show title, meta and text, with no sense of how connected the target is. Document (in the demo and README) a `meta` of "cited by 4, links to 7", or add `in` and `out` registry fields. The [edge bundling](https://observablehq.com/@d3/hierarchical-edge-bundling) tooltip does exactly this.

## Source notes

- Degrees of focus, repeats in trees and path lists did more for reading than any whole-graph drawing I looked at. That is my judgement, not a study.
- [ncase's crowds explorable](https://ncase.me/crowds/) teaches network effects by letting the reader draw small networks: an explainer idea, not a dashboard piece.
- [Gephi](https://gephi.org/desktop/) claims 1M nodes with OpenGL and pairs force layouts with metrics and filtering; [Cosmograph](https://cosmograph.app/) pairs a force layout with histograms, search and a timeline. The filtering carries over; the force layout does not.
- [npmgraph](https://npmgraph.js.org/?q=express) and [its README](https://github.com/npmgraph/npmgraph): collapse subtrees, colour by module type or maintainer count, size by unpacked size.
- [NPR on network diagrams](https://source.opennews.org/articles/network-diagrams-hard/): the good ones have legible labels and a clear point of entry; NPR stepped readers through paths.
- [Pudding on song repetition](https://pudding.cool/2017/05/song-repetition/): explains with a worked example before the aggregate chart. I found no Pudding network story.
- Stefaner's [Max Planck research network](https://truth-and-beauty.net/projects/max-planck-research-networks) centres on a touched institute and highlights its collaborators. Visual Cinnamon's [ORCA contributor network](https://www.visualcinnamon.com/portfolio/orca-top-contributors/) highlights a person's repositories on hover.
- Not verified: the node-link versus matrix experiments (the paper PDF did not decode, so no claim here rests on it), and what npmgraph's rendering looks like.
