# Wall status board

One screen for a TV across the room: a heading with a clock, a main board, a side column of big numbers and a bottom strip. No scrolling on a landscape screen, so it holds a fixed, small amount: about four board rows, three numbers and two service strips. Do not use it for anything people need to click. On portrait screens or under 60rem it stacks and scrolls.

## Use

Copy `${CLAUDE_SKILL_DIR}/pieces/wall-board/wall-board.css`. The page needs `tokens.css`, one theme file, and `<meta name="viewport" content="width=device-width,initial-scale=1">`.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="wall-board.css">
<main class="wall-board">
  <header class="wall-board__head"><h1>News desk</h1><time class="wall-board__clock">13:47</time></header>
  <section class="wall-board__main" aria-label="Publish queue"><!-- split-flap board, about 30 columns --></section>
  <aside class="wall-board__side" aria-label="Today"><!-- up to three digit readouts --></aside>
  <section class="wall-board__strip" aria-label="Services"><!-- uptime strip --></section>
</main>
```

## Knobs

- `--wall-board-gap` (2.2vmin), `--wall-board-side` (30%).
- Inside the board `--text-xs` to `--text-l`, `--split-flap-size` and `--digit-readout-size` are set in `vmin`, so pieces placed in it grow with the screen.
- Content that does not fit is clipped, so check it at the TV's resolution.

## Accessibility and motion

Sizing is an estimate: on a 55-inch 16:9 screen (about 685 mm tall), `3.4vmin` board text has capitals about 16 mm high, readable from 3 m; `2.5vmin` labels are about 12 mm and take more effort. It was not tested on a television. The layout does not animate.

## Versions

Single version.

## Source

Layout is new. Board and digits are pieces from the instruments kit.
