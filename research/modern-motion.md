# Modern interaction motion: small, precise, physical

Researched 2026-12-25 in headless Chromium (Playwright, 1280x800). "Read" values come from served CSS or JS, computed styles or `document.getAnimations()`. I looked at screenshots, not video, so I did not watch motion frame by frame. Nothing proposed here has been built.

## What the pages do

| Page | Read there |
|---|---|
| https://linear.app | Hover colour 0.1 to 0.16s, `cubic-bezier(.25,.46,.45,.94)`. A framed hero goes from `clip-path: inset(... round)` to full bleed on `animation-timeline: scroll(root)`, gated by `prefers-reduced-motion`. |
| https://linear.app/changelog | Colour 0.1s, transform 0.12s and 0.2s. |
| https://vercel.com | Colour 0.1 to 0.15s; springs shipped as `linear()`. |
| https://rauno.me/craft/interaction-design | Essay: keyboard and very frequent actions should not animate; destructive swipes fire on release; scroll landmarks. |
| https://rauno.me/craft/minimap | A rendered ruler of ticks, taller majors and a fixed needle. |
| https://emilkowal.ski/ui/7-practical-animation-tips | Press `scale(0.97)`; no delay or animation on a second tooltip; ease-out; under 300ms. |
| https://emilkowal.ski/ui/building-a-toast-component | Transitions instead of keyframes so toasts retarget; 400ms; stack offset 14px and scale 0.05 per step; swipe velocity 0.11. |
| https://vaul.emilkowal.ski, https://emilkowal.ski/ui/building-a-drawer-component | 0.5s `cubic-bezier(.32,.72,0,1)`. Shipped JS: close above 0.4 px/ms or past 25% of height; damped over-drag. |
| https://sonner.emilkowal.ski | Computed: transform, opacity, height 0.4s `ease`. Shipped JS: dismiss at 45px or 0.11 px/ms; wrong-way drag damped. |
| https://paco.me, https://paco.me/writing | Entrance 600ms, 10px rise, 120ms steps, only under `no-preference`. Writing list dims unhovered rows to 0.4 in 0.16s. |
| https://benji.org/family-values | Trays that change height per step; button text that morphs keeping shared letters; tabs move in the direction of the tab. |
| https://arc.net | One nav pill moves with `translate` and `width` .35s `cubic-bezier(.16,1,.3,1)`. |
| https://studiodumbar.com | Project tiles arrive 200ms apart: opacity cuts in (0s), transform 200ms `cubic-bezier(0,0,0,1)`. |
| https://www.apple.com/airpods-pro/ | Colour .32s `cubic-bezier(.4,0,.6,1)`; scroll areas masked top and bottom through `--scroll-mask-*` variables. The scroll choreography is script driven and I did not extract its values. |
| https://locomotive.ca/en/work/air-inuit-careers | `cubic-bezier(.215,.61,.355,1)`; form errors unroll with `@starting-style` and `clip-path` .3s (read in the site CSS). |
| https://culturedcode.com/things/ | Little motion on the site: icon hover 0.1s, press `scale(.98)`. The app's animations are not observable there. |
| https://teenage.engineering | A 3D turn, `transform .7s cubic-bezier(.3,0,.2,1)`. |

Also opened: linear.app/method, vercel.com/design/guidelines ("Interruptible", "Never `transition: all`"), family.co, benji.org/liveline, pentagram.com/work/moss (mostly opacity .25 to .3s), and Emil's clip-path and "You don't need animations" articles.

Gaps: benji.org/morph and pentagram.com/work/mozilla returned 404. I saw no Dumbar case study, only its home page. I found no magnetic or inertial hover worth copying, so none is proposed.

## Proposed pieces, ranked

Every piece gates motion on `prefers-reduced-motion`, takes knobs as `var()` fallbacks and reads theme tokens.

### 1. sheet-drawer (components)
- **Does:** a panel from the bottom or side that can be dragged or flicked shut.
- **Seen:** https://vaul.emilkowal.ski, the "Open Drawer" demo.
- **Helps because:** the detail opens over the list the reader came from, it leaves the way it came, and a flick closes it without aiming at a small button.
- **Build:** `<sheet-drawer>` around a native `<dialog>` (focus and Esc come free). Pointer capture, `transform` set on the element itself (Emil found that updating an inherited variable lagged). Knobs `--sheet-drawer-dur: 500ms`, `--sheet-drawer-ease: var(--ease-out)` with the `.32,.72,0,1` curve noted as an option. Close above 0.4 px/ms or 25%; damp over-drag; drag only from the handle or when content is scrolled to top. Visible close button. Reduced motion: no slide; dragging still follows the finger.
- **Slop risk:** low. Skip the scaled-page background.

### 2. tray-steps (components)
- **Does:** a short multi-step confirmation in one small dialog whose height eases between steps, with a title and a back button.
- **Seen:** https://benji.org/family-values, "Simplicity through gradual revelation".
- **Helps because:** the reader keeps the page behind, sees that the step changed (heights differ) and can go back. Fits deploy, delete and export flows.
- **Build:** `<dialog>` with `<section data-step>`; height by `interpolate-size` or a measured `.animate()`; move focus to the new step's heading and announce "Step 2 of 3". Forward steps enter from the right, back from the left. Reduced motion: instant swap. Shares dialog code with #1 only if both get built.
- **Slop risk:** medium. A tray for a one-step action is a modal with extra motion.

### 3. label-morph (motion)
- **Does:** when a button label or status changes ("Continue" to "Confirm"), shared letters stay and the rest cross-fade.
- **Seen:** https://benji.org/family-values, "Fluidity through seamless transitions".
- **Helps because:** an instant swap under the pointer is easy to miss right before a committing click.
- **Build:** `<label-morph>`; keep common prefix and suffix, fade and lift the middle over `--dur-2`, ease the width. The real string sits in a hidden text node; animated spans are `aria-hidden`. Prefix/suffix only, no letter diffing. Reduced motion: instant.
- **Slop risk:** medium. Only for state changes the user caused, never a rotating hero word.

### 4. line-draw (motion)
- **Does:** SVG connectors and diagram strokes draw as they scroll into view, in reading order.
- **Seen:** https://emilkowal.ski/ui/the-magic-of-clip-path, the vertical line that grows with scroll. The line art to apply it to: the thin rounded connectors on https://linear.app above the "Signals / Documents / Issues" cards, which I saw as a still.
- **Helps because:** drawing order shows which way a flow runs. This is also the library's missing line-art motion.
- **Build:** plain CSS: `pathLength="1"`, `stroke-dasharray: 1`, `stroke-dashoffset` on `animation-timeline: view()`; arrowheads appear at the end of their path. Without support or under reduced motion the diagram is fully drawn. `<title>` and `<desc>` carry the relations. `--line-draw-width`, `--line-draw-ink: var(--line-strong)`.
- **Slop risk:** medium. Decorative squiggles drawing themselves are filler.

### 5. page-morph (motion, plain CSS)
- **Does:** a list title or thumbnail becomes the heading of the detail page, across real page loads.
- **Seen:** the principle at https://benji.org/family-values ("visible links between screens"). The technique is already item 4 in `motion-effects.md`; no site above was confirmed using it.
- **Helps because:** the reader sees which row they opened and where Back returns to. `view-morph` only covers one document.
- **Build:** `@view-transition { navigation: auto }` inside the `no-preference` query, `--dur-3`, plus a few lines to name the clicked item on `pageswap`. Unsupported browsers navigate normally.
- **Slop risk:** low.

### 6. scroll-edge (components, plain CSS)
- **Does:** a scroll box fades its top or bottom edge only when more content lies that way.
- **Seen:** https://www.apple.com/airpods-pro/ CSS (`--scroll-mask-top-color`, `--scroll-mask-bottom-color` on a scrolling panel).
- **Helps because:** clipped logs, menus and table panes say "there is more" without a permanent shadow.
- **Build:** `mask-image` gradient with two `@property` stops driven by `animation-timeline: scroll(self)`. Unsupported: no fade, scrollbar as usual. No reduced-motion concern beyond that, since it only moves with the reader. Keep the box focusable for keyboard scrolling and check the focus ring is not masked.
- **Slop risk:** low.

### 7. tick-ruler (instruments)
- **Does:** a horizontal ruler of hairline ticks under a fixed needle, scrubbed to pick a time, version or step.
- **Seen:** https://rauno.me/craft/minimap, the rendered prototype.
- **Helps because:** it shows position within the whole and the spacing of events, which a bare slider hides.
- **Build:** a scroll container with `scroll-snap`, ticks as SVG or gradient, majors labelled; `role="slider"` with arrows, PageUp, Home and `aria-valuetext`. Native momentum, so no physics code. Reduced motion: keyboard jumps are instant.
- **Slop risk:** medium. Without real units it is decoration. `outline-rail` in `portfolios.md` could reuse the look; that file had not seen the minimap rendered.

### 8. row-glide (components)
- **Does:** one highlight block slides between hovered rows of a short menu or list.
- **Seen:** the moving pill at https://arc.net (selection, in a nav). I saw no site do this on a list, so it is an extrapolation.
- **Helps because:** it keeps the eye on the active row in dense menus, and only if it keeps up.
- **Build:** one absolutely positioned element moved with `translate` and `scale` over `--dur-1`; pointer only. Keyboard moves are instant, per https://emilkowal.ski/ui/you-dont-need-animations. Reduced motion: ordinary row backgrounds.
- **Slop risk:** high. Very widely copied. Build only if a real list needs it.

### 9. frame-settle (motion, plain CSS)
- **Does:** an inset, rounded figure opens to full width as the reader scrolls to it.
- **Seen:** https://linear.app, the hero (`frameSettle` keyframes).
- **Helps because:** it hands the reader from page text to a figure that needs the whole width, such as a portfolio screenshot.
- **Build:** `clip-path: inset(0 var(--frame-settle-gutter) round var(--radius-l))` to `inset(0)` on `view()`. No layout shift. Unsupported or reduced motion: full frame.
- **Slop risk:** high on anything but one large figure per page.

### 10. turn-card (components)
- **Does:** a card with a front and back face, turned by a button.
- **Seen:** https://teenage.engineering CSS (3D turn with front, back and side faces).
- **Helps because:** a product or part keeps its identity while showing its spec sheet; front and back match how objects work.
- **Build:** `<button aria-pressed>`, `rotateY`, `backface-visibility`, `inert` on the hidden face. Reduced motion: cross-fade. Forced colors and print: both faces stacked.
- **Slop risk:** high. Hover-flip feature grids are a tell. Lowest priority.

## Refinements to existing pieces

I opened the `toast-stack`, `anchor-menu`, `press-feel`, `view-morph`, `view-switch` and `command-palette` demos on a local server. The problems below come from reading their source.

1. **toast-stack: the others jump when one leaves.** `remove()` drops the node and the grid reflows at once. Record each remaining toast's top, remove, then `.animate()` `translate` from the old position over `--dur-2`; skip under reduced motion. Better: https://emilkowal.ski/ui/building-a-toast-component, "Animations" (positions retarget).
2. **press-feel: press is a 1px nudge only.** Add `scale: var(--press-feel-scale, 0.97)` on `:active` under `no-preference`, `0.99` for `.press-feel--card`, and 1 in offset-shadow themes if the two fight. Better: https://emilkowal.ski/ui/7-practical-animation-tips, tip 1.
3. **anchor-menu: a warm tooltip skips the delay but still fades.** Set `data-instant` when shown inside `TIP_WARM_MS` and give it `transition: none`. Better: same article, tip 3.
4. **view-switch: the marker animates for arrow-key changes too.** Drop the transition when the change came from the keyboard. Optionally, on pointer changes, nudge the new tab panel in from the side of the chosen tab. Better: https://rauno.me/craft/interaction-design "Frequency & Novelty"; https://benji.org/family-values (directional tabs).
5. **digit-roll: rolls take `--dur-4` (900ms) per digit, plus stagger.** A watched KPI is unreadable for about a second. Default to `--dur-3` (480ms). Emil's guidance is under 300ms for UI (tip 6); 480 is my compromise for a value the reader is watching change.
6. **stagger-in: add `data-stagger="cut"`.** Opacity steps in with no fade and each item shifts a few px over `--dur-2`: crisp in swiss and eink. Seen on https://studiodumbar.com. The README could also advise staggering page sections, not every row, as https://paco.me does.

Not repeated here: the `view-switch` clip-path label fix and `toast-stack` swipe, which `portfolios.md` already covers.
