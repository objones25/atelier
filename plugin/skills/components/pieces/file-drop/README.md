# File drop

A drop zone that is also a real file input, with progress, cancel and retry per file, and a refusal that says why. Use for any upload. It does not split large files or resume them.

## Use

Copy `file-drop.css` and `file-drop.js`. You supply `upload`.

```html
<link rel="stylesheet" href="file-drop.css">
<div id="files"></div>
<script src="file-drop.js"></script>
<script>
  fileDrop(document.getElementById('files'), {
    label: 'Add readings', accept: '.csv', max_bytes: 5e6,
    async upload(file, { signal }) {
      const res = await fetch('/upload', { method: 'PUT', body: file, signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]) });
      if (!res.ok) throw new Error(`the server answered ${res.status}`);
    },
  });
</script>
```

## Knobs

- Options: `label`, `upload(file, { signal, progress(fraction) })`, `accept`, `max_bytes`, `parallel` (3).
- `progress` needs a transport that reports it, such as `XMLHttpRequest`'s `upload.onprogress`; `fetch` does not, so the bar stays at 0% until done.
- `add(files)`, `destroy()` (aborts what is running). The list holds 100 files.
- The type and size checks are a courtesy. Check both again on the server, and never trust the file name.

## Accessibility and motion

The zone is the label of a native file input, so Tab, Enter and Space open the chooser. Each file has a labelled `<progress>` and one button named for its file: Cancel, Retry or Remove. Results and refusals are announced; progress ticks are not. Refused and failed rows have a heavier border and say so in words. No animation.

## Source

[File drag and drop](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API/File_drag_and_drop), [`<input type="file">`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file).
