# Color systems, typography and style worlds

Research notes for a plain HTML/CSS/JS design library. Sources were opened on 2026-12-24.
"Proposal" marks a design choice of mine rather than a sourced fact.

## 0. The idea worth building

A library of **worlds**, not of components. Each world is a small token file that fills one shared
contract, so any component can be re-skinned by changing one attribute. (Proposal.)

```
contract:  --bg --surface --ink --muted --line --accent --on-accent
           --font-display --font-text --font-data
           --radius --rule --grain
world:     [data-world="riso"] { ...the tokens... }
```

Extras that would make it more than a theme switcher:

- **Seed from content.** Hash a page title to a hue (`hue = hash % 360`). Recipe 1 passes its contrast check at every hue, so a random seed cannot break text.
- **Ship the proof.** Each color skill carries a script that sweeps all hues and asserts contrast (section 1.6).
- **A world is more than colors.** Give each one a rule style, a number style, a texture and one signature layout move (section 3).

## 1. Color

### 1.1 OKLCH basics

- OKLCH is the polar form of Oklab: lightness L, chroma C, hue h ([MDN oklch()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch)).
- OKLCH hue angles differ from HSL's. Red is about 41deg in CIELab-style spaces where HSL has 0deg (same MDN page).
- Chroma has no fixed upper bound. In practice sRGB and P3 stay below about 0.37, and the maximum varies by hue and lightness. Out-of-gamut values are mapped or clipped by the browser ([Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl), 2024).

### 1.2 CSS functions and support

Versions from the [web platform status API](https://api.webstatus.dev/v1/features/relative-color) (swap the feature id), as of 2026-12-24.

| Feature | Status | Chrome / Firefox / Safari |
|---|---|---|
| `oklab()`/`oklch()` | Baseline widely | 111 / 113 / 15.4 |
| `color-mix()` | Baseline widely | 111 / 113 / 16.2 |
| `light-dark()` | Baseline widely | 123 / 120 / 17.5 |
| relative color syntax | Baseline newly (2024-09) | 125 / 128 / 18 |
| `contrast-color()` | Baseline newly (2026-04) | 147 / 146 / 26 |
| `text-wrap: balance` | Baseline widely | 114 / 121 / 17.5 |
| `text-wrap: pretty` | Limited | 117 / none / 26 |

- [Relative color](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Colors/Using_relative_colors): channels resolve to numbers, so write `calc(l + 0.1)`, not `calc(l + 10%)`.
- [`color-mix()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/color-mix) defaults to `oklab`; polar spaces default to `shorter hue`.
- [`light-dark()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/light-dark) picks by the used `color-scheme`, so set `color-scheme: light dark`.
- [`contrast-color()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/contrast-color) returns only white or black. MDN warns mid-tone backgrounds can still be unreadable.

### 1.3 Contrast: WCAG 2 and APCA

- WCAG 2.2 AA: 4.5:1 for text, 3:1 for large text (18pt, or 14pt bold) ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)).
- APCA levels ([APCA in a Nutshell](https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell)): Lc 90 preferred for body text, 75 minimum for body, 60 for other content text, 45 for large heavy text, 30 floor for any text, 15 floor for non-text.
- The same page says WCAG 2 overstates contrast for dark colors.
- **APCA is not a standard.** The WCAG 3 draft says "The contrast algorithm used in WCAG 3 is yet to be determined" ([W3C draft](https://www.w3.org/TR/wcag-3.0/); [Roselli, April 2026](http://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html)). APCA's own page still calls itself the candidate.
- Library rule (proposal): gate on WCAG 2, use APCA only as a second opinion, especially in dark mode.

### 1.4 How the big systems build ramps

**Radix** gives 12 steps one job each ([scale docs](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)):
1-2 app backgrounds; 3-5 component fill (rest, hover, active); 6-8 borders (quiet, interactive, strong/focus);
9-10 solid and solid hover; 11-12 low and high contrast text, guaranteed Lc 60 and Lc 90 on step 2.
Sky, mint, lime, yellow and amber take dark text on step 9. Copy this role map even if you generate your own values.

**Tailwind v4** has 11 steps (50-950) defined in OKLCH ([docs](https://tailwindcss.com/docs/colors)). Its neutral lightness ladder is a ready-made L curve:
98.5, 97, 92.2, 87, 70.8, 55.6, 43.9, 37.1, 26.9, 20.5, 14.5 (%).
In its blue ramp chroma peaks at step 600 (0.245) and hue drifts from about 255 to 268 as it darkens.

**Material 3** starts from one source color, derives five key colors, and picks roles by tone, where tone difference sets contrast ([concept doc](https://github.com/material-foundation/material-color-utilities/blob/main/concepts/dynamic_color_scheme.md)).
The TonalSpot variant in [dynamic_scheme.ts](https://github.com/material-foundation/material-color-utilities/blob/main/typescript/dynamiccolor/dynamic_scheme.ts) uses HCT chroma: primary 36, secondary 16, tertiary 24 at hue+60, neutral 6, neutral variant 8. That file also has newer spec versions that may override these.

**Apple** names dynamic colors by purpose (label to quaternary label, system and grouped backgrounds in primary/secondary/tertiary), supplies light, dark and increased-contrast values, and says not to hard-code them ([HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)).

### 1.5 Generator algorithms

- **Fixed ladder** (simplest): constant L per step, chroma scaled by a factor, hue from the seed. Recipe 1.
- **Contrast-driven** ([Matt Ström](https://mattstromawn.com/writing/generating-color-palettes/)): for step n in 0..1, target ratio `e^(3.04n)` against the background, solve for luminance, convert to OKHsl lightness. Chroma follows a parabola peaking mid-scale; hue is `base + 5(1-n)`.
- Tools to borrow from: [Leonardo](https://github.com/adobe/leonardo) (colors from a target ratio), [apcach](https://github.com/antiflasher/apcach) (same idea for APCA, JS), [Harmony](https://github.com/evilmartians/harmony) (OKLCH + APCA palette with P3).

### 1.6 Contrast proof for Recipe 1

Script: [ramp_contrast.py](ramp_contrast.py).
I swept every integer hue and seed chroma 0 to 0.37, converting to sRGB both by clipping and by chroma reduction.
Worst-case WCAG ratios: light ink 15.17, muted 6.15, accent on bg 4.58, text on accent 4.58; dark ink 15.50, muted 7.63, accent 8.38, text on accent 8.38.
An accent lightness of 0.52 failed (4.23), so it is 0.50. P3 rendering was not tested. Status colors use the same L and C as the accent, so the hue sweep covers them.

## 2. Type

### 2.1 Verified families

Names and axes read from [Google Fonts metadata](https://fonts.google.com/metadata/fonts). Use the names exactly. The "Good for" column is my judgment.

| Family | Axes | Good for |
|---|---|---|
| Fraunces | SOFT, WONK, opsz 9-144, wght | warm editorial display |
| Newsreader | opsz 6-72, wght | news, long reading |
| Literata | opsz 7-72, wght | book text |
| Source Serif 4 | opsz 8-60, wght | neutral serif text |
| Instrument Serif | static | tall display, one weight |
| Libre Caslon Text | static | old-style text |
| Shippori Mincho / Zen Old Mincho | static | Japanese serif |
| Zen Kaku Gothic New | static | Japanese sans |
| Archivo | wdth 62-125, wght | Swiss, wide/narrow contrast |
| Instrument Sans | wdth 75-100, wght | tight UI sans |
| Bricolage Grotesque | opsz, wdth, wght | characterful headlines |
| Schibsted Grotesk | wght 400-900 | news sans |
| Familjen Grotesk | wght 400-700 | quiet grotesk |
| Anybody | wdth 50-150, wght | poster extremes |
| Big Shoulders | opsz, wght | condensed signage |
| Libre Franklin | wght | 20th century gothic |
| Public Sans | wght | plain institutional |
| Atkinson Hyperlegible Next | wght 200-800 | legibility |
| Google Sans Flex | ROND, opsz, slnt, wdth, wght | one file, many voices |
| Science Gothic | CTRS, slnt, wdth 50-200, wght | instrument panels |
| Recursive | CASL, CRSV, MONO, slnt, wght | sans-to-mono in one file |
| Martian Mono | wdth, wght | wide technical mono |
| IBM Plex Mono | static | 70s/corporate data |
| Fragment Mono | static | Helvetica-like mono |
| Sometype Mono / Courier Prime | wght / static | typewriter |
| B612 / B612 Mono | static | cockpit-style UI |
| VT323 | static | terminal |
| Sixtyfour / Workbench | BLED, SCAN | scanline display |
| Doto | ROND, wght | dot matrix |
| Redaction | static (400, 700) | degraded photocopy look; new on Google Fonts 2026-10-28 |

Not on Google Fonts, available on Fontsource, OFL: [Departure Mono](https://api.fontsource.org/v1/fonts/departure-mono) (400), [Commit Mono](https://api.fontsource.org/v1/fonts/commit-mono) (200-700), [Monaspace Neon](https://api.fontsource.org/v1/fonts/monaspace-neon) (200-800).

### 2.2 Pairings that avoid the default Inter look (proposal)

| Display | Text | Data | Mood |
|---|---|---|---|
| Fraunces | Instrument Sans | Fragment Mono | warm editorial |
| Instrument Serif | Familjen Grotesk | Martian Mono | gallery |
| Archivo (wdth 125, 800) | Archivo (100, 400) | IBM Plex Mono | Swiss, one superfamily |
| Bricolage Grotesque | Newsreader | Sometype Mono | magazine |
| Big Shoulders | Public Sans | B612 Mono | signage, instrument |
| Shippori Mincho | Zen Kaku Gothic New | Fragment Mono | Japanese quiet |
| Redaction | Literata | Courier Prime | archive, dossier |

### 2.3 Sizing and wrapping

- Web body text 15-25px, line spacing 120-145%, 45-90 characters per line ([Butterick](https://practicaltypography.com/summary-of-key-rules.html)).
- Fluid sizes: `clamp(min, rem + vw, max)`. Keep a rem part and rem bounds so text still scales under zoom; test at 200% ([MDN clamp()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/clamp)). Background on fluid scales: [Utopia](https://utopia.fyi/blog/designing-with-fluid-type-scales).
- `text-wrap: balance` for headings; it only applies up to 6 lines in Chromium, 10 in Firefox. `pretty` for body; it costs more and Firefox lacks it ([MDN text-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-wrap)).
- Use `font-variant-numeric: tabular-nums` for data columns ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-variant-numeric)).

## 3. Style worlds

Palette, type, texture and layout are proposals unless a link sits beside them. Hex values are starting points and are **not contrast-checked**. Reference links show the source of a trait or a live example; inspect them by eye before copying a look.

### 3.1 Swiss / International
- Sourced: grid, asymmetric layout, sans-serif, flush left ragged right ([Wikipedia](https://en.wikipedia.org/wiki/International_Typographic_Style)).
- Palette: white, black, one signal red `#e2231a`. Type: Archivo.
- Texture: none. Signature: 12-column grid visible in alignment, huge numeral hanging in the left column, heavy top rules.

### 3.2 Editorial serif / Tufte
- Sourced: sidenotes, graphics integrated with text, off-white `#fffff8` with `#111111`, ET Book type ([Tufte CSS](https://edwardtufte.github.io/tufte-css/)).
- Type: Newsreader or Literata (ET Book if self-hosted). Accent: oxblood `#7a1f1f`.
- Signature: 60/40 text and margin-note split, small caps lead-ins, sparklines inline.

### 3.3 Brutalist web
- Sourced: content readable on all screens, only links and buttons respond to clicks, decoration only when needed ([brutalist-web.design](https://brutalist-web.design/)).
- Palette: `#fff`, `#000`, link blue `#0000ee`. Type: system fonts, or Courier Prime.
- Signature: browser-default structure, visible 1px borders, underlined links, no radius or shadow.

### 3.4 Terminal / phosphor
- Sourced: P1 phosphor is green, P3 amber, P4 white ([monochrome monitor](https://en.wikipedia.org/wiki/Monochrome_monitor)). Live effect reference: [cool-retro-term](https://github.com/Swordfish90/cool-retro-term).
- Palette: `#0a0f0a` with `#4cff7a`, or `#120c02` with `#ffb000`. Type: VT323, Departure Mono.
- Texture: scanlines via `repeating-linear-gradient`, soft `text-shadow` glow. Signature: character-cell grid (`ch` units), box-drawing rules, block cursor (respect `prefers-reduced-motion`).

### 3.5 Risograph print
- Sourced: stencil duplicator, spot color drums, soy or rice bran ink, misregistration as a known artifact ([Risograph](https://en.wikipedia.org/wiki/Risograph)). Ink hexes from [riso-colors.json](https://github.com/mattdesl/riso-colors/blob/master/riso-colors.json): Fluorescent Pink `#ff48b0`, Blue `#0078bf`, Federal Blue `#3d5588`, Yellow `#ffe800`, Green `#00a95c`, Bright Red `#f15060`.
- Paper `#f4efe3`. Type: Anybody or Bricolage Grotesque.
- Signature: two inks only, overprint with `multiply`, 1-3px offset duplicate, grain. Recipe 3.

### 3.6 Blueprint / technical drawing
- Sourced: white lines on blue, from the cyanotype process (Prussian blue) ([Blueprint](https://en.wikipedia.org/wiki/Blueprint)); drawings use standardized lettering ([technical lettering](https://en.wikipedia.org/wiki/Technical_lettering)).
- Palette: `#0f3a6b`, `#e8f1ff`, faint grid. Type: Martian Mono, or B612 Mono; uppercase labels.
- Signature: title block bottom right, dimension lines with arrowheads, two line weights, 8px/40px grid background.

### 3.7 E-ink / low-tech
- Sourced: electronic paper reflects ambient light like ink on paper ([Electronic paper](https://en.wikipedia.org/wiki/Electronic_paper)). The solar-powered Low-tech Magazine uses default typefaces, no logo and dithered images ([about](https://solar.lowtechmagazine.com/about/the-solar-website/)).
- Palette: `#e9e7e1`, `#222`, grays only. Type: system serif or Literata.
- Signature: 1-bit dithered images, no transitions, page-turn pagination, a visible "page weight" figure.

### 3.8 Museum label
- Sourced: V&A hierarchy is intro panel 150-180 words, section panel 130-150, object label 50-60, group label 70-80 ([V&A guide](https://www.vam.ac.uk/blog/wp-content/uploads/VA_Gallery-Text-Writing-Guidelines_online_Web.pdf)). The Canadian Museum for Human Rights pairs Utopia titles with Univers body ([standards](https://id.humanrights.ca/graphic-standards-for-exhibits/text-hierarchy-and-readability/)).
- Palette: warm wall gray `#dcd8d0`, card white, ink `#1d1b19`. Type: Source Serif 4 titles, Libre Franklin body.
- Signature: one object, one card; title, maker, date, medium, then prose; enforced word budgets; very large margins.

### 3.9 Scientific instrument
- Sourced: Dieter Rams's "less, but better" and unobtrusive approach ([Wikipedia](https://en.wikipedia.org/wiki/Dieter_Rams)). Live example: [teenage engineering OP-1](https://www.teenage.engineering/products/op-1).
- Palette: `#d9d9d4` panel, black, one orange `#ff5a00`. Type: Science Gothic or Big Shoulders labels, B612 Mono readouts.
- Signature: every control labelled, tick scales, tabular figures, modules separated by hairlines.

### 3.10 1970s data annual report
- Sourced: supergraphics, large painted stripes and shapes, surged in the 1970s ([Wikipedia](https://en.wikipedia.org/wiki/Supergraphics)). The [1975 NASA Graphics Standards Manual](https://standardsmanual.com/products/nasa-graphics-standards-manual) is a primary artifact of the decade's corporate system design.
- Palette: cream `#f1e6cf`, brown `#4a2c1d`, orange `#d9622b`, mustard `#e0a526`, teal `#2f6f6a`. Type: Libre Franklin 900, IBM Plex Mono.
- Signature: concentric stripe bands that turn into the chart, oversized percentages, ruled financial tables.

### 3.11 Japanese quiet
- Sourced: wabi-sabi principles include kanso (simplicity) and fukinsei (asymmetry, irregularity) ([Japanese aesthetics](https://en.wikipedia.org/wiki/Japanese_aesthetics)).
- Palette: kinari `#f3eee2`, sumi `#2b2b2b`, one vermilion `#c8462d`. Type: Shippori Mincho, Zen Kaku Gothic New.
- Signature: most of the viewport empty, off-center placement, optional `writing-mode: vertical-rl` heading, no boxes.

### 3.12 Newspaper
- Sourced: multi-column layouts separated by gutters or thin column rules ([Column](https://en.wikipedia.org/wiki/Column_(typography))).
- Palette: newsprint `#eeebe2`, ink `#1a1a1a`. Type: Newsreader, Schibsted Grotesk kickers.
- Signature: masthead with dateline, `columns` with `column-rule`, drop cap, headline sizes by story rank.

## Recipes

All three were written against the MDN pages above and run in headless Chrome, where every token and property resolved. Firefox and Safari were not tried.

### Recipe 1: seed to semantic roles, light and dark

```css
:root {
  color-scheme: light dark; /* force with light or dark on any element */
  --seed: oklch(60% 0.15 250); /* change only this */

  --bg: light-dark(
    oklch(from var(--seed) 0.985 min(calc(c * 0.08), 0.012) h),
    oklch(from var(--seed) 0.17 min(calc(c * 0.12), 0.02) h));
  --ink: light-dark(
    oklch(from var(--seed) 0.25 min(calc(c * 0.25), 0.04) h),
    oklch(from var(--seed) 0.93 min(calc(c * 0.12), 0.02) h));
  --muted: light-dark(
    oklch(from var(--seed) 0.48 min(calc(c * 0.25), 0.04) h),
    oklch(from var(--seed) 0.72 min(calc(c * 0.2), 0.03) h));
  --accent: light-dark(
    oklch(from var(--seed) 0.50 min(c, 0.19) h),
    oklch(from var(--seed) 0.76 min(calc(c * 0.8), 0.14) h));
  --on-accent: light-dark(
    oklch(from var(--seed) 0.985 min(calc(c * 0.08), 0.012) h),
    oklch(from var(--seed) 0.17 min(calc(c * 0.12), 0.02) h));

  /* decorative mixes, not for text */
  --surface: color-mix(in oklab, var(--bg), var(--ink) 4%);
  --line: color-mix(in oklab, var(--bg), var(--ink) 18%);

  /* status: same lightness and chroma, fixed hue */
  --danger: oklch(from var(--accent) l c 25);
  --ok: oklch(from var(--accent) l c 150);
  --warn: oklch(from var(--accent) l c 85);
}
body { background: var(--bg); color: var(--ink); }
.button { background: var(--accent); color: var(--on-accent); }
.button:hover { background: color-mix(in oklab, var(--accent), var(--ink) 12%); }
```

The contrast numbers in 1.6 cover these text pairs on `--bg`, not on `--surface` or the hover fill.
Derived variables resolve on `:root`; to re-seed a subtree, put the whole block on a class that the subtree also carries.

### Recipe 2: fluid scale and wrapping

Ratio 1.2 at a 360px viewport to 1.333 at 1240px, base 16px to 18px.

```css
:root {
  --step--1: clamp(0.8333rem, 0.829rem + 0.0193vw, 0.844rem);
  --step-0: clamp(1rem, 0.9489rem + 0.227vw, 1.125rem);
  --step-1: clamp(1.2rem, 1.077rem + 0.545vw, 1.5rem);
  --step-2: clamp(1.44rem, 1.211rem + 1.02vw, 1.999rem);
  --step-3: clamp(1.728rem, 1.345rem + 1.7vw, 2.665rem);
  --step-4: clamp(2.074rem, 1.469rem + 2.69vw, 3.552rem);
  --step-5: clamp(2.488rem, 1.569rem + 4.08vw, 4.735rem);
}
body { font-size: var(--step-0); line-height: 1.45; }
h1 { font-size: var(--step-5); line-height: 1.05; }
h2 { font-size: var(--step-3); line-height: 1.15; }
h1, h2, h3, figcaption, blockquote { text-wrap: balance; }
p, li { text-wrap: pretty; max-width: 66ch; }
small { font-size: var(--step--1); }
td.num { font-variant-numeric: tabular-nums; text-align: right; }
```

### Recipe 3: riso world with overprint and grain

```css
[data-world="riso"] {
  color-scheme: light;
  --paper: #f4efe3;
  --ink-a: #3d5588; /* Federal Blue */
  --ink-b: #ff48b0; /* Fluorescent Pink */
  background-color: var(--paper);
  /* feTurbulence noise as a tiled SVG, no image file */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.12'/%3E%3C/svg%3E");
  color: var(--ink-a);
}
[data-world="riso"] .overprint { position: relative; isolation: isolate; }
[data-world="riso"] .overprint::after {
  content: attr(data-text) / ""; /* empty alt text: not read twice */
  position: absolute;
  inset: 0;
  translate: 3px 2px;
  color: var(--ink-b);
  mix-blend-mode: multiply;
  pointer-events: none;
}
```

```html
<main data-world="riso"><h1 class="overprint" data-text="Two inks">Two inks</h1></main>
```

Federal Blue carries the body text; keep pink for large display and shapes.
References: [mix-blend-mode](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/mix-blend-mode), [feTurbulence](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/feTurbulence).

## Not checked

- Style world hex values (other than riso inks and Tufte's) and font pairings are untested for contrast and by eye.
- Fontshare and other non-OFL foundries were not reviewed. Font files were not downloaded or rendered.
