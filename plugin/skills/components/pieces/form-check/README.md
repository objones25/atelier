# Form check

Inline validation with timing people don't hate, plus an error summary. A field complains only after you change it and leave, clears as soon as it is fixed, and submit lists everything wrong with links. Use for any form over two fields.

## Use

Copy `form-check.css` and `form-check.js`. Each control needs the `form-check__control` class, a `name`, a `<label>` and a `form-check__field` wrapper.

```html
<link rel="stylesheet" href="form-check.css">
<form id="probe">
  <div class="form-check__field">
    <label class="form-check__label" for="name">Probe name</label>
    <input class="form-check__control" id="name" name="name" required data-msg-required="Name the probe">
  </div>
  <button class="form-check__submit" type="submit">Pair probe</button>
</form>
<script src="form-check.js"></script>
<script>
  formCheck(document.getElementById('probe'), {
    rules: { name: (v) => (v.includes(' ') ? 'No spaces' : '') },
    async onSubmit(data) { console.log(data.get('name')); },
  });
</script>
```

## Knobs

- CSS: `--form-check-tone` (`--bad`).
- `rules`: `{ name: (value, form) => message or '' }`, on top of native `required`, `type`, `pattern`, `min`.
- `data-msg-required`, `data-msg-type`, `data-msg-pattern` replace the browser's wording.
- `onSubmit(FormData)` may resolve to `{ name: message }` for errors only the server knows. If it throws, the summary says the form was not saved, entries stay, and the error goes to `reportError`.
- Repeat submits are ignored while one is running.
- A radio or checkbox group is one field: `<fieldset class="form-check__group" data-required data-msg-required="Pick a size">` with a `<legend>` and inputs sharing a `name`. It gets one error and one summary link, to its first input. Its rule gets the chosen value (radios) or an array of values (checkboxes).
- `summaryLabels: false` lists each field's message alone, for messages that already name the field.
- `errorTitle: true` prefixes `document.title` with "Error: " while the summary shows.
- The first argument may be any container inside a `<form>`, such as a `<section>` for one step. Its submit does not reach the container, so call `check()` yourself and pass a no-op `onSubmit`; rules receive the container, so read other fields through `container.closest('form')`.

## Accessibility and motion

Errors are tied to their control with `aria-describedby` and `aria-invalid`, and marked with a symbol and weight as well as colour. On a failed submit focus goes to the summary, whose links focus the field. The submit button is never disabled, so it keeps focus. Pressing it keeps focus in the current field until the click lands, so an appearing error can't move the button away. No animation.

## Source

[Client-side form validation](https://developer.mozilla.org/en-US/docs/Web/Learn_web_development/Extensions/Forms/Form_validation), [Constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation).
