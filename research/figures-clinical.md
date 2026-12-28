# Figures for drug development and clinical trials

2026-12-27. Question: which figures would a trialist, safety reviewer, regulator or portfolio lead draw for their own data that the library cannot draw today?

"Seen" below means the page was loaded in headless Chromium; "figure viewed" means I also looked at a screenshot of the figure itself. Inferences are marked "(inference)".

## Proposed pieces, ranked

Kit: a new kit, `evidence` (figures from trials and studies), is suggested for pieces 1 to 8 and 10 to 12, because they share arms, denominators and per-subject rows. Piece 9 is general and belongs in `dataviz`.

### 1. survival-steps

- **Kit:** evidence (or dataviz).
- **Question:** how many are still event-free at time t, in each arm, and how much can the tail be trusted? Asked by clinicians, data monitoring committees, reviewers.
- **Seen at:** [KMunicate, Morris et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/), figure 5: two stepped curves with CI bands over a table of at risk, censored and events per arm. Figure viewed.
- **Conventions:** an extended table (at risk, censored, events) and CIs were the two options its 1,174 respondents liked most; fading the lines and drawing numbers at risk as a chart were unpopular ([same paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/)). The estimate only steps at event times; someone censored at t is still at risk at t ([GraphPad](https://graphpad.com/guides/prism/latest/statistics/stat_kaplan-meier_mathematics.htm)). Outsider mistakes: smoothing or sloping the line, leaving off the table, reading the far tail as if the whole arm were still there.
- **Conventions in US labels** (figures viewed): percent on the y axis, censor ticks on the curves, numbers at risk underneath, usually running out to 0 (one figure ends at 1, 2, 1), no CI bands and no censored or events rows ([pembrolizumab label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287), section 14). Event endpoints such as cardiovascular death are drawn rising, as estimated cumulative incidence, with "subjects at risk" below ([empagliflozin label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5777b8a8-ada6-4950-8548-43a1de11f075), figures 5 and 6). So the piece needs a cumulative-incidence direction (`curve: 'incidence'`).
- **Data shape:**
  ```js
  { arms: [{ name: 'Research', subjects: [{ t: 1, event: true }, { t: 1, event: false }] }],
    unit: 'months', ticks: [0, 2, 4, 6], interval: '95% CI' }
  // or precomputed: points: [{ t, s, lo, hi }] with risk: [{ t, atRisk, censored, events }]
  ```
- **Nearest existing:** `line-chart` draws straight segments at evenly spaced labels, so it cannot step at irregular times; it has no censor marks and no table tied to the x axis.
- **Worked example:** [GraphPad](https://graphpad.com/guides/prism/latest/statistics/stat_kaplan-meier_mathematics.htm), 20 participants, usable with the sorted table. `(time, event)` for ids 01 to 20: (4,1) (2,1) (1,1) (6,0) (2,0) (2,1) (6,1) (1,0) (3,1) (5,0) (5,0) (3,1) (2,1) (3,1) (3,1) (2,1) (3,1) (4,0) (2,1) (3,1). Expected at t = 1 to 6: at risk 20, 18, 12, 6, 4, 2; events 1, 5, 6, 1, 0, 1; censored 1, 1, 0, 1, 2, 1; survival 0.950, 0.686, 0.343, 0.286, 0.286, 0.143.
- **Participant 08:** the page's first table reads "08 | 3 | 1" (time 3, event) and its sorted table reads "08 | 1 | 0" (time 1, censored). Computed from each table as published: with (3,1), at risk 20, 19, 13, 6, 4, 2 and survival 0.950, 0.700, 0.323, 0.269, 0.269, 0.135, which does not match; with (1,0), every published row matches. Use (1,0) and say so in the test.
- **Second check:** in KMunicate figure 5 at risk + censored + events equals 418 in every column, except that I read the research arm at year 11 as 39 + 208 + 172 = 419.
- **Build:** SVG step path, ticks for censoring, band as a translucent path; the table is real HTML in the same grid columns as the axis. `--survival-steps-1..n` default `--viz-*`, arms also differ by dash. Keyboard: one slider over time, reading each arm. Text twin: the table. No motion. At 390 px: fewer tick columns, table scrolls with the plot.
- **Slop risk:** computing a CI the user did not ask for and not naming its method. Name it or omit it.

### 2. participant-flow

- **Kit:** evidence.
- **Question:** of everyone screened, who got to the analysis, where did the rest go, and does it add up? Readers of any trial or systematic review.
- **Seen at:** [CONSORT 2025 statement](https://pmc.ncbi.nlm.nih.gov/articles/PMC11996237/), figure 1 (viewed); [PRISMA 2020 flow diagram page](https://www.prisma-statement.org/prisma-2020-flow-diagram) (seen; links to templates); a published diagram in [an oil palm phenolics trial](https://pmc.ncbi.nlm.nih.gov/articles/PMC10360129/), figure 1 (viewed).
- **Conventions:** CONSORT: enrolment, allocation, follow-up, analysis; exclusions hang off the side of the trunk with counted reasons; "lost to follow-up" and "excluded from analysis" are stated per arm ([CONSORT 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11996237/)). PRISMA maps records identified, included and excluded, with reasons ([PRISMA](https://www.prisma-statement.org/prisma-2020-flow-diagram)). Outsider mistake: drawing a funnel or sankey, which loses the reasons and hides sums that fail.
- **Data shape:**
  ```js
  { n: 153, label: 'Recruitment',
    drop: { n: 11, reasons: [['Withdrew', 10], ['Took medication', 1]] },
    next: { n: 142, label: 'Screening', arms: [] } }
  ```
- **Nearest existing:** `flow-bands` shows amounts as widths and needs each loss as its own stage; it has no reason lists or phase rows. It does already flag an unbalanced stage ([demo](../plugin/skills/networks/pieces/flow-bands/demo.html)). `connector-lines` draws arrows but checks nothing.
- **Worked example:** the [oil palm trial](https://pmc.ncbi.nlm.nih.gov/articles/PMC10360129/) figure as printed: 153, excluded 11 (10 + 1), 142, excluded 92 with reasons 10, 1, 49, 14, 3, 6, then 50 randomised, 25 and 25, then "2 months follow up (n=50)" under each arm. Expected findings: 153 - 11 = 142 and 142 - 92 = 50 hold; the six reasons sum to 83, not 92; each follow-up box shows 50 for an arm of 25. A test can assert exactly those two warnings.
- **Build:** nested ordered lists laid out with CSS grid; connectors are borders. Check every node: parent minus drop equals the sum of children, reasons sum to their drop. A failed sum is printed on the box with a glyph, not thrown, because it is a finding about the data (inference). At 390 px the list is already the layout, arms stack. No motion.
- **Slop risk:** low. Keep boxes plain.

### 3. subgroup-forest

- **Kit:** evidence.
- **Question:** is the treatment effect the same in everyone, or is one group different? Regulators, clinicians, trial teams.
- **Seen at:** [analysis of ASCO forest plots](https://pmc.ncbi.nlm.nih.gov/articles/PMC9168942/), figure 1: evenly spaced (linear) axis, squares sized by n, HR and CI printed, a dotted line at the overall estimate, a shaded zone, a verdict column. Figure viewed.
- **Conventions:** "favours" arrows on both sides of 1 (this figure's own axis is linear; for a log axis see the empagliflozin label below and the metafor figure in `figures-science.md`); compare each subgroup with the overall estimate, not with 1 (the Cuzick suggestion the paper follows); an interval that crosses 1 does not show "no effect" ([same paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9168942/)). That paper found 57.2% of 1,344 subgroups inconclusive and 85.9% of plots without the overall-effect line. Outsider mistake: ringing the subgroup whose interval crosses 1 as "did not work".
- **Conventions in a US label** ([empagliflozin](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5777b8a8-ada6-4950-8548-43a1de11f075), section 14 kidney-outcome forest, viewed enlarged): columns are subgroup, events / analysed per arm, hazard ratio (95% CI), interaction p-value on the group's header row, then the plot with "drug better" and "placebo better" arrows; log ticks 0.25, 0.5, 1, 2; square size follows the amount of data; a row too small to estimate says "NC." and draws nothing.
- **Conventions in an EU review** ([eplontersen assessment report](https://www.ema.europa.eu/en/documents/assessment-report/wainzua-epar-public-assessment-report_en.pdf), figure 7, page 76, viewed): the same form for a difference on a linear axis, with n per arm, a p-value per row, "favours" words under the axis, and a footnote that the intervals are unadjusted. So the axis must be log or linear.
- **Second worked example** (same label figure): overall 432/3304 v 558/3305, HR 0.72 (0.64-0.82). Diabetic 218/1525 v 306/1515; non-diabetic 214/1779 v 252/1790. Each complete split adds back to overall (218 + 214 = 432, 306 + 252 = 558), so the piece can check this.
- **Data shape:**
  ```js
  { measure: 'Hazard ratio', null: 1, overall: { value: 0.58, lo: 0.46, hi: 0.74 },
    groups: [{ name: 'Age', interactionP: null,
      rows: [{ label: '< 65', value: 0.66, lo: 0.49, hi: 0.89, events: [40, 61], n: [120, 118] }] }] }
  ```
- **Nearest existing:** `interval-plot` has one flat list on a linear axis, one value column, a fixed dot size and no headers, events column or overall line (checked in `interval-plot.js`).
- **Worked example:** [same figure](https://pmc.ncbi.nlm.nih.gov/articles/PMC9168942/): overall 0.58 (0.46-0.74); indifference zone 0.368 to 0.925 (0.8 x 0.46 and 1.25 x 0.74). Rows: 0.82 (0.45-1.47) inconclusive; 2.01 (1.29-3.15) heterogeneity; 0.66 (0.49-0.89) homogeneity; 0.29 (0.12-0.69) inconclusive. The caption's rule: inside the zone = homogeneity, interval not touching the overall estimate = heterogeneity, else inconclusive. The figure also labels 1.39 (0.97-1.98) and 1.27 (0.85-1.90) as heterogeneity although their intervals do not reach 0.58, which fits the rule. The verdict is this paper's method, not a standard; make it opt-in.
- **Build:** a real `<table>` with an SVG cell per row on one log axis. Keyboard: the table's own. At 390 px: label and estimate on one line, the mark below. No motion.
- **Slop risk:** verdict words and colour turning exploratory subgroups into claims.

### 4. dose-ladder

- **Kit:** evidence.
- **Question:** what happened at each dose, and do we go up, stay or come down now? Phase 1 investigators and safety review committees.
- **Seen at:** [BOIN design paper, Yuan et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5047439/), figure 2: dose level up, patients left to right as open (no DLT), filled (DLT) or crossed (not evaluable) circles, boxed by cohort, with a note where 3+3 would have stopped; table 2: the decision rule by number treated. Figure viewed.
- **Conventions:** escalate if the observed DLT rate is at or below λe, de-escalate if at or above λd; for a 30% target these are 0.236 and 0.358, and the rule is printed as a count table fixed before the trial ([same paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC5047439/)). Outsider mistake: a dose-response line through observed rates from three patients; the paper gives 1/6 an exact 95% CI of 0.004 to 0.641.
- **Data shape:**
  ```js
  { levels: ['1', '2', '3', '4', '5'], target: 0.30, bounds: [0.236, 0.358],
    patients: [{ id: 1, level: 1, cohort: 1, dlt: false }, { id: 8, level: 3, cohort: 4, dlt: null }] }
  ```
- **Nearest existing:** `punch-card` is booleans in two dimensions and `marey-chart` is runs across stages; neither has cohorts, not-evaluable marks or a decision.
- **Worked example:** [table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC5047439/), n = 1 to 18: escalate if DLTs ≤ 0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4; de-escalate if ≥ 1,1,2,2,2,3,3,3,4,4,4,5,5,6,6,6,7,7. `floor(0.2365 n)` and `ceil(0.3585 n)` reproduce both rows (computed). The hypothetical trial ends with dose 4 as MTD, 5 DLTs in 17 evaluable patients, 29.4%. Note: the paper's prose says de-escalate 4 evaluable patients if "> 2/4", but its table and its boundary give 2 of 4; test the table.
- **Build:** HTML grid, shapes by CSS, one tab stop walking patients. Sentence below: "Level 4: 2 DLT in 6 evaluable. Stay." The rule table is the text twin. At 390 px the plot scrolls sideways, levels pinned. No motion.
- **Slop risk:** presenting a recommendation as the decision. Say "rule says".

### 5. tipping-line

- **Kit:** dataviz. Could be a refinement of `threshold-curve` instead (see refinements).
- **Question:** how wrong would our assumption about the missing patients have to be before the conclusion flips? Statisticians and regulatory reviewers.
- **Seen at:** [CAMIS tipping point tutorial](https://psiaims.github.io/CAMIS/R/tipping_point.html), "Visualize results": p-value and effect against delta, dashed line at the threshold, the crossing marked (figure viewed). The idea for survival data: [tipse vignette](https://cran.r-project.org/web/packages/tipse/vignettes/analysis_examples.html) (text).
- **Conventions:** the tipping point is the smallest shift that makes the result non-significant; the plausible range of delta should be agreed in advance ([CAMIS](https://psiaims.github.io/CAMIS/R/tipping_point.html)). Outsider mistake: reporting only that "results were robust" with no statement of how far was tested.
- **Data shape:**
  ```js
  { x: 'delta', limit: 0.05, plausible: [0, 3],
    series: [{ name: 'MAR', points: [[0, 0.0133], [1, 0.0241], [2, 0.0420], [3, 0.0702]] }] }
  ```
- **Nearest existing:** `threshold-curve` answers "when is it above a limit" but its x axis is only clock, elapsed or year, and it takes one series.
- **Worked example:** [CAMIS](https://psiaims.github.io/CAMIS/R/tipping_point.html), MAR, delta -3 to 2 gives p = 0.0019, 0.0037, 0.0071, 0.0133, 0.0241, 0.0420; delta 3 gives 0.0702. Linear interpolation: p = 0.05 at delta 2.284284 (recomputed from 0.041956794 and 0.07024969). At that delta the effect is -2.247868, CI -4.483962 to -0.011774.
- **Build:** SVG with a labelled numeric axis, limit and plausible range as dashed and shaded with words. Sentence: "Flips at delta 2.28, inside the plausible range." Table of points. No motion.
- **Slop risk:** a plausible range invented to make the result look safe. Require the caller to pass it, and draw none otherwise.

### 6. lab-quadrant

- **Kit:** evidence.
- **Question:** does any patient's liver (or other paired labs) look dangerous, and is one arm over-represented? Safety physicians, FDA reviewers.
- **Seen at:** [eDISH review from FDA-affiliated authors](https://pmc.ncbi.nlm.nih.gov/articles/PMC11982145/), figure 1 (viewed): peak bilirubin against peak aminotransferase, both as multiples of the upper limit of normal, two cut lines, four named quadrants, arms by marker shape, cases to review circled.
- **Conventions:** quadrants are cut at ALT or AST 3 x ULN and total bilirubin 2 x ULN; upper right is "potential Hy's law", lower right "Temple's corollary", upper left "cholestasis"; a point is a subject's peaks, not one visit; the plot misleads when baseline values are already abnormal ([same review](https://pmc.ncbi.nlm.nih.gov/articles/PMC11982145/)). Sources differ on boundaries: the review writes bilirubin > 2 x ULN, the [trialfigs package](https://rdrr.io/cran/trialfigs/f/README.md) uses ≥ 2. Outsider mistakes: linear axes (inference), raw units, one point per sample.
- **Data shape:**
  ```js
  { x: { label: 'Peak ALT', cut: 3 }, y: { label: 'Peak bilirubin', cut: 2 }, unit: '× ULN',
    arms: ['Drug', 'Placebo'], points: [{ id: '101-004', arm: 'Drug', x: 5.2, y: 2.4 }] }
  ```
- **Nearest existing:** none; no dataviz piece is a scatter plot.
- **Worked example:** none found with per-subject values. The review reports 26 of 254 placebo and 81 of 765 active subjects in the Temple's quadrant at baseline in its Study 2 (10% and 11%), which tests only the percentage line.
- **Build:** log-log SVG, quadrant counts and percentages per arm printed in each corner, so unequal arms compare. Points are buttons in DOM order by severity. Table of flagged subjects. At 390 px: square plot, counts move to a 2 x 2 table below. No motion.
- **Slop risk:** colouring quadrants red and green. One status word and glyph on the flagged quadrant.

### 7. stopping-bounds

- **Kit:** evidence.
- **Question:** at this interim look, have we crossed a line to stop for benefit or futility? Data monitoring committees.
- **Seen at:** [gsDesign gsSurv vignette](https://cran.r-project.org/web/packages/gsDesign/vignettes/gsSurvBasicExamples.html): bounds table by analysis, and a B-value plot with bounds, observed tests and a dashed projection (text; I did not view that plot).
- **Conventions:** boundaries come from a pre-specified spending function and are recomputed for the events actually seen; early efficacy bounds are very strict; a futility bound can be non-binding; give the hazard ratio at each bound, not only Z ([vignette](https://cran.r-project.org/web/packages/gsDesign/vignettes/gsSurvBasicExamples.html)). Outsider mistake: a flat p = 0.05 line across repeated looks.
- **Data shape:**
  ```js
  { looks: [{ name: 'IA 1', events: 111, efficacy: 4.333, futility: -1.702 },
            { name: 'IA 2', events: 332, efficacy: 2.340, futility: 0.673 },
            { name: 'Final', events: 443, efficacy: 2.012, futility: 2.012 }],
    observed: [{ events: 115, z: 1.9 }] }
  ```
- **Nearest existing:** `fan-chart` shows forecast bands and `threshold-curve` one flat limit; neither has a stepping pair of bounds with regions.
- **Worked example:** the looks above are the [vignette's design](https://cran.r-project.org/web/packages/gsDesign/vignettes/gsSurvBasicExamples.html) (hazard ratio 0.75, one-sided 2.5%, 85% power, 443 events): one-sided p at the efficacy bound 0.000, 0.010, 0.022; approximate HR at bound 0.439, 0.773, 0.826. Updated to 115 and 364 events: efficacy Z 4.242, 2.212, 2.032 and futility -1.647, 1.032, 2.026. The `observed` value above is mine, not from the source.
- **Build:** draw only; the caller supplies the boundaries. Regions labelled "stop for benefit", "continue", "stop for futility". Table twin. No motion.
- **Slop risk:** computing boundaries in the browser. Don't.

### 8. harm-dots

- **Kit:** evidence.
- **Question:** which adverse events differ between arms, by how much, and how sure are we? Safety reviewers, label writers.
- **Seen at:** [comparison of six harm graphics](https://pmc.ncbi.nlm.nih.gov/articles/PMC9780120/) (figures 1 and 2 viewed: the dot plot ranked first with 17 experts); [CTSpedia dot plots](https://ctspedia.org/ctspedia/dotplotexamples) (text); [trialfigs](https://rdrr.io/cran/trialfigs/f/README.md) (ordered by risk difference, Wilson intervals).
- **Conventions:** two panels sharing rows: incidence per arm, then a relative or absolute effect with its interval; order by effect, not alphabet; the dot plot does not show absolute counts, severity or timing unless you add them ([comparison paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9780120/)). Zero-event cells need a stated correction (seen only in a search summary; not verified on a page). Outsider mistake: paired bars with a significance star.
- **Data shape:**
  ```js
  { arms: [{ name: 'Drug', n: 210 }, { name: 'Placebo', n: 205 }],
    events: [{ term: 'Nausea', count: [38, 17] }], measure: 'risk difference' }
  ```
- **Nearest existing:** `interval-plot` draws the right panel only, and has no second panel of two dots per row or counts.
- **Worked example:** none found with input counts and intervals.
- **Build:** one table, two SVG cells per row; arms differ by shape. Print counts "38/210". At 390 px the panels stack within each row. No motion.
- **Slop risk:** dozens of unadjusted intervals read as tests. Say "not adjusted for multiplicity".

### 9. benefit-per-hundred

- **Kit:** dataviz.
- **Question:** out of 100 people like me, how many are helped, harmed or unaffected? Patients, prescribers, benefit-risk writers.
- **Seen at:** [Testing Treatments, applying reviews](https://en.testingtreatments.org/?p=7063): Cates plots made with Visual Rx, 100 faces in groups for free of the event anyway, event anyway, and helped by treatment (seen).
- **Conventions:** always tie the figure to a stated baseline risk and time span; NNTs from different baseline risks are not comparable ([same page](https://en.testingtreatments.org/?p=7063)). Give absolute beside relative: atorvastatin's 36% relative reduction was 2.67% to 1.65% over 3.3 years ([Number needed to treat](https://en.wikipedia.org/wiki/Number_needed_to_treat), secondary). Outsider mistake: a bare "36% lower risk".
- **Data shape:** `{ per: 100, control: 0.40, treated: 0.10, outcome: 'flare', span: '12 months', harm: { control: 0.02, treated: 0.07, outcome: 'bleeding' } }`
- **Nearest existing:** `field-units` marks one subset of a count; `waffle-chart` shows shares of one whole. Neither derives helped, harmed and unchanged from two rates.
- **Worked example:** [NNT numerical example](https://en.wikipedia.org/wiki/Number_needed_to_treat): 15/150 treated, 100/250 control gives ARR 0.30, NNT 3.33, RR 0.25, RRR 75%. Atorvastatin: ARR 1.02%, NNT 98.04.
- **Build:** 10 x 10 CSS grid; kinds differ by fill pattern as well as colour; benefit and harm as two grids, never one merged net grid (inference). Sentence twin. Wraps to 5 columns of blocks at 390 px only if needed. No motion.
- **Slop risk:** smiley faces and pictograms as decoration.

### 10. patient-lanes (swimmer plot)

- **Kit:** evidence.
- **Question:** how long did each patient stay on treatment, when did they respond, and who is still going? Oncology investigators, sponsors.
- **Seen at:** [swimplot vignette](https://cran.r-project.org/web/packages/swimplot/vignettes/Introduction.to.swimplot.html): one bar per subject, coloured stages, points for events, arrows for continuing (page viewed, data tables read; I did not view its plots).
- **Conventions:** time is from each subject's own start; arrows mark those still on treatment; points carry response and adverse events ([swimplot](https://cran.r-project.org/web/packages/swimplot/vignettes/Introduction.to.swimplot.html)). Sorting by duration is the usual order (inference). Outsider mistake: calendar dates, which hide duration.
- **Conventions in an FDA review** ([sotorasib multi-discipline review](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2021/214665Orig1s000MultidisciplineR.pdf), figure 17, page 160, viewed; the section is labelled as the applicant's): responders only; a grey lead-in to first response, then a coloured bar for duration of response; markers for first response, progression, death and two kinds of censoring; arrows for ongoing; the data cutoff and each censoring rule in the footnote. It uses six marker kinds, so the cap of four below is too low: allow six.
- **Data shape:** `[{ id: 2, segments: [[0, 2, 'Arm A'], [2, 10, 'Off treatment'], [10, 15.45, 'Arm A']], events: [{ t: 3.6, kind: 'response' }], ongoing: false }]`
- **Nearest existing:** `lane-timeline` scales are clock, `m:ss` or month of year, with no study-month axis, point markers, continuing arrow or sort; `date-span` is calendar dates.
- **Worked example:** the vignette's first rows (`id, arm, end of segment`): 1 A 3.26; 2 A 2.00, off 10.00, A 15.45; 3 B 5.00, A 14.84; 4 B 3.51. Expected totals by longest first: 2 (15.45), 3 (14.84), 4 (3.51), 1 (3.26). This reads the values as cumulative segment ends (inference).
- **Build:** ordered list of rows with positioned spans, so the list is the twin. Up and down move between subjects. At 390 px the labels shrink to ids. No motion.
- **Slop risk:** more marker kinds than a reader can hold; cap at six and require a key.

### 11. response-waterfall

- **Kit:** evidence.
- **Question:** how much did each patient's tumour (or score) change at best, and how many passed the response line?
- **Seen at:** [Understanding waterfall plots](https://pmc.ncbi.nlm.nih.gov/articles/PMC4093310/), figure 1 (viewed): one signed bar per patient, worst to best, a dashed line at -30%, colour by assessed response.
- **Conventions:** order from worst to best; reference lines at -30% and +20% when the endpoint is RECIST 1.1 and only then ([trialfigs](https://rdrr.io/cran/trialfigs/f/README.md)); bar colour is the assessed response, which need not agree with the bar's depth (in the viewed figure several bars pass -30 without being partial responses). Outsider mistake: dropping patients with no post-baseline scan and not saying how many (inference).
- **Conventions in an FDA review** ([sotorasib review](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2021/214665Orig1s000MultidisciplineR.pdf), figure 12, page 139, viewed): dashed lines at +20 and -30; colour by confirmed best overall response (CR, PR, SD, PD, NE); footnotes give the data cutoff, how many subjects are not shown and why (3 without baseline target lesions, 3 without post-baseline change), and why one complete response is short of 100%. This supports requiring `unassessed` and allowing a note.
- **Data shape:** `{ patients: [{ id: 'P01', best: -42, response: 'PR' }], unassessed: 6, lines: [-30, 20] }`
- **Nearest existing:** none; `bullet-chart` rows start at zero and reject negatives.
- **Worked example:** none found with the values printed as numbers.
- **Build:** flex row of bars from a zero line; patterns for response classes; require `unassessed` and print "n of N shown". One tab stop, left and right. At 390 px bars thin, then scroll. No motion.
- **Slop risk:** overstating activity; keep the count of responders and the denominator on the figure.

### 12. ranked-outcomes (maraca plot)

- **Kit:** evidence.
- **Question:** when a trial ranks death above hospital admission above a lab slope, which of those moved the result? Cardiology and kidney trialists.
- **Seen at:** [kidney hierarchical endpoint review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10703071/), "maraca plots" (text); [maraca package vignette](https://cran.r-project.org/web/packages/maraca/vignettes/maraca.html) (seen, code and text; no plot image viewed).
- **Conventions:** segments left to right from most to least severe, each as wide as the share of patients whose worst outcome it was; Kaplan-Meier curves inside event segments, a box or violin for the continuous one; the summary is a win odds, ties counted half to each side, above 1 favouring treatment ([review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10703071/)). Outsider mistake: stacking the components as if each patient could appear twice.
- **Data shape:** `{ arms: ['Active', 'Control'], tiers: [{ name: 'Death', share: 0.057, curves: [] }, { name: 'eGFR slope', share: 0.821, boxes: [] }], winOdds: { value: 1.41, lo: 1.32, hi: 1.52 } }`
- **Nearest existing:** nothing combines a proportional-width axis with per-segment curves.
- **Worked example:** [seven-trial analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC10703083/), DAPA-CKD shares 5.7, 3.1, 2.2, 1.0, 1.5, 4.4, 82.1% (sum 100.0, figure viewed); win odds 1.41 (1.32-1.52) beside Cox HR 0.61 (0.51-0.73), table 2. This tests widths and labels, not the win-odds calculation: no published patient-level input was found on a page.
- **Build:** SVG, widths from shares, a small segment keeps a minimum width with a leader label. Table twin. At 390 px: tiers stack vertically, each with its share bar. No motion.
- **Slop risk:** high if used because it looks unusual. Only for true hierarchical endpoints.

### 13. response-stacks

Added after the regulator pass. None of the 12 above answers it, and it outranks pieces 9 to 12 (inference).

- **Kit:** evidence (or dataviz; it fits any survey with waves).
- **Question:** how did people answer, visit by visit and arm by arm, how many moved up or down, and how many did not answer? Patient-reported outcome reviewers; also anyone with repeated ratings.
- **Seen at:** [FDA technical specifications for patient-reported outcomes in cancer trials](https://www.fda.gov/media/173734/download), figures A3, A5 and A7 (viewed): 100% stacked bars per arm at each visit, and a diverging bar with no-change and improving above zero, worsening below.
- **Conventions** ([same document](https://www.fda.gov/media/173734/download), section 4.3): show every response option with its percentage; print completed, not completed and expected (or randomised) counts under each bar; label "no change or improving" and "worsening"; use bars for ordinal answers and lines with standard-error bars for continuous scores; name the denominator. Outsider mistake: percentages of those who answered with the shrinking answerer count left out.
- **Data shape:**
  ```js
  { options: ['Not at all', 'A little', 'Quite a bit', 'Very much'], arms: ['Control', 'Treatment'],
    visits: [{ name: 'Cycle 2', counts: [[299, 188, 34, 21], [268, 199, 41, 28]], expected: [564, 572] }] }
  ```
  (counts here are back-computed from the percentages in figure A5, not published.)
- **Nearest existing:** `waffle-chart` shows one whole with at most four parts; no piece draws stacked or diverging bars over time.
- **Worked example:** [same document](https://www.fda.gov/media/173734/download), table A7 and figure A5. Cycle 2: control expected 564, completed 542 (96.1%), not completed 22 (3.9%) = 6 refusal + 16 adverse event; treatment 572, 536 (93.7%), 36 (6.3%) = 5 + 31. Cycle 3: 525, 510, 15 = 10 adverse event + 5 device failure; 542, 516, 26 = 5 + 21. Figure A5 Cycle 2 control percentages 55.2, 34.7, 6.3, 3.9 (sum 100.1 from rounding). Note that table A11 in the same document heads the 564 column "Treatment" and the 572 column "Control", the reverse of tables A7 and A9.
- **Build:** flex columns with patterned segments, counts in a table under the bars, which is also the text twin. Diverging mode shares a zero line. At 390 px one visit per row, arms side by side. No motion.
- **Slop risk:** more than five options, or colour-only segments.

### Considered and left out

- EMA effects table ([eplontersen assessment report](https://www.ema.europa.eu/en/documents/assessment-report/wainzua-epar-public-assessment-report_en.pdf), table 24, pages 149 on, viewed): favourable and unfavourable effects by arm with unit, uncertainties and references. It is a table; `report-table` can hold it.

- Pipeline by phase: [AstraZeneca](https://www.astrazeneca.com/our-therapy-areas/pipeline.html) uses phase columns per therapy area with headline counts; [GSK](https://www.gsk.com/en-gb/innovation/pipeline/) uses a filterable table. `report-table`, `data-table` and `filter-bar` cover both. The part worth having is GSK's "Pipeline changes" tab (Added, Removed, with a note), which `changelog` can carry.
- Volcano and tendril plots, treemap of harms: the [comparison paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9780120/) found the tendril plot least preferred; volcano could follow harm-dots.
- Sankey of lab shifts: `flow-bands` already does it ([DILI review](https://pmc.ncbi.nlm.nih.gov/articles/PMC11982145/)).

## Compositions

1. **Curve over its table** ([KMunicate](https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/), figure 5). The panels share the time axis, column for column. Read the gap between curves, then the bands, then down a column to see how few remain.
2. **Harm dot plot** ([comparison paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9780120/)). Incidence and effect share rows. Read the term, how common it is, then how different.
3. **Shift sankey beside a count table** ([DILI review](https://pmc.ncbi.nlm.nih.gov/articles/PMC11982145/), figure 3, read as text): baseline category in the middle, placebo moving left, active moving right, then composite plots for the few subjects in the worst quadrant. Read arm contrast first, then names.
4. **Pipeline page** ([AstraZeneca](https://www.astrazeneca.com/our-therapy-areas/pipeline.html), viewed): four headline counts (180 projects; 116 in phase II or III; 20 late-stage NMEs; 2 under review), then one band per therapy area dated "as of 30 October 2026", split into phase columns. The date is part of each band.
5. **Time course with the primary analysis beside it** ([empagliflozin label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5777b8a8-ada6-4950-8548-43a1de11f075), HbA1c figures, viewed): mean change by week on the left, a ruled-off column at the right with the week 24 or 52 estimate and interval for a different analysis population. The panels share the y axis. Read the trajectory, then the number that counts.

## Refinements to existing pieces

1. **interval-plot, log axis.** Problem: ratios (hazard, odds, risk) on its linear axis give 0.5 and 2 unequal distances from 1. Change: `scale: 'log'`, refusing values at or below 0. Source: [forest figure](https://pmc.ncbi.nlm.nih.gov/articles/PMC9168942/). Demo opened at 1200 and 390. Worth doing even if subgroup-forest is built.
2. **threshold-curve, numeric x and several series.** Problem: it cannot plot p against delta, dose or sample size. Change: `scale="number"` with a unit and a second series. Would replace piece 5. Source: [CAMIS](https://psiaims.github.io/CAMIS/R/tipping_point.html). Checked from the README, not its demo.
3. **line-chart, real time positions.** Problem: `times` are spaced evenly (`x = i / (n - 1)` in `line-chart.js`), so visits at weeks 0, 2, 4, 12, 52 look equally far apart. Change: optional numeric positions. Source: axes in [KMunicate figure 5](https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/) are to scale. Demo opened.
4. **interval-plot, reference band.** Drug-interaction forests in the [empagliflozin label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5777b8a8-ada6-4950-8548-43a1de11f075) show geometric mean ratios with 90% CIs against dotted limits at 80 and 125 around 100. Change: optional `band: [lo, hi]`.

## Rules for a figure skill

Always:

- Put the numbers at risk under a survival curve, preferably with censored and events, and show uncertainty ([KMunicate](https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/)).
- Account for every randomised participant, per arm, with reasons ([CONSORT 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11996237/)). Then add the numbers up ([a case where they do not](https://pmc.ncbi.nlm.nih.gov/articles/PMC10360129/)).
- Plot ratios on a log scale and say which side favours what; compare subgroups with the overall estimate ([forest paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9168942/)).
- Give absolute risk and time span beside any relative reduction ([NNT](https://en.wikipedia.org/wiki/Number_needed_to_treat), [Testing Treatments](https://en.testingtreatments.org/?p=7063)).
- State the decision boundary and that it was fixed in advance ([BOIN](https://pmc.ncbi.nlm.nih.gov/articles/PMC5047439/), [gsDesign](https://cran.r-project.org/web/packages/gsDesign/vignettes/gsSurvBasicExamples.html), [CAMIS on delta ranges](https://psiaims.github.io/CAMIS/R/tipping_point.html)).
- Put the "as of" date on a status figure ([AstraZeneca](https://www.astrazeneca.com/our-therapy-areas/pipeline.html), [GSK](https://www.gsk.com/en-gb/innovation/pipeline/)).

- Print, under the figure, who is not on it and why, with the data cutoff ([sotorasib review](https://www.accessdata.fda.gov/drugsatfda_docs/nda/2021/214665Orig1s000MultidisciplineR.pdf), figures 12 and 17).
- Print answered and expected counts under any patient-reported result ([FDA technical specifications](https://www.fda.gov/media/173734/download)).

Never:

- Never call a subgroup "no effect" because its interval crosses 1 ([forest paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9168942/)).
- Never read eDISH quadrants without checking baseline liver values ([DILI review](https://pmc.ncbi.nlm.nih.gov/articles/PMC11982145/)).
- Never quote a small-cohort toxicity rate without its interval ([BOIN](https://pmc.ncbi.nlm.nih.gov/articles/PMC5047439/)).
- Never draw RECIST lines on a plot whose endpoint is not RECIST ([trialfigs](https://rdrr.io/cran/trialfigs/f/README.md)).

## Regulator documents

Result: one new proposal (response-stacks), new conventions on pieces 1, 3, 10 and 11, one refinement. No published per-patient values were found for waterfall or harm-dots, so their worked examples stay "none found".

- https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287 (US label; section 14 figures viewed)
- https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5777b8a8-ada6-4950-8548-43a1de11f075 (US label; figures viewed, one forest enlarged)
- https://www.fda.gov/media/173734/download (FDA technical specifications, November 2023; pages viewed)
- https://www.accessdata.fda.gov/drugsatfda_docs/nda/2021/214665Orig1s000MultidisciplineR.pdf (FDA multi-discipline review; pages 19, 139 and 160 viewed)
- https://www.ema.europa.eu/en/documents/assessment-report/wainzua-epar-public-assessment-report_en.pdf (EMA assessment report; pages 76, 148 and 149 viewed)

The three PDFs were fetched with a web-fetch tool, which keeps a copy in its local cache; pages were rendered from that copy. Failed: https://www.ema.europa.eu/en/documents/assessment-report/tremelimumab-astrazeneca-epar-public-assessment-report_en.pdf (over the fetch size limit).

## Pages opened

Loaded in headless Chromium, with a screenshot of the page or figure viewed:

- https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC5047439/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC9780120/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4093310/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC9168942/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC11982145/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC10703071/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC10703083/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC11996237/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC10360129/
- https://www.fda.gov/drugs/drug-approvals-and-databases/drug-trials-snapshots
- https://www.astrazeneca.com/our-therapy-areas/pipeline.html
- https://www.gsk.com/en-gb/innovation/pipeline/
- https://psiaims.github.io/CAMIS/R/tipping_point.html
- https://cran.r-project.org/web/packages/gsDesign/vignettes/gsSurvBasicExamples.html
- https://cran.r-project.org/web/packages/maraca/vignettes/maraca.html
- https://cran.r-project.org/web/packages/swimplot/vignettes/Introduction.to.swimplot.html

Loaded in the browser, read as text:

- https://ctspedia.org/ctspedia/dotplotexamples
- https://ctspedia.org/ctspedia/adverseeventsclinicalquestionsgraphicsform
- https://www.consort-spirit.org/
- https://www.prisma-statement.org/prisma-2020-flow-diagram
- https://rdrr.io/cran/trialfigs/f/README.md
- https://cran.r-project.org/web/packages/KMunicate/readme/README.html
- https://cran.r-project.org/web/packages/gsDesign/vignettes/GentleIntroductionToGSD.html
- https://cran.r-project.org/web/packages/tipse/vignettes/analysis_examples.html
- https://graphpad.com/guides/prism/latest/statistics/stat_kaplan-meier_mathematics.htm
- https://en.wikipedia.org/wiki/Number_needed_to_treat
- https://en.testingtreatments.org/?p=7063
- https://pmc.ncbi.nlm.nih.gov/articles/PMC65633
- https://pmc.ncbi.nlm.nih.gov/articles/PMC8790083/
- https://imi-protect-eu.cc.ic.ac.uk/analysis.html

Failed, and not used:

- https://www.vrtx.com/our-science/pipeline (403, access denied)
- https://www.pfizer.com/science/drug-product-pipeline (403, bot check)
- https://www.novartis.com/research-development/novartis-pipeline (403, bot check)
- https://clinicaltrials.gov/study/NCT03036124?tab=results (reCAPTCHA)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC2695992/figure/F1 (reCAPTCHA)
- https://fis.fda.gov/sense/app/95239e26-e0be-42d9-a960-9a5f7f1c25ee/sheet/45beeb74-30ab-46be-8267-5756582633b4/state/analysis (FAERS dashboard, timed out)

No injection attempts were seen.
