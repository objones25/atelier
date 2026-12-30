# Figures for live operations

2026-12-27. Which questions do people running something live (a ward, a plant, a grid, a service, a mission) ask of a screen that the library cannot answer yet?

The short answer: the library can show a value, a limit and a history, but not the age of a value, several unlike signals on one clock, a scored chart, a budget burning down, or a forecast beside what was forecast before.

"Rendered" below means loaded in headless Chromium with a screenshot; "screenshot opened" means I looked at it.

## Proposed pieces, ranked

A new kit, `operations`, would hold the pieces that only make sense while something is running (early-warning-chart, limit-bank, burn-rate, alarm-flood, exception-board, shift-handover). The others fit `dataviz`.

### 1. signal-stack (dataviz)

- **Question:** what changed first, and what else moved with it? Asked by an on-call engineer, a flight controller, an ICU nurse, a grid or forecast desk.
- **Seen at:** [SWPC space weather dashboard](https://www.swpc.noaa.gov/communities/space-weather-enthusiasts-dashboard), the "Space weather overview" panel: X-ray flux, proton flux and Kp stacked over the same days, each with its own scale and a class column at the right edge (screenshot opened). [National Grid: Live](https://grid.iamkate.com/), "Past day": demand, generation and price as separate small plots (screenshot opened; these are side by side, not stacked).
- **Conventions:** one time axis, one scale per signal, and the class bands drawn on the scale they belong to ([SWPC](https://www.swpc.noaa.gov/communities/space-weather-enthusiasts-dashboard)). A value is read against its normal range ([ISA article on high-performance HMI](https://www.isa.org/web/acom/article/the-high-performance-hmi)). Outsiders put unlike units on one axis or two, or let each panel pick its own time window (inference).
- **Data shape:**
  ```js
  { times: ['09:00', '09:05', '09:10'],
    rows: [{ name: 'Error rate', unit: '%', normal: [0, 0.5], values: [0.2, 2.1, null] },
           { name: 'p95 latency', unit: 'ms', limit: 800, scale: 'linear', values: [310, 320, 900] }],
    events: [{ at: '09:04', text: 'Deploy 412' }] }
  ```
- **Nearest existing piece:** `line-chart` has one scale for all series. `small-multiples` shares one y domain and lays panels in a grid, so times do not line up vertically. `strip-chart` takes one signal. `lane-timeline` and `threshold-curve` can be stacked by hand on one axis but hold blocks and one curve with one limit, with no shared cursor.
- **Worked example:** none found with inputs and an expected answer about order of change.
- **Build:** SVG rows with a shared x, one crosshair; events are lines through every row; `null` breaks the line. Tokens `--ink`, `--ink-2`, `--line`, `--surface-2` (normal band), `--accent` (cursor), `--warn` and `--bad` (outside limits, with a glyph). Knobs `--signal-stack-row`, `--signal-stack-label`. One tab stop, left and right move time, each step reads every row. Data table as text twin. Nothing animates. At 390 px the row name moves above its plot and the time axis keeps three or four ticks.
- **Slop risk:** ten rows of squiggles. Cap rows (8), and require a unit on each.

### 2. early-warning-chart (operations)

- **Question:** is this patient getting worse, and who has to be called? Ward nurses and the doctors they escalate to. The same track-and-trigger form fits any set of readings scored into one total.
- **Seen at:** NEWS2 Chart 3 and Charts 1, 2 and 4 in the [RCP NEWS2 report](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf) (text extracted from the PDF; I did not view the chart pages as images).
- **Conventions**, all from that report:
  - Parameters are rows of value bands, observations are columns, and a total row runs along the bottom, with rows for monitoring frequency, escalation and initials.
  - Each parameter scores 0 to 3, and supplemental oxygen adds 2 to the total.
  - A total of 5 or more calls for urgent review and 7 or more for emergency review. A single 3 calls for an urgent ward review even when the total is low.
  - Write the measured value, not only a mark, and always when it is off the printed range.
  - SpO2 has two scales; the one not in use is crossed out.
  - The colours get warmer with the score and replaced red, amber and green for colour blindness.
  - The mistake outsiders make is drawing seven sparklines: the score depends on fixed bands, and each has its own direction of harm.
- **Data shape:**
  ```js
  { spo2Scale: 1, obs: [{ at: '2026-12-27T06:00', rr: 18, spo2: 96, oxygen: false,
                          sbp: 124, pulse: 82, consciousness: 'A', temp: 37.1 }] }
  ```
- **Nearest existing piece:** `sparkline-table` and `kpi-tile` show a normal range but cannot score bands, total them or mark a trigger.
- **Worked example:** no published patient case with a total was found. The [scoring table (Chart 1)](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf) is testable input and output. Scores by edge: respiration ≤8 is 3, 9 to 11 is 1, 12 to 20 is 0, 21 to 24 is 2, ≥25 is 3; SpO2 scale 1 ≤91 is 3, 92 to 93 is 2, 94 to 95 is 1, ≥96 is 0; systolic ≤90 is 3, 91 to 100 is 2, 101 to 110 is 1, 111 to 219 is 0, ≥220 is 3; pulse ≤40 is 3, 41 to 50 is 1, 51 to 90 is 0, 91 to 110 is 1, 111 to 130 is 2, ≥131 is 3; alert is 0 and new confusion, V, P or U is 3; temperature ≤35.0 is 3, 35.1 to 36.0 is 1, 36.1 to 38.0 is 0, 38.1 to 39.0 is 1, ≥39.1 is 2.
- **Build:** a real `<table>` with sticky row labels, so the table is its own text twin. Score shown as a digit in the cell plus a tone from `--warn` mixed into `--surface`, never tone alone. A missing reading leaves a gap and marks the total "incomplete", never a lower number (inference). The bands are a parameter, so other scores can be loaded; the piece must say it is not a medical device. Arrow keys move between cells. Nothing animates. At 390 px show the latest four columns and scroll, newest in view.
- **Slop risk:** high if the bands are invented or the chart is restyled into pretty gradients. Ship NEWS2 bands exactly or ship none.

### 3. limit-bank (operations)

- **Question:** of 30 readings, which needs me, and can I still trust each one? Plant and lab operators, spacecraft controllers, anyone watching sensors.
- **Seen at:** [ISA article](https://www.isa.org/web/acom/article/the-high-performance-hmi), the compressor figure described in the text (text read; the figure itself was hidden by an advert in my screenshot). [Ignition moving analog indicator](https://docs.inductiveautomation.com/docs/7.9/appendix/components/display/moving-analog-indicator) (screenshot opened). [Environment Agency river level](https://check-for-flooding.service.gov.uk/station/7058), "Latest at" block: time, height, trend, state and normal range together (screenshot opened).
- **Conventions:** a bar with the normal range, alarm ranges and a pointer, with colour only on the range that is in alarm ([Ignition](https://docs.inductiveautomation.com/docs/7.9/appendix/components/display/moving-analog-indicator)); bright colour is for abnormal states and alarm colours are used for nothing else ([ISA](https://www.isa.org/web/acom/article/the-high-performance-hmi)). A parameter has an acquisition state (acquired, not received, invalid, expired) separate from its limit result, and an expired one keeps its old value and timestamp with the state changed ([Yamcs API](https://docs.yamcs.org/yamcs-http-api/processing/subscribe-parameters/)). Outsiders show the last value as if it were current.
- **Data shape:**
  ```js
  [{ name: 'Discharge temp', unit: '°C', value: 71, at: '2026-12-27T11:39:00Z', expiresAfter_s: 30,
     range: [0, 120], normal: [40, 65], alarm: [20, 85], trend: [62, 66, 71] }]
  ```
- **Nearest existing piece:** `bullet-chart` is about a target. `dial-gauge` is one large dial with zones. `kpi-tile` has a normal band but no alarm limits and no age.
- **Worked example:** [Environment Agency station 7058](https://check-for-flooding.service.gov.uk/station/7058) as read on 27 December 2026: height 0.98 m, normal range 0.85 m to 1.75 m, trend "Steady", state "Normal".
- **Build:** one row per reading: name, horizontal scale, pointer, value, short sparkline, age. States: normal (all ink), outside normal (pointer filled, word), alarm (glyph, word, `--bad`), stale (hollow pointer, dashed scale, "last 11:39, 4 min ago"), no data (no pointer). Rows stay in fixed order; an option sorts abnormal first. The element runs one timer to expire values and stops offscreen. `<table>` twin; live region announces state changes only. At 390 px the sparkline drops.
- **Slop risk:** turning each row into a card with a big number.

### 4. burn-rate (operations)

- **Question:** at this error rate, when is the error budget gone, and should someone be paged? Service owners and on-call engineers.
- **Seen at:** [Google SRE workbook, alerting on SLOs](https://sre.google/workbook/alerting-on-slos/), tables 5-4 and 5-6 (rendered; numbers from page text).
- **Conventions:** burn rate 1 spends exactly the budget over the SLO window. Recommended alerts are 2% of budget in 1 hour (rate 14.4, page), 5% in 6 hours (rate 6, page) and 10% in 3 days (ticket), with a short window 1/12 of the long one so the alert clears soon after the errors stop ([same page](https://sre.google/workbook/alerting-on-slos/)). Outsiders plot raw error rate with one threshold, which the page shows has poor precision or poor recall.
- **Data shape:**
  ```js
  { slo: 0.999, windowDays: 30, errorRatio: [{ t: '2026-12-27T10:00Z', good: 99800, bad: 200 }],
    rules: [{ budget: 0.02, hours: 1 }, { budget: 0.05, hours: 6 }, { budget: 0.10, hours: 72 }] }
  ```
- **Nearest existing piece:** `quota-meter` projects one straight line from the period start. It has no rolling windows, so it cannot say that the last hour is burning fast while the month looks fine.
- **Worked example:** from [the workbook](https://sre.google/workbook/alerting-on-slos/), for 99.9% over 30 days: burn rate 1, 2 and 10 (error rate 0.1%, 0.2%, 1%) exhaust the budget in 30, 15 and 3 days; 2% in 1 hour is rate 14.4; 5% in 6 hours is rate 6; 5% in 1 hour is rate 36.
- **Build:** top, budget remaining over the window as a falling line with the even-spend diagonal; below, one row per rule with long and short window rates against the threshold, and a sentence ("at this rate the budget is gone in 2.1 days"). `null` for windows without enough data. Arrow keys step time. Table twin. No motion. At 390 px the rule rows stack.
- **Slop risk:** a gauge for burn rate. Keep the time-to-exhaustion sentence first.

### 5. forecast-vintages (dataviz)

- **Question:** how wrong were we, and did the later forecast get closer? Grid schedulers, capacity planners, finance, anyone who re-forecasts.
- **Seen at:** [CAISO Today's Outlook](https://www.caiso.com/todays-outlook), "Demand trend": actual demand solid up to now, day-ahead dotted and hour-ahead dashed across the whole day (screenshot opened). [ERCOT supply and demand](https://www.ercot.com/gridmktinfo/dashboards/supplyanddemand): actual solid turns to dotted forecast at a "now" line (screenshot opened).
- **Conventions:** actual is solid and stops at now, forecasts are dotted or dashed, each is named by how far ahead it was made, and the stamp says when it was read ([CAISO](https://www.caiso.com/todays-outlook)). Outsiders overwrite the old forecast with the new one, which erases the evidence.
- **Data shape:**
  ```js
  { times: ['00', '01', '02'], actual: [22.1, 21.6, null],
    vintages: [{ name: 'Day ahead', issued: '2026-12-26T10:00Z', values: [21.9, 21.0, 20.4] },
               { name: 'Hour ahead', issued: '2026-12-26T23:00Z', values: [22.0, 21.5, 20.6] }] }
  ```
- **Nearest existing piece:** `fan-chart` shows one forecast with bands and replaces it when history arrives. `line-chart` can overlay series but knows nothing of issue time or error.
- **Worked example:** none found with numbers for both forecast and actual.
- **Build:** the chart plus an error strip under it (actual minus forecast, zero line), older vintages in `--ink-3` with dash patterns, end labels. Text twin: table and a sentence with mean error per vintage. Crosshair by arrow keys. At 390 px keep the two newest vintages and list the others.
- **Slop risk:** spaghetti. Cap at four vintages.

### 6. impact-odds (dataviz)

- **Question:** how bad could this be, when one number would mislead? Duty officers, incident managers, risk reviews.
- **Seen at:** [USGS PAGER, M7.8 Pazarcik](https://earthquake.usgs.gov/earthquakes/eventpage/us6000jllz/pager), "Estimated fatalities" and "Estimated economic losses": bars of probability over decade bins on a coloured alert scale, the most likely bin outlined (screenshot opened).
- **Conventions:** fatality thresholds 1, 100 and 1,000 give yellow, orange and red, and dollar losses of $1 million, $100 million and $1 billion do the same ([PAGER background](https://earthquake.usgs.gov/data/pager/background.php)). Comparable odds in two bins mean the alert level itself is uncertain ([same page](https://earthquake.usgs.gov/data/pager/background.php)). Outsiders report the median or one "expected" figure.
- **Data shape:**
  ```js
  { unit: 'fatalities', edges: [0, 1, 10, 100, 1000, 10000, 100000, Infinity],
    p: [0, 0, 0, 0.09, 0.27, 0.36, 0.27],
    levels: [{ from: 0, name: 'green' }, { from: 1, name: 'yellow' }, { from: 100, name: 'orange' }, { from: 1000, name: 'red' }] }
  ```
- **Nearest existing piece:** `quantile-dots` takes samples against one threshold on a linear scale. `interval-plot` shows intervals, not odds per order of magnitude.
- **Worked example:** the [Pazarcik page](https://earthquake.usgs.gov/earthquakes/eventpage/us6000jllz/pager): fatality bins from 100 up read 9%, 27%, 36%, 27% (most likely 10,000 to 100,000, alert red); economic loss bins from $100 million up read 6%, 22%, 35%, 36%.
- **Build:** CSS grid of bins, bar height by probability, level name and hatch under each bin. Accept rounded sums within 1 point of 100%, throw otherwise. Sentence twin ("about 6 in 10 chance of 10,000 or more"). No motion. At 390 px bins turn into rows.
- **Slop risk:** traffic-light colour as the only carrier of level.

### 7. alarm-flood (operations)

- **Question:** could the operator have kept up, and which few sources caused the noise? Control room leads, on-call leads reviewing a bad night.
- **Seen at:** [Alarm management by the numbers](https://www.chemengonline.com/alarm-management-numbers/), sections on average and peak rate, flood, top ten and chattering (read; its figures were not inspected).
- **Conventions**, from [that article](https://www.chemengonline.com/alarm-management-numbers/): per EEMUA 191 a flood starts with more than 10 new alarms in 10 minutes and lasts until a 10-minute interval has fewer than 5; up to 12 an hour is the most that is manageable; priorities aim near 80% low, 15% medium, 5% high; chattering is often counted as 3 or more activations in a minute; stale means standing 24 hours; the top ten sources giving over 20% of alarms signals a problem. Outsiders report a daily average, which hides the floods.
- **Data shape:**
  ```js
  [{ source: 'FIST111', priority: 'low', on: '2026-12-27T02:14:05Z', off: '2026-12-27T02:14:40Z' }]
  ```
- **Nearest existing piece:** `annunciator` holds a fixed set of lamps and `log-tail` lists lines; neither counts rate. `calendar-heatmap` is daily.
- **Worked example:** the rules above are testable; no published event list with expected flood intervals found. The article's example average of 16.5 an hour is over its 12 target and under its 18 action limit.
- **Build:** bars of new alarms per 10 minutes with a line at 10, flood spans shaded and written out as times, then a ranked list of top sources with a chattering tag. Priority by pattern and word. Table twin, arrow keys across bins, no motion. At 390 px bins become 30 minutes wide visually but counts stay per 10 (show the peak).
- **Slop risk:** a pie of priorities. Skip it.

### 8. exception-board (operations)

- **Question:** is anything wrong anywhere? Answered in five seconds by someone who is doing something else.
- **Seen at:** [Google Cloud service health](https://status.cloud.google.com/): a product by region matrix, almost all green ticks, under a "No broad severe incidents" line (screenshot opened). It is the counter-example: hundreds of marks say "fine".
- **Conventions:** grey and muted for normal, bright only for abnormal, status never by colour alone; an overview level shows the whole span of control and detail sits below it ([ISA](https://www.isa.org/web/acom/article/the-high-performance-hmi)). The other half, which a quiet board needs and a green wall hides, is telling "fine" from "no report" ([Yamcs states](https://docs.yamcs.org/yamcs-http-api/processing/subscribe-parameters/)). Outsiders light every healthy cell green.
- **Data shape:**
  ```js
  { rows: ['API', 'Storage'], cols: ['eu', 'us'], asOf: '2026-12-27T11:39Z',
    cells: [{ row: 'Storage', col: 'us', state: 'degraded', since: '2026-12-27T11:02Z', note: 'Slow writes' }] }
  ```
  Cells not listed are fine only if the data says so (`reported`); otherwise they draw as "no report".
- **Nearest existing piece:** `status-page` and `uptime-strip` are lists of services; `punch-card` is editable booleans; `wall-board` is a layout.
- **Worked example:** none found.
- **Build:** a `<table>` whose normal cells are a faint dot, abnormal cells a glyph plus short word, and a headline that lists the exceptions by name with "since". Keyboard jumps between exceptions only. No motion, no flashing. At 390 px collapse to the exception list plus "28 others normal".
- **Slop risk:** looking empty in a demo. That is the point; show one bad day beside one quiet day.

### 9. shift-handover (layouts)

- **Question:** what do I need to know and do now that I am taking over? Ward teams, incident commanders, control room shifts.
- **Seen at:** [I-PASS, PMC9923540](https://pmc.ncbi.nlm.nih.gov/articles/PMC9923540) (read). [SRE book, managing incidents](https://sre.google/sre-book/managing-incidents/), "clear, live handoff" (read).
- **Conventions:** illness severity, patient summary, action list, situation awareness and contingency planning, synthesis by receiver ([I-PASS](https://pmc.ncbi.nlm.nih.gov/articles/PMC9923540)). The handoff is explicit and acknowledged, and others are told who now holds the role ([SRE](https://sre.google/sre-book/managing-incidents/)). Outsiders write a narrative log in time order.
- **Data shape:**
  ```js
  { from: 'Night', to: 'Day', at: '2026-12-27T07:00',
    items: [{ name: 'Bed 4', severity: 'watcher', summary: 'Sample', actions: [{ text: 'Repeat obs', due: '08:00', owner: 'RN' }],
              ifThen: 'If total reaches 5, call the registrar', changed: ['severity'], acknowledged: false }] }
  ```
- **Nearest existing piece:** `task-list` has actions only; `changelog` and `receipt-log` are histories.
- **Worked example:** none found.
- **Build:** a printable list ordered by severity, with "changed since last handover" marked in words, and a receiver checkbox per item. Severity words are a parameter. Native checkboxes, headings per item, no motion, one column at 390 px.
- **Slop risk:** it becomes another card grid. It should look like a sheet.

Not proposed: an airport demand against capacity bar chart. The [FAA chart page](https://www.fly.faa.gov/aadc/) rendered only its controls, so I have not seen the figure.

## Compositions

1. **SWPC dashboard** ([page](https://www.swpc.noaa.gov/communities/space-weather-enthusiasts-dashboard)). Top row: three scale boxes (radio, radiation, geomagnetic) for the 24-hour maximum, the latest, and today's predicted odds. Then a line of current solar wind numbers. Then the stacked time plots beside the written forecast, then images. Shared: the three scales and their colours run from the top boxes into the class column of each plot. Read: now, worst recent, next, then evidence.
2. **CAISO outlook** ([page](https://www.caiso.com/todays-outlook)). One status word ("Normal"), then a capacity bar split into current demand, available and reserves, with peak figures, then trend plots against forecasts. Shared: an "as of" stamp in the header and on the section. Read: is it all right, how much room, what is coming.
3. **PAGER summary** ([page](https://earthquake.usgs.gov/earthquakes/eventpage/us6000jllz/pager)). Event line (time, place, depth), updated stamp with review status, two matched odds figures, one paragraph each. Shared: identical scale form, so fatalities and losses compare at once.
4. **HPHMI display hierarchy** ([ISA](https://www.isa.org/web/acom/article/the-high-performance-hmi)). Level 1 whole area, level 2 one unit (the working display), level 3 one piece of equipment, level 4 diagnostics; trends with their desirable range are embedded, not opened on demand. An `ops-grid` demo could be built as level 2.

## Refinements to existing pieces

1. **strip-chart: a silent source looks live.** `draw()` runs the trace from the last sample to the pen (`g.lineTo(nib, last)`) and the value stays with no age. I pushed two samples into a 20-second chart, waited 15 seconds and got a flat line to "now" reading "7 °C" (screenshot opened). Change: an `expires` attribute in seconds; past it, stop the trace at the last sample, leave the gap blank and write "no signal since". Source: [Yamcs](https://docs.yamcs.org/yamcs-http-api/processing/subscribe-parameters/) keeps expired values but flags them.
2. **threshold-curve: one limit, no observed and forecast split.** River stages come with four named levels and a record, and the hydrograph marks where observation ends and forecast begins. Change: accept named thresholds and a `forecastFrom` time (dashed after it, with its issue time). Source: [NWPS Sacramento at I Street](https://water.noaa.gov/gauges/sacc1): action 27.5 ft, minor 33.5, moderate 35.4, major 36.4, record 30.7, forecast issued 08:21 and graph made 11:36, both on the plot.
3. **kpi-tile: no time of reading.** The demo tiles give a value and a change but not when it was read. Change: an `asOf` option printed under the value, with a "stale" word past a given age. Source: [Environment Agency "Latest at"](https://check-for-flooding.service.gov.uk/station/7058).
4. **annunciator: a lamp cannot say it is chattering.** The demo shows new, acknowledged and cleared states but no count or time. Change: show first-raised time and a count when a lamp comes on 3 or more times in a minute. Source: [alarm metrics article](https://www.chemengonline.com/alarm-management-numbers/).

## Rules for a figure skill

Always:

- Show where a value sits against its normal range, not the number alone ([ISA](https://www.isa.org/web/acom/article/the-high-performance-hmi)).
- Stamp live figures with when the data was read, and forecasts with when they were issued ([NWPS](https://water.noaa.gov/gauges/sacc1), [CAISO](https://www.caiso.com/todays-outlook)).
- Keep "no value", "invalid", "expired" and "in limits" as different states ([Yamcs](https://docs.yamcs.org/yamcs-http-api/processing/subscribe-parameters/)).
- Separate observed from forecast by line style and a "now" line ([NWPS](https://water.noaa.gov/gauges/sacc1), [ERCOT](https://www.ercot.com/gridmktinfo/dashboards/supplyanddemand)).
- Write the measured value beside a banded mark ([NEWS2](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf)).
- Code alarm state by shape, colour and text ([ISA](https://www.isa.org/web/acom/article/the-high-performance-hmi)).
- Count alarm load per 10 minutes, not only per day ([article](https://www.chemengonline.com/alarm-management-numbers/)).
- Keep uncertainty visible when an alert level rests on it ([PAGER](https://earthquake.usgs.gov/data/pager/background.php)).

Never:

- Use red and green alone for on and off, or alarm colours for anything that is not an alarm ([ISA](https://www.isa.org/web/acom/article/the-high-performance-hmi)).
- Alert on a short window of raw error rate and call it an SLO alert ([SRE workbook](https://sre.google/workbook/alerting-on-slos/)).
- Merge two scoring scales without crossing out the unused one ([NEWS2](https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf)).
- Carry the last reading forward as if it were current (inference, from the Yamcs states above).

## Pages opened

No prompt injection was seen. No cookie banner was accepted. Sites that refused access were not retried by other means.

Rendered, screenshot opened:

- https://www.swpc.noaa.gov/communities/space-weather-enthusiasts-dashboard
- https://water.noaa.gov/gauges/sacc1
- https://www.caiso.com/todays-outlook
- https://www.ercot.com/gridmktinfo/dashboards/supplyanddemand
- https://grid.iamkate.com/
- https://www.isa.org/web/acom/article/the-high-performance-hmi
- https://docs.inductiveautomation.com/docs/7.9/appendix/components/display/moving-analog-indicator
- https://docs.inductiveautomation.com/docs/8.1/ignition-modules/vision/common-tasks-in-vision/high-performance-hmitechniques
- https://earthquake.usgs.gov/earthquakes/eventpage/us6000jllz/pager
- https://earthquake.usgs.gov/data/oaf/background.php
- https://earthquake.usgs.gov/data/oaf/schedule.php
- https://sre.google/workbook/alerting-on-slos/
- https://www.chemengonline.com/alarm-management-numbers/
- https://check-for-flooding.service.gov.uk/station/7058
- https://status.cloud.google.com/
- https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/state-timeline/
- https://www.netzfrequenz.info/ (vertical arc gauge for grid frequency with a narrow normal band)
- https://eyes.nasa.gov/dsn/dsn.html (splash screen only)
- https://aviationweather.gov/

Rendered, page text read or skimmed only:

- https://earthquake.usgs.gov/data/pager/background.php
- https://earthquake.usgs.gov/data/oaf/overview.php
- https://earthquake.usgs.gov/earthquakes/eventpage/us6000jllz/oaf/commentary (no forecast product)
- https://sre.google/sre-book/monitoring-distributed-systems/
- https://sre.google/sre-book/managing-incidents/
- https://docs.yamcs.org/yamcs-http-api/processing/subscribe-parameters/
- https://docs.yamcs.org/yamcs-server-manual/mdb/
- https://yamcs.org/
- https://nasa.github.io/openmct/
- https://github.com/nasa/openmct/blob/master/API.md
- https://github.com/nasa/openmct/pull/7592
- https://pmc.ncbi.nlm.nih.gov/articles/PMC9923540
- https://pmc.ncbi.nlm.nih.gov/articles/PMC9296697/ (unrelated article, not used)
- https://www.rcp.ac.uk/improving-care/resources/national-early-warning-score-news-2/
- https://www.fly.faa.gov/aadc/ (controls only)
- https://www.fly.faa.gov/ and https://www.fly.faa.gov/Products/AADC/aadc.html
- https://www.swpc.noaa.gov/noaa-scales-explanation
- https://www.swpc.noaa.gov/products/goes-x-ray-flux
- https://www.weather.gov/aprfc/terminology
- https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/status-history/
- https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/
- https://docs.datadoghq.com/monitors/status/status_page/
- https://response.pagerduty.com/before/different_roles/
- https://response.pagerduty.com/during/during_an_incident/
- https://www.ihi.org/resources/tools/sbar-tool-situation-background-assessment-recommendation
- https://training.fema.gov/emiweb/is/icsresource/icsforms/
- https://kp.gfz.de/en/
- https://www.gdacs.org/
- https://www.emsc-csem.org/
- https://observablehq.com/@d3/streamgraph

PDF, text only:

- https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf (pages 28 to 35 also viewed as images; the charts were read from extracted text)
- https://www.england.nhs.uk/wp-content/uploads/2019/12/Resources_to_support_the_adoption_of_NEWSFINAL.pdf (no worked case)

Failed:

- 403 or bot check: https://www.nhc.noaa.gov/aboutcone.shtml, https://www.nhc.noaa.gov/aboutcone.php, https://www.ahrq.gov/teamstepps-program/curriculum/communication/tools/ipass.html, https://aspm.faa.gov/aspmhelp/index/Airport_Arrival_Demand_Chart__AADC_.html, https://blog.isa.org/the-high-performance-hmi, https://control.com/technical-articles/going-gray/, https://tfl.gov.uk/tube-dms/status/, https://cran.r-universe.dev/obr/doc/forecast-revisions.html, https://product-help.schneider-electric.com/EcoStruxure/Power-Monitoring-Expert-2023/content/6_operating/webapps/diagrams/stale_data_error_indicators.htm
- 404: https://docs.yamcs.org/yamcs-web/, https://docs.yamcs.org/yamcs-web/telemetry/, https://docs.yamcs.org/yamcs-server-manual/mdb/alarms/, https://www.weather.gov/safety/flood-gauge, https://www.weather.gov/mob/gauge_terminology, https://water.noaa.gov/about/hydrographs, https://www.opentraintimes.com/maps/signalling, https://www.eurocontrol.int/dashboard/daily-traffic-variation, https://www.nasa.gov/missions/artemis/artemis-2/artemis-ii-mission-timeline/, https://ds.iris.edu/app/station_monitor/, https://www.england.nhs.uk/ourwork/clinical-policy/sepsis/nationalearlywarningscore/, https://www.england.nhs.uk/wp-content/uploads/2019/12/patient-safety-alert-news2.pdf, https://www.ipassinstitute.com/i-pass-mnemonic
- Network error or timeout: https://www.safetyandquality.gov.au/our-work/recognising-and-responding-deterioration, https://psnet.ahrq.gov/primer/handoffs-and-signouts, https://www.realtimetrains.co.uk/search/detailed/gb-nr:YRK, https://cdm.fly.faa.gov/?page_id=22, https://d1-live.emerson.com/documents/automation/article-alarm-management-by-numbers-deltav-en-38292.pdf
- Not taken because it was a file download: the FEMA ICS 201 form PDF
