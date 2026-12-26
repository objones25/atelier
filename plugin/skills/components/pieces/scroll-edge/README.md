# Scroll edge

A scroll box whose top or bottom edge fades only while there is more content that way. Use it on logs, menus and panes that clip, instead of a permanent inner shadow. Not for tables with a sticky header, where the top fade would cover the header.

## Use

Copy `scroll-edge.css`. No script.

```html
<link rel="stylesheet" href="scroll-edge.css">
<div class="scroll-edge">
  <div class="scroll-edge__box" tabindex="0" role="region" aria-label="Controller log" style="--scroll-edge-height: 16rem">
    <p>06:00 roof vents opened</p>
  </div>
</div>
```

Put borders and backgrounds on the outer element or around it; the inner box is masked.

## Knobs

- `--scroll-edge-height` (max height, 20rem), `--scroll-edge-size` (depth of the fade, 2rem).

## Accessibility and motion

Give a box with nothing focusable inside a `tabindex="0"`, a role and a label so it scrolls from the keyboard. The focus ring is drawn on the outer element, where the mask cannot fade it. The fade only follows the reader's own scrolling; under reduced motion it switches fully on or off instead of growing. It is off in forced colours. A visible scrollbar fades with the edge. It needs scroll-driven animations (`animation-timeline: scroll()`); without them there is no fade and the box scrolls as usual.

## Source

The masked scrolling panels on [Apple's AirPods Pro page](https://www.apple.com/airpods-pro/).
