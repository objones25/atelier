---
name: qa
description: Run checks, tests and the browser harness at the cheapest tier that answers the question.
argument-hint: "[quick|changed|release|failed|full] [pieces|tag]"
disable-model-invocation: true
context: fork
agent: qa-runner
---

Run QA: $ARGUMENTS

Pick the tier from the arguments. With no tier named, use `changed`, or `quick` with the named pieces. QA covers the changed files and the pages that use them, not the whole library. A full run loads every page about 90 times (over half an hour in software rendering), so never use it to re-check a fix.

| Tier | Command | Use it |
|---|---|---|
| quick | `node scripts/qa-pieces.mjs --quick --piece <names>` | while building or fixing; 4 themes at 1440 and 390, seconds |
| changed | `node scripts/qa-pieces.mjs --changed [ref]` | before handing work back: every page and theme the changed files can reach, including pages that use them, all widths |
| release | `node scripts/qa-pieces.mjs --changed v<last version> --release` | before a release: the changed scope, merged into the last full or release report and the shipped summary; stops if there is no such report |
| failed | `node scripts/qa-pieces.mjs --failed` | after fixing failures from the last full or release run: re-runs only those cells and merges |
| full | `node scripts/qa-pieces.mjs` | only after changing tokens, base.css, demo-chrome.js, the rest of foundations or the harness itself, or when the release tier finds no baseline |

Never run full twice in a row. After a full or release run fails, fix, check with `quick`, then close with `failed`.
