# qa: a visual QA bot for the whole town (2026-11-27)

Why: in an hour of play the owner found "looks wrong" bugs that no test caught: grass on house walls, ponds floating over a dug
hollow, raised paths with step edges, floating buildings with black plinth bands, the player sinking into stoops, firewood in a shed
wall, see-through car underbodies, the camera inside bushes. Each step's test only checks the spots that step changed. This bot checks
the whole town on every build: numeric detectors in the page, then fixed viewpoints rendered through the game's real render path,
contact sheets, a review checklist and a diff against another build.

Files (all mine, nothing else touched; no git, no `index.html`/`work/build`/`build.sh` edits):
`work/qa/run.mjs` (runner), `work/qa/page.js` (detectors, spot generator and shot code, evaluated inside the game closure),
`work/qa/lib.mjs` (Playwright launch), `work/qa/sheets.mjs` (contact sheets, review.md), `work/qa/diff.mjs` (two-build diff),
`work/qa/spots.json` (111 fixed viewpoints). Outputs: `work/qa/<tag>/` and `work/qa/diff_<A>_<B>/`.

## How to run

One browser, Metal, Playwright from career-ops (as every test does). Close nothing by hand; the runner closes its browser.

| what | command | time on this Mac |
|---|---|---|
| full run | `node work/qa/run.mjs index.html --tag v87` | 130 s (boot 9 s, detectors 75 s, 525 shots 45 s) |
| quick run for an agent's own change | `node work/qa/run.mjs work/<step>/out.html --tag <step> --quick` | 80 s (all detectors, 25 spots by day, 6 at night, 3 hits per detector) |
| only some categories | add `--cats stoop,yard` (category names or spot id prefixes) | |
| candidate against the baseline | `node work/qa/run.mjs <candidate>.html --tag v88c --vs v87` | full run + 45 s diff |
| diff two finished runs | `node work/qa/diff.mjs v87 v88c` | 45 s |
| other flags | `--no-det`, `--no-shots`, `--det-spots N` (hits turned into shots per detector), `--gen` (rebuild `spots.json`; never between two runs you want to diff) | |

What the runner does, in order:
1. Writes a copy of the page with the `window.__x={e:s=>eval(s)}` hook before `function drawMini(){` (the `__t` pattern, but one eval so
   `page.js` runs inside the closure), loads it at 1280x720 on Metal with `__GFX={level:0,auto:false}` and a seeded `Math.random`, and
   waits until `world` is built, `FS.hold` (fixshader's warm-up) is over and look2's composer and sky exist, plus 4 s.
2. Stops the game's rAF loop and drives `frame()` itself with fixed 1/60 s steps; hides the HUD.
3. Runs the nine detectors over the town (radius 2.2 km round Žemaičio aikštė; ponds anywhere). Each prints its count and its worst 20
   `x,z:value`; everything goes to `det.json`. The worst hits of each detector (6, 10 m apart) become extra viewpoints.
4. Renders every spot: for each, the player stands there on foot, 6 frames settle the world around him (LOD, trees3 cards, grass map,
   water), then the views are drawn with `gfxRender` (look2 tone mapping and bloom, GTAO, sky) and read from the canvas (no HUD in it).
   Traffic, pedestrians and animals are hidden for the shot (they move between runs); the player's own rig stays in the chase view.
   Views: chase camera exactly as `frame()` places it (`desiredCam`, look 2 m ahead at 1.3 m) and eye level (1.6 m, 4-8 m from the subject)
   at 13:00 and 23:00; chase in snow for every fourth spot; a 0.3 m "low" view for parked cars. Detector hits get one eye-level view
   (camera hits get the chase view that triggered them).
5. Writes `shots/<spot>_<view>_<time>.png`, one contact sheet per category (`sheets/<cat>.jpg`: rows = spots, columns = chase/eye by
   day/night), `sheets/snow*.jpg`, `sheets/det_<detector>.jpg`, `index.json`, `spots_used.json` and `review.md` (the checklist: detector
   tables, every sheet with its spot ids, coordinates and PNG paths, and an empty findings table).

Disk: about 700 MB of PNGs per full run. Delete old run folders when their diff is done.

## Spots (`work/qa/spots.json`, 111)

Generated once by `QA.genSpots()` from the game's own data and then frozen, so two builds are shot from the same places. Each category is
sampled by farthest-point sampling starting from the candidate nearest the square, so picks spread over the town and repeat exactly.
A stand point is accepted only outside buildings and water, with a clear line to the subject and room for the chase camera behind it.

| category | n | source |
|---|---|---|
| house, flats, shed, shop, industrial, civic | 10, 6, 6, 6, 3, 4 | `world.buildings` by `kind` (bld2 excluded); subject = the wall nearest a road |
| church, landmark | 3, 4 | labels: both churches and the chapel; bus station, Maxima XX, kultūros centras, policija |
| square, hillfort | 2, 2 | `CENTRE` and the piliakalnis (1311,1082) |
| pond, stream | 6, 5 | every `w4Ponds` mesh (edge nearest a road); swim's channel water edges |
| stoop | 8 | low solid tops 0.3-0.6 m up within 1 m of house walls (the feet detector's candidates) |
| yard | 10 | `P2.sites` logs, doghouse, bale, well, mailbox, playground; `OBJ.sites` tables, hoop, barrel |
| park | 6 | park labels, the densest 50 m tree cells, long hedge runs |
| main street, side street, path crossing | 6, 6, 4 | `world.edges` class 0 / 1-3; `world.paths` points that meet a road |
| car park, parked car, ramp | 4, 6, 4 | `world.lots`, `PARKED.cars`, `SJ.sites` |

28 spots also get the snow view. `--quick` takes one spot per category (the one nearest the square) and fills to 25 round robin.

## Detectors (page.js `QA.D.*`, all in the page, all report x,z)

Most of them compare rendered geometry, not `GY`: a top-down orthographic render writes world y into a float target (`hmap`, 25 cm
pixels, 256 m tiles, rendered only where there are sample points). Sets: **gnd** = the ground and green sheets (`userData.grass`) plus
swim's channel banks; **sup** = every solid non-instanced mesh except the merged building mesh, water and trees (roads, paving, kit
porches, landmark models); **rd** = the merged road mesh.

| detector | what it measures | v87 |
|---|---|---|
| grass | Reads the game's own grass height map (`grassMap` per 126 m tile, the 448 px half-float target) and replays the blade shader's bilinear lookup at 25 sub-points of every grass texel next to a non-grass texel: a blade stands where filtered g >= .5, at filtered height r. Hit = blade base > 10 cm off the grass texel's ground. Also samples the inside of every building footprint and yard prop (doghouse, logs, bale, well, kiosk, dumpster) for grass. | 5,567 buildings with lifted blades (900,988 texels, 746,711 lifted > 1 m); grass inside 609 props |
| water | Every boundary edge of every water mesh (ponds, the water3 lake/river mesh, swim's channel water): edge height against gnd (or sup if something is laid there) 0.4 m and 3 m outside. "hollow" = > 5 cm above the bank at 0.4 m but the bank rises by 3 m; "spill" = still lower at 3 m. | 3,570 edges (612 hollow, 2,958 spill) in 1,468 15 m cells |
| roads | Boundary edges of the merged road/path/paving ribbon mesh against gnd 0.4 m outside (skipped where another ribbon, paving or a building is there). | 28,330 edge points > 10 cm, 5,944 > 20 cm, 1,306 > 40 cm (9,506 cells) |
| buildings | Lowest wall vertex of the merged building mesh at every footprint corner against gnd 0.3 m outside; skipped when most corners are > 2 m up (canopies). Model buildings (GLB groups): lowest vertex in 32 directions. | 77 buildings (139 corners) > 10 cm; 11 models |
| props | Every tagged instanced prop (props2, objects, street files, breakables), parts merged: bottom vs sup under its centre and 4 inner corners (floating > 5 cm, sunk > 20 cm); footprint corners shrunk 20 % inside a building footprint > 5 cm (wall-mounted dish/AC skipped; plants only checked for floating). | 485 floating, 1 sunk, 12 in walls (3,224 props) |
| feet | Points 0.45 and 0.9 m outside every house/flats/civic/shop/church wall, 1 m apart, where sup is 0.15-0.9 m above gnd and no road: the player is put there, `walk()` runs 4 frames (collisions push him out of solids), then feet (`personMesh.position.y`) vs the surface under his final spot. The top surface's mesh is named by a downward ray. | 5,609 points (2,052 > 30 cm) |
| cars | 65 upward rays under each distinct car body (traffic `c.g`, parked InstancedMesh2 parts), all layers: a hole is no face or a first face in the upper half (the roof seen from inside). | 14 of 17 traffic bodies fully open, one 31 %; parked parts 0-54 % |
| parked | `PARKED.cars` as 4.3 x 1.75 m boxes: > 10 cm into a building, over a prop centre, or < 1.7 m from another parked car. | 13 (6 buildings, 4 car pairs, 3 props) |
| camera | Player on 1,800 street/path points (both sides of roads, both directions, within 1.6 km), chase camera as the game puts it, `trees3Update`/`bushesUpdate`, then a 160x90 render with near 0.05 / far 1 m: share of the screen with anything within 1 m, and the foliage-only and facade-only shares. | 56 samples > 2 % (28 walls, 2 foliage) |

Precision notes: thresholds are the brief's (5 cm water/road/props, 10 cm buildings, 20 cm sunk, 1 m camera). Known false positives: feet
counts stairs whose underside is low (kultūros centras' outside stair) and fence/grid tops; the props wall check misses clipping shallower
than ~20 % of the prop's depth; the camera sweep only covers streets and paths; model-building names are often missing (`model`).

## Diff mode

`diff.mjs` pairs every regular shot of two runs (detector shots differ between builds and are left out), scales both to 480x270 and
counts pixels whose largest channel moved by more than 40/255. `diff.md` lists every pair by changed share plus both runs' detector
counts; `changed_N.jpg` show the 40 largest as A | B | changed pixels in red.

Noise floor (v87 against itself, two loads, `work/qa/diff_v87_v87b/`): p95 1.3 %, max 6.2 % without snow (water ripples, stream
foam), up to 7.4 % in snow (falling flakes); 37 of 450 non-snow shots over 1 %. Treat > 8 % as a change worth opening.
v87 against v86 (`work/qa/diff_v87_v86/`): 84 non-snow shots over 3 %; the top ones are exactly the round's intended changes (trees3
foliage fade around the chase camera at shed-016 and pathcrossing-095, swim's stream channels, water4 ponds), which is what it should find.

## Findings on v87 (ranked)

I looked at all 33 sheets (`work/qa/v87/sheets/`) and the shots behind the hits. Severity: 3 = seen in normal play everywhere or breaks
the look, 2 = clearly wrong where it happens, 1 = cosmetic. I fixed nothing.

| # | what is wrong | where (examples) | sev | likely owner and fix |
|---|---|---|---|---|
| 1 | **Grass blades and flowers on house walls.** The blade shader samples the 448 px half-float grass map with linear filtering. At a wall, `step(.5,hm.g)` still passes while `hm.r` is a mix of ground and roof height, so blades start halfway up the wall (up to half the building height). Every building: 5,567 have lifted blades. | house-001 eye (1428,1035), flats-010, flats-012, landmark-040/041, `det_grass.jpg` (chimney 37.7,-1171.8; tower 729.6,894.4) | 3 | grass map, `pipeline/ground.js` (it wraps `buildGrass`); flowers (`nature.js`) read the same map. Read the height with nearest filtering (`texelFetch`, or Nearest on `grass.rt`), or require all four texels to be grass (`hm.g > .99`). One change fixes blades and flowers. |
| 2 | **Water floats over a dug ring, and everything next to water floats with it.** At ponds and lakes the rendered ground is far below `GY`: the water edge stands 1-4 m above its bank (pond 1: 3-4 m all round; lake at 492,890: 2.7 m; 613,-659: 2.4 m), and buildings, roads and fences placed at `GY` beside the water float over the hollow (sheds 593,-641 at 1.55 m, 612,-665 at 1.39 m, 434,975 at 1.37 m, 490,926 at 1.21 m; roads 422,-227 at 1.81 m, 734,1211 at 1.69 m, 685,1044, 420,993). Checked one: shed base = `GY`-0.3 as designed, rendered ground 1.5 m lower. Likely cause: `sinkGround(WA)` pushes whole 24 m ground-grid vertices below the water level, so the hollow reaches up to a full cell beyond the water. | pond-047, pond-051, `det_water.jpg` (camera ends up below the water), `det_buildings.jpg` 01-05, `det_roads.jpg` | 3 | floatwater (in progress); `pipeline/fix_ground.js` / `water3.js` (`sinkGround` callers). Sink only inside the water outline (or split the cells), and set each pond's level from the lowest surrounding rendered bank. Rerun water, buildings and roads: they should drop together. |
| 3 | **The player sinks into door steps, porch floors and landings.** `walk()` keeps the feet at `GY` and nothing pushes him off low solids: 5,609 points by walls, 2,052 deeper than 30 cm. Kit concrete steps (0.45 m) at most front doors; the post office landing (-158.5,-387.5) 0.77 m; kultūros centras (-18,-547). | stoop-057..064, `det_feet.jpg` | 3 | steps (in progress, `pipeline/steps.js`): stand on the top surface of kit steps, porches and model landings (gvhouse's `gvLift` does this for one house). |
| 4 | **Road and path edges are raised steps.** The ground under ribbons is pushed down at 24 m vertices and the ribbon has no skirt, so its edge floats over the grass: 28,330 edge points > 10 cm, 5,944 > 20 cm, 1,306 > 40 cm, spread over 9,506 15 m cells. | `det_roads.jpg`, mainstreet-084, path crossings | 2 | `pipeline/fix_ground.js` (with roads2): drop the ground only under the ribbon, or give ribbons a sloped skirt down to the rendered ground. Most of the worst ones are the water hollow (#2). |
| 5 | **Chase camera inside walls and fences.** 56 of 1,800 street samples (3 %) have geometry within 1 m of the camera, covering up to 48 % of the screen: 28 facades, wooden fences, pole/trunk; only 2 foliage (v87's leaf fade works). `desiredCam` only shortens the boom for tall buildings on the line to the player; fences, kit and model walls and side clearance are ignored. | (864.6,672.3), (-731.1,-921.3) fence, (296.7,-762.3), (-92.2,-230.3) in the centre, `det_camera.jpg`; pathcrossing-095 (camera in a pine trunk, 100 % near cover) | 2-3 | camera (base `desiredCam`, no step owns it; a new camera step wrapping `desiredCam`): test the wall/fence grid along the boom and to the sides, or fade near solids the way trees3 fades leaves. |
| 6 | **Car underbodies are open.** 14 of 17 traffic body meshes (cars4 GLB fleet) have no face at all under the body (one more is 31 % open): rays from below go straight in and the roof is seen from inside. Parked fleet parts are 0-54 % open. Shows when a car rolls, jumps a stunt ramp, or is seen from ground level. | `det.json` cars | 2 | cars4 (and cabin/doors in progress, which cuts the body): add a dark underbody quad per model at sill height when the GLB is loaded. |
| 7 | **Props floating on slopes.** 485: street-file picket fences 161 (rigid panels over dips), breakable garden fences 76 (hanging 0.9 m over the pond bank at 155,-1222), mailboxes 36, doghouses 39, firewood 28, wells 14, signs 53. | `det_props.jpg` 02/03, yard sheets | 2 | `props2.js` (fpicket, mailbox, sign) and yardprops (doghouse, logs, well); `breakables.js` for garden fences: drop each prop to the lowest rendered ground under its footprint, split or tilt fence panels on slopes. |
| 8 | **A garden fence runs 7.4 m through a block of flats.** Posts cross the windows at (-146.4,-571.7) to (-145.8,-583.9). | `det_props.jpg` 00/01 | 2 | `breakables.js`: clip generated fence lines against building footprints. |
| 9 | **Parked cars overlap each other, houses and a playground.** 4 pairs closer than 1.7 m (1210.7,909.7), (1305.9,663.0), (1203.1,478.6), (1276.9,816.6); one in a playground slide (-601.9,-558.2); 0.63 m into a house (4.1,-258.5). | `det_parked.jpg` | 2 | `parked2.js` placement (check walls, props2 sites and other parked cars). |
| 10 | **Grass grows inside yard props.** Instanced props are not in the grass map, so blades stand inside 609 doghouses, log piles, bales and wells. | `det_grass.jpg` 03-05 | 1-2 | props2 / yardprops: draw prop footprints into the grass map's layer-7 blocker (gvhouse and aivhouse already do). |
| 11 | **Model buildings floating.** 11 GLB groups have an edge > 10 cm above the ground: one 1.34 m at (-268.0,-185.7) in the centre, lmvil3a 0.25 m (-61.7,-58.8), house5a 0.34 m (60.9,190.6). | `det.json` buildings | 2 | the landmark's own step (`lmstation`/`lmvil3`/`house5a`): base the model on the lowest rendered ground of its footprint, or add a plinth skirt. |
| 12 | **Ground-floor windows at or under the grass on sloped lots.** Window rows start from the wall base at the lowest corner, so on the uphill side the sills touch or go under the ground. | house-001, house-003, flats-014 | 1-2 | `kit.js` / `facades2.js`: start rows from the ground at that wall, not the lowest corner. |
| 13 | **Stream channels look cut with a knife.** Flat grass sheets end in vertical edges over the channel, with dark seams along the banks. | stream-052, -054, -055 | 1-2 | `swim.js` (channel banks and the green sheet cut). |
| 14 | **Snow: green blades poke through everywhere, and many roofs stay bare.** Blades keep 20 % height under snow, so snow fields are speckled green; flat and some pitched roofs get no snow. | `sheets/snow.jpg` (house-008, flats-012, stream-052) | 1 | `ground.js` grass (`uSnow` factor to 0 when snow lies), `weather2.js` roof cover. |
| 15 | **Low-poly yard props read as crude next to the GLB houses.** The doghouse is a dark box and firewood a flat stack; well and bale are fine. No log pile reaches more than 5 cm into a footprint after the 20 % shrink, so the owner's firewood-in-the-wall case is shallower than that or against a kit extension. | yard-066, yard-068, stoop-059 | 1 | yardprops (in progress). |

The detectors that found almost nothing useful: buildings outside water areas (most of the 77 sit by ponds, #2) and props sunk (1). The
camera sweep and feet each have known false positives (see Precision notes), so treat their counts as places to look, not as exact counts.

## Known limits
- Pedestrians, traffic and animals are hidden in shots. People's feet are not checked; they stand at `GY` like the player, so #3 applies to them too.
- Snow is a weather setting only (`W2.cover=1`, -5 °C), not a long session (no ruts, no frozen-pond progression).
- The camera sweep tests streets and paths only, not yards or the open field.
- Spots were picked on v87. If a later build moves buildings, rerun with `--gen` and take a new baseline before diffing.
