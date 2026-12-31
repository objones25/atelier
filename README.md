# atelier

A design library for HTML, CSS and JavaScript, packaged as a Claude Code plugin: themes on one token contract, and dependency-free pieces you copy into a project.

[Open the live gallery](https://objones25.github.io/atelier/gallery/)

![The atelier gallery dashboard: a large live preview of one piece, with a theme picker and the kits around it](docs/dashboard.png)

## Install

```text
/plugin marketplace add objones25/atelier
/plugin install atelier@atelier
```

Then ask Claude for a dashboard, a theme, a chart or a layout, or call a kit directly, such as `/atelier:dataviz`. The plugin's scripts need Node 20 or later. Its theme contrast hook runs on `python3`.

Without Claude Code, copy `tokens.css`, a theme from `plugin/skills/foundations/assets/` and the files a piece's README lists.

## Kits

| Kit | Covers |
|---|---|
| foundations | Token contract, themes, base styles, theme forge |
| components | Command palette, toasts, data table, forms, menus, diffs, logs |
| dataviz | Small SVG charts, including live monitoring displays |
| layouts | Whole pages: app shell, docs, settings, long read, status page, shift desk, month close, public report |
| motion | Entrances, transitions, digit rolls, press feel |
| type | Specimens, fitted headlines, editorial details |
| fields | Canvas backgrounds and data fields |
| materials | Print and screen textures |
| instruments | Split-flap, dials, strip chart, annunciator |
| networks | Neighbourhoods, paths, dependency trees, matrices |
| structures | Engraved buildings, streets and bridges: crane and lift-bridge progress bars, truss gauge, apartment block, cutaway house, street of lots, skylines by hour and by year, cloverleaf interchange, facade elevation |
| creatures | Animated animals drawn as engraved plates |
| evidence | Figures that work out a finding from raw data: real change or noise, which units differ, forecast record, retention, what moved a total, target pace |
| vehicles | Road, rail and building-site vehicles as engraved plates: subway car, diesel switcher, excavator, ladder truck |
| craft | Water, air and space craft as engraved plates: schooner, submarine, light plane, airship, lunar lander, and a freighter's load line as a gauge |
| scifi | Invented machines and mended animals as engraved plates: ship, robot, cyborgs, airlock, job orrery |
| nature | Trees, a lake, a stream, real mountains and a river gauge as engraved plates |

## Themes

paper, phosphor, blueprint, riso, swiss, nocturne, eink, museum, almanac, kinari, broadsheet, brutalist, fineliner, maison, crayon and affiche. Each passes 23 WCAG 2 contrast pairs.

## Contributing

```bash
npm ci
npx playwright install chromium
mkdir -p review
npm run check
npm test
npm run serve
```

Read [CLAUDE.md](CLAUDE.md) and [CONVENTIONS.md](CONVENTIONS.md). In Claude Code, the repo has `/research`, `/extract`, `/survey`, `/build`, `/wave`, `/theme`, `/qa`, `/review` and `/release`, and a `data-figures` skill for choosing and building charts. New behaviour comes with a test, and a pull request passes CI. Don't copy other people's code or art.

## Licence

[MIT](LICENSE)
