# Public-sector and accessibility-first design systems

Pages opened 2026-12-25. Unless a line says otherwise, the "why" is the system's own guidance, not a study. Most pattern pages publish little evidence; what they do publish is noted per item.

## Proposed new pieces, ranked

Shared conventions for all of them: colours and spacing from tokens only, knobs as `var(--piece-knob, var(--token))`, no motion unless stated (so no reduced-motion branch needed), native elements first, status never by colour alone, `:focus-visible` on every control.

### 1. `status-tag` (components)
- **Does:** a short status label with a shape per tone (good, warn, bad, neutral, pending).
- **Seen:** [GOV.UK Tag](https://design-system.service.gov.uk/components/tag/) (guidance and change notes); [Carbon status indicators](https://carbondesignsystem.com/patterns/status-indicator-pattern/) (indicator types, accessibility rules); [Atlassian Lozenge usage](https://atlassian.design/components/lozenge/usage).
- **Why:** the library has no status label; the `filter-bar` demo shows "Failed" as plain cell text. GOV.UK reports that solid dark tags were taken for buttons and clicked, and that uppercase was harder to read. Carbon asks for at least two of colour, shape and symbol.
- **Build:** plain CSS. `<span class="status-tag" data-tone="bad">Failed</span>`, shape drawn by `::before` with `mask`, text in `--ink` on a light `color-mix` of the tone. Knobs `--status-tag-tone`, `--status-tag-bg`. Never a link or button. The text is the accessible name.
- **Slop risk:** pill confetti. README: tag only the states that need attention; "Completed" can be plain text.

### 2. `answer-review` (components): summary list and check your answers
- **Does:** key, value and "Change" rows, optionally grouped in titled cards, ending in one explicit submit.
- **Seen:** [GOV.UK Summary list](https://design-system.service.gov.uk/components/summary-list/) (structure, actions, summary cards); [Check answers](https://design-system.service.gov.uk/patterns/check-answers/); [DAFF Review and submit](https://design-system.agriculture.gov.au/patterns) (listed on the index, page not opened).
- **Why:** lets a person fix a mistake before it is sent; also the right shape for a record's details, a run's config or an order. GOV.UK says it raises confidence and cuts errors but gives no data; its only cited case is a Carer's Allowance blog post, not opened here.
- **Build:** `<dl class="answer-review">` with a `div` per row, CSS grid, stacking under about 40rem. Change links carry visually hidden text ("Change name"). Missing values show "Not provided" or an "Add" link. Keep row borders: GOV.UK says removing them hurts zoom users.
- **Slop risk:** none if it stays a ruled list, not a card per field.

### 3. `timeout-warning` (components)
- **Does:** a modal that warns before a session ends and lets the person extend it.
- **Seen:** [Home Office, manage a service timing out](https://design.homeoffice.gov.uk/design-system/patterns/help-users-to/manage-service-timing-out) (How it works, Research); [DWP](https://design-system.dwp.gov.uk/patterns/manage-a-session-timeout); [WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html).
- **Why:** the best evidence found. Home Office reports that a modal alerted assistive-technology users faster than a warning page in A/B testing, that a countdown in minutes then 20-second steps worked best, that warning long in advance confused people, and that users expected their input to be saved. DWP asks for at least 2 minutes' warning; WCAG requires at least 20 seconds to extend, at least ten times.
- **Build:** `<timeout-warning warn-s="120" left-s="1800">` around native `<dialog>` with `showModal()` (focus trap, Esc and focus return come free). Esc and the primary button mean "stay". Compute time from a deadline timestamp, not tick counting, and recheck on `visibilitychange`. A polite live region updates on the minute, then every 20 s. Events `extend` and `expire`; the app owns the server call. Say whether work is saved.
- **Slop risk:** none. No ring countdown.

### 4. `task-list` (components)
- **Does:** named tasks with a status each, done in any order, resumable.
- **Seen:** [GOV.UK Task list](https://design-system.service.gov.uk/components/task-list/) (incl. research notes); [Shopify setup guide composition](https://shopify.dev/docs/api/app-home/patterns) (listed only).
- **Why:** GOV.UK observed users clicking the status, so the whole row is the link; uppercase statuses were hard to scan; finished tasks are plain text so unfinished ones stand out. Fits onboarding, release checklists, long applications.
- **Build:** `<ul>`; one link per row stretched with `::after`; status text linked by `aria-describedby`; uses `status-tag` for unfinished states only; "Cannot start yet" rows have no link. Groups get headings.
- **Slop risk:** progress rings and confetti. Show "3 of 6 tasks completed" as text.

### 5. `step-form` (layouts): one question per page
- **Does:** back link, "Step 3 of 5", one question as the heading, Continue; ends in `answer-review`.
- **Seen:** [GOV.UK Question pages](https://design-system.service.gov.uk/patterns/question-pages/); [USWDS Step indicator](https://designsystem.digital.gov/components/step-indicator/); [NL Design System, multiple steps](https://nldesignsystem.nl/richtlijnen/formulieren/meerdere-stappen/) (beta).
- **Why:** focus on one decision; errors are local. GOV.UK advises trying without a progress indicator first. USWDS says not to use one for nonlinear flows, under three steps, or a changing step count.
- **Build:** a `<form>` with `<section>` per step; native validation through `form-check`; `history.pushState` so browser Back works and keeps answers; move focus to the new heading and update `<title>`. Indicator is an `<ol>` with `aria-current` and hidden "completed" text. A Change link returns to the review afterwards, not to the next step.
- **Slop risk:** a row of glowing numbered circles. Text first, thin segments optional.

### 6. `date-fields` (components)
- **Does:** day, month and year text inputs for a known date, such as birth or invoice date.
- **Seen:** [GOV.UK Date input](https://design-system.service.gov.uk/components/date-input/) (errors, research).
- **Why:** real evidence: in one teacher-training service hundreds of users typed month names; accepting them cut errors sharply. No auto-tab. Error text names the missing part.
- **Build:** `<fieldset><legend>` with three `inputmode="numeric"` inputs (month also takes names, via `Intl.DateTimeFormat`), hint as `aria-describedby`, `autocomplete="bday-*"` when it is a birth date. Exposes one ISO value or a message ("must include a year", "must be a real date"). Reject rollover dates such as 31 February. Plugs into `form-check`; its error link targets the first bad part.
- **Slop risk:** none. Not a calendar picker.

### 7. `char-count` (components)
- **Does:** "43 characters remaining" under a textarea, never truncating.
- **Seen:** [GOV.UK Character count](https://design-system.service.gov.uk/components/character-count/) (threshold, screen reader handling, research).
- **Why:** `maxlength` silently cuts pasted text. GOV.UK built it from testing with 17 users including disabled and low-digital-skill users; going over is allowed so people can paste then edit.
- **Build:** enhancement on `<textarea data-limit="400">`; static "You can enter up to 400 characters" without JS. Visible count updates per keystroke; a separate polite region updates about 1 s after typing stops. `data-threshold` hides it until, say, 75%. Over limit: words plus heavier border. Count graphemes with `Intl.Segmenter` (GOV.UK notes its own count over-counts emoji) and say so if the server counts differently.
- **Slop risk:** a progress ring. Keep it a sentence.

### 8. `leave-guard` (components)
- **Does:** marks a form dirty, says so beside Save, and warns before leaving with unsaved changes.
- **Seen:** [DAFF Warn before leaving](https://design-system.agriculture.gov.au/patterns/warn-before-leaving) (How it works); [Primer Saving](https://primer.style/product/ui-patterns/saving/) (explicit saving).
- **Why:** losing typed work is the worst trust failure an app has. No study cited.
- **Build:** compare `FormData` to the loaded values (so undoing an edit clears it); `beforeunload` only while dirty; for in-app navigation a `<dialog>` with "Stay" focused first. Returns `saved()` to reset.
- **Slop risk:** none.

### 9. `notice` (components): banner, inset and warning
- **Does:** three static call-outs with different weights: page banner, indented aside, serious warning.
- **Seen:** [GOV.UK Notification banner](https://design-system.service.gov.uk/components/notification-banner/); [Inset text](https://design-system.service.gov.uk/components/inset-text/); [NHS care cards](https://service-manual.nhs.uk/design-system/components/care-cards) (urgency levels with hidden urgency text).
- **Why:** `toast-stack` disappears and `annunciator` is for latched alarms; nothing covers "deadline on Friday" or "read this before you run it" in docs and reports. GOV.UK: one banner per page, none beside an error summary, and it admits people often miss banners.
- **Build:** CSS only. `<div class="notice" data-kind="banner|inset|warning" role="region" aria-labelledby>`; warning has a glyph and hidden "Warning". Success after a reload may use `role="alert"`; nothing else does.
- **Slop risk:** high (tinted box with icon everywhere). One per view, ruled not filled, no rounded left-stripe cards.

### 10. `pager` (components): pagination
- **Does:** numbered pages with ellipses, or previous/next with the neighbour's title.
- **Seen:** [GOV.UK Pagination](https://design-system.service.gov.uk/components/pagination/).
- **Why:** nothing paginates; `data-table` puts every row in the DOM. GOV.UK advises against infinite scroll for keyboard users, hiding it for one page, returning to page 1 on filter or sort, and "page 1 of 4" in the title. Its basis is reuse across services, not a study.
- **Build:** `<nav aria-label="Pagination">` with real links and `aria-current="page"`; a tiny function builds the page window; the block variant for docs is plain HTML.
- **Slop risk:** none.

### 11. `breadcrumbs` (components)
- **Does:** trail to the parent levels, collapsing to first and last on narrow screens.
- **Seen:** [GOV.UK Breadcrumbs](https://design-system.service.gov.uk/components/breadcrumbs/); [Back link](https://design-system.service.gov.uk/components/back-link/).
- **Why:** `docs-page` and record views have no way up. GOV.UK: use for hierarchy, not for progress, never together with a back link.
- **Build:** `<nav aria-label="Breadcrumb"><ol>`, CSS separators that screen readers skip, container query for collapse. No JS.
- **Slop risk:** none.

### 12. `start-page` (layouts)
- **Does:** what this does, who for, time and cost, what you will need, one start button, resume link.
- **Seen:** [GOV.UK Start using a service](https://design-system.service.gov.uk/patterns/start-using-a-service/).
- **Why:** people gather documents before they start instead of abandoning midway. Useful for CLI quickstarts and onboarding too. The only evidence cited is a DWP blog about a multipart guide.
- **Build:** semantic HTML and CSS; heading, list, `<a>` styled as button, secondary links below a rule.
- **Slop risk:** high if it drifts into a hero. No hero art, no three feature cards.

### 13. `confirmation` (layouts)
- **Does:** done state: title, reference number, what happens next, keep-a-copy.
- **Seen:** [GOV.UK Confirmation pages](https://design-system.service.gov.uk/patterns/confirmation-pages/).
- **Why:** `saved-confirm` covers a field, not a finished transaction. GOV.UK lists the required content and warns that links inside the coloured panel fail focus contrast; keep them outside.
- **Build:** HTML and CSS; reference in `--font-mono` with a copy button; print stylesheet for "save a record". Focus the heading on arrival.
- **Slop risk:** animated tick and confetti. Neither.

### 14. `inline-edit` (components)
- **Does:** text that becomes a field in place; Enter saves, Escape cancels, visible buttons.
- **Seen:** [Atlassian Inline edit usage](https://atlassian.design/components/inline-edit/usage).
- **Why:** only `data-table` can edit in place; titles and single record fields cannot. Atlassian: read and edit views identical in type and size, keep the buttons visible, keep long text open on blur.
- **Build:** a `<button>` showing the value swaps to `<input>`/`<textarea>` with the same font and box; focus returns to the button; server error keeps the draft open; pairs with `saved-confirm`.
- **Slop risk:** hidden-until-hover pencils. Keep an always-visible dotted underline, as `data-table` does.

Not proposed: a second error summary (`form-check` has one), skeleton and empty states (`ghost-tile`), in-page navigation (`settings-page`, earlier research). The USWDS [validation checklist](https://designsystem.digital.gov/components/validation/) is deprecated, partly because screen reader users may miss status changes, so do not add one.

## Refinements to existing pieces

Demos were viewed as headless Chrome screenshots at 1100px in the paper theme; no interaction, other themes or screen reader testing.

### 1. `settings-page`: checkbox caption is not part of the label (demo bug)
`<label for="second">` names the checkbox "Second read"; "Require a second editor" beside it is loose text, so clicking it does nothing and screen readers skip it. Same for the unit "words". Wrap the caption in its own `<label>`, and tie the unit with `aria-describedby`. Better: [GOV.UK Text input](https://design-system.service.gov.uk/components/text-input/) (suffix pattern and labelling).

### 2. `settings-page`: input width does not fit the content
The demo's "Corrections address" shows `corrections@gazette.exa`, cut off, with free space to the right. Set widths per expected length (`size` attribute or `--settings-page-field-width`), wider for email. Better: [GOV.UK Text input](https://design-system.service.gov.uk/components/text-input/) ("the right size for the content they're intended for").

### 3. `settings-page`: no sign of unsaved changes
Save only fires a toast; edits can be lost by leaving. Show "Unsaved changes" next to Save and warn on leave (proposal 8). Better: [DAFF Warn before leaving](https://design-system.agriculture.gov.au/patterns/warn-before-leaving).

### 4. `data-table`: the empty state is a dead end
`empty` is a string (default "No rows."), set as text. After filtering with `filter-bar` it cannot offer "Clear filters", and first use cannot offer "Add". Accept a Node as well, and in the `filter-bar` demo pass different content for "nothing yet" and "no matches". Better: [Carbon empty states](https://carbondesignsystem.com/patterns/empty-states-pattern/), [DAFF loading, empty and error states](https://design-system.agriculture.gov.au/patterns/loading-error-empty-states).

### 5. `form-check`: a failed submit does not change the page title
Nothing in the library sets `document.title`. Prefix "Error: " while the summary is shown and restore it after, behind an option since the piece is often one form among several. Better: [GOV.UK Validation](https://design-system.service.gov.uk/patterns/validation/). The same page advises validating on submit only; `form-check` also validates on leaving an edited field, so a `when: 'submit'` option would cover that style.

### 6. `ghost-tile` README: the failed note needs a stated recipe
The demo already says what failed and offers "Try again". Add to the README: plain cause, what to do, a reference code for support, no blame. Better: [DAFF error state](https://design-system.agriculture.gov.au/patterns/loading-error-empty-states).

## Pages that did not load
404: `design.canada.ca/common-design-patterns/` (so Canada is not covered), `design.va.gov/components/form/save-in-progress`, `design-system.service.gov.uk/patterns/add-to-a-list/`, one Ministry of Justice interrupt-card URL. `polaris-react.shopify.com/patterns` now redirects to shopify.dev.
