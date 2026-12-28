# Fact-check of the figures plan

2026-12-27.

## Method

Checked `figures-plan.md` against the sections of the six `figures-*.md` files behind its 12 pieces and its interval-plot, line-chart and strip-chart improvements. Cited pages were opened with headless Playwright; PDFs were downloaded and read as text and as rendered pages. Figures whose form matters were screenshotted or downloaded and looked at. Sums, Kaplan-Meier tables, control limits and the meta-analysis were recomputed with new scripts. Nothing refused automated access among the pages tried. Pages with live data are as of 2026-12-27.

Verdicts: **confirmed**, **wrong**, **overstated** (the source says less, or something narrower), **could not check**. A row can bundle several related claims that share a verdict. "PMC123" means `https://pmc.ncbi.nlm.nih.gov/articles/PMC123/`.

## Corrections to make first

1. **The forest figure in PMC9168942 does not have a log axis.** Its ticks 0.1, 0.2, 0.4, 0.6, 0.8 are evenly spaced. Cite the metafor figure or the empagliflozin label for a log axis.
2. **PMC6193208 recommends 95% and 99% limits, not 95% and 99.8%.** It mentions 99.8% only when reporting another study.
3. **The funnel and p-chart example needs p = 345/1406, not 0.25.** With 0.25 the lower limit for n = 56 rounds to 0.08, not 0.07.
4. **PMC3059453 prints 0.8695 and 0.8260** at days 21 and 27. The research gives 0.8696 and 0.8261, which are the exact values. A test needs a tolerance or must say it uses the arithmetic.
5. **The pv magazine page does draw a forecast hedgehog.** The plan says no researcher saw one.
6. **The six-point trend and 14-point alternating rules are listed by NIST apart from the WECO rules**, and the 1 in 91.75 false-alarm figure is for WECO.
7. **Verallia prints 692.2** as the closing EBITDA in its table; 692 is the headline rounding.
8. **Mixpanel's 56% differs from the pooled 60% because of its formula**, not only its 825.00 slip. It weights counts and sizes by cohort size.
9. **CCC's 19 MtCO2e a year** is what the government's delivery plan requires toward the end of the decade, not a required rate from today.

## 1. control-chart

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Centre at mean; limits mean +/- 2.66 x mean moving range; MR upper limit 3.267 x mean MR | https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf | confirmed | As stated, with 3/1.128 = 2.66 |
| Appendix prints 2.26 against 2.66 in the text | same | confirmed | Page 145 prints 2.26 |
| Run of 8 on one side, 2 of 3 beyond 2 SD, run of 8 trending | same | confirmed | "Widely recommended"; some prefer 7; more rules mean more false alarms |
| Under about 20 points gives provisional limits | same | confirmed | 20-25 points to firm up; fewer is still useful |
| 26 readings; sum 4503; mean 173.2; MR sum 275; mean 11.0; limits 143.9 and 202.5; MR limit 35.9; reading 6 below | same, figure 1 | confirmed | All 26 values match digit for digit; recomputed; chart pair looked at |
| p-chart: 345 of 1406; n = 56 gives 0.07 and 0.42 | same, figure 3 | overstated | Totals and limits match; "p = 0.25" is rounded from 0.2454 (correction 3) |
| NIST ten values: mean 50.81, MR 1.8778, UCL 55.8041, LCL 45.8159, no signal | https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm | confirmed | All values match; recomputed |
| EWMA: centre 50, s 2.0539, lambda 0.3, limits 52.5884 and 47.4115, starts 50.00, 50.60, 49.52, 20 inputs | https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc324.htm | confirmed | As stated |
| Run rules include 6 trending and 14 alternating as Western Electric rules; false alarms 1 in 371 to 1 in 91.75 | https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm | overstated | Numbers match; trend rules are a separate line under the WECO table (correction 6) |
| Limits frozen, recomputed only for a reason; specification limits differ from control limits | same | confirmed | Reasons given include 30 more points with no known change |
| A2, D3, D4 for subgroups with a range chart | https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc321.htm | confirmed | As stated |
| Run of 7, rebasing, colour by improvement direction, offered in place of RAG | https://cran.r-project.org/web/packages/NHSRplotthedots/vignettes/NHSRplotthedots.html | confirmed | As stated |

## 2. forecast-record

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Table 3.2: outturn 1.5; forecasts 1.2, 2.1, 2.0; differences +0.3, -0.6, -0.5; cumulative 1.5/1.6/18.1, 1.2/2.3/20.5, 0.3/-0.8/-2.4 | https://obr.uk/forecast-evaluation-report-june-2026/ | confirmed | All digits match; difference is outturn minus forecast |
| One, two and five years ahead | same | overstated | The five-year column is a July 2020 central scenario, which OBR says "was not an official forecast" |
| Past productivity forecasts too optimistic | https://obr.uk/economy_categories/productivity/ | confirmed | As stated |
| FOMC prints the previous round under each row | https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20250917.htm | confirmed | "June projection" rows |
| Actual solid to now; day-ahead dotted, hour-ahead dashed; time of reading shown | https://www.caiso.com/todays-outlook | confirmed | Chart looked at |
| Actual solid turns to dotted forecast at a "now" line | https://www.ercot.com/gridmktinfo/dashboards/supplyanddemand | confirmed | Chart looked at |
| Guidance/actual 43.0/44.1, 45.0/46.7, 54.0/57.0, 65.0/68.1, open 78.0, each +/- 2%; above by 2.6, 3.8, 5.6, 4.8% and above the band | the five NVIDIA releases linked in the corporate file | confirmed | All match; recomputed |
| No researcher saw a page drawing a hedgehog | https://pv-magazine-usa.com/2020/07/12/has-the-international-energy-agency-finally-improved-at-forecasting-solar-growth | wrong | Its chart draws each year's forecast as a line leaving the actual-history line. Chart looked at |

## 3. survival-steps

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Extended at-risk/censored/events table and CIs most liked of 1,174; fading and at-risk charts unpopular | PMC6773317 | confirmed | As stated |
| Figure 5: at risk + censored + events = 418 everywhere except research year 11 = 419 | same | confirmed | Figure looked at; 39 + 208 + 172 = 419 |
| Steps only at event times; censored at t still at risk at t | https://graphpad.com/guides/prism/latest/statistics/stat_kaplan-meier_mathematics.htm | confirmed | As stated |
| 20 subjects; at risk 20,18,12,6,4,2; events 1,5,6,1,0,1; censored 1,1,0,1,2,1; S .950,.686,.343,.286,.286,.143 | same | confirmed | All match; recomputed |
| Participant 08 is (3,1) in the first table, (1,0) in the sorted one; only (1,0) reproduces | same | confirmed | (3,1) gives .950,.700,.323,.269,.269,.135 |
| Sloping lines are incorrect | PMC3059453 | confirmed | "It is incorrect to join the calculated points by sloping lines" |
| 23 subjects and Table 1; "every row" reproduced; median 263 | same | overstated | Inputs, times, at-risk counts and ten S values match; rows 21 and 27 print 0.8695 and 0.8260 (correction 4). Median 263 holds |
| US labels: percent axis, censor ticks, at-risk row, no CI band, no censored or events rows | https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287 | confirmed | First 30 figure images looked at, mostly survival curves |
| At-risk numbers run out to 0 | same | overstated | Most do; at least one (progression-free survival, three arms) ends at 1, 2, 1 |
| Event endpoints drawn rising as cumulative incidence with at-risk counts (figures 5 and 6) | https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5777b8a8-ada6-4950-8548-43a1de11f075 | confirmed | As stated |

## 4. bridge-chart

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Revenue 3,456.1 +71.3 -167.3 -78.0 +49.4 = 3,331.5 | https://live.euronext.com/en/products/equities/company-news/2026-02-24-verallia-2025-annual-results-organic-volume-growth-free | confirmed | All match; second column excludes Argentina |
| EBITDA 842.5 +57.6 -240.8 +47.7 -23.9 +9.1 | same | confirmed | All steps match; sum 692.2 |
| End "published as 692; steps give 692.2" | same | overstated | The table prints 692.2 (correction 7) |
| Solid totals, floating steps, subtotals, "bridge" | https://en.wikipedia.org/wiki/Waterfall_chart | confirmed | As stated |
| State the cross-term rule and keep it; 100 at $5 to 120 at $6 is price $120 + volume $100 | https://www.wallstreetplaybook.org/blog/fpa-revenue-price-volume-mix-mix-effect-reconciliation | confirmed | A practice question on a commercial site: weak authority for a convention. Either rule works if disclosed |
| Borrowing 85 to 152; spending 101 and receipts 35 above; residual 1 | https://obr.uk/forecast-evaluation-report-june-2026/ | confirmed | GBP 85bn, 152bn, spending +101bn, receipts +35bn; 85 + 101 - 35 = 151 |
| Differences split into economy, policy, classification, fiscal forecasting | same | confirmed | As stated |

## 5. funnel-limits

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Exact binomial limits; benchmark pooled over patients, not units; test overdispersion; do not draw limits below a minimum n | PMC6193208 | confirmed | As stated; funnel figure looked at |
| "Commonly 95% and 99.8%", cited to this page | same | wrong | It uses and recommends 95% and 99% (correction 2). 99.8% is 3 sigma, which PMC1555633 does use |
| Hospitals against case count with 3-sigma binomial limits | PMC1555633 | confirmed | Exact binomial; figure 1 looked at. Its centre is called "mean hospital performance" |
| Funnel is the cross-provider p-chart and replaces league tables | Mohammed et al PDF | confirmed | As stated |
| p = 0.25, n = 56, limits 0.07 and 0.42 | same | overstated | Use the unrounded p (correction 3). It is the paper's time-series p-chart, quarter 1, not a funnel example |

## 6. season-envelope

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| 1981-2010 median, interquartile and interdecile bands; current and record year shown; start month selectable; record low not named until the year ends | https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph | confirmed | Graph rendered and looked at |
| Mean +/- 2 SD as the alternative | same | confirmed | The graph legend reads "+/-2 Standard Deviations" |
| One grey line per past year, dashed climatology means, two recent years in colour | https://climatereanalyzer.org/clim/t2_daily/ | confirmed | Looked at |

## 7. target-path

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| CAGRr = (target/base)^(1/(t1-t0)) - 1; ratio scored >=95, 60-95, 0-60, <0%; projections excluded | https://ec.europa.eu/eurostat/documents/d/sdi/eu-dg-assessment-approach-2026-06-03 | confirmed | As stated |
| Outside energy supply fell 8 a year since 2008, must fall 19 | https://www.theccc.org.uk/publication/progress-in-reducing-emissions-2025-report-to-parliament/ | overstated | 19 is the government delivery plan's average toward the end of the decade (correction 9). 8/19 = 0.42 is right, and is not a compound rate |
| EU needs about 153 MtCO2e a year, 2026-2030 | https://climate.ec.europa.eu/eu-action/climate-strategies-targets/progress-climate-action_en | confirmed | As stated |
| 75% cut by 2030 against 2015; over 60% announced April 2025; straight path 45% by 2024 | https://www.apple.com/environment/ | confirmed | Card dated April 16, 2025; 9/15 x 75 = 45 |

## 8. signal-stack

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| One time axis, a scale per signal, class bands on their scale, class column at right | https://www.swpc.noaa.gov/communities/space-weather-enthusiasts-dashboard | confirmed | Panel looked at |
| Demand, generation, price as separate small plots, not stacked | https://grid.iamkate.com/ | confirmed | Separate plots; first screen looked at |
| A value is read against its normal range | https://www.isa.org/web/acom/article/the-high-performance-hmi | confirmed | As stated |

## 9. limit-bank

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Height 0.98 m, range 0.85-1.75 m, "Steady", "Normal" | https://check-for-flooding.service.gov.uk/station/7058 | confirmed | Same at 6:45pm on 27 December; live value |
| Bar with normal and alarm ranges and pointer; only the alarming range changes colour | https://docs.inductiveautomation.com/docs/7.9/appendix/components/display/moving-analog-indicator | confirmed | As stated |
| Bright colour for abnormal only; alarm colours not reused; code by shape, colour, text | ISA article above | confirmed | As stated |
| Acquisition state separate from limit result; expired keeps value and timestamp | https://docs.yamcs.org/yamcs-http-api/processing/subscribe-parameters/ | confirmed | ACQUIRED, NOT_RECEIVED, INVALID, EXPIRED |

## 10. cohort-grid

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Period 0 is 100%; in-progress marked; weighted or simple mean, named | https://posthog.com/docs/product-analytics/retention | confirmed | In-progress periods are marked by a tooltip; weighted is default |
| "On" and "on or after" are different measures | https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret | confirmed | As stated |
| Inputs 1000/500, 500/400, 700/10 (incomplete); 466.66, 833.33, 825.00, 56% | https://docs.mixpanel.com/docs/reports/retention | confirmed | All printed. 466.66 is the page's rounding of 466.67 |
| Pooled 900/1500 = 60% "because the page has a slip" | same | overstated | 60% is right as arithmetic; 56% follows from a different formula even with the slip fixed (correction 8) |

## 11. participant-flow

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Enrolment, allocation, follow-up, analysis; reasons counted; losses and exclusions per arm | PMC11996237 | confirmed | Figure 1 looked at |
| Records identified, included, excluded, with reasons | https://www.prisma-statement.org/prisma-2020-flow-diagram | confirmed | As stated |
| 153 - 11 = 142; 11 = 10 + 1; 92 with 10, 1, 49, 14, 3, 6 (sum 83); 142 - 92 = 50; 25 and 25; "n=50" follow-up under each arm | PMC10360129 | confirmed | Figure looked at; every digit matches |

## 12. frontier-plot

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| A dominates B if no worse on all objectives and better on one | https://en.wikipedia.org/wiki/Pareto_front | confirmed | As stated |
| Log cost axis, dotted Pareto line, shaded quadrant that includes dominated points | https://artificialanalysis.ai/models | confirmed | Chart looked at. Its line runs straight between points; steps are the research's own inference |
| No published input table and frontier set | none | could not check | An absence; no search was made |

## interval-plot improvements

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Figure has a log axis | PMC9168942 | wrong | Ticks are not log spaced (correction 1). The paper does its indifference-zone arithmetic on the log scale |
| Squares sized by n, overall-effect line, shaded zone, verdict column; compare with overall; 57.2% of 1,344 inconclusive; 85.9% lack the line | same | confirmed | Figure looked at |
| Overall 0.58 (0.46-0.74); zone 0.368-0.925; rows 0.82, 2.01, 1.39, 1.27, 0.66, 0.29 | same | confirmed | All match. Subgroup 5 (lower bound 0.58) touches the estimate exactly, a boundary a test should cover |
| Label forest: 432/3304 v 558/3305, HR 0.72 (0.64-0.82); 218/1525 v 306/1515; 214/1779 v 252/1790; log ticks; "NC." | empagliflozin label above | confirmed | All match; splits add to overall |
| Ratios against 80 and 125 limits | same | confirmed | Drug-interaction forests looked at |
| Difference forest on a linear axis, unadjusted intervals | https://www.ema.europa.eu/en/documents/assessment-report/wainzua-epar-public-assessment-report_en.pdf | confirmed | Page 76 looked at |
| 13 BCG rows of counts; first 0.41 [0.13, 1.26]; pooled 0.49 [0.34, 0.70]; Q 152.23, df 12, I2 92.2%, tau2 0.31; arrow; log axis | https://www.metafor-project.org/doku.php/plots:forest_plot | confirmed | All 52 counts match; recomputed (tau2 0.3132) |
| Block area is weight; diamond is pooled; pooling can mislead | https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10 | confirmed | As stated |
| Ratios analysed on a log scale | https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-06 | confirmed | As stated |
| Rank = 1 + entries whose lower bound beats this upper bound; eight scores; ranks 1,2,2,2,2,2,6,7; chart numbers 1 to 55 | https://labs.scale.com/leaderboard/humanitys_last_exam | confirmed | All match as of today; ranks recomputed |
| Census: difference over root sum of squared MOEs > 1; 33.5 v 37.3 gives 16.99 | https://census.gov/content/dam/Census/newsroom/press-kits/2015/comparing_acs_estimates.pdf | confirmed | As stated |

## line-chart and strip-chart improvements

| Claim | Source | Verdict | What the source says |
|---|---|---|---|
| Do not join across a gap, even dashed | https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/ | confirmed | Stated for a missing data point, under a heading that also covers method changes; points may be better than a line |
| Recent weeks greyed | https://www.cdc.gov/respiratory-viruses/data/illness-severity.html | confirmed | "Preliminary data are shaded in gray" |
| Without nowcasting recent data almost always appear to fall | https://www.cdc.gov/cfa-behind-the-model/php/data-research/nowcasting.html | confirmed | "almost always appear to be decreasing due to reporting delays" |
| strip-chart draws a flat line to now whatever the sample's age | plugin code, `strip-chart.js` | confirmed | `g.lineTo(nib, last)`; read, not run |

## Not checked

- FDA review, FDA technical specifications, NEWS2 and alarm-flood sources: no chosen piece rests on them.
- Pages cited only for proposals left out, and the general "rules for a figure skill" lists beyond the rows above.
- Absence claims ("none found with numbers").
- Statements about existing library pieces other than strip-chart, apart from a glance at `interval-plot.js` and `line-chart.js`.
