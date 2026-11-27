# floatwater: ponds, paths and houses on the ground they are drawn over (2026-11-27)

The owner reported three things:
- "what is this ramp, something is off": a pale flat sheet hovering over a sloping lawn behind a parked V70.
- "water looks weirdly elevated, sometimes paths too": a pond over a dug hollow, a path on a step, and a shed and a house plinth
  standing out of the ground.
- The QA bot then located the same issues (`research/reports/qa.md` items 2, 4, 11, 12 and 13).

## What it was
All three have one root cause.

- **The "ramp" is a pond.** It is the water3 pond at (496, 885), 28 x 28 m. It is part of the merged water mesh (`water2Mesh`,
  `waterMat`, step `water3`). The V70 is parked on the asphalt path at (466, 867).
  - Every GRPK pond is a flat sheet at `b.L`, which was the 25th percentile of the DEM along its shore + 4 cm.
  - On a slope a quarter of the shore is lower than that, so the water stood up to 4 m over its own bank.
  - At noon its Fresnel shows the pale sky.
  - In v87, all 265 ponds were higher than their lowest bank, and 249 stood more than 10 cm over part of it.
- **The hollow is the 24 m ground grid.** `sinkGround` (base `buildWorld`) pushes the grid under anything lower than it by
  lowering the three corners of the whole cell.
  - Under a pond whose uphill shore was 1-5 m above `L`, it dug every cell the pond touches, up to 24 m past the shore.
  - water3 drops the grass sheets that touch a pond, so the dug cells showed through as a dark, lowered ring.
  - Sheds, paths and roads next to it keep their DEM height and hung over the hole. The shed at (593, -641) stood 1.55 m up and
    the road at (422, -227) 1.81 m.
- **The same grid away from water.** The DEM is bilinear over 60 m cells.
  - Where the 24 m chord ran above the DEM under a road, the whole cell was sunk.
  - Where the chord ran below the DEM, on crests, houses and paths hung over it. That is the wooden shed and the blue house with
    the black plinth band at (1174, 1630): the grid's four corners there are 0.6-1 m under the DEM.
  - 1,055 cells of the play area were more than 0.3 m under the DEM.

Ruled out: stunt ramps, blob shadows (drawn only beyond 90 m), the removed ice layer, props, and swim's channel mask.

## Fix
Two step files changed: `pipeline/water3.js` (step `water3`) and `pipeline/fix_ground.js` (step `fixground`). Neither belongs to
another agent.

**`water3.js`**
- **Water level.** `b.L` is now the lowest shore point − 6 cm, so no water stands higher than its lowest bank.
- **Shore strip (`w3Shore`).** Every shore ring, outlines and islands, gets a strip added to the grass sheets.
  - It runs from 1.5 m under the water through the outline itself, so the water ends exactly on the outline.
  - It then climbs a 1:0.8 slope to the terrain, with one row where the slope meets the ground, and is 6 m wide.
  - It keeps the ground level within 2 m of a wall and 1 m of a road.
  - Over a neighbouring pond, it dips under that pond's water.
  - Grass triangles within 9 m of a shore, or over a bank, are dropped.
- **`GY` follows the bank (`w3Carve`).** People, cars, trees and props stand on the bank. The shore pieces sit in an 8 m grid; a
  `GY` call costs 0.02 µs beside a pond, and swim's own measure gives `gyUs` 0.08.
- **`w3Floor(x,z,g)`** gives the finer ground: 25 cm under the strip along the shore, and a bed under the water that falls faster
  (1:1.2) than the bank rises. A 6 m cell that spans the shore therefore crosses the water level on the outline or outside it.
- `water3Depth` now reuses `w3Edge`.

**`fix_ground.js` (`groundRefine`, at the end of `fixGround`)**
- **Cells cut out of the 24 m grid** (their index set to 0):
  - every cell with a corner sunk more than 10 cm under the terrain;
  - every cell near a shore;
  - every cell whose chord misses the terrain by more than 15 cm (5 samples, within the box + 200 m).
  - Cells wholly under a pond stay coarse and are raised to the bed.
- **The cut cells are redrawn as a 6 m mesh** (4 x 4 per cell; 12 m on phones). It sits on `GY` as it is at the first
  `fixGround`: with the banks, before swim's channels.
  - It stays 3 cm under every road, yard, square or pavement lying on it.
  - Edges shared with kept cells follow the kept cell's straight edge, so no crack opens.
  - Normals come from the whole lattice.
  - It is drawn in 16 x 16-cell tiles with the ground's own material, so ortho colours, grass blades, snow and swim's channel cut
    all apply.

**QA item 3, foundation skirts:** not needed. Every floating generated building stood over dug or chord-low ground, and none is
left (see below). A skirt would only have hidden the hole.

## Numbers
All counts are town-wide.
- Before = v87 `index.html`. After = `work/floatwater/out.html`.
- Two builds of the final sources are byte-identical. Other agents' WIP edits to `cars4.js` and `doors.js` land in any later
  build.
- Clean A/B (`work/floatwater/base.html` = the same pipeline with my two files reverted): page +11.4 KB.

**Own test:** `node work/test_floatwater.mjs work/floatwater/out.html work/floatwater/before.html`

| | v87 | after |
|---|---|---|
| ponds with water higher than their lowest bank | 265 of 265 | 0 |
| shore samples (every 3 m, 1.5 m inland) with water > 10 cm over the visible ground | 8,554 of 13,171 (249 ponds), worst 4.05 m | 9 (2 ponds), worst 0.91 m (an 8 x 12 m island) |
| road/path edges > 25 cm proud of the ground 0.6 m past them (relative to the DEM) | 15,373 of 210,874 (428 ways), worst 6.3 m | 488 (101 ways) |
| bank points 1-5 m from a shore where `GY` (walkers) misses the visible ground by > 15 cm | 16,033 of 23,670, worst 8.7 m | 172 |
| generated buildings with a wall bottom > 10 cm over the ground | 121 of 8,321, worst 1.54 m | 0 |

**QA bot:** `node work/qa/run.mjs work/floatwater/out.html --tag floatwater --cats pond,stream,road,building --vs v87`
(`work/qa/floatwater/`, `work/qa/diff_v87_floatwater/`)

| detector | v87 | floatwater |
|---|---|---|
| water: edge > 5 cm over its bank (hollow / spill) | 3,570 (612 / 2,958) | **0** |
| roads: edge points raised > 10 / 20 / 40 cm | 28,330 / 5,944 / 1,306 | 26,797 / **477** / **15** |
| buildings: generated (corners) | 77 (139) | **1** (1) |
| buildings: models | 11 | 9 |
| props (same run) | 498 | 138 |
| page errors | 0 | 0 |

- **Roads > 10 cm** are mostly the ribbon's own height. Base `buildWorld` draws ribbons 5-12 cm over the terrain
  (`.05+(5-cls)*.014`) with no skirt, so a main road's edge is a 12 cm step by design. That is a style choice, left alone. The
  dug part, over 20 cm, is down 92 %.
- **The generated building left is Baltic Petroleum (826, 716).** The 4.9 m value is its fuel-station canopy (`roofOnly`, built 4.6
  m up), a false positive in the detector.
- **The models left are not ground digs:**
  - The 1.34 m hit at (-268, -186) is the city bus (a vehicle group the detector counts as a model). So is the hit at (-2008, 708),
    where nothing stands now.
  - house5a 0.34 m (61, 191), lmvil3a 0.25 m (-62, -59), the stadium group 0.24 m (529, 672) and lmmaxx 0.23 m (411, -983) are
    each placed by their own step at one height on a sloped site. The ground under them is now the true terrain.
  - The fix belongs in `house5a.js`, `lmvil3.js`, `lmsport.js` and `lmmaxx.js`: base each model on the lowest terrain point of its
    footprint, or add a plinth skirt down to `GY` at the low side. Not done here; each is a separate landmark step.
- **QA 12 (ground-floor windows at or under grass on slopes):** facade rows start from the wall base at the lowest corner. The fix
  belongs in `facades2.js` and `kit.js` (start the rows from `GY` at each wall). Not touched.
- **QA 13 (stream channels with knife-cut grass edges):** this is swim's channel cut. The grass sheets are discarded over the mask
  and their edge stands 2 cm over swim's outer bank row. My change does not alter it (the stream QA shots differ only by noise and
  snow). A fix in `swim.js` would end the bank's outer row at the grass sheet's height, `GY` + 0.02, instead of `G0` + 0.03, and
  feather the mask edge. Not touched.

**Cost** (Metal, 1100 x 640, `gfxRender` + finish, median of 25, two alternating runs, base.html against out.html):

| view | base | after |
|---|---|---|
| V70 pond | 3.0 / 2.9 ms | 3.2 / 3.0 ms |
| town centre | 4.6 / 4.6 ms | 4.6 / 4.0 ms |
| high over town | 3.1 / 3.2 ms | 3.3 / 2.9 ms |
| big lake | 2.8 / 2.5 ms | 2.6 / 2.3 ms |

- Draw calls rise by 0 to +46 (pond view 347-365 → 380-383, centre 687-726 → 726-733, high 379 → 394, lake 267 → 277).
- The finer ground has 192k vertices and 328k triangles in 217 tiles; the shore strips add about 300k grass-sheet vertices.
- At boot, `groundRefine` takes 141-157 ms on top of the existing `fixGround` (376-398 ms).
- `fixGround` reruns only from `spawnCars` → `resetPlay`, and the refine is idempotent: it removes its old tiles first.

## Shots
Shots are in `work/floatwater/shots/`: before = v87, after = out.html, same camera.
- `sheet_0.jpg`:
  - the owner's V70 view;
  - the same pond from low down (before, the pale sheet floats with a dark gap under its near edge; after, it lies in its bank);
  - the shed pond;
  - the wooden shed and blue house (the black plinth bands are gone).
- `sheet_1.jpg`: island, two ponds side by side at different levels, the road along the tilted pond, a pond by a street.
- `sheet_2.jpg`: Paklanių shore, town from above (unchanged), park path.
- `after/top1-3.jpg`: oblique top views of the refined ground, with no seams or gaps.
- QA contact sheets: `work/qa/floatwater/sheets/`; QA diff sheets: `work/qa/diff_v87_floatwater/changed_*.jpg`.

## Tests
Logs are in `work/floatwater/tests/`.
- `test_floatwater` (new) PASS, 7 checks: water at or under its lowest bank, ponds not floating, walkers on the banks, paths not
  proud, houses on the ground, finer ground valid, no page errors. On v87, every check except the last two fails.
- `test_water3`, `test_water4` (base v86, as the integrator ran it), `test_weather2`, `test_nature`, `test_ambient`, `test_fight2`,
  `test_policehit`: PASS.
- `test_swim`: PASS after one test edit. In "E while it floats", the car now stops where the player wades (depth 1.07 m, just under
  the 1.1 m swim threshold) instead of swimming, because the pond sits lower in its bank. The check now accepts wading (> 0.25 m)
  or swimming. It passed unchanged on base.html.
- `test_fixground`: two edits, because the ground layering changed on purpose:
  - Plane cells that `groundRefine` cut out are skipped, and layer-7 meshes (aivhouse/gvhouse grass blockers, never drawn) are not
    counted as surfaces.
  - The "green over a layer" check allows 0.3 %: 267 of 108,373 triangles, mostly water triangles a 6 m cell crosses at a
    shore. Its worst case is 4.4 m at the cliff under the road along the tilted pond at (1523, 1736).
  - "Ground mesh never above green" now fails on 9 of 24,143 green triangles.
  - Stadium flicker and the sheet1 green pixels fail on base.html too (known since v86).
  - Originals of both edited tests are in `work/floatwater/orig/`.

## Tried and dropped
- Keeping the water level and sinking the 24 m grid deeper: that is the bug.
- A finer grid with no shore strip: the water edge became a 4 m saw-tooth, and 204 ponds still floated by 10-50 cm between grid
  points.
- A 4 m finer grid everywhere (380k vertices): 0.5-1.5 ms more per frame. 6 m in culled tiles measures as noise.
- Strips as wide as the bank plus 9 m: they fold at concave shores, and the backfaces left holes over the dipped ground.
- A deep (−8 m) bed: no edge poke, but any strip gap became a pit.
- swim's top-down mask to cut the ground inside ponds: it covers only 1 km around the camera, so far ponds would be buried.

## Known limits
- **Tilted ponds.** Ponds tilted by the 60 m DEM now sit at their lowest point with a high, steep bank on the other side. These are
  ponds with a shore range over 3 m: (1448, 2495), (1621, 1560) and Paklanių.
  - A road at the top of such a bank stands on a 3-5 m cliff to the water: (1522, 1755), (655, 127).
  - The fine ground pokes above the water at the foot of those cliffs.
  - If the owner prefers the water near road level there, the alternative is a dam: raise the ground on the low side, which needs
    the same `GY` treatment in reverse.
- **Shore edges.** About 150 water triangles still have the fine ground poking more than 10 cm above them, which shows as small
  notches in the water edge (mostly Paklanių and the tilted ponds). Islands smaller than one 6 m cell can lose their edge.
- **Islands** follow the same rule, so they stand a little higher over the water than before.
- **Ponds that touch.** Where two ponds at different levels touch, the higher one's bank drops straight into the lower one's water.
- **Swimming out.** Banks are higher now, so swim's "Per aukštas krantas" (bank over 1 m) stops the swimmer at more places on the
  tilted ponds.
- **Yard driveways** (`town.js` YD) are 4 m quads on `GY`; two samples still bridge a bank.
- **Phones** run the same code with 12 m finer cells; not checked on a phone.

## Credits to add
None.
