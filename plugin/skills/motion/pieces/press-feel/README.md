# press-feel

Hover and press for buttons and clickable cards. The same class takes on each theme's character through its shadows and motion: soft lift, offset-print press, inversion, stepped frames. Use it on things that do something when clicked, and nothing else.

## Use
Copy `press-feel.css`.

```html
<link rel="stylesheet" href="press-feel.css">
<button class="press-feel">Report a leak</button>
<button class="press-feel press-feel--card"><strong>Seed swap</strong><br>Saturday 10 January, the shed.</button>
```

## Knobs
Theme-level, all optional: `--hover-lift` (-1px), `--press-offset` (unset: press moves 1px down; set to the offset-shadow distance to press into it), `--hover-fill` (`--surface-2`), `--hover-ink` (`--ink`; set with `--hover-fill` to invert). Per element: `--press-feel-bg`, `--press-feel-ink`, `--press-feel-line`, `--press-feel-scale` (size while held: 0.97, or 0.99 on a card; set 1 to turn it off). Text inside takes the hover ink.

## Accessibility and motion
Use a real `button` or `a`. Keyboard focus shows a `--focus` outline; disabled controls are dashed and do not react. Under reduced motion there is no lift, shrink or transition; color, shadow and press states still change. Hover styles apply only to pointers that can hover.

## Source
The press scale: [Emil Kowalski, 7 practical animation tips](https://emilkowal.ski/ui/7-practical-animation-tips).
