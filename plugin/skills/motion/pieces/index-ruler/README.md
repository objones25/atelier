# Index ruler

Opens one item of a list and keeps the list beside it: each row closes to a tick on a ruler, and the chosen name grows into the page's title. The mark shows which item is open, and the ticks are still the links. Use it for an ordered set of about 5 to 30 items that people read one after another, such as reports, chapters, releases or projects. Don't use it for a list with no meaningful order, for hundreds of rows, or across real page loads (`page-morph`).

## Use

Copy `index-ruler.css` and `index-ruler.js`.

```html
<link rel="stylesheet" href="index-ruler.css">
<div class="index-ruler" id="notes">
  <ol class="index-ruler__list">
    <li><a href="#heron"><span class="index-ruler__name">Heron at the weir</span> <span>12 Mar</span></a></li>
    <li><a href="#otter"><span class="index-ruler__name">Otter prints</span> <span>19 Mar</span></a></li>
  </ol>
  <article class="index-ruler__page"><a href="#">All notes</a><h2 class="index-ruler__title" tabindex="-1"></h2><p>Sample text.</p></article>
</div>
<script src="index-ruler.js"></script>
<script>
  const list = document.getElementById('notes');
  list.addEventListener('click', (e) => {
    const link = e.target.closest('a'); if (!link) return;
    e.preventDefault();
    const row = link.closest('li') ? link : null;
    indexRuler(list, row, () => { if (row) list.querySelector('h2').textContent = row.firstElementChild.textContent; });
  });
</script>
```

The function doesn't touch the URL. To make Back work, change the address yourself and call it on `popstate`, as the demo does.

## Knobs

`indexRuler(root, link, update)`: `link` is the row to open or `null` for the list; `update` fills the page and must be synchronous. Rows past the 60th change without moving.

`--index-ruler-columns` (the row's grid, `minmax(0, 1fr) auto`), `--index-ruler-dur` (`--dur-3`), `--index-ruler-ease` (`--ease-in-out`), `--index-ruler-mark` (`--accent`).

## Accessibility and motion

Focus goes to the title on opening and back to the row on closing, unless another part of the page has it by then, so give the title `tabindex="-1"`. The ticks keep their full link text and `aria-current="page"`, are 24px tall, and show their name on hover and focus. The open tick is longer and thicker as well as coloured. A click during the move turns it round from where it is. Under reduced motion the change is instant and the ruler still appears.

## Source

The index that stays beside the work on [tiger.exposed](https://tiger.exposed/), the page ruler on [rauno.me](https://rauno.me/), and the project name that becomes the title on [joffreyspitzer.com](https://joffreyspitzer.com/).
