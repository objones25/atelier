---
name: gap-audit
description: Finds what the atelier plugin lacks by having fresh subagents build realistic pages with only the plugin, then tracing where each page fell back to hand-built code or a shared default. Use when asked what kind of design inspiration, piece or theme the library is missing, what to build next, or whether a router change made pages better.
argument-hint: "[prompt slugs, or a question to answer]"
disable-model-invocation: true
---

# Gap audit

Judge the library by what Claude builds with it, not by gaps in the catalogue. The 2026-12-26 audit found its top gap (time drawn to scale) only because six builders hand-built the same kind of diagram. A count of pieces per kit would not have shown it. Result: [research/gap-audit-2026-12-26.md](../../../research/gap-audit-2026-12-26.md).

`<date>` is today, as YYYY-MM-DD. Pages go to `review/gap-audit/<date>/<n>-<slug>/` (gitignored), the write-up to `research/gap-audit-<date>.md`.

## 1. Build eight pages blind

Pick 8 prompts from [prompts.md](prompts.md) (its header says how), or add new ones there first. Dispatch 8 `general-purpose` agents in one message, in the background, each with the brief below. Builders that know the repo's research, rules or each other's pages copy them, and the audit then measures the repo instead of the plugin.

> You are a designer-developer building one web page with a design library. Nobody will answer questions: make every choice yourself.
>
> Library: the atelier plugin at `<repo>/plugin`. Read `plugin/skills/atelier/SKILL.md` first and follow it fully. There is no user to show the gallery to, so skip starting it. Read anything under `plugin/`. Read nothing else in the repo (no `research/`, `review/`, `scripts/`, `CLAUDE.md`, git history) and no other page folder.
>
> Task: `<prompt>` Use plausible sample data and label it as sample.
>
> Output: `<repo>/review/gap-audit/<date>/<n>-<slug>/index.html`. Copy the library files it needs into that folder and link them relatively, so the folder works alone over http. Keep any scripts you write in that folder too: the scratchpad is shared, and builders overwrote each other's there. Check zero console errors over http.
>
> Final report, under 250 words: the goal beyond the goal; the three directions and the generic default you named; your pick and why; the theme and what you changed; each piece and what you changed from its README snippet; **anything you wanted from the library and could not find**.

The last line of the report is the strongest signal. Keep each builder's exact words.

In parallel, if `research/` has no source-world inventory newer than the last added kit, send one `general-purpose` agent to tag every piece and theme with its real-world source tradition and cultural origin. It counts them by a script it runs, checks the total against `ls -d plugin/skills/*/pieces/*/ | wc -l` plus the theme count, and lists common source worlds with zero or one entry.

## 2. Measure

```bash
node .claude/skills/gap-audit/scripts/shoot.mjs review/gap-audit/<date>
grep -oh "pieces/[a-z0-9-]*/" review/gap-audit/<date>/*/index.html | sort | uniq -c | sort -rn
for d in review/gap-audit/<date>/*/; do ls "$d" | grep -E '\.(js|css)$' | tr '\n' ' '; echo "<- $d"; done
```

`shoot.mjs` screenshots each page at 1440 and 390, prints console errors and each page's ground colour, and writes `contact.html`. Builders copy files instead of linking them, so the file lists show which pieces each page used. Open every 1440 screenshot.

Check any fact a builder states that the page depends on (a festival date, a tide rule), with a command where one exists.

## 3. Diagnose and rank

For each page, mark every fallback:

- a centrepiece or main part built by hand that a piece could have been;
- a look shared with the other pages (ground lightness and hue from `shoot.mjs`, the same layout, the same kind of direction);
- a theme or piece used unchanged;
- a direction that didn't come from the subject.

Group the fallbacks by the source world that would have prevented them, and rank by how many pages each would have changed. A gap that builders named in their "could not find" lines outranks one you infer from screenshots. Label inferences as inferences.

Write `research/gap-audit-<date>.md`: method, inventory counts, a table of the 8 pages (direction, theme, pieces, centrepiece), fallbacks with counts and quotes, the ranking, and "Not checked". List any library bugs builders reported as suspected until someone reproduces them.

## 4. Research the top gap

Send one `site-researcher` to write `research/<topic>.md` with three ranked pieces for the top gap. Give it the builders' quotes, the pages they came from and the existing pieces that come close. Each proposal ends "Would have replaced the hand-built centrepiece on: <pages>". Check each source URL yourself with `curl -sIL -o /dev/null -w '%{http_code}'` before quoting it.

## 5. Hand back

Give the owner the contact sheet path, the ranked gaps with counts, and the proposals. The owner's judgement of the contact sheet is the pass: if they don't see the top gap in the screenshots, the ranking is wrong whatever the counts say. Build nothing until they say so.

To test a router change instead, run the same prompts once with the current `plugin/skills/atelier/SKILL.md` and once with the change. Keep everything else identical, and compare the two contact sheets.
