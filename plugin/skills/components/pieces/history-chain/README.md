# History chain

Who held something, from when to when, and how it passed on, as a ruled list. Gaps in the record are rows of their own that say so. Use it for provenance, service ownership, dataset lineage or custody during an incident. It is not an activity feed; for releases use `changelog`.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/history-chain/history-chain.css`. No script. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="history-chain.css">
<ol class="history-chain">
  <li><span class="history-chain__when"><time datetime="1901">1901</time>–<time datetime="1919">1919</time></span><span class="history-chain__who">Parish of St Brannoc</span><span class="history-chain__how">Given when the ferry stopped running</span></li>
  <li class="history-chain__gap">No record 1919–1946</li>
  <li><span class="history-chain__when">by <time datetime="1946">1946</time></span><span class="history-chain__who"><s>was J. Orr</s> Margaret Orr</span><span class="history-chain__how">Name corrected from her will</span></li>
</ol>
```

- Write gaps out with their dates. The list does not work them out.
- "by 1946" says the start is only the latest it can have been.
- For a corrected entry keep the old value in `<s>` and put "was" in the text: screen readers mostly do not announce strikethrough.

## Knobs

- `--history-chain-when` (9rem): width of the date column.

## Accessibility and motion

An ordered list; each row reads date, holder, how. A gap is text, with dashed rules as a second sign. The columns stack when the list is narrower than 34rem. Nothing animates.

## Source

The provenance list on a [Getty object page](https://www.getty.edu/art/collection/object/103RKV).
