# clauses

Numbered, nested, individually linkable clauses for terms, policies and specs: 4, 4(2), 4(2)(a), 4(2)(a)(i). Use it where people cite a single line. For ordinary numbered steps a plain `ol` is enough.

## Use
Copy `clauses.js` and `clauses.css`. Write nested ordered lists, class `clauses` on the outer one, and give every item an `id` by hand: the id is the permanent link, the number is only its place today.

```html
<link rel="stylesheet" href="clauses.css">
<ol class="clauses" start="4">
  <li id="retention">We keep data as follows.
    <ol>
      <li id="retention-logs">Logs for 30 days.</li>
      <li id="retention-files">Files until the account is closed.</li>
    </ol>
  </li>
</ol>
<script src="clauses.js"></script>
<script>clauses();</script>
```

`clauses(root = document)` returns `{ destroy() }`. `start` on a list and `value` on an item work as in any ordered list. A missing or repeated id, a number below 1 or a fifth level throws before anything changes. Cross-references typed into the text ("see clause 4(2)") are not updated.

## Knobs
`--clauses-indent` (2.75rem: the number's margin), `--clauses-number` (accent mixed toward ink).

## Accessibility and motion
The margin shows the last part, "(a)"; the link is named in full, "Clause 4(2)(a)". The numbers are real text, so they copy with the clause. The lists stay lists to screen readers. Copy-link buttons sit in a right-hand gutter, are in the tab order and appear on hover or focus, always on touch screens, and not in print. A copy is announced; if the browser refuses the clipboard, the page says so in words. The linked clause is outlined. Without script the lists keep their native markers. Nothing animates.

## Source
Numbered provisions on [legislation.gov.uk](https://www.legislation.gov.uk/ukpga/2010/15/section/4).
