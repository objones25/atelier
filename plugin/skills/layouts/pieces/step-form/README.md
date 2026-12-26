# Step form

One question per page, with a back link, a step count and a check-your-answers page at the end. Use it for applications and set-up flows that people do once, on any device. For a form someone fills daily, or two or three fields, use one page with `form-check`. Questions that depend on earlier answers are not handled.

## Use

Copy `step-form.css` and `step-form.js`, plus `form-check.{css,js}` and `answer-review.{css,js}` from the components kit.

```html
<link rel="stylesheet" href="form-check.css">
<link rel="stylesheet" href="answer-review.css">
<link rel="stylesheet" href="step-form.css">
<form class="step-form" id="apply" method="post" action="/apply">
  <section class="step-form__step" id="name-step">
    <h1 class="step-form__question"><label class="form-check__label" for="name">What is your full name?</label></h1>
    <div class="form-check__field"><input class="form-check__control" id="name" name="name" required data-msg-required="Enter your full name"></div>
  </section>
  <section class="step-form__step" id="check-step" data-review hidden>
    <h1 class="step-form__question">Check your answers</h1>
    <dl class="answer-review">
      <div class="answer-review__row" data-for="name"><dt>Name</dt><dd class="answer-review__value"></dd><dd><a class="answer-review__change" href="#name">Change<span class="answer-review__hidden"> name</span></a></dd></div>
    </dl>
  </section>
  <div class="step-form__send"><button class="form-check__submit" type="submit">Send application</button></div>
</form>
<script src="form-check.js"></script>
<script src="answer-review.js"></script>
<script src="step-form.js"></script>
<script>stepForm(document.getElementById('apply'));</script>
```

Listen for `submit` after calling `stepForm`. `event.defaultPrevented` is false only when every question is answered and the reader pressed send.

## Knobs

- `stepForm(form, { rules })`: `rules` is `{ fieldName: (value, form) => message or '' }`, as in `form-check`; a group's rule gets the chosen value (radios) or an array (checkboxes). Returns `{ destroy() }`.
- `--step-form-width` (38rem).

## Where answers live

In the form's own fields, and the step in the URL hash. Nothing is written to storage. With `method="get"`, answers in the query string are read back on load. With `method="post"` a reload empties the fields and returns to the first unanswered step; save on the server between steps if that matters. A link to a later step cannot skip an unanswered question. Do not use `get` for personal or secret data: the URL is kept in history and server logs.

## Accessibility and motion

Each question's heading is its field's label, and takes focus when the step changes. The document title reads "Step 2 of 5: ...", with "Error: " in front while there is a problem. Errors are `form-check`'s summary at the top of the step, focused, with links to the fields and the same words as beside them. Browser Back and Forward move between steps with answers intact. A "Change" link goes to its question, and Continue returns to the same link. Enter continues from a text field. Without script all questions show on one page with one send button and the browser's own validation. No motion.

A radio or checkbox group is one question: `<fieldset class="form-check__group" id="size" data-required data-msg-required="Pick a size">` with a `<legend>`, checked as in `form-check`. Its review row uses `data-for="size"`.

## Source

[GOV.UK Question pages](https://design-system.service.gov.uk/patterns/question-pages/): start with one question per page, label as heading, a back link, do not break the browser's Back, and add a progress indicator only if research shows it helps (this piece shows a text count). [Check answers](https://design-system.service.gov.uk/patterns/check-answers/): return to the review after a change, not through the whole flow again. These are the system's guidance, not published studies.
