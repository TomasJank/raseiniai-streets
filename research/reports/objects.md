# objects: dishes, AC units, yard hoops, garden tables, rain barrels, gas bottles (2026-11-24)

Status: done, preview `work/build/v76-preview.html` (= v75 + `objects`). Not in `build.sh`, not committed, not deployed.

## Files
- `pipeline/objects.js`, `pipeline/add_objects.py`: the step. Runs after `hud2` (needs props2: `p2Solid`, `p2Road`, `P2.sites`).
- `pipeline/objects/{key}.glb` + `objects.json`: 8 converted models.
- `research/assets/sketchfab/objects_models.json` (per-model table) and `objects_convert.mjs` (runs the unchanged `props_convert.mjs` on that table, output to `pipeline/objects/`).
- `work/test_objects.mjs`.
- Pictures: `research/prototypes/objects/sheet1.jpg`, `sheet2.jpg` (street-level shots), `shots/`, `models/` (converter preview sheets).

## Models
| key | source | size (w x h x d m) | tris | KB |
|---|---|---|---|---|
| dish | Rusty House Satellite Dish (TomasKiniulis) | 0.73 x 0.71 x 0.75 | 1099 | 33 |
| ac_a | Lowpoly Air Conditioner Outdoor Unit (l0wpoly) | 0.8 x 0.55 x 0.3 | 100 | 11 |
| ac_b | AC Outdoor Unit - Low Poly (Samad.Ahmed), pipe and loose label dropped | 0.8 x 0.55 x 0.3 | 348 | 16 |
| hoop | Basketball Hoop (s4shko_), rim at 3.05 m | 1.8 x 3.95 x 2.25 | 1018 | 33 |
| table_a | Picnic Table - Low Poly (derek_flanagan) | 1.8 x 0.75 x 1.55 | 224 | 19 |
| table_b | Garden Wooden Chair & Garden wooden Table (Ykc): table with two benches | 1.5 x 0.75 x 2.0 | 532 | 17 |
| barrel | Plastic barrel (BlackMike), blue | 0.57 x 0.9 x 0.53 | 400 | 23 |
| gas | Gas Bottle [Low Poly Realist] (Islide): a pair, recoloured red in the shader | 0.6 x 0.6 x 0.28 | 400 | 18 |

All textures 256 px WebP. **Dropped: hoop 3503 (d77danny).** With its rim at 3.05 m the rim is 0.8 m across and the fan board 2 m wide (about 1.6 times too big for its height); no single scale is right, so only s4shko_'s hoop is used.

## What is placed (one build, `test_objects.mjs` counts)
| kind | placed | where |
|---|---|---|
| satellite dish | 696: 429 houses (one in ten, under the eaves), 267 on blocks of flats (1-3 each, 7 of them hung on balcony fronts, the rest on the wall between floors) | only on walls from which the dish can swing to look south; aimed due south within 25 degrees, 27 degrees up |
| AC unit | 355 (ac_a 183, ac_b 172): 220 on the ground against a side or back wall, 135 on the 1st-2nd floor; shops 257, flats 70, industrial 24, civic 4 | shops and public buildings 1-2, one block of flats in three, a few industrial buildings |
| basketball hoop | 90 | beside one driveway in about fifteen (driveways long enough, clear of the parked car), near the house end, board out over the driveway; not under tree crowns |
| garden table | 478 (244 + 234) | beside or behind one house in ten, 1.2-2 m out from the wall |
| rain barrel | 809 (633 houses, 176 sheds) | at a corner, one house in eight (back corners first), one shed in twelve |
| gas bottles | 359 | against a side or back wall, one house in fifteen |

Placement is computed in the page from the world (seeded by `hash`, so every load is the same). Ground things refuse: buildings, carriageways plus 2.4 m of pavement, paths, parking lots, water, fences and walls, props and tree trunks, props2 places, each house's driveway corridor (from the gate, as the town code lays it) and the strip behind the house where the town code may put a vegetable bed, and each other. Wall things need a real outside wall (inside is that building, 0.8 m out is open), drawn by `addBuilding` (landmark/model buildings are skipped), and keep clear of balconies.

Collision: tables, barrels, gas bottles and ground AC units go through props2's `p2Solid` (jump top = model height, all under 1 m so jumpable); the hoop is a 9 cm post with a 3.95 m top. Dishes and wall AC units have none.

## Performance
- One InstancedMesh per model for the whole town (8 draw calls at most). Every 4 m the camera moves, the instances within the model's `far` (dish/AC 110 m, hoop 150, tables 90, barrel 70, gas 60; shrunk with perf2's small-thing level) are copied to the front of the buffer; shadows off from perf level 3.
- Page: +251,879 B (232 KB model base64, 19 KB JS). Placement takes about 75 ms at load.
- `node work/fps.mjs` (Metal): 60.3 fps before and after (capped). Load 4.9 / 4.9 s before, 5.2 / 5.1 s after (two runs each, machine busy).
- At the start view: +14 draw calls (7 meshes, beauty + shadow), +17k triangles. `test_perf` draw-call counts at levels 3-5: 408/347/238 before, 408/349/239 after.

## Checks (scratch copies against the objects page)
- `test_objects` all PASS: two builds byte-identical; every model placed and loaded; counts in range; drawn instances = places within draw distance; every dish faces south (within 30, actually 25) and 20-35 degrees up; nothing in buildings, roads or lots, ground things on the ground, wall things against their wall; no overlaps; every ground thing solid with jump top = height; a pedestrian walked at 30 of them never got inside; no console errors.
- `test_props2` all PASS, `test_solid` all PASS, `test_jump` PASS, `test_perf` ALL PASS (base too), `test_kit` all 14 PASS (kit = objects page, base = the chain without kit + objects).

## Seen and accepted / not done
- A few tables stand on grey or brown ground: that is the orthophoto ground class (a paved yard, garden soil) which the CPU cannot read; parking lots, roads and the town code's beds are avoided.
- Dish colour: 588 of 696 are drawn light grey or off-white (per-instance brightness and warmth through instanceColor; the shader keeps the texture's light and dark, so the grime stays), 108 (about 15%) keep the rusty texture. Dishes on high walls of blocks are small from the street.
- Only 7 balcony-mounted dishes: few balconies face a wall direction from which a dish can look south; the rest of the block dishes are on the wall.
- Hoops near the edge of a tree crown can still happen (crowns are checked against the board centre only).

## Credit text (appended to the in-game credit line by `add_objects.py`)
Objects from Sketchfab, CC BY 4.0 (modified): Rusty House Satellite Dish by TomasKiniulis; Lowpoly Air Conditioner Outdoor Unit by l0wpoly; AC Outdoor Unit - Low Poly by Samad.Ahmed; Basketball Hoop by s4shko_; Picnic Table - Low Poly by derek_flanagan; Garden Wooden Chair & Garden wooden Table by Ykc; Plastic barrel by BlackMike; Gas Bottle [Low Poly Realist] by Islide
