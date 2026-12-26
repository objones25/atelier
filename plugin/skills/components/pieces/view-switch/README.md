# View switch: segmented control and tabs

One sliding marker for two jobs. The segmented control picks a value (time range, density) and is plain radio buttons. Tabs swap panels. Use the segmented control for two to four short options; past that use a `<select>`.

## Use

Copy `view-switch.css`, and `view-switch.js` for tabs.

```html
<link rel="stylesheet" href="view-switch.css">
<fieldset class="view-switch view-switch--segmented">
  <legend class="view-switch__legend">Time range</legend>
  <label class="view-switch__option"><input type="radio" name="range" value="1h"><span>1 hour</span></label>
  <label class="view-switch__option"><input type="radio" name="range" value="24h" checked><span>24 hours</span></label>
</fieldset>

<div class="view-switch view-switch--tabs" role="tablist" aria-label="Build" id="tabs">
  <button type="button" class="view-switch__tab" role="tab" id="t1" aria-controls="p1">Summary</button>
  <button type="button" class="view-switch__tab" role="tab" id="t2" aria-controls="p2">Tests</button>
</div>
<div class="view-switch__panel" role="tabpanel" tabindex="0" id="p1" aria-labelledby="t1">Built in 3 min.</div>
<div class="view-switch__panel" role="tabpanel" tabindex="0" id="p2" aria-labelledby="t2">412 passed.</div>
<script src="view-switch.js"></script>
<script>viewTabs(document.getElementById('tabs'));</script>
```

## Knobs

- CSS: `--view-switch-marker`, `--view-switch-marker-ink`.
- Tabs emit a `view-switch` event with the panel id.
- The sliding marker needs `anchor-scope`. Without it the selected option is filled in place, which works the same. I did not check which browsers have it.

## Accessibility and motion

Segmented control: native radio group with a hidden legend, so arrows and forms work with no script. Tabs: roving tabindex with arrows, Home and End, activating on focus. Reduced motion moves the marker instantly.

## Source

[`anchor-name`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/anchor-name).
