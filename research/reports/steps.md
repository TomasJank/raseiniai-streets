# steps: standing on stoops, porches and steps; no grass in them or up the walls (2026-11-27)

Owner: "every time any house has a platform, I just sink in it" (legs in a 0.45 m door stoop to the shins, grass through the
stoop and on the wall), then "why do quite a lot of buildings have these green things on the walls".

Files: `pipeline/steps.js`, `pipeline/add_steps.py`, `work/test_steps.mjs`, `work/steps/build.sh` (build.sh's order with
`steps` after carpaint, before perf3 and fixshader). Tools and shots in `work/steps/`. No existing file edited.

## Root causes
- **Sinking.** Nothing that stands above the ground had a height for walkers. Every person, animal and bubble is posed at
  `GY(x,z) + world.surf(x,z)`, where `surf` only knows roads and the 0.14 m pavement. The default door steps (kit `defDoor`,
  4,897 houses: every undescribed house gets one), the kit's described steps, closed porches and extensions, and every
  model's steps and platforms (church, station, municipality, shops, Gvidas's and Aivaras's houses) were drawn only. Only
  Gvidas had a fix (`gvLift`, a raycast into the two house models, for his own figure).
- **Grass on walls.** `grassMap` renders the ground top-down into a 448² half-float target with **linear filtering**: red is
  the height of whatever is on top (ground, roof, stoop), green is 1 on grass and 0 on anything else. A blade reads both
  with one bilinear fetch and stands where green ≥ 0.5, so along every outline its height is a mix of the ground and the roof:
  at green 0.6 next to a 3 m eave it stands 1.2 m up the wall. Same for flowers and for the stoop (the blades "in" the
  stoop are blades lifted by the eave above it). Not a depth or render-order problem, not footprints missing from the map,
  not nature's clumping. Measured on 24 random houses across town (48 m square each, 0.2 m grid, the shader's sampling done
  in JS on the real map): 18,286 of 817,743 blades (2.2%) stood more than 0.15 m off the ground, 13,043 more than 0.5 m
  (up to 5 m), next to **145 of the sampled buildings**.

## What changed
**Height layer.** 0.2 m cells in 6.4 m tiles (`Float32Array` per tile), each holding the height of what stands there above
`GY + old surf`. Sources:
- kit `defDoor` steps (wrapped; the box it draws: door width + 0.6 by 0.85 m, top `yd`): 4,897;
- kit described steps (`kitBox` call with the steps' concrete colour on `KIT_S`): 3; kit closed porches, extensions and cross
  gables (the `prev` calls inside `kitHouse`): 7, these are 2.5 m+ and only block;
- every named model group in the scene (house5a, maxima, both churches, Žemaitis, municipality, culture centre, station,
  lmvil2/3, Maxima X, post office, Lidl, IKI, police, sports hall, gvhouse, aivhouse), baked once each as it arrives: the
  group alone rendered top-down in 12.8 m tiles with the near plane 1.4 m over the tile's lowest ground, writing height and
  normal; kept where the surface faces up (normal y > 0.8), 0.06-1.5 m over the ground, outside every building outline, and
  with 3 of 8 neighbours at the same height (drops sills and rails). 8,524 cells. Generalises `gvLift`.
`world.surf` adds the layer (`stpAt`), so the player, townsfolk, Gvidas, animals (instanced and GLB), speech bubbles and
autumn leaves stand on it with no change to their code. `syncCar`, `ride`, `rideState`, `placeBus` read the old surface
(cars unchanged; stoops were never solid for cars and still are not).
- **Step up / down:** a cell up to 0.5 m over the one underfoot is walked onto; outside its edge the height ramps over 0.3 m
  toward it, so a 0.45 m stoop rises over about 6 frames at a walk (largest rise in one frame 0.03-0.09 m on stoops, 0.19 m
  on the police station's stairs). Stairs are a run of such cells, so they rise tread by tread; walking off is the same ramp
  down.
- **Higher edges:** the player's walk is reverted (sliding along the edge) when his body would touch a cell more than
  0.5 m over where he stands, or, in the air, more than his feet + 0.1 m. A jump that crosses an edge lands on top (the jump's
  own `JUMP.y` is moved by the change in ground). Walking off an edge higher than 0.5 m starts the jump's air phase from that
  height, so he falls. Townsfolk: every cell that stands more than 0.5 m over a neighbour is a 0.12 m circle in pedbush's
  people-only grid, so they walk round it with pedbush's own slide-and-turn rules.
- **Gvidas:** his `gvLift` is now counted only above the layer (`poseAt` wrapper), so the porch is not added twice.

**Grass.** The blade and flower vertex shaders read the map through `stpHM`: four `texelFetch`es, presence as before
(bilinear green ≥ 0.5, so lawn edges keep their shape), height only from the grass texels. The step boxes go into
`GRASS_MASK.steps`, the shared list `yardprops` defined (see the end), for stoops no roof covers: the default steps are an
`InstancedMesh`, which `grassMap` hides, so they never covered the map themselves. Plain meshes in `worldGroup` (the
models, the kit mesh) already do.

## Numbers
- Layer: 172,777 cells (4,897 door steps, 3 kit steps, 7 kit parts, 8,558 cells from the 20 model groups; house5a, IKI,
  Maxima X and lmvil2 have nothing raised outside their outlines). Door-step heights over the ground: 0.1-0.2 m 23, 0.2-0.3 m
  2,401, 0.3-0.4 m 2,470, 0.4-0.5 m 5, one at 0.8 m.
- Walked onto with real key presses (`test_steps`, 22 places; feet = the mannequin's root over `GY + old surf`):

| place | top (m) | feet after (m) | feet before (m) | largest rise in one frame (m) |
|---|---|---|---|---|
| kit steps Stonų g. / Vilniaus g. / Maironio g. | 0.452 / 0.469 / 0.442 | same | 0 | 0.063 / 0.067 / 0.059 |
| door steps Vilniaus g. ×2, Jurbarko g. ×2, Maironio g. ×2 | 0.29-0.32 | same | 0 | 0.033-0.060 |
| Maxima, church (side steps), Žemaitis plinth, municipality, culture centre, bus station, lmvil3 ×2, post office, Lidl | 0.10-0.44 | same | 0 | 0.020-0.075 |
| police (stairs, 3rd tread) | 0.687 | 0.687 | 0 | 0.186 |
| Gvidas's house / Aivaras's porch | 0.317 / 0.444 | same | 0 | 0.055 / 0.086 |

  "Before" = the same pipeline without `steps` (`work/steps/base.html`), same places and key presses (`work/steps/walk.mjs`,
  `walk_before.txt` / `walk_after.txt`, 16 places): feet at 0 on every one, i.e. sunk by the full top (0.11-0.46 m).
- 0.8 m test platform on a lawn (no real raised platform over 0.5 m exists outside building outlines: the one found was a fir
  in Aivaras's yard, which the normal test now drops): walking in stops him 0.15 m short with no lift; a running jump lands
  on top (feet 0.757 = top); walking off is a fall through the jump's air phase to the ground.
- Townsfolk: one put on a stoop is drawn on its top (0.452 = 0.452); six walkers sent straight across the test platform:
  0 of 1,440 samples inside it.
- Cars: `syncCar` on a stoop gives exactly the old height.
- Grass, 24 random houses across town (48 m squares, every 0.2 m, the shader's read done in JS on the real map,
  `work/steps/grass_audit.mjs`): blades more than 0.15 m off the ground 18,286 -> 542 (all under 0.18 m: ground mesh vs `GY`
  on slopes); more than 0.5 m 13,043 -> 0; **buildings with blades up their walls 145 -> 1** (the 1 under 0.18 m). Blades
  inside OSM outlines: 3,096 of 817,743 before and after (133 buildings), now all at ground height: within 0.16 m inside the
  wall line (hidden by the wall), or where the OSM outline is wider than the LiDAR rectangles the game draws (lawn there).
  `test_steps` on 8 other houses: 1,531 -> 0 blades over 0.5 m.
- Stoops and grass: of 2,468 stoop centres sampled, 1 was a grass texel before (the eaves cover nearly all of them in the
  map); the blades the owner saw "in" the stoop were the eave-lifted ones. All 4,900 step boxes are in `GRASS_MASK.steps`
  anyway (a 2 m test rectangle on a lawn clears it).
- Cost (Metal, M-series): `world.surf` 158 ns per call near a stoop, 37 ns elsewhere; 210 calls per frame on a street with
  townsfolk = 0.033 ms per frame. Bake: one 64x64 tile per frame, worst tile 1.2-1.7 ms (bus station: 25 tiles, 14-22 ms in
  all); all 20 groups are done within ~10 s of load. Page +13,477 B. Two splices of `steps` onto the same page are
  byte-identical (whole builds currently differ run to run because other sessions are editing `fix_ground.js`, `doors.js`,
  `water3.js`).

## Shots (`work/steps/shots/`)
- `sheet_stoops_0.jpg`, `sheet_stoops_1.jpg`: 16 places, before | after, same key presses and side camera (the side camera
  is a plain render without the post pass). `sheet_chase_0/1.jpg`: the game's own frame at the same moments.
  Single frames: `before_NN.jpg`, `before_NN_side.jpg`, `after_NN*.jpg` (NN = the line in `walk_*.txt`).
- `grass_ba_0..5.jpg`: walls of the six houses with the most lifted blades, before | after, same camera.
- `sheet_after_models.jpg`: model places (municipality, Maxima, gvhouse, aivhouse, culture centre, police stairs, post office, Lidl).
- `test/on_NN.jpg`, `test/platform_on.jpg`: the frames `test_steps` took.

## Tests (logs `work/steps/tests/final/`, final `work/steps/out.html`)
| Suite | steps build | without steps (same pipeline) |
|---|---|---|
| steps (new) | PASS (8 checks) | - |
| jump, pedbush, gvidas, gvpoker, carentry, fight2, policehit | PASS | - |
| swim | 1 FAIL "E while it floats" (car ends 3.66 m from the bank, player wades at 1.08 m) | the same FAIL on `work/steps/base.html` (3.64 m, 1.07 m); index.html (v87) passes it: the water/ground files other sessions are editing moved the test's chosen shore (pond level 6.44 -> 4.53) |
| fixwalk | 1 FAIL "walkers stirred: touching" (1,201 and 164 of ~222k in two runs) | same FAIL on base.html (321) and index.html (2,447); random, pre-existing (fixwalk report: 536-1,299 on v68) |

Gvidas: `test_gvidas` and `test_gvpoker` pass (his porch, the walk round his fence, the Aivaras porch scene); his `gvLift` is
now counted only above the layer, so he is not raised twice.

## Tried and dropped
- Rasterising the model groups by raycasting (gvLift's way): ~60k rays per landmark against 5-50k triangles without a BVH.
  The top-down render of the group alone does a tile in about a millisecond.
- `abs(normal.y)` from screen derivatives in the bake: the underside of a cone tier in Aivaras's yard fir read as a 0.9 m
  platform. Now the mesh normals must face up.
- Ramping only cells up to 0.5 m over the ground: stairs whose upper treads stand over 0.5 m snapped up a tread (0.37 m in
  a frame). The ramp now goes from the cell underfoot.
- Baking a whole model in one call: up to ~60 ms hitches in the first seconds; now one tile per frame.
- A mesh of the step boxes drawn into `grassMap` with the building material: replaced by yardprops' `GRASS_MASK` drawing
  (same result, one shared list).

## Known limits
- Model steps inside an OSM building outline stay unreachable (the outline is still the collision); they are not baked.
- The kit's extensions, closed porches and cross gables block the player and townsfolk now, but not cars (as before).
- A model group added to the scene after its first bake is not re-baked; a model hidden while baked is drawn for the bake.
- Animals stand on stoops but have no edge rule: one walking into a 0.5-1.3 m platform would stand on it.
- The camera's look-at height still follows `GY` only (0.45 m does not matter to the chase camera).
- `test_fixwalk` "walkers stirred: touching" fails before and after (see below); not from this step.

## Shared grass list (for the integrator and `yardprops`)
`window.GRASS_MASK.<owner> = [[x, z, half width, half depth, yaw], ...]`, drawn into the grass map after `grassMap` by
whichever of yardprops/steps loads first (identical block in both, guarded by `if(!window.GRASS_MASK)`). `steps` owns
`GRASS_MASK.steps` (every door and kit step box, 5 cm margin); it is rebuilt at each `startWorld`.

## Credits to add
None: no new assets.
