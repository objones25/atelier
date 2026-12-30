# Airlock gate

A two-stage approval drawn as an airlock cut in half. The inner hatch is shut before the outer one moves, a suited figure waits between them, a gauge shows the share of checks passed, and one bolt on the plinth stands for each check: solid is passed, a ring is pending, a cross is failed. Use it where a release or request must clear a gate before it goes out, such as a deploy approval or a data export waiting for a second person. It suits one gate shown large; for a list of many gates use a table.

It shows what the data says and approves nothing. Its one button, Replay, redraws the passage from the waiting position: the bolts seat one by one as the gauge climbs, the doors work, and if the release is out the figure floats through again. It changes no data, and the caption keeps saying what the data says while it runs.

The outer hatch does not stir until the last bolt has seated and the gauge has come to rest. When a check is taken back, the figure returns and the hatch is shut before any bolt unseats, so for a few seconds the drawing is behind the caption. Keep it at least 400 px wide; below that the bolts and the figure get hard to read.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `creature-geom.js`, `creature-base.js` and `machine-geom.js` from `${CLAUDE_PLUGIN_ROOT}/skills/creatures/assets/`, and `${CLAUDE_SKILL_DIR}/pieces/airlock-gate/airlock-gate.js`. The page also needs `tokens.css` and a theme.

```html
<script src="atelier.js"></script>
<script src="creature-geom.js"></script>
<script src="creature-base.js"></script>
<script src="machine-geom.js"></script>
<script src="airlock-gate.js"></script>

<airlock-gate style="max-width: 50rem"></airlock-gate>
<script>
  customElements.whenDefined('airlock-gate').then(() => {
    document.querySelector('airlock-gate').data = {
      label: 'v4.2.0 to production', // required
      phase: 'checking',             // waiting | checking | passed | rejected
      inner: 'shut', outer: 'shut',  // open | shut
      checks: [                      // 0 to 16; state: pending | passed | failed
        { label: 'unit tests', state: 'passed' },
        { label: 'security review', state: 'pending' },
      ],
      as_of: new Date().toISOString(), // optional; an old time marks the reading stale
    };
  });
</script>
```

- `phase`, `inner`, `outer` and `checks` may be left out or `null`. A missing door is drawn half-tone, missing checks leave the gauge without a needle, and the caption says "not reported". `data = null` shows the empty airlock captioned "No data".
- Unknown fields, unknown values, more than 16 checks, an `as_of` that is not ISO 8601 or names a day that does not exist, and `passed` with a check that has not passed all throw. The drawing then clears to "No data", so an old picture cannot pass for current.
- Both doors open, or the outer door open while the phase is not `passed`, is a fault: a bar is drawn across the chamber and the caption starts with "Fault".

## Knobs

- `stale-after` attribute: seconds after `as_of` before the reading is stale (default 300). A stale airlock stops moving and hangs a paper tag. A value that is not a number above 0 throws, and the gate shows "No data" until it is fixed.
- `--creature-ink` (`--ink`), `--creature-paper` (`--surface`), `--creature-accent` (`--accent`; only the inner handwheel takes it).
- `--creature-speed` 1 (0 holds a still), `--creature-scale`, `--creature-light` -38, `--creature-line` (stroke spacing in px, at least 3), `--creature-aspect` (3.7 / 3.07). The `paused` attribute freezes it.

After a theme change that is not a `data-theme` change, call `el.refresh()`.

## Accessibility and motion

- The drawing is `role="img"`. Its label and the caption under it give the gate's name, phase, both doors, the count of checks passed, and the names of those pending or failed. A change of data is announced once through a hidden status region; frames and Replay are not announced.
- Each state differs by shape: hatch position, a crossed bar over the outer hatch when rejected, a long bar across the chamber on a fault, a tag when stale, and solid, ring or cross bolts.
- Replay and Pause motion are buttons with a visible focus ring.
- Under `prefers-reduced-motion`, with `--creature-speed: 0` or in a theme with no motion (brutalist), it draws the current state as a still and hides both buttons. While paused, new data is drawn at once. It stops offscreen and on hidden tabs, and releases its WebGL context when removed.
- Needs WebGL2. Without it the element throws, draws nothing and offers no buttons, but the caption, label and announcements still give the whole state.
- `data` reads back as a copy that can be changed and assigned again.
- If Replay goes away while it has the keyboard, focus moves to Pause motion, or to the drawing.

## Source

- Two airtight doors that do not open at once: https://en.wikipedia.org/wiki/Airlock
- Length to diameter 1.375, from the Quest airlock's 5.5 m and 4 m: https://en.wikipedia.org/wiki/Quest_Joint_Airlock. That is a whole module's ratio applied to one chamber.
- Everything else is a design value: the hatch size and swing, the eight dogs, the order and timing of the motion, how long the pressure appears to take, and the suit. The outer hatch swings outward, up and back over its hinge, so that the way out is clear and shows in section; Quest's opens inward. The gauge reads checks passed, not a pressure.
