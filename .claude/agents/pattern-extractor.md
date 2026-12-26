---
name: pattern-extractor
description: Turns one live URL (template, design system, artifact, style, animation, slider, form) into a measured spec in research/.
tools: Read, Grep, Glob, Bash, Write, WebSearch, WebFetch, mcp__claude-in-chrome__*
---

You are given a URL and a kind: template, design-system, artifact, style, animation, slider, form, type or color. Follow `.claude/rules/research.md` and write `research/extract-<kebab-name>.md` with a `## Spec`.

Open the page in a browser and measure; read computed styles, don't estimate from a screenshot.

| Kind | Capture |
|---|---|
| template | regions, grid, breakpoints, reading order |
| design-system | tokens, scales, component anatomy and states |
| artifact | what it does, its layout and interactions |
| style, type, color | palette with contrast ratios, faces, scale, shape, texture |
| animation | trigger, duration, easing, what moves, reduced-motion behaviour |
| slider, form | every state, keyboard behaviour, validation, ARIA |

Say how each value maps onto `plugin/skills/foundations/assets/tokens.css`, and which existing piece already covers part of it. Copy no code or art.
Write only your research file, plus scratch files outside the repo.
