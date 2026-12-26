# Status page

A public service-status page: a banner, disrupted services listed worst first with a reason and an expected end, healthy ones folded into one "N others: operational" line, 90 days of uptime per service and past incidents by day. Use it for a service other people depend on. For history alone use `uptime-strip`; for a fixed board of lamps use `annunciator`.

## Use

Copy `status-page.css` and `status-page.js`. For the uptime strips also copy `viz-core.js`, `viz-core.css`, `uptime-strip.js` and `uptime-strip.css` from the dataviz kit. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="status-page.css">
<section class="status-page" id="board" aria-label="Service status">
  <p class="status-page__banner" data-state="degraded">1 service is degraded</p>
  <p class="status-page__updated">Updated <time datetime="2026-12-25T14:02Z">14:02 UTC</time></p>
  <ul class="status-page__components" aria-label="Services">
    <li class="status-page__component" id="holds">
      <div class="status-page__row"><h3 class="status-page__name">Holds</h3><span class="status-page__state" data-state="degraded">Degraded</span></div>
      <p class="status-page__until">Since 11:20 UTC. Expected back by <time datetime="2026-12-25T16:00Z">16:00 UTC</time></p>
      <details class="status-page__reason"><summary>Reason</summary><p>A notice run is slowing the database.</p></details>
      <div class="status-page__uptime"></div>
    </li>
  </ul>
  <h2 class="status-page__heading">Past incidents</h2>
  <ol class="status-page__days">
    <li class="status-page__day">
      <h3><time datetime="2026-12-25">25 December</time></h3>
      <div><div class="status-page__incident"><h4>Slow holds</h4>
        <ol class="status-page__updates"><li><span><b>Identified</b><time datetime="2026-12-25T11:45Z">11:45 UTC</time></span><p>The notice run is competing with holds.</p></li></ol>
      </div></div>
    </li>
    <li class="status-page__day"><h3><time datetime="2026-12-24">24 December</time></h3><p class="status-page__quiet">No incidents reported</p></li>
  </ol>
</section>
<script src="status-page.js"></script>
<script>const board = statusPage(document.getElementById('board'));</script>
```

A strip goes into each `.status-page__uptime`:

```js
slot.append(atelierViz.uptimeStrip([{ name: 'Holds', days }], { title: 'Holds uptime, 90 days' }));
```

## Knobs

- `statusPage(root)` returns `{ set(id, state, { updated }) }`. `state` is `outage`, `degraded`, `maintenance` or `ok`; `updated` is an ISO time for the "Updated" line.
- `set` changes the word, the order and the banner. It does not write a new reason or end time, so add those yourself for a newly disrupted service. Going back to `ok` removes them.
- Always keep the "Updated" line: a status without its age cannot be trusted.

## Accessibility and motion

Each state is a word, a glyph and a border style as well as a color. Changes made with `set` are announced once through a `role="status"`; loading the page announces nothing. The healthy services and each reason are native `<details>`. Without script every service is listed in the order written, with the banner as authored. Nothing animates.

## Versions

Single version.

## Source

[Vercel status](https://www.vercel-status.com/), [TfL severity levels](https://api.tfl.gov.uk/Line/Meta/Severity), [GTFS Realtime reference](https://gtfs.org/documentation/realtime/reference/).
