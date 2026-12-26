# Punch-card flags

A boolean matrix drawn as a punch card: feature flags by environment, tests by platform, permissions. A punched hole is on; an unpunched one shows its printed column number. Not for tri-state or percentage rollouts.

## Use

Copy `assets/instrument.js`, `pieces/punch-card/punch-card.js` and `pieces/punch-card/punch-card.css`. The page needs `tokens.css`.

```html
<link rel="stylesheet" href="punch-card.css">
<punch-card id="flags" label="Storefront flags" rows="new-checkout,gift-wrap" columns="dev,staging,prod"></punch-card>
<script src="instrument.js"></script>
<script src="punch-card.js"></script>
<script>
  const card = document.getElementById('flags');
  card.value = { 'gift-wrap': { prod: true } };
  card.addEventListener('change', (e) => console.log(e.detail)); // {row, column, on}
</script>
```

## Knobs

- `rows`, `columns`: comma-separated names (required), read once when the element connects.
- `el.value`: `{row: {column: boolean}}`. Setting is partial and fires no `change`; an unknown name throws.
- `readonly`, `label`.
- `--punch-card-stock`, `--punch-card-hole`, `--punch-card-cut`.
- Treat a click as a request: if your save fails, set `value` back and show the error.

## Accessibility and motion

Native checkboxes in a `role="grid"` table with row and column headers, each named "flag in environment". The card is one tab stop: arrows move by hole, Home and End go to the row ends (with Ctrl or Command, to the first or last row), Space toggles. Programmatic changes are announced. On/off differs by fill and by the printed digit. The press dip is removed under reduced motion.

## Source

[masswerk virtual keypunch](https://www.masswerk.at/keypunch/).
