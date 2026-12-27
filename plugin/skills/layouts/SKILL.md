---
name: layouts
description: Use when starting a new page or app and it needs a whole-page layout - app shell with sidebar and command palette, operations dashboard grid, editorial report or long-read with sidenotes, settings or record detail page, documentation site, a wall TV status board, a public status page, a one-person shift desk, a month-end close, a public accountability report, changelog, step-by-step figure or form, record page or route diagram. Copy a template, then fill its named regions with real content and pieces from the other atelier kits. CSS grid and container queries, themed only through atelier tokens.
---

# Atelier layouts

Twenty-five layouts: page skeletons with named regions, and page or section patterns. Pick one by what the reader does, copy its CSS and markup, then fill the regions.

| Template | The reader is | Files in `${CLAUDE_SKILL_DIR}/pieces/<name>/` |
|---|---|---|
| app-shell | moving between sections of a tool all day | `app-shell.css` |
| ops-grid | watching one thing closely, with context | `ops-grid.css` |
| long-read | reading an argument once, top to bottom | `long-read.css` |
| settings-page | finding and changing one setting or detail | `settings-page.css` |
| docs-page | looking something up | `docs-page.css` |
| wall-board | glancing from across the room | `wall-board.css` |
| shift-desk | watching many readings alone, with a deadline to beat | `shift-desk.css`, plus limit-bank, threshold-curve, signal-stack (dataviz) and receipt-log (instruments) |
| month-close | closing a period in ten minutes: answer, the bridge, two tests of it | `month-close.css`, plus bridge-chart, control-chart, cohort-grid (evidence) |
| public-account | checking whether a public body keeps its promise | `public-account.css`, plus target-path, funnel-limits, forecast-record (evidence) |
| step-figure | following a process one state at a time | `step-figure.css`, `.js` |
| step-form | filling in a once-only form, one question per page | `step-form.css`, `.js`, plus form-check and answer-review |
| record | checking a fact about one service, dataset or object | `record.css` |
| status-page | finding out whether a service is down | `status-page.css`, `.js` |
| changelog | seeing what changed in which release | `changelog.css`, `.js` |
| line-diagram | asking where they are in a route or pipeline and what is left | `line-diagram.css` |
| ticket-stub | holding a booking or pass with a part to show | `ticket-stub.css` |
| bar-list | scanning an index of projects or contents | `bar-list.css`, `.js` |
| catalogue-grid | picking a product, report or asset by its picture | `catalogue-grid.css` |
| column-nav | seeing a whole small site from its masthead | `column-nav.css`, `.js` |
| connector-lines | following arrows between cards already on the page | `connector-lines.css`, `.js` |
| index-menu | choosing one of three to eight large entries with a figure | `index-menu.css` |
| iso-stack | reading the layers of a system beside an isometric drawing | `iso-stack.css`, `.js` |
| strip-map | following a long route or roadmap to scale and seeing how far along it is | `strip-map.css`, `.js`, plus route-follow (motion) and scale-bar (dataviz) |
| split-plates | opening a page on two or three full-bleed figures | `split-plates.css` |
| viewing-room | taking a collection one item at a time | `viewing-room.css` |

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Install a template

1. Pick one. Scripts: `statusPage`, `stepForm` and `changelog` are globals; step-figure is a custom element, as is strip-map. If two seem to fit, choose by the reader's main action in the table.
2. Copy its `.css`, and take the markup from its README. Keep the class names; they are the grid areas.
3. Load `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and a theme, or map the project's variables onto the tokens (`--bg`, `--surface`, `--ink`, `--line`, `--accent` and so on).
4. Fill regions with the project's real content. Each comment in the snippet names a piece that fits there; copy that piece from its own kit.
5. Check 360px, 768px, 1280px and 1920px wide: no sideways page scroll, and nothing clipped on the wall board.

## Rules

- One template per page. Don't nest a shell inside a dashboard grid.
- Remove a region rather than filling it with a placeholder, and delete its area from the grid.
- The hero region takes one instrument. A second hero means neither is.
- Change widths through the `--<template>-*` properties before editing grid areas.
- Keep DOM order equal to reading order.
