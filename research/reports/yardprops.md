# yardprops: yard things that stand where they belong and look made (2026-11-27)

Owner: "kas čia per nesąmonė". Next to a plank shed, the firewood pile was a slanted wedge with a blurry photo of log ends on a pallet. Grass
blades poked through it, and it sat half over the shed door. The door itself was a flat brown rectangle.

Files: `pipeline/yardprops.js` (about 33 KB), `pipeline/add_yardprops.py`, `work/test_yardprops.mjs`, and `work/yardprops/build.sh`
(pipeline/build.sh with `yardprops` after `breakables`; `sh work/yardprops/build.sh /abs/out.html [noyard]`). Iteration used
`work/yardprops/pre.sh` (the prefix chain up to breakables, then yardprops and the tail). Tools are in `work/yardprops/tools/`: `run.mjs`
(page runner with a camera hook), `audit.js` (the audit), `yards.mjs` (fixed views) and `ab.mjs` (cost).
Everything is a runtime wrap: `P2_SITES.logs` (replaced), `P2_SITES.bale`, `p2Load`, `defDoor`, `defPost`, `buildWorld` (twice),
`objMeshes`, `bkInit`, `buildExtra` and `grassMap`. No other step file was edited and there are no new assets: every texture is drawn on
a canvas at load.

## Audit: whole town

### My audit (`tools/audit.js`, same chain with and without the step)
Floating and sinking are measured against the ground as drawn (the blade map's height render), not against GY.

| | before | after |
|---|---|---|
| things checked (props2 yard and street things, objects' ground things) | 3,424 | 3,357 |
| standing in front of a door (shed, garage, or house door and its swing) | 221 (205 of the 305 firewood piles were on the shed door) | 0 |
| a corner floating more than 5 cm over the drawn ground | 838 | 9 |
| inside a building outline | 0 | 0 |
| overlapping each other | 8 (street-file benches and a bin in parks) | 8 (hand data, left alone) |
| a fence or hedge line through it | 16 | 15 (street-file benches) |
| grass blades or flowers inside the footprint | 2,961 | 661 (only tables, benches and hoops; they stand on legs, left on purpose) |

### QA bot (`node work/qa/run.mjs work/yardprops/out.html --tag yardprops --cats yard,props --vs v87`)
Diff: `work/qa/diff_v87_yardprops/`.

| detector | v87 | yardprops |
|---|---|---|
| props: total hits | 498 | 60 |
| props: floating | 485 | 19 (posts 14, treeS 3, bush, plant: none of these are this step's) |
| props: floating, by kind | fpicket 161, breakable 76, mailbox 36, doghouse 39, logs 28, well 14, signs 53, ... | 0 for each of these |
| props: in a wall | 12 (breakable fences through buildings) | 1 |
| props: sunk more than 20 cm | 1 | 40 (crossing signs 27, give-way 5: on their own foot beside a ditch; plus single cases) |
| grass inside props | 609 (doghouse 203, logs 228, bale 86, well 69, ...) | 8 (house 5, industrial, shed, shelter: building footprints, not props) |
| grass (all) | 6,176 | 5,575 |
| every other detector | | unchanged |

## What changed

### Firewood (malkų rietuvė)
- There are 276 piles: one shed in eight, as before. None go against garages. 29 sheds have no wall stretch clear of their doors, so they
  get no pile.
- Each pile is built from split logs. Every log is a wedge cut from a round log: the end cap shows rings around the pith and a bark rim,
  the curved face is bark, and the flat faces are split wood.
- The logs are stacked in rows on two rails, with cross-stacked columns at both ends. A dark core behind them stops the gaps from showing
  the wall.
- Each pile mixes four woods: birch with white bark, alder, spruce, and greyed wood.
- There are two looks:
  - 2.2 m long, under a lean-to of wavy grey asbestos-cement slate on two posts, with a ledger fixed to the wall.
  - 1.3 m long, under a blue tarp held down by two logs.
- Placement: on a wall stretch clear of the doors (door width plus 0.3 m each side) and the corners, with the back 8 cm off the wall,
  facing out.
- The logs and rails are props2's own rows (one InstancedMesh per 200 m cell, as before), so breakables still scatters them; the debris is
  now split-log sized (0.42 m). The slate roof, posts and beam are one InstancedMesh, and they stay when the logs fly.

### Doors
- All 2,209 kit shed doors and 1,190 garage doors are now real geometry instead of flat quads.
- A shed door is a plank leaf (6 boards with grooves and grain) set 1.8 cm behind a 7 cm board frame. It has two ledges and a diagonal
  brace, strap hinges with pintles, a handle and a latch.
- A garage door has a steel angle frame and two leaves with a centre gap, edge lips and a rib. It has three hinges a side, a handle and a
  hasp. It is scaled to its opening.
- Colours are the ones the kit picked.
- There are three door models, instanced per 400 m tile (341 small InstancedMeshes, each culled on its own). Memory is 3 templates of
  about 130-230 triangles.
- Doors cast no shadow, as before.
- House doors are left to the kit and steps steps.

### Hay bales and dog houses
These were the blurriest models in the shots, so they were rebuilt:
- Hay is either round bales in white, green or black film (with a spiral on the ends) or a stack of six small square bales with twine.
- The dog house is a plank kennel with a felt roof and a round-topped door.

### Placement and seating
- Yard things at a door are dropped (39), and one lying across a fence is dropped.
- Dog houses within 0.5 m of a wall turn to face away from it and sit 10 cm off.
- Rain barrels and gas bottles stand 6 cm off their wall.
- Every yard and street thing stands on the lowest corner of its footprint, 2 cm under the ground as drawn. Tables and benches go 4 cm
  deeper. Signs, lamps and bollards stand on their own foot.
- How the ground height is found: once the world is final (after swim has cut its stream channels), `ypGndBuild` interpolates the 24 m
  ground grid the way its triangles are drawn, together with the green sheets on top of it. It takes 9 ms. The drawn ground lies on
  average 2.6 cm under GY, and much more by ponds, which is why things used to float.
- Street fences:
  - Picket and panel fence panels sit on their lower end.
  - The feet of the garden fence quads go down to the drawn ground.
  - The street files' fence boards and wire drop by as much as the ground sags under each piece. Breakables' saved matrices are
    re-read, so a broken piece comes back where it now stands.
  - 46 fence pieces that ran through a building footprint are removed, including the one through the flats at (-146, -572).

### Textures
- All new textures are canvas-drawn greyscale detail under vertex colours.
- They follow look2's rules: display values, `NoColorSpace`, anisotropy 8, mipmaps.
- UVs are in metres, so planks, rings and bark keep their size on every pile and door. No photo texture is stretched.

## Shared grass mask (for the `steps` agent and anyone else)
- `window.GRASS_MASK` is an object of named lists: `GRASS_MASK.<owner> = [[x, z, halfWidth, halfDepth, yaw], ...]`.
- Whoever loads first installs a `grassMap` wrapper that draws every list's rectangles into the blade map as "not grass". That removes
  both blades and nature's flowers, which read the same map.
- Each owner replaces only its own list. `GRASS_MASK.yardprops` holds 2,532 rectangles: each footprint plus 0.2 m, because the blade shader
  reads the 0.31 m map bilinearly.
- `pipeline/steps.js` (still in progress) has its own `STP.boxes` cover, drawn as a block mesh. The two compose, since each wraps
  `grassMap`. The integrator can fold one into the other: `STP.boxes` entries are corner lists plus a top y, while `GRASS_MASK` entries
  are rotated rectangles.

## Cost
- Page size: +33 KB (JS only).
- Determinism: two builds of the step from the same prefix are byte-identical.
- The full `build.sh` chain does not run right now: another agent's in-progress `water3.js` edit is a syntax error at `w3Index`. All
  tests below ran on the stable prefix built at 12:46 (v87 chain) plus this step and the tail.
- Render, measured in the page by switching these meshes on and off on the same frame (median of 40 frames, Metal):

  | view | on | off | extra draw calls |
  |---|---|---|---|
  | shed | 4.2 ms | 3.8 ms | +49 |
  | yard | 4.6 ms | 4.4 ms | +34 |
  | shed 749 | 4.4 ms | 4.1 ms | +50 |

  These calls include the props2 logs, bale and dog-house rows, which existed before; the new ones are the slate frames, the second pile
  look per cell, and the door tiles in view. Each pile is about 2,900 triangles.
- `grassMap` (runs every 30 m of walking): +0.1 ms for the mask.
- At load: pile placement 55 ms, ground function 9 ms, seating 4 ms.

## Tests (on `work/yardprops/out.html`; logs in `work/yardprops/tests/`)
| test | result | note |
|---|---|---|
| `test_yardprops` | PASS | 13 checks, including byte-identical builds, the pile-scatter round trip and the shared mask |
| `test_breakables` | PASS | `witnessHeatAndShout` failed on 2 of 5 runs with no pedestrian in range (random peds); reruns pass |
| `test_props2` | only "every props2 mesh loaded and shown" fails | it fails on the `plant_*` rows identically on the base build (the bushes step hides them) |
| `test_pedbush` | all passed | |
| `test_nature` | PASS | |
| `test_fight2` | PASS | |
| `test_policehit` | PASS | |

## Shots (`work/yardprops/shots/`)
- `ba_sheds.jpg`: before and after at the owner's spot (plank sheds at (192, 123) and (749, 204)). Before: the wedge on a pallet over a
  flat door. After: a framed plank door with a tarp pile beside it.
- `after/*_pile.jpg`, `c4/` (doors and garages), `kinds_after/` (every yard model).
- `ba_yards1.jpg` and `ba_yards2.jpg` (8 yards), with `before/` and `after/` singles.
- QA sheets are in `work/qa/diff_v87_yardprops/`.

## Limits / not done
- House doors from KIT-described houses (porch doors) are not in the door list, so things are not kept off them. House doors from the
  kit defaults are.
- Street-file benches that overlap each other or a fence (8 and 12) are hand data and stay as they are.
- Legged tables on slopes bury their uphill legs.
- Crossing signs beside ditches count as "sunk" in the QA bot.
- gvhouse, aivhouse and house5a yard items are inside their GLBs and were not audited.
- Ground next to ponds is still dug out (QA item 2, water's step). Things there now follow the dug ground.
- Not replaced, because they looked acceptable in the shots: wells, mailboxes, dumpsters, tables, barrels, gas bottles and AC units. The
  game has no compost boxes, washing lines or pallets to fix.

## Credits to add / remove
Nothing new to add. These props2 models are no longer drawn, so their credits can go, and the integrator can drop their GLB blocks (about
125 KB) from `add_props2.py`: Wood log pile - PS1 Low Poly by wersaus33; Hay Bales by FrodoUndead; hay bale by GAIA.; Dog House Free by
donnichols.
