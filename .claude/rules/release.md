# Release

1. `npm run check`, `npm test` and the hook tests pass (commands in [CLAUDE.md](../../CLAUDE.md)). A full `node scripts/qa-pieces.mjs` run refreshes `plugin/gallery/qa-summary.json`.
2. `node scripts/atlas-data.mjs`, and commit `manifest.json` and `atlas.json` if they changed.
3. Bump `version` in `plugin/.claude-plugin/plugin.json`: patch for fixes, minor for new pieces or themes, major when a token, class or file a user copied changes. Without a bump, installed copies don't update.
4. Add an entry to `CHANGELOG.md` at the repo root.
5. `claude plugin validate .`
6. Pull request. The maintainer merges it.
7. A push to `main` runs `.github/workflows/pages.yml`, which publishes `plugin/` as the site root. The repo's Pages source must be set to GitHub Actions.
8. The Claude artifact of the gallery: rebuild with `node plugin/scripts/bundle-gallery.mjs <out.html>` (outside the repo). The maintainer updates the artifact from that file.
