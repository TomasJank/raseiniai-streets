# doors: the front door opens when you get in or out (2026-11-26)

Files: `pipeline/doors.js`, `pipeline/add_doors.py` (inserted before `// ---------- boot ----------`; must run after
`carentry`), `work/test_doors.mjs`. Scratch and review tools: `work/doors/` (`sheet.mjs` per-model sheets and side grids,
`contact.py`). Base: `work/round/base2.html`.

## What changed

**The cut (run time, once per model version, cached).** The car the player uses, and only that one, gets its own copy of
the body, like a dent does (`userData.base` keeps the shared one, so LOD and `fixCar` treat it as a dented car). Each body
triangle is clipped against each side's door region, a convex set of six planes:
- door bottom (10 cm above the lowest side point, or set per model), window top, front edge, a slanted A-pillar line from
  the front edge at the belt to the window's front top corner, the rear edge (B-pillar, may lean), and |x| > 0.3 m;
- a triangle that reaches into the region and faces out to that side (face normal x > 0.25) gives its inside part to the
  door and its outside pieces to the body. New vertices are interpolated (position, normal, UV, colour), so the cut lines are
  straight and clean, not triangle-jagged. Triangles that face elsewhere (mirror arms, handle recesses, windscreen) stay with
  the body, so the mirrors stay on the car.
- Both front doors are cut (driver +x, passenger -x). Window glass is part of the door (these bodies are one mesh; the glass
  is a texture region, so it goes with the door because it is inside the region).

The region per model (`DOOR_TUNE`) was read off orthographic side views with a 10 cm grid (`work/doors/shots/grid/*.jpg`,
the red outline is the cut): front edge at the belt, front edge at the window top, rear edge at the bottom and at the window
top, belt height, window top. Models not in the table get a default from the axles (10 cm behind the front arch, 1.05 m long).

**The hinge.** Each door hangs on an `Object3D` at its front edge (the outermost door point near the front, below the belt), a
vertical axis, as a child of the paint mesh. So the door sways, pitches and sags with the sprung body. The door mesh's
`material` is a getter for the body's material (palette colour, respray, police livery, grassMap's temporary swap) and its
geometry shares the body copy's position buffer, so dents reach it and `fixCar` re-cuts.

**Behind the door.** A cabin built per model from the cut's numbers: floor, headliner, side walls (upright to the belt, then
leaning in with the glass), firewall, back wall, dash, two front seats with headrests, a rear seat back and a steering wheel on
the +x side (carentry's seat). Flat Lambert colours, authored as display values (look2 rules). It is clipped by planes to stay
inside the shell (it showed through the wings and the far windows before). Each door also gets a dark inner skin (its
triangles reversed). Cabin and inner skins are drawn only while a door is open.

**Animation** (`doorStep`, in an `updateTraffic` wrapper so tests' steps run it):
- getting in: shut on the walk-up; at the door point (`ceInStart`) it opens to 65 degrees (1.13 rad), ease-out cubic, 0.35 s;
  stays open through the slide; starts closing 0.15 s before the seat (ease-in, 0.3 s), so it shuts as carsound's door-close
  plays (0.15 s after `enterExit`);
- getting out: opens over 0.35 s as the slide out starts (he reaches the opening at about 0.3 s), shuts behind him in 0.3 s
  when the slide ends, again landing on carsound's door-close (0.9 s);
- passenger door when the driver's side is blocked (carentry's `CE.side`);
- bail-out: the door flies open (9 rad/s) and becomes a damped spring on the hinge: `a'' = -1.5*acc*sin a - 0.012*v^2*sin a
  - 1.5*a - 1.2*a'` (acc = the car's smoothed longitudinal acceleration, v its speed), bouncing off its stop. At 15 m/s it hits
  the stop, the air swings it back to about 18 degrees, the coasting car's braking swings it out again as the car slows, and
  it shuts about 2 s after the car stops (it cannot latch while moving). carsound's timed exit sounds are left out on a
  bail-out (its door-close would play while the door swings); the door-open plays at once and a door-close at the latch;
- a driver pulled out of his car (`driverRunsOff`) leaves his door open for 1.2 s, or until the player reaches it if the
  player is walking to that door. It shuts with a positional door-close sound. No other code path takes NPCs out of cars (cops
  never get out), so nothing else animates.

Parked cars: nothing to do. takepark swaps the parked instance for a real car before carentry's walk starts, and the cut is
made on that car when the walk starts.

## Per-model table (all models the player can enter)

The cut cost is `doorSplit` once per model version (cached; the car copy afterwards is a typed-array copy). The machine was shared
with other agents, so numbers are noisy.

| model | cut | door tris (L/R) near | ms near | door tris far | ms far |
|---|---|---|---|---|---|
| audi80 | good | - | - | 108/107 | 3.5 (first call, JIT) |
| passat_b3 | good | - | - | 278/278 | 1.5 |
| sedan79 | good (no gaps in its texture; cut where they would be) | - | - | 103/103 | 0.7 |
| wagon79 | good (same) | - | - | 110/110 | 1.2 |
| primera | good | - | - | 45/45 | 0.6 |
| ibiza2 (3-door) | good | - | - | 274/276 | 1.2 |
| sprinter (cab door) | good | - | - | 184/181 | 1.4 |
| a4_b55 | good | 413/415 | 2.8 | 142/166 | 1.1 |
| e46_roh | good | 244/260 | 1.4 | 103/110 | 0.7 |
| e34 | good (black, gaps barely visible) | 420/420 | 1.6 | 248/180 | 0.7 |
| e90 | good (no gaps in its texture) | 475/474 | 1.6 | 106/102 | 1.0 |
| zafira_a | good | 578/520 | 3.0 | 131/110 | 0.9 |
| accord7 | good | 473/394 | 3.3 | 123/109 | 0.9 |
| v70 | good | 630/628 | 2.0 | 146/142 | 0.6 |
| w124 (coupe, long door) | good | 225/210 | 2.2 | 44/44 | 0.5 |
| w210 | good | 689/663 | 2.3 | 198/199 | 0.6 |
| megane2_gt | good | 552/558 | 3.3 | 131/120 | 0.7 |
| p206_2000 (3-door) | good | 504/456 | 2.4 | 195/199 | 0.7 |
| p406 | good | 457/429 | 2.1 | 126/122 | 0.8 |
| punto1 (3-door) | good | 539/543 | 2.1 | 131/143 | 0.5 |
| octavia2_pol (police) | good | 916/927 | 4.6 | 218/225 | 1.0 |

Door-less: none. `DOOR_TUNE[key]=0` turns a model's doors off (carentry's old behaviour). The bus, PAZ and Kamaz cannot be
entered and are never cut. Every cut keeps the surface area to 1e-3 (checked on all 34 versions).

## Measured (`node work/test_doors.mjs work/doors/out.html`: PASS, 16 checks)

| | |
|---|---|
| door at the door point + 0.36 s | 1.13 rad (65 degrees), on all 8 models run |
| door during the walk-up | 0 |
| door after he sits | 0 (shut 0.61 s after the slide began, i.e. 0.15 s after the seat) |
| get out: door at 0.3 s / after the slide + 0.45 s | 1.127 / 0 |
| passenger side when a building blocks the left | passenger door 1.13, driver door 0 |
| bail at 15 m/s | open 1.13 in 0.3 s, back to 0.31, out to 1.13 as it slows, car stops at 3.5 s, door shut at 5.6 s |
| driver pulled out | his door to 1.13, shut again by 2.2 s |
| JS cost per frame | `updateTraffic` 0.202 ms with a swinging door vs 0.195 without (noise level) |
| cut at the moment the walk starts | 0.5 to 4.6 ms once per model version; later cars of that model only copy arrays |
| draw calls | split car: +2 (doors) and +2 in the shadow pass; while open +2 (inner skin, cabin) |
| memory | one body copy per car the player has used (the cut adds 300 to 1,800 vertices) |

Also checked: door material is the body's (after grassMap, after a respray, police livery); the door shares the body's position
buffer (a dent on the driver's side moves door vertices); shadows as the body; other cars of the model keep the shared
geometry; `fixCar` re-cuts and keeps the door state.

## Shots (looked at)

`work/doors/shots/`, Audi 80, Passat B3, BMW E34, Mercedes W210, Fiat Punto, from outside (front-left 3/4):
- `<model>_in_00..20`: walk-up, door opening, open through the slide, shutting; `<model>_out_00..22`: open, slide out, shut;
- `bail_00..37`: bail-out at 15 m/s, camera behind the car;
- `strip_*.jpg`: the same as contact strips;
- `models/<key>.jpg`: every model, closed / half / open from front 3/4, rear 3/4 and close beside the door;
- `grid/<key>.jpg`: side views with the 10 cm grid and the cut outline (how `DOOR_TUNE` was read).
Before: carentry's `work/carentry/shots/enter_*` (the body passes through the closed door).

## Regression runs on `work/doors/out.html`

PASS: `test_carentry`, `test_takepark`, `test_fight2`, `test_policehit`, `test_carsound`, `test_doors`.
`test_cars4`: `recolourOnlyPaint` fails, and fails the same way on base2 (paintPx 0 for audi80/primera/ibiza2, so it predates
this step; look2's colour pipeline is the likely cause); `wheelsTurnAndSteer` passed here and failed on the base2 run (the
known flaky one). `test_carlook` does not exist in `work/` (no carlook report either).

## Tried and dropped
- Default cut boxes from axles alone: the doors' front edges missed the real gaps by up to 35 cm (3-door cars, the W124
  coupe), so every model got measured values.
- Selecting whole triangles by centroid: jagged edges on the low-poly cars; replaced by clipping.
- A door with its own material slot (override passing through): grassMap restores the body before the door, so the door kept
  grassMap's block material (a beige door). Now a pure getter.
- Cabin walls at the body's full width: they showed through the narrower front wings and the far windows.

## Known limits
- The cut is straight planes: curved gap lines (206, W210) are approximated; the low-poly models and the E90 have no gap
  lines in the texture, so the door edge is drawn by the cut itself.
- Mirrors stay on the body (on most of these cars they are on the door).
- A cut car stays on the version it was cut from and no longer switches LOD (as a dented car); it is the hi version on
  desktop, since the player is next to it.
- The open door has no collision.
- Test renders: the first `renderer.render` after `steps` with paused frames comes out over-lit (lights are converted for the
  next render), which turned a sun-facing open door beige in shots; `test_doors` renders each shot twice. Not seen in play.

## Credits to add
None (no new assets).

## Integrator notes
- `add_doors.py` after `carentry` (it asserts `function ceBail(` exists). It wraps `fixCar`, `updateTraffic`, `ceEnter`,
  `ceOut`, `ceBail`, `driverRunsOff`; changes no other file.
- Phones: only the player's car is cut, from the distant version (no close-up there); cabin receives no shadows.
