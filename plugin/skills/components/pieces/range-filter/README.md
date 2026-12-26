# Range filter

A two-thumb range over a histogram, with the number of rows it keeps ("312 of 4,810 requests") updating as you move. For latency, price, age and date-like numbers on a dashboard or search page. It counts and reports the range; filtering your table is your code. Not for a single value, where a native range input does.

## Use

Copy `range-filter.css` and `range-filter.js`.

```html
<link rel="stylesheet" href="range-filter.css">
<range-filter id="latency" label="Response time" unit="ms" noun="requests" min="0" max="1200" step="10"></range-filter>
<script src="range-filter.js"></script>
<script>
  const filter = document.getElementById('latency');
  filter.data = [42, 180, 210, 390, 655, 1100];
  filter.addEventListener('change', (e) => console.log(e.detail)); // { from, to, count }
</script>
```

## Knobs

- Attributes: `label` (required), `unit`, `noun` ("rows"), `min` and `max` (default to the data's limits), `step` (1), `bins` (24, up to 200).
- `data`: an array of finite numbers inside `min` to `max`; anything else throws. A range still at full width stays full when new data arrives.
- `value`: `[from, to]`, both ends included. `count` is read-only.
- Events: `input` while moving, `change` when it lands.
- CSS: `--range-filter-bar` (`--viz-1`), `--range-filter-height` (4rem).
- Every move counts the rows again, which suits up to about 100,000.

## Accessibility and motion

Two `slider`s with their own names ("Response time, lowest" and "highest"). Each one's limit is the other's value, so they can meet but not cross, and the tab order never changes. Arrows move one step, Page Up and Down a tenth of the range, Home and End go as far as allowed. The range and count are announced when a move lands. The bars are hidden from screen readers and repeated as a table of bins. Filtered-out bars are hatched as well as unfilled. No animation.

## Source

[APG multi-thumb slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/); the range idea also appears as [Interval in Tweakpane essentials](https://github.com/tweakpane/plugin-essentials).
