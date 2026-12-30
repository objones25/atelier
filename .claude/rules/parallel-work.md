# Parallel work

Several sessions often work on this repo at once, and each dispatches its own agents.

- Work in your own worktree on a branch from `origin/main`. Treat every other checkout as read-only.
- Merge conflicts on a pull request are resolved by the session that owns the branch, in its worktree. Check whether it is already doing so before you touch anything, and tell the owner not to use GitHub's web editor meanwhile: a second fix on the same branch makes that session's push fail.
