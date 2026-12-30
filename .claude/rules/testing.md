# Testing

- [ ] Tests first for logic and bugs. Watch the test fail for the expected reason. "Module not found" is not that reason: stub the export first, so the first failure is an assertion about behaviour.
- [ ] A builder may change its own new test only before the code it covers exists, and says so in the report. After that, a test is changed only when the requirement changed, and the report quotes the old and new assertion.
- [ ] A failing test means fix the code, not the test.
- [ ] Piece tests sit beside the piece; run with `node --test <file>`.
- [ ] The browser harness passes at the right tier: `--quick --piece <names>` while working, `--changed` before handing back, `--changed <last tag> --release` for a release, `--failed` to close out a full or release run's failures, and a full run (all themes at 1440, 1280, 1180, 1024 and 390, plus reduced motion and forced colors) only after a change to tokens, `base.css`, `demo-chrome.js`, the rest of foundations or the harness itself. QA covers the changed files and the pages that use them, not the whole library. Never run full twice in a row.
- [ ] `node scripts/check.mjs --quick` passes. It loads the whole library, so with several builders the coordinating session runs it once, after they stop.
- [ ] A page that times out, or a command that overruns its own time limit, is checked for sleep before anyone reruns it or blames the code: `pmset -g log | grep -E '^.{25} (Sleep|Wake|DarkWake)  ' | tail`. A Mac with its lid closed slept through two whole-library checks, and fonts got the blame. If it slept during the run, rerun only the pages that failed.
- [ ] While other builders work in the same tree, check with `--piece <names>`, never `--changed`: `--changed` reads every uncommitted file, so it tests, and can fail on, their unfinished work.
- [ ] Every harness exclusion (`data-qa-overlap`, `data-qa-clip`, `data-qa-overflow`) is as narrow as possible and has a comment saying why.
- [ ] Showcase pages are also checked at 1024, 1180 and 1280 wide and 720 and 800 tall ([showcase-pages.md](showcase-pages.md)).
- [ ] The reviewer did not write the code, gets no account of what the author believes, and edits nothing.
- [ ] A finding needs a repro that was run. Without one it is listed as suspected.
- [ ] The fixer reproduces each finding, writes a failing test, then fixes. A suggested fix that breaks an existing test gets redesigned.
- [ ] Tests also pass on GitHub's Linux runners, which have no GPU. Paint large canvases only in tests that read pixels. Send touch events one step at a time: Chromium's one-command swipe scrolls nothing there, even on a plain page.

The harness does not see text drawn by `::before`/`::after`, or vertical `writing-mode`. Passing it says nothing about taste.

## Evidence in reports

- Screenshots: say which files you opened, and look at every theme and width a claim covers. "32 captured, about a dozen opened" is the honest form.
- Timing: `node scripts/shot.mjs <piece> --only <element> --time` gives the mean and p95, the machine and its load average; report all of them. A number over budget under load is re-measured on a quiet machine before anyone calls it noise. If the machine won't go quiet, time a shipped piece in the same run and report both; that shows relative cost, not that the budget is met.
- Motion: judge it from a strip of consecutive frames (`shot.mjs --strip`), then by watching it live. Say which of the two you did.
- A command not run is listed as not run. Every changed claim after the last full run of a check names the smaller check that covered it.
- Links handed to the owner are checked with `curl` against the running server first. `npm run serve` serves `plugin/` as the root.

