# Tray steps

A short multi-step confirmation in one tray at the bottom of the screen: a title per step, a back button, and a top edge that eases to each step's height. Use it for delete, deploy and export flows of two to four steps, where the reader should keep the page in view. Don't use it for a one-step question, or for a long form (`step-form`).

## Use

Copy `tray-steps.css` and `tray-steps.js`.

```html
<link rel="stylesheet" href="tray-steps.css">
<button onclick="drop.show()">Delete</button>
<tray-steps id="drop">
  <dialog aria-label="Delete dataset">
    <section><h2>Delete this dataset?</h2><p>38,412 readings.</p><button data-next>Continue</button></section>
    <section><h2>Delete for good</h2><button data-close id="go">Delete dataset</button></section>
  </dialog>
</tray-steps>
<script src="tray-steps.js"></script>
```

Each `section` needs an `h2`. `data-next` moves on, but first reports any invalid field in the step (`required`, `pattern`); Enter in a field does the same. `data-close` shuts the tray. Attach your own listener to the final button to do the work.

## Knobs

- `--tray-steps-width` (26rem), `--tray-steps-dur` (`--dur-2`), `--tray-steps-scrim` (0.45).
- `show()` opens at step 1 with fields reset, `close()`, `go(n)` (from 1), `step`. At most 8 steps.

## Accessibility and motion

A modal dialog, so focus is trapped and returns to the opener; Esc closes. On each change focus moves to the step's heading and "Step 2 of 3" is announced. The back button is hidden on the first step. The tray takes its new height at once and only its position eases (`transform`), with the new step sliding 24px from the right going forward and from the left going back. Under reduced motion the steps swap in place.

## Source

[Family values](https://benji.org/family-values), "Simplicity through gradual revelation".
