# bldg1: whole windows, level rows on slopes, gutters and downpipes, windows set into the wall (2026-11-27)

Owner: "make sure to fix our windows, now it is sometimes split into half and some buildings look off", plus two screenshots
(a sheared mono-pitch house on a slope with basement windows under the grass; a plaster wall whose window edges were speckled).

Files changed (facade steps, owned for this job): `pipeline/facades2.js`, `pipeline/add_facades2.py`, `pipeline/houseshade.js`,
`pipeline/interiors.js`, `pipeline/partywall.js`, `pipeline/kit.js` (originals in `work/bldg1/orig/`).
New step: `pipeline/bldg1.js`, `pipeline/add_bldg1.py`, `work/test_bldg1.mjs`. Order: `... carpaint steps bldg1 perf3 fixshader`
(`work/bldg1/build.sh out.html [nob]`; `nob` = the same sources without bldg1). Tools: `work/bldg1/tools/` (copies of perf3's
`run.mjs`/`pre.js`/`costs.mjs` with a `bldg1`/`b1mesh`/`b1shade` toggle, `winsweep.page.js` window sweep, `look.mjs` shots).

## 1. Why windows were split, cut or looked off (root causes, all fixed at the source)

Measured with a sweep of every windowed atlas cell of the merged building mesh (`tools/winsweep.page.js`, page loaded with
`__SLIM=false`): each cell's window box (frame and sill, from facades.js `win()`) is sampled 4x4 in uv, mapped to the wall through
its triangle and checked against what is actually drawn there (another triangle's uv, a blank or unstyled piece, nothing, the ground,
another building or another part of the same building).

| cause | where | what it looked like | fix |
|---|---|---|---|
| **single-slope (mono-pitch) walls are trapezoids**, and each of the two triangles mapped v to its own top corner | base `addBuilding` (patched by `add_facades2.py`) | rows tilted along the roof in one half of the wall, windows sheared into parallelograms, split along the diagonal (owner screenshot A) | the windowed part is a rectangle up to the lower top corner, v linear in height on both triangles; the part above is a plain cap triangle like a gable (`caps`) |
| **window rows started at the lowest corner of the plot** (`yb`) | `addBuilding`, `buildFacadeDetails` balconies | ground-floor and basement windows half under the grass on the uphill side; whole rows buried on sloped blocks | rows start at a per-building level datum `yw` (`f2Base`): raised at most .6 m (storeys kept at 2.05 m or more, the storey count as before) so the ground row's sill clears the highest ground sampled every 2 m along the outline (`gwOf`) by .25 m; rows are level round the building and below `v=0` the shader draws the style's plinth band (cokolis) down to the foot. Where a wall's own ground still covers a row's sill, that wall's lowest rows are blank (`f2Drop`, passed as `sty + 32 x rows`; decoded only in the facade shader line, so every later shader keeps reading `ws`/`bl`); the blank ground storey keeps its painted plinth band at the datum. Balconies follow the rows. Kit (photo-matched) houses keep their described rows |
| **`WIN_U`=1024 uv offset** on one-storey houses | `facades2.js` | fp32 uv at 1024 lost enough precision that the per-pixel window size (from uv derivatives) jittered: speckled, ragged frames close up (owner screenshot B) | `WIN_U`=128 (8x more precision; still flags only walls under 205 m) |
| **glass decided per pixel by a hard threshold** on the filtered atlas texel | `houseshade.js`, `interiors.js` | aliased, flickering pane edges (glass/room vs frame) | smooth glass coverage `smoothstep(.01,.08,b-r)` of the filtered texel; glass darkening, reveal and interior rooms mix by it |
| **atlas stains painted over the window** | atlas (`add_facades2.py`) | 1-2 px wall-coloured streaks across frames and sills, visible close up | stains skip the window box (same random draws, so the rest of the atlas is unchanged) |
| **half-hidden windows next to a neighbour or another part of the same building** | `partywall.js` | a window cut by the neighbour's wall or roof line; windows of a tall part cut by a lower part's roof | partywall counts the building's own other parts; a bay is covered when any of 3 samples across the window is; a storey is blank when the roof there reaches its window box bottom; storey lines read from the wall's real uv (rows no longer start at the foot) |
| **windows on walls too short or too low for one** | `addBuilding` | squeezed sub-metre windows | walls under 1.6 m long, or with under 1.8 m above the baseline, are blank |
| **spare bays at one end** (defaults' window-count rule) | `kit.js` `defWalls` | windows bunched to one side of the wall | the kept windows are centred, blank wall at both ends with the uv running on (and the blank pieces keep the wall's v at the foot) |

Kit windows against automatic ones: kit masks the automatic windows of every wall it describes (`kitMask`); doubled windows
were not swept separately. Kit houses keep their described windows and rows (`kitSized`, the `KIT` guard in `f2Base`).

## 2. Gutters, downpipes, roof edges (bldg1, items 3)

- Every pitched four-corner roof (recorded from an `addBuilding` wrapper, recomputed as the core and `defRoof` draw it): a half-round
  look gutter (8-sided tube, r 6.5 cm) .07 m outside the eave edge and 9 cm under it, along both eaves (all four on hip roofs), over
  the whole overhang. A downpipe at one corner of each eave (both corners on eaves over 10 m): a sloped piece from the gutter end back
  to the wall, the pipe down the corner .1 m off the wall, a kick-out at the foot. Colour per building: houses galvanised grey 45%,
  white 25%, brown 22%, dark grey 8%; other kinds grey or dark grey. LiDAR chimneys (`spec.chim`) get a concrete cap slab; the
  facades chimneys already had one.
- The 0.5 m eave overhang (0.25 m sheds), fascia and barge boards already existed (core roof and the defaults step's `defRoof`
  boards); they are not duplicated. Multi-wing houses keep flush eaves (facades2's X-artefact fix).
- Town totals: 15,238 gutters, 20,921 downpipes, 1,847 chimney caps (~78k tube instances, ~1 MB of matrices kept in a 100 m grid).
- Drawing: two `InstancedMesh`es (tubes, caps), no shadows. Only what stands within 130 m of the camera is copied into them (refilled
  when the camera has moved 6 m or the level changed; ~600-1,200 instances in town); their thickness thins to nothing from 100 to
  130 m in the vertex shader, so they fade instead of popping. Off on PHONE (nothing built) and at perf level >= 2 (meshes hidden).

## 3. Windows set into the wall (bldg1, item 4)

Shader only, inserted before the facade atlas read (wrapping `hsShader` like interiors), on the merged mesh (not the kit's own
window quads, whose frames keep the kit's colours):
- Within 70 m (fading from 45 m) the window opening (outer frame) is a 14 cm deep recess: the frame and glass are sampled where the
  view ray meets the recessed plane (the same derivative tangent frame interiors uses, and the WIN_FIX warp factor), and where that
  falls outside the opening the reveal shows instead: the wall texture shaded .5 (top), .68 (sides) or .86 (bottom). Interior rooms
  and night glow follow the shifted glass.
- The sill throws a 3.5 cm soft shadow on the wall below it and has a light top edge.
- Frames (atlas frame texels) are white PVC or painted wood per building (houseshade's per-building hash): old, wood and plank walls
  85% painted wood, shop fronts never, everything else 30%; painted colours worn white, cream, brown, dark brown, green, blue-grey.
  The data cannot tell age apart from the wall style (housetypes.md: wall material is not in the data), so the style stands in.
- Uniform `b1Q`: 0 on level >= 2 (a uniform branch, no recompile).

## 4. Window counts (before = v88, after = work/bldg1/out.html)

Whole sweep (every windowed atlas cell of the merged mesh, 6,000 buildings) and a seeded sample of 200 random buildings with
windows (`work/bldg1/sweep_v88.json`, `sweep_out.json`):

| windowed cells that are ... | v88 all | after all | v88 200 sample | after 200 sample |
|---|---|---|---|---|
| windowed cells | 152,173 | 118,698 | 2,716 | 3,081 |
| whole (none of the below) | 120,849 (79.4%) | 117,750 (99.2%) | 2,209 (81.3%) | 3,066 (99.5%) |
| cut by a triangle seam (sheared / split) | 2,071 (450 buildings) | 0 | 56 | 0 |
| running off the wall | 29 | 0 | 3 | 0 |
| sill at or under the ground (GY + 8 cm) | 23,890 (2,289 buildings) | 318 (112) | 418 | 2 |
| half hidden by a neighbour or another part | 4,806 (391) | 7 (2) | 19 | 0 |
| squeezed (bay < 1.25 m or storey < 2 m) | 1,206 (258) | 35 (3) | 30 | 0 |
| same wall, rows at different heights | 702 walls | 13 walls | 13 | 0 |

(A cell can fall in more than one row; the 200 samples are drawn from each build's own list.) Fewer windowed cells after: ~26k are
cells partywall now blanks on walls between two parts of one building (inside the other part, never visible), the rest are buried rows
dropped on sloped walls and walls too short or low for a window. What is left: 318 cells whose sill is within 8 cm of GY on walls
where the .6 m datum cap and the drop rule (drop only when the sill is under GY by 5 cm or more, as the rendered ground is coarser
than GY) leave them, kit houses (rows kept as described), and 7 cells on one-bay walls beside a neighbour.

QA bot `windows` detector (`node work/qa/run.mjs work/bldg1/out.html --tag bldg1w --dets windows,buildings --vs v88n`,
`work/qa/diff_v88n_bldg1w/`): buildings with a ground-floor window at or below the rendered ground **3,138 -> 319**, by more than
30 cm **1,476 -> 161**, by more than 1 m 258 -> 46. Of the 319 left, 131 are industrial and 175 sheds (their ground rows carry no
glass: industrial and corrugated tiles, which the detector counts as windows), 39 houses. Note: the detector looks only at walls whose
foot is at uv.y 0; walls raised to the new datum have the foot below 0 and are not seen by it (they are clear by construction:
the sweep above checks them). `buildings` detector unchanged (1 / 1).

Full QA run vs v88 (`work/qa/diff_v88_bldg1/`): 240 of 478 shots changed over 1%; I opened the top sheets: the changes are the
window fixes (rows lifted, buried rows gone, plinths), the recess and frame colours, different lit windows at night (the WIN_U change
moves the per-window hash on one-storey houses) and gutters. No regression seen; `feet`, `grass` etc. differ only because the v88
baseline run predates other fixes (the v88n run has the same counts as this one).

## 5. Cost (perf3's method, `work/bldg1/tools/costs.mjs`, toggles `bldg1` = all, `b1mesh` = gutters/pipes/caps, `b1shade` = shader)

Median of three off/on differences per view, ms per frame (6 renders + readPixels), raw in `work/bldg1/m/`. The machine was shared
(noise about +-0.4 ms at 720p, several ms under CPU x6), so most numbers are inside the noise:

| toggle (ms a frame, median over views) | Metal 1280x720 (street, square, night, park) | Metal 2560x1440 | Metal 720p at level 2 | CPU x6, 720p (street, square) | SwiftShader 720p (street) |
|---|---|---|---|---|---|
| whole frame | 7.7-9.5 | 9.2-12.8 | 4.7-5.6 | 38-44 | ~3,100 (loaded machine) |
| bldg1 all | -0.23 (views -0.3..+0.36) | +0.05 (-0.41..+0.24) | +0.1 (noise; draws nothing) | +0.18 street, square in noise | +60 (2%) |
| gutters, pipes, caps (`b1mesh`) | +0.03 (JS +0.1) | +0.11 (JS +0.35) | +0.24 (noise; hidden) | +0.4 (JS ~+0.9 street) | +96 (3%) |
| window recess + frames (`b1shade`) | 0.0 | +0.27 | -0.09 | in noise | ~0 |

At level 0 everything bldg1 adds is under the measurement noise at 720p (budget +0.5 ms); at 1440p the shader part reads about
+0.3 ms. At level 2 and above it draws nothing (0 draw calls) and the shader branch is skipped; SwiftShader-class GPUs start at
level 4 (perf3's weak-device start), so the 2-3% there only applies if one is forced to level 0. `work/v86/tools/perf.mjs`, two
loads each, the same sources without bldg1 (`nob.html`) / with: street 720p 8.6, 6.0 / 9.4, 7.3 ms; park 9.7, 7.2 / 10.5, 8.2;
night 10.1, 7.6 / 10.6, 8.6; 1440p street 11.6, 10.4 / 11.7, 11.3 (`m/perf_*.txt`). Those whole-page numbers move by 1-2 ms between
loads (people and traffic are random per load, draw calls 630-905 vs 695-968 for the same reason); in one page the bldg1 toggle
changes 744 -> 740 draw calls.

Whole-step A/B by page load (`work/bldg1/ab.sh`: the same out.html with `window.__B1=false`, i.e. no shader code and no meshes,
against on; traffic and people hidden so draw calls match; three alternations; `m/ab2*.txt`), median frame ms off -> on:
1280x720 street 5.27 -> 5.45 (+0.18), night 5.73 -> 5.75 (+0.02), park 6.03 -> 5.93 (-0.10); 2560x1440 street 8.53 -> 8.65 (+0.12),
night 9.88 -> 9.93 (+0.05), park 9.55 -> 9.45 (-0.10). So at most about +0.2 ms at level 0 in dense streets, inside the +0.5 budget.

The interleaved measure in `test_bldg1` (12 on/off rounds in one page, street view 1280x720) gave -0.18, -0.09 and -0.01 ms in three runs.
Draw calls: +4 at levels 0-1 (two instanced meshes, drawn in the beauty pass and in GTAO's normal pass; no shadow pass), 0 at
level >= 2 (meshes hidden, shader branch off). Instances in view: ~600-1,200 tube instances, refilled only after 6 m of camera
movement. Facade changes add no draw call; partywall now adds 9,020 triangles town-wide (was 920) for the extra blanked pieces and
each styled single-slope wall adds one cap triangle.

## 6. Tests (all on `work/bldg1/out.html`, one browser at a time, logs `work/bldg1/logs/`)

`test_bldg1` PASS (windows whole, single-slope walls level, shader patched, gutters near and none past 138 m, level 2 off, cost
on/off, inset moves pixels, phone builds nothing, no errors). `test_facades` PASS, `test_interiors` PASS (renderMs within noise),
`test_partywall` PASS (7,541 walls on 2,536 buildings now, windows under a neighbour 850 -> 0), `test_look2` PASS,
`test_housetypes work/bldg1/noht.html work/bldg1/out.html` PASS, `test_perf3` ALL PASS (one earlier run failed its crowd-cadence
check for lack of people 30-65 m away, the known flake in perf3.md), `test_fixshader` PASS, `test_policehit` PASS, `test_fight2`
PASS on the 16:30 build; on the final build it fails three checks with `charAnim` reading `duration` of an undefined clip, and it
fails identically on `nob.html` (the same sources without bldg1), so it comes from another session's in-progress edits in the chain
(pipeline files such as steps.js and swim.js changed between my two builds), not from this work. Rerun on the integrated build.

## 7. Shots (`work/bldg1/shots/`, before v88 | after, same camera; I looked at all of them)

- `cmp_houses1_day/night.jpg`, `cmp_houses2_day/night.jpg`: 10 houses (QA house spots). house-006 is the owner's case A: the
  blue mono-pitch wing's window was sheared and half buried, now level and whole.
- `cmp_flats_shops_day/night.jpg`: 3 blocks of flats, 2 shops. `cmp_civic_slope2_day/night.jpg`: two schools on slopes (rows kept,
  half-buried ground row of civic-034 dropped) and sloped lots. `cmp_slope_day/night.jpg`: sloped lots (> 1 m across the footprint).
- `cmp_plaster_window.jpg`: owner's case B, a one-storey plaster house window at 3.5 m, v88 | after, day and night: the speckled
  frame and the stain streaks are gone, pane edges are smooth.
- `ex_v88_sheet.jpg` / `ex_out_sheet.jpg`: the sweep's worst v88 examples per category (kink, buried, hidden, squeezed), same
  cameras after (several of those cameras stand inside a neighbouring part, where v88 showed windows on the inner wall).
- `pl_v88.jpg` / `pl_out.jpg`: eight one-storey plaster houses close up, day and night.

## 8. Tried and dropped

- Rows from a level datum at the highest ground with no limit: blocks and schools on 2-3 m slopes lost a whole storey and got a 2 m
  brown plinth. Now the datum rises at most .6 m and buried rows are dropped per wall.
- Dropping rows whenever the sill was within 20 cm of GY: it removed rows that sit visibly above the rendered ground (the ground mesh
  is coarser than GY). Now only rows under GY by 5 cm are dropped.
- Rounding the storey count from the raised wall: a 0.6 m raise flipped some 3-storey walls to 2; the count now comes from the
  foot as before, storeys at least 2.05 m.
- A fixed-colour plinth for every v < 0: on tall downhill plinths it read as a heavy dark block; with the .6 m cap it stays a band.

## 9. Known limits

- The datum is per building (rows level round the house); a very steep lot still drops the uphill wall's ground row instead of
  making small basement windows on the downhill side.
- Walls with dropped rows carry `sty + 32 x rows`. The facade shader decodes it; JS that tests `sty < 16` (kit's `kitMask`, partywall,
  defaults, all updated here to `sty % 32`) must do the same. `bldg2.js` (another session, in progress) computes `vSty-16.*step(15.5,vSty)`
  itself and would skip its wall weathering on those walls; it should use the facade line's `ws`.
- Frame material by wall style, not by real age (no such data). Kit houses keep their own frame colours and are not recessed.
- Gutters only on four-corner pitched roofs (no wings' joints, no flat-roof scuppers); downpipes do not avoid doors or windows.
- The QA `windows` detector cannot see walls whose foot is below uv.y 0 (see §4).

## Credits to add
None (no assets, no outside code).


## For the integrator
- Order: `... carpaint steps bldg1 perf3 fixshader` (`work/bldg1/build.sh`). bldg1 needs houseshade, interiors and kit (asserted).
- Edited existing step files: facades2.js / add_facades2.py, houseshade.js, interiors.js (anchor follows houseshade's glass line),
  partywall.js, kit.js. Every build from v37 picks them up; no other file changed.
- `sty` on a wall triangle may now be `style + 32 x k` (k blank rows at the bottom). Anything reading `B.sty` or `vSty` should use
  `sty % 32` (JS) or the facade line's `ws`/`bl` (GLSL).
- `test_bldg1` reads `work/bldg1/tools/winsweep.page.js`.

## Follow-up (2026-11-28): "windows inside the ground"
Measured against the rendered ground (QA's height map of the ground sheets, 15 cm outside the wall; a window counts when the ground
is over its sill by more than 5 cm): `work/bldg1/tools/buried.mjs` (page code `buried.page.js`, also run by `test_bldg1`
`windowsAboveGround`). Results in `work/bldg1b/buried_v89.json` / `buried_out.json`.

| | v89 | after |
|---|---|---|
| atlas windows (merged mesh) | 63 on 15 buildings, 17 by > 30 cm (worst 0.59 m) | 4 on 3 buildings (worst 0.30 m, c9768 2.5 km out) |
| kit window quads | 29 on 1 house (c2923), 8 by > 30 cm | 0 (47 of 267 kit windows not drawn) |
| defaults doors | 0 of 9,750 | 0 |

Cause: the per-wall row drop (`f2Drop`) used the highest GY along the whole wall and only dropped rows already under GY, and kit
houses (c3512, c1629, c2923, c1401, c3446, ...) were excluded from it altogether, so their ground rows on the uphill side stayed.
Fix (built in a scratch copy `work/bldg1b/root/`, then copied to `pipeline/`):
- `partywall.js`: the cut it already makes per window bay now also drops rows the ground reaches: highest ground of 3 points across
  the window, 15 cm out; a row whose sill is not .1 m clear loses its windows (`sty + 32 x rows`, vertical cuts only, so the
  houseshade decode stays valid). Applies to every building, kit houses' automatic walls included. `PTW.dropped` counts the cells.
- `facades2.js` / `add_facades2.py`: the per-wall `f2Drop` is gone (the per-bay rule replaces it); the level datum stays.
- `kit.js` `stWin`: a described window whose sill the ground reaches (same rule) is not drawn (`KIT_N.sunk`).
Landmark GLBs were not checked (no atlas windows to sample). Shots: `work/bldg1b/shots/worst_walls.jpg` (v89 | after: c1629
basement windows, c2923 kit wall, c3512 kit shop; c2918's camera is too far to read).
Tests on `work/bldg1b/out.html`: `test_bldg1` PASS (new check `windowsAboveGround`: atlas 4, kit 0, doors 0), `test_partywall`,
`test_facades`, `test_interiors`, `test_housetypes` PASS. `test_kit` not run (needs a no-kit base).

## Follow-up 2 (2026-11-28): slope buildings, blank boxes, Baltic Petroleum
Built in `work/bldg1c/root/` (fresh copy of pipeline/ with the shopsigns change and the buried-window fix), copied back after the
tests; only facades2.js, add_facades2.py, partywall.js and bldg1.js changed (other sessions' edits to edges/grass2/misc3/trees5 untouched).

**Slopes.** `f2Lift` (facades2.js, also run in partywall's pre-pass): the window datum rises to clear the highest ground along the
outline by .4 m, up to 2.4 m (was .6 m); the storey count stays what the wall from its foot gives, and if that squeezes storeys under
2.6 m the building is lifted by the shortfall (at most the raise), so it stands on its lowest corner with a socle on the downhill side.
Below the datum the shader now draws the plain wall pattern darkened by the core's foot shading (a socle under the ground row's
plinth band) instead of a flat plinth colour. Skeleton-roof buildings (the technical school) are included; single-slope roofs and kit
houses are not. Windows the ground still reaches are dropped per bay as before.

Buildings with more than 1 m of ground rise along their walls that still show dropped (blank) window rows, current pipeline before
-> after (`tools/dropped.mjs`): houses 447 -> 80 (472 such houses), apartments 48 -> 3, civic 18 -> 6, commercial 13 -> 5,
industrial 17 -> 5, sheds 19 -> 1; buildings with any dropped row 1,034 -> 210. Windowed cells 118,973 -> 125,170. Windows in the
ground (rendered ground, `buried.mjs`): atlas 4 -> 3, kit 0, doors 0. The school (6.3 m rise) is raised 2.4 m with 4 storeys of 2.7 m.

**Blank boxes.** bldg1.js `buildingSpec` wrapper: the car wash (amenity car_wash, -694,-449) becomes a garage-type shed and gets
the defaults' garage doors (6 bays); fuel-station shops left windowless by the views step (Žerminalis) get the shop style (shop
front; it also shows an upper row). Landmark models with long blank walls (Maxima XX, Lidl, savivaldybė): downpipes on every wall
run over 8 m found by raycasting the loaded model, and on the run farthest from a road a service door with a canopy board and two
vents (instances in bldg1's meshes, near range only, added once when the camera first comes within ~190 m). Not changed: the
garages c3838 (they already have their door) and the GLB's own blank block on the savivaldybė (only its downpipes).

**Baltic Petroleum.** The canopy corner that hung 4.87 m in the air beside the shop gets a post (a canopy slab corner within 4 m
of a building gets a 0.3 m post standing on the ground, in the merged mesh): QA `buildings` detector 1 -> 0. Pumps: kerb island,
white body, head in the canopy's stripe colour, dark screen and nozzle band, over the core's grey boxes (near range).

Shots `work/bldg1c/shots/`: `cmp_slope.jpg` (school, houses -1589,-1383 and 605,1047 up/downhill, shop 356,-1598, civic 131,-109),
`cmp_school.jpg`, `cmp_school_more.jpg` (Baltic post, house, shop), `cmp_boxes.jpg` (car wash, Žerminalis, Baltic pumps, Maxima
back, Lidl back). Tests on `work/bldg1c/out.html`: test_bldg1, test_partywall, test_facades (second run; the first timed out
loading at load average 28), test_interiors, test_look2, test_housetypes PASS; QA `--dets buildings,windows`: buildings 0.
