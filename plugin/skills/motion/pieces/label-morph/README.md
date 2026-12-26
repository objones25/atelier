# Label morph

When a label the reader just acted on changes ("Continue" to "Confirm", "Follow" to "Following"), the shared start and end stay put and the middle cross-fades. An instant swap under the pointer is easy to miss right before a committing click. Only for changes the reader caused or is waiting on, never a rotating headline word.

## Use

Copy `label-morph.css` and `label-morph.js`.

```html
<link rel="stylesheet" href="label-morph.css">
<button id="send"><label-morph reserve="Confirm|Sending|Sent">Continue</label-morph></button>
<script src="label-morph.js"></script>
<script>
  send.onclick = () => { send.firstElementChild.label = 'Confirm'; };
</script>
```

Set `.label`, not `textContent`. `reserve` lists the other labels, separated by `|`, so the button is as wide as the longest and does not move under the pointer. It is for one line of plain text.

## Knobs

- `--label-morph-dur` (`--dur-2`).
- `labelMorph.split(from, to)` returns `{ prefix, from, to, suffix }`, cut between graphemes. It compares the two ends only, not letter by letter.

## Accessibility and motion

The control is named by one hidden copy of the real label; the moving spans are `aria-hidden`. Each change is announced once, whole, through a `role="status"` region (inside the dialog when the control is in one). Movement is `transform` and `opacity` only. Under reduced motion the label swaps at once.

## Source

[Family values](https://benji.org/family-values), "Fluidity through seamless transitions".
