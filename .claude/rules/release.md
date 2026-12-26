# Release

1. `npm run check`, `npm test` and the hook tests pass (commands in [CLAUDE.md](../../CLAUDE.md)). Then `node scripts/qa-pieces.mjs --changed v<last version> --release` passes. It runs what changed since that tag, or since the last full or release run, plus the pages that use those files, keeps the earlier result for every other page, and writes `plugin/gallery/qa-summary.json`; commit that file. It needs `review/qa-pieces.json` from a full or release run, which is gitignored: on a fresh clone, or with a report from before the harness recorded file hashes, it stops and asks for a full run. Do a full `node scripts/qa-pieces.mjs` run instead after a change to the harness (`scripts/qa-*.mjs`, or the Playwright or axe version), which the scope does not see.
2. `node scripts/atlas-data.mjs`, and commit `manifest.json` and `atlas.json` if they changed.
3. Bump `version` in `plugin/.claude-plugin/plugin.json`: patch for fixes, minor for new pieces or themes, major when a token, class or file a user copied changes. Without a bump, installed copies don't update.
4. Add an entry to `CHANGELOG.md` at the repo root.
5. `claude plugin validate .`
6. Pull request. The maintainer merges it.
7. The push to `main` runs `.github/workflows/pages.yml`, which publishes `plugin/` as the site root. The repo's Pages source must be set to GitHub Actions.
8. Tag the merged commit on `main` as `v<version>` and push the tag (`git tag v<version> && git push origin v<version>`). The next release scopes its QA from that tag.
9. The Claude artifact of the gallery: rebuild with `node plugin/scripts/bundle-gallery.mjs <out.html>` (outside the repo). The maintainer updates the artifact from that file.
