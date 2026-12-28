# Adding a data piece

`.claude/rules/pieces.md` and `testing.md` hold the general contract. This is what data pieces need on top.

## Earn the place

- Start from a question in `research/figures-plan.md` marked as left out, or from one that a real page could not answer. A chart type is not a reason.
- Open the nearest existing pieces and read their code before claiming a gap. Run the new data through them: `flow-bands` turned out to catch the faults a proposed participant-flow piece was for.
- The piece needs one mark or interaction that comes from the structure of its data, and that makes the answer quicker to see. The twelve pieces of 2026-12-27 began as a list of textbook charts until a reviewer said so.
- Kit: `evidence` works out a finding from raw data and can refuse. `dataviz` holds compact and monitoring charts. `evidence` loads `viz-core.js` from `dataviz/assets/`; don't copy it.

## Fix the method before drawing

Write down, and have someone with a statistics brief challenge: the estimator, the quantile type, the tie rule, the smallest n, what null does, which inputs are refused, and the sentences the piece may and may not print. In the first round this caught:

- a published ranking rule that gives different ranks to results whose intervals overlap;
- a target formula that has no answer when the target is zero;
- limits that flag most units once the counts are large, because of overdispersion.

## Test against numbers someone else published

- Find a page with both the inputs and the results, and put its URL in the test name. Recompute it by script before relying on it: of the examples collected in the first round, several were rounded, truncated or had a slip on the page.
- Where print and arithmetic differ, find out why and allow exactly that difference. Never widen a tolerance to pass.
- With no published example, compare with an independent implementation and say so in the test name. A test that repeats the algorithm proves nothing.
- Test the boundary cases by hand: the rule one short of firing, an event and a censoring at the same time, a value exactly on a limit, a residual just over the tolerance.

- Test the drawing, not only the numbers. Read positions off the rendered marks and compare them with the axis ticks' own positions. Then break the drawing and watch the test fail: bars at half length and lines drawn upside down once passed every test.
- Compare floats on a boundary with a tolerance decided in one place: 12.4 - 12.1 is not 0.3.
- Test calendar arithmetic across 29 February, month ends and midnight.

## Shared parts

- `v.places(size)` gives the decimals that keep the smallest quantity that matters from printing as 0.

- `v.frame` for numeric or log axes, `v.finding` for the printed answer, `v.headline` for a page's top line. A change to `viz-core.js` has one owner at a time.
- `fig.finding` is the contract that dashboards read. Stale or insufficient data is always `cannot-tell`.

## Research and review

- Researchers mark what they looked at and what they only read. The form of a figure cannot be taken from extracted text.
- An agent that did none of the research checks the claims behind the chosen pieces. In the first round 12 of 81 table rows needed correcting.
- If a site refuses automated access, list it as failed and use another source.
