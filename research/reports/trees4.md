# trees4: one tree look from near to the horizon (2026-11-27)

Owner's complaint: "it looks stupid that from far away trees have one look and then they turn into this other look". Before this
step, crowns within 60 m were trees3's leaf cards and past that trees2's faceted blobs (perf.js LODs 320/80/20 triangles). Bushes
and hedges switched the same way. A second note from the owner: under a roadside crown the cards read as huge flat dark leaves.

New step `trees4` (`pipeline/trees4.js`, `pipeline/add_trees4.py`), inserted **after `bushes`** in the build order. It also changes
`pipeline/trees3.js` and `pipeline/bushes.js`. Test: `work/test_trees4.mjs page.html`.
Build: `sh work/trees4/build.sh $PWD/work/trees4/out.html` (v85 plus the round order with trees4 after bushes).
`work/trees4/base.html` is the same order without trees4 and with the old trees3/bushes files (`work/trees4/*.orig.js`).
Two builds are byte-identical. Other agents changed `carentry.js` and `add_credits2.py` after my test run, so a fresh build now
differs from the tested `out.html` in their parts only.

## What changed

### Far crowns are impostors baked from the near cards
- **Bake at load.** Each card volume is rendered into an atlas from 6x6 directions over the upper hemisphere (hemi-octahedral
  layout). Volumes: trees3's round, weeping and spruce crowns, plus four plant looks. The atlas stores no colour, only:
  - the cards' own shade (height, depth, per-leaf tone),
  - the normal,
  - leaf coverage.
- **Atlases.** Trees use 2048² (three 1020² tiles of 170 px frames). Plants use 1024² (four 510² tiles).
- **Mipmaps.** Built by hand, premultiplied, with the same alpha-coverage preservation as trees3's leaf texture, so far crowns do
  not thin out.
- **Bake cost.** The tree bake measured 87-98 ms (three runs). Plants add a smaller one.
- **Drawing.** Every tree is one instance of a single `InstancedMesh` quad: 73,722 trees in one draw plus one shadow draw. A second
  mesh holds 7,408 plants (props2 plants and the house hedges/thujas).
  - Each instance uses the crown's own instance matrix and colour, so species colour, size, turn and fallen trees carry over.
  - The quad is built in the volume's own space, perpendicular to the view. It blends the four nearest views.
  - Under any non-uniform crown scale the parallel projection stays exact, so a 3:1 spruce needs no special case.
- **Lighting.** Impostors are lit by the same shader as the cards:
  - two-tone sun/shade,
  - light through leaves and sky through leaves,
  - snow on up-facing leaves (`ENV.snow`), fog, night and look2's tone pipeline.
  Snow, night and fog come for free because the material is the same `MeshLambertMaterial` patch.
- **Shadows.**
  - Impostors cast leaf-shaped shadows: a sun-facing quad, alpha-tested.
  - They receive shadows at an estimated leaf position, not on the flat quad: out from the crown centre along the baked normal,
    then 2 m toward the sun like the cards. Without this, a backlit crown came out 18% too bright.
- **Hand-over.** Through trees3's 50-60 m band, the cards shrink into the crown, each over its own random slice. The impostor
  grows in over the first quarter of the band, so the impostor fills in as the cards thin. No dither, no stipple.
- **The faceted blobs are no longer drawn past the card range.**
  - Their chunks are hidden, and they never cast shadows.
  - Inside the range the blob is only trees3's top-down core.
  - The core no longer has the blocky per-cell shade. It has a leaf-sized speckle at 0.85 brightness.
  - The impostor bake includes the same core in its views from above, so top-down near and far still match.

### Bushes, hedges and thujas
- **Far plants are impostors.** They are baked from the same card volumes `bushes` draws near the camera, including the dark core
  (the old mesh at 84%/62%).
  - Plant slots: thuja row, clipped hedge, loose hedge, and one ball for round, mound and upright shrubs and house thujas.
  - House hedges (Gvidas, Aivaras, house5a) join the plant impostor when their house loads.
- **Old meshes.**
  - The props2 plant meshes (853 cell meshes) are not drawn past the card range. That saves their draw calls.
  - Near the camera the old mesh stays as the dark core through the band and goes when the impostor is whole. House cut-out pieces
    follow the same rule.

### Leaves under the crown
- **Smaller, more numerous leaves.** The leaf texture is now 512² with 380 leaves instead of 256² with 60. Leaves are about 0.42
  times as long, about 15-25 cm on a street lime instead of 40-60 cm.
- **Sky through leaves.** Card and impostor leaves now add the hemisphere light from their far side (`T3.sky` 0.9), so a crown seen
  from below has lit, translucent undersides instead of near-black paper.
- **Comparison shots:** `shots/views/pair_under_*.jpg` (looking straight up into a lime) and `pair_under2_*.jpg` (walking under it).

### Quality levels, phones, other systems
- **Quality levels.** Nothing new. The impostors read trees3's `uF3`, which `trees3Update` sets from `T3.R[PERF.level]`.
  - perf3 assigns `T3.R` its own table, and that keeps working.
  - At any level where `R` is 0, every tree and plant is an impostor and no cards are drawn.
  - There is no hook for perf3 to add. If a level should drop impostor shadows, `t4.M.castShadow` and `bs.imp.castShadow` are the
    switches.
- **Phones.** `PHONE`: `T3.imp` is false and nothing runs, so phones keep blobs only, unchanged.
- **AO.** Both impostor meshes are kept out of GTAO's normal pass, like the cards.
- **Collision, snapping and falling.** Untouched. A falling tree's impostor follows its crown matrix to the ground.

### Knobs (`T4` in `trees4.js`)
| knob | value | what it does |
|---|---|---|
| `N` | 6 | views per axis |
| `pad` | .04 | frame margin |
| `lodMax` | 4 | highest mip level sampled |
| `sun` | .9 | direct-sun factor on impostors (calibrated against crowns-only renders) |
| `core` | .6 | plants' baked core against their near core (calibrated by the hedge sweep) |

## Numbers
All measured on an Apple M5 Pro, Metal, on a shared machine (load average 8-14). Wall-clock ms with a 1 px readPixels sync; no GPU
timer on Metal. Logs are in `work/trees4/perf/`.

### Draw calls and triangles
One full frame, beauty, AO and shadow passes (`time.txt`). Fewer calls everywhere: the 3 crown meshes per 320 m chunk and the far
plant cell meshes are gone.

| view | 720p, v86 base → trees4 | 1440p, v86 base → trees4 |
|---|---|---|
| leafy street (centre) | 634 / 5.49 M → 536 / 5.01 M | 777 → 604 calls |
| Raseinių parkas | 690 / 5.66 M → 576 / 4.90 M | 820 → 661 |
| road to the forest by the piliakalnis | 414 / 4.87 M → 344 / 3.98 M | 426 → 350 |
| aerial over that forest (90 m) | 425 / 4.98 M → 347 / 4.07 M | 452 → 360 |
| aerial over the town (140 m) | 534 / 4.81 M → 449 / 4.61 M | 630 → 508 |

### Cost of the far trees and plants
Measured as drawn vs hidden, interleaved 14x6 renders in one page (`ab.txt`). Two runs each. Base is blobs plus old plant meshes;
trees4 is impostors plus core blobs.

| view | 720p base | 720p trees4 | 1440p base | 1440p trees4 |
|---|---|---|---|---|
| street | 0.7 / 1.6 ms, 110 calls | 1.5 / 0.9 ms, 18 calls | 1.9 / 2.0, 190 calls | 1.1 / -0.5, 18 calls |
| park | 2.7 / 0.8, 129 | 2.0 / 0.8, 16 | 2.1 / 0.9, 174 | 0.4 / 0.9, 16 |
| forest road | 2.7 / 2.0, 85 | 0.9 / 1.4, 14 | 2.2 / 2.0, 85 | 1.0 / 1.1, 14 |
| forest aerial | 1.8 / 2.3, 98 | 0.8 / 1.5, 19 | 2.9 / 2.5, 106 | 1.8 / 1.2, 19 |
| town aerial | 2.0 / 2.0, 103 | 2.0 / 2.3, 16 | 2.1 / 1.3, 141 | 1.6 / 1.4, 16 |

- At equal or lower GPU cost the far vegetation takes 14-19 draw calls instead of 85-190. That is the part that matters on a weak
  CPU.
- Fill was the risk: alpha-tested quads lose early-z. It did not show at 1440p, where the impostors are cheaper than the blobs in
  every view.
- `test_trees4`'s interleaved check (forest road, 720p): impostors add 0.4-0.8 ms over drawing no far trees at all.

### Memory and load
- **Memory.** About 22 MB for the tree atlas with mips, 5.6 MB for the plant atlas, 1.4 MB for the leaf texture (was 0.35 MB).
- **Load.** Tree bake 87-98 ms, plus the plant bake and the larger leaf texture (not timed on their own).

### Match between near and far
- **Lone crown, 40 → 80 m.** Coverage x d² and mean luminance across trees3's band (`test_trees4`):

  | crown | worst 2 m coverage step | worst 2 m luminance step | far against near: coverage, luminance |
  |---|---|---|---|
  | round | 5% | 8% | +5%, +7% |
  | weeping | 4% | 6% | -3%, +1% |
  | spruce | 7% | 7-10% | -6%, -14% |
  | hedge piece | 5% | 10% | 0%, +2% |

  - The polish version's blob hand-over had a 5% worst step and a +8% peak. The style change itself was the pop the owner saw.
  - The spruce brightness depends on the sun direction: -15% backlit, +13% front-lit. The impostor uses the horizon views for an
    eye 5-8° below the crown centre, and the spruce's drooping front boughs show that difference most.
- **Whole views.** Crowns only on black, cards everywhere against impostors everywhere, same view:

  | view and light | coverage | colour |
  |---|---|---|
  | forest road, day | +0.8% | G +1.7%, R +4.5% |
  | forest road, dusk | +0.8% | G +5%, R +11% |
  | park, day | -0.2% | within 1%, R +6% |
  | park, snow | -0.2% | G +1%, R +11% |

  The impostors are a little warmer, because the cards shade themselves more deeply than the leaf-depth estimate does.

## Shots (`work/trees4/shots/`)
I looked at all of them. In every pair, before (v86 order without trees4) is above and after is below.

**Videos.** 20 fps; 0.83 m per frame, which is 60 km/h in real time. Before above, after below. The frame sequences are kept in
`seq_before/` and `seq_after/`.
- `drive1_day.mp4`, `drive1_dusk.mp4`: 300 m of road into the tree-lined road at the forest by the piliakalnis, ending 10 m from
  the tree line.
- `drive2_day.mp4`: a tree-lined road in the south-west.
- `park2_day.mp4`: a 40 m-high fly-over of the town and the park.

**Sheets and stills.**
- `stills_drive1_{day,dusk}.jpg`: frames from drive1 at 300, 150, 80, 50 and 20 m from the tree line.
- `seq_sheet1.jpg`, `seq_sheet2.jpg`, `seq_sheet_park.jpg`: every 30th or 40th frame.
- `views/pair_<view>_<day|dusk|night|snow>.jpg`, views:
  - `under`, `under2`: under a roadside lime
  - `street`: lime rows
  - `park`
  - `forestE`: eye level toward the forest edge
  - `forestA`: 90 m above the forest
  - `top`: 45 m top-down over the park
  - `hedgeC`: a hedge street
- `cmp/`: crowns-only comparison renders.

**What the shots show.**
- In every before row, the trees from about 60 m to the horizon are dark faceted blobs.
- In the after rows the same leafy, two-tone, see-through crown continues from the camera to the fog.
- In the videos nothing switches style. The band shows as leaves filling in, at about the size of the leaf noise.
- At dusk, night and in snow, the far crowns follow the near ones: lit sides, dark undersides and snow tint all come from the same
  shader.
- From above (`forestA`, `park2`) the forest reads lighter and leafier than the dark blob carpet did. That is the near-card look,
  now everywhere.

## Tests (all on `work/trees4/out.html`)
Logs are in `work/trees4/tests/`.

**`test_trees4`: PASS, 15 checks.**
1. Every tree and plant has an impostor with its own matrix, colour and slot.
2. Blobs are hidden past range and never cast; old plant meshes are hidden far away.
3. Round crown sweep: no pop through 40-80 m.
4. Weeping crown sweep.
5. Spruce sweep.
6. Hedge piece sweep, with its core.
7. Cards against impostors on two whole views.
8. Impostors cast shadows.
9. Snow whitens them and night darkens them.
10. A falling tree takes its impostor.
11. Level 5 draws impostors only.
12. AO pass.
13. Small leaves.
14. Cost.
15. No console or shader errors.

**Other suites.**

| suite | result | notes |
|---|---|---|
| `test_trees3` | PASS | AO check updated, see below |
| `test_bushes` | PASS | two checks updated, see below |
| `test_nature` | PASS | |
| `test_weather2` | PASS | |
| `test_perf` | ALL PASS | |
| `test_fixshader` | PASS | |
| `test_fight2` | PASS | |
| `test_trees2` | 1 FAIL | "every scanned tree still there" (6 moved by later steps). It fails the same way on `base.html` (checked) and on v84 (trees3 report). Its snow check passes. |
| `test_policehit` | 1 FAIL | `towInRealFrames`. It fails the same way on `base.html` (checked), so it predates this step. |

**Changes to existing tests.**
- `test_trees3`: the GTAO check counts only the crown meshes actually drawn (the far chunks are no longer drawn). The hook exposes
  `t4`.
- `test_bushes`: "old meshes stay" applies to the cell meshes near the camera, and the AO threshold is lower when the impostors are
  on.
- `test_trees2`: one line, so the snow check also renders `t4.M`; the hook exposes `t4`. **This file belongs to the trees2 step.**
  Without the line the check rendered only the hidden blobs.

## Tried and dropped
- **8x8 views of 128 px.** At 60 m a crown was undersampled 1.4x at 720p, and spruces were blurry: the cone wasted two thirds of a
  square frame. Now there are 6x6 views of 170 px, frame extents sized to the leaves rather than the card corners, a level/upright
  extent pair, and a bake space for spruces stretched 2.2x so they fill the frame.
- **Shadow lookup on the flat quad, offset 2 m or crown radius.** A backlit crown came out 18-50% brighter than its cards. Replaced
  by the leaf-position estimate.
- **Impostor scale fade from 0 to 0.5 of the band** (the blob's old curve). It gave a 9% coverage dip at 52 m. The impostor now
  grows from 0 to 0.25 and the cards start shrinking a little later.
- **Darker core blob (0.72).** From above it read as a dark olive egg inside the crown.
- **Default shadow side.** Three.js renders a FrontSide material's shadow with back faces, so the sun-facing quad cast nothing. The
  impostor material is DoubleSide.

## Known limits
- **Below the horizon.** The atlas covers the upper hemisphere only. From the street, crowns 60-100 m away are seen 3-8° from below
  and use the level views. This is visible only on spruces, as ±15% brightness depending on the sun.
- **Resolution at 1440p.** At 50-60 m the impostor's leaf detail is about half the cards' sharpness. The leaf noise is finer than a
  pixel by then; it shows as a slightly softer crown, not as a style change.
- **Top-down core.** The core is still a solid inner shape. On the largest merged LiDAR crowns it shows through the gaps as a
  smoother mass.
- **Spruce boughs.** Close up (under 5 m), spruce boughs are still large stylised fronds. The small-leaf change applies to
  broadleaf cards.
- **Weak hardware not measured.** Integrated-GPU fill at 1440p is not measured, but the impostors are cheaper than the blobs here,
  and perf levels can drop their shadows.
- **Load time.** About +0.1-0.2 s for the bakes and the leaf texture.

## Credits to add
None. Hemi-octahedral impostors are a standard technique (Ryan Brucks' UE4 impostor baker described the layout), reimplemented here
with nothing copied. The leaf cards and light through leaves are still trees3's (folio-2025, slop-newyork), already credited.
