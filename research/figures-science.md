# Figures from academic and scientific publishing

2026-12-27. Which questions do scientific figures answer that the library cannot yet, and which of those help someone building a dashboard or report outside that science?

"Saw rendered" means the figure was loaded in headless Chromium and the screenshot or crop was looked at. "Read" means the page text was read and the figure was not inspected.

## Proposed pieces, ranked

All twelve are suggested for a new kit, `figures` (evidence figures that carry a method and are read closely). `dataviz` describes itself as small and dense and excludes thousands of marks, so it is a poor home (inference). If a new kit is not wanted, they fit `dataviz` except `hit-scatter`.

Common build rules, not repeated below: SVG with `viz-core`-style `<figure>`, HTML labels and a data table as the text twin; tokens `--ink --ink-2 --ink-3 --line --line-strong --accent --viz-1..4 --surface`; one tab stop per plot with arrow keys between marks and the same readout as hover; no motion, so no reduced-motion branch is needed; bad input throws; `forced-colors` sets SVG fill and stroke to `CanvasText`.

### 1. survival-steps (kit: figures)

- **Question:** how long until the event, when some have not had it yet? Asked by clinicians, and by anyone with churn, time to close a ticket, time to first purchase or hardware failure.
- **Seen at:** https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/ Figure 5, a stepped curve pair with bands and an at-risk / censored / events table under the axis (saw rendered). https://pmc.ncbi.nlm.nih.gov/articles/PMC3059453/ Table 1 (saw rendered).
- **Conventions:** draw steps; joining the points with sloping lines is wrong (https://pmc.ncbi.nlm.nih.gov/articles/PMC3059453/). A table of numbers at risk sits under the plot; in a survey, an extended table with censored and event counts and confidence intervals were the most favoured additions (https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/). Censoring is marked with ticks or counted in the table (same page). The outsider mistake is to average only the finished durations, or drop the unfinished ones (inference; the PMC3059453 text says censored subjects still carry information).
- **Data shape:** `[{name: 'annual plan', rows: [[6, true], [46, false]]}]` as `[time, eventHappened]`.
- **Nearest existing:** `line-chart`. It takes values at shared times, draws sloped segments, and has no censoring or at-risk row.
- **Worked example:** https://pmc.ncbi.nlm.nih.gov/articles/PMC3059453/ 23 subjects, days, `+` still surviving: 6, 12, 21, 27, 32, 39, 43, 43, 46+, 89, 115+, 139+, 181+, 211+, 217+, 261, 263, 270, 295+, 311, 335+, 346+, 365+. Table 1 (time, at risk, S): 6, 23, 0.9565; 12, 22, 0.9130; 21, 21, 0.8696; 27, 20, 0.8261; 32, 19, 0.7826; 39, 18, 0.7391; 43, 17, 0.6522; 89, 14, 0.6056; 261, 8, 0.5299; 263, 7, 0.4542; 270, 6, 0.3785; 311, 4, 0.2839. A node check reproduced every row, except that the paper truncates rows 21 and 27 to 0.8695 and 0.8260. Median is the first time S reaches 0.5 or less: 263 (inference from the table).
- **Build:** the piece computes the product-limit estimate; interval bands only if passed in. Knobs `--survival-steps-stroke`, `ticks` (at-risk times), `invert` (cumulative incidence). At 390 px keep the plot, thin the at-risk columns to 4, and keep full counts in the data table.
- **Slop risk:** the tail. A curve that rests on 4 subjects looks as solid as the start; fade or stop it below a stated number at risk.

### 2. season-envelope (kit: figures)

- **Question:** is this year (week, day) unusual for this point in the cycle? Asked about climate, and equally about traffic, revenue, energy use or support volume.
- **Seen at:** https://climatereanalyzer.org/clim/t2_daily/ one grey line per past year, dashed climatology means, two recent years in colour (saw rendered). https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph offers median with interquartile and interdecile bands, or mean with standard deviation (read; the graph itself was not inspected).
- **Conventions:** name the baseline period; band the middle 50% and 80% around the median (NSIDC page). Show the record year by name (same page: the default view is current year, record-low year and climatology). Outsiders compare with last year only, or with an all-time average that ignores the calendar (inference).
- **Data shape:** `{periodLabel: 'week', baseline: '2019-2024', years: {2025: [..52], 2026: [..51]}, highlight: [2026]}`
- **Nearest existing:** `line-chart` (12 series at most, no percentile bands, no "where does today rank"); `field-stripes` (one value per period, no within-year comparison).
- **Worked example:** none found. NSIDC publishes daily climatology files, which were not downloaded.
- **Build:** percentiles by linear interpolation, the same rule as `quantile-dots`. Lead with a sentence: "Week 51: highest of 8 years". Knobs `--season-envelope-current`, `--season-envelope-band`, `bands: [50, 80]`, `ghosts: true`. `null` for missing; refuse bands with fewer than 5 baseline years. At 390 px label quarters only.
- **Slop risk:** a haze of grey lines read as texture. The bands and the one-line rank must carry it.

### 3. agreement-plot (kit: figures)

- **Question:** can the new way of measuring replace the old? Two sensors, two analytics pipelines, an LLM grader against human grades, a cost estimate against the invoice.
- **Seen at:** https://www-users.york.ac.uk/~mb55/meas/ba.htm Fig 2, difference against mean (read; text and data table).
- **Conventions:** plot difference against the mean of the two, with the mean difference and limits of agreement; do not use correlation, which can be high while methods disagree; decide the acceptable difference in advance; if the spread grows with size, take logs and report ratios (all from that page). Outsiders draw a scatter with r = 0.94 and call it validated.
- **Data shape:** `{pairs: [[494, 512], [395, 430]], acceptable: [-10, 10], unit: 'l/min'}`
- **Nearest existing:** `slope-chart` shows paired change for named items; it has no difference axis, bias or limits. `interval-plot` cannot take raw pairs.
- **Worked example:** same page, 17 subjects (Wright meter, mini Wright meter, first readings): (494,512) (395,430) (516,520) (434,428) (476,500) (557,600) (413,364) (442,380) (650,658) (433,445) (417,432) (656,626) (267,260) (478,477) (178,259) (423,350) (427,451). Published: mean difference -2.1, s 38.8, limits -79.7 and 75.5 (computed as d -/+ 2s from the rounded values), 95% CI of the bias -22.0 to 17.8. A node check gave -2.118 and 38.765. Test at one decimal and state whether 2 or 1.96 is used.
- **Build:** option `multiplier` (default 1.96), `ratio: true` for the log form, `acceptable` band behind the points with a verdict in words. At 390 px the limit labels move inside the plot at the right.
- **Slop risk:** low. The risk is a verdict without an `acceptable` range; print none in that case.

### 4. funnel-limits (kit: figures)

- **Question:** which sites, teams or pages are really different, given that small ones swing more? The honest form of a league table.
- **Seen at:** https://pmc.ncbi.nlm.nih.gov/articles/PMC1555633/ Figures 1 to 5, hospitals against case count with 3-sigma binomial limits (read captions). https://cran.r-project.org/web/packages/FunnelPlotR/vignettes/funnel_plots.html (read).
- **Conventions:** y is the indicator, x its precision (cases); the benchmark is a flat line; take it as the pooled per-case average, not the average of sites; use exact binomial limits for proportions; 95% and 99% (this source; 99.8%, which is 3 sigma, is used in PMC1555633); test for overdispersion; say when the sample is too small to detect anything (https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208/). Outsiders sort a bar chart of rates and act on the top and bottom, which are usually the smallest units (inference).
- **Data shape:** `{rows: [{name: 'Store 14', events: 6, n: 80}], benchmark: 'pooled', limits: [95, 99.8]}`
- **Nearest existing:** `interval-plot` (one row per unit, caller computes intervals, ranks by value) and `bar-list`. Neither shows that the limits depend on n.
- **Worked example:** none found with input rows and expected limits. Test the binomial quantiles against their definition.
- **Build:** exact binomial quantiles by summing the pmf in log space, n capped. Outliers get a name label and a different shape. Overdispersion adjustment is out of scope and said so in the README. At 390 px label outliers by number with a key below.
- **Slop risk:** limits read as targets; caption "expected from chance alone at this size".

### 5. fit-residual (kit: figures)

- **Question:** does the model or plan match, and where does it miss? Forecast against actual, budget against spend, calibration curves.
- **Seen at:** https://atlas.web.cern.ch/Atlas/GROUPS/PHYSICS/PAPERS/HIGG-2018-51/fig_03a.png data points over a model with hatched uncertainty, a Data/Pred. strip below on the same x axis (saw rendered). Captions at https://atlas.web.cern.ch/Atlas/GROUPS/PHYSICS/PAPERS/HIGG-2018-51/ (read).
- **Conventions:** the lower panel shares x exactly, has a line at agreement (1 or 0), and repeats the model uncertainty as a band; data are points with error bars, model is filled or stepped (seen in the figure). Outsiders overlay two lines and let the reader subtract by eye, or use a second y axis (inference).
- **Data shape:** `{x: [..], observed: [..], model: [..], sigma: [..]?, mode: 'difference' | 'ratio' | 'pull'}` (pull = difference over sigma).
- **Nearest existing:** `line-chart` draws both series but no residual panel; `fan-chart` is about the future.
- **Worked example:** NIST Norris linear regression, https://www.itl.nist.gov/div898/strd/lls/data/LINKS/DATA/Norris.dat, 36 (y, x) pairs with certified B0 = -0.262323073774029, B1 = 1.00211681802045, residual standard deviation 0.884796396144373. A node check on the file's data gave B0 = -0.26232307377398, B1 = 1.00211681802045. The piece takes the model as input, so the test fits in the test file and checks the residuals' standard deviation.
- **Build:** two SVGs, one x scale, residual strip about a quarter of the height, symmetric around agreement, crosshair through both. Residual points past the strip's range get an arrow and the number. At 390 px the same stack, fewer x ticks.
- **Slop risk:** auto-scaling the strip makes noise look like signal; default to at least +/- 2 sigma when sigma is given.

### 6. set-matrix (kit: figures)

- **Question:** which combinations actually occur, and how often? Users with several features, incidents with several causes, test failures across platforms.
- **Seen at:** https://upset.app/ first figure and "UpSet Explained" (saw rendered). https://caleydo.org/publications/2014_infovis_upset/ (rendered).
- **Conventions:** bars of intersection size over a dot matrix, set sizes beside it, sorted by size or by degree; best for more than three and fewer than about 30 sets; for two or three an area-proportional Venn is better; be careful when set sizes differ a lot (all https://upset.app/). Outsiders draw a five-circle Venn.
- **Data shape:** `[{id: 'u1', sets: ['mobile', 'api']}]` or `[{sets: ['mobile', 'api'], count: 213}]`
- **Nearest existing:** `adjacency-matrix` (pairwise links only), `punch-card` (booleans per item, no counting).
- **Worked example:** none found with both input memberships and output counts. The upset.app figure shows outputs (890, 753, 386, ...) only. State in the README that counts are exclusive: each item is in exactly one column (the upset.app Venn mapping).
- **Build:** a real table in the DOM, bars in the header cells; `min`, `top` with a stated "n more combinations, m items" column. Selecting a column emits its ids. At 390 px turn it vertical, one combination per row (upset.app says vertical suits scrolling).
- **Slop risk:** low.

### 7. forest-plot (kit: figures)

- **Question:** what do many studies, tests, regions or repeated experiments say together, and do they agree?
- **Seen at:** https://www.metafor-project.org/doku.php/plots:forest_plot the BCG figure (saw rendered). https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10 section on forest plots (read).
- **Conventions:** square area shows weight, line shows the interval, a diamond the pooled estimate with its width as the interval (Cochrane chapter 10). Columns of raw counts left, estimate and interval as numbers right, a no-effect line, heterogeneity printed in the pooled row, an arrow where an interval leaves the axis (the metafor figure). Ratios are analysed on a log scale (https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-06), and the metafor axis is logarithmic. Outsiders draw a ratio on a linear axis, so 0.5 and 2 are not symmetric.
- **Data shape:** `{rows: [{label: 'Aronson 1948', value: 0.41, lo: 0.13, hi: 1.26, weight: 5.1, cols: [4, 119, 11, 128]}], pooled: {value: 0.49, lo: 0.34, hi: 0.70, note: 'I² 92.2%'}, scale: 'log', null: 1}`
- **Nearest existing:** `interval-plot`. No weights, pooled row, log axis, extra columns or out-of-axis arrow; it throws when `domain` does not cover the data.
- **Worked example:** metafor page above. (vaccinated TB+, TB-, control TB+, TB-): (4,119,11,128) (6,300,29,274) (3,228,11,209) (62,13536,248,12619) (33,5036,47,5761) (180,1361,372,1079) (8,2537,10,619) (505,87886,499,87892) (29,7470,45,7232) (17,1699,65,1600) (186,50448,141,27197) (5,2493,3,2338) (27,16886,29,17825). Published: first row 0.41 [0.13, 1.26]; random-effects 0.49 [0.34, 0.70], Q = 152.23, df 12, I² 92.2%, tau² 0.31. A node check reproduced the first row, Q, and 0.49 [0.34, 0.70] with tau² 0.3132.
- **Build:** option A, the caller passes the pooled row, matching `interval-plot`'s rule that the kit computes no intervals. Do not ship a meta-analysis estimator. At 390 px drop `cols` into the data table and keep label, plot and estimate.
- **Slop risk:** a diamond over studies that disagree. Cochrane warns that results can mislead; always print the heterogeneity note.

### 8. difference-plot (kit: figures)

- **Question:** how different are two groups, and what does the raw data look like?
- **Seen at:** https://acclab.github.io/DABEST-python/tutorials/01-basics.html two-group estimation plot: dots per observation, then a separate difference axis with the bootstrap distribution and interval (saw rendered). https://wellcomeopenresearch.org/articles/4-63/v2 raincloud: half density, jittered points, box (read).
- **Conventions:** for small samples show every point; mean and error bar bars hide distributions and pairing (https://journals.plos.org/plosbiology/article?id=10.1371/journal.pbio.1002128). The difference gets its own axis with zero aligned to the control mean (seen in DABEST). Say what the error bar is and give n (https://pmc.ncbi.nlm.nih.gov/articles/PMC2064100/, rules 1 and 2). Outsiders draw two bars with whiskers.
- **Data shape:** `{groups: [{name: 'control', values: [..]}, {name: 'test', values: [..]}], paired: false, difference: {value: 0.48, lo: 0.205, hi: 0.774, method: '5000 BCa bootstrap'}}`
- **Nearest existing:** `interval-plot` (summaries only), `ridgeline` (histograms, no points, no difference), `quantile-dots` (one distribution).
- **Worked example:** none usable. The DABEST page reports 0.48 [0.205, 0.774] from generated data that JavaScript would not reproduce.
- **Build:** deterministic swarm layout (no random jitter, so it is stable and testable); density only when n >= 30, which makes a raincloud; the caller passes the difference and interval. At 390 px the difference axis goes under the groups.
- **Slop risk:** violins on n = 6.

### 9. reference-bands (kit: figures)

- **Question:** where does this one sit against a reference population, and is it drifting across percentiles? Growth charts; also pay by tenure, load time by device age, a new store's sales by week since opening.
- **Seen at:** https://www.cdc.gov/growthcharts/cdc-data-files.htm LMS formulas and examples (read). https://www.who.int/tools/child-growth-standards/standards/weight-for-age (read; the chart PDFs were not opened).
- **Conventions:** percentile curves (3rd to 97th) or z-score curves from a named reference; LMS parameters give exact values and z = ((X/M)^L - 1)/(LS) (CDC page). Outsiders compare with the mean and call anything above it high (inference).
- **Data shape:** `{curves: [{p: 5, points: [[9, 7.9]]}, {p: 50, points: [[9, 9.48]]}], subject: [[6, 7.8], [9, 9.7]], reference: 'CDC 2000, boys'}`
- **Nearest existing:** `line-chart` can draw the curves but cannot band them, label percentiles at the ends as a set, or say "58th percentile".
- **Worked example:** CDC page: 9-month-old boy, L = -0.1600954, M = 9.476500305, S = 0.11218624. Weight 9.7 kg gives z = 0.207, 58th percentile; z = -1.645 gives 7.90 kg. A node check gave 0.2074 and 7.9006.
- **Build:** accept curves; offer `atelierViz.lmsZ` helpers. Nested fills in one hue, median as a line, the subject in accent with a sentence. At 390 px label only 5, 50 and 95.
- **Slop risk:** presenting a small internal sample as a "reference"; require `reference` text.

### 10. hit-scatter (kit: figures)

- **Question:** of thousands of things tested at once, which changed both a lot and reliably? Genes; also metrics after a release, or SKUs after a price change.
- **Seen at:** https://training.galaxyproject.org/training-material/topics/transcriptomics/tutorials/rna-seq-viz-with-volcanoplot/tutorial.html volcano plot (saw rendered).
- **Conventions:** x = log fold change, y = -log10 p; points coloured only when they pass both a false-discovery and a size threshold (the tutorial uses FDR < 0.01 and |logFC| >= 0.58); label the top 10 or chosen items, not all (same page). Outsiders use raw p-values without multiple-testing correction, or rank by percentage change alone (inference).
- **Data shape:** `[{name: 'checkout_ms', logChange: -0.7, p: 1e-6, q: 3e-5}]`
- **Nearest existing:** none; `interval-plot` caps at 100 rows.
- **Worked example:** none found; the tutorial's counts were not on the page.
- **Build:** canvas for unselected points, SVG for hits and labels; cap 20,000; threshold lines drawn and named; hits listed in a sortable table that is the text twin and the keyboard path. Use shape or side as well as colour for up and down. At 390 px label the top 3.
- **Slop risk:** high as decoration; refuse without `q` thresholds stated.

### 11. ternary-mix (kit: figures)

- **Question:** where does a three-part mix fall, and what class is it? Soil; also traffic by new, returning and bot, or time split across build, run and support.
- **Seen at:** https://en.wikipedia.org/wiki/Soil_texture USDA texture triangle (saw rendered).
- **Conventions:** three shares that sum to 100%, one per side, with tick labels angled to show which way to read; named regions inside (same figure and text). Outsiders show many three-part mixes as rows of pies (inference).
- **Data shape:** `{axes: ['sand', 'clay', 'silt'], points: [{name: 'plot 4', parts: [70, 10, 20]}], regions: [{name: 'sandy loam', polygon: [[..]]}]}`
- **Nearest existing:** `waffle-chart` (one mix).
- **Worked example:** same page: 70% sand and 10% clay (so 20% silt) is classified as sandy loam. Region polygons would have to come from the USDA definition, which was not opened.
- **Build:** parts must sum to 100 within a tolerance or throw; hovering a point draws its three guide lines and states the three numbers. At 390 px keep it square and list points below.
- **Slop risk:** readers who do not know ternary axes; the guide lines and sentence are required, not optional.

### 12. regime-map (kit: figures)

- **Question:** given two quantities, which regime am I in and how far from the next? Phase diagrams; also request rate against payload size (which architecture), or order value against distance (which carrier).
- **Seen at:** https://en.wikipedia.org/wiki/Phase_diagram the water diagram with log pressure, named regions, triple and critical points, reference conditions (saw rendered).
- **Conventions:** regions are named in place, boundaries are lines with their special points labelled by value, a log axis where the range needs it, second-unit axes opposite (all in the figure). Outsiders use a 2x2 quadrant with invented straight borders (inference).
- **Data shape:** `{x: {label, scale: 'linear'}, y: {label, scale: 'log'}, regions: [{name, polygon}], markers: [{name: 'now', at: [293, 101325]}]}`
- **Nearest existing:** `field-contour` (texture and terrain, not for precise reading); `threshold-curve` (one limit over time).
- **Worked example:** the figure labels the triple point 273.16 K, 611.657 Pa and the critical point 647.096 K, 22.064 MPa. These locate markers but do not define the boundary curves, so: point-in-region tests only.
- **Build:** point-in-polygon; sentence "in liquid, 80 K below the boiling boundary" computed along each axis; pattern or label per region, never colour alone. At 390 px region names become numbers with a key.
- **Slop risk:** medium. It is only worth it when boundaries are known, not guessed.

## Compositions

1. **Main plot over ratio strip** (https://atlas.web.cern.ch/Atlas/GROUPS/PHYSICS/PAPERS/HIGG-2018-51/fig_03a.png). Shared x, separate y. Read the shape above, then the disagreement below. The method line (energy, data volume, selection) is printed inside the plot.
2. **Curve over count table** (https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/ Figure 5). Shared time axis; table columns line up with the ticks. Read the curve, then check how many support it at that time.
3. **Matrix with two bar margins** (https://upset.app/). Columns shared with the top bars, rows with the set-size bars. Read the biggest column, then its dots, then the set sizes.
4. **Calibration curve over per-model histograms** (https://scikit-learn.org/stable/modules/calibration.html). Shared x range and one colour per model. Read the deviation from the diagonal, then whether there are enough predictions there to trust it.

## Refinements to existing pieces

- **interval-plot: intervals past the axis and one-sided limits.** It throws when `domain` does not cover the data, and needs both `lo` and `hi`. A single wide row therefore squashes all others. Draw an arrowhead at the edge and keep the printed numbers; allow `lo: null` or `hi: null` for "at most" and "at least". Source: the Comstock & Webster arrow at https://www.metafor-project.org/doku.php/plots:forest_plot. Demo opened.
- **ridgeline: show the observations when there are few.** Its README example has six samples per row, which a histogram turns into isolated spikes. Below about 20 samples draw dots on the baseline instead. Source: https://journals.plos.org/plosbiology/article?id=10.1371/journal.pbio.1002128. Demo opened (it uses large samples, so this comes from the README and that paper).
- **line-chart: a marked axis break.** One outlier series or point flattens the rest. An opt-in `break: [from, to]` with slash marks on both axes of the cut, never for bars or areas. Source: https://matplotlib.org/stable/gallery/subplots_axes_and_figures/broken_axis.html. Demo opened. Lower priority: a break is easy to misread.

## Rules for a figure skill

- Say what every error bar is and give n. Never put error bars on replicates as if they were independent. https://pmc.ncbi.nlm.nih.gov/articles/PMC2064100/
- Do not use SE bars to compare repeated measurements of the same group. Same page, rule 8.
- With small samples, plot the points; no bar-plus-whisker for continuous data. https://journals.plos.org/plosbiology/article?id=10.1371/journal.pbio.1002128
- Show paired data as pairs or differences. Same source.
- Never use correlation to claim two methods agree. https://www-users.york.ac.uk/~mb55/meas/ba.htm
- Survival and other product-limit estimates are step functions, with numbers at risk. https://pmc.ncbi.nlm.nih.gov/articles/PMC3059453/ and https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/
- Analyse and draw ratios on a log scale. https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-06
- Pool only after checking the studies agree well enough to pool. https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10
- Know the audience and message first, write a caption, do not trust defaults, do not size discs by radius. https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1003833
- Encode differences twice (colour plus shape, line type or position); avoid red against green. https://jfly.uni-koeln.de/color/
- Compare sites against limits that widen as cases fall, not by rank. https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208/

## Pages opened

Loaded in headless Chromium. "Looked at" means a screenshot or crop was inspected; "text" means only the text was used.

Looked at:
- https://www.metafor-project.org/doku.php/plots:forest_plot
- https://upset.app/
- https://atlas.web.cern.ch/Atlas/GROUPS/PHYSICS/PAPERS/HIGG-2018-51/fig_03a.png
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3059453/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC1339793/ (scanned first page; no example taken)
- https://training.galaxyproject.org/training-material/topics/transcriptomics/tutorials/rna-seq-viz-with-volcanoplot/tutorial.html
- https://webbook.nist.gov/cgi/cbook.cgi?ID=C64175&Units=SI&Mask=200#Mass-Spec (labelled stick spectrum; not proposed, too field-specific)
- https://climatereanalyzer.org/clim/t2_daily/
- https://acclab.github.io/DABEST-python/tutorials/01-basics.html
- https://en.wikipedia.org/wiki/Soil_texture
- https://en.wikipedia.org/wiki/Phase_diagram
- https://scikit-learn.org/stable/modules/calibration.html
- https://matplotlib.org/stable/gallery/subplots_axes_and_figures/broken_axis.html

Text:
- https://atlas.web.cern.ch/Atlas/GROUPS/PHYSICS/PAPERS/HIGG-2018-51/
- https://atlas.web.cern.ch/Atlas/GROUPS/PHYSICS/PAPERS/HIGG-2018-58/
- https://www-users.york.ac.uk/~mb55/meas/ba.htm
- https://pmc.ncbi.nlm.nih.gov/articles/PMC5870712/
- https://caleydo.org/publications/2014_infovis_upset/
- https://journals.plos.org/plosbiology/article?id=10.1371/journal.pbio.1002128
- https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1003833
- https://journals.plos.org/plosone/s/figures
- https://pmc.ncbi.nlm.nih.gov/articles/PMC2064100/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC1555633/
- https://cran.r-project.org/web/packages/FunnelPlotR/vignettes/funnel_plots.html
- https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-06
- https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10
- https://wellcomeopenresearch.org/articles/4-63/v2
- https://www.estimationstats.com/
- https://acclab.github.io/DABEST-python/
- https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph
- https://www.cdc.gov/growthcharts/cdc-data-files.htm
- https://www.who.int/tools/child-growth-standards/standards/weight-for-age
- https://www.who.int/tools/child-growth-standards/standards/length-height-for-age
- https://www.itl.nist.gov/div898/strd/lls/data/Norris.shtml
- https://www.itl.nist.gov/div898/strd/lls/data/LINKS/DATA/Norris.dat
- https://jfly.uni-koeln.de/color/
- https://search.r-project.org/CRAN/refmans/MASS/html/gehan.html
- https://ourworldindata.org/grapher/life-expectancy
- https://ourworldindata.org/explorers/co2
- https://distill.pub/2016/misread-tsne/
- https://gtexportal.org/home/gene/TP53
- https://argo.ucsd.edu/how-do-floats-work/
- https://en.wikipedia.org/wiki/Funnel_plot
- https://en.wikipedia.org/wiki/Ternary_plot
- https://pmc.ncbi.nlm.nih.gov/articles/PMC8013197/ (not used)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC1464125/, https://pmc.ncbi.nlm.nih.gov/articles/PMC5802308/, https://pmc.ncbi.nlm.nih.gov/articles/PMC4420200/ (turned out off topic)
- Local demos of `interval-plot`, `ridgeline`, `line-chart` (looked at) and `small-multiples`

Failed:
- https://research-figure-guide.nature.com/figures/preparing-figures-our-specifications/ (503)
- https://www.science.org/content/page/instructions-preparing-initial-manuscript (403, bot check)
- https://www.nrcs.usda.gov/resources/education-and-teaching-materials/soil-texture-calculator (403)
- https://waterdata.usgs.gov/monitoring-location/USGS-01646500/ (403)
- https://pubmed.ncbi.nlm.nih.gov/15568194/ (403)
- https://www.hepdata.net/ (403, bot check)
- https://fingertips.phe.org.uk/documents/PHDS%20Guidance%20-%20Funnel%20Plots%20for%20Proportions.pdf (404)
- https://www.metafor-project.org/doku.php/analyses:viechtbauer2010 (page does not exist)

Injection attempts: none noticed in the text and screenshots inspected.
