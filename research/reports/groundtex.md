# Step `groundtex`: photo tiles on the ground (2026-11-26)

## What changed
Six CC0 Poly Haven tiles (asphalt with cracks, repair patches, concrete pavers, cobbles, gravel, grass), 512 px, baked by
`pipeline/groundtex/make.py` exactly like `tex` (diffuse x AO x relief, low frequencies removed, mean 128). One WebP strip,
306 KB; the page grows by 402 KB with base64 and code.

`groundtex.js` wraps `grainShader`, so every mesh that already used it gets the tiles: roads, markings, pavements, yards, green
sheets and the ground plane. A fragment picks its layer from its colour before the wet/snow block: bright (markings) none; green
dominant -> grass; the two paving colours -> cobbles; warm -> gravel; light grey -> pavers; dark grey -> asphalt. The tile is
multiplied in, so the colour stays. UVs are world XZ, metres per tile in `layers.json` (asphalt 3.0, pavers 1.9, ...).

- Repetition: a second sample turned 37 degrees at 1.7x scale, mixed in by low-frequency noise; asphalt also gets the patch tile in
  noise-shaped regions (old patched tarmac).
- Distance: detail fades to the mean from 45 to 130 m; `textureGrad` with mipmaps and 8x anisotropy.
- Wet and snow: detail is reduced by `uWet*.3+uSnow` (wet asphalt is smoother, snow hides it); the uWet darkening, snow whitening,
  markings, lamp pools and reflections are untouched and still sit on top.
- Phones: `GRT_ONE`, one sample, no second sample or patches.

## Revision after integrator review
Cause of the square grid: the crack tile has a crack along its own edge, so it repeated every 3 m as parallel lines. Asphalt is now
three parts: a grain tile with the cracks floored out (layer `asphalt`, detail halved in the shader), the repair tile darkened 15%
and shown in noise-shaped regions, and a separate `crack` layer (7th) at 60% strength only in sparse low-frequency regions.
Strip is 377 KB; page grows 494 KB. New shot `close_day|wet` (camera 3 m high).

## Measured (Metal, `work/test_groundtex.mjs out.html base.html`, median of 40 frames incl. post, readPixels sync)
| | before | after |
|---|---|---|
| 720p | 11.1 ms | 9.8 ms |
| 1440p | 16.5 ms | 16.3 ms |
No measurable cost (the difference is noise). Not measured on a phone GPU; the phone path is one tile sample.
Mean colour of the rendered frames differs from base by under 0.1%; local detail rises about 1.7x to 4x.
Test PASS (tiles loaded, mean preserved, detail up, no errors). `test_fight2`, `test_policehit`, `test_ground` PASS on out.html.

## Shots (`work/groundtex/shots/`, `before_*` / `after_*`)
`street_day|wet` (street level), `chase_day|wet`, `top_day|wet` (55 m straight down). The street/chase file names both show
the car from behind; `top` is the clearest comparison.

## Known limits
- Classification is by colour, so Vilniaus g. brick-red pavement (.48,.4,.37) is matched to cobbles by exact colour, and any
  warm colour of the grain meshes (yard soil, dirt road) gets gravel. A new surface colour needs a line in `gTex`.
- Vertical kerb faces get the planar tile stretched; they are 14 cm tall and not noticeable.
- Orthophoto ground maps (`gmap`) still decide colour; tiles are added after them.
- Dropped: a normal-map lighting term (the tiles are baked lit from the upper left, as `tex`).

## Integrator
Run `python3 pipeline/add_groundtex.py out.html` at any point after `ground`/`fixground` (it only wraps `grainShader` before boot).
Works with tone mapping (multiplier). Needs `grainShader` to still contain `{float sat=max(max(diffuseColor.r` and
`void main() {` (asserted at runtime: throws on shader compile if missing). Credits: CC0, none required; list in `pipeline/groundtex/SOURCE.md`.
