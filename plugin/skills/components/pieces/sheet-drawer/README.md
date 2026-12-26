# Sheet drawer

A panel from the bottom or the right, on a native `<dialog>`, that can be pulled or flicked shut. Use it to open one item's detail over the list the reader came from, or for a short set of filters. It leaves by the edge it came from. Don't use it for a yes or no question (a plain dialog) or for a multi-step confirmation (`tray-steps`).

## Use

Copy `sheet-drawer.css` and `sheet-drawer.js`.

```html
<link rel="stylesheet" href="sheet-drawer.css">
<button onclick="run14.show()">Run 14</button>
<sheet-drawer id="run14">
  <dialog aria-labelledby="run14-title">
    <div data-sheet-handle><h2 id="run14-title">Run 14</h2><button data-sheet-close>Close</button></div>
    <div data-sheet-body><p>Passed in 6 min 12 s.</p></div>
  </dialog>
</sheet-drawer>
<script src="sheet-drawer.js"></script>
```

`side="right"` makes a side sheet. `show()` and `close()` open and shut it. Keep a visible `data-sheet-close` button: dragging is never the only way out.

## Knobs

- CSS: `--sheet-drawer-width` (36rem, or 26rem on the side), `--sheet-drawer-height` (fits the content), `--sheet-drawer-height-max` (85dvh), `--sheet-drawer-scrim` (0.45), `--sheet-drawer-dur` (twice `--dur-2`: 480ms in most themes, 0 where the theme has no motion), `--sheet-drawer-ease` (`--ease-out`; `cubic-bezier(.32,.72,0,1)` is the drawer curve [Vaul uses](https://emilkowal.ski/ui/building-a-drawer-component)).
- Release rule: it closes above 0.4 px/ms (measured over the last 100ms) or past 25% of its height or width. A flick back towards open keeps it open. `sheetDrawer.shouldClose(offset_px, velocity_px_ms, size_px)` is that rule.
- `el.clock = () => ms` replaces the timer, for tests with made-up pointer events.

## Accessibility and motion

The dialog gives the focus trap, the inert page behind, and focus back to the opener. Esc, the close button and a tap on the backdrop all slide it out. The handle drags with any pointer; the content drags only by touch or pen and only when scrolled to its top, so a mouse can still select text. Controls are never drag handles. Dragging past fully open is damped. Make a long body focusable (`tabindex="0"` with a role and label) so it scrolls from the keyboard. Under reduced motion it appears and disappears with no slide, and still follows a finger that drags it.

## Source

[Vaul](https://vaul.emilkowal.ski), and [its write-up](https://emilkowal.ski/ui/building-a-drawer-component).
