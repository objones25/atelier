# Sources for the figure rules

Each line was opened and confirmed by a fact-checker on 2026-12-27; the full table, with corrections, is `research/figures-factcheck.md`. Rules in SKILL.md that have no line here are this project's judgement, from a statistician's and an operator's review of the plan.

## Change and limits

- Control limits come from the mean moving range (mean +/- 3 x MR / 1.128), not the spread of the whole series: [NIST](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm).
- Limits stay frozen unless there is a stated reason to recompute them, and specification limits are a different thing: [NIST](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm).
- More run rules mean more false alarms. Under about 20 points, limits are provisional: [Mohammed et al.](https://elft.nhs.uk/sites/default/files/import-news/Mohammed-et-al-2008-Plotting-basic-control-charts.pdf).
- Season bands are the middle 50% and 80% of named reference years, and a record is not named until the year ends: [NSIDC](https://nsidc.org/sea-ice-today/sea-ice-tools/charctic-interactive-sea-ice-graph).

## Comparing units

- Exact binomial limits, a benchmark pooled over cases, a check for overdispersion, 95% and 99% limits: [funnel plot guidelines](https://pmc.ncbi.nlm.nih.gov/articles/PMC6193208/). The 3-sigma (99.8%) level is used for [hospitals](https://pmc.ncbi.nlm.nih.gov/articles/PMC1555633/).

## Time to an event, and cohorts

- Joining survival estimates with sloping lines is incorrect: [PMC3059453](https://pmc.ncbi.nlm.nih.gov/articles/PMC3059453/).
- A table of at risk, censored and events was among the additions readers liked most; fading the lines was unpopular: [KMunicate](https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/).
- "On day N" and "on or after day N" are different measures: [Amplitude](https://amplitude.com/docs/analytics/charts/retention-analysis/retention-analysis-interpret). An average is weighted or simple, and says which: [PostHog](https://posthog.com/docs/product-analytics/retention).

## Totals, forecasts and targets

- A bridge has solid totals and floating steps: [Wikipedia](https://en.wikipedia.org/wiki/Waterfall_chart). A real one that leaves a rounding residual: [OBR](https://obr.uk/forecast-evaluation-report-june-2026/).
- Forecast error is outcome minus forecast, by years ahead: same OBR report. Actuals are solid up to now, forecasts dotted or dashed: [CAISO](https://www.caiso.com/todays-outlook).
- Compound required rate, and the bands it is scored in: [Eurostat](https://ec.europa.eu/eurostat/documents/d/sdi/eu-dg-assessment-approach-2026-06-03).

## Live readings

- Read a value against its normal range, keep bright colour for the abnormal, and code alarms by shape, colour and text: [ISA](https://www.isa.org/web/acom/article/the-high-performance-hmi).
- Whether a value arrived is separate from whether it is in limits; an expired value keeps its time: [Yamcs](https://docs.yamcs.org/yamcs-http-api/processing/subscribe-parameters/).
- Unlike signals share a time axis and keep their own scales: [SWPC](https://www.swpc.noaa.gov/communities/space-weather-enthusiasts-dashboard).
