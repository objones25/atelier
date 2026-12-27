---
name: motion
description: Motion for dashboards, apps and reports that follows the theme's own easing and durations: spring easings, staggered entrances, scroll reveals, view-transition reorder and card-to-detail morphs, a list that becomes a ruler beside the open item, a table that turns into a chart, a site map that closes into a breadcrumb, live table re-sorting, a circular theme switch, print-registration entrances, rolling KPI digits, skeleton-to-content handoffs, inline saved confirmations, button and card hover and press states, movement along an SVG path, and fading highlights on live data that changed. Use when a user asks to add animation or transitions, make an interface feel less static, or show what changed in live data. No build step, no dependencies.
---

# motion

Motion here answers a question: where did it go, what changed, what just arrived. If it answers none, leave it out.

| Piece | What it does | Files in `${CLAUDE_SKILL_DIR}/pieces/<piece>/` |
|---|---|---|
| spring-lab | Physical springs as `linear()` easings, stepped under steps() themes | `spring-lab.js`, `.css` |
| stagger-in | Entrances: `data-stagger` cascade on load, `data-reveal` and reading bar on scroll | `stagger-in.css` |
| view-morph | Reorder and card-to-detail morphs | `view-morph.js`, `.css` |
| digit-roll | `<digit-roll>` KPI odometer | `digit-roll.js`, `.css` |
| change-wake | Fading marks on text that just changed | `change-wake.js`, `.css` |
| rank-shift | Live re-sorting rows that slide and show places moved | `rank-shift.js`, `.css` |
| press-registration | Entrance where two ink plates snap into register | `press-registration.css` |
| theme-wipe | Theme switch as a circle from the clicked button | `theme-wipe.js`, `.css` |
| load-handoff | Skeleton to content without a jump | `load-handoff.js`, `.css` |
| saved-confirm | "Saved" tick on the control that saved, announced politely | `saved-confirm.js`, `.css` |
| press-feel | Hover and press for buttons and cards, per theme | `press-feel.css` |
| draw-in | Draws the lines of an SVG once, in order, when it scrolls into view | `draw-in.css`, `.js` |
| label-morph | A changed button label keeps its shared letters and cross-fades the rest | `label-morph.css`, `.js` |
| page-morph | A list title becomes the detail page heading across a real page load | `page-morph.css`, `.js` |
| index-ruler | Opening an item closes its list into a ruler of ticks that stays beside it | `index-ruler.css`, `.js` |
| figure-walk | A table's figures slide along their rows to become the labels of a chart, and back | `figure-walk.css`, `.js` |
| map-trail | An open site map closes into the breadcrumb of the page chosen | `map-trail.css`, `.js` |
| route-follow | Puts something on an SVG path by share of its length, or moves it at constant speed, facing the way it goes | `route-follow.css`, `.js` |

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Install a piece

1. Read the piece's README and copy the files it names. None needs `atelier.js`.
2. Provide the tokens: include `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` (and a theme), or map the project's variables onto the names the piece reads, mainly `--ease-out`, `--ease-in-out`, `--ease-spring`, `--dur-1`, `--dur-3`, `--dur-4`, `--ink`, `--accent`, `--accent-soft`. For example `:root { --accent: var(--brand-primary); --dur-3: 300ms; }`.
3. Zero the `--dur-*` tokens under `prefers-reduced-motion: reduce` if you define your own.
4. Check the result with reduced motion on.

## Taste rules

- One entrance effect per view. Do not stack stagger-in and press-registration on the same element.
- Reordering: rank-shift for data that re-sorts on its own, view-morph for a change the user made.
- Opening an item: index-ruler when people read an ordered list one after another, view-morph for a single card, page-morph across real page loads.
- Entrances play on first arrival, not on every data refresh. For refreshes use change-wake or digit-roll.
- Springs are for movement. Fade and color use `--ease-out`.
- Do not hardcode curves or durations; the theme sets the motion character, including stepped motion in phosphor and eink.
- Keep interactive feedback under `--dur-2`. Nothing should make the user wait.
- Never loop motion that carries no information.
