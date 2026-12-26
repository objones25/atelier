# Param list

Documents the fields of an API request or the props of a component: name, type, whether it is required, default and description, with nested fields behind a disclosure and a link for every field. Use it once descriptions run past a line or objects nest. A flat list of short values is better as a plain table.

## Use

Copy `param-list.css` and `param-list.js`.

```html
<link rel="stylesheet" href="param-list.css">
<div id="refund"></div>
<script src="param-list.js"></script>
<script>
  paramList(document.getElementById('refund'), {
    label: 'Refund parameters',
    params: [
      { name: 'payment', type: 'string', required: true, description: 'The payment to refund, such as `pay_9Qk2`.' },
      { name: 'destination', type: 'object', description: 'Where the money goes.', children: [{ name: 'method', type: 'string', default: 'bank', description: 'Either `bank` or `credit`.' }] },
    ],
  });
</script>
```

This entry is linkable as `#refund-destination.method`.

## Knobs

- Options: `label`, `params` (`name`, `type`, `required`, `default`, `description`, `children`), `id` (prefix for anchors; the element's id by default, and one of the two is required).
- `open(hash)` opens the way to an entry and focuses it; `destroy()`.
- Descriptions are text. Only `backticks` are turned into code.
- CSS: `--param-list-current` (linked entry), `--param-list-required` (underline), `--param-list-measure`.

## Accessibility and motion

Nested lists with a name on the outer one; disclosures are native `details`. "required" and "optional" are written out. Each anchor is named "Link to <field>". Following a link, on load or later, opens the parents, moves focus to the entry and tints it. Nothing animates.

## Source

The parameters column of [Stripe's API reference](https://docs.stripe.com/api/charges/create).
