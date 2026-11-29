# bldg2: Lithuanian wall clutter and wall weathering (2026-11-27)

Files: `pipeline/bldg2.js` (25 KB), `pipeline/add_bldg2.py`, `work/test_bldg2.mjs`, `work/bldg2/build.sh` (v88 order with `bldg2` after `steps`, before `perf3` and `fixshader`;
`sh work/bldg2/build.sh out.html [nob|b1]`, `nob` = without the step, `b1` = with bldg1 as well). Tools in `work/bldg2/`: `shots.mjs` (before/after views), `cost.mjs`
(same-page A/B), `cpu.mjs` (JS cost of the 8 meshes alone), `sheet.py`. No existing file edited; `index.html`, `build.sh`, git untouched. Switch: `window.__B2=false`.
Off on PHONE (nothing built, wall material not patched).

## What it does

**Clutter** (8 InstancedMeshes, one per shape, each holding only what stands within 100 m of the camera, refilled from a 100 m grid when the camera has moved 6 m, shrinking to
nothing between 78 and 100 m; no shadow casting). Whole town: 2,738 plates, 3,653 boxes, 3,136 cylinders, 1,581 dishes, 1,678 canopies, 3,011 lamps, 69 glazed balcony fronts, 90 wheels.
Built in 37-46 ms at load. Inputs are read-only: `YP.doors` (yardprops' house doors with their wall normal), `FX.recs` (specs), `HT` (housetypes), `world.buildings`, the facades
step's `fx_balc` instances, `SS.placed` (shop signs).
- Address plates: blue, white street name over the number, drawn in one canvas atlas (1024x3622) like shopsigns. rasData has no `addr:*` tags (checked: 0 of 8,321), so the street
  is the nearest named street (up to about 48 m out) and numbers run along it: the street's points are projected on their principal axis, odd numbers on one side, even on the other,
  in order, with an occasional skipped number or an "A". 196 streets, 2,576 plates (a house with no named street in reach gets none). At the corner of the front wall, 2.15 m up,
  away from the door and the windows.
- Houses: canopy over the door (odds by housetypes type: new .6, wood .45, soviet .35; wood, painted tin or concrete), door lamp (70%), meter cabinet on the ground (50%), gas
  pipe up a corner (22%, yellow, with a valve box), satellite dish on a south-facing wall near a corner (soviet .4, wood .3, new .2), air conditioner on shops (55%) and new houses (14%).
- Flats (126): entrances every ~11 m on the wall nearest the road, numbered 1..7: concrete canopy, door and frame, intercom, lamp, a "Laiptinė N" plate, a stairwell glazing strip (60%
  of blocks over 7 m; the facade's own windows are not detected, so it sits over them), a bicycle (30%).
- Balconies (the facades step's): glazed front (20%), laundry rack with cloth (16%), planters on the parapet (24%), a dish on some south-facing ones. The parapet is 1 m solid, so
  only what rises above it shows.
- Lamps: lit by `uNight` and a per-lamp hash against a share by hour (0 by day, .57 at 19:00, .7 at 21:00, .55 at 23:00, .16 at 01:00, .12 at 04:00, 0 at 07:00). Emissive .9 display
  (look2: bloom range).
- Grass: `GRASS_MASK.bldg2` has 2,325 rectangles (cabinets, gas feet, bikes).

**Weathering**, in the wall material (wrapped `onBeforeCompile` per material, anchor is the snow line of the final shader text, thrown at build if it is missing; programs are keyed by
their patched text by fixshader, and the material key gets `|b2` too). All world-space, fading out between 60 and 130 m (sill streaks stop at 45 m):
- plinth damp band (0.4 m, noisy edge) on top of houseshade's own, stronger on north walls (normal z < 0; z is south in this world) and with `ENV.wet`;
- dirt streaks under window sills: one atlas read 0.34 of a tile up to see glass above, vertical stripe noise, fades down the tile;
- moss on north-facing pitched roofs, multiplied onto the orthophoto colour at most .3 (roof colour stays dominant); rust streaks down tin and profile roofs;
- faded paint on plank and wood styles: desaturated and lightened in patches by the per-building age hash.
houseshade's own plinth, eave streaks, moss and rust are untouched; these add to them.

## Cost

Method: `work/bldg2/cost.mjs`, same page and frame, 720p, Metal, level 0, median of 5-7 rounds, each config interleaved (`__M.ms` = 6 renders then a 1 px read). Machine load was 15-20
from other agents, so the noise is about +-0.3 ms.

| view (720p) | all on | clutter off | weathering off | both off | extra draw calls |
|---|---|---|---|---|---|
| street, dense (Vilniaus g.) | 6.68 | 6.97 | 6.95 | 6.82 | 16 |
| night, Maxima | 7.05 | 6.80 | 7.03 | 7.00 | 14 |
| square | 6.78 | 6.67 | 6.88 | 7.22 | 14 |

All on versus both off: -0.14, +0.05, -0.44 ms, i.e. nothing measurable (budget was +0.4). `test_bldg2` measures the same on its own view: -0.07 ms (Metal build), +0.22 ms with bldg1 in the chain.
- Draw calls: at most 8 meshes x 2 passes (beauty, AO normals) = +16, flat; an empty mesh is skipped; 0 when off. The instance counts near a camera in town are 20-100 of each.
- JS alone (`cpu.mjs`, the 8 meshes in their own scene, 300 renders): 0.03 ms a pass at x1, 0.10-0.12 ms at CPU x6. Refill: 0.02 ms at x1, 0.08-0.14 ms at x6, once per 6 m.
- CPU x6, full frame (`cost.mjs`, street / night): all 54.4 / 56.6, none 47.0 / 56.3: too noisy to read (load 20); the isolated figure above is the usable one.
- SwiftShader 720p, street: all 3,317 ms, clutter off 3,404, weathering off 3,116, both off 3,092: the weathering is about +6% on a software GPU (pixel ALU: three noise reads, one
  atlas read), the clutter is inside the noise.
- `work/v86/tools/perf.mjs` base vs out, two runs each (720p street 5.6, 5.8 vs 4.9, 6.2; park 6.4, 6.6 vs 6.0, 6.8; night 6.4, 6.6 vs 6.3, 7.2; 1440p street 8.3, 8.6 vs 8.3, 8.5):
  the two builds overlap. Boot 5.1-5.6 s base, 5.4-5.9 s out. Calls differ by run (random props), so they cannot be compared that way.
- Page size: +25 KB JS, no assets.

## Quality ladder (perf3)

By cost type: **level 1 drops the weathering** (pixel ALU, the fill-rate step: SwiftShader +6%, one uniform, no recompile), **level 2 hides the clutter meshes** (draw calls: the CPU step,
the same level that drops AO, which is also where perf3's CPU-bound path lands). Both are read live from `PERF.level`; `B2.lvW` and `B2.lvM` set them. perf3's own table is
unchanged (its `test_perf3` passes); this is the addition to it.

## Tests (on `work/bldg2/out.html`, logs in `work/bldg2/tests/`)

| test | result |
|---|---|
| `test_bldg2` | PASS, 11 checks: every kind placed, numbers unique per street side and the right parity (0 duplicates of 2,576), 8 meshes and <= 16 extra calls, wall shader patched, a plate paints blue pixels on screen, lamp share by hour, perf levels 0/1/2/0, no new program after the first render (day, dusk, night, rain, levels 1 and 0: 0 of 253), grass mask reset, cost, `__B2=false` builds and patches nothing, no page errors. Also PASS with bldg1 in the chain |
| `test_look2` | PASS |
| `test_facades` | PASS, but its 30 s `goto` timeout fails on this loaded machine (base too); run as `work/bldg2/test_facades_long.mjs` (same file, 300 s) |
| `test_fixshader` | PASS |
| `test_perf3` | ALL PASS |
| `test_policehit` | PASS |
| `test_fight2` | fails `attackRhythmVariesNoSimultaneousStarts`, `outOfReachFoeDoesNotLockOthersOut`, `hudShowsInFight` ("reading 'duration'"), identically on the build without bldg2 (the other session's fight edits) |
| `work/stutter.mjs` | bldg2 links 0 programs after boot; the one late program is a SpriteMaterial (base had 4, characters) |
| QA bot `--tag bldg2 --vs v88` | page errors none; detector counts equal to the same sources without bldg2 (`--tag bldg2n`): grass 839, feet 79, buildings 1, props 32, camera 45-47. Against the v88 run the counts moved (grass 5,575 -> 839, feet 5,640 -> 79) because the current sources of other agents differ from v88, not because of this step. `work/qa/diff_v88_bldg2/`: 215 of 478 pairs changed over 1% |

## Shots (`work/bldg2/shots/`)

`before_<name>_<close|far>_<day|night>.png` and `after_...` (13 cameras: 6 houses, 3 blocks of flats, 2 shops, 2 balcony views; close = 7 m, 17 m for flats; far = 50 m; day 13:00,
night 22:30) from `cams.json`. Side by side, before left and after right: `ba_close_day_1-4.jpg`, `ba_close_night_1-4.jpg`, `ba_far_day_1-4.jpg`, `ba_far_night_1-4.jpg`. Door close-ups: `d_*_door_*.png`.
The shop cameras are weak (shops here mostly get an air conditioner or a corner plate, which sit small in the frame).

## Tried and dropped
- Plate beside the door: it landed over the windows on narrow fronts. Now at the front wall's far corner. Same for dishes (mid-wall landed over upper windows).
- Bicycles and tall plants on balconies: the 1 m solid parapet hides them; bikes moved to the entrances, planters to the parapet top.
- A two-size number atlas (256 px cells, 7,000 px tall): halved to 128 px cells (3,622 px tall).
- Not looked at in shots with bldg1 in the chain (its work was still moving); `test_bldg2` passes on a build with both, and no hook from bldg1 was needed.

## Known limits
- Kit-described houses (porches) have no entry in `YP.doors`, so their plate goes to the road-facing corner and they get no canopy, lamp or cabinet. About half of 5,099 houses get a plate (no named street in reach, or a wall under 3 m, or eaves under 2.6 m).
- The stairwell strip cannot tell whether the facade already shows one; it is drawn over the windows at 60% of tall blocks.
- Dishes and weathering colours are one palette each; weathering reads subtle by design and most visible at 5-40 m.
- Lamps give off no light pool on the wall; they only glow.
- The sill streaks assume the facade atlas layout (rows 2 and 3 of 4, 128 px tiles); a facade style with a different tile would show streaks in the wrong place.

## Credits to add
None. The plate lettering is Arial from the canvas; every shape is generated.
