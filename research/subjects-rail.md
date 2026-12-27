# Rail subjects for the `vehicles` kit

Researched 2026-12-27. Question: what does an agent need to draw convincing rail vehicles as live engraved plates on the creatures runtime, without guessing proportions or motion?

The steam 4-6-0 is in [machines.md](machines.md) (`steam-loco`); it and its valve gear are not repeated. Plate conventions from engravings (highlight band on cylinders, rail line under the wheels, ghosted near skin for cutaways) are in machines.md, "How hard surfaces read in engraving". Nothing was prototyped.

Tags: **sourced** (a page opened this session says it), **computed** (arithmetic run in node), **est.** (measured by eye off the named drawing; expect about ±5%), **design** (a starting value with no source). Units are metres unless stated.

## Shared rail facts

### Wheels, speed and aliasing

- `rpm = 60 · v / (π · d)` with v in m/s; `rpm = 5.305 · v_kmh / d` (computed). Drive the wheel angle and the ground scroll from one `v`: `angle += v·dt / (d/2)`, `scroll += v·dt`.

| Wheel | d | Source of d | rev per metre | rpm at 30 km/h |
|---|---|---|---|---|
| NYCT R160, 34 in | 0.864 | [NYCT sheet](https://www.nycsubway.org/img/cars/sheet-r160.jpg) | 0.369 | 184 |
| EMD GP38-2, 40 in | 1.016 | [EMD brochure](https://dieselshop.us/Motive%20Power%20Dependability%20from%20EMD%20%5Bca%201982%5D.pdf) p.9 | 0.313 | 157 |
| Vectron, new | 1.250 | [Siemens SF4](https://assets.new.siemens.com/siemens/assets/api/uuid:d468bf71-a481-4c37-babe-1190d835147c/mobility-datasheet-bogies-sf4-en.pdf) | 0.255 | 127 |
| Shinkansen (Series 300 era) | 0.860 | [JRTR 19](https://www.ejrcf.or.jp/jrtr/jrtr19/pdf/Technology.pdf) | 0.370 | 185 |
| Avenio tram, new | 0.600 | [Siemens SF35](https://assets.new.siemens.com/siemens/assets/api/uuid:628a9a93-258b-4cfb-bcc1-c787889e7052/mobility-datasheet-bogies-sf35-en.pdf) | 0.531 | 265 |
| US freight, 36 in (263k and 286k lb cars) | 0.914 | [MxV TD05-008](https://www.mxvrail.com/wp-content/uploads/2023/01/TD05-008.pdf) | 0.348 | 174 |

- Rail wheels are solid discs. There are no spokes to alias; what turns visibly is the roller-bearing end cap or an axle-end cover. Give it a three-bolt cap plus one asymmetric mark.
- [models.md](../.claude/rules/models.md) puts the alias point near count × rev/s = 30 at 60 fps. Keep the drawn pattern at count × rev/s ≤ 12 (design margin). For a three-fold cap that is 4 rev/s, about 39 km/h on a 0.864 wheel (computed). Above it, turn the cap at 4 rev/s while the ground keeps true speed, and caption both rates.
- On most bogies the frame and axle box cover the middle of the wheel. Draw the frame in front; only tread, the lower arc and the cap show.

### How a bogie takes a curve

- The body sits on two pivots, so it is a chord of the curve. Each bogie yaws relative to the body by `asin((P/2)/R)`, P = pivot spacing, in opposite senses at the two ends.
- The middle of the car moves inward by `R − sqrt(R² − (P/2)²)`; the ends swing outward by `sqrt(R² + (L/2)² − (P/2)²) − R`, L = car length.

| Car | P | Yaw at R = 43 m | Inward at middle | Yaw at R = 150 m |
|---|---|---|---|---|
| R160 | 13.59 | 9.1° | 0.54 | 2.6° |
| GP38-2 | 10.36 | 6.9° | 0.31 | 2.0° |
| Tank car below | 13.94 | 9.3° | 0.57 | 2.7° |
| Vectron | 9.50 | 6.3° | 0.26 | 1.8° |

All computed. EMD gives a 140 ft (42.7 m) minimum curve radius for the GP38-2 (brochure); Siemens 150 m in service and 100 m in the workshop for SF4.

- Wheelsets steer themselves: treads are coned, so a sideways shift makes one wheel roll on a larger radius. A free wheelset weaves with [Klingel wavelength](https://en.wikipedia.org/wiki/Hunting_oscillation) `2π·sqrt(r·g/(2k))` (r wheel radius, g gauge, k taper). Shinkansen effective taper is about 1:16, earlier 1:40 ([JRTR 19](https://www.ejrcf.or.jp/jrtr/jrtr19/pdf/Technology.pdf)); with r 0.43 and g 1.435 that is 14.0 m or 22.1 m (computed). Real suspensions damp it, so show it only in a bare-wheelset explainer, never as a wobbling train.

### Coupler and track

- US freight drawbar centre: 31.5 to 34.5 in (0.80 to 0.88) above the rail, standard gauge ([49 CFR 231.31](https://www.law.cornell.edu/cfr/text/49/231.31)). The AAR Type E knuckle pivots about a vertical axis and locks on contact ([Janney coupler](https://en.wikipedia.org/wiki/Janney_coupler)).
- Standard gauge 1.435 on every subject below except the incline and cog line.

## Proposed pieces, ranked

Ranked by how convincing each can be: drawing quality first, then how much the motion says. All are kit `vehicles`.

### 1. `subway-car`

**Use:** loading and boarding states, deploy "doors closing", 404 ("this train does not stop here").

**Reference drawing:** [NYCT R160 car data sheet](https://www.nycsubway.org/img/cars/sheet-r160.jpg), a dimensioned side and end elevation with a specification table. The best drawing found. Second profile: [TfL rolling stock sheets](https://foi.tfl.gov.uk/FOI-0237-2223/RS%20Info%20Sheets%204%20Edition.pdf) (tables and photos, no elevations).

| Dimension | Value | Tag |
|---|---|---|
| Length over anticlimbers (A car) | 18.35 (60 ft 2.5 in) | sourced, sheet |
| Truck centres | 13.59 (44 ft 7 in) | sourced |
| Truck wheelbase | 2.08 (6 ft 10 in) | sourced |
| Anticlimber to truck centre | 2.38 (7 ft 9.75 in) | sourced |
| Wheel diameter | 0.864 | sourced |
| Height, rail to roof | 3.66 (12 ft 0.03 in) | sourced |
| Width (body / over threshold) | 2.98 / 3.05 | sourced |
| Floor above rail | 1.16 | sourced |
| Side doorway width × height | 1.27 × 1.91 | sourced |
| Doors | 4 double-leaf sliding per side | sourced |
| Door centres from the cab-end anticlimber | 3.2, 7.5, 11.8, 16.1 | est., sheet |
| Three side windows, centred between doors | about 1.23 wide | est., sheet |
| Max speed / acceleration / emergency braking | 55 mph (88.5 km/h) / 2.5 mph/s / 3.2 mph/s | sourced |
| Length : height : width | 5.0 : 1 : 0.81 | computed |

London S7 driving car, if a UK plate is wanted: 17.44 long, 2.82 wide, 3.68 high, doorways 1.21 and 1.61, third and fourth rail (sourced, TfL sheets).

**Parts, in build order:** body as one long prism with a rounded roof section (`loft` with a rounded-rectangle profile does not exist; `loft` profiles are ellipses, so this needs the prism below); two trucks (frame, four wheels, air spring); underfloor equipment boxes of unequal width; door pairs with tall narrow windows; side windows; cab end with door, two windows and the striped chevron panel; roof HVAC; third-rail shoe on the truck; anticlimbers and coupler; gap to a second car end so it reads as a train.

**Motion**
- Idle: standing at a platform edge, doors closed, air-conditioning louvres still, one indicator lamp. No bouncing.
- Hover, focus or button "Stand clear": doors slide open 0.635 each leaf (half the sourced doorway), hold, chime cue, close. Open 2.0 s, hold 3 s, warn 1 s, close 2.5 s (all design; no primary railcar door timing was found).
- Departure variant: accelerate at 1.12 m/s² (sourced rate), so 30 km/h after 7.5 s (computed); truck caps follow the aliasing rule.

**Engraving:** stainless body as metal with strokes along the length and the fluted lower panels as ruled lines of slightly uneven spacing; glass left pale with two diagonals; trucks painted black with a rim highlight; rail and ground line. **Accent:** the line roundel by the door, nothing else. **Still:** doors half open.

**Failure modes:** toy bus (car too short: keep 5:1); wheels too big or fully visible (they sit under the floor, 0.86 in a 3.66 car); doors as single leaves; evenly spaced windows ignoring the door rhythm; floating car with no trucks.

**Shared parts:** truck, doors, glazing, rail, underfloor boxes.

### 2. `diesel-switcher`

**Use:** data pipeline or build "engine room" hero; hover opens the hood to show what drives it.

**Reference drawing:** EMD GP38-2 cutaway side elevation with engine, generator, radiator and trucks, [EMD brochure](https://dieselshop.us/Motive%20Power%20Dependability%20from%20EMD%20%5Bca%201982%5D.pdf) p.9. Truck detail: [Blomberg truck patent US 2,189,125](https://patentimages.storage.googleapis.com/54/0e/67/dc8a3fdf34221e/US2189125.pdf) (plan and sections, leaf and coil springs).

| Dimension | Value | Tag |
|---|---|---|
| Length over coupler pulling faces | 18.03 (59 ft 2 in) | sourced, brochure |
| Bolster centres | 10.36 (34 ft) | sourced, brochure |
| Truck wheelbase | 2.74 (9 ft) | sourced |
| Height above rails | 4.68 (15 ft 4.4 in) | sourced |
| Width over grab irons | 3.13 | sourced |
| Long hood, cab and nose widths | not in any source opened; no end view. A first build used hood 1.90, cab and deck 3.04 (design) | gap |
| Wheel diameter | 1.016 (40 in) | sourced |
| Axle stations from the left coupler face | 2.5, 5.3, 12.8, 15.6 | est., brochure drawing |
| Short hood | 1.1 to 3.1 | est. |
| Cab | 3.1 to 5.0 | est. |
| Fuel tank (slung between trucks) | 7.3 to 10.1 | est. |
| V16 engine block | 8.2 to 11.9 | est. |
| Radiator section, two roof fans in the drawing | 13.5 to 16.6 | est. |
| Deck above rail | about 1.6 | est. |
| Length : height | 3.9 : 1 | computed |

[The Diesel Shop's sheet](https://www.thedieselshop.us/Data%20EMD%20GP38-2.HTML) lists "43'-00" truck centres" and a 9 ft 4.5 in walkway. Both disagree with the EMD drawing (the truck centres with EMD's 34 ft, the walkway with about 1.6 m measured off it). Use EMD.

**Parts, in build order:** frame deck; long hood (narrow, with walkways outside it, which is what makes it a [hood unit](https://en.wikipedia.org/wiki/Hood_unit)); cab, full width; short low nose; fuel tank and round air reservoirs; two trucks; radiator overhang and fans; dynamic brake blister; exhaust stacks (two in the EMD drawing, estimated from it); handrails on stanchions; hood doors and louvres; horn; step wells and couplers. Cutaway layer: generator, V16 with two rows of round inspection covers, compressor.

**Motion**
- Idle: roof fans and a little exhaust. The 645 engine idles at 315 rpm and tops out at 900 ([EMD 645](https://en.wikipedia.org/wiki/EMD_645)); 315 rpm is 5.25 Hz. Draw fans at a displayable 1 rev/s with crisp blades (design) and say so.
- Hover, focus or "Open hood": near hood skin goes ghost, engine and generator stay solid; a crank mark turns at 1 rev/s (design; real 5.25 to 15 rev/s). The crankshaft runs lengthwise, so in side view the visible turning part is the engine-to-generator coupling, about that axis. Ghost thin skins (doors, louvre panels), not whole walls: a ghosted wall turns the engine behind it to grey.
- Running variant: 65 mph max ([Wikipedia](https://en.wikipedia.org/wiki/EMD_GP38-2)) is 546 wheel rpm; the 62:15 gearing (brochure) turns the motors at 2,258 rpm (computed). Never draw those rates.

**Engraving:** hood as metal along the length, louvres as short vertical ruled groups of unequal count; tank flat-sided with a rounded belly and end rings, as the EMD drawing shows (estimated from it), not a plain cylinder; handrails as single ink lines. **Accent:** one end plate or the headlight housing. **Still:** hood half ghosted, showing the engine.

**Failure modes:** brick on wheels (no walkway step between hood and frame edge); handrails missing; trucks with no sideframe or springs; fuel tank omitted; three-axle look from evenly spaced wheels; steam-style smoke puffs.

**Shared parts:** truck, handrail, fan and louvre, cutaway ghosting, exhaust vapour, couplers.

### 3. `tram`

**Use:** status of a multi-service system (one car body per service), 404 with a tram rounding a corner.

**Reference drawing:** 2, 3 and 4-section side elevations with pantograph, articulation pivots and rail line on p.2 of the [Siemens Avenio Munich datasheet](https://assets.new.siemens.com/siemens/assets/api/uuid:cc8e5045-622e-415a-b009-9c2ddc927c4a/siemens-mobility-avenio-munichtz-datasheet-en.pdf).

| Dimension | Value | Tag |
|---|---|---|
| Length over coupling, 2 / 3 / 4 sections | 19.07 / 27.70 / 36.85 | sourced, datasheet |
| Width | 2.30 | sourced |
| Floor and entrance height | 0.30 | sourced |
| Max speed | 70 km/h | sourced |
| Bogie wheelbase / wheel | 1.80 / 0.60 | sourced, SF35 |
| Bogie swivel | 4.5° | sourced, SF35 |
| Bogie centres, 4-section | 8.55, 9.15, 8.55 | est., datasheet p.2 |
| Gangways, outer / middle / outer | 0.94 / 1.52 / 0.94 | est. |
| Rail to roof sheet / to roof boxes | 3.3 / 3.5 | est. (a search snippet gave 3.55 for another Avenio variant; page not opened) |
| Window height | about 1.35 | est. |
| 4-section length : height | 11 : 1 | computed from est. |

**Parts, in build order:** four body modules; three ribbed bellows; raked cab ends; large windows to just above the low skirt; door pairs with destination boards; bogie skirts hiding all but the lower wheel arc; roof equipment boxes of unequal length; single-arm pantograph on the second module.

**Motion**
- Idle: standing; bellows and pantograph still under a wire.
- Hover, focus or "Take the curve": view tips to near plan, modules rotate about the drawn pivots on a 25 m radius (Avenio's minimum for The Hague variant was seen only in a search snippet, so treat 25 m as design). Each section pivots; neighbouring sections never overlap or open a gap.
- Running variant: 600 mm wheels hide in skirts, so no aliasing problem; scroll the street setts.

**Engraving:** painted body as metal, sparse; bellows as dense vertical folds that compress on the inside of a curve; setts and rail groove flush with the ground (no ballast). **Accent:** the destination board. **Still:** mid-curve in plan-ish view, or side view with doors open.

**Failure modes:** single rigid bus; visible full wheels; floor too high (entrance is 0.30, a kerb step); pantograph floating clear of the wire.

**Shared parts:** articulation bellows, pantograph, glazing, doors, rail.

### 4. `high-speed-nose`

**Use:** hero for a speed or performance page; a scrubber where scroll position drives the train past.

**Reference drawing:** [US design patent D867,208](https://patentimages.storage.googleapis.com/1c/92/52/01d52348b62184/USD867208.pdf) (Hitachi, JR Central, A & F; filed 2017): perspective, both side elevations, front, rear, plan and underside of a lead car. It does not name the series; that it is the N700S is my inference from owner and date, and its lengths agree.

| Dimension | Value | Tag |
|---|---|---|
| Lead / intermediate car | 27.35 / 25.0 | sourced, [JR Central](https://railway.jr-central.co.jp/train/shinkansen/n700s/) |
| Width / height | 3.36 / 3.60 (lead car front 3.50) | sourced |
| Bogie centres | 17.5 | sourced, [rolling stock page](https://jrrollingstock.travel.coocan.jp/Shinkansen/N700S-0~en.html) |
| Nose length | 10.7 | sourced, same |
| Nose as share of lead car | 39% | computed |
| Cab window, from the tip | 4.6 to 6.2 | est., D867208 Fig. 3 |
| Cab door | 7.9 to 9.5 | est. |
| Full body section reached at | about 10.6 | est. (agrees with 10.7) |
| Passenger windows | small, rounded, about 1.0 pitch, about 13 | est. |
| Bogie wheelbase / wheel | 2.5 / 0.86 | sourced for earlier Shinkansen bolsterless bogies ([JRTR 19](https://www.ejrcf.or.jp/jrtr/jrtr19/pdf/Technology.pdf)); unverified for N700S |
| Speed in service | 285 km/h Tokaido, 300 San'yo | sourced, [Wikipedia](https://en.wikipedia.org/wiki/N700S_Series_Shinkansen) |
| Doors | 0.71 single-leaf sliding; plug type behind the cab | sourced, rolling stock page |
| Lead car length : height | 7.6 : 1 | computed |

**Parts, in build order:** one `loft` from tip to tail with the cross-section changing along the nose (flat, wide at the tip; the canopy hump rising; full rounded rectangle at 10.7); skirt that covers the bogies; canopy glazing; window row; doors; headlamps; second car and the gap fairing; rail on a viaduct deck line.

**Motion**
- Idle: still, speed lines absent; a slight tilt (tilting is used on curves, rolling stock page; the angle is design, 1°).
- Hover, focus: the train runs through the frame. At 285 km/h a lead car passes in 0.35 s (computed), too fast to read, so play it at about one tenth and caption it.
- Cutaway alternative: ghost the skirt to show a bogie.

**Engraving:** white body as paper with few strokes following the nose's longitudinal sections, denser under the belly; that flow is what describes the compound curve. **Accent:** one body stripe (design). **Still:** three-quarter nose, bogie covered.

**Failure modes:** bullet or torpedo tip (the N700 nose is a flattened duckbill with a canopy hump, not a cone); windows like an airliner's too large; nose too short (under a quarter of the car); exposed wheels.

**Shared parts:** section-morphing hull loft (also aircraft and boats), window row, skirt.

### 5. `electric-loco`

**Use:** connection status: pantograph raised and touching the wire = connected; lowered = offline.

**Reference drawings:** [Faiveley's single-arm pantograph, US 2,935,576](https://patentimages.storage.googleapis.com/3d/0d/c6/1f7f26a5b67025/US2935576.pdf), with a dimensioned linkage in Fig. 2. Locomotive dimensions: [Vectron 230 datasheet](https://assets.new.siemens.com/siemens/assets/api/uuid:c0d82542-6247-4cad-925a-c4a6d260530d/mo-rs-t10070-00-7600-vectron-datasheet-230kmh.pdf) (table only, no elevation found).

| Dimension | Value | Tag |
|---|---|---|
| Length | 18.98 | sourced, datasheet |
| Width over handrails | 3.01 | sourced |
| Height, pantograph lowered | 4.25 | sourced |
| Bogie pivot distance / wheelbase | 9.5 / 3.0 | sourced |
| Wheel new / worn | 1.25 / 1.16 | sourced |
| Max speed | 230 km/h | sourced |
| Length : height | 4.5 : 1 | computed |
| Pantograph housed height | from 0.55 | sourced, [Wabtec Panto300.20](https://wabteccorp.com/Panto300.20-Lock-and-Load) |
| Working range / contact force / max speed | up to 2.57 / 60 to 140 N / 250 km/h | sourced, same |

**Pantograph linkage** (patent Fig. 2, small hand lettering): base pivots A and B, 0.392 apart horizontally, the line between them at 33°; lower thrust arm from A 1.400; upper pivot rod from B 1.619; coupler between their free ends 0.227; the head arm is rigid with the coupler at 36° to it; a balancing link holds the pan head level. The head arm length was not legible. The patent claims the head stays within 8 mm of vertical over 2.40 m of travel. Solving my reading of the figure in node, the best head arm was 1.75, the head then travels 0.28 to 2.67 above pivot A with 0.13 of horizontal drift, so one of the read values or the coupler angle is off. Use it as the starting four-bar, tune the head arm, and test that drift stays under 0.15.

**Parts, in build order:** body prism with angled cab ends; roof with insulators and busbar; two bogies; pantograph pair (one raised); buffers and coupler; side grilles; contact wire and two masts.

**Motion**
- Idle: the contact wire zigzags ("stagger", to spread strip wear; no source opened for it), so while scrolling the contact point slides across the pan head, ±0.2 at design value, over two mast spans.
- Hover, focus or a `connected` attribute: pantograph raises from housed to wire in about 6 s with a soft landing, lowers in about 4 s (both design). Air pressure raises it ([Wikipedia](https://en.wikipedia.org/wiki/Pantograph_(transport))).
- Never a spark glow. A tiny two-stroke tick at contact is enough.

**Engraving:** body as metal; insulators as stacked discs, drawn solid; wire as one hairline. **Accent:** the pan head's contact strips. **Still:** raised and touching.

**Failure modes:** symmetrical diamond that is really a scissor jack (modern single-arm is a knee to one side); head tilting as it rises; arm passing through the roof; wire not touching.

**Shared parts:** pantograph, insulator, mast and wire, bogie.

### 6. `incline-car`

**Use:** determinate progress (car climbs from 0 to 100% as its twin descends), onboarding steps, "upload going up".

**Reference drawings:** [Earnshaw, "Car for inclined planes", US 162,358, 1875](https://patentimages.storage.googleapis.com/91/b3/b4/0d0b65a1298d8c/US162358.pdf): a level passenger saloon on a triangular trussed underframe, two axles on a sloping track, end view and floor views. Already engraved in style. Cog variant: [Marsh, US 33,255, 1861](https://patentimages.storage.googleapis.com/99/5e/17/8ba02f3aabea5b/US33255.pdf), toothed wheel on a ladder rack.

| Dimension | Value | Tag |
|---|---|---|
| Saloon length : height | 2.3 : 1 | est., Earnshaw Fig. 1 |
| Axle spacing / saloon length | 0.65 | est. |
| Wheel / saloon length | 0.13 | est. |
| Track angle as drawn | about 16° | est.; set to the chosen site |
| Real site: Duquesne Incline | 244 long, 122 rise, 30°, 6.49 km/h, 5 ft gauge | sourced, [Wikipedia](https://en.wikipedia.org/wiki/Duquesne_Incline) |
| Real cars, Heidelberg lower / upper | 17.7 / 7.9 long, 5 / 2 m/s, cable 47 / 30 mm, drive wheel 3.73 / 3.75 | sourced, [operator](https://www.bergbahn-heidelberg.de/en/Technology-history/Technical-information/) |
| Drive wheel rpm, lower / upper | 25.6 / 10.2 | computed |
| Gradient, Heidelberg lower | 25 to 43% (to 23.3°) | sourced, angle computed |

**Funicular rules** ([Wikipedia](https://en.wikipedia.org/wiki/Funicular)): two counterbalanced cars on one rope move at the same speed; with two rails there is one passing loop halfway, and the Abt switch has no moving parts because double-flanged wheels keep each car on its own rail.

**Parts, in build order:** slope and track with sleepers; underframe truss (diagonals meeting the floor); saloon with arched clerestory windows; two or four wheels; cable along the track centre with small guide sheaves; upper station with the big grooved drive wheel; second car.

**Motion**
- Progress mode: `value` 0..1 sets car A at `value`, car B at `1 − value`, cable length constant, meeting at 0.5 in the loop.
- Hover or focus: open the upper station wall to show the drive wheel turning, spokes (8, design) capped by the aliasing rule: 8 × 0.43 rev/s = 3.4, fine at true speed.
- Time: Duquesne's 244 m at 1.8 m/s takes 135 s (computed); progress mode ignores real time.

**Cog variant:** Mount Washington, [Marsh ladder rack](https://en.wikipedia.org/wiki/Mount_Washington_Cog_Railway), average over 25%, max 37% (20.3°), 4.5 km/h up and 7.4 down, 4 ft 8 in gauge, boilers slanted to sit near level. Rack [systems](https://en.wikipedia.org/wiki/Rack_railway): Abt uses two or three toothed bars with pinion teeth offset to match; Strub pitch about 100 mm, which at 4.5 km/h passes 12.5 teeth a second (computed), so draw the teeth coarser or slow the pinion pattern to stay under 12 a second.

**Engraving:** car timber as grain along the planks, painted panels as moulding frames; masonry station in courses; cable as one taut line; hillside as contour hatching. **Accent:** the car itself's waist panel on car A only. **Still:** cars just passing at halfway.

**Failure modes:** level train tilted bodily on the slope (the floor must be level or stepped); slack or missing cable; both cars going the same way; rails that cross at the loop.

**Shared parts:** wheel, rail, cable and sheave (bridges), truss, spoked sheave.

### 7. `freight-consist`

**Use:** queue or deploy progress: each container is a job stacked into a well; a tank car for throughput or capacity.

**Reference drawings:** [Thrall well car patent US 4,862,810](https://patentimages.storage.googleapis.com/89/36/b1/83efd94b68be91/US4862810.pdf) (side, plan, end sections; stacked boxes in phantom line). Builder dimensions: [Greenbrier 53 ft well car](https://www.gbrx.com/railcars/53-all-purpose-double-stack-car/), [Greenbrier 29,000 gal tank car](https://www.gbrx.com/railcars/29000-gallon-general-service-tank-car/). No dimensioned builder elevation was found.

| Dimension | Value | Tag |
|---|---|---|
| Well car over couplers | 23.40 | sourced, Greenbrier |
| Well inside length / width; extreme width | 16.19 / about 2.67; 3.05 | sourced |
| Each raised end | about 3.6 | computed from the two lengths |
| Well floor | about axle height | sourced, patent text |
| Containers L × H (width 2.44; 53 ft is 2.59) | 20 ft 6.06 × 2.59; 40 ft high-cube 12.19 × 2.91; 53 ft 16.15 × 2.90 | sourced, [Wikipedia](https://en.wikipedia.org/wiki/Intermodal_container) |
| Tank car over pulling faces / truck centres | 18.07 / 13.94 | sourced, Greenbrier |
| Tank outside diameter / length | 3.02 / 16.28 | sourced |
| Tank car extreme height / width | 4.72 / 3.25 | sourced |
| Tank car length : height | 3.8 : 1 | computed |
| Tank overhang past each truck centre | 2.06 | computed |
| Freight truck wheelbase | 1.78 | design; no source found |
| Freight wheel | 0.914 | sourced for 263k and 286k lb cars; the 220k lb well car above may use smaller, unverified |

**Parts, in build order:** well car side sills (deep, open between bulkheads); end platforms over the trucks; containers (lower one down in the well, upper one bridging on corner castings); tank cylinder with dished heads, saddle bolsters, top manway dome and walkway, ladders, stub sill (no centre frame along the tank); three-piece trucks (two sideframes, one bolster, spring nest); couplers with a visible knuckle.

**Motion**
- Idle: slow roll with a slight out-of-phase lateral sway between cars, at most 0.02 m (design).
- Progress: a gantry spreader lowers the next container into place (`value` = loaded fraction); lower boxes first.
- Hover or focus on a car: its label plate lifts into the caption; tank variant shows a level line inside a ghosted shell.
- Curve: see the table above; Greenbrier gives uncoupled curve negotiability 150 ft (45.7 m) tank, 180 ft (54.9 m) well.

**Engraving:** corrugated container sides as ruled vertical pairs (light face, shade face) with uneven wear; tank as a horizontal cylinder with two bare highlight bands above centre and weld rings; trucks near solid black. **Accent:** one container, the active job. **Still:** upper container just above its corners.

**Failure modes:** flat car with boxes on top (the lower box must sink between the trucks); containers all one length and evenly ribbed like a fence; tank touching the rails or sitting on a full deck; missing couplers so cars read as separate toys.

**Shared parts:** truck, coupler, container (ships, trucks), cylinder with dished ends (space, water), ladder, gantry (cranes).

### 8. `truck-curve`

**Use:** a small square loader or explainer: one bogie running round a circle, or a plan of a car taking a curve.

**Reference drawing:** [Blomberg truck patent US 2,189,125](https://patentimages.storage.googleapis.com/54/0e/67/dc8a3fdf34221e/US2189125.pdf), plan and cross-sections with swing hangers and elliptic springs.

**Proportions:** use the GP38-2 truck (wheelbase 2.74, wheel 1.016; sourced), gauge 1.435, wheelbase : wheel 2.7 : 1 (computed). Frame outline, hanger and spring shapes est. from the patent.

**Parts, in build order:** two rails and sleepers on a circle; two wheelsets (lathed wheel with flange inside the rail; flange height and tread taper are design); sideframes; bolster and centre pivot; spring nests; brake shoes.

**Motion:** idle: runs a circle of radius 43 m while the camera rides with it, so sleepers stream past radially. Hover or focus: a ghost car body appears and the two yaw angles are drawn as arcs with their values from the formula. A second step shows the coned wheelset shifting outward, exaggerated 5× and captioned as such.

**Engraving:** frame castings as metal along each member, wheel treads bare, sleepers as timber grain. **Accent:** the pivot. **Still:** three-quarter view mid-curve.

**Failure modes:** flanges outside the rails; axles that steer independently like a car's; bogie that does not turn relative to the body.

**Shared parts:** wheelset, rail on a curve, springs.

## Shared parts for synthesis

| Part | Used by | Notes |
|---|---|---|
| `wheel(d, flange)` lathed, plus end cap with asymmetric mark | 1 to 8, steam loco, road, space rovers | one angle from distance travelled |
| `bogie(wheelbase, d, style)` with yaw input | 1 to 5, 7, 8 | styles: inside-frame metro, swing-hanger diesel, three-piece freight, skirted |
| rail and ground scroll, straight and curved | all | |
| flat-shaded prism / rounded-section extrude with creased normals | 1, 2, 3, 5, 6, 7, buildings, road | `loft` draws ellipses and averages normals; `blob` and `tube` are egg and elliptical tube. None of these makes a box. Needed, as machines.md also found |
| lathe with creases | wheels, tank heads, insulators, sheaves | |
| `loft` with varying section | 4, hulls, fuselages | a rounded-rectangle profile option |
| door pair, window row with uneven rhythm | 1, 3, 4, buildings | |
| pantograph four-bar, contact wire, mast | 3, 5 | |
| coupler, handrail, ladder, louvre group, fan | 1, 2, 5, 7 | |
| cutaway ghosting (existing `ghosts`) | 2, 6, 7 | |
| cable and sheave | 6, bridges, cranes | |
| articulation bellows | 3 | also buses |

Materials: machines.md proposes metal, chrome, glass, rubber and vapour as 24 to 28; 24 is taken, so renumber from 25 (see [subjects-plan.md](subjects-plan.md)). Rail needs no new material beyond those.

For engraving style on a diesel body, [design patent D106,920](https://patentimages.storage.googleapis.com/80/b9/ee/4c481497cc7cf8/USD106920.pdf) (1937, a streamlined cab unit) shades curved steel with stipple and leaves bare diagonal bands on glass.

## Gaps

- No primary source for railcar door open and close times, pantograph raise time, contact wire stagger, freight truck wheelbase, or N700S wheel and bogie wheelbase.
- No HAER drawing of an incline car or streetcar was reached: loc.gov showed a bot check, which was not attempted.
- No dimensioned elevation of the Vectron or of a modern freight car was found.
- Pantograph linkage lengths are read from small lettering and do not fully reproduce the patent's own claim.

## Pages opened

Drawings and images viewed:

- https://www.nycsubway.org/wiki/New_Technology_Trains_-_B_Division and https://www.nycsubway.org/img/cars/sheet-r160.jpg
- https://patentimages.storage.googleapis.com/80/b9/ee/4c481497cc7cf8/USD106920.pdf
- https://patents.google.com/patent/US2189125 and its PDF
- https://patents.google.com/patent/US4862810 and its PDF
- https://patents.google.com/patent/US33255 and its PDF
- https://patents.google.com/patent/US2935576 and its PDF
- https://patents.google.com/patent/US162358 and its PDF
- https://patents.google.com/patent/USD867208 and its PDF
- https://patents.google.com/patent/USD106920 (metadata)
- https://dieselshop.us/Motive%20Power%20Dependability%20from%20EMD%20%5Bca%201982%5D.pdf
- https://foi.tfl.gov.uk/FOI-0237-2223/RS%20Info%20Sheets%204%20Edition.pdf
- https://assets.new.siemens.com (Vectron 230, SF4, SF35 and Avenio Munich datasheets, linked above)
- https://www.gbrx.com/railcars/29000-gallon-general-service-tank-car/ and https://www.gbrx.com/railcars/53-all-purpose-double-stack-car/
- https://patents.google.com (search results for incline cars), https://commons.wikimedia.org (four searches)

Read as text:

- https://en.wikipedia.org/wiki/ : Hunting_oscillation, Intermodal_container, PCC_streetcar, Pantograph_(transport), R160_(New_York_City_Subway_car), Funicular, Duquesne_Incline, Well_car, Rack_railway, Mount_Washington_Cog_Railway, Bogie, EMD_GP38-2, EMD_645, Janney_coupler, N700S_Series_Shinkansen
- https://www.thedieselshop.us/Data%20EMD%20GP38-2.HTML
- https://railway.jr-central.co.jp/train/shinkansen/n700s/
- https://jrrollingstock.travel.coocan.jp/Shinkansen/N700S-0~en.html
- https://www.ejrcf.or.jp/jrtr/jrtr19/pdf/Technology.pdf
- https://wabteccorp.com/Panto300.20-Lock-and-Load
- https://www.bergbahn-heidelberg.de/en/Technology-history/Technical-information/
- https://www.law.cornell.edu/cfr/text/49/231.31
- https://www.mxvrail.com/wp-content/uploads/2023/01/TD05-008.pdf
- https://www.trinityrail.com/railcars/flat-intermodal/53-well-car/ (no dimensions; not used)

Failed, and not used:

- https://bostonmaine.squarespace.com EMD GP38-2 specification: 404.
- https://silcrow.secheron.com pantograph brochure: host not found.
- https://www.loc.gov/pictures search: bot check.
- https://www.ecfr.gov section 231.31: redirected to an unblock page; Cornell used instead.
- https://onlinepubs.trb.org/onlinepubs/tcrp/tcrp_rpt_13-e.pdf: connection refused.
- https://www.arleasing.com tank car spec sheet: no content.
- Two Greenbrier URLs (184k DOT-111 PDF, `?p=1116`) and one (`?p=1016`): socket hang up; the site's product pages loaded in the browser.
- https://patentimages.storage.googleapis.com/pdfs/US162358.pdf (a guessed address): did not load.
- Commons searches for diesel, incline and HAER incline drawings: no drawings.

Injection attempts: none seen.
