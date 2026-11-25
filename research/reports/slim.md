# slim: building memory without a visible change (2026-11-24)

Step `slim` (`pipeline/slim.js`, `pipeline/add_slim.py`), Phase 0 of
[Better houses without memory cost](../../reports/Better%20houses%20without%20memory%20cost.md). Chain order:
`... hud2 objects slim houseshade`. Test and measurement harness: `work/test_slim.mjs base.html slim.html [outdir] [base2.html]`.
Tools, crops and frames: `research/prototypes/slim/`. Not in `build.sh` yet (that file is not mine to edit).

All numbers: Apple M5 Pro, Chromium on ANGLE Metal, 1280x720, auto quality off (level 0). "chain" is a fresh `build.sh` build
with the phase 2 kit (merged mesh 239,528 triangles, `def_quads` 68,490 instances), "hs" adds `houseshade`.

## What changed

1. **The merged building mesh is cut into 300 m tiles drawn by `THREE.BatchedMesh`.** 289 tiles; three.js culls each tile
   against the camera and the shadow camera, and the whole batch is one multi-draw call per pass. The 5 tiles that hold
   two-tone walls go into a second batch, so buildings cost 1 to 2 calls a pass (before: 1). A building's triangles stay in
   one tile and in their original order (tile chosen from the first part's footprint centre, by building id).
2. **Packed and indexed.** Corners are shared where every attribute is bit-identical (718,584 corners become 519,453), and
   attributes are stored smaller: colour u8 normalized (rounded so `floor(c*16)` and `floor(c*31)` never move: the first
   seeds the night windows, the second houseshade's weathering hash), normal Int16 normalized (4 components, so every vertex
   stream keeps a 4-byte stride; the shaders read xyz), `tone` only in the two-tone batch (the other batch reads GL's default
   `(0,0,0,1)`, which the shader treats as "no tone"; also set as `material.defaultAttributeValues.tone`). Position, uv,
   `sty`, `tex` and any attribute added by a later step stay float32 (uv and `tex` are not safe to quantize: windows are
   placed by `fract(uv)` and flat-roof texture angle by `fract(tex)`). Material: the same single object for both batches;
   attribute names unchanged. houseshade runs on it as is.
3. **`def_quads` (kit, doors / attic windows / garage doors) is baked into the same kind of tiles.** Each instance becomes
   4 corners in the tile of its centre, with the instance colour as a vertex colour and the normal three.js derives from
   the instance matrix. One BatchedMesh (288 tiles), no shadow as before, name kept. Material: a clone with
   `vertexColors` (nothing else used that material).
4. **The build arrays are released.** The plain JS arrays the merged mesh is built from (BLD: about 80 MB of heap with
   the numbers boxed) stayed alive after the build through three handles: `buildWorld`'s own scope (kept by `GY`),
   `TEX.B` (tex) and `KIT_B` (kit). All three read them only while `buildWorld` runs. slim empties BLD's arrays and nulls the
   two handles after the build. (kit could do `KIT_B=null` itself at the end of its wrapper; tex the same with `TEX.B`.)
5. **Decoded model atlases are closed after upload.** three.js keeps each Blender model's decoded atlas (ImageBitmap,
   4 MB per 1024 px) in memory after uploading it. slim closes it once every texture in the scene on that image has
   settings already on the GPU (a texture with other settings would re-upload from the bitmap). If the WebGL context is
   lost, slim parses the GLB again from its `<script>` block with the same loader and puts the image on a new source for
   every texture that used it, so the models come back.

`window.__SLIM=false` before boot turns all of it off.

## Numbers before (v75) and after (chain + slim + houseshade)

| | v75 | chain + hs | chain + slim + hs |
|---|---|---|---|
| JS heap after forced GC, loop paused (CDP `Runtime.getHeapUsage`) | 204.4 MB | 219.9 MB | **128.5 MB** |
| ArrayBuffers (same reading, `backingStorageSize`, includes external strings) | 232.6 MB | 242.7 MB | **221.5 MB** |
| WebGL buffers (webgl-memory) | 148.5 MB | 160.4 MB | **139.2 MB** |
| building geometry: merged mesh | 43.4 MB | 48.9 MB | **23.6 MB** (two batches, incl. 2.9 MB Uint32 index) |
| `def_quads` | none | 5.2 MB instanced | 7.9 MB baked (+2.7 MB, the price of culling it) |
| model atlases held decoded in RAM after upload | about 70 MB | about 70 MB | 0 for every model that has been on screen |
| page bytes | 32,065,431 | 32,085,171 | 32,098,319 (slim.js is 13 KB) |
| cold load (3 runs, median) | 4.42 s | 4.69 s | 4.82 s (split and quad bake about 0.13 s) |
| fps.mjs (vsync cap) | 60.3 | | 60.3 |
| frame time with the CPU throttled 4x (median of 10 s, two runs) | | 22.8 / 23.4 ms | 22.6 / 23.2 ms |

The `mem` reading of `fps.mjs` (about 815 MB on the defaults build) is `usedJSHeapSize` without a GC: garbage, not live
memory. After a forced GC the new chain is 216 MB (chain) / 220 MB (with houseshade), 11 to 15 MB above v75.

Closing the 18 model atlases (measured in one session, before and after `close()`): renderer process RSS 64 MB lower.

Draw calls / triangles per frame (shadow + AO + beauty), whole frame and buildings only (merged mesh or batches, kit,
`fx_*`, `def_quads`, the 18 models), one render with the loop paused, traffic and people hidden:

| view | v75 | chain + hs | chain + slim + hs |
|---|---|---|---|
| start | 592 / 5.01 M (bld 27 / 0.68 M) | 594 / 5.36 M (bld 29 / 1.03 M) | 597 / 4.55 M (bld 32 / **0.22 M**) |
| square | 570 / 4.70 M (bld 25 / 0.67 M) | 572 / 5.06 M (bld 27 / 1.03 M) | 575 / 4.19 M (bld 30 / **0.16 M**) |
| park | 460 / 5.81 M (bld 9 / 0.65 M) | 462 / 6.17 M (bld 11 / 1.00 M) | 463 / 5.24 M (bld 12 / **0.07 M**) |
| aerial (140 m up) | 567 / 5.42 M (bld 35 / 0.69 M) | 569 / 5.77 M (bld 37 / 1.05 M) | 576 / 5.01 M (bld 40 / **0.28 M**) |
| night (start) | 590 / 4.87 M (bld 30 / 0.68 M) | 592 / 5.23 M (bld 32 / 1.04 M) | 595 / 4.39 M (bld 35 / **0.20 M**) |

Building calls rise by 3 (the two-tone batch, one per pass); other calls in the aerial row move by a few between runs.
Building triangles fall about 80%, the whole frame about 15%.

Render cost (`rbench.mjs`: gfxRender in a loop, paused; "synced" waits for the GPU after each frame; mean of two runs):
start 8.7 / 8.7 ms, square 8.9 / 8.6 ms, aerial 10.4 / 9.4 ms (chain + hs / chain + slim + hs); JS time per render the
same within noise. With the CPU throttled 4x the frame is the same (table above). Uncapped (vsync off) fps is noisy here
(127 to 189 within one page) and its median came out lower for slim in three sessions (for example 144 against 168, JS per
frame 6.7 against 5.7 ms) while the paused render benchmark and the throttled run show no difference; I could not pin a
cause. On this machine the frame is CPU-bound, so the triangle cut shows little; it should matter where the GPU is the
bottleneck. Not tested on a real weak laptop.

## Visual check

`test_slim.mjs` renders seven views on both pages with every source of chance pinned (Math.random seeded per calling
function, weather held clear, time uniform fixed, traffic hidden) and compares them. Base against itself is 0 to 0.24 mean.
chain + hs against chain + slim + hs (mean level difference / % of pixels off by more than 24 levels):
start 0.10 / 0.007%, square 0.30 / 0.16%, park 0.03 / 0.002%, aerial 0.14 / 0.03%, two-tone house 0.05 / 0.001%,
night 0.08 / 0.005%, close wall by house5a 0.61 / 0.68%. Frames and x8 difference strips:
`research/prototypes/slim/shots/frame_*_before_after_diffx8.png`. Two things remain, both invisible side by side:

- colour and normal quantization: up to 1 to 2 levels on some wall pixels (float colour and normals brought it to 0.005);
- the speckle along window edges seen from 2 to 4 m: the window warp (WIN_GLSL, screen derivatives) already makes noisy
  edges, and the pattern of that noise changes with the batched shader. It looks the same, the dots are elsewhere.

Model views (6 models, 4 sides each, 14 to 50 m, `texeval.mjs`): identical apart from walking people and the same window
speckle. Context loss (`WEBGL_lose_context`, then restore): buildings, models and signs come back as on v75.

## Textures: decision

The brief asked for KTX2/Basis or downscaling, whichever saves most GPU memory per page byte without visible loss.

- **Downscaling fails the "no visible loss" rule.** Measured texel size on the models: house5a 4 to 9 cm, the Žemaitis
  monument 2 to 5 cm, the Vilniaus g. houses 4 to 10 cm, the big landmarks 12 to 58 cm per texel. At 720p a pixel covers
  0.16 cm per metre of distance, so the full 1024 px level is sampled out to roughly 50 to 300 m: none of the atlases is
  oversized for normal viewing. Rendered with 512 px atlases: house5a's roof ribs and rust edges go soft at 18 m
  (`shots/atlas512_house5a_18m.png`); the culture centre at 50 m barely changes (`atlas512_kultura_50m.png`). 512 px would
  save 4.2 MB GPU per atlas and some page bytes, but with a visible loss on the detailed ones.
- **KTX2 (ETC1S, transcoded to BC7/BC1/ETC2/ASTC) is the right tool but is not done.** It needs an encoder (basisu, or the
  native gltfpack with `-tc`); none is installed, and downloading and running the gltfpack release binary was refused by
  the permission system in this session. Expected result: about 1.4 MB GPU per 1024 px atlas on Windows with BC7 (0.7 MB
  with BC1/ETC2) instead of 5.6 MB, about 70 to 85 MB saved for the 18 models, page bytes about the same, plus the basis
  transcoder (about 0.5 MB, loaded from the same jsDelivr three.js tree the page already uses). Needs a by-eye check of
  ETC1S on house5a's lace and the signs; UASTC where ETC1S blurs.
- What slim does instead is the free part: the decoded copies in RAM (about 70 MB) are dropped.

## Tests

Run from scratch copies on chain + slim + houseshade, and on chain (+ houseshade) for comparison:

| test | chain | chain + slim |
|---|---|---|
| test_solid, test_streets, test_props2, test_house5a, test_maxima, test_lmchurch, test_lmcivic, test_lmmaxx, test_lmpost, test_lmpublic, test_lmshops, test_lmsport, test_lmsquare, test_lmstation, test_lmvil2, test_lmvil3 | pass | pass |
| test_landmarks2 | fail (`meshes`: church mesh not found; the lmchurch model replaces it) | same fail |
| test_perf | pass (start 611 calls) | **fail**: start 627 calls against a 620 budget; and "4x slower CPU steps down to level 2" stayed at 0 |
| test_kit (kit page, no-kit page) | pass | **fail**: 6 checks that index the merged arrays by addBuilding ranges; **pass** with `window.__SLIM=false` added to its injected setup |
| test_slim (chain + hs against chain + slim + hs, with a noise run) | | pass |

test_perf, start view: +3 is the two-tone batch (one call a pass). The other +13 against the chain run: test_perf hides every
InstancedMesh with `frustumCulled===false` as if it were traffic, which hid `def_quads` (2 calls, 274k triangles) on the
chain page, so def_quads was never in test_perf's count; as a BatchedMesh it is counted now. The rest moves between runs
(test_slim, which keeps def_quads visible on both pages, measures +3 building calls and +3 to +7 calls in all). Triangles
at start: 5.13 M on the chain against 4.59 M with slim, even with def_quads now counted. The budget needs the perf owner's
decision. The level-step check: the throttled median frame is about 23 ms on both pages, just under perf2's 25 ms "slow"
mark, so whether it steps down within 25 s is a coin toss here; slim is not slower (22.6 / 23.2 ms against 22.8 / 23.4).

## Risks and limits

- Tests that read the merged mesh's arrays by addBuilding vertex ranges (`test_kit` hashes and costs, `test_facades2`,
  `test_tex`) cannot work on tiles. They need `window.__SLIM=false` in their injected setup (one line) or a page built
  without slim.
- `TEX.mesh` now points at the first batch (it has the shared material; its arrays are not the merged mesh's).
- Anything that looks for the building mesh by `attributes.tone` finds only the two-tone batch.
- BatchedMesh needs `WEBGL_multi_draw` to be one call; without it three.js loops (one draw per visible tile, same picture).
- Not measured on a real Intel laptop, which the plan asks for at the end of Phase 0.
- The `objects` step was not in the chain I built (it is not in `build.sh`).
