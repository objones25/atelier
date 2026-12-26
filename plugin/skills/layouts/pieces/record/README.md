# Record

One page for one thing: a service, model, dataset, project or catalogue object. An identifier, a title, a short block of key facts, named groups of fields, a permalink and the date the record was last updated. Use it where people arrive to check a fact. It is not a landing page, and a list of many things belongs in a table.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/record/record.css`. No script. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="record.css">
<article class="record">
  <header class="record__header">
    <p class="record__id">DS-0042</p>
    <h1 class="record__title">River Ardle stage readings</h1>
    <dl class="record__lead">
      <div><dt>Held by</dt><dd>Hydrology</dd></div>
      <div><dt>Licence</dt><dd></dd></div>
    </dl>
  </header>
  <section class="record__group">
    <h2>Measurement</h2>
    <dl class="record__fields"><div><dt>Sensor</dt><dd>Downward-looking radar</dd></div></dl>
  </section>
  <footer class="record__foot">
    <p>Permalink <a href="https://data.example.org/records/DS-0042">https://data.example.org/records/DS-0042</a></p>
    <p>Record updated <time datetime="2026-12-01">1 December 2026</time>. This dates the description, not the readings.</p>
  </footer>
</article>
```

Each `<div>` in a `dl` holds one `dt` and its `dd`. Leave a `dd` completely empty (no spaces) and it prints "Not recorded".

## Knobs

- `--record-label-width` (11rem), `--record-measure` (46rem).

## Accessibility and motion

Headings and real description lists, so each value is announced with its label. "Not recorded" is CSS generated content, which current browsers include in the accessibility tree; it is not found by in-page search or copied. Labels stack above values when the record is narrower than 34rem. Nothing animates.

## Source

The object pages of the [Getty](https://www.getty.edu/art/collection/object/103RKV) (summary first, full details below, "last updated" explained) and the [V&A](https://collections.vam.ac.uk/item/O78889/strawberry-thief-furnishing-fabric-morris-william/) (record URL and created date).
