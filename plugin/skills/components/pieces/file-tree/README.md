# File tree

A folding tree of files or pages that works like the one in an editor: arrows, type-ahead, and a word on each added, changed or deleted file. Use it to browse a repository or a set of docs. For a short, static listing in prose, plain nested `<details>` needs no script and no tree semantics.

## Use

Copy `file-tree.css` and `file-tree.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="file-tree.css">
<ul class="file-tree" id="repo" aria-label="Files changed">
  <li data-dir data-open>readers<ul>
    <li data-status="added">bubbler.py</li>
    <li data-status="modified">pressure.py</li></ul></li>
  <li>README.md</li>
</ul>
<script src="file-tree.js"></script>
<script>
  const repo = document.getElementById('repo');
  fileTree(repo);
  repo.addEventListener('file-tree:open', (e) => console.log(e.detail.path));
</script>
```

## Knobs

- Markup: `data-dir` marks a folder (needed only for an empty one), `data-open` starts it open, `data-status` is `added`, `modified` or `deleted`. A name is plain text.
- `--file-tree-indent`, `--file-tree-guide`, `--file-tree-selected`, `--file-tree-mark`.
- `fileTree(ul)` returns `{ reveal(path), destroy() }`. `reveal('src/parser.py')` opens the folders above that item, scrolls it into view and focuses it; a path that is not in the tree throws. `destroy()` removes the listeners. Every item is in the DOM, which suits hundreds of files, not tens of thousands.

## Accessibility and motion

The WAI-ARIA tree pattern with one tab stop. Up and Down move between visible items; Right opens a folder, then enters it; Left closes it, or goes to the parent; Home and End jump; typing goes to the next name that starts with those letters; `*` opens all folders at this level; Enter or Space opens a file or folds a folder. Marks are words with a symbol and a border style. A folder says how many changes it holds, so closing it hides nothing important. Without script it is a readable nested list. Nothing animates.

## Versions

Single version.

## Source

[APG tree view pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).
