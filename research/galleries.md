# Contemporary museums and galleries: exhibition pages, listings, viewing rooms

Opened on 2026-12-25 in headless Chromium at 1280x800. I looked at screenshots over a few scroll positions, read computed type and transition styles, and ran hover tests on some listings. I did not record video, so motion claims rest on computed styles and timed screenshots. Narrow screens and keyboard behaviour on these sites were not checked.

## What the sites share

- **The name is the page.** Whitney sets [name, title and "Through Jan 18, 2027"](https://whitney.org/exhibitions/coumba-samba) at one size (90px on 76.5px, weight 400); only the date is grey. White Cube sets [the artist at 68px and the title at 43px, both weight 300](https://www.whitecube.com/gallery-exhibitions/anselm-kiefer-bermondsey-2026). Gagosian pairs [a 75px condensed uppercase name with a 30px serif title](https://gagosian.com/exhibitions/2026/georg-baselitz-meine-schule/).
- **Hierarchy comes from size and grey, rarely from colour or boxes.** Zwirner, Lisson, Gagosian, Pace and Dia listings have no card borders or shadows.
- **Hover is small.** Gagosian fades the hovered image to 0.35 and its caption to grey over 0.3s. [Fondation Cartier](https://www.fondationcartier.com/en) fades a heading to 50% over 0.3s. [Serpentine](https://www.serpentinegalleries.org/whats-on/) scales the image to 1.1 over 0.25s and drops the underline. [Lisson](https://lisson.com/exhibitions) brings in an "Explore" link under the caption. [MoMA](https://www.moma.org/calendar/exhibitions) showed no style change on the block I hovered.
- **Time is always stated as a status**: "Through", "Last chance", "Now Open", "Coming Soon", "Extended through".
- **Line art:** I saw hairline rules and drawn arrows (Stedelijk, Serpentine), and no stroke-drawing animation on any page. This territory does not fill that gap much.

## Proposed new pieces, ranked

Shared build rules for all of them: tokens only, knobs as `var()` fallbacks, `--dur-*` for timing, a `prefers-reduced-motion` branch where anything moves, and content readable without script.

### 1. `run-status` (components)
Takes a start and end date and prints "Opens 30 Jan", "Now open", "Through 24 Jan", "Last chance" or "Closed", and can group a list into current, upcoming and past.

- **Seen:** [Whitney listing](https://whitney.org/exhibitions) ("Last chance" above the title, "Opens Jan 30, 2027" under Upcoming); [MoMA current exhibitions](https://www.moma.org/calendar/exhibitions) ("Last chance / Through Jan 24, 2027"); [Serpentine](https://www.serpentinegalleries.org/whats-on/) ("Now Open" and "Coming Soon" tags); [Dia filters](https://www.diaart.org/exhibition/exhibitions-projects) (All on view and upcoming, Just opened, Long-term, Permanent sites, Upcoming, Past).
- **Why good:** the reader needs "can I still see it", and a raw date range makes them work it out. The same need exists for releases, offers, CFPs, maintenance windows and licences. `date-phrase` gives one relative age and `date-span` draws soft historical dates; neither classifies a run.
- **Build:** `<run-status><time datetime="2026-11-25">..</time> to <time datetime="2027-01-24">..</time></run-status>`. Knobs `--run-status-soon` (accent) and attribute `last-days` (default 14). Dates are calendar days in the reader's zone, as in `date-phrase`. Authored dates remain as the fallback. State is words, never colour alone. No motion.
- **Slop risk:** low, unless it becomes a coloured pill on every row. Set it as plain text.

### 2. `title-lockup` (type, plain CSS)
A page head where name, title and dates are all large and separated by tone or weight.

- **Seen:** the three pages in the first bullet above; [Zwirner listing](https://www.davidzwirner.com/exhibitions) (black name, grey title at the same size); [MoMA exhibition head](https://www.moma.org/calendar/exhibitions/5912) (80px name, 40px title, then status).
- **Why good:** project, release, report and case-study heads get three facts read in order without an eyebrow label or a subtitle in small type.
- **Build:** `<header class="title-lockup">` with an `h1` holding `<span>` name and `<span>` title, then `<p>` with `<time>`. Variants `--stacked-equal` (Whitney: one size, third line `--ink-3`) and `--stepped` (name `--text-3xl`, title `--text-2xl`). Size with `clamp()` and container units; `text-wrap: balance`. Keep the whole name and title inside the `h1`.
- **Slop risk:** large type over a full-bleed photo with a scrim reads as a template. Put it on the ground colour.

### 3. `bar-list` (layouts)
An index of full-width ruled rows: large uppercase title, a thumbnail set inline with the words, an arrow, then the dates. A title too long for the row slides along on hover or focus.

- **Seen:** [Stedelijk "Now at the Stedelijk"](https://www.stedelijk.nl/en/whats-on), current and upcoming lists. Rows have 4px top and bottom borders. On hover the title strip translates left with `transform 3.5s cubic-bezier(0.455, 0.03, 0.515, 0.955)`. In my test it had not slid back 1.6s after the pointer left.
- **Why good:** it stays scannable at 10 items, needs no card grid, and suits a portfolio's project index, a docs home or a report contents page. The overflow motion reveals text that is actually cut off.
- **Build:** `<ol class="bar-list">` of `<a>` rows; CSS grid, `img` with `height: 1em`, `alt=""`. About 30 lines of JS set `--bar-list-shift` to `scrollWidth - clientWidth` only when the title overflows; the transition runs on `:hover` and `:focus-visible` and reverses on leave. Duration scales with the distance (`--bar-list-speed`, px per second), bounded. Reduced motion and touch: wrap the title instead. The full title stays in the DOM once.
- **Slop risk:** a marquee that runs by itself. Move only on intent and only when text is clipped.

### 4. `installation-view` (components)
One large image at a time with previous and next, a "2 / 5" count, optional thumbnails and a caption with credit.

- **Seen:** [Lisson "Installation views"](https://lisson.com/exhibitions/myth-migration) (near full width, "1 / 5" under it); [White Cube](https://www.whitecube.com/gallery-exhibitions/anselm-kiefer-bermondsey-2026) (centre slide with neighbours cut off at both edges, round arrows); [Gagosian](https://gagosian.com/exhibitions/2026/georg-baselitz-meine-schule/) (thumbnail strip, expand button, "Artwork (c) ... Photo: ..." credit); [Hauser viewing room](https://www.hauserwirth.com/viewing-room/louise-bourgeois-sculptures-and-works-on-paper/) ("1 / 7" with thumbnails of one work).
- **Why good:** screenshots in a case study or before-release views get full attention, with a count so the reader knows how many remain. `compare-wipe` compares two; nothing pages through a set.
- **Build:** `<ol>` of `<figure>` with `scroll-snap-type: x mandatory`, so it swipes and scrolls with no script. JS adds two buttons, the count and thumbnail buttons with `aria-current`. Arrow keys when focused. Smooth scroll only under `no-preference`. No autoplay. Cap at 40 slides. Keep every figure's alt and caption.
- **Slop risk:** autoplay, dots only, or a crop that cuts the work. Use `object-fit: contain` on `--surface-2`.

### 5. `viewing-room` (layouts, plain CSS)
A paced sequence: a short passage about one item, then the item large with its caption block beside it, repeated, with wide gaps.

- **Seen:** [Hauser & Wirth viewing room for Louise Bourgeois](https://www.hauserwirth.com/viewing-room/louise-bourgeois-sculptures-and-works-on-paper/): a centred column of text, then image left and name, title, year, material and size right. The [viewing room index](https://www.hauserwirth.com/viewing-room/) alternates text and image sides.
- **Why good:** a portfolio or product walk-through where each item gets one screen. `step-figure` keeps one figure and changes its state; `long-read` keeps prose primary.
- **Build:** `<section class="viewing-room">` of `<article>` each with a `<p>`, a `<figure>` and a `<dl>`. Grid with container query; stacks under 42rem. Knobs `--viewing-room-gap` (`--space-8`), `--viewing-room-mat`. No script, no scroll effects.
- **Slop risk:** alternating image and text is also the generic SaaS feature layout. It works here because each block has real caption facts; without them, do not use it.

### 6. `work-list` (layouts)
A numbered checklist of items with thumbnail and a fixed caption order, switchable between grid and compact rows.

- **Seen:** Gagosian ["Works Exhibited"](https://gagosian.com/exhibitions/2026/georg-baselitz-meine-schule/) and the "List" switch on [its exhibitions index](https://gagosian.com/exhibitions/); Zwirner ["Checklist"](https://www.davidzwirner.com/exhibitions/2026/rose-wylie-napoleon-and-wild-flowers) in the exhibition nav; White Cube "List of Works" and "Featured Works".
- **Why good:** deliverables, figures, models or parts listed with the same facts each time. `data-table` is for many columns; this is for things you identify by sight.
- **Build:** `<ol class="work-list">` of `<figure>` with `<figcaption><b>maker</b> <cite>title</cite>, year <br> details</figcaption>`; `view-switch` toggles a `data-view`. Both views are the same DOM. No motion.
- **Slop risk:** becomes a card grid if given borders and shadows. Keep it bare.

### 7. `jump-bar` (components)
A thin sticky bar of in-page sections for one long page, with the current section marked, and optionally one action pinned at the bottom.

- **Seen:** [Zwirner](https://www.davidzwirner.com/exhibitions/2026/rose-wylie-napoleon-and-wild-flowers) (Explore, Checklist, Installation Views; sticky "Inquire" at the bottom); [Gagosian](https://gagosian.com/exhibitions/2026/georg-baselitz-meine-schule/) (Installation Views, Works, About); [Lisson](https://lisson.com/exhibitions/myth-migration) (bar that starts near the bottom of the screen and sticks at the top); [Whitney](https://whitney.org/exhibitions) (Current, Upcoming, Online, Public art, Archive).
- **Why good:** `settings-page` has a scroll spy and `docs-page` a side list; report and record pages have nothing portable.
- **Build:** `<nav aria-label="On this page">` of anchors, `position: sticky`; IntersectionObserver sets `aria-current="location"`. Mark with an underline and weight. `scroll-margin-top` on targets. Horizontal scroll when narrow. Instant jumps under reduced motion.
- **Slop risk:** a floating blurred pill. Use a flat bar with one hairline.

### 8. `exhibit-split` (layouts, plain CSS)
A banner row split into a flat colour title panel and an image, each entry with its own colour.

- **Seen:** [MoMA listing](https://www.moma.org/calendar/exhibitions): green, pink and teal panels, title top left, "Last chance / Through ..." bottom left.
- **Why good:** a strong listing where text never sits on the picture, so contrast is fixed. Good for projects or report sections.
- **Build:** `<a class="exhibit-split">` grid; panel colour from `--exhibit-split-hue: var(--viz-1)` mixed with `--surface` so `--ink` passes in every theme. `--reverse` modifier. Stacks when narrow. Verify contrast per theme.
- **Slop risk:** a rainbow. Use only where the colour identifies the entry and repeats on its detail page.

### 9. `motion-switch` (components)
A footer checkbox for "Reduced motion" (and theme) that the whole page obeys.

- **Seen:** the footer of the [Whitney exhibition page](https://whitney.org/exhibitions/coumba-samba) has "Dark" and "Reduced motion" controls.
- **Why good:** people who do not set the OS preference can still stop motion. The library's animated pieces would gain one shared off switch.
- **Build:** native checkbox; sets `data-motion="reduce"` on `<html>`, which zeroes `--dur-*` in tokens.css; `atelier.reducedMotion()` reads the attribute too. Persist in `localStorage`. **Catch:** pieces that use only the CSS media query would ignore it, so this needs a pass across the library. Without that pass, do not ship it.
- **Slop risk:** none; the risk is a switch that only half works.

### 10. `wall-text` (type, plain CSS)
Exhibition wall-text setting: one large standfirst, then a narrow small column, then a grey credit line.

- **Seen:** [Hauser "Max Ernst. Deep Time"](https://www.hauserwirth.com/hauser-wirth-exhibitions/max-ernst-deep-time/) (28px on 36px lede, then small grey-toned body); [Stedelijk Kusama](https://www.stedelijk.nl/en/exhibitions/yayoi-kusama-en) (27px lede); [MoMA](https://www.moma.org/calendar/exhibitions/5912) (curator and sponsor credits in light grey after the text).
- **Why good:** summary first for report and project intros, with credits that stay out of the way.
- **Build:** `.wall-text__lede`, `__body` (measure 34rem), `__credit` (`--ink-3`, which passes 4.5:1; do not go lighter as MoMA appears to).
- **Slop risk:** low. It overlaps `editorial`; consider adding it there.

### 11. `rule-arrow` (type, plain CSS with inline SVG)
A hairline arrow that follows a link or heads a row, drawn in `currentColor` at the text's stroke weight.

- **Seen:** [Stedelijk rows](https://www.stedelijk.nl/en/whats-on) (arrow between title and dates); [Serpentine "What's On"](https://www.serpentinegalleries.org/whats-on/) (three large line arrows under the heading); [White Cube](https://www.whitecube.com/exhibitions/london) and [Hauser](https://www.hauserwirth.com/hauser-wirth-exhibitions/) ("Visit exhibition", "Learn more" with arrows).
- **Why good:** one consistent line mark in place of font glyph arrows that differ by face.
- **Build:** SVG with `vector-effect: non-scaling-stroke`, `aria-hidden`. Optional draw-on-hover with `stroke-dashoffset` is **my idea, not seen on these sites**; off under reduced motion.
- **Slop risk:** arrows on every link. Use one per row or section.

### Looked at and left out
- A responsive scattered-letter logotype (Stedelijk footer): distinctive identity art, not to be copied.
- Full-bleed hero with centred title over the work (Lisson, Hauser, White Cube): needs exceptional photography and is weak for dashboards or docs.
- Hero video or slideshow that runs by itself (Cartier home): motion without a reader's intent.

## Proposed themes

Both sets pass all 23 pairs in `scripts/check.mjs` (run against these token blocks; lowest margin 1.29x for vitrine, 1.66x for affiche). Both Google Fonts URLs returned 200. Neither has been rendered on the demos.

### `vitrine`: the commercial gallery's white room
Near-white wall, black text, hairlines, one ultramarine used only for focus and active state, very large regular-weight display, long air between blocks. Closest existing theme is swiss; vitrine differs by light weights, no red, no heavy rule, larger spacing and a slow expo-out ease (White Cube uses `cubic-bezier(0.19, 1, 0.22, 1)` at 0.5s).

```css
/* vitrine: a commercial gallery's white room.
   https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..700&family=DM+Mono:wght@400;500&display=swap */
[data-theme="vitrine"] {
  color-scheme: light;
  --bg: oklch(99.4% 0.002 90); --surface: oklch(100% 0 0); --surface-2: oklch(96% 0.003 90);
  --ink: oklch(17% 0 0); --ink-2: oklch(36% 0 0); --ink-3: oklch(50% 0 0);
  --line: oklch(90% 0.003 90); --line-strong: oklch(60% 0 0);
  --accent: oklch(40% 0.17 265); --accent-ink: oklch(99% 0 0); --accent-soft: oklch(94% 0.025 265); --focus: oklch(40% 0.17 265);
  --good: oklch(48% 0.11 150); --warn: oklch(53% 0.11 70); --bad: oklch(50% 0.18 27);
  --viz-1: oklch(40% 0.17 265); --viz-2: oklch(56% 0.14 45); --viz-3: oklch(55% 0.09 175); --viz-4: oklch(52% 0.13 340); --viz-5: oklch(58% 0.1 100); --viz-6: oklch(45% 0 0);
  --viz-seq-lo: oklch(95% 0.015 265); --viz-seq-hi: oklch(30% 0.14 265);
  --font-body: "Hanken Grotesk", system-ui, sans-serif; --font-display: "Hanken Grotesk", system-ui, sans-serif; --font-mono: "DM Mono", ui-monospace, monospace;
  --weight-strong: 600; --weight-display: 400; --tracking-display: -0.02em; --leading: 1.55; --leading-tight: 1.05;
  --text-2xl: clamp(2.25rem, 1.7rem + 2.4vw, 3.5rem); --text-3xl: clamp(3rem, 1.8rem + 5vw, 6rem);
  --space-6: 2.5rem; --space-7: 4rem; --space-8: 7rem;
  --radius-s: 0px; --radius-m: 0px; --radius-l: 0px; --border-w: 1px; --shadow-1: none; --shadow-2: 0 0 0 1px oklch(17% 0 0);
  --ease-out: cubic-bezier(0.19, 1, 0.22, 1); --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1); --ease-spring: cubic-bezier(0.19, 1, 0.22, 1);
  --dur-1: 150ms; --dur-2: 300ms; --dur-3: 500ms; --dur-4: 900ms;
  --grain-opacity: 0;
  --frame: 0 solid transparent; --heading-rule: 1px solid var(--line-strong); --heading-rule-gap: var(--space-3);
  --backdrop: none; --backdrop-size: auto; --hover-lift: 0px;
}
```

### `affiche`: the exhibition poster as a system
A flat coloured ground, black 2px rules, tight heavy grotesk, violet accent. Draws on MoMA's flat colour panels and Stedelijk's ruled rows without copying either palette or face. No existing light theme has a saturated ground.

```css
/* affiche: an exhibition poster as a system.
   https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@400..700&family=Space+Mono:wght@400;700&display=swap */
[data-theme="affiche"] {
  color-scheme: light;
  --bg: oklch(87% 0.09 178); --surface: oklch(98% 0.012 178); --surface-2: oklch(82% 0.1 178);
  --ink: oklch(15% 0.01 180); --ink-2: oklch(26% 0.02 180); --ink-3: oklch(36% 0.03 180);
  --line: oklch(15% 0.01 180); --line-strong: oklch(15% 0.01 180);
  --accent: oklch(36% 0.19 300); --accent-ink: oklch(98% 0.012 178); --accent-soft: oklch(90% 0.05 300); --focus: oklch(36% 0.19 300);
  --good: oklch(40% 0.11 145); --warn: oklch(45% 0.11 60); --bad: oklch(44% 0.18 27);
  --viz-1: oklch(36% 0.19 300); --viz-2: oklch(48% 0.17 35); --viz-3: oklch(40% 0.1 245); --viz-4: oklch(45% 0.15 355); --viz-5: oklch(44% 0.09 100); --viz-6: oklch(15% 0.01 180);
  --viz-seq-lo: oklch(93% 0.04 178); --viz-seq-hi: oklch(30% 0.12 300);
  --font-body: "Familjen Grotesk", system-ui, sans-serif; --font-display: "Familjen Grotesk", system-ui, sans-serif; --font-mono: "Space Mono", ui-monospace, monospace;
  --weight-strong: 700; --weight-display: 600; --tracking-display: -0.025em; --leading: 1.45; --leading-tight: 0.95;
  --text-2xl: clamp(2.5rem, 1.8rem + 3vw, 4rem); --text-3xl: clamp(3.5rem, 2rem + 6.5vw, 7.5rem);
  --space-6: 2rem; --space-7: 3rem; --space-8: 4rem;
  --radius-s: 0px; --radius-m: 0px; --radius-l: 0px; --border-w: 2px; --shadow-1: none; --shadow-2: none;
  --ease-out: cubic-bezier(0.25, 0.46, 0.45, 0.94); --ease-in-out: cubic-bezier(0.455, 0.03, 0.515, 0.955); --ease-spring: cubic-bezier(0.455, 0.03, 0.515, 0.955);
  --dur-1: 100ms; --dur-2: 200ms; --dur-3: 400ms; --dur-4: 1200ms;
  --grain-opacity: 0;
  --frame: var(--border-w) solid var(--line); --heading-rule: 4px solid var(--ink); --heading-rule-gap: var(--space-2);
  --backdrop: none; --backdrop-size: auto; --hover-fill: var(--ink); --hover-ink: var(--bg); --hover-lift: 0px;
}
```

Adding either also means updating the theme table, the "twelve themes" wording and the demo font URL in `gallery/demo-chrome.js`.

## Refinements to existing pieces

Demos opened locally on port 8822.

### 1. `record`: the title is too quiet to say what the page is about
In the demo, "River Ardle stage readings" is `--text-xl`, not much larger than the group headings (`--text-l`). Make `.record__title` `var(--record-title-size, var(--text-2xl))` and add `.record__subtitle` in `--ink-3` at the same size. Better: [Whitney exhibition head](https://whitney.org/exhibitions/coumba-samba), [Zwirner listing](https://www.davidzwirner.com/exhibitions).

### 2. `press-feel`: no quiet hover for image cards
Every card hover changes fill and shadow and lifts 1px, which puts a box round pictures. Add `.press-feel--quiet`: no border, fill or shadow; hover and focus fade the content to `--press-feel-quiet-opacity` (0.6) over `--dur-2`, keeping the focus ring. Better: [Gagosian index](https://gagosian.com/exhibitions/), [Fondation Cartier home](https://www.fondationcartier.com/en). Check text contrast at the faded value, or fade only the image as the safer default.

### 3. `load-handoff`: images arrive with a jump
The piece hands off text values and has no image path. Add one: hold the reserved aspect ratio and fade each `img` in after `img.decode()` over `--dur-3`, with no fade under reduced motion and the image shown if decode rejects. Gagosian declares `opacity 0.3s` on its listing images and Cartier `opacity 0.7s` ([Gagosian](https://gagosian.com/exhibitions/), [Cartier](https://www.fondationcartier.com/en)); I read the declarations and did not observe the load itself.

## Pages opened

Listings: [Tate](https://www.tate.org.uk/whats-on), [Whitney](https://whitney.org/exhibitions), [MoMA](https://www.moma.org/calendar/exhibitions), [Serpentine](https://www.serpentinegalleries.org/whats-on/), [Cartier](https://www.fondationcartier.com/en), [Stedelijk](https://www.stedelijk.nl/en/whats-on), [Dia](https://www.diaart.org/exhibition/exhibitions-projects), [Louisiana](https://louisiana.dk/en/exhibitions/), [Gagosian](https://gagosian.com/exhibitions/), [Zwirner](https://www.davidzwirner.com/exhibitions) and [past](https://www.davidzwirner.com/exhibitions/past-exhibitions), [Hauser & Wirth](https://www.hauserwirth.com/hauser-wirth-exhibitions/), [Pace](https://www.pacegallery.com/exhibitions/) (grouped by city), [Lisson](https://lisson.com/exhibitions), [White Cube](https://www.whitecube.com/exhibitions/london) and [online](https://www.whitecube.com/exhibitions/online), [Venice Biennale Arte 2026](https://www.labiennale.org/en/art/2026).

Detail pages: those linked above, plus [Pace, David Byrne](https://www.pacegallery.com/exhibitions/david-byrne-stairwell-drawings/) and a [Dia web project](https://www.diaart.org/exhibition).

Gaps:
- [Kunsthalle Basel](https://www.kunsthallebasel.ch/en/exhibitions/) served only two links to artist sites (alfatih.world, noncitizen.world), in my browser and through a second scraper. It gave no material.
- Louisiana's listing page showed an introduction and three links, with no exhibition entries at the scroll depth I captured.
- Cookie banners covered part of the Tate, Pace and Cartier screenshots.

No page text tried to give instructions.
