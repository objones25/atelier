# Task list

Named tasks, each with a status, done in any order and picked up again later. Use it for long applications, onboarding and release checklists. If the steps have a fixed order, use `step-form`; if the job fits one sitting, use a plain form.

## Use

Copy `task-list.css`, `task-list.js` and `../status-tag/status-tag.css`.

```html
<link rel="stylesheet" href="status-tag.css">
<link rel="stylesheet" href="task-list.css">
<div id="apply">
  <p class="task-list__summary">1 of 2 tasks completed</p>
  <ul class="task-list">
    <li class="task-list__item" data-state="done">
      <span class="task-list__main"><a class="task-list__link" href="/contact" aria-describedby="contact-status">Your contact details</a></span>
      <span class="task-list__status" id="contact-status">Completed</span>
    </li>
    <li class="task-list__item" data-state="idle">
      <span class="task-list__main"><a class="task-list__link" href="/size" aria-describedby="size-status">Choose a plot size</a><span class="task-list__hint">Half or full</span></span>
      <span class="task-list__status" id="size-status"><span class="status-tag" data-state="idle">Not started</span></span>
    </li>
  </ul>
</div>
<script src="task-list.js"></script>
<script>taskList(document.getElementById('apply'));</script>
```

- `data-state` uses the `status-tag` states. Finished tasks are plain words, unfinished ones carry a tag.
- A task that cannot start yet has `<span class="task-list__name">` in place of the link.
- "Resumable" means your server saves each task and renders its state. The piece stores nothing.
- Group long lists under headings; one summary counts every list inside the root.

## Knobs

- `taskList(root)` returns `{ refresh() }`; call it after changing a `data-state`.

## Accessibility and motion

Real lists and links. The whole row is the link's target, its status is read as the link's description, and the focus ring goes round the row. The count is plain text, written in the HTML for readers without script. No motion.

## Source

[GOV.UK Task list](https://design-system.service.gov.uk/components/task-list/): its research notes say some users tried to select statuses, so the whole row is linked; uppercase statuses were harder to read; and once several tasks were done it was harder to spot the rest, so "Completed" has no background. The page also says the redesigned component still needs user testing.
