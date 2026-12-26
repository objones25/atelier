# press-registration

Two ink plates arrive out of register and snap together on a spring. An entrance for a headline, a cover number or a few cards, in any theme. Not for body text or tables: the letters are unreadable until the plates meet.

## Use
Copy `press-registration.css`.

```html
<link rel="stylesheet" href="press-registration.css">
<h1 data-register>Winter issue, off the press</h1>
<div data-register="block">4,120 of 5,000 sheets printed</div>
```

## Knobs
`data-register` (text) or `data-register="block"` (cards). `--press-registration-offset` (0.16em for text, `--space-4` for blocks), `--press-registration-a` (`--viz-1`), `--press-registration-b` (`--viz-2`), `--press-registration-dur`, `--press-registration-ease`, `--press-registration-delay`.

With spring-lab's `springLab.apply()` on the page it uses the bouncy spring; without it, `--ease-spring` and `--dur-4`. To replay, remove `data-register`, read `el.offsetWidth`, and set it again. It takes over the element's `animation`, and a block's `box-shadow` while it runs.

## Accessibility and motion
The text is in the DOM once; plates are shadows, so screen readers hear it once. Under reduced motion nothing animates.

## Source
[Riso misregistration](https://jonathanstephens.us/play/riso/).
