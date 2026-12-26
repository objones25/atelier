# Machines: live engraved plates of vehicles and robots

Researched 2026-12-26. Question: how can a new `machines` kit draw a bicycle and rider, a car, a rocket, a saucer, two robots and a steam locomotive as engraved technical plates on the creatures runtime (`plugin/skills/creatures/assets/`)?

Nothing was prototyped. No code or art was copied. Numbers are tagged: **sourced** (a linked page says it), **computed** (arithmetic from sourced or design values, run in node), **estimated from** a named drawing, **design** (a starting value with no source), **unverified**.

## What the runtime already gives, and what is missing

Read from `creature-base.js` and `creature-geom.js`:

- Orthographic view set by yaw and pitch. That suits a technical plate: no perspective to fight.
- `loft`, `tube`, `blob`, `twoBone` IK, `append`. Good for tanks, tubes, limbs and boilers.
- A ground with streaks moved by `scroll`. Feed it `speed × dt` and wheels and feet stop skating.
- `ghosts`: dithered half-tone meshes with no outline. Usable for steam, smoke, plume and beam.
- Outlines come from depth steps only. A panel line on one continuous surface must be drawn as a mark in the material, from `u` and `v`.
- `loft` averages normals around the profile, so a box comes out soft. Machines need a new file (`machine-geom.js`) with flat-shaded prisms, chamfered boxes and lathed profiles with duplicated vertices at creases.
- Materials: `.claude/rules/models.md` says new ones take 22 to 39, but 22 (rayed shield) and 23 (skin plates) are already used. Free from 24.

Proposed shared materials, one builder, added once:

| No. | Name | Drawing rule |
|---|---|---|
| 24 | metal | strokes along the axis; tone from the normal only, denser toward both edges of a cylinder; a bare band where the light falls |
| 25 | chrome | two tones with a hard jump (dark "horizon" under a bare band), very few strokes (design, a drawing convention not checked against a source) |
| 26 | glass | left as paper, two or three diagonal strokes, a firm frame (design) |
| 27 | rubber | painted black that stays black on dark themes (reuse the `painted()` path of material 18), one highlight along the crown, tread as marks |
| 28 | vapour | ghost mesh, broken strokes along the flow, density falling with distance: steam, smoke, plume, tractor beam |

Every runtime edit re-renders the creature goldens (`models.md`).

## How hard surfaces read in engraving

What I rendered, and what makes each convincing:

- [Fairlie locomotive plate](https://commons.wikimedia.org/wiki/File:Fairlie_Double_Boiler_Cross_locomotive_plans.png): the strongest model for this kit. Boiler and chimney are lines along the axis, packed at the top and bottom edges with a clean highlight band above the middle, so a flat print reads as polished cylinders. Flat sheets get one even pale tint. Wheel tyres are left white against dark frames. Half the engine is drawn in section, stays and tubes as rows of dots, with a plan view under the elevation and a rail line under the wheels.
- [1894 velocipede patent, US526317](https://commons.wikimedia.org/w/index.php?search=US+patent+velocipede+drawing&title=Special:MediaSearch&type=image): one line weight, no tone, and still convincing because the construction is right: crossing tangent spokes, chain wrapping the sprockets, a firm ground line, letters on leaders.
- [1931 streamlined car cutaway](https://commons.wikimedia.org/w/index.php?search=cutaway+drawing+engine+automobile&title=Special:MediaSearch&type=image) (Everyday Science and Mechanics): solid black roof and tyres with white streaks, pale glazing with firm frames, the near side opened to show seats and engine, labels on leaders around the outside.
- [NASA S-IC cutaway](https://commons.wikimedia.org/w/index.php?search=Saturn+V+first+stage+S-IC+cutaway&title=Special:MediaSearch&type=image): the skin goes ghostly, the cut has a crisp edge, engines and tank domes stay solid, and a small elevation with dimension lines sits beside it.

Rules that follow: the highlight band does more than the hatching; keep one heavy silhouette and thinner inner lines; repeated parts (rivets, louvres) need slight variation; a ground or rail line anchors the plate; cutaway on hover is the signature action (ghost the near panel, show solid insides).

Haynes manual exploded views: no example was found or opened, so nothing is claimed about them.

## Proposed pieces, ranked

Ranked by how convincing each can be on the current runtime; the order is my judgement. All are kit `machines`.

**A rule for every wheel** (computed): at 60 fps a wheel with n identical spokes aliases (turns backwards or freezes) once n × rev/s nears 30. Every speed below turns too fast for its spoke count unless marked otherwise. Keep spokes crisp but give each wheel an asymmetric cue (valve stem, balance weight, crank pin), and above the limit draw the spoke pattern at a slower displayable rate while the ground, cranks and rods keep the true speed. The caption states both rates (`models.md`, motion). Never blur.

### 1. `robot-arm`

- Does: a six-axis industrial arm runs a pick and place cycle.
- Model: UR5e. **Sourced**: DH lengths in metres d1 0.1625, a2 0.425, a3 0.3922, d4 0.1333, d5 0.0997, d6 0.0996 ([UR DH parameters](https://www.universal-robots.com/articles/ur/application-installation/dh-parameters-for-calculations-of-kinematics-and-dynamics/)); reach 850 mm, footprint Ø151 mm, payload 5 kg, all six joints ±360° at up to 180°/s, tool speed up to 4 m/s ([datasheet](https://www.universal-robots.com/manuals/latest/en/datasheets/ur5e/)).
- Why first: the real arm is cylinders and caps, which `loft` already does; no ground speed, no spokes, no soft anatomy. Forward kinematics is testable against the DH table.
- Cycle (**design**): 6 s. Lift 1.0, swing base 90° 1.4, lower 0.8, grip 0.4, return. Smooth-step each joint; peak joint speed under 90°/s. A test asserts no joint exceeds 180°/s.
- Still: mid-swing holding a block, elbow high, wrist level.
- Action: the arm reaches toward the pointer (arrow keys too), then holds. Alternative: ghost one housing to show the gear.
- Materials: metal, rubber (joint seals).
- Text twin: "Robot arm moving a block, base at 45 degrees."
- Slop risk: glowing joint rings; a desk-lamp look from thin links. Joint housings are fatter than the links. The accent marks one status light.

### 2. `steam-loco`

- Does: a two-cylinder 4-6-0 runs in side elevation with its Walschaerts gear working.
- Model: LMS Stanier Class 5. **Sourced** ([Wikipedia](https://en.wikipedia.org/wiki/LMS_Stanier_Class_5_4-6-0)): driving wheels 1.829 m, leading 1.003 m, two outside cylinders 470 × 711 mm, coupled wheelbase 2.134 + 2.515 m, total wheelbase 8.28 m, engine and tender length about 19.4 m, Walschaerts gear.
- Why second: the Fairlie plate shows exactly this subject succeeding as engraving, the motion is the whole interest, and it is all rigid parts.
- Motion: crank radius 0.356 m (half stroke, **computed**). Slider-crank drives the crosshead; coupling rods stay level; the two sides are 90° apart (**design**, not checked). [Walschaerts gear](https://en.wikipedia.org/wiki/Walschaerts_valve_gear): a return crank on the main crank pin set 90° out of phase drives the eccentric rod, expansion link and radius rod; the crosshead drives the bottom of the combination lever through the union link; the lever moves the valve. Link lengths are **design**, solved by two-circle intersection.
- Speed (**computed**): 1 rev/s = 5.75 m/s (21 km/h), the demo's running speed. 40 mph is 3.1 rev/s (187 rpm); 60 mph is 4.7 rev/s (280 rpm). Rail scroll = π × 1.829 × rev/s. Four exhaust puffs per revolution (inferred from two double-acting cylinders, not sourced).
- Still: main crank at bottom quarter so every rod is visible, a short plume of steam leaning back.
- Action: opens up from walking pace to 1 rev/s with stronger puffs; or cutaway of one cylinder showing piston and valve.
- Materials: metal, vapour; frames and smokebox black through material 18's painted path.
- Slop risk: toy train (wheels too small, boiler too short), cotton-ball smoke, rods passing through each other. Test rod lengths stay constant through 360°.

### 3. `saucer`

- Does: a saucer hovers with a slow wobble and lowers a tractor beam.
- Proportions: borrow the one built saucer, the Avrocar. **Sourced** ([Wikipedia](https://en.wikipedia.org/wiki/Avro_Canada_VZ-9_Avrocar)): 5.5 m across, 1.07 m high (0.19 of diameter, **computed**), a central 124-blade turborotor; it suffered a rolling and pitching oscillation engineers called "hubcapping". The classic description is round, often with a dome or knob ([Flying saucer](https://en.wikipedia.org/wiki/Flying_saucer)). The word came from reporting of Kenneth Arnold's 1947 sighting, where he described how the objects moved, not their shape (same page).
- Geometry (**design**): lathed profile, diameter 1, rim sharp, upper hull 0.12, lower 0.07, dome diameter 0.3 and height 0.1, three half-sphere landing bulges, a ring of 24 panels of slightly unequal width.
- Motion (**design**, inspired by hubcapping): tilt axis precesses once per 4 s, tilt 3°, bob 0.02 diameters at 0.4 Hz. Rim rotor turns at a displayable 0.5 rev/s with crisp vanes.
- Why third: one lathe, no anatomy, nobody can say it is wrong. The risk is taste, not accuracy.
- Still: tilted 8° with the beam on, dome toward the light.
- Action: beam opens and lifts one small object (a crate).
- Materials: chrome, glass, vapour.
- Slop risk: highest glow temptation. The beam is half-tone strokes, never a gradient. Windows are dark, not lit dots. No starfield.

### 4. `walker`

- Does: a four-legged robot trots on the spot over a scrolling floor.
- Gait: StarlETH, **sourced** from [Gehring et al. 2013](https://la.disneyresearch.com/wp-content/uploads/Control-of-Dynamic-Gaits-for-a-Quadrupedal-Robot-Paper.pdf), Table I and text: 23 kg, leg length 0.4 m; stride duration 1.5 s static walk, 0.8 s walking trot, 0.7 s running trot; hip height 0.39 m walking, 0.44 m trotting; walking trot up to 0.7 m/s. Read off its gait graph (**estimated**): walking trot duty factor 0.5 with diagonal pairs; running trot about 0.4 with a flight gap; static walk about 0.8, one foot lifting at a time.
- Body (**design**, silhouette after [Spot](https://bostondynamics.com/products/spot/): 1100 long × 500 wide × 610 mm standing, **sourced**, up to 1.6 m/s): scale to the 0.4 m leg, body 0.7 long. Two-link legs of 0.2 + 0.2 m.
- Motion: trot 0.8 s at 0.5 m/s, stride 0.40 m, stance 0.2 m of travel (**computed**). Feet planted in stance, swing height 0.06 m (**design**). Body nearly level.
- Still: mid-swing, one diagonal pair up.
- Action: slows to the static walk (1.5 s) and looks toward the pointer with its sensor head.
- Materials: metal, rubber feet.
- Slop risk: cute face on the sensor head; skating feet. Test foot x velocity equals minus ground speed in stance.

### 5. `rocket`

- Does: Saturn V leaves the pad, climbs, stages, and resets.
- Proportions, **sourced** ([Wikipedia](https://en.wikipedia.org/wiki/Saturn_V), [S-IC cutaway](https://commons.wikimedia.org/w/index.php?search=Saturn+V+first+stage+S-IC+cutaway&title=Special:MediaSearch&type=image)): 111 m tall, 10 m diameter; S-IC 42 m with five F-1s (four gimballed outer, one fixed centre), 33,000 kN; S-II 24.87 m, 10 m; S-IVB 17.86 m, 6.6 m; spacecraft and escape tower take the remaining 26.3 m (**computed**). Liftoff mass 2,822 to 2,965 t.
- Liftoff (**computed** from those): thrust to weight 1.15 to 1.21, so net 1.5 to 2.0 m/s²: about 1 m in the first second, 20 m at 5 s, 80 to 100 m at 10 s. The [NASA timeline](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm) lists "1.07 g" at liftoff, lower than this; I could not reconcile them.
- Events, **sourced** (same timeline): yaw away from the tower 1.7 to 9.7 s, pitch and roll from 13.2 s, centre engine off 135.2 s, outer engines off 161.6 s (3.94 g), separation 162.3 s, second stage lit 164.0 s, escape tower off 197.9 s.
- Plume, **sourced** ([aerospaceweb](https://aerospaceweb.org/question/propulsion/q0220.shtml), rendered diagram): at sea level the air pinches the jet narrow with a shock disk; at the design altitude it is a column; higher it flares outward past the nozzle. Model it as one lathed ghost with one `pressure` number from 1 to 0.
- Cycle (**design**): real time for the first 12 s, then compressed time (caption says so) to staging at 162 s; flare the plume, drop the S-IC, five J-2s light.
- Still: just clear of the tower, plume and billow below (as in the [Apollo 11 photo](https://commons.wikimedia.org/wiki/File:Apollo_11_Launch_-_GPN-2000-000630.jpg)).
- Action: replay launch; second action or focus step: cutaway of S-IC tanks.
- Why fifth: the body is easy (lathe plus black roll pattern), but it is 11:1 tall, so it wants a portrait box, and smoke is hard.
- Materials: metal, vapour, painted black/white.
- Slop risk: cartoon rocket (stubby, round window, red fins, teardrop flame). Keep the ratio; vary the billow.

### 6. `bicycle`

- Does: a rider pedals a road bike past.
- Frame, **sourced** ([Cervelo R5 56](https://bikeinsights.com/bike-geometries/69eb01ebc71d4a001b8e069e-2025-cervelo-cycles-r5-base-56)): stack 567.5, reach 391.1, head and seat angles 73°, chainstay 410, wheelbase 992.8, bottom bracket drop 74, fork offset 45.5, trail 57.3, head tube 156, crank 165 mm, 622 mm rim.
- Gearing, **sourced** ([Bicycle gearing](https://en.wikipedia.org/wiki/Bicycle_gearing)): development = wheel circumference × front/rear teeth. With 25 mm tyres circumference is 2.111 m; 53/19 gives 5.89 m per crank turn; 80 rpm is 7.85 m/s (28 km/h), wheels 3.7 rev/s (**computed**). Cadence 80 to 100 rpm is the usual endurance target, recreational 60 to 80 ([Cadence](https://en.wikipedia.org/wiki/Cadence_(cycling))).
- Rider: 1.78 m (**design**). Thigh 0.245 × height ([Drillis and Contini values as tabulated here](https://pmc.ncbi.nlm.nih.gov/articles/PMC9602786/)), shank 0.246 (**unverified**, seen only in search snippets), foot 0.152 (same table).
- Joint targets, **sourced** ([Scoz et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8271997/), reference ranges; its own sample's hip values differ): knee flexion 32 to 42° at least, 107 to 113° at most; ankle range 20 to 30°; hip angle range 40 to 45°.
- IK check (**computed**): hip 785 mm from the bottom bracket along the 73° seat line (230 back, 751 up), ankle 125 mm behind and 75 above the pedal axle, toe-down 10° ± 12° sinusoid (all three **design**) gives knee flexion 38 to 110°, inside the targets. Use this as the unit test.
- Cycle: one crank turn 0.75 s at 80 rpm; legs 180° apart; hips still; shoulders nearly still.
- Still: cranks near level, far leg visible.
- Action: stands and accelerates, or coasts with cranks level while the wheels keep turning.
- Materials: metal, rubber, chrome (rim).
- Slop risk: wheels skating; spokes strobing; a mannequin rider. The rider's face and hands are the hard part and the reason this is sixth: helmet, glasses, head down.

### 7. `deux-chevaux` (car)

- Does: a Citroën 2CV drives a road, nodding on its soft springs.
- Why this body: the strongest silhouette of those I considered, and very soft long-travel suspension is its character.
- Dimensions, **sourced** ([Wikipedia](https://en.wikipedia.org/wiki/Citro%C3%ABn_2CV)): wheelbase 2.40 m, length 3.86, width 1.48, height 1.60, 600 kg. Leading and trailing arms, front and rear linked, which reduces pitching. Tyres 125 R15, aspect 80 ([Vintage Tyres](https://www.vintagetyres.com/by-size/125-r15/)): diameter 581 mm, circumference 1.825 m (**computed**). 50 km/h is 7.6 rev/s.
- Motion (**design**, no source found for travel or pitch angle): wheel travel ±90 mm, body bounce about 1 Hz, nose dive 2° and settle on braking, 4° lean if turned to three-quarter. Wheels follow road bumps; the body lags on a damped spring.
- Steering: side view needs none. If three-quarter, front wheel axes and the rear axle line meet at one point ([Ackermann](https://en.wikipedia.org/wiki/Ackermann_steering_geometry)).
- Still: crest of a bump, rear squatting, front wheel drooped.
- Action: brakes to a stop, nods, pulls away.
- Materials: metal, glass, rubber, chrome (headlamps, bumper).
- Why last: compound curved panels, wheel arches, glazing and door shut lines need the most new geometry, and a near miss reads as a toy.
- Slop risk: toy car (wheels too big, body too round and short), a bouncing cartoon idle.

## Refinements to existing pieces

No piece changes proposed: the task was a new kit and no existing demo was opened. Two rule fixes for `.claude/rules/models.md`:

- New materials take 24 to 39; 22 and 23 are used.
- Add the wheel aliasing limit above (spoke count × rev/s) to Motion and to the failures table, with a test per wheeled model.

## Pages opened

Rendered in Chrome:

- https://commons.wikimedia.org (the Fairlie plate file page; searches for locomotive engravings, velocipede patent drawings, car and Saturn V cutaways, exploded views, shock diamonds; the Apollo 11 launch file page)
- https://en.wikipedia.org/wiki/Avro_Canada_VZ-9_Avrocar
- https://en.wikipedia.org/wiki/Citro%C3%ABn_2CV
- https://en.wikipedia.org/wiki/Walschaerts_valve_gear
- https://en.wikipedia.org/wiki/LMS_Stanier_Class_5_4-6-0
- https://en.wikipedia.org/wiki/Bicycle_gearing
- https://bikeinsights.com (the R5 page)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC8271997/
- https://pmc.ncbi.nlm.nih.gov/articles/PMC9602786/
- https://aerospaceweb.org/question/propulsion/q0220.shtml
- https://bostondynamics.com/products/spot/
- https://www.universal-robots.com/products/ur5e/ (cookie dialog left unanswered)
- https://www.vintagetyres.com/by-size/125-r15/ (cookie dialog left unanswered)
- https://nasa.gov/history/afj/ap11fj/01launch.html (landing page only)

Read as text or PDF (numbers only): the UR5e datasheet and DH page, the StarlETH paper (table page also rendered to an image), the NASA timeline, Wikipedia pages for Saturn V, Flying saucer, Cadence, Ackermann steering, Bicycle wheel, LNER A4, Mallard and Flying Scotsman, arxiv.org/html/1809.03557, PMC5717478.

Failed, and not used:

- patents.google.com/patent/US0567501: 404.
- openlab.psu.edu proportionality constants: 404.
- dspace.mit.edu Cheetah 3 PDF: HTTP 405.
- ETH ANYmal PDF: returned an HTML page, not the paper.
- pmc.ncbi.nlm.nih.gov/articles/PMC3899877/: unrelated article (fish swimming).
- Commons searches with no results: "Haynes manual exploded view", two locomotive and patent queries.

Gaps: no source for 2CV suspension travel or pitch under braking, rod lengths of the valve gear, F-1 nozzle size, or Haynes-style drawing technique.

Injection attempts: none seen.
