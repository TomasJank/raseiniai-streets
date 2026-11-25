# Step `houseshade`: contact shadow, weathering and darker glass on every procedural building (2026-11-24)

Phase 1 of `reports/Better houses without memory cost.md`. Status: done, not in `build.sh` (planned order `... hud2 objects slim houseshade`).
Files: `pipeline/houseshade.js`, `pipeline/add_houseshade.py`, `work/test_houseshade.mjs`, `research/prototypes/houseshade/`.

## What changed on screen
- **Contact shadow at the wall foot**, a soft band about 0.4 m high, and **darkening under the eave** (fading out on walls taller
  than 6 to 10 m, so blocks of flats keep clean tops). On at every quality level. While GTAO runs (levels 0 and 1) it is drawn at
  60% so the two do not stack into a black line; at levels 2 to 5, where GTAO is off, it is the only contact shadow and draws at full strength.
- **Wall weathering**: a darker, slightly warm plinth splash band with a ragged top (0.2 to 0.6 m), and faint vertical rain streaks
  hanging below the eave. The amount differs per building (hash of its colour) and per neighbourhood (90 m noise), so some houses
  stay clean.
- **Roof weathering**: a per-building tint of plus or minus 10%; moss and dirt patches on tile, asbestos and bitumen pitched roofs,
  more of them near the eave; rust patches on corrugated and profiled metal roofs of about half the buildings; damp stains on
  flat roofs; a darker ridge line and eave line.
- **Glass**: about 40% darker (the painted sky gradient kept), with the reveal's shadow along the top and left edge of each pane,
  so windows read as openings instead of stickers. Night glow, the gfx sky reflection and the one-storey window size fix are untouched.
- Snow still covers roofs (weathering is applied before the snow mix, contact shadow after). Fog, two-tone walls and the kit's
  per-house frame colours are unchanged.

## How it works (zero data)
`houseshade.js` wraps `buildWorld` like `tex.js`: after the world is built it chains `onBeforeCompile` on every material whose
mesh has the `sty` and `tex` attributes (the merged building mesh, the kit mesh, and any spatial chunks that share the merged
material). No attribute, texture, mesh, material or draw call is added; only the shader text changes.

The shader needs two numbers per wall pixel: height above the wall foot and depth below the wall top. Neither is in the vertex
data, and the ground height is not available to the shader. They come from the triangle itself: every wall triangle has its three
corners on two heights (foot and top), every gable on two (base and apex), every roof face on two (eave and ridge). The vertex
shader writes `y^2` and `y^3` (y = world height minus camera height) into a varying; interpolated across the triangle together
with `y` they are the moments of a two-point distribution, which gives both levels exactly:
`s2 = E[y^2] - m^2`, `k3 = E[y^3] - m(3 s2 + m^2)`, `r = k3/s2`, `d = sqrt(r^2 + 4 s2)` (the wall height), height above the foot
`= 2 s2/(d + r)` (stable form near the foot), depth below the top `= 2 s2/(d - r)` near the top. Checked on the GPU in
`test_houseshade`: 678 wall samples, decoded heights within 3 cm of the geometry except 5% (worst 11 cm).
Measured on v75: 98.2% of the 133,128 wall triangles are two-level; the other 2,408 (side walls under single-slope roofs) get an
approximate answer.

Per-building weathering amount (a hash of the vertex colour plus a 90 m value noise) is computed in the vertex shader and carried
in the same `vec4` varying, so the fragment shader does not pay for it.

### Cost per building pixel (fragment shader)
- Always: one normalize, about 25 ALU for the level decode (1 sqrt, 2 divides), 2 exp and a few smoothsteps for the contact shadow,
  one value noise (4 sin hashes) for the plinth edge on walls, or two to three value noises on roofs.
- Quality levels 0 to 3 only (`hsQ`, a uniform branch): rain streaks (one more value noise, faded out past 50 to 110 m) and the
  glass reveal, which is **one extra atlas read, only on glass pixels within 90 m**. Levels 4 and 5 skip both.
- No extra texture read anywhere else. Vertex shader: one varying (`vec4`), one hash and one value noise per vertex.

## Attributes relied on
`position` (through `modelMatrix`, so a chunk's own transform or a dequantising matrix is fine), `normal`, `color`, `uv` (only
through the existing facade code), `sty`, `tex`. Nothing assumes non-indexed geometry or the vertex order. Quantised attributes
are fine as long as three.js still hands the shader floats (normalized ints do that). The `kfr` attribute is used only as a
marker: the kit mesh's window, door and porch quads stand in front of the wall, so their own bottom is not the ground and the
wall terms are switched off there (before that fix the kit houses on Vilniaus g. had dark boxes under every window).

## Known limits (looked at in the shots)
- The wall foot `yb` is the lowest corner of the plot, so on sloped plots (median 0.39 m height difference across a house
  footprint, 90th percentile 0.94 m) the contact band is partly underground on the uphill side and weaker there.
- A gable's base sits on the wall top and nothing in the mesh tells a gable from a wall (a shed's walls and a house's gables are
  both unstyled), so unstyled triangles take the wall terms at 45%. On gable ends this shows as a soft line at the eave height,
  which reads like an eave board shadow; on long walls under the roof it is correct.
- Brick course and roof tile row alignment was **not** done. The decoded foot height would align courses on 98% of walls, but the
  2% three-level walls, skeleton roofs and the kit's quads would get a visible step in the courses along a triangle diagonal. A
  seamless version needs the wall foot as data (a Phase 2 job, or a byte in the `slim` step's quantised layout).
- Weathering is deliberately subtle: a noisy look was the risk named in the brief. House5a still looks richer close up because its
  depth (reveals, chimney, porch) and rust are modelled; that is Phases 2 and 3.
- Kit window quads with the window size fix have no eave band, so on a few described houses a faint lighter column runs up from
  each window through the eave band.

## Measured (scratch copies of `work/build/v75.html`, M5 Pro, Metal)
- Page: +5,739 B (the code; no data). JS heap after forced GC: 441 MB both. Building meshes: same draw calls, triangles, meshes,
  programs, textures, attributes and attribute bytes as v75 (`test_houseshade`).
- fps (`work/fps.mjs`): 60.3 both (vsync cap), load 5.17 s base / 4.99 s page. `fpsx.mjs` at the start view, two alternating runs:
  60.2 / 60.2 fps both at full CPU; with Chrome's 4x CPU throttle 30.8 and 37.5 (base) vs 36.5 and 30.2 (page), i.e. run-to-run noise,
  as expected for a GPU-only change.
- GPU time of the building meshes alone (`bench2.mjs`: everything else hidden, 3840x2160, 30 renders per sync, best of 3 rounds,
  four views summed, machine shared with other agents so about 10% noise): base 4.06 to 4.55 ms, page 4.56 to 5.28 ms, page with the
  level 4+ path 4.36 ms. So roughly +10 to 15% on building pixels, about 0.1 ms per view at 4K on this GPU. No integrated GPU was
  available; scaled by a typical 10 to 15x slower iGPU at a quarter of the pixels this is a few tenths of a millisecond per frame,
  not measured. SwiftShader (software GL) was tried as a weak-GPU stand-in but is vertex bound on this scene (about 800 ms a frame
  either way), so it says nothing about this change.
- Tests, each run from a scratch copy: `test_houseshade` ALL PASS (9 checks: byte-identical builds, all building meshes use the
  shader, no added cost, the GPU decode within 8 cm on 678 walls, wall foot 11% darker than v75 at level 0 and 14% at level 5, no
  errors). `test_perf` ALL PASS (23, start 613 calls / 5.04 M, same as v75). `test_kit` against the chain without kit (a no-kit build
  of the same chain from another agent's scratch, `objects-agent/nokit.html`, byte-identical to `defaults-agent/nokit.html`): all 13
  pass, as for v75. `test_gfx` PASS, `test_house5a` PASS, `test_facades` PASS, identical to v75.
- Chunked mesh: `add_houseshade.py` applied to the `slim` agent's work-in-progress build (`slim-agent/slim.html`, indexed tiles,
  packed normal/sty, colour u8): `test_houseshade` ALL PASS with identical decode numbers, so the moment decode survives indexing and
  quantisation. (The test takes its sample walls from a `window.__SLIM=false` copy, since `slim` drops the CPU arrays.)

## Shots (`research/prototypes/houseshade/shots/`, left before, right after, opened and checked)
`vysniu_5a.jpg` (house5a and its procedural neighbours, level 0 and level 3), `flats.jpg`, `vilniaus.jpg` (Vilniaus g., Maironio g.),
`village.jpg` (village at about (-1700, 580) and a wooden house), `night_snow.jpg`, `level3.jpg` (perf level 3, no GTAO, where the
change matters most), `close.jpg` (plaster close up, a kit house's glass at 3 m, the aerial), `roof_closeup.jpg`,
`kit_window_quads_fixed.jpg` (before | first try with dark boxes under kit windows | final).
Tools: `shots.mjs page out prefix level [views]` (real game loop, HUD hidden), `bench2.mjs` (building pass GPU time),
`fpsx.mjs page [cpuRate]`, `q.mjs` (evaluate expressions in a built page), `pair.py`.
