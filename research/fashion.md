# Fashion and luxury sites: restraint, type and motion

Rendered in headless Chromium at 1440 x 900 on 2026-12-25, with computed styles read from the DOM. Times and easings below are declared CSS values, not measurements of what a viewer perceives. Proposals do not repeat line-art.md or modern-motion.md.

## Access

- Rendered (16 pages): The Row, Lemaire (home and bags), Acne Studios (home and bags), Loewe (home and stories), Toteme (home and bags), Issey Miyake (home and news), Auralee, Margaret Howell, Our Legacy, Khaite, Studio Nicholson.
- Refused automated access, not retried: Jil Sander, COS, Bottega Veneta, Maison Margiela, SSENSE editorial, Aesop (403), Prada (protocol error), Jacquemus (maintenance page with 403).
- Hermès showed "Access is temporarily restricted" over the page. I read styles from the DOM underneath, never saw it rendered, and did not retry. For its illustrations I used [It's Nice That](https://www.itsnicethat.com/articles/linda-merad-hermes-illustration-project-090426).
- Acne (cookie wall, left unaccepted), Auralee and Issey Miyake (region dialogs) had their screenshots partly covered.
- Not tested: page-to-page transitions (no navigation was clicked through), mobile layouts.

## What the sites do

| Site | Edge margin and grid | Type and tracking | First viewport | Motion (declared) |
|---|---|---|---|---|
| [The Row](https://www.therow.com) | about 15 px; header over the photo | one family, 13 px almost everywhere, no tracking; wordmark widely spaced | 90% image, 260 characters | 0.2s ease-in-out; menu 0.5s cubic-bezier(0.645,0.045,0.355,1) |
| [Lemaire](https://www.lemaire.fr/collections/women-bags) | about 4 px; 4-up, 4 px gutters, nav in static columns | 12 px caps, 0.06em, plus a Garamond for prose; ink rgb(16,10,13) on rgb(253,251,249) | 78-89% image | color 0.3s cubic-bezier(0.5,0,0.6,1); hover slide opacity 400ms |
| [Acne Studios](https://www.acnestudios.com/us/en/bags/) | 0-4 px; 4-up, edge to edge | 12/20 px, 0.3px, mostly caps; product names rgb(0,24,168) | 73-111% image | 0.15-0.5s |
| [Loewe](https://www.loewe.com/usa/en/home) | 15-24 px; oversized wordmark overlaps the hero | 13-14 px, no tracking | 84% image, 133 characters | opacity 0.3s cubic-bezier(0,0,0.3,1), with 0.05/0.1s delays |
| [Toteme](https://toteme.com/en-us) | 32 px text inset; images split half and half, then one small centred image | 12-18 px, weight 300 | 100% image | opacity 0.3s; page veil 0.4s |
| [Issey Miyake](https://www.isseymiyake.com/en) | 30 px | 14 px caps | 72% image | text reveal: clip-path 0.65s cubic-bezier(0.23,1,0.32,1), delay 0.2-0.3s |
| [Margaret Howell](https://www.margarethowell.co.uk) | persistent left nav, wide gaps | 14 px caps, 0.2em, one grey rgb(106,105,108) | 53% image | color 0.2s; image opacity 0.5s |
| [Our Legacy](https://www.ourlegacy.com) | 60 px text inset; full-bleed blocks | 56 px, -0.01em, bold and regular of one grotesk | 90% image, 22 characters | 0.15-0.75s cubic-bezier(0.4,0,0.2,1) |
| [Khaite](https://khaite.com) | 64 px | 12 px sans, 28 px italic Galliard captions | full image or video | opacity 0.3s |
| [Studio Nicholson](https://studionicholson.com) | images bleed, white band between rows | 11-12 px, 0.03-0.08em | 83% image | opacity 0.4s cubic-bezier(0.25,0.46,0.45,0.94) |
| [Auralee](https://auralee.jp) | not judged (dialog) | 12 px, 0.7px tracking, grey rgb(108,108,108) | not judged | opacity 0.3s ease-out |
| Hermès (DOM only) | 23 px | 10 px bold caps 0.1em, 12 px body; cream rgb(252,247,241) | not seen | 0.15-0.5s; `cursor: grab` on carousels |

Common to them:

- The interface is one or two text colours; colour comes from the photographs.
- Body and nav type is 10-14 px. Hierarchy comes from space, case and position more than size. Too small for dashboards, so copy the ratios, not the pixels.
- Radius 0 and no card shadows in what I saw.
- Hover is opacity or colour over 0.2-0.5s. I saw no hover lift and no custom drawn cursor.
- In a probe 120 ms after a scroll on Lemaire, Toteme, Acne, Howell and Khaite product imagery, no sampled image had a transform entrance; Khaite and Lemaire had only a 0.3s transition on a wrapper.

## Proposed new pieces, ranked

All use tokens, `--<piece>-*` knobs as var() fallbacks, and no dependencies.

1. **catalogue-grid** (layouts, plain CSS)
   - Does: dense grid of tall tiles on a tonal plate, each with name left, value right on one baseline and a quiet second line.
   - Seen: [Lemaire bags](https://www.lemaire.fr/collections/women-bags), product grid under Filter; [Acne bags](https://www.acnestudios.com/us/en/bags/), same place.
   - Why: scans like a table while showing pictures; the 4 px gutter and shared tile background do the work of borders. Fits project, report and asset indexes.
   - Build: `<ul>` with `grid-template-columns: repeat(auto-fill, minmax(var(--catalogue-grid-min, 14rem), 1fr))`, `aspect-ratio: var(--catalogue-grid-ratio, 4/5)`, plate `var(--surface-2)`, tabular-nums value, one link per tile with a visible focus outline, required alt.
   - Slop risk: low. It becomes a generic card grid if anyone adds radius or shadow.
2. **peek-swap** (components, plain CSS)
   - Does: crossfades a tile to a second view (in use, detail, after) on hover or focus, with optional variant swatches.
   - Seen: [Lemaire bags](https://www.lemaire.fr/collections/women-bags), first tile: packshot becomes a worn photo, arrows and colour squares appear.
   - Why: a second fact about the object in the same space. compare-wipe needs a drag; this is for browsing.
   - Build: two stacked images, `transition: opacity var(--dur-3)`, `:hover, :focus-within`; on `(hover: none)` a "Second view" button with `aria-pressed`. Reduced motion swaps instantly. Both images have alt.
   - Slop risk: low if the second image adds information; none if it is a zoom.
3. **split-plates** (layouts, plain CSS)
   - Does: two or three full-bleed figures side by side with a small caption set inside a corner.
   - Seen: [Toteme home](https://toteme.com/en-us), first screen; [Studio Nicholson](https://studionicholson.com), hero; [Our Legacy](https://www.ourlegacy.com), New Arrivals blocks.
   - Why: a portfolio opener or before/after pair that needs no hero copy.
   - Build: grid with `gap: var(--split-plates-gap, 0)`, `object-fit: cover`, stacking by container query. Caption gets a solid `var(--bg)` chip unless the author opts out, because text on photos cannot be contrast-checked.
   - Slop risk: depends entirely on the images. Demo with real drawings or charts, not stock or gradients.
4. **nav-sheet** (components)
   - Does: a top-level menu that opens a full-width panel with a link column and one or two captioned figures, veiling the page.
   - Seen: [Toteme](https://toteme.com/en-us), "Women" menu: other top items grey out, page fades behind a half-opaque off-white.
   - Why: shows what is in a section before the click, for docs and product navigation. sheet-drawer is a draggable task panel; anchor-menu is a small action list.
   - Build: `<nav-sheet>` over `popover="auto"` for Esc and light dismiss, button with `aria-expanded`, veil `color-mix(in oklch, var(--bg) 50%, transparent)`, fade `var(--dur-2)`. Open on click, not hover alone.
   - Slop risk: medium. Without real figures it is an empty mega menu.
5. **column-nav** (layouts, plain CSS)
   - Does: a masthead that is the whole sitemap, in short static columns with no dropdowns.
   - Seen: [Lemaire](https://www.lemaire.fr), header; [Margaret Howell](https://www.margarethowell.co.uk), left column grouped by blank lines.
   - Why: everything is one click and visible, good for docs or portfolios with under about 20 destinations.
   - Build: grid of `<ul>`s in one `<nav>`, groups separated by space only, `aria-current="page"` underlined; below a container width it collapses into one `<details>`.
   - Slop risk: low.
6. **index-menu** (layouts)
   - Does: a list of destinations set very large and tight, with one figure beside it that follows the hovered or focused item.
   - Seen: [Our Legacy](https://www.ourlegacy.com), the menu button (screen shows list plus one image; image following hover is my addition, not observed).
   - Why: a portfolio index where type is the design.
   - Build: links with `data-figure`, figure swaps on `pointerenter` and `focus`, list at `clamp()` of `--text-3xl`, figure is supplementary and hidden on narrow screens.
   - Slop risk: medium: huge type with nothing behind it.
7. **veil-header** (layouts, plain CSS)
   - Does: a sticky header that is transparent over an opening figure and takes `var(--bg)` once content scrolls under it.
   - Seen: transparent header over imagery on [The Row](https://www.therow.com) and [Khaite](https://khaite.com). The fill-on-scroll step is my addition.
   - Why: gives a report cover or case study the full screen without losing navigation.
   - Build: `animation-timeline: scroll()` on background-color inside `@supports`; unsupported browsers and reduced motion keep it solid, which is the safe default.
   - Slop risk: low.
8. **rule-band** (layouts, plain CSS)
   - Does: two full-width hairlines holding three or four short items in equal columns.
   - Seen: [Loewe stories](https://www.loewe.com/usa/en/ct/stories), the shipping, pick-up, appointment and packaging row.
   - Why: facts or meta without four boxes. The obvious replacement for a row of small cards.
   - Build: `<dl>` with `border-block: var(--border-w) solid var(--line-strong)`, grid with auto-fit.
   - Slop risk: low, unless filled with icon plus slogan.
9. **column-picker** (components)
   - Does: a long choice set shown at once as grouped text columns in a dialog.
   - Seen: [Issey Miyake](https://www.isseymiyake.com/en), region and country dialog.
   - Why: beats a long `<select>` for regions, projects or environments.
   - Build: `<dialog>` with `columns`, `break-inside: avoid` groups, type-to-filter, current item marked with `aria-current` and a glyph.
   - Slop risk: low.
10. **plate-fade** (motion)
    - Does: images arrive by fading 300ms over a tonal plate of the right ratio, with no movement.
    - Seen: tonal tiles on [Lemaire](https://www.lemaire.fr/collections/women-bags); 0.3s opacity on [Khaite](https://khaite.com) product images.
    - Why: no layout shift and no flash of half-painted pictures.
    - Build: tiny custom element that adds a state on `img.decode()`; cached images and no-JS show at once; errors show the alt text.
    - Slop risk: low. Never stagger it.
11. **wash-under** (materials)
    - Does: a soft colour wash with grain clipped under a black line drawing, slightly off register.
    - Seen: [It's Nice That on Linda Merad's Hermès drawings](https://www.itsnicethat.com/articles/linda-merad-hermes-illustration-project-090426): pencil or ink on paper, colour and gradients added digitally. I did not see the artwork; the offset is my idea.
    - Why: makes line-art spots and empty states warm without stock illustration.
    - Build: inline SVG, fill layer under stroke layer, `--wash-under-color: var(--accent-soft)`, grain via `feTurbulence`; `aria-hidden` when decorative.
    - Slop risk: high (gradient). Only inside a closed drawn shape, never as a page background. Build only if line art ships.

## Refinements to existing pieces

Opened in kinari, swiss and museum: stagger-in, filter-bar, anchor-menu, view-switch, view-morph, editorial, compare-wipe, record.

1. **stagger-in demo, kinari.** The "Desk status" row is four boxed cards, while the theme's own header says "no boxes". Use hairline columns. Better: [Loewe stories](https://www.loewe.com/usa/en/ct/stories) service row.
2. **stagger-in README.** Add "do not reveal catalogues, tables or product grids on scroll". The entrances suit a heading or a short list; the grids probed above appear in place ([Toteme bags](https://toteme.com/en-us/collections/bags)).
3. **stagger-in.** Add `data-stagger="mask"`: opacity stays 1 and `clip-path` opens from the bottom edge over about 650ms with cubic-bezier(0.23,1,0.32,1), for headings. The current `wipe` is left to right. Timing from [Issey Miyake](https://www.isseymiyake.com/en) CSS; the direction is my choice.
4. **filter-bar.** Add `data-variant="text"`: borderless text options in a row, current one underlined, "Filter +" and "Sort by" at opposite ends. Keep the chips' accessible names and focus ring. Better: [Lemaire bags](https://www.lemaire.fr/collections/women-bags), above the grid.
5. **Token contract: small-label voice.** Howell (0.2em), Hermès (0.1em), Studio Nicholson (0.08em) and Lemaire (0.06em) get much of their character from tracked caps, which the contract cannot express. Consider `--tracking-label: 0em` and `--case-label: none` in tokens.css, set only by maison. Caveat: tracked uppercase labels everywhere are a known generated-page tell, so the default must stay off.

## Two themes

Both pass the 23 pairs from `scripts/check.mjs` computed in Chromium (lowest margin: maison 1.18x, lookbook 1.24x). Neither was viewed on a demo. Both font URLs returned HTTP 200. Status colours are kept, muted.

**maison**: warm ivory, plum-black ink that is also the accent, Garamond over a geometric sans, slow even easing. After Lemaire (which itself loads EB Garamond). Jost stands in for Brown.

```css
/* maison: a quiet atelier. Ivory, one ink, no boxes.
   https://fonts.googleapis.com/css2?family=Jost:wght@300..600&family=EB+Garamond:ital,wght@0,400..600;1,400..600&family=IBM+Plex+Mono:wght@400;500&display=swap */
[data-theme="maison"] {
  color-scheme: light;
  --bg: oklch(98.8% 0.004 70); --surface: oklch(99.6% 0.002 70); --surface-2: oklch(95.5% 0.005 70);
  --ink: oklch(17% 0.01 350); --ink-2: oklch(36% 0.008 350); --ink-3: oklch(50% 0.008 60);
  --line: oklch(90% 0.006 70); --line-strong: oklch(58% 0.008 60);
  --accent: oklch(17% 0.01 350); --accent-ink: oklch(98.8% 0.004 70); --accent-soft: oklch(93% 0.008 70); --focus: oklch(17% 0.01 350);
  --good: oklch(45% 0.07 150); --warn: oklch(50% 0.09 70); --bad: oklch(48% 0.15 27);
  --viz-1: oklch(17% 0.01 350); --viz-2: oklch(55% 0.11 45); --viz-3: oklch(50% 0.07 240); --viz-4: oklch(52% 0.07 135); --viz-5: oklch(62% 0.06 80); --viz-6: oklch(45% 0.1 20);
  --viz-seq-lo: oklch(93% 0.01 70); --viz-seq-hi: oklch(27% 0.02 350);
  --font-body: "Jost", system-ui, sans-serif; --font-display: "EB Garamond", Georgia, serif; --font-mono: "IBM Plex Mono", ui-monospace, monospace;
  --weight-display: 400; --tracking-display: 0em; --leading: 1.5; --leading-tight: 1.15;
  --space-1: 0.25rem; --space-2: 0.5rem; --space-3: 0.75rem; --space-4: 1rem; --space-5: 1.5rem; --space-6: 2.5rem; --space-7: 4rem; --space-8: 7rem;
  --ease-out: cubic-bezier(0.5, 0, 0.6, 1); --ease-in-out: cubic-bezier(0.645, 0.045, 0.355, 1);
  --dur-1: 200ms; --dur-2: 300ms; --dur-3: 400ms; --dur-4: 650ms;
  --shadow-1: none; --shadow-2: none; --grain-opacity: 0;
  --radius-s: 0px; --radius-m: 0px; --radius-l: 0px;
  --hover-lift: 0px;
}
```

**lookbook**: pure white and black, one grotesk, ultramarine for links and the active state, tight gutters. After Acne's blue product names and Our Legacy's grotesk. Instrument Sans stands in for Helvetica Now and Neue Haas. Differs from swiss by having no rules or red, a blue accent and soft easing; if that is too close, ship only maison.

```css
/* lookbook: a fashion catalogue. White, black, ultramarine, edge to edge.
   https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&family=DM+Mono:wght@400;500&display=swap */
[data-theme="lookbook"] {
  color-scheme: light;
  --bg: oklch(100% 0 0); --surface: oklch(100% 0 0); --surface-2: oklch(96.5% 0 0);
  --ink: oklch(0% 0 0); --ink-2: oklch(32% 0 0); --ink-3: oklch(50% 0 0);
  --line: oklch(91% 0 0); --line-strong: oklch(55% 0 0);
  --accent: oklch(34% 0.18 265); --accent-ink: oklch(100% 0 0); --accent-soft: oklch(94% 0.025 265); --focus: oklch(34% 0.18 265);
  --good: oklch(47% 0.12 150); --warn: oklch(52% 0.11 70); --bad: oklch(50% 0.19 27);
  --viz-1: oklch(34% 0.18 265); --viz-2: oklch(46% 0.16 27); --viz-3: oklch(55% 0.09 150); --viz-4: oklch(62% 0.11 70); --viz-5: oklch(50% 0.1 330); --viz-6: oklch(20% 0 0);
  --viz-seq-lo: oklch(94% 0.02 265); --viz-seq-hi: oklch(30% 0.17 265);
  --font-body: "Instrument Sans", "Helvetica Neue", Arial, sans-serif; --font-display: "Instrument Sans", "Helvetica Neue", Arial, sans-serif; --font-mono: "DM Mono", ui-monospace, monospace;
  --weight-display: 700; --tracking-display: -0.01em; --leading: 1.6; --leading-tight: 1.05;
  --space-1: 0.25rem; --space-2: 0.375rem; --space-3: 0.75rem; --space-4: 1rem; --space-5: 1.5rem; --space-6: 2rem; --space-7: 3.5rem; --space-8: 6rem;
  --ease-out: cubic-bezier(0.4, 0, 0.2, 1); --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
  --dur-1: 150ms; --dur-2: 250ms; --dur-3: 400ms; --dur-4: 750ms;
  --shadow-1: none; --shadow-2: none; --grain-opacity: 0;
  --radius-s: 0px; --radius-m: 0px; --radius-l: 0px;
  --hover-lift: 0px;
}
```
