# Testing

- [ ] Tests first for logic and bugs. Watch the test fail for the expected reason.
- [ ] A failing test means fix the code, not the test.
- [ ] Piece tests sit beside the piece; run with `node --test <file>`.
- [ ] The browser harness passes at the right tier: `--quick --piece <names>` while working, `--changed` before handing back, `--failed` to close out a full run's failures, and a full run (all themes at 1440, 1280, 1180, 1024 and 390, plus reduced motion and forced colors, about 33 minutes) only before a release or after a foundations change. Never run full twice in a row.
- [ ] `node scripts/check.mjs --quick` passes.
- [ ] Every harness exclusion (`data-qa-overlap`, `data-qa-clip`, `data-qa-overflow`) is as narrow as possible and has a comment saying why.
- [ ] Showcase pages are also checked at 1024, 1180 and 1280 wide and 720 and 800 tall ([showcase-pages.md](showcase-pages.md)).
- [ ] The reviewer did not write the code, gets no account of what the author believes, and edits nothing.
- [ ] A finding needs a repro that was run. Without one it is listed as suspected.
- [ ] The fixer reproduces each finding, writes a failing test, then fixes. A suggested fix that breaks an existing test gets redesigned.

The harness does not see text drawn by `::before`/`::after`, or vertical `writing-mode`. Passing it says nothing about taste.
