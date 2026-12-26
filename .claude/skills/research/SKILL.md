---
name: research
description: Research a design territory into research/.
argument-hint: "<territory>"
disable-model-invocation: true
context: fork
agent: site-researcher
---

Research this territory: $ARGUMENTS

Follow `.claude/rules/research.md`. Open at least 15 real pages and write `research/<topic>.md`. Report the path, your top 5 proposals and any failed pages.
