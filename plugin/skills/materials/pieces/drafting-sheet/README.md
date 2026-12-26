# Drafting sheet

Ruled backgrounds from the line tokens: graph paper, dot grid, isometric, lab ledger, plus an inset frame and a drawing title block. Behind diagrams, node editors, specs and notebooks. Not behind dense tables, where the rules fight the row lines. For a real blueprint put `data-theme="blueprint"` on the sheet and load that theme, as below. The sheet sets its own text color from `--ink`.

## Use
Copy `drafting-sheet.css` and load them after `tokens.css`.

```html
<link rel="stylesheet" href="themes/blueprint.css">
<link rel="stylesheet" href="drafting-sheet.css">
<section class="drafting-sheet drafting-sheet--frame" data-theme="blueprint" style="padding:var(--space-6)">
  <h2>Sensor bracket, rev C</h2>
  <dl class="drafting-sheet__title-block"><dt>Part</dt><dd>BR-0413</dd><dt>Material</dt><dd>6061-T6, 3 mm</dd></dl>
</section>
```

## Knobs
- Variants: none (graph), `--dots`, `--iso`, `--ledger`; add `--frame` for the inset border.
- `--drafting-sheet-step: 8px` minor square; major is five steps.
- `--drafting-sheet-ink: var(--line-strong)`, `--drafting-sheet-paper: var(--surface)`.
- `--drafting-sheet-rule: 2rem` ledger line height.

The class sets `background-color` and `background-image`, so another class with a `background` shorthand on the same element can erase it.

## Theme backdrops
The same grid as a page or theme backdrop. `--backdrop` takes a background image and `--backdrop-size` its tile; declare both on the theme selector so the colors resolve there.

```css
[data-theme="blueprint"] {
  --backdrop: linear-gradient(color-mix(in oklch, var(--line-strong) 24%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklch, var(--line-strong) 24%, transparent) 1px, transparent 1px), linear-gradient(color-mix(in oklch, var(--line-strong) 10%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklch, var(--line-strong) 10%, transparent) 1px, transparent 1px);
  --backdrop-size: 40px 40px, 40px 40px, 8px 8px, 8px 8px;
}
```

## Accessibility and motion
Backgrounds are decorative and static. The title block is a real `<dl>`. Give any drawing its own text label.

## Source
Blueprint and technical drawing conventions: https://en.wikipedia.org/wiki/Blueprint and https://en.wikipedia.org/wiki/Technical_lettering
