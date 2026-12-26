# Folder tabs

Tabs whose chosen one flows into its panel with curved or angled shoulders. Use it for a few views of one record. For a row of many views, or views that filter a page, use view-switch.

## Use

Copy `folder-tabs.css` and `folder-tabs.js`.

```html
<link rel="stylesheet" href="folder-tabs.css">
<div class="folder-tabs">
  <div role="tablist" aria-label="Order 2041">
    <button type="button" role="tab">Items</button>
    <button type="button" role="tab">Delivery</button>
  </div>
  <div role="tabpanel">Two wool coats.</div>
  <div role="tabpanel">Courier on Friday.</div>
</div>
<script src="folder-tabs.js"></script>
<script>document.querySelectorAll('.folder-tabs').forEach((el) => folderTabs(el));</script>
```

## Knobs

- `.folder-tabs--angled`: slanted shoulders (`corner-shape: bevel`; round where unsupported).
- `--folder-tabs-shoulder` (12px), `--folder-tabs-line`.
- Tabs shrink to fit; keep to three or four short labels on phones.

## Accessibility and motion

Tabs pattern with automatic activation: Left, Right, Home, End. The chosen tab is bold as well as joined. In forced colours the feet are dropped and the chosen tab gets a highlight border. Nothing moves.

## Source

[ARIA tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).
