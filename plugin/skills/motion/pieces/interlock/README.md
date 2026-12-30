# Interlock

A button that can't act yet says what is holding it and takes you there. The reason is printed beside it, with a link to each blocker. Pressing it does nothing except show the hold: the button moves 3 px and stops dead, a hairline runs to the blocker, and an outline and a lock mark it. Use it where the thing in the way is somewhere else on the page, such as a publish button held by a checklist or a promote button held by a failing check.

Do not use it when

- the blocker is right next to the control, where the printed reason is enough;
- the reason is one invalid field: that is `form-check` in the components kit;
- nobody on the page can clear the hold and you cannot say who can. If you can say who, write it in the reason with no link.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/interlock/interlock.js` and `interlock.css`. The page needs `tokens.css` and a theme. Load the script in `<head>`, or anywhere before the button can be pressed: until it runs, `aria-disabled` blocks nothing.

```html
<link rel="stylesheet" href="interlock.css">
<p id="licence">Cover photo licence: missing</p>
<inter-lock>
  <button type="button" aria-disabled="true">Publish</button>
  <p data-interlock-reason>Held by <a href="#licence">the cover photo licence</a>.</p>
</inter-lock>
<script src="interlock.js"></script>
```

A lock holds every button inside it, outside the reason, that has `aria-disabled="true"`. The one you press nudges and the line starts from it, each held one is described by the reason, and the other buttons work as usual, without that description. A button belongs to its nearest `<inter-lock>`. A lock appended empty by a script starts working once it is filled.

A held button's clicks, Enter and Space are stopped before its own listeners and any bubbling listener further up; a capture listener your page puts on an ancestor, `document` or `window` runs first and still sees them. Also stopped is form submission, both by the button and by Enter in a field when it is the form's default button. A script that calls `form.requestSubmit()` or `form.submit()` itself is not stopped, and neither is Enter in a form whose default button is some other button.

The blockers are the `#id` links in the reason; `href="#"` is not one, and two links to one id are one blocker. A link to an id that is not there throws on load. If a blocker disappears later, the next press reports the error, announces the reason and marks the rest. The button, the reason and the blockers may be re-rendered at any time.

## Clearing

- `await el.release()`: the shackle opens, the line and marks fade, then `aria-disabled` is removed from every held button in the lock, including one added while it played, even one written as held: hold a new button after the promise resolves. Change the reason text after it resolves too.
- Removing `aria-disabled` yourself also works, and drops the marks at once. Set it to `"true"` to hold again.
- To keep a button held through a `release()` that is playing, write `aria-disabled="true"` on it while it plays. The piece tells the two apart by that write: a button that is only re-rendered, its markup still saying `aria-disabled="true"`, is freed. A framework that rewrites the same value on an existing button counts as holding it. Calling `release()` again lifts such a hold: the latest call wins, and a write made before it does not count.
- When only some blockers clear, rewrite the reason with the links that are left.

## Behaviour

- Several links: every blocker is marked, the line runs to the first one that is wholly in view, and the announcement starts with how many there are.
- A blocker that is off screen, scrolled out of a box, hidden, or covered at its middle or a corner (a sticky header, a dialog's backdrop) gets no line, and nothing scrolls for you. Following the link travels there and the mark is waiting.
- The line keeps off text, controls, pictures, ARIA sliders, meters and the like, and the other marks. It cannot see shapes drawn only with CSS backgrounds or borders, or text inside shadow roots. If there is no such way, which is common on a narrow screen, only the blocker is marked. It never runs off screen, or out of a modal dialog or open popover the button is in. It is also left out when more than 5,000 runs of text or 1,000 controls and pictures are on screen at once, or when the page (or that dialog or popover) holds more than 12,000 text nodes, counting white space, on screen or not.
- On a narrow screen another blocker's lock may move to the other side to let the line past.
- A blocker that can take focus shows a double ring while it is focused and marked. A focus style of yours with an id in its selector wins over it.
- A reason that only changes its words, such as a countdown, leaves the press playing. It starts again when the blockers change.
- The mark stays until focus or a click goes somewhere other than the control, the reason or a blocker, or the block clears.

## Knobs

- `no-line`: mark the blockers without the line, for a busy page.
- `--interlock-line` (ink), `--interlock-line-width` (1.5px), `--interlock-mark` (bad). The last is read on the blocker, so set it on an ancestor of both.
- `--dur-2` scales all the timing (240ms is 1x), and `--ease-out` shapes it, so a stepped theme moves in steps.
- `interlock.route(from, targets, obstacles, bounds, unit)` returns `{ points, target }` or `null`, with no DOM.

The durations are this piece's own design values: 60 ms out, 100 ms held, 90 ms back, 220 ms for the line.

## Accessibility and motion

The button stays focusable and `aria-describedby` ties it to the reason, which is always visible. A press announces the reason once through `role="status"` and never moves focus. The line and locks are `aria-hidden`; the reason text is their twin. The mark is an outline and a lock shape, so it does not rest on colour, and the held button is dashed.

Under reduced motion, or in a theme with no motion (brutalist), there is no nudge and the line and marks appear at once. In forced colours the line, lock and outline use system colours. It works inside a scaled ancestor and follows resizes, scrolls and layout changes while the mark is up, including a CSS transition or animation once it ends. Removing the element removes its marks and listeners.

The line is drawn inside the element, so an ancestor of it with `overflow: hidden` clips it.

## Source

- [Why This Signal Lever Won't Move](https://www.youtube.com/watch?v=G7E2pZrNqxo), an animated diagram of a signal box: from about 121.9 to 122.8 s the padlock over the signal lever turns red and reads LOCKED, and no lever moves from 120 to 123 s. Nobody is shown pulling the lever; only the lock flash shows the attempt.
- [SVR S&T's signal box simulator](https://svrsig.org/software/SigBoxVirt.htm) says a locked element "turns red and only moves a small amount so that the source of the locking can be determined". That describes its optional animated mechanical-locking window.
