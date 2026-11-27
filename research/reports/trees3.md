# trees3: leaf-card crowns near the camera, light through leaves (2026-11-26)

Step `trees3` (`pipeline/trees3.js`, `pipeline/add_trees3.py`), test `work/test_trees3.mjs page.html` (Metal). Built on
`work/build/v84.html`; runs after `trees2` and `perf2` (it reads `TREES`, `T2K`, `PERF`, `perfAOVis`). Two builds are
byte-identical. Page +15 KB of JS, no data and no assets: the leaf texture is generated in code at load (29 ms).

## What changed
- **Leaf cards near the camera.** Every crown whose centre is within 60 m of the game camera is also drawn as a cloud of
  alpha-tested cards, one `InstancedMesh` per trees2 crown slot (round, weeping, tiered spruce), so 3 draws plus 3 shadow
  draws in total. The card instances copy each crown's own instance matrix and colour, so species colours, sizes, the
  per-tree jitter and fallen trees carry over unchanged. The set is rebuilt from a 16 m grid when the camera moves 4 m
  (or the level changes, or a tree is falling).
- **No pop.** The blob and the cards dither into each other over 50-60 m. The fade uses the crown centre's distance from the
  game camera, read from the instance matrix in the shader, so the blob and its cards always fade in step. The same
  fade applies in the shadow map through `customDepthMaterial`s on both. Measured in the test: a lone crown's
  distance-normalised coverage changes by at most 4% per 2 m step through the band, and cards cover 0.97-1.03 times what
  the blob covers.
- **Folio's technique, in GLSL** (`onBeforeCompile` on `MeshLambertMaterial`):
  - The broadleaf cloud is 80 cards of 0.72 in a unit ball, placed at r = 1 - rand³ with random 3D orientation. Folio
    keeps all of a tree's cards facing one way, which vanishes edge-on from the side.
  - Normals are 85% the cloud's and 15% the corner's, with no back-face flip, so the crown shades like a ball.
  - Two-tone shading by N·L.
  - Wind turns the UVs by a per-card phase (`ENV.t`; strength follows rain and snow like the grass), so leaves shimmer
    without any vertex motion.
  - Shadows are looked up 2 m toward the sun, so cards do not shadow themselves (no acne). Cast shadows follow the leaf
    shapes: the ground under a crown is dappled, with 24% lit through the gaps in the test.
- **Light through leaves** (slop's `FoliageLightingModel`, three lines added to `RE_Direct_Lambert`). When you look
  against the sun, a leaf glows with the direct light's colour, so shadows dim it too. In the test a backlit crown is 1.66x
  brighter with it on, and a front-lit crown is unchanged.
- **Spruce and thuja** get whorls of drooping bough cards out to trees2's tiered cone, from the "needle" texture channel.
  The cloud is built at true proportions and squashed by 3.2, because the instance stretches the cone about 3-4x tall.
  They read as layered spruce skirts and look better than the cone at eye level (`spruce_*`, `forest_*`).
- **Leaf texture**, made in code as a 256² RGBA DataTexture:
  - R: 60 pointed leaves as a soft distance field (alpha test at 0.3; a brighter midrib comes from the field value).
  - G: a spruce bough.
  - B and A: a shade per leaf and along the bough.
  - Mipmaps are made by hand and keep the alpha coverage (Castaño): each level is scaled so the same share of the card
    passes the test. Without this, crowns thinned to lace at 30-60 m.
- **Snow, night and seasons.** Cards whiten on upward-facing normals with `ENV.snow` (in the test, saturation drops from
  0.54 to 0.30). Night is lighting only, as for the blobs.
- **AO.** GTAO's normal pass uses one override material, so a card would show there as a solid square, and a faded-out blob
  would still darken the leaves and sky in front of it. Cards and every trees2 crown mesh are left out of that pass, by
  wrapping `perfAOVis`. Trunks, ground and walls keep their AO. Far blobs lose a little AO, which I could not see in
  side-by-side shots (`cmp_lane_crop.jpg` in my scratch). It also removes 60-90 draw calls from the AO pass.
- **Quality.** On `PHONE` this step does nothing: blobs only, no shader change, no cost. By perf2 level:

  | level | card range | cards per tree |
  |---|---|---|
  | 0-1 | 60 m | 80 |
  | 2 | 55 m | 80 |
  | 3 | 45 m | 56 |
  | 4 | 35 m | 56 |
  | 5 | off | off |

- **Collision and snapping** are untouched (`t.tk`, `t.cr` and the props stay as before). A tree that is knocked down
  takes its cards with it.

Wrapped, not replaced: `gfxRender` (updates the card set and the uniforms first), `updateFalling` (marks the set dirty
while something is falling), `perfAOVis`, and trees2's crown material `onBeforeCompile` (the fade is added to it). The
only anchor in a function body is a `trees3Init(W);` line after the `trees2Build(...)` call in `buildWorld`. That call line
stays as it was, so `test_trees2`'s anchor still matches.

## Numbers
Frame cost was measured as gfxRender plus a 1 px readPixels, which waits for the GPU. Each figure is the median of 96
renders, interleaved in one page so other load hits all states equally. The machine was shared with other agents, so
absolute ms are inflated (17-37 ms for the whole frame) and the figures swing by about ±1 ms between runs. Two runs:

| view | cards vs blobs only, 720p | cards vs blobs only, 1440p | this step vs v84, 720p | this step vs v84, 1440p |
|---|---|---|---|---|
| park | +0.4 / +1.0 ms | +1.5 / +2.9 ms | -0.8 / 0.0 ms | -2.9 / -5.6 ms |
| forest by the piliakalnis | +0.7 / +0.7 | +0.6 / +1.4 | 0.0 / -1.4 | -3.2 / -2.8 |
| leafy street (centre) | +0.7 / -0.2 | +1.6 / +2.1 | +0.6 / -0.2 | -2.1 / -0.2 |

- Cards themselves cost about 0.5 ms at 720p and 1.5-2 ms at 1440p (fill: alpha-tested overdraw).
- Taking the crowns out of the AO pass saves more than that in most views, so the net change from v84 is within ±1 ms at
  720p and cheaper at 1440p.
- Draw calls: cards add 6 (3 beauty, 3 shadow) and the AO pass loses 60-90.
- Triangles: +0.03 M, and -0.6 to -1.1 M in the AO pass.
- `test_trees3`'s own interleaved check (park, 720p): added -1.3 to +0.9 ms across five runs.
- No GPU timer query is available in headless Chrome on Metal, so these are synced wall-clock numbers.

Crown brightness, crowns only on black, cards everywhere vs blobs everywhere:
- eye-level street views: cards 1-4% darker
- the 45 m top-down: cards 15% darker. From above you see deeper into a see-through crown, and cards receive shadows
  where trees2's blobs never did.

The colours were tuned so the two match where the dither happens (50-60 m, eye level).

## Tests (all on `work/trees3/out.html`)
- `test_trees3`: PASS, 12 checks:
  1. every crown in range has its cards
  2. no cards far away or from high up
  3. smooth dither with no pop
  4. leaf-shaped shadows, and no blob shadow in range
  5. light through leaves
  6. snow
  7. a falling tree takes its cards
  8. quality levels 0/3/4/5
  9. AO pass hiding
  10. cost
  11. the bushes seam (below)
  12. no console errors
- `test_fight2`: PASS. `test_policehit`: PASS.
- `test_perf` (wraps `gfxRender` and `perfAOVis` like I do): ALL PASS. Budgets are lower than before: start 539 calls /
  4.12 M triangles, square 529 / 3.82 M, park 382 / 4.46 M.
- `test_gfx`: PASS.
- `test_trees2`: one check fails, but it fails the same way on v84: "every scanned tree still there", with 6 missing or
  moved trees from later steps. The snap-and-fall check and the snow check pass.
- `test_fixfreeze`: the growth check passed in 3 of 4 runs. The failing run also lost two lights, which points to another
  system, since this step creates nothing at run time. "max step < 50 ms" and "mean step < 8 ms" fail on v84 too on this
  busy machine.
- No console or shader errors in any suite.

## Shots (`work/trees3/shots/`, `<view>_<day|dusk|snow>_{before,after,pair}.jpg`, pair = before above, after below)
- `street`: centre street with lime rows (-86,-543)
- `park`: Raseinių parkas
- `forest`: the forest edge by the Raseinių piliakalnis (1311,1082)
- `spruce`: a mixed stand with spruce (36,-684)
- `top`: 45 m above the park, the height of the car top-down camera
- `backlit`: looking up into crowns against the sun, day and dusk

I looked at all of them. The eye-level views are the big win: crowns read as leaves with sky through them, sunlit tops
glow, and the shade under trees is dappled. The weaker ones are the top-down views, where the crowns are lacier and a bit
darker than the blobs, and the dither band, which shows a screen-door stipple on a still frame for trees at 50-60 m.

## Tried and dropped
- Folio's single card orientation per tree: cards vanish edge-on from the side.
- Spruce cards built straight in the cone's unit frame: the 3-4x vertical stretch turned the boughs into hanging sheets.
  They are now built at true proportions and squashed.
- Plain GPU mipmaps: crowns thinned out at a distance.
- Hiding the blob with zero-scale instance matrices: this would have broken `snapTree` (it reads the crown matrix when a
  tree is hit) and needed per-tree bookkeeping. The shader dither needs neither.
- Keeping crowns in the AO pass: dark smudges on the sky and leaves around each faded-out blob.

## Known limits
- The dither band is visible as stipple on a still frame. It moves with the camera, and alpha-to-coverage would smooth it
  on the MSAA target but was not tried.
- In top-down views card crowns are about 15% darker and look lacier than blobs.
- Leaves are stylised and large for real species (about 0.3-0.5 m on a 4 m crown). Broadleaf species differ only in
  colour and crown shape, not in leaf shape.
- Measured on an Apple M5 Pro on a busy machine. The fill cost on an integrated GPU at 1440p is not measured; levels 3-5
  cut it.
- `look2` (tone mapping) is parallel. All card colours are in one place as display values: `T3.shade`, `T3.sun`,
  `T3.through` and `T3.snow` at the top of `trees3.js`. They multiply each tree's own trees2 colour. If tone mapping changes
  the blob-to-card match, retune `T3.shade`/`T3.sun`. The match can be checked with a crowns-only render, as in
  `work/trees3/shots.mjs cmp2`.

## For the bushes step (the seam)
- **`t3Cloud(shape, n=80)`** returns a card geometry in a unit volume. Shapes:
  - `'ball'`: radius 1; scale the instance for any ellipsoid.
  - `'weep'`
  - `'cone'`
  - `{box:L}`: a hedge or thuja row, L long on x, 1 wide, y -.5 to .5 with a half-round top. Use about 25-30 cards per metre
    of L.
- **`t3Mat(look, fade)`** returns one shared `{mat, depth}` pair per look:
  - `look` is `'leaf'` (broadleaf) or `'needle'` (spruce bough).
  - `fade=false` for a volume that is only ever drawn as cards; `true` dithers it out past `T3.R`, to hand over to a blob.
- **Usage.**
  - Draw with `new THREE.InstancedMesh(t3Cloud(...), mat, n)`.
  - Set `customDepthMaterial = depth` and per-instance colour through `instanceColor`.
  - Instance matrices place and size the unit volume. Keep the geometry unit-sized, because the shading reads the unit
    position.
  - Add the mesh to `t3.ao`, or hide it in the AO pass yourself, or it shows as squares in GTAO's normal pass.
- **Shared state.** `t3Shared()` holds the leaf texture and uniforms (camera, sun, wind, light through leaves). They are
  updated every frame from `gfxRender` and work without trees on phones too. On `PHONE`, decide cost yourself: trees skip
  cards there.
- **Check.** `test_trees3`'s seam check draws a 4 m hedge with `t3Cloud({box:4},120)` and `t3Mat('leaf',false)`.

## Credits to add
No code or art was copied. The technique comes from two MIT-licensed sources, reimplemented in GLSL:
- folio-2025 `Foliage.js` (© 2025 Bruno Simon)
- slop-newyork `tsl-materials.js` (© 2026 Mr.doob)

All art is generated in code. An optional credit line: "Leaf cards after Bruno Simon's folio-2025, light through leaves
after Mr.doob's slop-newyork".
