# Figures plan: from question to figure

2026-12-27. Which questions about data can the library not answer yet, and which of them are worth a piece? This merges the 68 proposals in the six `figures-*.md` files (clinical, government, science, engineering, corporate, operations). Conventions and worked examples are cited there and not repeated here.

Status: decided after four challenges (domain experts, a statistician, an operator, a sceptic). The fact-check is in `figures-factcheck.md`.

## How pieces were chosen

1. The question is common, and no existing piece answers it.
2. People in more than one field ask it. Independent proposals from separate territories count as evidence.
3. The figure does work the reader would otherwise do by eye or get wrong: it derives a limit, checks a sum, or accounts for missing cases.
4. The maths can be tested against a published example, or failing that against an independent implementation.
5. It has one mark or interaction that comes from the structure of its own data. The sceptic added this: without it the list was a set of textbook charts.

## The twelve

Kit `evidence`: pieces that work out a finding from raw data, and refuse when the data cannot support one.

| Piece | Question | The idea | Must have | Never says | Test oracle |
|---|---|---|---|---|---|
| control-chart | Is this change a signal or ordinary noise? | A bracket over the exact run that broke a rule, named in words. Limits solid over the baseline they came from, dashed after it | Individuals and p-charts; sigma = mean moving range / 1.128; frozen baseline, rebase with a reason; rules named; under 20 points "provisional", under 10 refused | "stable", "real change" | NIST pmc322; Mohammed et al., upper limit within 0.06 because the paper rounds its constant; hand cases for runs of 7 and 8 |
| forecast-record | How good were our past forecasts? | Step through issue dates: the outcome is drawn only as far as was known then, and the miss is revealed | Error = outcome - forecast, sign stated, by horizon, with n; a naive forecast beside it; which actual is scored | "biased", "tends to" | OBR table 3.2, one and two years ahead (the five-year column was a scenario); a multi-origin hand table |
| survival-steps | How long until it happens, when some cases are unfinished? | A 50% rule drops to each group's median, or ends in "not reached" | Steps; at risk, censored and events table under the axis; events before censorings at a tie; thin tail made visible | "A lasts longer" | PMC3059453 (12 rows, two of them truncated in print); GraphPad |
| bridge-chart | What moved the total from A to B? | The surveyor's misclosure: any residual is a measured gap before the end column | Rows or columns; subtotals; direction per step; explicit tolerance | "because of" | Verallia revenue and EBITDA; OBR residual 1 |
| funnel-limits | Which units differ by more than chance, given their size? | The same dots move from league-table order into the funnel | Exact binomial and Poisson limits at 95% and 99.8% (3 sigma, as in PMC1555633; the PMC6193208 guideline prefers 95% and 99%, so the levels are an option); one tail rule; dispersion checked, verdict withheld if high; number expected outside by chance | "worse", "inside means the same" | Independent binomial implementation; n = 56, p = 345/1406 |
| season-envelope | Where does this week sit among past years? | A gauge staff at the cursor: one notch per past year | Type 7 quantiles; current year left out of the reference; bands refused under 10 years; ties "joint" | "record", "unusual" | Python `statistics.quantiles`, inclusive |
| target-path | Is the pace enough to reach the target in time? | The shortfall dimensioned like a drawing at the deadline | Linear by default, compound on request and refused at or below zero; observed pace over a named window | "will miss", "on track" | CCC 8 against 19; hand case for compound |
| cohort-grid | Do newer cohorts stay longer? | Flip from age to calendar date, so an outage is one line across every cohort | Named measure; pooled over complete cells only; unfinished cells marked; revenue retention above 100% | "newer cohorts are better" | Mixpanel inputs, pooled 60%; ragged hand table |
| agreement-plot | Can the new measurement replace the old? | The acceptable difference is a corridor; the limits either fit in it or poke out | Bias and limits of agreement; multiplier stated; a verdict only when `acceptable` is given; ratio form | a correlation | Bland and Altman, 17 pairs |
| set-matrix | Which combinations occur together, and how often? | Picking a set lights every combination that holds it, with the share | Exclusive counts, said so; "n more combinations" stated | nothing about cause | Brute-force enumeration |

Kit `dataviz`: monitoring displays.

| Piece | Question | The idea | Must have | Never says | Test oracle |
|---|---|---|---|---|---|
| signal-stack | When did each signal leave its normal range? | Pin an event; each row marks its first exit and the lag, "+4 min" | Own timestamps per signal; own scale; spikes kept when thinning; gaps named; 8 rows at most | that one caused another | Hand cases for first exit and lag |
| limit-bank | Which of 30 readings needs me, and is each one current? | Rows rescaled so every normal range forms one vertical corridor | Normal and alarm limits; stale overrides level; no-data distinct; fixed order; "28 normal, 2 not reporting" | "safe", or an undated "normal" | Environment Agency reading; a fake-clock table at each boundary |

## Shared by all twelve

- `fig.finding = { state, text, asOf }`, printed above the figure. States: `quiet` (nothing flagged), `look` (something flagged), `act` (alarm limit crossed, limit-bank only), `cannot-tell` (stale, or too little data), `info` (no verdict by nature). Stale data is always `cannot-tell`.
- A dashboard's one top line is its worst finding, and `cannot-tell` blocks "nothing needs you".
- Dashboard or report: control-chart, bridge-chart, season-envelope, target-path, limit-bank and funnel-limits work at a glance. forecast-record, survival-steps, cohort-grid, agreement-plot and set-matrix are read closely, in a report. signal-stack is for a laptop.
- At 390 px the finding, its state and its age come first.

## Improvements to existing pieces

1. `viz-core`: numeric axis with an optional log scale, and the finding line. Built first, by one owner.
2. `interval-plot`: `scale: 'log'`, an arrow where an interval leaves the axis, a pooled row. Oracle: the BCG example on the metafor site. No tied ranks: 44.32 +/- 1.95 and 40.56 +/- 1.92 would be ranked 2 and 6 though they overlap.
3. `line-chart`: `breaks` with a reason, never joined across, and a provisional tail.
4. `strip-chart`: a silent source draws a flat live line to "now". Failing test first.
5. `kpi-tile`: `asOf`, and a stale state.

## Why a new kit

The sceptic is right that `dataviz` already states findings and holds the shared code, so `evidence` loads `viz-core` from it and does not copy it. The reason for a separate kit is that Claude picks a kit by its description, which is capped at 1024 characters. "Is this change real", "which stores really differ" and "how long do customers stay" have to be in a description to be found, and one description cannot carry 34 pieces.

## Left out, and why

| Proposal | Reason |
|---|---|
| participant-flow | flow-bands already names stages that do not balance: run on the oil palm trial it found the same faults. Reason lists could become an option there |
| frontier-plot | No published example, and "beaten" can be false within measurement error. Next in line |
| mix-shift, tolerance-stack | Strong, with published numbers. Next in line |
| tied ranks on interval-plot | See above |
| burn-rate | Useful to service teams only, and quota-meter is close |
| vintage-chart (revisions) | Useful to publishers of statistics; the provisional tail covers the common case |
| fit-residual | forecast-record shows misses; the rest is specialist |
| early-warning-chart | A clinical tool. Shipping scoring bands invites use as a medical device |
| response-stacks, age-pyramid, tile-map, member-dots, stat-table | Real gaps, each asked in fewer fields |
| supply-margin | A special case of signal-stack with a derived gap row |
| weibull-plot, tolerance-stack, capability-plot, operating-envelope, frequency-response, spectrum-limit, uncertainty-budget | Specialist. Together they could make an engineering kit later |
| loss-waterfall | bridge-chart covers it |
| dose-ladder, tipping-line, lab-quadrant, stopping-bounds, harm-dots, benefit-per-hundred, patient-lanes, response-waterfall, ranked-outcomes | Trial-specific. Together they could make a clinical kit later |
| exception-board, alarm-flood, shift-handover, impact-odds | Limit-bank covers the first need; the others are narrower |
| milestone-trend | Rests on one software vendor's article |
| hit-scatter, ternary-mix, regime-map, reference-bands, difference-plot, share-mekko, learning-curve, duration-curve | Specialist, or no published example, or high slop risk |

## Weak evidence to settle before building

- The FDA sotorasib review URL in `figures-clinical.md` returned 404 to a scripted request, though the researcher reports viewing it. Nothing chosen here relies on it.
- The NEWS2 chart was read as extracted text, and the season-envelope source graph was looked at by one researcher only.
- Alarm-flood thresholds come from a trade article, not from EEMUA 191 itself.
- The pv magazine chart of IEA solar forecasts is a forecast "hedgehog" and was looked at. The name itself has no source here.
