---
name: creatures
description: Animated animals drawn as engraved natural-history plates, as dependency-free custom elements in WebGL2 (rattlesnake, Tyrannosaurus, dragon, grizzly, great white shark, Stegosaurus, bat, rabbit, beaver, orca, sea turtle, eagle, hummingbird, barn owl, horse, African elephant, chameleon, octopus, and one invented alien, the sling strider), coloured only from theme tokens. Use when a hero, exhibit or field-guide page, 404 or empty state should have a lifelike animal as its subject. Not for mascots, icons or decoration on pages that have nothing to do with the animal.
---

# atelier creatures

Each creature is a block element: a drawing, a one-line account of what the animal is doing, and two buttons (its action, and pause).

| Element | What it does | Action on hover, focus or click | Shape |
| --- | --- | --- | --- |
| `<creature-rattlesnake>` | breathes, flicks its tongue, now and then raises its head and rattles | rattles | 4:3 |
| `<creature-trex>` | walks in place, spine level, tail counterweighted | stops, turns its head, parts its jaws | 2.2:1 |
| `<creature-shark>` | cruises, the tail beating every 2.5 s | turns toward the pointer, two quick beats | 1.85:1 |
| `<creature-stegosaurus>` | grazes, tail swinging, light drifting over its plates | lifts its head, swings the tail spikes | 2.1:1 |
| `<creature-dragon>` | flies a banking turn, the wing membrane folding and spreading | tightens the turn toward the pointer | about 1:1 |
| `<creature-grizzly>` | walks in place, the shoulder hump rolling | stops and lifts its nose to sniff | 1.6:1 |
| `<creature-bat>` | flies, the wing membrane folding on each upstroke | banks toward the pointer | 1.2:1 |
| `<creature-rabbit>` | sits, ears turning, nose twitching | ears up, then three hops | 1.1:1 |
| `<creature-beaver>` | floats and paddles, the tail trailing | slaps the water with its tail | 2:1 |
| `<creature-orca>` | swims on up-and-down flukes and rolls up to blow every 23 s | surfaces and blows | 1.6:1 |
| `<creature-turtle>` | flies under water, one flipper beat every 4.2 s | lifts its head to breathe | 1.2:1 |
| `<creature-eagle>` | soars on flat wings, now and then four flaps | three deep flaps, then legs down | 1.1:1 |
| `<creature-hummingbird>` | hovers beside a flower, wings drawn slowed from 42 to 7.5 Hz | moves in and feeds | 1.5:1 |
| `<creature-chameleon>` | walks a branch, each eye looking its own way, tail coiled | both eyes settle on the fly, the tongue strikes | 2.4:1 |
| `<creature-octopus>` | crawls on whichever arms have hold, mantle breathing | jets away mantle first, arms trailing | 2.35:1 |
| `<creature-owl>` | perches on a post, looks about, turns its face to the pointer | lifts off on slow deep beats and settles again | about 1:1 |
| `<creature-horse>` | walks, trots or canters in place, set by `gait="walk\|trot\|canter"` | tosses its head | 1.35:1 |
| `<creature-elephant>` | walks in place, trunk swinging, ears swaying | stands, raises its trunk and opens its ears | 1.5:1 |
| `<creature-sling-strider>` | **invented, not a real animal**: an eyeless three-legged alien stands and sways in its sling | opens its throat and walks, one leg at a time | 1.56:1 |

Files: `${CLAUDE_SKILL_DIR}/pieces/<name>/<name>.js`, plus `${CLAUDE_SKILL_DIR}/assets/creature-geom.js`, `${CLAUDE_SKILL_DIR}/assets/creature-base.js` and `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/atelier.js` for all.

This kit's folder is `${CLAUDE_SKILL_DIR}/`. Piece READMEs write it as CLAUDE_SKILL_DIR, and the plugin's folder as CLAUDE_PLUGIN_ROOT (here `${CLAUDE_PLUGIN_ROOT}/`); neither is substituted in files you open, so put these paths in their place.

## Glass helmet

Add the `helmet` attribute to any creature to put a glass dome over its head, with a ringed collar where the neck leaves it: `<creature-rabbit helmet></creature-rabbit>`. It is for space, diving and science pages (a mission page, a planetarium exhibit, a lab's empty state). Leave it off field guides and anything that reads as natural history.

The dome is fitted to each animal's head, ears and horns, is stroked in the ink and paper tokens with its highlight on the side of `--creature-light`, and costs no geometry. A few animals are drawn up to 18% smaller so the dome stays in the picture. The drawing's label adds "It wears a glass helmet." Toggling the attribute redraws at once.

## Stills

Add `still` for a card, a table cell or a print page: `<creature-orca still></creature-orca>`. It shows the still pose alone, with no caption or buttons; the drawing keeps its label for screen readers. Removing the attribute brings the animal to life.

A live creature holds a WebGL context, and Chrome allows a page 16. Past that the oldest creatures turn into stills by themselves. `still` creatures share one context, so a page can hold any number.

## Playing the action from a script

`el.play()` does what the action button does. `creature-actionend` bubbles from the element once the action is over and the animal is back to its idle loop:

```js
creature.addEventListener('creature-actionend', () => { status.textContent = 'Done'; }, { once: true });
creature.play();
```

Where there is no motion to play (reduced motion, a still), the event comes at once. Offscreen, on a hidden tab or paused, the clock stops and so the event waits. While the pointer or keyboard focus holds the action, some animals keep it up, and the event waits for them to be let go.

## Install

1. Copy `atelier.js`, `creature-geom.js`, `creature-base.js` and the creatures you use into the project's static folder.
2. Load them as classic scripts in that order.
3. Provide the tokens: include `${CLAUDE_PLUGIN_ROOT}/skills/foundations/assets/tokens.css`, or define on your root the ones the creatures read: `--ink --ink-2 --surface --accent --line-strong --focus --font-body --text-s --text-xs --space-1 --space-2 --space-3 --border-w --radius-control --corner-shape-control --dur-3`.
4. Give the element a width. Its height follows from the animal's shape (override with `--creature-aspect`).

## Taste rules

- One creature per view, as the subject, on calm ground with room around it. Never behind text.
- The page should be about the animal or its world. A snake on a billing page is decoration.
- The drawing needs size: under about 480 px wide the engraving turns to grey.
- Recolour only with tokens. The accent touches only the rattlesnake's eye and tongue and the Stegosaurus's plates.
