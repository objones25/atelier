---
name: review
description: Independent read-only code review with proven findings.
argument-hint: "<pieces or paths>"
disable-model-invocation: true
context: fork
agent: code-reviewer
---

Review: $ARGUMENTS

If nothing is named, review the changes against `main` (`git diff main`, plus untracked files). Edit nothing. Prove every finding.
