---
name: extract
description: Extract a measured spec from one live page.
argument-hint: "<url> <kind>"
disable-model-invocation: true
context: fork
agent: pattern-extractor
---

Extract a spec. URL: $0. Kind: $1 (template, design-system, artifact, style, animation, slider, form, type or color). If either is missing, say so and stop.

Follow `.claude/rules/research.md` and write `research/extract-<name>.md`.
