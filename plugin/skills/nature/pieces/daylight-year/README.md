# Daylight year

A year of night, the three twilights and day for one place: months across, clock hours down, today marked, with shifts, launches or on-call hours laid on top. Where the zone has daylight saving, the steps it puts in the bands are labelled as clock changes under the plot. Reach for it when the question is "is it light when we open, run or land". For one day's light on a mountain use `peak-plate`; this piece knows nothing of hills or cloud.

## Use

Copy `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js`, `${CLAUDE_SKILL_DIR}/assets/solar.js`, `${CLAUDE_SKILL_DIR}/pieces/daylight-year/daylight-year.js` and `daylight-year.css`. The page also needs `tokens.css` and a theme.

```html
<link rel="stylesheet" href="daylight-year.css">
<script src="atelier.js"></script>
<script src="solar.js"></script>
<script src="daylight-year.js"></script>

<!-- sample: an invented crew -->
<daylight-year name="Oslo harbour" latitude="59.91" longitude="10.75" zone="Europe/Oslo" year="2026"
  events='[{"label":"Early shift","from":"07:00","to":"15:00"}]'></daylight-year>
```

## Knobs

| Attribute | Accepted | Default |
| --- | --- | --- |
| `latitude`, `longitude` | degrees as a plain decimal number, north and east positive | required |
| `zone` | IANA time zone, such as `Europe/Oslo` or `UTC`; never guessed | required |
| `year` | 1900 to 2199 | the year of `date` |
| `date` | `YYYY-MM-DD`, the day marked as today | today in `zone` |
| `events` | JSON, at most 6: `{label, from, to?, start?, end?}` daily, or `{label, date, at}` once; times `HH:MM` | none |
| `name`, `note` | text for the heading and the end of the caption | none |

Bad input, including a key an event does not take, throws a `RangeError` and leaves the element empty. Changing an attribute redraws; the slider keeps the focus, and a day the reader chose stays chosen if the year still has it.

CSS: `--daylight-year-ink` (`--ink`), `--daylight-year-paper` (`--bg`), `--daylight-year-event` (`--accent`), `--daylight-year-sun` (the colour of day on a dark theme, `--warn` mixed half with `--ink`).

On a light theme the bands are shares of ink, night the darkest. On a dark theme they are shares of the sun colour, so day is still the palest; labels are then dark on day and civil twilight and light on the darker bands, with a plate behind a name that has to span both. Today's dashed line stops short of any label on it. Which one applies is read from the theme's `--ink` and `--bg`, so it needs `atelier.js`.

A daily event is judged at its start time only. Its sentence under the plot says on how many days that is in daylight, twilight or dark, and what it is on the chosen day.

## Accessibility and motion

- The plot is one slider over the days of the year. Left and right (or up and down) move a day, Page Up and Page Down 30, Home and End go to the ends. Keys held with Alt, Ctrl or Cmd are left to the browser. Its value text reads the day's sunrise, sunset, daylight and events.
- Labels on the plot stay clear of each other, of the chosen day's line and of the daylight boundary. Event names keep their place until the chosen day's line reaches it; the sunrise and sunset times move round them.
- A one-off event's name sits by its diamond, with a short tie when it is set off. The tie never crosses the chosen day's line. On a narrow plot, when the line and the boundary leave no room close by, the name goes farther off or to the other side of the line, without a tie.
- A name longer than 45% of the plot's width is cut short there; the sentence under the plot has it whole.
- The heading, the sentence above the plot and each event's sentence hold the height of their longest text, so choosing a day does not move the page.
- Each event has a sentence under the plot, and a table gives first light, sunrise, sunset, last light and daylight for the 15th of each month.
- The bands differ by shade and by the line that bounds each.
- Nothing animates, so reduced motion needs no branch.

## Accuracy

Within 6 minutes of the US Naval Observatory's tables on the days tested, polar ones included. Where the sun only grazes the horizon, 0.01 degrees decides whether it sets at all, so a night or day shorter than about ten minutes can differ: USNO gives 69.685 N, 18.085 E a ten-minute night on 26 July 2026 and this piece gives none. The horizon is level. On a day the clocks change, the whole day is drawn at the new offset.

## Source

- [timeanddate, Oslo](https://www.timeanddate.com/sun/norway/oslo), "Sun Graph", and [WeatherSpark](https://weatherspark.com/y/53/Average-Weather-in-Pago-Pago-American-Samoa-Year-Round), "Hours of Daylight and Twilight".
- Sun position: [NOAA's solar calculator](https://gml.noaa.gov/grad/solcalc/main.js). Twilight limits: [USNO](https://aa.usno.navy.mil/faq/RST_defs).
- Test times: [USNO one-day data](https://aa.usno.navy.mil/api/rstt/oneday).
