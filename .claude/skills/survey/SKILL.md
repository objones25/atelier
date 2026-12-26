---
name: survey
description: Send several researchers across many sites in parallel.
argument-hint: "<topic>"
disable-model-invocation: true
---

Survey: $ARGUMENTS

1. Split the topic into 3 to 5 territories that don't overlap. Skip what `research/` already covers.
2. Dispatch one `site-researcher` agent per territory, all in one message. Give each its territory, its output file name and the others' territories.
3. When all finish, check that each file exists and cites opened URLs.
4. Reply with the top 10 proposals across the files, duplicates merged, and the sites that failed. Build nothing.
