# App shell

The frame of a tool people keep open: brand, top bar, side navigation, content, and a slot where a command palette mounts. Use it for an app with several sections. For a single view, use the ops grid or no shell at all. Under 48rem the side navigation becomes a row that scrolls sideways, so no menu button or script is needed. For grouped destinations or a sidebar that collapses, put nav-rail from the components kit inside `.app-shell__side`; the column follows its width.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/app-shell/app-shell.css`. The page needs `tokens.css`, one theme file, and `<meta name="viewport" content="width=device-width,initial-scale=1">`.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="app-shell.css">
<div class="app-shell">
  <div class="app-shell__frame">
    <div class="app-shell__brand">Tidewater</div>
    <header class="app-shell__top"><span>Production, eu-west-1</span><button type="button">Search commands</button></header>
    <nav class="app-shell__side" aria-label="Main">
      <ul><li><a href="/deploys" aria-current="page">Deploys <span>3</span></a></li><li><a href="/logs">Logs</a></li></ul>
    </nav>
    <main class="app-shell__main">
      <div class="app-shell__heading"><h1>Deploys</h1><!-- view controls --></div>
      <div class="app-shell__cards">
        <div class="app-shell__card"><!-- kpi tile --></div>
        <div class="app-shell__card"><!-- kpi tile --></div>
      </div>
      <section aria-label="Worker log"><!-- log tail --></section>
    </main>
  </div>
  <div class="app-shell__palette"><!-- pass this element as the command palette's parent --></div>
</div>
```

## Knobs

- `--app-shell-side` (14rem), `--app-shell-pad` (`--space-5`), `--app-shell-card-min` (16rem).
- Mount the command palette in `.app-shell__palette` so it takes the shell's theme.

## Accessibility and motion

Real `header`, `nav` and `main`. The current page is `aria-current="page"`, shown by a bar and weight, not color alone. DOM order equals visual order at every width. Nothing animates.

## Versions

Single version.

## Source

[CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@container).
