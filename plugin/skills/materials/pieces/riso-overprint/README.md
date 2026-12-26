# Riso overprint

Two spot-color plates printed slightly out of register, overprinting where they cross. For one headline, a poster block, or a two-series bar comparison (this period against last). Not for body text or for more than two series.

## Use
Copy `riso-overprint.css` and load them after `tokens.css`.

```html
<link rel="stylesheet" href="riso-overprint.css">
<div class="riso-overprint riso-overprint--press">
  <h1><span class="riso-overprint__type" data-text="Night market">Night market</span></h1>
  <div style="display:grid;height:1.6rem;--riso-overprint-x:0px;--riso-overprint-y:.6rem" aria-hidden="true">
    <span class="riso-overprint__plate-a" style="grid-area:1/1;height:1rem;width:90%"></span>
    <span class="riso-overprint__plate-b" style="grid-area:1/1;height:1rem;width:64%"></span>
  </div>
  <p>Food stalls. <span style="color:var(--accent)">&#9632;</span> upper bar, this month: 18.
     <span style="color:var(--viz-2)">&#9632;</span> lower bar, last month: 12.</p>
</div>
```

## Knobs
- `--riso-overprint-a: var(--accent)`, `--riso-overprint-b: var(--viz-2)` the two inks.
- `--riso-overprint-x`, `--riso-overprint-y` misregistration (type: `0.06em 0.04em`; shapes: `3px 2px`).
- `--riso-overprint-blend` `multiply` on light stock, `screen` on dark. Set for the seven themes; set it yourself for your own dark theme.
- `.riso-overprint--press` slides the second plate into place once on load. Toggle the class to replay.

For two series, offset the second plate downward by part of a bar height (as above) so each keeps a solid edge, and key them.

## Theme backdrop
Two misregistered dot screens for the riso theme. The offset is inside the second gradient, so no `background-position` is needed.

```css
[data-theme="riso"] {
  --backdrop: radial-gradient(circle at 3px 3px, color-mix(in oklch, var(--accent) 24%, transparent) 1.2px, transparent 1.8px), radial-gradient(circle at 5px 4px, color-mix(in oklch, var(--viz-2) 18%, transparent) 1.2px, transparent 1.8px);
  --backdrop-size: 10px 10px, 10px 10px;
}
```

## Accessibility and motion
`data-text` must repeat the element's text; the copy has empty alt text so it is not read twice. Plates are decorative, so print the values as text and name the series. Reduced motion shows the resting offset with no slide. The second type plate is hidden in print and forced colors.

## Source
Riso overprint recipe: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/mix-blend-mode, inks and misregistration https://en.wikipedia.org/wiki/Risograph, drifting plates https://jonathanstephens.us/play/riso/
