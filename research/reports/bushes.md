# bushes: leaf-card hedges, thujas and shrubs (2026-11-26)

Step `bushes` (`pipeline/bushes.js`, `pipeline/add_bushes.py`), test `work/test_bushes.mjs page.html`. It runs after `trees3`
(it uses `t3Cloud`, `t3Mat`, `t3Shared`, `T3GL`, `T3`) and on top of `work/round/base.html` + trees3. No assets, no data.

## What changed
- **props2 plants** (thuja, clipped and loose hedges, round/mound/upright shrubs; the `plant_*` meshes): within `T3.R[level]` of
  the camera (60 m at levels 0-1, 55, 45, 35, off at 5) each piece is also drawn as alpha-tested leaf cards of the same footprint
  and height. One `InstancedMesh` per look, filled from a 16 m grid when the camera moves 4 m, like trees3. The piece's own matrix
  is reused (so length, height, turn and the street-file fence height carry over), flipped by hash so a row does not repeat.
  The old mesh stays as the far LOD and dithers out by trees3's fade (same uniforms, so a tree and the hedge beside it hand over
  together), in colour and in the shadow map.
- **Looks** (card size is kept in metres, not stretched with the hedge: the card geometry is built unstretched for the typical
  instance scale): thuja dark, clipped mid green with a flatter top (`flat`), loose lighter, shrubs `ball`, upright (narrow
  columns) `ball`. Colour per instance is the old mesh's colour times each place's own tint, so varieties and per-plant shade carry
  over. Snow whitens upward-facing cards (the shared trees3 shader), so hedges now get white tops; the old boxes never did.
- **House models** (Gvidas's `gvhouse`, Aivaras's `aivhouse`, `house5a`): their hedges and thujas are lumps of the building mesh
  with the atlas texture. They are found by connected triangle components and a per-house test, in `BS_H`:
  - Gvidas: the two street-hedge pieces and the 21 thujas (23 pieces).
  - Aivaras: the 26 thujas.
  - house5a: node meshes `g_hedge` and `g_jun1-3` (4 pieces).
  The triangles are cut out of the building mesh into a mesh of their own (the far LOD, dithered out per piece by an `aC` centre
  attribute), and replaced near the camera by cards on the piece's oriented box (hedge: `{box:L}` at about 28 cards per metre,
  thuja: tall ellipsoid, juniper: ellipsoid). The model files and the houses' own JS are not touched; the step waits for
  `GVH.loaded`/`AIVH.loaded`/`H5A.loaded` inside its per-frame update.
- **AO**: all cards, the old plant meshes and the cut-out house pieces are hidden in GTAO's normal pass (wrapped `perfAOVis`), as
  for trees3. Plants lose their AO; I could not see the difference in the shots.
- **Not touched**: collision, pedbush footprints (they read `P2.rows` and the walls, not the meshes), street files, models.
  `PHONE`: `bushesInit` returns first, so no cards, no shader change, nothing wrapped at run time except the idle `gfxRender`
  and `perfAOVis` wrappers.
- **Seam use**: only `t3Cloud`, `t3Mat`, `t3Shared`, `T3GL.pars/fade/noise` and `T3.R/n`. trees3 is unchanged. The one thing
  trees3 did not offer: its fade string reads the instance origin, so for non-instanced house pieces I use my own
  `aC`-based variant (`bsFade(sh,true)`), four lines.

Anchors: none in the page body. The step wraps `buildExtra` (after props2's p2Build has made the plant meshes), `gfxRender` and
`perfAOVis`, and is inserted before `// ---------- boot ----------`.

## Numbers
Median of 30 synced `gfxRender` + 1 px readPixels, 1280x720, Apple M5 Pro, machine shared with other agents (about +-2 ms
noise; the same two builds, one run each, clear weather / snow):

| view | before (base+trees3) | after | before snow | after snow |
|---|---|---|---|---|
| street (thuja + clipped rows) | 19.6 | 16.8 | 18.6 | 16.8 |
| street2 (yard hedge, driveway) | 19.8 | 18.6 | 20.2 | 16.7 |
| shrubs (row of shrubs) | 18.2 | 17.3 | 17.3 | 16.8 |
| park edge | 23.9 | 20.7 | 19.7 | 18.8 |
| Gvidas's yard | 18.3 | 17.8 | 16.2 | 17.5 |
| Aivaras's thujas (26 thujas, 8k cards, 6 m away) | 14.0 | 18.3 | 17.6 | 17.9 |

The isolated cost, `test_bushes` interleaved in one page (cards on vs range 0, which also turns trees3's cards off): +0.8 ms /
-0.3 ms in two runs. The only view with a possible real increase is a close view of Aivaras's thuja row (fill: 320 cards per
thuja, about 8k cards); the other views are within noise or faster, because the plants are out of the AO pass. Draw calls: +6
plant meshes (+6 shadow), and 4-8 per house yard. Cards per frame: about 60 plant pieces x 100 in a hedge street.

## Tests
- `test_bushes`: PASS, 14 checks (cards for every plant in range, none far away, same footprint and height as the old mesh
  within 0.85-1.45 in height and 0.85-1.5 in width and 0.4 m centre, dither without pop (worst coverage step 0.13, cards cover
  0.7 of the old mesh), shadow pass, house pieces cut out (23/26/4) and swapped near/far, AO pass, snow (saturation 0.39 to
  0.23), levels 0/3/4/5, collision and pedbush untouched (pbHit still hits a hedge), cost, no console errors, PHONE (touch
  context): `bs` null).
- `test_trees3`: PASS. `test_pedbush`: all passed. `test_props2`: no failures. `test_fight2`: PASS. `test_policehit`: PASS.

## Shots (`work/bushes/shots/`, `<view>_<day|snow>_{before,after,pair}.jpg`, pair = before above, after below)
`street`, `street2`, `shrubs`, `park` (park edge: the only hedge near Raseinių parkas is 60 m from its centre, so it is a small
part of the shot), `gv` (Gvidas), `aiv` (Aivaras). I looked at all of them. The big wins: the long box hedge in front of
Gvidas's house and the faceted rows now have a leafy outline with sky and fence seen through, and snow sits on their tops.

## Tried and dropped
- Unstretched-by-instance cards on the first try: a 1.7 m hedge stretched every card 1.7x tall and read as blades of grass.
  Fixed by building the card geometry unstretched for the instance scale (`cs` metres).
- Needle (spruce bough) cards for thujas: read as spruce fishbones. Thujas use small dense leaf cards (0.4 m cards, 100 per 1.6 m
  piece, 320 per house thuja) in the dark thuja colour.
- A `cone` cloud for house thujas: sparse, and the unit cone's radius did not match the old spindle.

## Known limits
- The cards are leaf-shaped, so a thuja reads as a leafy dark column, not as scales. The shape (columns, flat clipped tops) is
  right; the foliage texture is trees3's.
- Cards spill about 0.15-0.3 m past the old volume at the bottom (cards below ground are hidden by the ground) and a little at the
  top; the old meshes' top is the clip level.
- Coverage of cards is about 0.7 of the old mesh at the hand-over: a hedge looks a little more open than its faceted far version.
- The house piece picks (`BS_H`) are specific to the three models (triangle counts and boxes in the model frame). If a model is
  re-exported they must be re-read with `bsComps`/`bsBox`.
- Aivaras's yard thujas are the most expensive close view (fill).
- Plants have no cards at the LOD past 60 m; the far faceted mesh is as before.

## Credits to add
None. The card technique is trees3's (folio-2025 and slop-newyork, already credited there).

## Revision: closed hedges (integrator review)
The first version was see-through. Now:
- The old plant mesh (and the cut-out house pieces) no longer dithers out near the camera. Inside the band it shrinks to 84% across (97% in
  height, so thuja points stay) and darkens to 62%, a solid core; past the band it is whole. Core and cards share trees3's fade value, so
  the hand-over is a continuous morph (coverage step 0.04 in the test, was 0.13).
- Cards are kept only on the shell (relative radius at least 0.8 for clipped, thuja and house thujas; 0.5-0.7 for loose and shrubs), at about 2.5x
  the earlier density. Card colours are darker and bluer for thuja and within each variety's tone (`BS.dim` .8).
- House thujas are 15% wider so neighbours overlap; the plant thuja rows are continuous pieces over the dark core.
- Shots re-taken (day and snow, before pairs unchanged). Cost: street 17.8 / 19.2 ms after vs before, gv 17.7 / 19.7, street2 17.9 / 19.7, aiv 19.0 / 19.7,
  shrubs 16.7 / 19.5, park 17.7 / 21.6; test_bushes interleaved +0.1 ms. test_bushes PASS (14), test_trees3 PASS (one first-run FAIL was not
  reproduced on rerun).
