# Ticket stub

A card split by a perforation, with a bite out of the top and bottom of the tear line. Use it for bookings, passes and vouchers, where one part is shown or kept separately.

## Use

Copy `ticket-stub.css`.

```html
<link rel="stylesheet" href="ticket-stub.css">
<article class="ticket-stub">
  <div class="ticket-stub__main"><h3>Late view</h3><p>Friday 8 January, 18:00</p></div>
  <div class="ticket-stub__stub"><p>Seat 14</p><button type="button">Show code</button></div>
</article>
```

## Knobs

- `--ticket-stub-notch` (14px), `--ticket-stub-radius`, `--ticket-stub-width` (11rem), `--ticket-stub-line`, `--ticket-stub-fill`, `--ticket-stub-stub-fill`.
- Under 30rem the stub drops below and the perforation turns horizontal.

## Accessibility and motion

Plain headings and text; the perforation is decoration. No motion. The border follows the bites, so forced colours keep the shape.

## Source

[`corner-shape`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/corner-shape): the bites are `scoop` corners. Where it is unsupported they are round.
