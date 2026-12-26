# Cite box

Ready-made citations or credit lines in the formats the author chooses, each with a copy button. Use it on datasets, reports, benchmark results, docs versions and pictures that people will quote. It does not generate citations from metadata: the Library of Congress says its generated ones may be wrong, and the string on [the item checked](https://www.loc.gov/item/2017762891/) reads "1936. March." and repeats place names because it joins raw catalogue fields. Write each one and put the version or date in it.

## Use

Copy `cite-box.css` and `cite-box.js` from `${CLAUDE_SKILL_DIR}/pieces/cite-box/`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="cite-box.css">
<cite-box label="Cite this dataset">
  <p data-format="APA">Ardle Catchment Trust. (2026). <i>River Ardle stage readings</i> (Version 3) [Data set]. https://data.example.org/records/DS-0042/v3</p>
  <pre data-format="BibTeX">@misc{ardle_stage_v3,
  title = {River Ardle stage readings},
  version = {3}
}</pre>
</cite-box>
<script src="cite-box.js"></script>
```

A `<p>` is copied as it reads, with source line breaks collapsed. A `<pre>` keeps its lines. The copy is plain text, so italics are not carried into a word processor.

## Knobs

- `label`: group name. `--cite-box-bg`.
- `citeBox.text(entry)` returns what the button copies.

`code-block`'s `copyText` is not reused: it keeps source line breaks, which is right for code and wrong for a sentence.

## Accessibility and motion

Each button is named for its format ("Copy APA citation") and a copy is announced. If the clipboard is unavailable, the citation is selected and a visible line says to press Ctrl+C or ⌘C. Without script every format is shown under its name. A missing `data-format` or an empty citation throws. Nothing animates.

## Source

"Cite This Item" on the [Library of Congress](https://www.loc.gov/item/2017762891/) and [Wikipedia's cite page](https://en.wikipedia.org/w/index.php?title=Special:CiteThisPage&page=Catalogue_raisonn%C3%A9&id=1240000000&wpFormIdentifier=titleform), which points each citation at a fixed revision.
