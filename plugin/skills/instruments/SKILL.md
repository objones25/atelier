---
name: instruments
description: Physical-object widgets for showing live state in web dashboards and apps (split-flap departure board, seven-segment and nixie readouts, analog dial gauge, strip-chart recorder, receipt-printer run log, punch-card feature-flag matrix, flight-strip job queue, ticker tape, latching annunciator alarm panel, peak-hold level meter, mechanical tally counter, a two-clock countdown that can hold). Use when a page shows status, a hero number, a live signal, a run log, a job queue, alarms or boolean flags and should feel like an instrument rather than another card grid.
---

# atelier instruments

Custom elements with no dependencies and no build step. They read only atelier tokens, so they look like brass and glass in nocturne, green on black in phosphor and ink on paper in paper.

| Piece | Use it for | API | Files |
|---|---|---|---|
| split-flap | a few status rows that change rarely | `el.value = [rows]` | `${CLAUDE_SKILL_DIR}/pieces/split-flap/` |
| digit-readout | one number read from across the room | `el.value = 42` | `${CLAUDE_SKILL_DIR}/pieces/digit-readout/` |
| dial-gauge | a bounded value with named zones | `el.value = 37.2` | `${CLAUDE_SKILL_DIR}/pieces/dial-gauge/` |
| strip-chart | a live signal and what happened when; a silent source is shown as stopped (`expires` sets how long that takes) | `el.push(v)`, `el.mark(text)` | `${CLAUDE_SKILL_DIR}/pieces/strip-chart/` |
| receipt-log | a run itemized with a total | `el.push({text, right, kind})` | `${CLAUDE_SKILL_DIR}/pieces/receipt-log/` |
| punch-card | booleans in two dimensions | `el.value`, `change` event | `${CLAUDE_SKILL_DIR}/pieces/punch-card/` |
| flight-strip | a job queue with bays and reordering | `el.jobs`, `el.move(id, bay)` | `${CLAUDE_SKILL_DIR}/pieces/flight-strip/` |
| ticker-tape | ambient events or prices | `el.items`, `el.push(item)` | `${CLAUDE_SKILL_DIR}/pieces/ticker-tape/` |
| annunciator | alarms that latch until acknowledged (`<annunciator-panel>`) | `el.set(id, on)` | `${CLAUDE_SKILL_DIR}/pieces/annunciator/` |
| level-meter | jittery levels with a held peak | `el.value = [..]` | `${CLAUDE_SKILL_DIR}/pieces/level-meter/` |
| tally-counter | a count that goes up | `el.increment()` | `${CLAUDE_SKILL_DIR}/pieces/tally-counter/` |
| departure-list | what leaves next, with delays and countdown | `<departure-list>` | `${CLAUDE_SKILL_DIR}/pieces/departure-list/` |
| hold-count | a countdown to a promised time that can pause: wall time, work left and how late (`<hold-count>`) | `el.hold(reason)`, `el.resume()` | `${CLAUDE_SKILL_DIR}/pieces/hold-count/` |
| dial-knob | a setting nudged by feel | `dialKnob(el)` | `${CLAUDE_SKILL_DIR}/pieces/dial-knob/` |
| tick-ruler | a time, version or step on a scale with real units | `el.value`, `input` and `change` events | `${CLAUDE_SKILL_DIR}/pieces/tick-ruler/` |

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Install

1. Copy `${CLAUDE_SKILL_DIR}/assets/instrument.js` and the chosen piece's `.js` and `.css` into the project.
2. Provide the tokens: include atelier `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css`, or define the tokens the piece's CSS and JS read (`grep -o 'var(--[a-z0-9-]*' <piece>.css`; strip-chart and dial-gauge also need `--frame`, `--ease-out`, `--dur-2`, `--font-mono`, `--accent`) from the project's own variables, e.g. `--accent: var(--brand)`. Set `color-scheme: dark` on dark surfaces, because several pieces use `light-dark()`.
3. Load `instrument.js` before the piece script, then feed it real data through the API. Each piece README has a paste-ready snippet.
4. In frameworks, set properties on the element ref; `push()` works only once the element is in the document.

## Taste rules

- One hero instrument per screen. A wall of dials is noise; use charts for comparison.
- Match the object to the data: flaps for rare changes, pen and paper for continuous signals, receipt for a sequence with a sum.
- Always label with units, and name zones with words.
- Do not add glow or chrome gradients. The only sound is the tally counter's opt-in click. The material comes from the theme.
- Never fake liveness: no random jitter on a needle or pen to look busy.
