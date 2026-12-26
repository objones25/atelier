# Showcase pages: gallery, atlas, artifact

These rules cover the pages that present the library: `plugin/gallery/index.html`, `plugin/gallery/atlas.html` and the single-file artifact bundle. They come from the owner's reviews. Each rule says what was rejected, so the reason travels with it.

## What the owner rejected

- **A sidebar** holding explanation text, kit lists and controls. It wasted space and read as a docs page. Put chrome in a small floating overlay and explanations behind a "?" popover.
- **Clicking through to see a piece.** An "open the demo" button, or a page per piece, made browsing tedious. Hovering or focusing any piece shows a live preview within about 150 ms. Clicking opens the demo in place, in an overlay with previous and next.
- **Everything boxy.** Rectangular cards, buttons, menus and inputs everywhere. Use the theme's shape tokens (`--corner-shape-*`), round and orbital controls, radial or arc menus, and frames that suit the content. Keep a rectangle only when the thing is a card or a screen.
- **Uniform units.** Every piece drawn as the same moon or the same card. Give each kit its own kind of object or form, varied within the kit by a seeded hash, so the whole thing has range.
- **Gimmick metaphors in place of a dashboard.** A salon wall of framed pictures was rejected for the main gallery: "I want a dashboard. I just want it to be visually interesting." The front page is a real dashboard, built from the library's own pieces, with one large preview stage.
- **Plain grids for "show all".** Grids with headings like "layouts, 20" were called boring. Show a set as something to explore, such as the fleet-review ring with live screens, or a hand of cards fanned out across all 16 themes.
- **Small, weak hero visuals.** Sprites of 15–25px and blob nebulae had no presence. Each region gets one large hero object with detail, depth and light. The default view is composed like a game's title screen.
- **Native form widgets pasted on a designed scene.** A `<datalist>` dropdown covered half the atlas. Build search as a custom combobox: grouped results, live thumbnails for pieces, and tokens shown as their value (a colour swatch, a duration bar, an easing curve, a type sample).
- **Chrome that clashes with the scene.** A light, paper-theme input on deep space. Overlay chrome takes the scene's language, and the page theme tints only the accent.
- **A different shape on every panel.** On the dashboard, an octagon QA panel, arched and notched kit tiles, and stamp-shaped pills were "shapes I don't love". Variety means each theme has its own shape language, not that each element on one page gets a different shape. Showcase shells (the dashboard and Dialects, in `plugin/gallery/shell.css`) use one plain modern radius. The theme's `--corner-shape-*` tokens apply only inside themed content, such as the stage demo and tile previews.
- **Retro and skeuomorphic chrome on the dashboard.** A split-flap counter, dog-eared slab buttons, 16 differently shaped theme pills, and kit tiles each in another theme with nixie tubes. The owner asked for "more modern". The dashboard shell is a modern product UI: one neutral ramp, a clean sans, one radius, hairlines and one accent. It doesn't change with the theme. The theme applies only to the content shown (the stage demo, tile previews and the atlas mini-map). Atelier's retro pieces belong in the stage as content, not in the chrome.
- **Broken data shown as text.** "undefined: 159 pages" in the QA panel. Never render a missing value. Show the real value, or leave the slot out.
- **Inconsistent names.** "connector-lines" next to "Docs page". Always show the manifest's display name.

## Bar for done

- Judge against "would someone show this to a friend" or "would it sit on a title screen", not "does it pass QA". QA passing is required but proves nothing about taste.
- Previews never crop demo content. A shaped bezel goes around the demo at its real aspect ratio. Sparse demos zoom to their first meaningful content, or to `data-preview-focus`.
- Panels never overlap at any viewport. Check 1024, 1180 and 1280 wide and 720 and 800 tall as well as 1440 and 390, because the dashboard's kit row covered the QA panel at an in-between size that neither default width showed.
- Labels never collide or clip. Show labels for the hovered item, its neighbours and the largest few, each with a small backing.
- Unslop rules still apply to chrome: sentence case, no uppercase tracked labels, one accent, and no glow on controls. A realistic scene, such as stars, nebulae or a black hole, is content, not decoration, so glow and starfields are allowed inside it.
- Every visual page keeps an accessible path. A focusable, visually hidden list of every kit and piece mirrors the canvas, which is `aria-hidden`. Full keyboard support, reduced motion (a still image with crossfades), and a measured frame time.

## Process

- **Checkpoint before polish.** A builder sends the coordinator screenshots at rest, on hover and in search at 1440, with an honest self-critique, then waits for feedback. The owner should never be the first to see a broken state.
- The coordinator looks at every screenshot before showing the owner, and names what is still wrong.
- Diagnose a defect at the size it is drawn before sending anyone to fix it. "Domes miss the heads" was read off a 1440 overview where the heads were a few pixels; at full size every dome fit, and a builder spent its first item failing to reproduce it.
- The default view never pays for detail that only a zoomed view shows. Fifteen creature portraits drawn at load blocked the atlas for 12 s under software WebGL. Draw such detail on zoom, hover or focus, cache it per theme, and draw at most the one hero at load.
- A placeholder shown until detail is drawn is part of the default view, and is judged like any hero. Flat silhouettes read as a sticker sheet beside lit objects.
- Fix the owner's core ask first. On the atlas that was "hover and see what it looks like", ahead of composition polish.
