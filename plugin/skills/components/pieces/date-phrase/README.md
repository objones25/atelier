# Date phrase

"3 days ago" in place of a date, with the exact date on focus or hover. Use it in feeds and logs where age matters more than the day. Keep the plain date where people quote or compare it: invoices, contracts, release notes.

## Use

Copy `date-phrase.css` and `date-phrase.js`. The page needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="date-phrase.css">
<p>Merged <date-phrase><time datetime="2026-12-22T09:14:00Z">22 December 2026</time></date-phrase></p>
<script src="date-phrase.js"></script>
```

## Knobs

- `datetime`: an ISO date and time with a zone, or a bare date, which counts as a calendar day where the reader is.
- Language follows the nearest `lang` attribute.
- `--date-phrase-underline`, `--date-phrase-tip-bg`, `--date-phrase-tip-ink`.
- `datePhrase.phrase(datetime, now_ms, locale)` returns the string.
- Do not put it inside a link or button: it is focusable itself.

## Accessibility and motion

The `<time>` is a tab stop described by its tooltip, so the exact date is read with the phrase. The tooltip can be hovered and Escape closes it. There is no live region: a ticking date is never announced. One timer serves the whole page, stops while the tab is hidden and catches up when it returns; dates over an hour old refresh every 15 minutes. Without script the authored date shows. Nothing animates.

## Versions

Single version.

## Source

[MDN, Intl.RelativeTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat).
