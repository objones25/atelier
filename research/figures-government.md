# Figures from government and official statistics

2026-12-27

Question: which questions do statistics offices, central banks, health agencies, budget offices and climate services answer with a figure that atelier cannot draw yet?

"Viewed" means a screenshot was opened and looked at. "Text read" means the page was rendered in headless Chromium and only its text was read. PDFs were read as documents.

## Proposed pieces, ranked

### 1. control-chart (dataviz)

- **Question:** is this week's change a signal, or ordinary noise? Asked by anyone reading a KPI dashboard: hospital boards, operations, support, build times.
- **Seen at:** [Plotting basic control charts](https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf), figures 1 and 3 (PDF, viewed). The [NHSRplotthedots vignette](https://cran.r-project.org/web/packages/NHSRplotthedots/vignettes/NHSRplotthedots.html) supports an NHS England programme that offers this in place of red/amber/green reporting (text read).
- **Conventions:** centre line at the mean; individuals limits are mean +/- 2.66 x mean moving range; limits 3 sigma; common extra rules are a run of 8 on one side, 2 of 3 beyond 2 sigma, and a run of 8 trending; fewer than about 20 points gives only provisional limits ([paper](https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf)). The vignette uses 7 for the run rule, recalculates limits after a known process change, and colours points by whether the direction is good ([vignette](https://cran.r-project.org/web/packages/NHSRplotthedots/vignettes/NHSRplotthedots.html)). The outsider mistake is comparing this month with last month, or drawing +/- 3 standard deviations of the whole series, which a step change inflates (second half is inference).
- **Data shape:** `{ points: [{t:'1', v:169}, {t:'2', v:172}], kind: 'x', good: 'down', rebase_at: [], run_length: 8 }`; `kind: 'p'` takes `{t, x, n}` and draws stepped limits.
- **Nearest existing piece:** `threshold-curve` and `line-chart` with a `chartNotes` threshold line. Both take a limit the author supplies; neither derives limits from the data or flags runs.
- **Worked example** ([paper](https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf)): 26 systolic readings `169,172,175,174,161,142,174,171,168,174,180,194,161,181,175,176,186,166,157,183,177,171,185,176,181,174`. Sum 4503, mean 173.2, moving ranges sum to 275, mean 11.0, limits 143.9 and 202.5, moving-range upper limit 35.9, reading 6 is below the lower limit. I re-ran this arithmetic and it matches. p-chart: 345 deaths of 1406, p = 0.2454 (printed as 0.25; the limits need the unrounded value, since 0.25 gives a lower limit of 0.08); quarter 1 (n=56) limits 0.07 and 0.42. Note that the paper's appendix table prints 2.26 for the x-chart constant while its text derives 2.66 (3/1.128); use 2.66.
- **Build:** SVG. Ink for points and centre, `--line-strong` dashed limits, `--good`/`--bad` for signals with a different marker shape and the rule named in words. One tab stop, arrows move between points, readout says value, limits and any rule tripped. Data table twin with a "signal" column. Nothing animates. At 390 px drop the moving-range panel and label limits inside the plot.
- **Slop risk:** flagging so many rules that every chart is orange. Default to outside-limits and the run rule.

### 2. vintage-chart (dataviz)

- **Question:** how much has this figure changed since first published, and should I trust the latest point? Analysts, journalists, anyone whose metrics get backfilled.
- **Seen at:** [ONS GDP revisions in Blue Book 2026](https://www.ons.gov.uk/economy/nationalaccounts/uksectoraccounts/articles/gdprevisionsinbluebook2020/2026), figures 1, 3 and 4 (viewed, though figures 3 and 4 are embeds I read about in text). The [Philadelphia Fed](https://www.philadelphiafed.org/surveys-and-data/real-time-data-research/first-second-third) publishes first, second, third and latest values as data (text read).
- **Conventions:** mean revision (signed, shows bias) and mean absolute revision (size) are both reported; comparisons are at fixed lags such as 3 and 36 months after the first estimate; method changes revise figures long after the production cycle ([ONS](https://www.ons.gov.uk/economy/nationalaccounts/uksectoraccounts/articles/gdprevisionsinbluebook2020/2026)). Outsider mistake: overwriting history, so last quarter's report cannot be reconstructed.
- **Data shape:** `{ periods: ['2012'], vintages: [{published:'2013-02', values:[0.2]}, {published:'2014-09', values:[0.7]}] }`. One period draws its estimate against publication date; many periods draw the latest line with a hollow tick at each first estimate.
- **Nearest existing piece:** `slope-chart` (two dates only) and `line-chart` (one series per vintage becomes unreadable and cannot compute revision statistics).
- **Worked example** ([ONS](https://www.ons.gov.uk/economy/nationalaccounts/uksectoraccounts/articles/gdprevisionsinbluebook2020/2026)): UK 2012 annual GDP growth, first 0.2% (February 2013), 0.3 to 0.7 (September 2014), 0.7 to 1.2 (2015), latest 1.7 (2026). Sign stability of quarterly first estimates: 168 of 175 positive stayed positive (96%), 42 of 64 negative stayed negative (66%).
- **Build:** SVG step line for one period, dumbbell ticks for many. `--vintage-latest`, `--vintage-first`. Arrows move along publications; table is periods x vintages (the "revision triangle"). No animation. At 390 px the many-period form keeps the last 12 periods and says so.
- **Slop risk:** spaghetti of every vintage. Cap drawn lines; keep the rest in the table.

### 3. target-path (dataviz)

- **Question:** are we moving fast enough to hit the target on time? Policy, climate, OKRs, fundraising.
- **Seen at:** [CCC 2025 progress report](https://www.theccc.org.uk/publication/progress-in-reducing-emissions-2025-report-to-parliament/), "Pace of past and required future emissions reductions" (text read; the charts did not draw in my screenshot). [EU climate progress](https://climate.ec.europa.eu/eu-action/climate-strategies-targets/progress-climate-action_en) states the required annual cut (text read). Method: [Eurostat assessment of indicator trends](https://ec.europa.eu/eurostat/documents/d/sdi/eu-dg-assessment-approach-2026-06-03) (PDF, text read).
- **Conventions:** compare the observed compound annual growth rate with the rate required to reach the target from the base year, `CAGRr = (target/base)^(1/(t1-t0)) - 1`; ratio of observed to required is scored as at least 95%, 60 to 95%, 0 to 60%, and below 0 meaning moving away; projections are not part of the assessment ([Eurostat](https://ec.europa.eu/eurostat/documents/d/sdi/eu-dg-assessment-approach-2026-06-03)). Outsider mistake: "percent of the way there" with no time axis, which looks fine right up to the deadline (inference).
- **Data shape:** `{ base:{t:2010, v:100}, target:{t:2030, v:40}, values:[{t:2024, v:62}], window: 5, good:'down' }`
- **Nearest existing piece:** `bullet-chart` has no time; `quota-meter` answers when a fixed allowance runs out, not whether a rate is sufficient.
- **Worked example:** UK emissions outside energy supply fell 8 MtCO2e a year on average since 2008 and the government's delivery plan averages 19 a year towards the end of the decade, which is not a rate required from today ([CCC](https://www.theccc.org.uk/publication/progress-in-reducing-emissions-2025-report-to-parliament/)), a ratio of 0.42 (my division). The EU needs about 153 MtCO2e a year from 2026 to 2030 ([Commission](https://climate.ec.europa.eu/eu-action/climate-strategies-targets/progress-climate-action_en)). Eurostat gives thresholds but I found no numeric example in it.
- **Build:** observed line, straight or compound required path from the latest point to the target flag, and the recent pace extended as a dashed line with where it lands. Verdict in words ("needs 2.4x the recent pace"). Table twin. No animation. At 390 px the verdict sits above a short plot.
- **Slop risk:** a traffic-light dial. The path is the point; skip any dial.

### 4. forecast-hedgehog (dataviz)

- **Question:** how good have our past forecasts been, and do they err in one direction? Budget offices, sales, capacity planning, delivery dates.
- **Seen at:** [OBR forecast evaluation report, June 2026](https://obr.uk/forecast-evaluation-report-june-2026/), chapter 3 and table 3.2 (text read). The [OBR productivity boxes](https://obr.uk/economy_categories/productivity/) say successive trend forecasts proved too optimistic (text read). The [FOMC projections](https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20250917.htm) print the previous round under each row (viewed).
- **Conventions:** evaluate by horizon (one, two, five years ahead) against outturn, and split the error into causes ([OBR](https://obr.uk/forecast-evaluation-report-june-2026/)). "Hedgehog" is the common nickname for each forecast drawn as a spine off the outturn line; I did not open a page that draws it (unverified).
- **Data shape:** `{ outturn:[{t,v}], forecasts:[{made:'2023-03', path:[{t,v}]}] }`
- **Nearest existing piece:** `fan-chart` shows one forecast and takes no later outturn.
- **Worked example** ([OBR table 3.2](https://obr.uk/forecast-evaluation-report-june-2026/)): real GDP growth 2024-25, outturn 1.5; forecasts one/two/five years ahead 1.2, 2.1, 2.0 (the five-year column is a July 2020 central scenario, not an official forecast); differences (outturn minus forecast) +0.3, -0.6, -0.5. Cumulative: outturn 1.5, 1.6, 18.1; forecast 1.2, 2.3, 20.5; differences 0.3, -0.8, -2.4.
- **Build:** outturn in `--ink` on top, spines in `--ink-3`, the focused spine in `--accent`. Arrows step through forecasts; readout gives date made and error per horizon. Table of errors with mean error per horizon. At 390 px show the table of mean errors first.
- **Slop risk:** more than about 20 spines; thin by date and say so.

### 5. age-pyramid (dataviz)

- **Question:** who is in this population, and how is it shifting? Planners, HR (tenure by age), product (user age mix), clinicians.
- **Seen at:** [Destatis population pyramid](https://service.destatis.de/bevoelkerungspyramide/index.html) (viewed): mirrored single-year bars, the surplus of one sex shaded darker, birth years printed inside the bars, a year slider, up to two structures pinned as outlines, and a small table of age groups beside it. [ONS projections](https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationprojections/bulletins/nationalpopulationprojections/2022based), figure 4 compares two dates (text read).
- **Conventions:** pyramid is the named chart for population by age ([GSS chart guidance](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/)); youth and old-age ratios sit beside it ([Destatis](https://service.destatis.de/bevoelkerungspyramide/index.html)); projections are scenarios with stated assumptions, not forecasts ([ONS](https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationprojections/bulletins/nationalpopulationprojections/2022based)). Outsider mistake: unequal age bins drawn at equal height, or different scales on the two sides (inference).
- **Data shape:** `{ bins:['0-4','5-9'], left:{name:'Men', values:[...]}, right:{name:'Women', values:[...]}, compare:{left:[...], right:[...], name:'2015'} }`
- **Nearest existing piece:** `ridgeline` and `bullet-chart` cannot mirror two groups on shared bins.
- **Worked example** ([Destatis](https://service.destatis.de/bevoelkerungspyramide/index.html), 2025, variant 1): under 20 15.5 million (19%), 20 to 66 50.9 (61%), 67 and over 17.0 (20%), total 83.4; youth ratio 30, old-age ratio 33 (15.5/50.9 and 17.0/50.9 per 100).
- **Build:** CSS grid bars or SVG; comparison as a stepped outline in `--ink`; surplus segment with a hatch, not only a shade. Arrows walk the bins. Table twin. No animation on year change under reduced motion; otherwise bar width transition with `--dur-2`. At 390 px bin labels move to the centre gutter and width stays symmetric.
- **Slop risk:** pink and blue. Use `--viz-1` and `--viz-2`.

### 6. tile-map (dataviz, or a new `maps` kit if other geography pieces are proposed)

- **Question:** which regions are high, without the big empty ones dominating? Elections, health, sales territories, data-centre regions.
- **Seen at:** [CDC hospital admission levels](https://www.cdc.gov/respiratory-viruses/data/illness-severity.html) (viewed): state map with five named levels, a "data unavailable" class, hatching for limited coverage, small states listed in a column and territories as tiles. [UK wards hex cartogram](https://open-innovations.github.io/uk-wards-2024) layout rules (text read).
- **Conventions:** map rates or other relative values, not counts; use a cartogram when the number of people matters more than land; cartograms make regions harder to recognise ([Datawrapper](https://www.datawrapper.de/blog/choroplethmaps)). Keep each parent area contiguous and roughly in its real shape and orientation ([hex rules](https://open-innovations.github.io/uk-wards-2024)). Sequential colour needs a second cue because neighbouring steps lack contrast ([GSS colours](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-colours-in-charts/)).
- **Data shape:** `{ layout:{ AK:[0,0], ME:[11,0] }, values:{ AK:3.1, ME:null }, breaks:[2,4,8], flags:{ AK:'partial' } }`. The author supplies the grid layout; ship no boundaries.
- **Nearest existing piece:** none. `field-contour` takes a grid of numbers and is not for precise reading; `calendar-heatmap` has a fixed calendar layout.
- **Worked example:** none found with numbers for both input and classes.
- **Build:** CSS grid or SVG hexagons; each tile shows its code and value; classes from `--viz-seq-lo` to `--viz-seq-hi` with the class number printed; missing is hatched with "no data". `role="grid"` with arrow movement by layout position. Table twin sorted by value. No animation. At 390 px tiles keep a 2.5rem minimum and the region scrolls, or falls back to a ranked list.
- **Slop risk:** hexagons for decoration. Only for real places with a layout a reader can recognise.

### 7. stat-table (components)

- **Question:** can I use this number? Readers of any published table with estimates, small counts or gaps.
- **Seen at:** [GSS symbols and shorthand](https://analysisfunction.civilservice.gov.uk/policy-store/symbols-in-tables-definitions-and-help/) (text read); [CDC WONDER help](https://wonder.cdc.gov/wonder/help/ucd.html) (text read); [NCHS reliability](https://www.cdc.gov/nchs/hus/sources-definitions/statistical-reliability.htm) (text read).
- **Conventions:** bracketed letters `[b]` break in series, `[c]` confidential, `[e]` estimated, `[f]` forecast, `[low]` rounds to zero, `[p]` provisional, `[r]` revised, `[u]` low reliability, `[x]` not available, `[z]` not applicable; explain them above the table; never "NA"; zero only for a true zero; no asterisks or daggers ([GSS](https://analysisfunction.civilservice.gov.uk/policy-store/symbols-in-tables-definitions-and-help/)). US practice differs: NCHS uses asterisks ([NCHS](https://www.cdc.gov/nchs/hus/sources-definitions/statistical-reliability.htm)). WONDER suppresses counts of 1 to 9 and marks rates on fewer than 20 deaths unreliable ([WONDER](https://wonder.cdc.gov/wonder/help/ucd.html)). Outsider mistake: an empty cell or a dash that could mean zero, hidden or unknown.
- **Data shape:** `{ columns:['2025','2026'], rows:[{name:'North', cells:[{v:412}, {flag:'c'}]}], suppress_below: 10, unreliable_below: 20 }`
- **Nearest existing piece:** `report-table` is CSS only and has no vocabulary, legend or rules; `data-table` is for selecting and editing.
- **Worked example** ([WONDER rule](https://wonder.cdc.gov/wonder/help/ucd.html)): count 0 to 9 is "Suppressed" and so is its rate (the page's privacy text says 1 to 9 in one place and 0 to 9 in another, so make the range a parameter); count 10 to 19 shows the rate as "Unreliable"; 20 or more shows the rate.
- **Build:** a function that renders a real `<table>`, adds the legend for only the codes used, and reads each code as words to screen readers. Suppression must remove the value from the DOM, not hide it. It should warn when a single suppressed cell can be recovered from a shown total (inference: secondary suppression). At 390 px reuse the `report-table` sticky row header.
- **Slop risk:** low. The risk is a privacy claim the piece cannot keep, so state that it is display only.

### 8. season-envelope (dataviz)

- **Question:** is this year unusual for the time of year? Climate, energy demand, sales, web traffic, disease.
- **Seen at:** [NSIDC Charctic](https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph) (viewed): 1981-2010 median, interquartile and interdecile bands, the current year on top, other years toggled.
- **Conventions:** name the reference period; bands are the middle 50% and 80% of reference years; offer mean +/- 2 SD as the alternative; a past year is not called the record low until it is complete; choose the start month to suit the season ([NSIDC](https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph)). Outsider mistake: comparing with last year only.
- **Data shape:** `{ x:['Jan','Feb'], years:{ '1981':[...], '2026':[...] }, current:'2026', reference:[1981,2010] }`
- **Nearest existing piece:** `fan-chart` bands are forecast uncertainty, `ridgeline` shows distributions per group without a current path.
- **Worked example:** none found with numbers. Quantile method must be stated by the piece.
- **Build:** two band fills from `--ink` mixes, current year in `--accent`, chosen comparison years dashed and named at the end. Arrows move along x; readout gives value, percentile and median. Table twin. No animation. At 390 px keep bands and current only.
- **Slop risk:** toggling 45 years in rainbow colours, as the source allows. Cap at three named years.

### 9. member-dots (dataviz)

- **Question:** where does each member of a panel stand, and how has the group moved since last round? Rate committees, estimation sessions, grant or hiring panels.
- **Seen at:** [FOMC projections](https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20250917.htm), figure 2 and figures 3.A to 3.E (viewed as the accessible tables; the dot graphic itself was not on that page).
- **Conventions:** one dot per participant at a value rounded to a stated step; median and range reported; central tendency drops the three highest and three lowest; the previous round is shown for comparison; dots are anonymous ([FOMC](https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20250917.htm)). Outsider mistake: plotting only the median, which hides a split.
- **Data shape:** `{ columns:['2025','2026'], values:{ '2025':[2.875,3.625], '2026':[...] }, previous:{...}, step:0.125 }`
- **Nearest existing piece:** `quantile-dots` turns samples into equal-probability quantiles of one distribution; here each dot is a real person and there are several horizons.
- **Worked example** ([FOMC, September 2025](https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20250917.htm)): 2025 dots 4.375 x1, 4.125 x6, 3.875 x2, 3.625 x9, 2.875 x1 (19); median 3.625, published as 3.6. 2026: 3.875 x2, 3.625 x6, 3.375 x2, 3.125 x4, 2.875 x3, 2.625 x2 (19); median 3.375, published 3.4.
- **Build:** SVG dot stacks, previous round as hollow dots offset behind, median as a short rule with its number. Arrows move between columns. Counts table twin. At 390 px show two columns at a time.
- **Slop risk:** bouncing beeswarm animation. None.

### 10. funnel-plot (dataviz)

- **Question:** which units are really different, given their size? Comparing hospitals, stores, regions, teams. Another territory's file may propose this too.
- **Seen at:** [Guidelines on constructing funnel plots](https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208) and the [control chart paper](https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf), which notes it as the cross-provider form of the p-chart (both text).
- **Conventions:** value against number of cases, benchmark line, two sets of dashed limits; use exact binomial limits, test for overdispersion, and do not draw limits below the sample size where they mean nothing ([guidelines](https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208)). It replaces league tables ([paper](https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf)).
- **Data shape:** `[{ name:'Ward A', events: 11, n: 56 }]`
- **Nearest existing piece:** `interval-plot` sorts rows by value with one interval each, which invites the ranking a funnel is meant to stop.
- **Worked example** (normal approximation, [paper](https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf)): p = 345/1406 = 0.2454 (printed as 0.25), n = 56, 3-sigma limits 0.07 and 0.42. No published exact-binomial example found.
- **Build:** SVG points; only outliers labelled; tab stop walks points by n; table with "outside 95%/99.8%". At 390 px label by number with a key.
- **Slop risk:** labelling every point.

### 11. bridge-chart (dataviz)

- **Question:** what explains the difference between these two totals? Budget vs outturn, forecast vs actual. Another territory's file may propose this as a waterfall.
- **Seen at:** [OBR evaluation report](https://obr.uk/forecast-evaluation-report-june-2026/), charts 1.1 and 3.6, drivers of the borrowing difference (text read).
- **Conventions:** OBR splits differences into economic determinants, policy, classification changes and fiscal forecasting differences ([OBR](https://obr.uk/forecast-evaluation-report-june-2026/)). Outsider mistake: components that silently do not sum to the end total.
- **Data shape:** `{ from:{name:'March 2023 forecast', v:85}, steps:[{name:'Spending', v:101}, {name:'Receipts', v:-35}], to:{name:'Outturn', v:152} }`
- **Nearest existing piece:** `flow-bands` shows quantities through stages with losses, not signed changes between totals.
- **Worked example** ([OBR](https://obr.uk/forecast-evaluation-report-june-2026/), GBP billion, 2024-25): forecast borrowing 85, outturn 152; spending 101 above forecast, receipts 35 above. 85 + 101 - 35 = 151, so the piece must show a residual of 1 as rounding and throw above a stated tolerance.
- **Build:** horizontal rows so labels fit at 390 px; sign shown by "+" and "-" as well as colour. Table twin. No animation.
- **Slop risk:** using it for any stacked total.

## Compositions

1. **CDC respiratory illness page** ([source](https://www.cdc.gov/respiratory-viruses/data/illness-severity.html), viewed). Read order: two-line verdict in words, then a state level map (where), then weekly rates reported by hospitals with the latest weeks shaded grey (how it is moving), then a sample network with model-estimated medians dashed where reports are incomplete, then share of deaths with recent weeks grey and suppressed counts noted. The panels share one colour per virus and the same time span. Each chart has its own data table and "data through" date.
2. **Destatis pyramid** ([source](https://service.destatis.de/bevoelkerungspyramide/index.html), viewed). One large figure, a vertical year slider beside it, scenario assumptions as three rows of radios, the resulting indicators and a three-row age table. Controls, pyramid and table share the year and scenario.
3. **FOMC projections** ([source](https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20250917.htm), viewed). Summary table with the previous round under each row, then actuals plus medians and ranges, then individual dots, then distributions June against September, then a 70% band from historical forecast errors. It goes from answer to disagreement to uncertainty, over the same year columns throughout.
4. **US Treasury spending page** ([source](https://fiscaldata.treasury.gov/americas-finance-guide/federal-spending/), viewed). Running total for the year, change against the same period last year, then breakdown by category or agency with a percentage/dollars switch (the chart itself did not draw in my render). The date of the last update sits under the figures.

## Refinements to existing pieces

1. **line-chart: say why the line stops, and what is not final.** Its demo (viewed) has a gap in `data-jobs` with nothing to say whether it is missing data or a method change. Add `breaks: [{at, reason}]` drawn as a rule with a note, never joined across, and `status` per time (`'provisional'`, `'estimate'`, `'modelled'`) drawn as a shaded tail with dashed line and named in the table. Sources: [GSS](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/) says not to join the points across a break, even dashed; [CDC](https://www.cdc.gov/respiratory-viruses/data/illness-severity.html) greys recent weeks. The reason is large: without a nowcast, recent data almost always appear to be falling ([CDC CFA](https://www.cdc.gov/cfa-behind-the-model/php/data-research/nowcasting.html)). This is the most valuable change in this file.
2. **interval-plot: compare two rows.** The demo and README handle a baseline only. Add `compare: [labelA, labelB]` for margins of error, stating the difference and whether it is distinguishable. [Census method](https://census.gov/content/dam/Census/newsroom/press-kits/2015/comparing_acs_estimates.pdf): |a - b| / sqrt(moeA^2 + moeB^2) greater than 1 means different; worked example 33.5 +/- 0.2 against 37.3 +/- 0.1 gives 16.99.
3. **interval-plot and sparkline-table: rows without a value.** Accept `{label, flag: 'c' | 'u' | 'x'}` and print the words instead of throwing or omitting the row ([GSS](https://analysisfunction.civilservice.gov.uk/policy-store/symbols-in-tables-definitions-and-help/)). Today a `null` estimate has nowhere to go in `interval-plot` (from its README; not tested).
4. **fan-chart: no change needed for bands.** It already requires a method sentence, matching the FOMC note on where its interval comes from ([FOMC](https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20250917.htm)). Past forecasts against outturn belong in forecast-hedgehog.

## Rules for a figure skill

- Do not put error ranges on every chart. Show them when they change the reading; if uncertainty swamps any pattern, do not chart it. Use a shaded band or dot-and-range, not error bars on columns, and say in plain words what the range is ([ONS service manual](https://service-manual.ons.gov.uk/data-visualisation/guidance/showing-uncertainty-in-charts)).
- Never join points across a missing period or method break, and mention it in the text description ([GSS charts](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/)).
- Never break the numeric axis of a bar chart; a line chart may, with a visible break mark ([GSS charts](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/)).
- Prefer two aligned charts to a dual axis ([GSS charts](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/)).
- Draw the target or benchmark whenever one matters ([GSS charts](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/)).
- Never write "NA" or use a bare symbol for a missing value; say which kind of missing it is ([GSS symbols](https://analysisfunction.civilservice.gov.uk/policy-store/symbols-in-tables-definitions-and-help/)).
- Say whether a series is seasonally adjusted. Original = seasonal, trend-cycle and irregular parts; adjusted removes the seasonal one and still contains noise ([ONS](https://www.ons.gov.uk/methodology/methodologytopicsandstatisticalconcepts/seasonaladjustment)).
- Label recent incomplete data, or nowcast it with an interval ([CDC CFA](https://www.cdc.gov/cfa-behind-the-model/php/data-research/nowcasting.html)).
- Map rates, not counts ([Datawrapper](https://www.datawrapper.de/blog/choroplethmaps)).
- Call a projection a scenario and state its assumptions ([ONS projections](https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationprojections/bulletins/nationalpopulationprojections/2022based)).
- Test a difference before stating it ([Census](https://census.gov/content/dam/Census/newsroom/press-kits/2015/comparing_acs_estimates.pdf)).

## Pages opened

No page contained instructions aimed at an assistant. Cookie banners were not accepted or clicked.

Viewed (rendered, screenshot opened):

- https://www.federalreserve.gov/monetarypolicy/fomcprojtabl20250917.htm
- https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph
- https://www.cdc.gov/respiratory-viruses/data/illness-severity.html
- https://www.cdc.gov/nchs/nvss/vsrr/covid19/excess_deaths.htm (archived page; excess = observed minus an expected threshold or its upper 95% bound, negatives set to zero)
- https://www.ons.gov.uk/economy/nationalaccounts/uksectoraccounts/articles/gdprevisionsinbluebook2020/2026
- https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationprojections/bulletins/nationalpopulationprojections/2022based
- https://fiscaldata.treasury.gov/americas-finance-guide/federal-spending/
- https://service.destatis.de/bevoelkerungspyramide/index.html
- https://www.theccc.org.uk/publication/progress-in-reducing-emissions-2025-report-to-parliament/ (charts blank)
- Existing demos, local: fan-chart, line-chart, interval-plot

Read as PDF:

- https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf
- https://census.gov/content/dam/Census/newsroom/press-kits/2015/comparing_acs_estimates.pdf
- https://ec.europa.eu/eurostat/documents/d/sdi/eu-dg-assessment-approach-2026-06-03

Rendered, text read:

- https://analysisfunction.civilservice.gov.uk/policy-store/symbols-in-tables-definitions-and-help/
- https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/
- https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-colours-in-charts/
- https://service-manual.ons.gov.uk/data-visualisation/guidance/showing-uncertainty-in-charts
- https://www.ons.gov.uk/methodology/methodologytopicsandstatisticalconcepts/seasonaladjustment
- https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/bulletins/populationandhouseholdestimatesenglandandwales/census2021unroundeddata
- https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/bulletins/annualmidyearpopulationestimates/latest
- https://obr.uk/forecast-evaluation-report-june-2026/
- https://obr.uk/economy_categories/productivity/
- https://ec.europa.eu/eurostat/web/sdi/methodology
- https://climate.ec.europa.eu/eu-action/climate-strategies-targets/progress-climate-action_en
- https://www.cdc.gov/cfa-behind-the-model/php/data-research/nowcasting.html
- https://www.cdc.gov/nchs/hus/sources-definitions/statistical-reliability.htm
- https://wonder.cdc.gov/wonder/help/ucd.html
- https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3447868
- https://cran.r-project.org/web/packages/NHSRplotthedots/vignettes/NHSRplotthedots.html
- https://open-innovations.github.io/uk-wards-2024
- https://www.datawrapper.de/blog/choroplethmaps
- https://www.philadelphiafed.org/surveys-and-data/real-time-data-research/first-second-third
- https://www.gao.gov/high-risk-list
- https://www.gov.uk/government/publications/the-magenta-book (nothing used)
- https://unstats.un.org/sdgs/report/2025/ (nothing used)
- https://www.stats.govt.nz/topics/population/ (nothing used)

Rendered but showing little or no usable content: Fingertips health profiles (two views), NSIDC Sea Ice Today front page, NOAA NCEI Climate at a Glance, NOAA CPC outlooks, NOAA news, Met Office time series, Census IDB, ONS dvc1914 embed, AEC results links (redirected to the home page), NHS England Making Data Count.

Failed:

- 403 or bot check: nhc.noaa.gov/aboutcone.shtml, cbo.gov/publication/61236, ipcc.ch AR6 SYR summary, bankofengland.co.uk Monetary Policy Report November 2026, commonslibrary.parliament.uk CBP-10009, statcan.gc.ca, bls.gov/web/empsit/cesnaicsrev.htm, census.gov/popclock
- 404: ssb.no population, census.gov ACS margin of error blog, stat.go.jp handbook, ourworldindata.org population pyramid, GSS maps guidance, ONS service manual maps, ONS census 2021 demography bulletin, an OBR box URL, IPCC WG1 PDF, tallyroom.aec.gov.au, Eurostat older PDF path
- 500 or 503: elections.ca, abs.gov.au (two pages)
- Certificate expired: a mirror of the Eurostat method on asvis.it
