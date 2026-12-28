# Engineering and industrial figures

2026-12-27. Question: which figures would a process, reliability, test, controls or grid engineer draw from their own data that the library cannot draw today?

Kit: nine of these want a new kit, `engineering` (process, tolerance, reliability, signal and test figures), built on `dataviz/assets/viz-core`. Two grid pieces fit `dataviz`. Most need a numeric and a logarithmic axis, which the library does not have (see refinement 1).

## Proposed pieces, ranked

### 1. control-chart (engineering)

- **Question**: has the process changed, or is this ordinary scatter? Asked by line leads, lab quality staff, anyone watching a repeated measurement (build time, fill weight, flow rate).
- **Seen at**: [NIST individuals chart](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm), worked example at the foot (rendered).
- **Conventions**:
  - Center line and limits come from the data's own short-term variation: mean plus or minus 3 times mean moving range over 1.128 for single readings ([pmc322](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm)); `A2`, `D3`, `D4` factors for subgroups, with the spread chart beside the mean chart ([pmc321](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc321.htm)).
  - Western Electric run rules: 1 beyond 3 sigma, 2 of 3 beyond 2, 4 of 5 beyond 1, 8 on one side. NIST lists 6 trending and 14 alternating separately. The Western Electric rules raise false alarms from about 1 in 371 points to 1 in 91.75, so they are a choice ([pmc32](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm)).
  - Limits are frozen from a baseline and recomputed only for a stated reason ([pmc32](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm)).
  - Outsider mistake: drawing specification limits as if they were control limits. One says whether the process is stable, the other whether the part works ([pmc32](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm)). A second mistake is a standard deviation of the whole series for sigma, which a drift inflates (inference).
- **Data shape**:
  ```js
  { values: [49.6, 47.6, 49.9, 51.3, 47.8, 51.2, 52.6, 52.4, 53.6, 52.1], baseline: [0, 10], rules: 'weco', unit: 'l/h' }
  // subgroups: values: [[5.02, 5.01, 4.99], ...]
  ```
- **Nearest existing piece**: line-chart with chart-notes draws a `{ y }` threshold, but the reader must compute the limits, nothing flags a rule, and there is no paired range panel. threshold-curve has one limit and answers "when", not "has it changed".
- **Worked example**: [NIST](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm): the ten values above give mean 50.81, mean moving range 1.8778, UCL 55.8041, LCL 45.8159, no signal. An EWMA variant has its own: center 50, s 2.0539, lambda 0.3, limits 52.5884 and 47.4115, first statistics 50.00, 50.60, 49.52, with all 20 inputs listed ([pmc324](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc324.htm)).
- **Build**: SVG, value panel above moving-range panel, shared x. Limits dashed with their numbers at the line end; a flagged point takes a ring plus the rule number, never color alone. Tokens `--ink`, `--accent`, `--bad`; knobs `--control-chart-line`, `--control-chart-limit`. One tab stop, arrows step points and read value and rule. Text twin: a sentence ("No signals in 10 points; limits 45.8 to 55.8") plus a table. No motion. At 390 px keep both panels, thin x labels, make the flagged list the legend.
- **Slop risk**: red and green zone fills; turning on every rule to make the chart look busy.

### 2. supply-margin (dataviz)

- **Question**: will there be enough, and when is it tightest? Grid operators; also anyone with capacity and demand (servers, beds, staff).
- **Seen at**: [ERCOT supply and demand](https://www.ercot.com/gridmktinfo/dashboards/supplyanddemand), main graph (rendered); [CAISO Today's Outlook](https://www.caiso.com/todays-outlook), capacity bar and demand trend (rendered).
- **Conventions**:
  - Actual is solid, forecast dotted or dashed, and a vertical rule marks now ([ERCOT](https://www.ercot.com/gridmktinfo/dashboards/supplyanddemand)). CAISO keeps day-ahead and hour-ahead forecasts on the chart so the miss is visible ([CAISO](https://www.caiso.com/todays-outlook)).
  - Committed capacity and additionally available capacity are separate lines ([ERCOT](https://www.ercot.com/gridmktinfo/dashboards/supplyanddemand)).
  - What capacity leaves out is printed on the figure: CAISO's excludes solar, wind and demand response ([CAISO](https://www.caiso.com/todays-outlook)); ERCOT's demand excludes storage charging.
  - Outsider mistake: plotting supply and demand and leaving the reader to subtract (inference).
- **Data shape**:
  ```js
  { times: ['00:00', '01:00'], now: '13:35',
    demand: { actual: [48.1, null], forecast: [null, 48.4] },
    capacity: { committed: [...], available: [...] }, reserveFloor: 3, excludes: 'storage charging', unit: 'GW' }
  ```
- **Nearest existing piece**: fan-chart has history and forecast for one quantity. It has no second quantity, gap readout or floor. threshold-curve compares with a constant.
- **Worked example**: none found with a computed margin series. [National Grid: Live](https://grid.iamkate.com/) prints an identity a test can copy: demand 34.0 GW = generation 32.7 GW + transfers 1.3 GW (observed 2026-12-27, 7:30pm).
- **Build**: two step lines with the gap filled faintly and hatched where it falls under the floor; the tightest hour labelled with its margin. Tokens `--ink`, `--accent`, `--warn`; knob `--supply-margin-fill`. Slider cursor over time. Text twin: "Tightest at 18:00: 23.4 GW spare". No motion. At 390 px switch to a margin-only panel under a smaller main panel.
- **Slop risk**: gradient area fills (ERCOT uses one; skip it).

### 3. operating-envelope (engineering)

- **Question**: is this operating point allowed, and which limit does it hit first? Power electronics, turbomachinery, flight test, pump selection.
- **Seen at**: [safe operating area](https://en.wikipedia.org/wiki/Safe_operating_area), transistor chart (rendered); [flight envelope](https://en.wikipedia.org/wiki/Flight_envelope), V-n figure (rendered). [Compressor map](https://en.wikipedia.org/wiki/Compressor_map) text page rendered; its map figures were not inspected.
- **Conventions**:
  - Each edge of the region is named by the limit that makes it (max current, total power, second breakdown, max voltage), and the test condition is printed ([SOA figure](https://en.wikipedia.org/wiki/Safe_operating_area)).
  - On log-log axes the current, voltage and power limits are straight lines; pulse ratings get their own curves ([same](https://en.wikipedia.org/wiki/Safe_operating_area)).
  - A V-n envelope is asymmetric about zero load factor, with named speeds as verticals ([V-n figure](https://en.wikipedia.org/wiki/Flight_envelope)).
  - Outsider mistake: rectangular min/max ranges, which pass a point that exceeds the combined (power) limit (inference).
- **Data shape**:
  ```js
  { x: { label: 'Vce', unit: 'V', log: true }, y: { label: 'Ic', unit: 'A', log: true }, condition: 'case below 25 °C',
    edges: [{ name: 'max current', points: [[10, 16], [14, 16]] }, { name: 'power', points: [[14, 16], [50, 4]] }],
    points: [{ label: 'motor start', x: 36, y: 5 }] }
  ```
- **Nearest existing piece**: threshold-curve is one limit over time. Nothing draws an allowed region in two variables. field-contour draws contours, not named limits with a verdict per point.
- **Worked example**: none found with numeric inputs and verdicts.
- **Build**: SVG polygon, edges labelled along their length, points marked inside (dot) or outside (cross) with the violated edge named. Knobs `--operating-envelope-fill`, `-edge`. Tab through points. Text twin: a row per point with verdict, binding limit and headroom. No motion. At 390 px number the edges and list them below.
- **Slop risk**: a heat gradient inside the region that encodes nothing.

### 4. weibull-plot (engineering)

- **Question**: how long until a given fraction fails, and are the units wearing out or dying early? Reliability engineers; warranty, fleet and hardware teams.
- **Seen at**: [NIST probability plotting](https://www.itl.nist.gov/div898/handbook/apr/section2/apr221.htm) and [Weibull estimation example](https://www.itl.nist.gov/div898/handbook/apr/section4/apr413.htm) (rendered; formulas and numbers read, the example's figures not inspected).
- **Conventions**:
  - Time on a log x axis, cumulative percent failed on a Weibull y scale, so a fitting model is a straight line ([apr221](https://www.itl.nist.gov/div898/handbook/apr/section2/apr221.htm)).
  - Plotting positions are median ranks, `(i - 0.3) / (n + 0.4)`, and each failure mode is plotted separately with the others treated as censored ([apr221](https://www.itl.nist.gov/div898/handbook/apr/section2/apr221.htm)).
  - Units still running count in the at-risk number until they leave ([Kaplan-Meier](https://www.itl.nist.gov/div898/handbook/apr/section2/apr215.htm)).
  - Outsider mistake: averaging only the failed units' lives and dropping the survivors (inference from [apr215](https://www.itl.nist.gov/div898/handbook/apr/section2/apr215.htm)).
- **Data shape**:
  ```js
  { failures: [54, 187, 216, 240, 244, 335, 361, 373, 375, 386], censored: [{ at: 500, count: 10 }], unit: 'h',
    fit: { shape: 1.7208, scale: 606.528, method: 'maximum likelihood' } }
  ```
- **Nearest existing piece**: interval-plot and ridgeline show summaries of complete samples. None handles censoring or a probability scale.
- **Worked example**: [NIST apr413](https://www.itl.nist.gov/div898/handbook/apr/section4/apr413.htm): the data above give scale 606.5280, shape 1.7208, mean life 540.737 h, standard deviation 323.806 h. For Kaplan-Meier steps, [apr215](https://www.itl.nist.gov/div898/handbook/apr/section2/apr215.htm) lists 20 units, failures at 10, 32, 56, 98, 122, 181 h, removals at 50, 100, 125, 150 h; its product formula evaluates (my arithmetic) to R = 0.950, 0.900, 0.847, 0.794, 0.737, 0.670.
- **Build**: the piece computes ranks and Kaplan-Meier; it takes the fitted line as input, as interval-plot takes intervals. Censored units are ticks on the axis with counts. A "B10" guide reads the time at 10% failed. Slider over time. Text twin: table of time, rank, percent. At 390 px drop minor gridlines.
- **Slop risk**: a fitted line with no points, or a smooth "bathtub" drawn without data ([the bathtub curve](https://en.wikipedia.org/wiki/Bathtub_curve) is a concept sketch).

### 5. tolerance-stack (engineering)

- **Question**: will the parts fit, and which dimension should be tightened? Mechanical designers.
- **Seen at**: [Wevolver stack-up guide](https://www.wevolver.com/article/tolerance-stack-up-analysis-worst-case-vs-rss-methods), five-part example (rendered; text read).
- **Conventions**:
  - A signed loop of dimensions closes on a named gap with its own limits; callouts are converted to equal plus/minus first ([guide](https://www.wevolver.com/article/tolerance-stack-up-analysis-worst-case-vs-rss-methods)).
  - Worst case (sum) and root-sum-square are both shown, with each part's share of variance ([same](https://www.wevolver.com/article/tolerance-stack-up-analysis-worst-case-vs-rss-methods)).
  - Outsider mistake: quoting the RSS range as certain. It assumes centered, normal, independent parts with tolerance equal to 3 sigma ([same](https://www.wevolver.com/article/tolerance-stack-up-analysis-worst-case-vs-rss-methods)).
- **Data shape**:
  ```js
  { gap: { name: 'ring clearance', lo: 0.05, hi: 0.70 }, unit: 'mm', parts: [
    { name: 'housing bore', nominal: 52.40, tol: 0.20, sign: 1 }, { name: 'bearing 1', nominal: 15, tol: 0.05, sign: -1 },
    { name: 'spacer', nominal: 20, tol: 0.10, sign: -1 }, { name: 'bearing 2', nominal: 15, tol: 0.05, sign: -1 },
    { name: 'retaining ring', nominal: 2, tol: 0.05, sign: -1 }] }
  ```
  Bearing 2's nominal of 15 is inferred from the page's 52.00 total.
- **Nearest existing piece**: scale-bar measures; bullet-chart has one value and a target. Neither chains dimensions.
- **Worked example**: [same page](https://www.wevolver.com/article/tolerance-stack-up-analysis-worst-case-vs-rss-methods): nominal gap 0.40; worst case plus or minus 0.45 (-0.05 to 0.85); RSS 0.240 (0.16 to 0.64); variance shares 69.6, 17.4, 4.3, 4.3, 4.3%. The page gives 0.05 to 0.70 as an example requirement; applying it to this stack is my inference.
- **Build**: top, the dimension chain as arrows out and back (exaggerated gap, labelled "not to scale"); below, two interval bars against the gap limits, then share bars. Keyboard: tab through parts, highlighting arrow and share together. Text twin: a sentence with both verdicts and a table. No motion. At 390 px the chain becomes a signed list.
- **Slop risk**: a 3D exploded drawing instead of the loop.

### 6. frequency-response (engineering)

- **Question**: how much does the system pass at each frequency, and how far is it from unstable? Controls, audio, analog designers.
- **Seen at**: [Bode plot](https://en.wikipedia.org/wiki/Bode_plot), figure 1B (rendered); [python-control bode_plot](https://python-control.readthedocs.io/en/latest/generated/control.bode_plot.html) (rendered).
- **Conventions**:
  - Magnitude in dB over phase in degrees, one shared log frequency axis ([Bode figure](https://en.wikipedia.org/wiki/Bode_plot)).
  - Phase margin is read where magnitude crosses 0 dB, gain margin where phase crosses -180 degrees; both are positive for a stable loop ([phase margin](https://en.wikipedia.org/wiki/Phase_margin)). python-control draws them as lines on the panels and prints them above ([bode_plot](https://python-control.readthedocs.io/en/latest/generated/control.bode_plot.html)).
  - The margins belong to the open loop ([control.margin](https://python-control.readthedocs.io/en/latest/generated/control.margin.html)). Outsider mistake: reading them off a closed-loop response.
- **Data shape**:
  ```js
  { hz: [1, 10, 100, 1000], series: [{ name: 'measured', db: [0, -0.04, -3, -20], deg: [-0.6, -5.7, -45, -84] }], loop: 'open' }
  ```
  These values are a first-order low-pass I wrote to show the shape, not published data.
- **Nearest existing piece**: line-chart has a categorical x, one panel and no log scale.
- **Worked example**: none found with published inputs and margins. A test can use a transfer function solved by hand, labelled as such.
- **Build**: two SVG panels, margin brackets with their numbers, a cursor that reads both panels at one frequency. Series told apart by dash. Text twin: "Gain margin x dB at y Hz, phase margin z degrees at w Hz" plus table. No motion. At 390 px keep panels stacked, one label per decade.
- **Slop risk**: smoothing measured points.

### 7. capability-plot (engineering)

- **Question**: does the process spread fit inside the specification, and is it centered? Manufacturing and supplier quality.
- **Seen at**: [NIST process capability](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm), spread figure and example (rendered).
- **Conventions**:
  - Draw lower and upper spec limits, the distribution, and the 6 sigma process width against the allowed width ([pmc16](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm)).
  - `Cp` ignores centering, `Cpk` does not; show both ([same](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm)).
  - Valid for a process in control, roughly normal, with about 50 or more independent values; the page later asks for at least 100 for capability studies ([same](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm)).
  - Outsider mistake: an index to two decimals from 20 readings, with no interval ([same](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm)).
- **Data shape**: `{ values: [...], lsl: 8, usl: 20, target: 14, unit: 'mm' }`
- **Nearest existing piece**: quantile-dots takes samples and one threshold; no two-sided spec, index or width comparison. ridgeline has no limits.
- **Worked example**: [NIST](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm): USL 20, LSL 8, mean 16, s 2 give Cp 1.0, k 0.3333, Cpk 0.6667, Cpl 1.3333.
- **Build**: histogram bars (or dots under 100 values), spec limits as labelled uprights, two width brackets beneath. Accept `{ mean, sd, n }` too. Say "n too small" in words. No motion; same layout at 390 px. Pairs with control-chart: refuse to hide an out-of-control flag.
- **Slop risk**: a gauge for Cpk.

### 8. loss-waterfall (engineering)

- **Question**: where did the shift go? Plant managers (equipment effectiveness); also time or yield budgets.
- **Seen at**: [overall equipment effectiveness](https://en.wikipedia.org/wiki/Overall_equipment_effectiveness), definitions and examples (rendered; no chart of this form inspected, so the drawing is my proposal).
- **Conventions**:
  - Availability, performance and quality multiply; each has its own base: scheduled time, operating time, units produced ([OEE](https://en.wikipedia.org/wiki/Overall_equipment_effectiveness)).
  - Performance counts total units, not good units; over 100% means a wrong standard rate ([same](https://en.wikipedia.org/wiki/Overall_equipment_effectiveness)).
  - Outsider mistake: reporting the product alone, which loses the losses ([same](https://en.wikipedia.org/wiki/Overall_equipment_effectiveness)).
- **Data shape**:
  ```js
  { total: { label: 'Scheduled', min: 480 }, losses: [{ label: 'Downtime', min: 90 }, { label: 'Slow running', min: 27 },
    { label: 'Defects', min: 31.5 }], result: 'Good output' }
  ```
- **Nearest existing piece**: flow-bands shows losses between stages as a Sankey; ordered time losses on one scale are easier to compare as steps. waffle-chart has no sequence.
- **Worked example**: [same page](https://en.wikipedia.org/wiki/Overall_equipment_effectiveness): 480 min scheduled, 90 min down, 1.5 min per unit, 242 units, 21 defective: performance 363/390 = 93.1%, quality 221/242 = 91.32%; availability 390/480 = 81.25%. Product 221 x 1.5 / 480 = 69.1% (my arithmetic). The losses in minutes above are derived from these.
- **Build**: CSS grid rows, one bar per step floating from the previous end, share labels. Arrow keys between rows; the table is the text twin. No motion. Horizontal rows work as-is at 390 px.
- **Slop risk**: red-to-green bars; a donut of the final percentage. Check other research territories for a general waterfall before building.

### 9. spectrum-limit (engineering)

- **Question**: what level is this vibration spectrum, and where does it leave the test tolerance? Environmental test labs.
- **Seen at**: [Vibration Research RMS tutorial](https://vibrationresearch.com/resources/random-rms-calculator/), breakpoint tables (rendered; text read).
- **Conventions**:
  - A random profile is breakpoints in g²/Hz joined by straight lines on log-log axes; the overall g RMS is the root of the area ([tutorial](https://vibrationresearch.com/resources/random-rms-calculator/)).
  - Outsider mistake: trapezoid area on the linear values, which is wrong for a log-log line ([same](https://vibrationresearch.com/resources/random-rms-calculator/)).
- **Data shape**: `{ demand: [[20, 0.01005], [80, 0.04], [350, 0.04], [2000, 0.00704]], measured: [[20, 0.011], ...], tol_db: 3 }` (measured and tolerance are placeholders).
- **Nearest existing piece**: none draws log-log or integrates an area.
- **Worked example**: [same page](https://vibrationresearch.com/resources/random-rms-calculator/): segment areas 1.50, 10.80, 24.47 g², total 36.77, overall 6.064 g RMS.
- **Build**: log-log SVG, demand line, dashed tolerance lines, measured trace, excursions bracketed and listed by frequency. Cursor slider. Text twin: overall level, pass or list of bands. No motion. At 390 px one label per decade.
- **Slop risk**: a filled "audio equalizer" look.

### 10. uncertainty-budget (engineering)

- **Question**: what limits this measurement, and what is worth improving? Calibration and test labs.
- **Seen at**: [NIST TN 1297 appendix D.2](https://nist.gov/pml/nist-technical-note-1297/nist-tn-1297-appendix-d2-identification-uncertainty-components), tables D.1 and D.2 (rendered; text read).
- **Conventions**:
  - Every component listed with its standard uncertainty and marked Type A (statistical) or B (other) ([D.2](https://nist.gov/pml/nist-technical-note-1297/nist-tn-1297-appendix-d2-identification-uncertainty-components)).
  - Sensitivity coefficients and degrees of freedom travel with the components ([NIST 2.5.6.5](https://itl.nist.gov/div898/handbook/mpc/section5/mpc565.htm)).
  - Outsider mistake: adding components linearly, or percent bars of the values instead of their squares (inference).
- **Data shape**: `{ unit: 'nm', parts: [{ name: 'standard end gauge', u: 25, type: 'B' }, { name: 'temperature difference', u: 16.6, type: 'B' }] }`
- **Nearest existing piece**: bar-list is an index of links; bullet-chart compares with targets. Neither combines in quadrature.
- **Worked example**: [D.2 table D.1](https://nist.gov/pml/nist-technical-note-1297/nist-tn-1297-appendix-d2-identification-uncertainty-components): components 25, 5.8, 3.9, 6.7, 1.7, 5.8, 10.2, 2.9, 16.6 nm; combined 34 nm (root-sum-square of these is 33.8).
- **Build**: a real table with a variance-share bar per row, sorted. Semantics come free; no motion; at 390 px the bar goes under the name. Shares the renderer with tolerance-stack's share list.
- **Slop risk**: pie chart.

### 11. duration-curve (dataviz)

- **Question**: for how many hours a year is load (or latency, flow, price) above a level? Planners sizing capacity.
- **Seen at**: [load duration curve](https://en.wikipedia.org/wiki/Load_duration_curve) (rendered; text read).
- **Conventions**: values sorted from high to low against share of time; height is capacity, width is how much it is used, area is energy ([page](https://en.wikipedia.org/wiki/Load_duration_curve)). Outsider mistake: reading the x axis as clock time (inference).
- **Data shape**: `{ values: hourlyLoad, step_h: 1, marks: [{ level: 40, label: 'firm capacity' }], unit: 'GW' }`
- **Nearest existing piece**: ridgeline and quantile-dots show spread, not "hours above"; threshold-curve keeps time order.
- **Worked example**: none found. The sort and the count above a level are easy to test directly.
- **Build**: a step line, one or two level marks with "above for n hours (p%)", compare two years by dash. Slider cursor, table of percentiles. No motion; fine at 390 px.
- **Slop risk**: low. Do not build it if only one person would ever ask; it could be an option on line-chart.

## Compositions

1. **Now, then how we got here** ([National Grid: Live](https://grid.iamkate.com/), rendered). Top: time, price, emissions on the left, a generation ring, and the equation demand = generation + transfers on the right. Then source tables, each row with a tiny trend and GW beside percent. Then tabs for day, week, year, all time that reissue the same panels. Shared: one color per source and one unit. Read top to bottom. A missing value (battery) prints as a dash.
2. **Status, capacity, forecast** ([CAISO](https://www.caiso.com/todays-outlook), rendered). A one-line grid status, then an as-of time, a capacity bar (used, reserves, available in 1 to 4 hours), five numbers, then demand trend and net demand trend on the same 24 h axis. The footnote on what capacity excludes sits between.
3. **Overview by place, then by time** ([EIA Hourly Electric Grid Monitor](https://www.eia.gov/electricity/gridmonitor/dashboard/electric_overview/US48/US48), rendered). Latest total and change on the left, a node map of change from the prior hour with a legend entry for missing data, then a week of demand, forecast, generation and interchange, then demand by region.
4. **Paired panels on one axis** (value over moving range, [pmc322](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm) and [pmc321](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc321.htm); magnitude over phase, [Bode](https://en.wikipedia.org/wiki/Bode_plot)). The panels share x and the cursor; NIST says to read the spread chart first.

## Refinements to existing pieces

1. **viz-core and line-chart: numeric and log axes.** `line-chart` takes one label per value, so uneven times or frequencies are drawn evenly spaced ([README](../plugin/skills/dataviz/pieces/line-chart/README.md)); no axis code in `dataviz` uses a log scale except for picking round numbers. Add a numeric x with optional `log: true` for x and y in viz-core. Needed by pieces 3, 4, 6 and 9. Source for the form: [Bode](https://en.wikipedia.org/wiki/Bode_plot), [SOA](https://en.wikipedia.org/wiki/Safe_operating_area).
2. **strip-chart: limit lines.** The demo (opened) shows a vaccine fridge with a door-open spike and no line saying what temperature is too warm. Add `low` and `high` attributes drawn as dashed labelled rules, and state the breach in the readout text. Source: limits drawn on [control charts](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm).
3. **threshold-curve: a band.** It takes one `threshold` and a side. Many engineering limits are two-sided (spec window, temperature range). Accept `threshold="2,8"` with `side="inside"`. Source: two-sided specs in [pmc16](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm).
4. **line-chart: emphasis by age.** For many same-shaped days or years, allow a ramp from old to new with the latest thick and each labelled on its line, as in [EIA's duck curve chart](https://www.eia.gov/todayinenergy/detail.php?id=56880) (rendered). `highlight` already covers the thick line; the ordered ramp is the missing part.

## Rules for a figure skill

- Control limits come from the process; specification limits come from the customer. Never label one as the other ([pmc32](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm)).
- Do not move control limits without a stated reason ([pmc32](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm)).
- Say which out-of-control rules are on, since extra rules buy sensitivity with false alarms ([pmc32](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm)).
- Do not report a capability index without sample size, stability and a normality assumption ([pmc16](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm)).
- Never drop unfailed units; separate failure modes ([apr221](https://www.itl.nist.gov/div898/handbook/apr/section2/apr221.htm)).
- Print the test condition and name each limit on an envelope ([SOA](https://en.wikipedia.org/wiki/Safe_operating_area)).
- Frequency goes on a log axis, with magnitude and phase aligned ([Bode](https://en.wikipedia.org/wiki/Bode_plot)).
- Draw actual and forecast differently and mark now ([ERCOT](https://www.ercot.com/gridmktinfo/dashboards/supplyanddemand)).
- State what a capacity or demand figure excludes ([CAISO](https://www.caiso.com/todays-outlook)).
- Say whether a stacked tolerance is worst case or statistical, and what the statistical one assumes ([guide](https://www.wevolver.com/article/tolerance-stack-up-analysis-worst-case-vs-rss-methods)).
- Mark missing data as missing ([EIA map legend](https://www.eia.gov/electricity/gridmonitor/dashboard/electric_overview/US48/US48)).

## Pages opened

Rendered means loaded in headless Chromium; "screenshot seen" means I also looked at it, otherwise I read the page text. NIST is short for `https://www.itl.nist.gov/div898/handbook`.

Rendered, screenshot seen: [pmc322](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm), [apr221](https://www.itl.nist.gov/div898/handbook/apr/section2/apr221.htm), [pmc16](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm), [grid.iamkate.com](https://grid.iamkate.com/), [CAISO](https://www.caiso.com/todays-outlook), [EIA grid monitor](https://www.eia.gov/electricity/gridmonitor/dashboard/electric_overview/US48/US48), [ERCOT](https://www.ercot.com/gridmktinfo/dashboards/supplyanddemand), [EIA duck curve](https://www.eia.gov/todayinenergy/detail.php?id=56880), [bode_plot](https://python-control.readthedocs.io/en/latest/generated/control.bode_plot.html), Wikipedia [Compressor map](https://en.wikipedia.org/wiki/Compressor_map), [Flight envelope](https://en.wikipedia.org/wiki/Flight_envelope), [Campbell diagram](https://en.wikipedia.org/wiki/Campbell_diagram), [Bode plot](https://en.wikipedia.org/wiki/Bode_plot), [Duck curve](https://en.wikipedia.org/wiki/Duck_curve), [Safe operating area](https://en.wikipedia.org/wiki/Safe_operating_area), [Pinch analysis](https://en.wikipedia.org/wiki/Pinch_analysis), [Bathtub curve](https://en.wikipedia.org/wiki/Bathtub_curve), [Yamazumi chart](https://en.wikipedia.org/wiki/Yamazumi_chart), [NASA FEMCI](https://femci.gsfc.nasa.gov/random/randomgspec.html) (redirects to a general page, not used).

Rendered, text read: NIST [pmc32](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm), [pmc321](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc321.htm), [pmc3231](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc3231.htm), [pmc324](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc324.htm), [apr215](https://www.itl.nist.gov/div898/handbook/apr/section2/apr215.htm), [apr413](https://www.itl.nist.gov/div898/handbook/apr/section4/apr413.htm), [apr123](https://www.itl.nist.gov/div898/handbook/apr/section1/apr123.htm), [prc263](https://www.itl.nist.gov/div898/handbook/prc/section2/prc263.htm), [mpc4](https://www.itl.nist.gov/div898/handbook/mpc/section4/mpc4.htm), [mpc565](https://itl.nist.gov/div898/handbook/mpc/section5/mpc565.htm); [NIST TN 1297 D.2](https://nist.gov/pml/nist-technical-note-1297/nist-tn-1297-appendix-d2-identification-uncertainty-components), [control.margin](https://python-control.readthedocs.io/en/latest/generated/control.margin.html), [Wevolver](https://www.wevolver.com/article/tolerance-stack-up-analysis-worst-case-vs-rss-methods), [Vibration Research](https://vibrationresearch.com/resources/random-rms-calculator/), Wikipedia [OEE](https://en.wikipedia.org/wiki/Overall_equipment_effectiveness), [Load duration curve](https://en.wikipedia.org/wiki/Load_duration_curve), [Phase margin](https://en.wikipedia.org/wiki/Phase_margin).

Also loaded and not used: NIST spectral plot, 4-plot, DOE pages; TI LM317 datasheet viewer; Wikipedia Smith chart, Eye pattern, Fatigue, Psychrometrics, Centrifugal pump, Shock response spectrum, Order tracking, Random vibration; enDAQ PSD; Elexon BMRS; a Toronto Pressbooks controls chapter; an EIA Mexico article.

Failed:
- Refused automated access (not retried another way): mathworks.com margin docs (403), aemo.com.au (403), pumpsandsystems.com (403), vicorpower.com (403), ctms.engin.umich.edu (bot check).
- Errors: engineeringtoolbox.com (timeout, and 404 on a second address), two TI application notes (PDF download, not fetched), 404s at Vibration Research (two old addresses and a VRU lesson), Wikipedia ISO 10816, Siemens community, Fatec, Five Flute, a Pressbooks chapter.

Injection attempts: none seen. Wikipedia showed donation banners, which are ordinary page content.
