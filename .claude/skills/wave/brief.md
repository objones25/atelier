# Brief: <the wave, in one line>

A default: fill in the angle brackets and delete what doesn't apply. Your agent instructions say how to build and when to stop; this says what is particular to this wave.

- **Worktree:** `<path>`, on `<branch>`. Use absolute paths, because your shell may start in another checkout. Other checkouts belong to live sessions: run nothing there and change nothing.
- **Your piece, its research section and your scratch folder** are in your prompt.
- **Frozen files:** `<shared runtime or helpers>`. Load them and don't edit them. If you need a change, work round it in your piece and report the exact edit.
- **Shared code to call:** `<module, and what it does>`.
- **Settled choices:** `<names, data shape, theme or layout decisions the owner has made>`.
- **What decides whether each piece works:** `<per piece: the one thing the owner will judge first, and how it is likely to fail>`.
- **Browser runs:** one at a time, with `--jobs 2` on `qa-pieces.mjs`, because the other builders share this computer.
- No commits, branches or pushes.
