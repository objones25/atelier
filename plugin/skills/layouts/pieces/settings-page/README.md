# Settings and detail page

Sections of labelled rows with an in-page navigation that stays in view. Use it for preferences or for one record's details (a customer, a device). For two or three fields, a plain form is enough. Under 48rem the navigation becomes a sticky strip across the top and each row stacks.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/settings-page/settings-page.css`. The page needs `tokens.css`, one theme file, and `<meta name="viewport" content="width=device-width,initial-scale=1">`.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="settings-page.css">
<main class="settings-page">
  <div class="settings-page__frame">
    <header class="settings-page__head"><h1>Publishing</h1><p>Changes apply after you save.</p></header>
    <nav class="settings-page__nav" aria-label="On this page">
      <ul><li><a href="#schedule" aria-current="true">Schedule</a></li><li><a href="#review">Review</a></li></ul>
    </nav>
    <div class="settings-page__content">
      <section class="settings-page__section" id="schedule">
        <h2>Schedule</h2>
        <div class="settings-page__row"><div><label for="am">Morning edition</label><p>Queued stories go out together.</p></div><div><input type="time" id="am" value="06:00"></div></div>
      </section>
      <section class="settings-page__section" id="review">
        <h2>Review</h2>
        <div class="settings-page__row"><div><label for="words">Long-read threshold</label><p>Adds the copy desk.</p></div><div><input type="number" id="words" value="1800"></div></div>
        <button type="button" class="settings-page__button">Save publishing settings</button>
      </section>
    </div>
  </div>
</main>
<script>
const links = [...document.querySelectorAll('.settings-page__nav a')];
const spy = () => {
  const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const at = end ? links.at(-1) : links.findLast((a) => document.querySelector(a.hash).getBoundingClientRect().top < innerHeight * 0.3) ?? links[0];
  links.forEach((a) => a.setAttribute('aria-current', a === at));
};
addEventListener('scroll', spy, { passive: true });
spy();
</script>
```

## Knobs

- `--settings-page-nav` (13rem), `--settings-page-width` (66rem), `--settings-page-label` (18rem).
- The script only marks the current section. Without it the links still work.

## Accessibility and motion

Plain anchor links and real labels. The current section gets `aria-current`, a bar and weight. The layout does not animate and does not force smooth scrolling.

## Versions

Single version.

## Source

[CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@container).
