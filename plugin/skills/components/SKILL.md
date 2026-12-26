---
name: components
description: Use when building or restyling the everyday parts of an app or dashboard so they stop looking generic - command palette, keyboard-shortcut chips and a "?" shortcut sheet, sidebar navigation, file upload drop zone, toasts, data tables, undo or hold-to-confirm for destructive buttons, form validation, live log tail, side-by-side diff, dropdown menu and tooltip, segmented control and tabs, loading skeletons, empty and error states, bulk actions, filters, code blocks, comparisons, file trees, task lists, session timeout, undo history. Vanilla HTML/CSS/JS, keyboard-complete, themed only through atelier tokens.
---

# Atelier components

Pieces for the parts of an app people touch all day. No build step, no dependencies. Each takes its character from the theme around it: swiss is hard edges and red, riso offset shadows, nocturne soft depth, phosphor a terminal.

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Pieces

| Piece | What it does | Files in `${CLAUDE_SKILL_DIR}/pieces/<name>/` |
|---|---|---|
| command-palette | Fuzzy-ranked actions on a `<dialog>` | `command-palette.css`, `.js` |
| key-hint | Keycaps that sink while the real key is held | `key-hint.css`, `.js` |
| toast-stack | Popover toasts that also write a history | `toast-stack.css`, `.js` |
| log-tail | Follows new lines, pauses on scroll-up, counts the missed | `log-tail.css`, `.js` |
| diff-view | Side by side, unified when narrow | `diff-view.css`, `.js` |
| anchor-menu | Menu and tooltip on CSS anchor positioning, with fallback | `anchor-menu.css`, `.js` |
| view-switch | Segmented control and tabs with a sliding marker | `view-switch.css`, `.js` |
| data-table | Sort, keyboard row selection, shift-range, inline edit, sticky header | `data-table.css`, `.js` |
| undo-action | Acts at once with Undo in a toast; hold-to-confirm for the irreversible | `undo-action.css`, `.js` and toast-stack |
| form-check | Validates after leaving a field, summary with links on submit | `form-check.css`, `.js` |
| nav-rail | Folding sidebar groups, current page, collapsed rail of short labels | `nav-rail.css`, `.js` |
| shortcut-sheet | "?" overlay that lists and binds the palette's actions | `shortcut-sheet.css`, `.js` and key-hint |
| file-drop | Upload with progress, cancel, retry and a stated reason for refusal | `file-drop.css`, `.js` |
| ghost-tile | Loading, empty and failed states shaped by the tile's own markup | `ghost-tile.css`, `.js` |
| action-bar | Bulk actions for the rows selected in a table or list | `action-bar.css`, `.js` |
| answer-review | "Check your answers" list with a Change link per row | `answer-review.css`, `.js` |
| cite-box | Citations or credit lines you write, each with a copy button | `cite-box.css`, `.js` |
| code-block | Code with filename, copy button and synced language tabs | `code-block.css`, `.js` |
| compare-ab | Two states of one form: switch, copy across, list the differences | `compare-ab.css`, `.js` and view-switch css |
| compare-table | Plans or options side by side, one feature per row | `compare-table.css`, `.js` |
| compare-wipe | Before and after images with a draggable divider | `compare-wipe.css`, `.js` |
| date-phrase | "3 days ago" with the exact date on focus, for feeds and logs | `date-phrase.css`, `.js` |
| file-tree | Editor-style folding tree with change words per file | `file-tree.css`, `.js` |
| filter-bar | Search and facet chips to narrow a table or list | `filter-bar.css`, `.js` |
| history-chain | Who held something and when, gaps shown as rows | `history-chain.css` |
| link-peek | Preview card for in-site links on hover or focus | `link-peek.css`, `.js` |
| paint-grid | Drag to paint quiet hours or maintenance windows | `paint-grid.css`, `.js` |
| param-list | API fields or props with types, defaults, nesting and anchors | `param-list.css`, `.js` |
| range-filter | Two-thumb range over a histogram that counts the rows kept | `range-filter.css`, `.js` |
| report-table | Read-only report table with units in headers and pinned row names | `report-table.css` |
| scrub-number | A number in a sentence the reader drags to recompute others | `scrub-number.css`, `.js` |
| status-tag | State label with a shape per state | `status-tag.css` |
| task-list | Tasks with statuses, done in any order over several visits | `task-list.css`, `.js` and status-tag |
| timeout-warning | Modal before a server session ends, offering to keep it | `timeout-warning.css`, `.js` |
| tune-panel | Dense inspector of draggable values with reset and copy | `tune-panel.css`, `.js` and scrub-number |
| undo-history | List of changes; pick one to go back or forward to it | `undo-history.css`, `.js` |
| radial-menu | Pie menu of wedges around a button or the right-click point | `radial-menu.css`, `.js` |
| fan-menu | Add or share actions that spring out along an arc | `fan-menu.css`, `.js` |
| folder-tabs | Tabs with curved or angled shoulders that join their panel | `folder-tabs.css`, `.js` |
| speech-bubble | Popover with a tail that stays on its button | `speech-bubble.css`, `.js` |
| installation-view | One large picture at a time with a count, thumbnails and a credited caption | `installation-view.css`, `.js` |
| nav-sheet | A menu button that opens a full-width panel of links and captioned figures | `nav-sheet.css`, `.js` |
| peek-swap | A tile that crossfades to a second view on hover or focus | `peek-swap.css`, `.js` |
| run-status | Start and end dates as "Opens", "Now open", "Last chance" or "Closed" | `run-status.css`, `.js` |
| scroll-edge | Fades the edge of a scroll box only while there is more that way | `scroll-edge.css` |
| sheet-drawer | A bottom or side `<dialog>` that can be flicked shut | `sheet-drawer.css`, `.js` |
| tray-steps | A two to four step confirmation in a bottom tray | `tray-steps.css`, `.js` |

## Install a piece

1. Read the piece's section (its README, `${CLAUDE_SKILL_DIR}/pieces/<name>/README.md`), then copy its current `.css` and `.js` into the project.
2. Load `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css` and one file from `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/themes/`, and set `data-theme` on `<html>` or a section. If the project has its own variables, map them instead, for example `:root { --bg: var(--app-background); --ink: var(--app-text); --accent: var(--app-brand); }`. Every token the piece's CSS reads must be defined, and text on `--accent` must reach 4.5:1 as `--accent-ink`.
3. Scripts are classic scripts that set one global each (`commandPalette`, `keyHint`, `toastStack`, `logTail`, `diffView`, `anchorMenu`/`anchorTip`, `viewTabs`, `ghostTile`, `dataTable`, `undoActions`/`holdAction`, `formCheck`, `navRail`, `shortcutSheet`, `fileDrop`, `actionBar`, `answerReview`, `citeBox`, `codeBlock`, `compareTable`, `compareWipe`, `datePhrase`, `fileTree`, `filterBar`, `linkPeek`, `paramList`, `taskList`, `undoHistory`). compare-ab, paint-grid, range-filter, scrub-number, timeout-warning and tune-panel are custom elements. Load them before the code that calls them.
4. Feed them the project's real data and verbs. Call `destroy()` when a framework unmounts the element.

## Taste rules

- One accent fill per region: the primary button, the selected row, the marker.
- Reversible actions get Undo, never a confirm dialog. Keep hold-to-confirm for what can't be undone.
- Keep one action list and give it to both command-palette and shortcut-sheet.
- Name the action on the control: "Roll back production", not "Confirm".
- Errors say what happened and what to do next, and they stay on screen.
- No open animation on anything used many times an hour.
- Shadows and radii come from the theme. Don't add your own.
- Status is a word or shape first; colour only repeats it.
- Put key hints next to actions people repeat, nowhere else.

## Check

