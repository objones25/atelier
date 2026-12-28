# Figures research: corporate and R&D

2026-12-27. Question: which questions do company reports, investor pages, research labs, leaderboards and product analytics answer with figures that atelier cannot draw yet?

"Saw" means rendered in headless Chromium and the screenshot viewed. "Read" means rendered, with only the page text read. Arithmetic marked "checked" was run in this session.

## Proposed pieces, ranked

### 1. bridge-chart (dataviz)

- **Question:** what moved the total from A to B? CFOs, FP&A, boards, anyone reading a results release.
- **Seen at:** [Verallia 2025 annual results](https://live.euronext.com/en/products/equities/company-news/2026-02-24-verallia-2025-annual-results-organic-volume-growth-free), "Change in revenue by type" and "Change in adjusted EBITDA by type" tables (read; published as tables, not as a chart). Form described at [Wikipedia: waterfall chart](https://en.wikipedia.org/wiki/Waterfall_chart) (read).
- **Conventions:** solid columns for totals, floating steps for changes, subtotals allowed, often called a bridge ([Wikipedia](https://en.wikipedia.org/wiki/Waterfall_chart)). State how the price x volume cross term is assigned and do not change the rule between periods ([Wall Street Playbook](https://www.wallstreetplaybook.org/blog/fpa-revenue-price-volume-mix-mix-effect-reconciliation)). Outsiders mistake: steps that do not add up to the end total, hidden in an unlabelled "other", or FX mixed into operating change. Verallia also gives a second column excluding Argentina, so a one-off distortion is visible.
- **Data:** `{ start: {label: '2024', value: 3456.1}, steps: [{label: 'Volumes', value: 71.3}, {label: 'Price / mix', value: -167.3}, {label: 'Exchange rates', value: -78.0}, {label: 'Scope', value: 49.4}], end: {label: '2025', value: 3331.5}, unit: '€m' }`
- **Nearest:** `flow-bands` moves quantities between stages and only takes positive values; `slope-chart` shows two ends with no causes.
- **Worked example** ([Verallia](https://live.euronext.com/en/products/equities/company-news/2026-02-24-verallia-2025-annual-results-organic-volume-growth-free)): revenue 3,456.1 + 71.3 - 167.3 - 78.0 + 49.4 = 3,331.5 (checked). Adjusted EBITDA 842.5, activity +57.6, price-mix/cost spread -240.8, productivity +47.7, FX -23.9, other +9.1, end published as 692.2, which the steps give (checked). Second test: [interaction case](https://www.wallstreetplaybook.org/blog/fpa-revenue-price-volume-mix-mix-effect-reconciliation), 100 units at $5 to 120 at $6 is +$220: price $120 plus volume $100, not $100 + $100.
- **Build:** HTML/SVG rows, horizontal by default so long step names read. Throw if `end - start - sum(steps)` exceeds a stated `tolerance`; never add a silent "other". Up and down carry a sign, a glyph and `--good`/`--bad` (with `good: 'down'` for costs). Rows are one tab stop with up/down; a data table with running total is the text twin. No motion. Horizontal layout already works at 390 px. A broken axis, if totals dwarf steps, must be drawn and named (inference).
- **Slop risk:** medium. Green/red blocks with no axis is the slide-deck version.

### 2. cohort-grid (dataviz)

- **Question:** do newer cohorts stick better, and where do they drop? Product and growth teams, SaaS finance.
- **Seen at:** [PostHog retention](https://posthog.com/docs/product-analytics/retention) (curve above a cohort table; saw first screen, read the rest), [Amplitude retention](https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret) (saw), [Mixpanel retention](https://docs.mixpanel.com/docs/reports/retention) (saw and read), [ChartMogul report](https://chartmogul.com/reports/saas-retention-report/) (read).
- **Conventions:** period 0 is 100% and cohort size sits beside the row; periods still in progress are marked ([PostHog](https://posthog.com/docs/product-analytics/retention)). "On day N" and "on or after day N" are different measures and must be named ([Amplitude](https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret)). Averages can be weighted by cohort size or simple, and should say which ([PostHog](https://posthog.com/docs/product-analytics/retention)). Incomplete periods stay out of the average ([Mixpanel](https://docs.mixpanel.com/docs/reports/retention)). Outsiders mistake: printing a not-yet-elapsed cell as 0 or a low number, so the newest cohort looks bad.
- **Data:** `{ period: 'day', measure: 'on', cohorts: [{label: 'Mar 1', size: 1000, retained: [1000, 500]}, {label: 'Mar 2', size: 500, retained: [500, 400]}, {label: 'Mar 3', size: 700, retained: [700, {value: 10, incomplete: true}]}] }`
- **Nearest:** `calendar-heatmap` colors calendar days, `adjacency-matrix` is for links, `ridgeline` for distributions. None is a triangle aligned on age with censored cells.
- **Worked example** ([Mixpanel](https://docs.mixpanel.com/docs/reports/retention), the data above): March 3 is excluded as incomplete. Mixpanel publishes 466.66 retained over a "833.33" denominator = 56% (its page also prints 825.00 for the same denominator, which is an error: 1000 x 2/3 + 500 x 1/3 = 833.33). Plain pooled retention of the two complete cohorts is 900/1500 = 60% (checked, my figure). The piece should compute pooled or simple, name it, and its test should show that the two complete cohorts give 60%.
- **Build:** real `<table>` with sequential `--viz-seq-lo` to `--viz-seq-hi` fills and the number in each cell; incomplete cells hatched and suffixed "so far"; future cells empty. A curve over the columns reuses `line-chart`. Arrow-key grid. No motion. At 390 px the cohort and size columns stick and periods scroll inside the figure.
- **Slop risk:** low if numbers are printed; a color-only grid is unreadable.

### 3. mix-shift (dataviz)

- **Question:** did the average move because segments changed, or because the mix of segments changed? Product, ops, sales, research analysts.
- **Seen at:** [Koji, mix shift](https://www.koji.so/docs/mix-shift-rate-composition-decomposition) (read; a vendor article). The reversal itself: [Wikipedia: Simpson's paradox](https://en.wikipedia.org/wiki/Simpson%27s_paradox), kidney stone and Berkeley tables (read).
- **Conventions:** split the change into composition and rate (Kitagawa), and report both, with the same segmentation in both periods, chosen before looking ([Koji](https://www.koji.so/docs/mix-shift-rate-composition-decomposition)). Composition = sum of (w2 - w1) x mean(r1, r2); rate = sum of (r2 - r1) x mean(w1, w2). Outsiders mistake: reporting only the headline average, or a single "mix-adjusted" number that hides the baseline choice.
- **Data:** `[{label: 'Starter', n1: 2000, r1: 6.8, n2: 5200, r2: 7.0}, {label: 'Pro', n1: 1200, r1: 8.1, n2: 1400, r2: 8.2}, {label: 'Enterprise', n1: 300, r1: 8.9, n2: 320, r2: 9.0}]`
- **Nearest:** `slope-chart` can draw the segment lines and the total, but not share widths or the decomposition.
- **Worked example** ([Koji](https://www.koji.so/docs/mix-shift-rate-composition-decomposition), data above): total 7.43 to 7.34 while every tier rises; composition -0.257, rate +0.166, total -0.091 (all reproduced). Second test: [kidney stones](https://en.wikipedia.org/wiki/Simpson%27s_paradox), A wins small (81/87 vs 234/270) and large (192/263 vs 55/80) yet B wins overall (289/350 vs 273/350).
- **Build:** two aligned strips (before, after) where segment width is share and height is rate, then two bridge steps (mix, rate) ending on the total; reuse `bridge-chart`. Segments are focusable, table is the twin, the lead sentence states which way each part pushed. No motion. At 390 px strips stack.
- **Slop risk:** low. The risk is teaching nothing if the two strips are drawn without the two-number split.

### 4. rank-board (dataviz)

- **Question:** which of these is actually better, and which are tied? Anyone choosing a model, vendor or variant.
- **Seen at:** [Scale Labs, Humanity's Last Exam](https://labs.scale.com/leaderboard/humanitys_last_exam), "Performance comparison" bars with whiskers and the methodology text (saw).
- **Conventions:** rank = 1 + the number of entries whose lower bound exceeds this entry's upper bound; equal counts share a rank ([Scale](https://labs.scale.com/leaderboard/humanitys_last_exam)). Say what the interval is, and report a second measure such as calibration error beside accuracy (same page). Outsiders mistake: numbering 1, 2, 3 by point estimate. That page does it itself: its chart draws ordinals 1 to 55 while its method defines tied ranks. Note that non-overlap of two intervals is a conservative test, not a test of the difference (inference).
- **Data:** `[{label: 'A', value: 54.80, half: 1.94}, {label: 'B', value: 46.50, half: 2.00}, {label: 'C', value: 46.44, half: 1.96}]`
- **Nearest:** `interval-plot` draws the whiskers and can sort, but has no rank, no tie grouping, and compares only to one baseline. This could be an `interval-plot` option (`rank: 'non-overlap'`) instead of a new piece; I would build the option.
- **Worked example** ([Scale](https://labs.scale.com/leaderboard/humanitys_last_exam)): scores ± 54.80±1.94, 46.50±2.00, 46.44±1.96, 46.12±1.95, 44.52±1.96, 44.32±1.95, 40.56±1.92, 37.52±1.90. The stated rule on these eight gives 1, 2, 2, 2, 2, 2, 6, 7 (my application, checked; the page does not print these ranks).
- **Build:** the rank printed as "2=" for ties, a bracket down the left of tied rows, hover or focus on a row marks which rows are separable from it in words. Reuses interval-plot rows and keys. No motion.
- **Slop risk:** low. Do not add medals or a podium.

### 5. outlook-track (dataviz)

- **Question:** does this team hit what it says it will, and what did it just promise? Investors, execs, anyone reviewing quarterly targets.
- **Seen at:** NVIDIA releases for [Q4 FY25](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2025), [Q1](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-first-quarter-fiscal-2026), [Q2](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-second-quarter-fiscal-2026), [Q3](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2026) and [Q4 FY26](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2026), "Outlook" bullets (read; text, not a chart).
- **Conventions:** guidance is a midpoint with a stated band ("$43.0 billion, plus or minus 2%", [Q4 FY25](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2025)) and carries its assumptions, such as excluded China shipments ([Q2](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-second-quarter-fiscal-2026)). Outsiders mistake: plotting actual against a single guidance point, so a result inside the band reads as a miss.
- **Data:** `[{period: 'Q1 FY26', mid: 43.0, half_pct: 2, actual: 44.1}, {period: 'Q4 FY26', mid: 65.0, half_pct: 2, actual: 68.1}, {period: 'Q1 FY27', mid: 78.0, half_pct: 2, actual: null}]`
- **Nearest:** `bullet-chart` has one target and no time; `fan-chart` shows one forecast forward and never scores past ones.
- **Worked example** (five releases above): 43.0/44.1, 45.0/46.7, 54.0/57.0, 65.0/68.1 (guide $bn/actual). Above guide by 2.6%, 3.8%, 5.6%, 4.8%; all four above the band's top (checked).
- **Build:** one column per period, band as a bracket, actual as a dot; hollow bracket for the open period; a note slot per period for the assumption; a sentence "4 of 4 above the range". Arrow keys between periods; table twin. No motion. At 390 px rows turn sideways.
- **Slop risk:** low.

### 6. frontier-plot (dataviz)

- **Question:** which options are not beaten on both cost and quality? Engineers and buyers.
- **Seen at:** [Artificial Analysis models](https://artificialanalysis.ai/models), "Intelligence Index vs. Cost per Task" (saw): log cost axis, dotted Pareto line, shaded "most attractive quadrant". Definition: [Wikipedia: Pareto front](https://en.wikipedia.org/wiki/Pareto_front) (read). [Epoch](https://epoch.ai/data-insights/llm-inference-price-trends) (saw) plots the lowest price at fixed performance over time.
- **Conventions:** A dominates B if it is no worse on every objective and better on at least one ([Wikipedia](https://en.wikipedia.org/wiki/Pareto_front)); draw direction of "better" in words; log axis when costs span decades, labelled as log ([Artificial Analysis](https://artificialanalysis.ai/models)). Outsiders mistake, visible on that page: a shaded "attractive quadrant", which depends on where the split lines were put and includes dominated points. Also join the frontier as steps, not a smooth curve, since points between options do not exist (inference).
- **Data:** `{x: {label: 'Cost per task', unit: '$', better: 'lower', log: true}, y: {label: 'Score', better: 'higher'}, points: [{name: 'a', x: 0.1, y: 37}, {name: 'b', x: 1.2, y: 54}, {name: 'c', x: 2.2, y: 35}]}`
- **Nearest:** `threshold-curve` is one quantity over time. There is no scatter in the library at all.
- **Worked example:** none found with a published input table and frontier set.
- **Build:** SVG; frontier points filled and labelled, dominated hollow; focusing a dominated point names who beats it and by how much. Optional `xLo/xHi/yLo/yHi` whiskers. Left/right along the frontier, up/down through the rest. Table twin with a "beaten by" column. No motion. At 390 px label only frontier and focused points.
- **Slop risk:** medium: logo dots and label pile-ups.

### 7. vintage-lines (dataviz)

- **Question:** how have our forecasts for the same future changed, and were they biased? Forecasters, planners, policy and finance.
- **Seen at:** [pv magazine on IEA solar forecasts](https://pv-magazine-usa.com/2020/07/12/has-the-international-energy-agency-finally-improved-at-forecasting-solar-growth), chart of each World Energy Outlook's line against actual additions (saw; chart by an independent analyst). The [OBR forecast evaluation report](https://obr.uk/forecast-evaluation-report-july-2025/) page describes comparing forecasts with outturn (read).
- **Conventions:** every past forecast stays on the chart, starting from what was known then, with actuals as one heavy line; the IEA's reply that these are scenarios under stated policy, not predictions, is part of the reading ([pv magazine](https://pv-magazine-usa.com/2020/07/12/has-the-international-energy-agency-finally-improved-at-forecasting-solar-growth)). Outsiders mistake: replacing last month's forecast with this month's, which erases the error.
- **Data:** `{actual: [{t: 2020, value: 100}, {t: 2021, value: 130}], vintages: [{made: 2019, points: [{t: 2020, value: 95}, {t: 2021, value: 97}]}]}`
- **Nearest:** `line-chart` can draw it but has no vintage styling, age ramp or error readout; `fan-chart` takes one forecast.
- **Worked example:** none found with numbers (the chart read is an image).
- **Build:** extend `line-chart`: vintages in ink mixed toward `--line-strong` by age, latest dashed accent. Focus a vintage to read its error at each elapsed period. Table twin is vintage by period. At 390 px keep the lines, name only latest and actual.
- **Slop risk:** high above about ten vintages (spaghetti); cap and say so.

### 8. milestone-trend (dataviz)

- **Question:** which dates keep slipping? Programme and R&D managers.
- **Seen at:** [EXPERTE, milestone trend analysis](https://www.experte.com/project-management/milestone-trend-analysis), diagrams under "Climbing line" (saw). A software support article, not a standard body.
- **Conventions:** report date on x, forecast completion date on y; flat means on plan, rising slipping, falling early; a line ends on the diagonal when done ([EXPERTE](https://www.experte.com/project-management/milestone-trend-analysis)). Roadmaps that give horizons instead of dates are the other honest option ([ProdPad](https://www.prodpad.com/blog/invented-now-next-later-roadmap/), read), and confidence falls with distance ([GOV.UK](https://www.gov.uk/service-manual/agile-delivery/developing-a-roadmap), read). Outsiders mistake: a Gantt chart redrawn each month, so slip is invisible.
- **Data:** `{reports: ['2026-01-05', '2026-01-12'], milestones: [{name: 'M4', forecast: ['2026-03-23', '2026-03-16']}]}`
- **Nearest:** `date-span` has soft dates but one snapshot; `marey-chart` tracks runs through stages; `strip-map` places a roadmap on distance.
- **Worked example:** none found beyond one step ([EXPERTE](https://www.experte.com/project-management/milestone-trend-analysis): milestone 4 forecast week 12 in report 1, week 11 in report 2).
- **Build:** SVG with the y = x diagonal, direct labels at line ends with "+3 weeks since first forecast". Arrow keys along reports. Table twin. At 390 px show the table of first, latest and slip above the chart.
- **Slop risk:** low; unfamiliar, so the reading rule must be printed.

### 9. target-pace (dataviz)

- **Question:** will we reach the target by its year, and what yearly pace is now required? Sustainability, OKRs, budgets.
- **Seen at:** [Apple environment](https://www.apple.com/environment/) (saw): a 75% cut by 2030 against 2015, and a news card "Apple surpasses 60 percent reduction". [SBTi dashboard](https://sciencebasedtargets.org/target-dashboard) (saw) lists target status but no progress. [Microsoft environmental report](https://www.microsoft.com/en-us/corporate-responsibility/sustainability/report/) (read).
- **Conventions:** name the base year and the target ([Apple](https://www.apple.com/environment/)). Show base, every actual, the straight required path and the required rate from today (inference). Outsiders mistake: a progress ring that shows % of target with no time, so 80% done looks fine whether two years or two months remain.
- **Data:** `{base: {t: 2015, value: 100}, target: {t: 2030, value: 25}, actual: [{t: 2024, value: 40}], good: 'down'}`
- **Nearest:** `quota-meter` asks when an allowance runs out within one period; `bullet-chart` has no time.
- **Worked example:** none found with a full series. Apple's two published figures (75% by 2030, over 60% announced April 2025) are inputs only; a straight path would require 45% by 2024 (my computation, and not Apple's stated path).
- **Build:** `line-chart` plus a dashed required path and a sentence "needs 2.5 points a year; averaged 6.7". Table twin, no motion, same layout at 390 px.
- **Slop risk:** high if drawn as a big number with a ring. Refuse to render without a base and a target year.

### 10. share-mekko (dataviz)

- **Question:** where is the money, and what is our share in each segment? Strategy, portfolio reviews.
- **Seen at:** [think-cell manual, Mekko](https://www.think-cell.com/en/resources/manual/mekko) (read).
- **Conventions:** column width is the column total, segment height its share, so area is the amount; no gaps between columns ([think-cell](https://www.think-cell.com/en/resources/manual/mekko)). Outsiders mistake: comparing heights across columns as amounts.
- **Data:** `[{label: 'Europe', parts: [{name: 'Us', value: 40}, {name: 'Rest', value: 160}]}, {label: 'Asia', parts: [{name: 'Us', value: 90}, {name: 'Rest', value: 510}]}]`
- **Nearest:** `icicle` sizes a hierarchy, not two crossed categories; `waffle-chart` is one whole.
- **Worked example:** none found (the manual's numbers are in images).
- **Build:** CSS flex, widths from totals, cells with text where they fit and otherwise in the table. Arrow-key grid. At 390 px switch to one full-width bar per segment with its total printed.
- **Slop risk:** medium to high beyond about 5 x 4; cap it.

### 11. learning-curve (dataviz)

- **Question:** how fast does cost fall as we make more? R&D, hardware, energy.
- **Seen at:** [Our World in Data, Wright's law](https://ourworldindata.org/learning-curve) (read).
- **Conventions:** cost against cumulative production, not time, both log; learning rate is the fall per doubling ([OWID](https://ourworldindata.org/learning-curve)). Outsiders mistake: plotting cost by year and calling it a learning curve.
- **Data:** `[{cumulative: 1, cost: 100}, {cumulative: 2, cost: 80}, {cumulative: 4, cost: 64}]`
- **Nearest:** `line-chart` has no log axes or fit.
- **Worked example:** partial. [OWID](https://ourworldindata.org/learning-curve) gives a 20% learning rate and a price fall from $106 to $0.38 per watt (99.6%) for solar modules, but the capacity series is not in the text.
- **Build:** log-log SVG, fitted slope stated with R² and point count; table twin.
- **Slop risk:** medium: a fit through anything.

Rejected: a technology radar ([Thoughtworks](https://www.thoughtworks.com/radar), saw): the ring is the only value and blips crowd into unreadable dots (position within a ring appears to carry nothing; inference). Radar "personality" charts and walls of 30-bar charts with slanted labels ([Artificial Analysis](https://artificialanalysis.ai/models), saw). Headline percentages with no series or baseline on product sustainability pages ([Apple](https://www.apple.com/environment/), saw).

## Compositions

1. **Trend, then the evidence for one point.** [METR time horizons](https://metr.org/time-horizons/) (saw): a log-scale trend of one number per model, then for a chosen model every task as a point with the logistic fit, a histogram along the same x axis, and a release-date scrubber that steps through models. Shared: task-duration axis and model selection. Read top to bottom: claim, then how it was measured, then limits ("unreliable above 16 hours").
2. **Headline, rank, trade-off.** [Artificial Analysis](https://artificialanalysis.ai/models) (saw): small overview cards (intelligence, time per task, cost per task), then the ranked bar, then the cost scatter. Shared: model set and provider colors. The same three measures recur.
3. **Curve, key days, cohorts.** [Amplitude](https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret) (saw): daily retention curve, bars at days 0, 1, 3, 7, 14, 30, then the cohort table. Shared: day axis and segment. Shape first, numbers second, cohorts last.
4. **Total, cause, place.** [Verallia results](https://live.euronext.com/en/products/equities/company-news/2026-02-24-verallia-2025-annual-results-organic-volume-growth-free) (read): headline totals, revenue bridge, EBITDA bridge, then regions. Shared: period pair and the same driver names, so a driver can be followed from revenue to margin.

## Refinements to existing pieces

Demos opened: interval-plot, fan-chart, flow-bands, slope-chart.

1. **interval-plot.** Problem: the demo answers "differs from control?" but not "differs from each other?", and the benchmark demo's overlapping rows look ranked. Change: the `rank: 'non-overlap'` option of proposal 4, plus a selectable reference row. Source: [Scale](https://labs.scale.com/leaderboard/humanitys_last_exam).
2. **fan-chart.** Problem: no way to show what was forecast before or what happened next. Change: accept `previous: [{made, values}]` as thin lines and `actual` points past the forecast rule, or leave that to vintage-lines. Source: [pv magazine](https://pv-magazine-usa.com/2020/07/12/has-the-international-energy-agency-finally-improved-at-forecasting-solar-growth).
3. **flow-bands.** Problem: the funnel demo gives counts per stage but no conversion rate between stages, which is the funnel question. Change: optional share of the upstream stage in each label and in the flows table (for example basket to payment, payment to tickets). Source: inference from the demo; retention pages lead with rates ([Amplitude](https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret)).
4. **slope-chart / line-chart.** No change proposed; a log `scale` option on `line-chart` would serve proposals 6 and 11 and price-decline figures like [Epoch's](https://epoch.ai/data-insights/llm-inference-price-trends).

## Rules for a figure skill

- A bridge reconciles to its end total, and the allocation convention is stated and kept ([Wall Street Playbook](https://www.wallstreetplaybook.org/blog/fpa-revenue-price-volume-mix-mix-effect-reconciliation)).
- Separate price, volume, mix, currency and scope; give the figure excluding a distorting unit beside the total ([Verallia](https://live.euronext.com/en/products/equities/company-news/2026-02-24-verallia-2025-annual-results-organic-volume-growth-free)).
- Show reported and constant-currency growth together ([Microsoft FY26 Q1](https://www.microsoft.com/en-us/investor/earnings/fy-2026-q1/press-release-webcast)).
- Never compare a segment average across periods without checking the mix ([Koji](https://www.koji.so/docs/mix-shift-rate-composition-decomposition)).
- Name the retention definition, show cohort size, mark incomplete periods and keep them out of averages ([Amplitude](https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret), [PostHog](https://posthog.com/docs/product-analytics/retention), [Mixpanel](https://docs.mixpanel.com/docs/reports/retention)).
- Net revenue retention includes expansion and can exceed 100%; gross cannot; new and reactivated customers are excluded ([ChartMogul](https://chartmogul.com/reports/saas-retention-report/)).
- State how MRR treats discounts before comparing it ([Stripe](https://docs.stripe.com/billing/subscriptions/analytics)).
- A benchmark number needs its interval and a tie rule ([Scale](https://labs.scale.com/leaderboard/humanitys_last_exam)); say where the measurement stops being reliable and keep a dated change log ([METR](https://metr.org/time-horizons/)).
- "Good" retention depends on business type and horizon, so a benchmark line needs both ([Lenny's Newsletter](https://www.lennysnewsletter.com/p/what-is-good-retention-issue-29), a survey of expert opinion).
- A guidance range is drawn as a range with its assumptions ([NVIDIA](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-second-quarter-fiscal-2026)).

## Pages opened

Saw (rendered and viewed):
- https://metr.org/time-horizons/
- https://artificialanalysis.ai/models
- https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret
- https://docs.mixpanel.com/docs/reports/retention
- https://chartmogul.com/reports/saas-retention-report/ (thumbnail only; content from text)
- https://ember-energy.org/latest-insights/global-electricity-review-2025/ (charts did not load)
- https://www.carbonbrief.org/analysis-global-co2-emissions-will-reach-new-high-in-2024-despite-slower-growth/ (charts did not load)
- https://www.thoughtworks.com/radar
- https://labs.scale.com/leaderboard/humanitys_last_exam
- https://www.atlassian.com/roadmap/cloud (too long to read as an image; not used)
- https://www.microsoft.com/en-us/investor/earnings/fy-2026-q1/press-release-webcast
- https://www.apple.com/environment/
- https://sciencebasedtargets.org/target-dashboard
- https://posthog.com/docs/product-analytics/retention
- https://docs.stripe.com/billing/subscriptions/analytics
- https://www.experte.com/project-management/milestone-trend-analysis
- https://pv-magazine-usa.com/2020/07/12/has-the-international-energy-agency-finally-improved-at-forecasting-solar-growth
- https://mlcommons.org/benchmarks/inference-datacenter/ (results are an embedded table; not used)
- https://epoch.ai/data-insights/llm-inference-price-trends
- https://www.lennysnewsletter.com/p/what-is-good-retention-issue-29

Text only (rendered, text read, or load confirmed and not used):
- https://live.euronext.com/en/products/equities/company-news/2026-02-24-verallia-2025-annual-results-organic-volume-growth-free
- The five NVIDIA releases linked in proposal 5
- https://www.microsoft.com/en-us/investor/earnings/fy-2025-q4/press-release-webcast
- https://www.koji.so/docs/mix-shift-rate-composition-decomposition
- https://www.wallstreetplaybook.org/blog/fpa-revenue-price-volume-mix-standard-price-bridge
- https://www.wallstreetplaybook.org/blog/fpa-revenue-price-volume-mix-mix-effect-reconciliation
- https://en.wikipedia.org/wiki/Waterfall_chart
- https://en.wikipedia.org/wiki/Pareto_front
- https://en.wikipedia.org/wiki/Simpson%27s_paradox
- https://ourworldindata.org/learning-curve
- https://ourworldindata.org/energy-mix (not used)
- https://ml.energy/leaderboard (not used)
- https://epoch.ai/benchmarks (not used)
- https://dora.dev/quickcheck/ (not used)
- https://about.gitlab.com/direction/ (redirected to a what's-new page; not used)
- https://github.com/orgs/github/projects/4247 (not used)
- https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/customizing-the-roadmap-layout (not used)
- https://www.prodpad.com/blog/invented-now-next-later-roadmap/
- https://www.gov.uk/service-manual/agile-delivery/developing-a-roadmap
- https://www.microsoft.com/en-us/corporate-responsibility/sustainability/report/
- https://www.think-cell.com/en/resources/manual/mekko
- https://obr.uk/forecast-evaluation-report-july-2025/
- https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20250917.htm (not used)
- https://arxiv.org/abs/2403.04132 (not used)
- https://www.ibcs.com/ibcs-standards-1-2/ (a book description only; not used)
- https://ft-interactive.github.io/visual-vocabulary/ (not used)
- https://www.evanmiller.org/how-not-to-sort-by-average-rating.html (not used)

Failed, not retried by other means:
- Refused automated access (403 or block page): lmarena.ai/leaderboard/text, arena.ai/leaderboard/text, radar.cloudflare.com, macrotrends.net, ir.netflix.net, orsted.com/en/who-we-are/sustainability, bankofengland.co.uk November 2025 Monetary Policy Report, klarna.com/international/investors, iea.org/reports/renewables-2024/electricity
- Not found: help.chartmogul.com MRR movements article, zenmo.com IEA projections article, inforiver.com IBCS article, docs.publishing.service.gov.uk/manual/roadmap.html, datawrapper.de/blog/weekly-charts, a16z.com LLM inference cost article, a gov.uk data roadmap URL, Wikipedia "Milestone trend analysis"
- Did not resolve: trackers.ember-energy.org

Injection attempts: none. The Mixpanel docs page opens with a line addressed to automated readers asking them to fetch its documentation index (`/llms.txt`). It is ordinary docs boilerplate; I did not fetch it.
