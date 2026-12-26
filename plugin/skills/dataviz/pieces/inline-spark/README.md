# inline-spark

A sparkline the size of a word, for the sentence or list item that quotes the number. It shows shape and nothing else: no axis, its own vertical scale, the last value dotted. So write the value beside it, and do not put two of them side by side to compare heights. For many series with low, high and change use `sparkline-table`.

## Use
Copy `viz-core.js`, `inline-spark.js` and `inline-spark.css`.

```html
<link rel="stylesheet" href="inline-spark.css">
<p>p95 latency <inline-spark values="262 251 244 - 231 219" label="p95 latency" unit="ms"></inline-spark> ended at 219&nbsp;ms.</p>
<script src="viz-core.js"></script>
<script src="inline-spark.js"></script>
```

Attributes: `values` (1 to 60 numbers, spaces or commas, `-` for a gap), `label` (required), `unit`. Changing them redraws.

## Knobs
`--inline-spark-w` (4em), `--inline-spark-stroke` (the text colour), `--inline-spark-last` (`--accent`).

## Accessibility and motion
The drawing is an image named with the label and the first, last, lowest and highest values, plus how many are missing. Without script the element is empty and the sentence still carries the number. Nothing animates. Forced colors draws it in the text colour.

## Source
Small drawings set in sentences: [Red Blob Games, the little things](https://www.redblobgames.com/making-of/little-things/). Sparklines: [Tufte, sparkline theory](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/).
