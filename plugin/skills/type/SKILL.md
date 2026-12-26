---
name: type
description: Typography pieces for web pages, dashboards and reports that follow the theme's fonts and tokens: a type specimen sheet, headlines fitted to their container, numbers whose weight tracks a live value, drop caps, sidenotes, pull quotes and small caps, decimal-aligned data tables with units and fractions, a sentence that inks in on scroll, words keyed to a figure, popover footnotes, middle truncation of long ids and paths, numbered cross-references, linkable clauses for terms and policies, and a type tester. Use when a user asks to improve typography, present or compare fonts, make a headline fill the width, typeset an article, make numbers in a table line up, shorten a long id or path, number figures and references, or lay out terms or a policy. No build step, no dependencies.
---

# type

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Font facts that change what you write
Checked 2026-12-24 in Chromium against the files Google Fonts serves:

- None of the faces tried had oldstyle figures, slashed zero or true small caps, so those CSS properties do nothing or get imitated. Self-host a full font file if the design needs them.
- `tabular-nums` does not work in Fraunces, Instrument Serif or Libre Franklin. Set columns and live values in `--font-mono`.
- A weight can only slide if the font was requested as a range (`wght@300..800`). Single weights step.

| Piece | What it does | Files in `${CLAUDE_SKILL_DIR}/pieces/<piece>/` |
|---|---|---|
| type-specimen | Measured specimen sheet of any theme | `type-specimen.js`, `.css` |
| fit-headline | One line that fills its container; balanced fluid headings | `fit-headline.js`, `.css` |
| live-weight | Weight follows a live number; hover weight without layout shift | `live-weight.js`, `.css` |
| editorial | Drop cap, small caps, pull quote, captions, sidenotes | `editorial.css` |
| data-numerals | Decimal alignment, units, fractions, figure classes | `data-numerals.js`, `.css` |
| kinetic-line | A sentence that inks in word by word on scroll | `kinetic-line.js`, `.css` |
| figure-words | Words in prose keyed to parts of a figure | `figure-words.js`, `.css` |
| footnote-pop | Footnotes that open beside their marker | `footnote-pop.js`, `.css` |
| type-tester | Try your own words in a loaded face, with size, weight and features | `type-tester.js`, `.css` |
| margin-marks | A pen circle, underline, bracket or arrow on a phrase, with a note; needs materials/pen-stroke | `margin-marks.css`, `.js` |
| title-lockup | A page head of name, title and dates told apart by size and tone | `title-lockup.css` |
| mid-truncate | Long ids, paths and URLs cut in the middle; full text still copies | `mid-truncate.js`, `.css` |
| xref | Figure, table and section numbers, written into references | `xref.js`, `.css` |
| clauses | Numbered nested clauses, each with a link | `clauses.js`, `.css` |

## Install a piece

1. Read the piece's README and copy the files it names.
2. Provide the tokens: include `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` (and a theme), or map the project's variables onto the names the piece reads: `--font-display`, `--font-body`, `--font-mono`, `--weight-display`, `--weight-strong`, `--weight-body`, `--leading`, `--leading-tight`, `--tracking-display`, `--text-xs` to `--text-3xl`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--line-strong`, `--accent`.
3. Load the fonts. A theme file's first comment has its Google Fonts URL.
4. Look at the result with the real fonts loaded and at a phone width.

## Taste rules

- One display treatment per view: a fitted headline, a drop cap or a kinetic line, not all three.
- Fit short lines only. Two fitted lines in one lockup should differ clearly in size.
- Weight and motion repeat what the number already says. Never make them the only signal.
- Keep running text near 45-90 characters a line; widen margins, not the column.
- Tabular figures for data, proportional figures in sentences.

