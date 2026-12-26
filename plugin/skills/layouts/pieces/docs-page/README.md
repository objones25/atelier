# Docs page

Three columns: site navigation, article, and the headings on this page. Use it for documentation with more than a handful of pages. Under 68rem the page headings move into a box above the article; under 46rem it is one column and the site navigation folds into a `details` element.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/docs-page/docs-page.css` and `docs-page.js`. The page needs `tokens.css`, one theme file, and `<meta name="viewport" content="width=device-width,initial-scale=1">`.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="docs-page.css">
<div class="docs-page">
  <header class="docs-page__top"><strong>tidectl docs</strong><button type="button">Search</button></header>
  <div class="docs-page__frame">
    <details class="docs-page__nav" open>
      <summary>All pages</summary>
      <nav aria-label="Documentation">
        <span class="docs-page__label">Deploying</span>
        <ul><li><a href="/rollouts" aria-current="page">Rollouts</a></li><li><a href="/rollbacks">Rollbacks</a></li></ul>
      </nav>
    </details>
    <nav class="docs-page__toc" aria-label="On this page">
      <span class="docs-page__label">On this page</span>
      <ul><li><a href="#start">Start a rollout</a></li></ul>
    </nav>
    <main class="docs-page__article">
      <h1>Rollouts</h1>
      <p>A rollout shifts traffic to a new build in steps.</p>
      <h2 id="start">Start a rollout</h2>
      <pre tabindex="0">tidectl rollout api-gateway --build 4f2a91c</pre>
    </main>
  </div>
</div>
<script src="docs-page.js"></script>
<script>
docsPageSpy(document.querySelector('.docs-page'));
const narrow = matchMedia('(max-width: 46rem)');
const sync = () => { document.querySelector('.docs-page__nav').open = !narrow.matches; };
narrow.addEventListener('change', sync);
sync();
</script>
```

## Knobs

- `--docs-page-nav` (14rem), `--docs-page-toc` (13rem), `--docs-page-measure` (44rem).
- `docsPageSpy(root)` marks the section being read in "On this page" with `aria-current="location"` and returns `{ destroy() }`. It assumes the whole page scrolls.
- The inline script closes the navigation on narrow screens. It reads the viewport, so change the query if the page sits in a smaller box.

## Accessibility and motion

Two labelled `nav` landmarks and a `main`. The DOM order is navigation, page headings, article; on wide screens the headings are drawn to the right of the article. Code blocks are focusable so they can be scrolled by keyboard. The current section has a bar and heavier weight. Nothing animates.

## Versions

Single version.

## Source

[Container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@container).
