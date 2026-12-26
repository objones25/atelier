## Show the library

When the user wants to see the designs, show them running. The plugin's folder is CLAUDE_PLUGIN_ROOT; SKILL.md gives its path.

**Local server**, to look and iterate on this machine:

```bash
node "<plugin>/scripts/serve.mjs"                        # the whole gallery, opens the browser
node "<plugin>/scripts/serve.mjs" --piece split-flap     # one demo; an unknown name lists them all
node "<plugin>/scripts/serve.mjs" --theme riso           # start in a theme
node "<plugin>/scripts/serve.mjs" --no-open              # only print the URL
```

Start it in the background, give the user the printed `http://127.0.0.1:<port>/...` URL, and stop it when they are done. It serves only the plugin folder and only to this machine. The gallery header links to the atlas, a map of which pieces depend on which and what each token reaches.

**Claude artifact**, to share or to view inside Claude:

```bash
node "<plugin>/scripts/bundle-gallery.mjs" <scratch>/atelier-library.html
```

1. Call the `claude-artifacts` `guide` tool first (topics `pages` and `design`).
2. Publish that one file as a new private artifact titled "Atelier library" with `publish_files` (`as: index.html`), or `publish_version` when files cannot be attached.
3. Give the user the link. Only they can change who sees it.

The bundle is one page with every demo inside. Fonts come from Google Fonts; offline, each theme falls back to system fonts. `bundle-gallery.mjs --manifest` instead prints `publish_files` batches (256 files each) that publish the plugin folder as separate files; that mode has not been tried on a published artifact, so prefer the bundle.
