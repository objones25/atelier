---
name: qa
description: Run checks, tests and the browser harness at the cheapest tier that answers the question.
argument-hint: "[quick|changed|failed|full] [pieces]"
disable-model-invocation: true
context: fork
agent: qa-runner
---

Run QA: $ARGUMENTS

Pick the tier from the arguments. With no tier named, use `changed`, or `quick` with the named pieces. A full run takes about 33 minutes, so never use it to re-check a fix.

| Tier | Command | Use it |
|---|---|---|
| quick | `node scripts/qa-pieces.mjs --quick --piece <names>` | while building or fixing; 4 themes at 1440 and 390, seconds |
| changed | `node scripts/qa-pieces.mjs --changed [ref]` | before handing work back: every page and theme the changed files can reach, all widths |
| failed | `node scripts/qa-pieces.mjs --failed` | after fixing failures from the last full run: re-runs only those cells and merges into the report and the shipped summary |
| full | `node scripts/qa-pieces.mjs` | only before a release, or after changing tokens, base.css or demo-chrome.js |

Never run full twice in a row. After a full run fails, fix, check with `quick`, then close with `failed`.
