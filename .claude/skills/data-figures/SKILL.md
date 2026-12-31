---
name: data-figures
description: Picks, builds and checks data figures and dashboards with atelier's pieces, from the reader's question rather than from a chart type. Use in this repo when someone has data and wants a chart, graph, plot, figure, dashboard or report page, asks whether a change is real, which units stand out, how long something lasts, what moved a total, how good forecasts were or whether a target will be met, or wants to add a new data piece to the library.
---

# Data figures

The reader has a question. Find the figure that answers it, let the figure do the work the reader would get wrong by eye, and print an answer the data supports.

To add a piece to the library, read [references/new-figure.md](references/new-figure.md) as well. Sources for the rules below are in [references/sources.md](references/sources.md).

## 1. Check the data before choosing

Do this arithmetic in a script and keep the output. These faults change which figure is right:

- **Do the parts add up to the total?** If not, the gap is part of the answer. Show it with its size; never spread it over the parts or drop it.
- **Which cases are unfinished?** Customers still subscribed, tickets still open, the current week. They are not zero, not failures, and not to be left out.
- **What is missing, and why?** Keep "no reading", "not yet known", "withheld" and "zero" apart, in words.
- **How big is each unit?** Rates from small units swing more, so a ranking mostly finds the small ones.
- **How old is the latest value?** Without a time of reading, a live figure cannot say that all is well.
- **Did a definition change part way?** Break the line there and say why.

- **What did the request leave out?** The period, the normal ranges, the newest forecast. Name it on the page. Where you had to assume a value, say so, then try another plausible one and report whether the answer changes.

Say what you found, including a premise in the request that the data contradicts.

## 2. Pick by question

| The reader asks | Piece | Often drawn instead, and why that fails |
|---|---|---|
| Is this change more than ordinary noise, and since when? | evidence/control-chart | last period against this one: every wobble looks like news |
| Which units differ by more than chance? | evidence/funnel-limits | a ranked bar chart: the smallest units take both ends |
| Where does this week sit among past years? | evidence/season-envelope | this year against last year only |
| How long until it happens, with cases still open? | evidence/survival-steps | an average of the finished cases: biased short |
| Do newer cohorts stay longer? | evidence/cohort-grid | unfinished cells printed as low numbers |
| What moved the total from A to B? | evidence/bridge-chart | two bars, or steps with a hidden "other" |
| How good were our past forecasts? | evidence/forecast-record | the newest forecast alone, with the old ones overwritten |
| Is the pace enough to reach the target in time? | evidence/target-path | a progress ring: no time in it |
| Can the new measurement replace the old? | evidence/agreement-plot | a scatter with a correlation: high even when they disagree |
| Which combinations occur together? | evidence/set-matrix | a Venn diagram of four or more sets |
| When did each signal leave its range? | dataviz/signal-stack | two y axes on one plot |
| Which of many readings needs me, and is each current? | dataviz/limit-bank | a wall of gauges, or every healthy item lit green |
| Where does each coach stop, and which has room? | dataviz/train-formation | a crowding percentage made up from a status word |
| Is the difference between these real? | dataviz/interval-plot | bars without intervals; ratios on a linear axis |
| Where is it heading, and how sure are we? | dataviz/fan-chart | one confident line |
| How much flows between stages, and does it balance? | networks/flow-bands | a funnel picture |

For anything else, read the piece tables in `plugin/skills/dataviz/SKILL.md`, `instruments/SKILL.md` and `networks/SKILL.md`. Take the call from the piece's README, not from memory. If no piece answers the question, build the figure by hand on the tokens and `viz-core.js`, and report the gap.

## 3. Say only what the data supports

Each piece prints a finding with a state: `quiet`, `look`, `act`, `cannot-tell` or `info`. Your headings and captions follow the same limits:

- Report what was computed, with its numbers and its rule: "Point 6 is below the lower limit", "Estimated median 263 days".
- Don't write "stable", "on track", "worse", "caused by", "lasts longer", "biased", "safe" or "record" unless a method in the figure establishes it. A point inside the limits has not been shown to be the same. The signal that moved first has not been shown to be the cause.
- Too few points, a small group or an old reading gives `cannot-tell`, in the drawing as well as the words.
- Name the method where the reader meets it: what the band is, how limits were set, which average, which direction a difference is taken.
- Compare against a period from before the suspected change, not all the data: a change inside the baseline widens the limits and hides itself. If you picked that period after seeing the data, say so, and say what all the data gives.
- Test many units and some will be flagged by chance. Give the expected number, and call a single flag at 95% weak evidence.
- A projection is not a reading. Draw it differently, label it, and leave it out of the readings in the table. A source that has gone silent gets no projection.
- Judge on the raw numbers and round only to print: 69.96% has not met 70%. A small value must not print as 0, nor a near-total one as 100%. A difference between two percentages is in points.
- Label invented data as sample data.

### Which words to write, and which to compute

Code that turns data into conclusions goes false when the data changes: a page written for a price rise blamed the price for a support outage.

- **A live page** computes every sentence, so every sentence has to be true for any data, including none.
- **A report** is written by a person. Write its conclusions as plain text for one stated period, and compute only the top line and the figures' own findings. If the data is for another period, or a figure answers `cannot-tell`, hide the written part and say that it isn't written yet. A figure revised within the same period doesn't trip that check, so read the text again after any correction.

Use the reader's words. A board reads "cancelled" and "still subscribed", not "event" and "censored".

## 4. Put several figures on one page

- One top line answers the page's question. On a live dashboard it is `atelierViz.headline(figures)`: the worst finding wins, and `cannot-tell` blocks the all-clear.
- Word that line for the page's reader, from the same figure's numbers, and keep its state and a link to its panel. "Not on course: 68.9% now, heading for 71.7% against the 75% promised" serves a resident; the figure's own finding serves an analyst.
- What is wrong now comes first, then what is about to go wrong and how long is left, then what has gone silent. A source last read in alarm and now silent ranks with the alarms.
- Watch everything the page claims to watch. "Nothing ahead" has to be true of every reading, not only of the one in the chart.
- Four panels at most, one of them large. The large one is chosen by the question and does not move when severity changes.
- Panels share the time window, the as-of time, the names of things and the state words. Signals on a common clock share one axis.
- Order: answer, then what moved, then the evidence. At 390 px that is also the DOM order.
- Glance or read: control-chart, bridge-chart, season-envelope, target-path, funnel-limits and limit-bank work in five seconds. survival-steps, cohort-grid, forecast-record, agreement-plot and set-matrix need a report. signal-stack needs a laptop. On a wall nothing can be hovered, so nothing the verdict needs may be hidden.

If the page is one figure, the top line is the answer in the reader's words and the figure's own finding under it carries the method and limits. If the two say the same thing, shorten the top line. On paper nothing can be clicked, so check the print view for dead controls and for anything a control was hiding.

Three finished pages to learn from, in `plugin/skills/layouts/pieces/`: `shift-desk` (live, one operator), `month-close` (a business report, also printed) and `public-account` (a public report for general readers).

Read `.claude/rules/showcase-pages.md` for the owner's taste: no sidebars, no boxes round everything, no uniform grid of cards.

## 5. Check the result

1. Recompute every number printed on the page from the raw data, in a script that does not use the piece. Report any that differ.
2. Read only the heading and findings. Do they answer the question that was asked, and would they still be true if the reader took them literally?
3. Take screenshots with a short Playwright script (the harness saves them only for failures) at 1440 and 390, in a light and a dark theme, and open them. The mark that answers the question should be the first thing you see.
4. Change the data and read the page again: another period, a missing value, a source that stopped, a value just short of its limit, the opposite result. On a live page also cross midnight. This found more false sentences than any other check.
5. For a demo in the library: `node scripts/qa-pieces.mjs --quick --piece <name>`. For any other page: no console errors, no sideways scroll at 390, a data table behind every figure.
