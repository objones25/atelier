# Timeout warning

A modal that says a session is about to end and offers to keep it. Use it wherever the server signs people out after inactivity. Do not use it for a time limit on a task, and do not announce the limit long in advance.

## Use

Copy `timeout-warning.css` and `timeout-warning.js`.

```html
<link rel="stylesheet" href="timeout-warning.css">
<timeout-warning warn-s="120" left-s="1800" note="Your answers so far are saved."></timeout-warning>
<script src="timeout-warning.js"></script>
<script>
  const warning = document.querySelector('timeout-warning');
  // your server owns the session: put its real answer back into the countdown
  warning.addEventListener('extend', async () => {
    const response = await fetch('/session/extend', { method: 'POST', signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`session extend failed: ${response.status}`);
    warning.restart((await response.json()).left_s);
  });
  warning.addEventListener('expire', () => { location.href = '/signed-out'; });
</script>
```

The countdown is the client's copy of the server's session. If the extend call fails, the element still shows a fresh countdown, so tell the reader, or call `restart()` with the time really left. Activity that renews the session should call `restart()` too.

## Knobs

- Attributes: `warn-s` (120; at least 20), `left-s` (session length), `note` (say whether work is saved; the default says unsaved work is lost), `expired-note`.
- `restart(left_s)`: start the countdown again, with `left-s` if no number is given.
- `clock`: a function returning milliseconds, `Date.now` by default. Replace it, call `restart()`, then move time and call `tick()` to test without waiting.
- Events: `extend`, `expire`.
- CSS: `--timeout-warning-width` (30rem).

## Accessibility and motion

A native `<dialog>` opened with `showModal()`, so focus is held inside, lands on "Stay signed in" and returns where it was. The button and Escape both mean stay, with no limit on how often. The time is written and announced in whole minutes, then every 20 seconds in the last minute (a first reading between those marks, or on returning to the tab, gives the exact minutes and seconds), through a polite live region; the opening dialog is read once and the region stays empty then. The deadline is a timestamp, rechecked when the tab becomes visible, so a sleeping tab cannot drift. The browser Back button is not intercepted. No motion.

## Source

The [Home Office timeout pattern](https://design.homeoffice.gov.uk/design-system/patterns/help-users-to/manage-service-timing-out) reports: A/B research with 8 users of assistive technology found a modal alerted them faster than a warning page; counting by minutes and then 20 second steps in the last minute worked best for sighted and non-sighted users; warning in advance caused confusion; people hoped their input was saved. It asks for at least 2 minutes' warning, a level 2 heading, a statement about saved work and Escape to stay. [WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html) sets the 20 second minimum.
