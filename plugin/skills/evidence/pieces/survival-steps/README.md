# Survival steps

How long until something happens, when some cases have not had it yet: time to failure, to churn, to a first reply, to relapse. It computes the Kaplan-Meier estimate for one to four groups, drops a 50% rule to each group's median (or says "not reached"), and puts the numbers at risk, censored and with the event under the axis. Do not use it when every case has finished (a histogram or `strip-chart` shows more), or to claim that two groups differ: it runs no test.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/dataviz/assets/viz-core.js` and `viz-core.css`, `survival-steps.js` and `survival-steps.css`. The page needs the foundations `tokens.css` and a theme (or those variables mapped to its own), and must be UTF-8.

```html
<link rel="stylesheet" href="viz-core.css">
<link rel="stylesheet" href="survival-steps.css">
<div id="slot"></div>
<script src="viz-core.js"></script>
<script src="survival-steps.js"></script>
<script>
// [time, happened]; false means censored: still waiting, or left before it happened
const rows = Array.from({ length: 30 }, (_, i) => [3 + i * 2, i % 4 !== 0]);
document.getElementById('slot').append(atelierViz.survivalSteps([{ name: 'Pumps', rows }], { unit: 'days', title: 'Time to first leak' }));
</script>
```

Signature: `atelierViz.survivalSteps(groups, options) -> HTMLElement`.

`groups`: 1 to 4 of `{ name, rows, interval? }`. `rows` is 1 to 5000 of `[time, happened]`, time 0 or more, `happened` `true` or `false`. A bad row is refused with the group and row number. `interval` is `{ method: '95% CI, log-log', points: [[t, lo, hi]] }` on the survival scale; the piece does not compute intervals and refuses one without a method.

Options:

- `unit`: written after times.
- `event` and `still`: everyday words for what happened and for not yet, e.g. `{ event: 'cancelled', still: 'still subscribed' }`. Write `event` as it reads after "had" and after "7 of 12". With `event` set, every label uses these words: "an estimated half had cancelled by 4 months (7 of 12 seen to have cancelled; follow-up of 5 ended first)", "Estimated share still subscribed", "Followed to this time" for at risk, "Follow-up ended" for censored. Shares are always called estimates, because with early leavers the count seen can be far from half. `still` defaults to "not cancelled" and is refused without `event`. With neither, the labels are the statistical ones (median, at risk, censored, events).
- A time of exactly 1 takes the singular of `second`, `minute`, `hour`, `day`, `week`, `month`, `quarter`, `year`, `cycle` or `mile` ("1 month"); any other unit is written as given.
- `title`, `height` (plot px, default 280).
- `direction`: `'survival'` (default) or `'incidence'`, which draws 1 − Kaplan-Meier and labels it so.
- `thinBelow` (default 10): the curve is drawn thinner, in the same colour, after the time when fewer than this many are still at risk, and a group that starts with fewer (never under 2) gets "cannot tell" and no median. The default comes from arithmetic: once under ten are left, one event removes more than a tenth of the height the curve has left. It is a reading aid, not a standard. 0 turns the thinner tail off.

`atelierViz.kaplanMeier(rows)` is the calculation alone: `{ n, steps: [{t, atRisk, events, censored, s}], median, events, counts(t), at(t), thinFrom(k) }`.

Times keep enough decimals to tell different times apart. A share that would round to 100% or 0% without being it prints as ">99%" or "<1%".

Rules it follows: at a tied time, events are counted before censorings; the median is the first time the estimate is 0.5 or lower (allowing for floating-point error). The table's counts at time t are those still at risk at t, and those censored or with the event before t, so the three add up to the group.

## What it does not cover

- **Competing events.** If another outcome removes a case for good (death before relapse, a part scrapped before it can fail), 1 − Kaplan-Meier overstates the share who will have the event, and censoring the other outcome does not fix it. Use a cumulative incidence estimator elsewhere.
- Tests between groups, hazard ratios, confidence intervals, delayed entry and interval censoring.
- Censoring is assumed to be unrelated to the outcome. The figure cannot check that.

## Knobs

CSS: `--survival-steps-1` to `--survival-steps-4`, the group colours. Groups also differ by dash.

## Accessibility and motion

The finding states each median, or halfway point, in words. One tab stop: the plot is a slider over the observed times, reading each group's value and number at risk. The "Data" table holds every time with its counts. Nothing animates.

## Source

The published examples the tests reproduce: [Goel et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC3059453/) (two of its printed values are truncated) and [GraphPad](https://graphpad.com/guides/prism/latest/statistics/stat_kaplan-meier_mathematics.htm). The extended table under the axis follows [Morris et al., KMunicate](https://pmc.ncbi.nlm.nih.gov/articles/PMC6773317/).
