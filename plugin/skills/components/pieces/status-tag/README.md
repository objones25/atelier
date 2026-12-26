# Status tag

A short label that says what state something is in, with a shape per state so colour is never the only signal. Use it in table rows, lists and record headers for states that need attention or are changing. It is not a button, link or filter, and not every row needs one: if most items are fine, leave them untagged. For latched alarms use `annunciator`.

## Use

Copy `status-tag.css`.

```html
<link rel="stylesheet" href="status-tag.css">
<span class="status-tag" data-state="attention">Rent overdue</span>
```

The states are a fixed set. The words are yours; write adjectives or short descriptions ("Refused"), not verbs.

| `data-state` | Shape | Default token |
|---|---|---|
| `done` | tick | `--good` |
| `active` | disc | `--viz-2` |
| `waiting` | hourglass | `--ink-2` |
| `attention` | triangle | `--warn` |
| `failed` | cross | `--bad` |
| `idle` | ring | `--ink-3` |

## Knobs

- `--status-tag-done`, `--status-tag-active`, `--status-tag-waiting`, `--status-tag-attention`, `--status-tag-failed`, `--status-tag-idle`: the colour of each state's shape and tint. A theme or a section may remap them.

## Accessibility and motion

The visible word is the accessible name; the shape is drawn in CSS and says nothing extra to a screen reader. In forced colours the tint goes, and a border and the shape remain. A `data-state` outside the set gets no shape. No motion.

## Source

[GOV.UK Tag](https://design-system.service.gov.uk/components/tag/): its guidance says not to make tags interactive or rely on colour alone, and it reports that white-on-dark tags were taken for buttons and that uppercase can be harder to read, hence the light tint and sentence case. [Carbon status indicators](https://carbondesignsystem.com/patterns/status-indicator-pattern/) asks for more than colour.
