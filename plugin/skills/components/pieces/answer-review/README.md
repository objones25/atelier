# Answer review

A ruled list of questions and answers, each with a "Change" link that goes to the exact field and back. It is the "check your answers" step before sending a form, and also works for a record's details. For tabular comparison use `compare-table`; for a change to a file use `diff-view`.

## Use

Copy `answer-review.css` and `answer-review.js`. Each editable row names its field's id in `data-for`; for checkboxes or radios, the id of their `<fieldset>`.

```html
<link rel="stylesheet" href="answer-review.css">
<label for="boat">Boat name</label> <input id="boat" value="Kittiwake">
<dl class="answer-review" id="check">
  <div class="answer-review__row" data-for="boat">
    <dt>Boat name</dt>
    <dd class="answer-review__value">Kittiwake</dd>
    <dd><a class="answer-review__change" href="#boat">Change<span class="answer-review__hidden"> boat name</span></a></dd>
  </div>
</dl>
<script src="answer-review.js"></script>
<script>answerReview(document.getElementById('check'));</script>
```

End the page with one submit button that says what it does ("Send booking request").

## Knobs

- `--answer-review-key` (11rem): width of the question column. Under 28rem of list width the row stacks.
- `answerReview(list)` returns `{ refresh(), destroy() }`; call `refresh()` if fields change from code, and `destroy()` before starting it on the same list again.
- Event `answer-review:change` (bubbles, cancelable), detail `{ field, link }`. Call `preventDefault()` to run the journey yourself, as `step-form` does.

Shown values: the option text of a `<select>`, the labels of ticked boxes, "Yes" or "No" for a single checkbox, a date written out in the page's `lang`, file names, "Entered" for a password, and "Not provided" when empty. A `data-for` that matches nothing throws. A row without `data-for` stays as written.

## Accessibility and motion

A description list. Each "Change" link has hidden words naming its answer. Following one focuses the field and adds a "Back to your answers" button after it; that button, or Enter in the field (not in a textarea), returns focus to the same link with the new answer. Without script the links are plain anchors and the values are whatever the server wrote. No motion.

## Source

[GOV.UK Summary list](https://design-system.service.gov.uk/components/summary-list/) and [Check answers](https://design-system.service.gov.uk/patterns/check-answers/). The pattern page says it raises confidence and reduces errors by giving a second chance to notice them; it gives no figures. It also asks that "Not provided" be shown for skipped questions.
