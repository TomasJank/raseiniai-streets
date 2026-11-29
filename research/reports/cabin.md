# cabin: car interiors, see-through glass, door hold, closed underbodies (2026-11-27)

Owner items: "mašinos vidus atrodo labai blogai" (the cabin behind an open door was black boxes, a floating black arc for a wheel,
a black slab for the door's inside) and "mašinų dugnai permatomi" (a car on its roof showed the road through its underside).

Files: `pipeline/doors.js`, `pipeline/add_doors.py` (docstring), `pipeline/cars4.js` (interior loader, underside floor),
`pipeline/add_cars4.py` (embeds `agz_cars4_<key>_int`), `research/assets/vehicles/cars4/convert.mjs` (`INT=1` interior export),
new `pipeline/cars4/<key>_int.bin` (9 models), `work/test_doors.mjs`. Scratch: `work/cabin/` (`build.sh` = pipeline/build.sh's
order on a snapshot of pipeline/ taken at 13:40, so other agents' edits in flight stay out; `shots.mjs`, `srcview.mjs`,
`intview.mjs`, `tests2.sh`). carpaint.js, carentry.js, gvpoker/gvidas untouched.

## What changed

**Interiors from the downloads.** `srcview.mjs` cut the roof and near side off every source GLB (`work/cabin/src/*.jpg`,
`work/cabin/sheet_src*.jpg`). Real interiors: A4 B5.5, Accord, E34, Megane, Octavia (police), 206, 406, W210, Zafira, V70.
None or unusable: Audi 80, Passat B3, Ibiza, lowpoly sedan/wagon, Primera, Sprinter, E46 (boxes), E90 (boxes), W124 (springs only),
Punto (black blocks). `INT=1 node convert.mjs keys` (`INT=n` sets the triangle budget, default 3000) renders the same outside views
convert's own culling uses, takes what no view sees (glass opaque) inside the cabin box, colours it per vertex from its texture,
welds and reduces it (meshopt, attributes kept) and writes `<key>_int.bin` only (deflated: i16 mm positions, i8 normals, u8 rgb,
u16 index). Shipped at 4000 triangles: a4_b55, accord7, megane2_gt, octavia2_pol, p206_2000, p406, w210, zafira_a, v70
(31-53 KB each, 392 KB raw, 523 KB in the page). E34 was dropped (its crop of a multi-car file leaves long spikes).
cars4.js unpacks them 4.5 s after boot, not on phones (`F.int`); doors.js swaps the built cabin for it when it arrives, drops what
lies in the front doors' openings, and builds the door cards in the colour of the download's own door panels.

**Built interiors (every other model, phones, and before the download's arrives).** From the cut's numbers and a field of the
shell's inside (5 cm cells sampled over every triangle: half width by z/y, windscreen and rear window by x/y, roof by x/z), so the
linings follow each body: carpeted floor and footwells, side trim below the belt behind the doors, headliner following the roof
from the rear seat to the windscreen's top, dash from the knees to the windscreen with a binnacle over two gauges, centre stack
with radio, glovebox; front seats with bolstered cushion and backrest, velour inserts, headrests on posts; a rear bench with two
headrests; a parcel shelf; tunnel, gear lever with knob and gaiter, handbrake; steering wheel (rim, hub, three spokes, column)
26 degrees off upright at carentry's seat (x = 0.2 w, z = door rear edge + 0.4). Palettes (by car): grey, beige, blue-grey
two-tone velour. 4,644 triangles, one draw call.

**Door cards and edges.** The door's own skin below the belt, 1.5 cm in, reversed, in the card colour, with armrest, pull handle,
map pocket, chrome handle and a black belt strip. The window frame above the belt shows the paint's inside. The door's outline is
turned 7 cm into the car in the body's material (the open door shows its thickness in its colour). Body triangles lying wholly
inside a door's region now go with the door (on the W124 and Punto a pane stayed floating in the opening).

**Lighting.** The cabin material: sun x0.7, sky light grey (not the sky's blue), no shadow receive (the shell would black it out),
both sides lit. At night with the engine on (player in that car), the gauges and radio glow amber and the front of the cabin is
faintly lit (fades over 1.6 m back from the dash).

**See-through glass** (player's car and any car he used, within 30 m of the camera, desktop, perf level < 3). The body and doors
move to an unused layer and two passes over the same geometry draw them: A, carpaint's material without the glass (and, above the
belt round the cabin, the paint's inner side, so pillars and frames show from inside; shell bits left inside the cabin are dropped),
in shadows and grassMap too; B, only the glass's outward faces, transparent (alpha 0.3 face-on to 0.8 grazing) with carpaint's
tint and reflections. Glass = a dark texel above the belt, not near-horizontal, not paint (Audi 80: its mask covers the windows, so
colour alone; E34: dark paint and glass cannot be told apart, so it keeps opaque glass). `body.material` itself is unchanged
(takepark and others compare it). carpaint.js is not edited; its programs are extended at run time (`|cbA`, `|cbB` keys).

**Door after getting out.** Standing in the swing holds it open 2 s at most, then it shuts (the open-door push moves him out of
the panel as it closes); stepping clear or walking away shuts it at once, as before.

**Underbody (cars4Under).** The floor pan's width was read from vertices per 10 cm: a low-poly sill is one long edge with no
vertex in most bins, so most of the floor between the axles was missing (Passat, W124 and others: road through the middle).
Widths are now sampled along triangle edges, the floor reaches the skin at floor height, stations every 10 cm, it meets the arch
liners at xi, and it is capped by the body's own vertices within 15 cm (test_cars4's rule). Draw calls unchanged; it is in the
shared geometry, so near/far versions, parked InstancedMesh2, doors' cut copy and sinking cars all get it; carpaint leaves
u >= 2 texels alone (matte dark, as black plastic).

## Numbers

| | |
|---|---|
| page | 55,054,589 -> 55,607,495 B (+553 KB: 523 KB interiors in base64, ~30 KB code) |
| interiors (raw, deflated) | a4_b55 43.1, accord7 49.1, megane2_gt 41.5, octavia2_pol 42.6, p206_2000 49.0, p406 53.0, v70 31.1, w210 45.1, zafira_a 37.4 KB |
| built cabin | 4,644 triangles + 2 cards (~150 each), one draw call each |
| render, chase camera 1280x720-ish (960x560 page), median of 60 `gfxRender` + 1 px readback | v87 8.0-9.0 ms; out with see-through glass 8.1-8.5 ms, glass off 7.9-8.9 ms (Audi 80, A4, W124; noise on a shared machine is larger than the difference) |
| draw calls (one `renderer.render`) | +3 when the glass is on (two body passes replace one, two doors' passes, cabin, cards: 474 -> 477 on that view) |
| JS | `updateTraffic` 0.234 ms with a swinging door vs 0.208 without (noise level) |
| cut + cabin build, once per model version | far 6-17 ms, near 9-19 ms (was 0.5-4.6): the shell field and the cabin |
| underbody, flipped car from straight above over a magenta sheet (holes / footprint px, outline excluded) | v87: 1-3% on most detailed models (floor missing between the axles on low-poly ones); now 0 on 15 models, < 0.2% on 5, Passat 1.2% (see limits) |

Tests on `work/cabin/out.html` (logs `work/cabin/tests/`): test_doors PASS (new: cabinEveryModel, cabinThroughTheGlass, sourceInterior,
doorShutsAfterTwoSeconds, underbodyClosed), test_carentry PASS, test_carpaint PASS, test_takepark PASS (all checks),
test_cars4: undersideClosed and policeCar pass; wheelsTurnAndSteer fails as on v87 (`work/cabin/tests/cars4_base.log`, known flaky);
vanCollidesAlongItsLength failed once and passed on the rerun (`cars4_r.log`).

## Shots (looked at)
`work/cabin/shots/before/` (v87) and `after/`: `<model>_open` (door open close-up), `_open34`, `_chase`, `_side` (through the
windows from the chase camera and a 3/4), `_nightchase`, `_nightopen`, `_flip`, `_flip34`, `_flipside`; contact sheets `_*.jpg`.
Models: Audi 80, Passat B3, E46, W124, Punto, Ibiza (the yellow coupe: the Ibiza's own colour 0xe0ac00, a 3-door), plus
`after_src/` for A4, Accord, Megane, Octavia, 406, W210 (downloads' interiors).

## Known limits
- Glass is found by texel colour: black trim above the belt on some models turns see-through with it; very light glass texels stay
  opaque. Traffic and parked cars keep carpaint's opaque glass (no cabin is built for them).
- The built cabin is boxes (no curved seats); the downloads' interiors are reduced to 4000 triangles and lose small detail.
- Phones: built cabin behind an open door only, no see-through glass, no downloads' interiors.
- Cut cost per model version went from 1-5 ms to 9-20 ms (near versions; the shell field and the cabin build), once per model.
- First see-through frame compiles 2-3 programs (cabin, A, B) per material key.
- Passat B3: two slots by the sills (1.2% of the footprint from straight below): test_cars4's undersideClosed caps the floor at the
  body's vertices within 15 cm, and there the only vertex is an inner one. Relaxing that check's fallback would let the floor close.
- The QA bot's `cars` detector (`node work/qa/run.mjs work/cabin/out.html --tag cabin --cats car,parked --vs v87`) still reports 11
  traffic bodies with 65/65 upward rays missing. A raycast against the same body geometry at the origin hits the floor on every
  probe (Audi 80: y 0.15-0.27, faces down), and the render check above finds it closed, so the detector's moved-group raycast is
  what misses (it reports v87 the same way); worth a look on the QA side.

## Integrator notes
- Build order unchanged (doors after carentry; carpaint later patches the materials doors.js extends at run time).
- `add_cars4.py` marks `int` in the fleet entries from the files present and embeds `agz_cars4_<key>_int`.
- Regenerate interiors: `OUT=<dir>/ INT=4000 node research/assets/vehicles/cars4/convert.mjs <keys>`, copy `<key>_int.bin` into
  `pipeline/cars4/` (nothing else is written in that mode; fleet.json in OUT is a stub).
- My build used a snapshot of pipeline/ (`work/cabin/pipe`, 13:40): water3.js was mid-edit by another agent at 13:28 and broke the
  module (`Unexpected token 'function'` at `w3Index`) in a build taken then.

## Credits to add
None new (the interiors come from the same Sketchfab downloads already credited).

## v89 owner round (2026-11-27 evening)

1. **Silver saloon see-through/torn** (reproduced with real keys on v89: a taken parked P406, driven 3 s into a wall, left; `work/cabin/play89.mjs`,
   before `work/cabin/shots/play89_before/`, after `play89_after/`). The body and doors are drawn by the two glass passes, and their
   `material` setter kept whatever was assigned from outside. A save/restore of materials (grassMap-style) that saved the passes'
   "nothing" material before the glass came on and put it back afterwards left both passes invisible for good. What was left was the
   download's interior and the door edges with the real body hidden on its layer: no doors, "glass" sides, a torn shell. Now
   assigning one of our own materials clears the override. Also: shell bits wholly inside the cabin are dropped at cut time (the run-time
   discard by position also hid dented panels), dents are capped at 22 cm per vertex (3 s grinding a wall crushed bodies through the
   cabin), and the cabin and door cards dent with the shell.
2. **Accord rear window black/normal**: the glass state no longer depends on the perf level (it toggled with perf3's tiers) and has
   hysteresis (on under 30 m, off over 34 m); the stuck/unstuck pass material above made the same blink. Cabin sun 0.7 -> 0.55 and the
   downloads' interior colours x0.85 (the Accord's light grey read washed out: window luminance 105 -> 83).
3. **Player at the wheel** (`pipeline/carentry.js`, minimal): while driving, `hidePed` for the player poses him in the driver's seat
   (seated clip, legs tucked, ducked under the roof as on the way in, carried by the body's sway), hands to the rim at ten to two
   (elbows down and out), head turning a little with the steering; hidden in the top-down view only. The seat comes from the door
   cut's numbers without cutting the car (`DOORS.geom`), else carentry's own. Entry and exit sequences unchanged.
4. **One-colour cars**: convert.mjs `trim: 1` (models.json: audi80, primera, e46_roh, the single-texture models whose grey paint bins
   took the lamps, grille and trim): the nose's lamp/grille band, the tail lamps and the mirrors are never paint, and the ends' upright
   faces (bumpers) are paint only within a narrow lightness of it. `MASKONLY=1` rewrites just the masks (old ones in `work/cabin/mask_old/`).
   Lamp-quad faces recoloured: audi80 0.40 -> 0, primera 0.63 -> 0, e46 0.09 -> 0. Shots `work/cabin/shots/_trim.jpg` (before/after,
   front and rear of each), others checked `work/cabin/shots/_trim2.jpg` (A4, Accord, Punto, V70 fine).

New checks: test_doors `glassNeverOnPaint`, `windowSteady_*` (60 real frames beside Accord, Audi 80, 406: no state flips, window
luminance steady), `lampsNotPainted`; test_carentry `seatedAtTheWheel` (5 models). Runs on work/v89/out.html: test_doors, test_carentry,
test_carpaint, test_takepark, test_breakables PASS; test_cars4: wheelsTurnAndSteer (fails on v87 too) and vanCollidesAlongItsLength
(flaky, passed on reruns). Driver shots: `work/cabin/shots/driver89/` (`_dchase`, `_dwin`, night `_dnchase`, `_dnwin`; sheet `_d.jpg`).
