# terrain2: dams on tilted ponds, stream banks that meet the lawn, landmark models on their ground (2026-11-27)

The three items left in `floatwater.md` under "Not fixed here". Item 4 of the brief (ground-floor windows on slopes) was dropped
by the integrator; a buildings agent owns all window work.

Files:
- new: `pipeline/terrain2.js`, `pipeline/add_terrain2.py`, `work/test_terrain2.mjs`
- changed: `pipeline/water3.js` (the shore strip), `pipeline/swim.js` (stream channels)
- unchanged: `fix_ground.js`

Build order: `work/terrain2/build.sh` is pipeline/build.sh (v88) with `terrain2` between `perf3` and `fixshader`.

Other agents were editing `kit.js`, `facades2.js`, `partywall.js` and `fight2.js` during this round. A plain build picks up their
work in progress, so the numbers below come from `work/terrain2/build_clean.sh`:
- It builds the same order from `work/terrain2/root/`: HEAD's pipeline (`git archive`, read only) with my five files copied in.
- HEAD with my files left out reproduces `work/build/v88.html` byte for byte.
- Two builds are byte-identical. `work/terrain2/out.html` is 55.67 MB (+15 KB over v88).

## 1. Tilted ponds get dams
**What was wrong.** floatwater set every pond at its lowest shore point. Where the 60 m DEM tilts a pond, that left:
- the water down in a hollow;
- a high bank up to 6 m on one side, with cliffs under roads at (1522, 1755) and (655, 127).

**What it does now.** 24 ponds have a shore that spans more than 1.5 m of the raw DEM. `t2Dams` treats each of them:
- **Water level:** the median shore height. Water3 now picks this level up by itself, because its lowest shore point is the dam's
  foot.
- **Low side, an earth dam:**
  - a 1:2 inner face;
  - a 3 m flat crown, 0.4 m over the water;
  - a 1:2 outer face down to the terrain.
- **High side, a 1:2 bank down to the water.** This replaces the 1:0.8 cut.
- Every one of the 24 got a dam, because each median sits more than 0.2 m over its lowest shore. Heights from water level to the
  lowest shore:
  - (1448, 2495): 4.4 m
  - (1621, 1560): 3.2 m
  - Paklanių (-1599, 3122): 2.5 m
  - (598, 111): 2.4 m
  - smaller ones: about 1-2 m

**How the dam reaches everything else.** It goes into `GY` before anything is draped:
- `add_terrain2.py` calls `t2Dams()` right after `buildWorld`'s DEM sampler.
- The 24 m ground, grass sheets, roads, buildings, trees, props, water3's level and banks, fix_ground's finer cells and swim's
  depth all follow from that one function.

**The shore strip** (`w3Shore`) for these ponds has rows every 0.8 m over the crown, then every 2 m down the straight faces, out
to the profile's reach. Normals come from the profile.

**Outflow streams** run through the dam in a pipe:
- swim's channel treats the dam footprint as a culvert (`t2DamAt`).
- Its own concrete headwall and pipe mouth stand at the dam's foot.
- Shots: `work/terrain2/shots/spill/sp_1448b.jpg`, `sp_1621.jpg`.

## 2. Stream banks meet the lawn
**What was wrong:**
- The grass sheets were cut straight along the mask, at hw + 1.9 m from the channel's centre line.
- swim's bank rows did not meet them there. The last row stood 3 cm over the ground, and the row before was up to 0.6 m under
  it. That made a step at the cut.
- In ravines the "water never climbs" rule dug channels up to 5.7 m deep between vertical bank walls. The QA `banks` detector
  found 108 of these, for example at (-1357, -1797).

**What changed:**
- **The bank reaches the ground at the mask edge.** From hw + 1.9 m outward it runs 2 cm under the ground as drawn.
  - The height is sampled from the actual grass sheets, ground plane and finer cells (`swTop`, an 8 m grid of the triangles
    near channels, built once).
  - Cadastre channels wider than 3.4 m keep their outer grass 3 cm over the ground, on purpose. It hides the pale stripe the
    ortho map paints there.
- **The cut frays.** The mask fades over 0.8 m past its edge (skirt quads in the mask scene, max-blended).
  - The ground discards against a smooth value-noise threshold in that band, so its edge is an irregular line.
  - The noise is only evaluated inside the fade band.
- **No channel is cut more than 0.6 m (`SW_CUT`) under its banks.** Where the 60 m DEM bulges over a stream's line, the water
  rises with the ground instead.
  - Note for `swim.md`: "never climbs downstream" now holds only within that limit.

## 3. Landmark models on their ground
**What the QA hits really were.**
- I checked the vertices behind every model hit. Most of the reported floats are vertical edges whose foot is already at or
  under the ground. The detector takes the upper vertex when two are tied for farthest.
  - lmvil3a: the corner runs from -1.89 down to -0.87, and the ground there is -1.12.
  - lmmaxx: 5.80 to 6.10, ground 5.86.
  - stadium tower: 20.61 to 20.76, ground 20.59.
  - lmstation: -7.05 to -6.71, ground -6.85.
- house5a's 0.34 m is the rim of a juniper bush (`g_jun3`).
- The bus and the goals on the pitch (the pitch is not "ground" to the detector) are also false positives.
- The real gaps were along a few wall feet.

**What `terrain2` does, at runtime after each model loads, without touching the landmark files:**
- **Lowering:** a model whose whole base floats is lowered to the lowest ground along its footprint. Only the stadium tower
  needed it, by 3 cm.
- **Plinths:** a plinth hangs from every wall or kerb foot down to 0.25 m under `GY`, wherever the ground under the foot is
  lower.
  - A foot is the level bottom edge of a face standing at least 12 cm tall. Stair stringers and treads are not feet.
  - The foot must be the lowest geometry in its 0.5 m cell and under 1 m over the ground.
  - Colour: the average of the model's faces within 25 cm of its base (texture × material), darkened by 15%.
  - The plinth is a child of the model, so it moves and hides with it and the QA sees it.
- **Yard pieces:** house5a's yard pieces (`g_*`) sit on the lowest ground under their box.
- **Models covered:** house5a, lmvil3a/b, lmmaxx, lmsport, lmstation (plus its 12 canopy posts) and the stadium judges' tower.
- **Gaps closed:**

| model | worst gap closed | quads |
|---|---|---|
| house5a | 0.87 m | 1 |
| lmvil3a | 0.98 m | 8 |
| lmmaxx | 0.24 m | 5 |
| lmsport | 0.76 m | 4 |
| lmstation | 0.99 m | 88 |
| stadium tower | 0.07 m | 10 |

The plinths add 232 triangles in all.

## Numbers
**QA bot:** `node work/qa/run.mjs work/terrain2/out.html --tag terrain2 --dets banks,models,water,roads --cats pond,stream,landmark,house,flats --vs v88n`

| detector | v88n | terrain2 |
|---|---|---|
| banks (bank walls next to channels) | 108 (worst 5.7 m) | **2** (0.65 m, 0.45 m over 0.1-0.2 m) |
| water (edge over its bank) | 0 | 0 |
| roads raised > 0.2 / > 0.4 m | 477 / 15 (worst 1.63 m at 654,129) | 455 / **3** (worst 0.77 m at 1068,704, not a pond) |
| roads buried > 3 cm | 2 | 12 (see limits) |
| models float / sink | 6 / 20 | 6 / 20 (all 6 floats are the false positives above; sinks are deliberate foundations) |
| page errors | 0 | 0 |

The diff (`work/qa/diff_v88n_terrain2/`) has 34 of 132 shots over 1%:
- All of them are ponds, streams, or snow-flake noise. House and flats shots are at the noise floor.
- pond-047 changes 82% because its water now stands 4 m higher at median level, behind its dam.

**`node work/test_terrain2.mjs out.html work/build/v88.html`: PASS, 10 checks**

| | v88 | terrain2 |
|---|---|---|
| tilted ponds off their median level | 7 | 0 |
| dam crown samples off the crown height by > 8 cm | no dams | 0 of 1,174 |
| high banks: 4 m in, more than 2.3 m over the water (a cliff) | 947 of 2,178 | 0 |
| high banks: 1 m in, more than 0.75 m over the water | 1,809 | 0 |
| ground as drawn vs `GY` 1-7 m from a tilted shore, > 0.2 m apart | 726 of 8,712 | 125 |
| stream bank vs lawn at hw + 1.95 / 2.4 m, off by > 3 cm up or 8 cm down | 4,255 of 9,638 | 189 of 9,792 |
| `GY` per call beside a dam / in town | 0.47 / 0.02 µs | 1.2 / 0.04 µs |

Other results in the same test:
- Swim depth in the big dammed pond is 3.6 m.
- The dam crown stands 0.41 m over the water, so a swimmer can climb out.
- No stream channel is cut through a dam.

**Cost** (Metal, 1280 x 720, median of 61 `gfxRender` + finish):
- Frame times varied ±1 ms between runs, because other agents share the GPU.
  - Typical: dam view 3.3-4.5 against 3.7-4.8 ms; town centre 4.3-5.6 against 4.5-6.0 ms.
  - Within that noise; per-view draw calls and triangles also vary from run to run (tree LOD).
- Geometry added:
  - grass sheets +75.6k triangles (+34%), from the denser shore strips of the 24 tilted ponds;
  - the stream mask scene +89.6k (drawn only when the mask moves, every 200 m);
  - plinths 232.
- `swTop` at boot was not timed separately; boot times stayed in the 9.5-11.8 s range of v88.

## Tests (logs in `work/terrain2/tests/`)
**PASS on out.html:**
- test_terrain2
- test_floatwater
- test_water3
- test_water4 (base `work/build/v86.html`, shots in `work/terrain2/shots/tests/water4`)
- test_swim
- test_facades
- test_policehit

**test_steps:** "townsfolk standing on a stoop" failed 2 of 3 runs and passed once.
- It passed once on v88 too.
- Ped 0 switches from idle to walk during the 5 frames, depending on the world state at that moment. The stoop is far from any
  tilted pond.
- Every other steps check passes.

**test_fight2:** comboJabCrossHook fails on `work/build/v88.html` as well. The fight agent is changing that step now.

**test_kit:** run with v88 as base, because there is no pre-kit base. It fails `invalidIgnored` on v88 against itself too.
- Against my build, `housesWithoutKeysUnchanged` lists 4 houses: c1750, c2537, c5346 and c9186.
- They stand 2-4 m from tilted ponds whose ground moved 0.2-0.8 m, as intended.
- The fences and cost checks assume a pre-kit base.

## Shots (`work/terrain2/shots/`; before = v88, after = out.html, same camera)
- `sheet_dams.jpg`: outside and crown views of the six biggest dams. Before, the water lies low behind a bare slope; after, it
  stands behind a grassy embankment.
- `sheet_ponds.jpg`: the road at (655, 127) (the water now stands just under it, no cliff), the high side of (1621, 1560), Paklanių, and the
  low sides.
- `sheet_streams.jpg`: QA stream spots 052-055 at eye level and from the side.
- `sheet_spill_ravine.jpg`: outflow pipes through two dams, and the ravine at (-1357, -1797) (before: the camera sinks into a
  5 m cut; after: a 1 m channel).
- `sheet_models.jpg`: the plinth side of each model.
- `stream-056_side` stands in the channel, so it shows the ground from below: a bad camera position, not a bug.

## Tried and dropped
- **A footprint-only plinth** (OSM outline): the model walls lie under the ground along their footprints. The gaps were at
  porches, kerbs and annexes outside them.
- **Skirts from every lowest edge:** they turned the tower stairs into a solid block. They are now limited to level wall and
  kerb feet.
- **A hashed-pixel fray:** it read as square blocks. Smooth value noise replaced it.
- **The noise on every ground fragment:** it cost up to 1-2 ms in town. It now runs only inside the fade band.
- **Six-row shore strips on dams:** their 6 m chords cut through the crown. The walk mismatch went from 172 to 708; the dense rows
  bring it to 131.

## Known limits
- **Median rule:** the median shore is a rule, not a survey. Ponds whose shore is mostly at water level (Paklanių's DEM) still
  get dams of about 2 m, because the 60 m DEM puts half the shore higher.
- **Buried road edges:** 12 road edges beside tilted ponds lie 0.2-0.4 m under the dense shore strip, at (333, -321),
  (413, 991), (680, 1047) and (538, 0). The 8 m road chords dip under the 1:2 bank there.
- **Spillway:** each is swim's headwall and pipe at the dam's foot. There is no inlet structure on the pond side.
- **Stream bank colour:** the outer bank is still flat Lambert green next to the textured ground. The fray softens the line, but
  the colours differ.
- **`GY` cost:** a call beside a tilted pond costs about 0.7 µs more, from the shore-segment lists of the 1:2 profiles. Elsewhere
  it is unchanged.
- **Phones:** the same code runs on phones, which keep the flat stream ribbons (no mask). Not checked on a phone.

## Credits to add
None.
