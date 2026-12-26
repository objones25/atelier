# Code block

Code with a filename header, a copy button that confirms in place, and language tabs that stay in step across the page. Use for install commands, API examples and config files in docs. It does not highlight syntax by itself and is not an editor; for two versions of a file use `diff-view`.

## Use

Copy `code-block.css` and `code-block.js`.

```html
<link rel="stylesheet" href="code-block.css">
<code-block filename="Install" tabs-key="os">
<pre data-lang="macOS" data-prompt="$"><code>$ brew install gaugelog
<samp>Installed gaugelog</samp></code></pre>
<pre data-lang="Linux" data-prompt="$"><code>$ sudo apt install gaugelog</code></pre>
</code-block>
<script src="code-block.js"></script>
```

- `data-prompt` names the shell prompt (`$`, `>`, `PS>`). A prompt followed by a space at the start of a line is dimmed and left out of the copy and of a hand selection. Without the attribute nothing is stripped.
- Wrap command output in `<samp>`. It is shown and never copied. Lines that are not in `<samp>` are all copied, prompt or not, so unmarked output goes to the clipboard.
- A `<` or `&` in the code must be written `&lt;` and `&amp;`, as in any HTML.

## Knobs

- Attributes: `filename`, `tabs-key` (blocks with the same key switch together and remember the choice in `localStorage`; without it a block is on its own). A block that lacks the chosen language keeps its current one.
- CSS: `--code-block-bg`, `--code-block-gutter` (prompt colour).
- Syntax colour is opt-in: you or a build step wrap tokens in `code-block__k` (keyword), `__s` (string), `__n` (number) or `__c` (comment). Colours: `--code-block-keyword`, `--code-block-string`, `--code-block-number`, `--code-block-comment`.
- `codeBlock.copyText(pre, prompt)` returns what the button copies.

## Accessibility and motion

The block is a group named by its filename. Tabs follow the ARIA tabs pattern: one tab stop, Left, Right, Home and End switch at once. Each code panel is focusable so long lines can be scrolled from the keyboard. A copy is announced; if the clipboard is unavailable (plain http, or permission refused) the code is selected and a visible line says to press Ctrl+C or ⌘C. Switching tabs keeps the block you used at the same place on screen. Nothing animates.

## Source

The command block on [Stripe's testing page](https://docs.stripe.com/testing) and the copy button on [benji.org](https://www.benji.org/liveline).
