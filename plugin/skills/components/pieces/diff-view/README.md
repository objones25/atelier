# Diff view

Side-by-side comparison that turns unified when its container is narrow. Use for config changes, prompt revisions and copy corrections. It diffs by line and marks one changed span per line pair; for code review with syntax colour or files over 2000 lines, use a dedicated library such as diff2html.

## Use

Copy `diff-view.css` and `diff-view.js`.

```html
<link rel="stylesheet" href="diff-view.css">
<div id="diff"></div>
<script src="diff-view.js"></script>
<script>
  diffView(document.getElementById('diff'), { name: 'deploy.yaml', before: 'replicas: 3', after: 'replicas: 5', labels: ['Running', 'Proposed'] });
</script>
```

## Knobs

- CSS: `--diff-view-add`, `--diff-view-del`.
- Options: `name`, `before`, `after`, `labels`, `context` (3 unchanged lines around a change), `split_width_px` (640).
- `diffView.rows(before, after)` returns the paired rows. Inputs over 2000 lines throw.
- The LCS table takes memory proportional to the product of the line counts.

## Accessibility and motion

A real table with column headers and a summary label. Changes carry `<del>` and `<ins>`, a minus or plus column, and strike or underline on the changed span. Collapsed context is a button. No animation.

## Source

[diff2html](https://diff2html.xyz/) for the side-by-side and unified layouts.
