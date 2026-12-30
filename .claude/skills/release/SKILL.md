---
name: release
description: Validate, bump the plugin version and write the changelog.
argument-hint: "[patch|minor|major]"
disable-model-invocation: true
context: fork
agent: integrator
---

Prepare a release, bump level: $ARGUMENTS (if empty, choose it from the rule in `.claude/rules/release.md`).

Do steps 1 to 5 of `.claude/rules/release.md`. Stop at the first failure and report it. Don't commit, push or merge; report the diff summary and the steps left for the maintainer.
