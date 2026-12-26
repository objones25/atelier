# saved-confirm

A tick and the word "Saved" appear on the control that was just saved, settle, and leave. For autosaving settings, toggles and editable table rows, where a toast in a corner is too far from the eye. Not for failures (those need to stay, with a way to retry) or for actions that offer undo (use a toast).

## Use
Copy `saved-confirm.js` and `saved-confirm.css`.

```html
<link rel="stylesheet" href="saved-confirm.css">
<label for="clinic">Clinic name</label> <input id="clinic">
<script src="saved-confirm.js"></script>
<script>
  clinic.onchange = async () => {
    await new Promise((done) => setTimeout(done, 250)); // your save
    savedConfirm(clinic);
  };
</script>
```

## Knobs
`savedConfirm(control, { text, label, hold_ms })` (`'Saved'`, the control's label, 1800). Returns `dismiss()`. `control` may be a `tr`, which gets the mark in its last cell. CSS: `--saved-confirm-color` (`--good`), `--saved-confirm-ink`, `--saved-confirm-bg`. The mark is positioned from the control's offsets and does not move other content, except in table cells, where it sits inline.

## Accessibility and motion
One shared `role="status"` region says "Saved: Clinic name"; the visible mark is `aria-hidden`. Focus does not move. The tick shape and word carry the meaning without color. Under reduced motion or zero durations it appears and disappears without animating.

## Source
No external reference.
