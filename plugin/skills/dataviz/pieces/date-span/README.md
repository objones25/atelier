# Date span

Dated items on one axis where "about", "before", "not sure" and "still going" do not look like exact dates. Use it for collections, roadmaps with soft dates, incident reconstruction or career history. For a plan with exact dates and dependencies use a Gantt tool.

## Use

Copy `${CLAUDE_SKILL_DIR}/assets/viz-core.js`, `viz-core.css`, `date-span.js`, `date-span.css`. The page needs `tokens.css` and a theme, and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="date-span.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="date-span.js"></script>
<script>
document.getElementById('slot').append(atelierViz.dateSpan([
  { label: 'River chart', date: '1890~' },
  { label: 'Seal', date: '[..1872]' },
  { label: 'Footbridge', date: '1903/..' },
], { title: 'Objects by date' }));
</script>
```

`atelierViz.dateSpan(rows, { title, min, max }) -> HTMLElement`. `rows`: 1 to 100 of `{ label, date }`. `min` and `max` are years.

### The EDTF subset

| `date` | Printed | Drawn |
| --- | --- | --- |
| `1890`, `1924-03`, `1924-03-09` | 1890, March 1924, 9 March 1924 | square ends |
| `1890~` | c. 1890 | hatched end |
| `1890?` | possibly 1890 | square end with "?" |
| `1890%` | possibly c. 1890 | hatched end with "?" |
| `189X`, `18XX` | 1890s; 1800 to 1899, year not known | dashed outline; as one end of a bar or line, the outline covers the years it could be in |
| `[..1720]`, `[2001..]` | 1720 or before, 2001 or after | thin line with an arrow |
| `1809/1820` | 1809 to 1820 | bar |
| `2001/..`, `../1720` | 2001 onward, up to 1720 | bar running to the edge, arrow |
| `1985/`, `/1720` | 1985 to an unknown date, and the reverse | bar breaking into pieces |
| `""` | date unknown | faint dotted line |

Anything else throws a `RangeError` naming the input: BC and five-digit years, times, seasons, sets such as `[1667,1668]`, qualifiers on one part of a date, `X` in a month, an interval that ends before it starts. `atelierViz.parseDate(s)` and `atelierViz.dateWords(s)` are usable on their own.

## Knobs

- `--date-span-color` (viz-1), `--date-span-text` (15rem, the label column), `--date-span-fuzz` (22px). The hatching is a fixed width that means "about"; it is not a measured error.

## Accessibility and motion

The words are printed beside every mark. One tab stop; up and down move between rows. The "Data" table has the words and the EDTF strings. Kinds differ in shape, so greyscale and forced colours work. Nothing animates.

## Source

Notation: the [Library of Congress EDTF specification](https://www.loc.gov/standards/datetime/). Soft dates in use: [British Library archives](https://searcharchives.bl.uk/?q=map&search_field=all_fields).
