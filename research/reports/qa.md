# qa: a visual QA bot for the whole town (2026-11-27)

Why: in an hour of play the owner found "looks wrong" bugs that no test caught: grass on house walls, ponds floating over a dug
hollow, raised paths with step edges, floating buildings with black plinth bands, the player sinking into stoops, firewood in a shed
wall, see-through car underbodies, the camera inside bushes. Each step's test only checks the spots that step changed. This bot checks
the whole town on every build: numeric detectors in the page, then fixed viewpoints rendered through the game's real render path,
contact sheets, a review checklist and a diff against another build.

Files (all mine, nothing else touched; no git, no `index.html`/`work/build`/`build.sh` edits):
`work/qa/run.mjs` (runner), `work/qa/page.js` (detectors, spot generator and shot code, evaluated inside the game closure),
`work/qa/lib.mjs` (Playwright launch), `work/qa/sheets.mjs` (contact sheets, review.md), `work/qa/diff.mjs` (two-build diff),
`work/qa/spots.json` (111 fixed viewpoints, plus promoted ones), `work/qa/coverage.json` (visited 50 m cells). Outputs: `work/qa/<tag>/` and `work/qa/diff_<A>_<B>/`.

## How to run

One browser, Metal, Playwright from career-ops (as every test does). Close nothing by hand; the runner closes its browser. Times are for a
quiet machine (another GPU job at the same time adds 30-50 %).

| what | command | time |
|---|---|---|
| full run | `node work/qa/run.mjs index.html --tag v88` | 160 s (boot 9, 14 detectors 105, ~700 shots 45) |
| quick run for an agent's own change | `node work/qa/run.mjs work/<step>/out.html --tag <step> --quick` | 110 s (all detectors, 25 fixed + 10 rotating spots by day, 6 at night, worst 2 per detector) |
| candidate against the baseline | `node work/qa/run.mjs <candidate>.html --tag v89 --vs v88` | full run + 60 s diff |
| diff two finished runs | `node work/qa/diff.mjs v88 v89` | 60 s |
| only some detectors | `--dets grass,feet,windows` (names as in the table below) | seconds each |
| only some categories | `--cats stoop,yard` (category names or spot id prefixes; no rotating spots) | |
| rotating spots | `--rot N` (default 40, 10 with `--quick`), `--no-rot` | +15 s for 40 |
| promote an odd spot | `node work/qa/run.mjs --promote <run-tag> <shot-id>` e.g. `--promote v88 rot-02-shed_chase_day` or `det-feet-00` | instant, no browser |
| other flags | `--no-det`, `--no-shots`, `--det-spots N` (hits turned into shots per detector), `--gen` (rebuild `spots.json`; never between two runs you want to diff) | |

What the runner does, in order:
1. Writes a copy of the page with the `window.__x={e:s=>eval(s)}` hook before `function drawMini(){` (the `__t` pattern, but one eval so
   `page.js` runs inside the closure), loads it at 1280x720 on Metal with `__GFX={level:0,auto:false}` and a seeded `Math.random`, and
   waits until `world` is built, `FS.hold` (fixshader's warm-up) is over and look2's composer and sky exist, plus 4 s.
2. Stops the game's rAF loop and drives `frame()` itself with fixed 1/60 s steps; hides the HUD.
3. Picks the rotating spots (below).
4. Runs the 14 detectors over the town (radius 2.2 km round Žemaičio aikštė; ponds anywhere). Each prints its count and its worst 20
   `x,z:value`; everything goes to `det.json`. The worst hits of each detector (6, 10 m apart; 2 with `--quick`) become extra viewpoints.
5. Renders every spot: the player stands there on foot, 6 frames settle the world around him (LOD, trees3 cards, grass map, water), then
   the views are drawn with `gfxRender` (look2 tone mapping and bloom, GTAO, sky) and read from the canvas (no HUD in it). Traffic,
   pedestrians and animals are hidden for the shot. Views: chase camera exactly as `frame()` places it and eye level (1.6 m, 4-8 m from
   the subject) at 13:00 and 23:00; chase in snow for every fourth spot; a 0.3 m "low" view for parked cars. Detector hits get one eye view
   (camera hits the chase view). After every view the same camera takes a 160x90 depth-limited render (near 0.05, far 1 m): the share of
   the picture covered by anything within 1 m of the lens is the **occluder** check (`det.occluder`: shots over 10 %, worst 20).
6. Writes `shots/<spot>_<view>_<time>.png`, one contact sheet per category (`sheets/<cat>.jpg`, `rot*.jpg` for the rotating spots),
   `sheets/snow*.jpg`, `sheets/det_<detector>.jpg`, `index.json`, `spots_used.json` (fixed, rotating and detector spots, so `--promote`
   can find them), `coverage.json` update and `review.md` (the checklist: detector tables, every sheet, empty findings table).

Disk: about 1 GB of PNGs per full run. Delete old run folders when their diff is done.

## Rotating spots and coverage

Besides the 111 fixed spots every run adds 40 (10 with `--quick`) from `QA.rotSpots(seed, seen, n, fixed)`, ids `rot-NN-<category>`:
- **Seed** = FNV-1a hash of the page file's bytes, so one build always gets the same picks and another build gets other places. The
  runner prints it.
- **Stratified** by the fixed list's categories (house 4, flats 2, shed 2, shop 2, industrial 1, civic 1, pond 2, stream 2, stoop 3, yard 4,
  park 3, main street 3, side street 4, path crossing 2, car park 1, parked car 3 = 39; the slots are shuffled by the seed and the first n
  taken). Candidates are every building of that kind, every pond/stream edge, every low step, yard prop, tree cell, street segment,
  path crossing, lot and parked car, not just the farthest-point picks the fixed spots use.
- **Coverage**: `work/qa/coverage.json` maps every 50 m cell any run has stood in or looked at (fixed, rotating and detector spots) to
  the list of build seeds that visited it. A candidate in a cell visited by a run of **another** build sorts after every unvisited one,
  so new runs drift to places not seen yet; cells visited only by the same seed do not count, so rerunning a build repeats its picks.
  The log line says how many picks are in new cells. Delete the file to reset.
- A rotating spot shows in the sheets as category `rot` with its source category in the label. `--promote <run-tag> <shot-id>` copies the
  spot (rotating `rot-*`, or a detector spot `det-*`, which becomes category `promoted`) into `spots.json` with the next id, `from:` set to
  the run and spot, and a snow view every fourth. Fixed spots then include it in every later run (and the diff pairs it from then on).
  The old runs' PNGs stay as they were.
- Diff mode skips `rot-*` and `det-*` shots (different places per build).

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

Most compare rendered geometry, not `GY`: a top-down orthographic render writes world y into a float target (`hmap`, 25 cm pixels, 256 m
tiles, rendered only where there are sample points). Sets: **gnd** = the ground and green sheets (`userData.grass`) plus swim's channel
banks; **sup** = every solid non-instanced mesh except the merged building mesh, water and trees; **rd** = the merged road mesh.

Detectors read the game's current logic at runtime instead of copying it:
- `grass`, `snowgrass`: `grass.mesh.material.onBeforeCompile` (and `NAT.fl.material` for flowers) is run on a stub shader, which gives the
  build's real blade vertex shader with every patch on it (`stpHM` from steps today); that shader is drawn as points into a float target,
  one pixel per lattice point, after the game's own `grassMap(cx,cz)` for the 70 m cell. Blade base `hm.r`, grass `hm.g` and blade
  height `h` come out of the build's code. The uniforms are the game's (`uHM`, `uCam`, `uSnow`).
- `feet`: the player's feet are `GY + world.surf` (with the steps layer when the build has one), the same sum `poseAt` uses, after
  `walk()` has pushed him out of solids.
- `snowroof`: the game's own `env()` weather and `ENV.roof` uniform, rendered through the real materials.

| detector | what it measures | v87 | v88 |
|---|---|---|---|
| grass | blades on a 0.5 m lattice around every building and model group (and yard props), by the build's own shader: base > 10 cm off the rendered ground under it; also blades > 0.4 m inside a footprint, and inside doghouse/log/bale/well/kiosk/shelter/dumpster props | 6,116 buildings lifted (5,952 > 1 m, 3,401 > 2 m); 478 props | **6** buildings (all <= 0.18 m, slope); inside: 356 buildings, 478 props |
| water | every boundary edge of every water mesh against the bank 0.4 m and 3 m outside ("hollow" / "spill") | 3,570 edges | **0** |
| roads | merged ribbon boundary edges against the ground 0.4 m outside | 28,331 > 10 cm (5,944 > 20, 1,306 > 40) | 26,799 > 10 cm (477 > 20, 15 > 40) |
| buildings | generated buildings: lowest wall vertex at each footprint corner against the ground 0.3 m outside | 139 corners / 77 buildings | 1 (Baltic Petroleum 4.87 m, (826.6,715.6)) |
| models | GLB model groups: 25 base-outline points (lowest vertex and per-direction farthest low vertices) against the rendered ground at the point itself; float > 10 cm, sink > 30 cm | 8 float, 20 sink | 6 float, 20 sink |
| windows | ground-floor window walls (merged `bld`/`kit` mesh, edge at uv.y 0, storey from the quad): window bottom = wall base + 0.22 storey against the rendered ground 15 cm outside; counted per building, at or below ground + 5 cm | 3,366 buildings | 3,501 (3,138 sunk, 1,476 > 30 cm, 258 > 1 m) |
| banks | edges of the stream bank mesh and of ground sheets near a channel with a jump > 25 cm over a run < 1/3 of it (culvert mouths skipped) | 108 (43 places) | 108 (43 places) |
| props | tagged instanced props: floating > 5 cm, sunk > 20 cm, > 5 cm into a building | 498 | 32 (13 floating, 18 sunk, 1 in a wall) |
| feet | points 0.45 and 0.9 m outside house/flats/civic/shop/church walls where `sup` is 0.15-0.9 m over `gnd`: player put there, `walk()` x4, feet = `GY + world.surf` against the surface under him | 5,337 points (2,035 > 30 cm) | **70** (10 > 30 cm) |
| cars | 65 upward rays under each car body: a hole is no face or a first face in the upper half | 26 | 16 |
| parked | `PARKED.cars` as oriented 4.3 x 1.75 m boxes, separating-axis test against other cars and prop footprints (> 5 cm), grid test against buildings (> 5 cm) | 14 | 14 (4 car pairs, 6 buildings, 4 props) |
| camera | player on 1,200 street/path points on foot and 300 street points driving (`player.mode='car'`), chase camera as the game puts it, 160x90 depth render near 0.05 / far 1 m; share of the screen covered; hits split by what covers most: wall (`bld`/`kit`/`sty` meshes), fence (fence, picket, breakable props), leaf, other | 45 | 45: wall 29, fence 0, leaf 1, other 15; driving: 2 walls |
| snowgrass | with `env(13,'snow')`: blades and flowers the shaders still draw, 2 m lattice in every 12th built-up cell | 183,966 points, all with blades (5.6 cm mean, 8.2 max); flowers 0 | 183,812, same |
| snowroof | roofs seen top-down on a clear day and in snow through the real materials; bare = brightening under 0.5 x the brightening of the open ground beside the building | 253 of 5,764 | 254 (130 houses, 93 sheds, 13 shops, 6 civic, 4 apartments, 6 industrial, 2 churches) |
| occluder | every shot's lens: share of the picture with geometry within 1 m, flagged over 10 % | 41 shots | 42 shots (4 places over 50 %) |

Precision notes: thresholds are the brief's (5 cm water/road/props, 10 cm buildings, 20 cm sunk, 1 m camera). Known false positives and
limits: `feet` counts stairs whose underside is low; `models` sinks include deliberate foundations (the five worst are churches, Maxima,
kultūros centras at 3-4 m); `windows` assumes the sill at 0.22 of a storey and cannot tell a blank wall from a windowed one, so its
numbers are an upper bound; `snowroof` compares brightening, so a roof that is white anyway reads bare; the camera sweep only covers
streets and paths; model-building names are often missing (`model`). The grass lattice stops at 56 m from the 70 m cell centre (the
grass map's edge texels are not what the game ever shows), so a very large building loses its far walls.

## Diff mode

`diff.mjs` pairs every regular shot of two runs (detector shots differ between builds and are left out), scales both to 480x270 and
counts pixels whose largest channel moved by more than 40/255. `diff.md` lists every pair by changed share plus both runs' detector
counts; `changed_N.jpg` show the 40 largest as A | B | changed pixels in red.

Noise floor (v87 against itself, two loads, `work/qa/diff_v87_v87b/`): p95 1.3 %, max 6.2 % without snow (water ripples, stream
foam), up to 7.4 % in snow (falling flakes); 37 of 450 non-snow shots over 1 %. Treat > 8 % as a change worth opening.
v87 against v86 (`work/qa/diff_v87_v86/`): 84 non-snow shots over 3 %; the top ones are exactly the round's intended changes (trees3
foliage fade around the chase camera at shed-016 and pathcrossing-095, swim's stream channels, water4 ponds), which is what it should find.

## Run on v87 and v88 (`work/qa/v87n`, `work/qa/v88n`, `work/qa/diff_v87n_v88n`)

Both on the same 111 fixed spots and 40 rotating spots each (different seeds: 2884286805 and 3196595978). Detector counts above.
The two stale detectors now agree with the screenshots: `grass` falls from 6,116 lifted buildings to 6 (the steps fix; the 6 are the
0.12-0.18 m slope residue the steps report gives), `feet` from 5,337 points to 70. Diff: 478 pairs, 104 over 1 % changed (the
roads, water, steps and grass changes between the builds).

## Findings on v88 (ranked)

I looked at the rotating-spot sheet, `det_windows`, and ran leave-one-out renders on the camera hits. Severity: 3 = seen in normal play
everywhere or breaks the look, 2 = clearly wrong where it happens, 1 = cosmetic.

| # | what is wrong | where (examples) | sev | likely owner and fix |
|---|---|---|---|---|
| 1 | **Ground-floor windows at or under the grass on slopes.** 3,501 buildings (2,623 houses, 477 sheds, 208 industrial, 105 flats) have a ground window whose estimated bottom is within 5 cm of or below the rendered ground; 1,476 by more than 30 cm, 258 by more than 1 m. | civic (866.2,-782.7) 5.8 m, sheds (-786.5,-923.2) 4.3 m and (-817.4,-951.1) 4.2 m, `det_windows.jpg` | 2-3 | `kit.js` / `facades2.js`: start the window rows from the ground at that wall, or step the base of the wall along the slope. |
| 2 | **Road and path edges are raised steps.** 26,799 edge points > 10 cm (9,317 places); v87's > 20 cm count fell from 5,944 to 477 and > 40 cm from 1,306 to 15, so the water hollow is gone and what is left is the 10-20 cm lip. | (654.2,129.2) 1.63 m, (542.3,23.1) 1.16 m, (1068.6,703.6) | 2 | `pipeline/fix_ground.js` (roads2): skirt or drop the ground only under the ribbon. |
| 3 | **Snow: every blade pokes through; many roofs stay bare.** All 183,812 sampled grass points keep a blade (5.6 cm mean) at `uSnow` 1; flowers are gone. 254 of 5,764 roofs do not brighten (130 houses, 93 sheds, 13 shops, 6 civic, 6 industrial, 4 flats): both churches, Lidl, Maxima XX and the bus station are all GLB models, which have no snow shader. | `snow.jpg`; (174.2,-117.5) church, (-623.9,-319.7) Lidl, (-415.2,-184.2) Maxima XX, (-294.1,-99.7) bus station | 1-2 | `ground.js` blade height (`1-.8*uSnow` -> 0 under cover), `weather2.js` / model materials: give model roofs the facade snow mix. |
| 4 | **Some landings still sink the player.** 70 feet points left (10 > 30 cm); all in two places the steps bake does not cover: the post office landing and stairs (-158.5,-387.5) 0.77 m (`pastas`, 4 points over 0.5 m) and kultūros centras (-18.1,-546.9) 0.5 m, plus (-85.6,-119.0) 0.39 m. | `det_feet.jpg` | 2 | `steps.js` bake: those two model groups' platforms are higher than the bake's 1.5 m limit or sit inside an outline. |
| 5 | **Stream banks are 5.7 m walls in ravines.** 108 bank edges (43 places) rise more than 25 cm over 1.5 m, up to 5.7 m, where the water level (never climbing) meets rising ground: outer ring vertex at `min(G0, L+1.3)` against `G0+.03`. Same in v87. | (-1357.8,-1796.8) to (-1394,-1795.9), `det_banks.jpg` | 2 | `swim.js` `swChanBuild`: cap the bank height per ring or lift the level where the ground climbs. |
| 6 | **Parked cars overlap each other, houses and props.** 14: 4 pairs (1210.7,909.7) 1.65 m, (1305.9,663.0), (1203.1,478.6), (1276.9,816.6); 6 into houses ((4.1,-258.5) 0.67 m, (342.4,243.0), (86.2,411.6), (418.1,912.2)); 4 into props (play_399 at (-601.9,-558.2), bell_y (-170.1,-182.6), two picket fences). Unchanged since v87. | `det_parked.jpg` | 2 | `parked2.js` placement. |
| 7 | **Chase camera inside walls.** 27 of the 1,200 foot samples have a facade within 1 m (up to 48 % of the screen): (864.6,672.3), (-731.1,-921.3), (296.7,-762.3), (-768.9,-962.1); driving: (-223.0,-1375.3), (114.6,305.9). No fence hits on streets (checked a garden fence by hand: the classifier sees it). Leave-one-out renders: all walls are the merged `bld` mesh. | `det_camera.jpg` | 2 | a camera step wrapping `desiredCam`: test the building grid to the sides and along the boom, not only the tall buildings on the line. |
| 8 | **Shots with the lens inside something.** 4 places over 50 % (day/snow): industrial-028 eye (-322.5,-368.5) and pathcrossing-095 chase (481.8,648.4) at 100 % (a pole or trunk: `other`), rot-09-civic eye (-5.3,-723.7) 50 %, parkedcar-104 eye (-1814.1,-1410.7) 46 %. | `det.json` occluder | 1-2 | stand picker in the bot for the eye views; the pathcrossing chase camera is the game's. |
| 9 | **Landmark models.** 6 floating (worst 0.59 m at the centre model (-268.2,-185.7)), 20 sunk > 30 cm (churches (156.7,-98.5) 4.2 m, Maxima (-377.8,-199.2) 4.0 m, kultūros centras (-13.6,-551.7) 3.8 m: foundations, so mostly by design). Baltic Petroleum (826.6,715.6) floats 4.87 m. | `det_models.jpg`, `det_buildings.jpg` | 1-2 | the landmark's own step; the petrol station canopy likely needs a skirt. |
| 10 | **Yard props still grow grass inside them.** 478 yard props (doghouses, logs, bales, wells, kiosks) have blades inside; 356 buildings have blades > 0.4 m inside the OSM outline (mostly hidden behind walls). | `det_grass.jpg` | 1 | yardprops: add every prop's footprint to `GRASS_MASK`. |
| 11 | **Car underbodies are open.** 16 meshes still > 10 % open from below. | `det.json` cars | 1-2 | cars4: dark underbody quad. |
| 12 | **Props.** 13 floating (9 posts), 18 sunk (11 crossing signs), 1 breakable fence 0.15 m into flats at (-145.5,-588.8). Much better than v87's 485 floating. | `det_props.jpg` | 1 | props2 / breakables. |
| 13 | **Shed with a blank grey wall and no door or window**, seen by chance in the rotating spots. | rot-02-shed (-793.7,-665.5) | 1 | a promote candidate: `--promote v88n rot-02-shed_chase_day`. |

Fixed since v87 (the detectors confirm): water floating over the dug ring (3,570 -> 0), buildings floating (139 corners -> 1), the grass
on walls (6,116 -> 6), stoops (5,337 -> 70), props floating (485 -> 13).

## Known limits
- Pedestrians, traffic and animals are hidden in shots. People's feet are not checked; they stand at `GY` like the player, so #3 applies to them too.
- Snow is a weather setting only (`W2.cover=1`, -5 °C), not a long session (no ruts, no frozen-pond progression).
- The camera sweep tests streets and paths only, not yards or the open field.
- Fixed spots were picked on v87. If a later build moves buildings, rerun with `--gen` and take a new baseline before diffing; promoted spots are added by hand and are lost by `--gen`.
- Rotating spots differ per build, so they are never diffed; a run of the same build repeats its picks only while no run of another build has visited those cells for the first time since (delete `coverage.json` to reset).
- The occluder check classifies only by share (the `leaf/wall/fence` split costs 3 more renders per view and is in `det.camera` only).
