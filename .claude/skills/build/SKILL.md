---
name: build
description: Build a new piece, tests first.
argument-hint: "<piece or research-file#proposal>"
disable-model-invocation: true
context: fork
agent: piece-builder
---

Build: $ARGUMENTS

Find the proposal in `research/`; if none matches, state the spec you are assuming in one paragraph before building. Follow `.claude/rules/pieces.md` and `.claude/rules/testing.md`. New folders only.
