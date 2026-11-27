# cartex: near-version car textures at native resolution (2026-11-27)

## Cause
The conversion built a 1024 px atlas, then halved it to 512 px for the file and the mask to 256 px. The atlas was a square
quad-tree: with 2 to 4 things to place (body image, lamp patterns, swatches) the body got a 512 px cell of 1024, so the
1024 px source reached the game at 256 px (1/4 per axis). A flat-paint model spent a whole cell on a grey.

## Change
- `research/assets/vehicles/cars4/convert.mjs`: the atlas is now two cells side by side (2S x S, S = `atlas`, default 1024 =
  the source size), so the biggest image keeps its native size. A flat paint takes half of half the first cell, its other three
  quarters and the second cell carry the images. Legacy models stay square (`atlas` 2048 for the Primera). Outputs per model:
  - `{key}.jpg` far texture, now 512x256 (same body texel density as before; the old square was 512x512 with the body at 256),
    `{key}_mask.png` 256x128;
  - new `{key}_t.webp` near texture (2048x1024, WebP q85) and `{key}_tm.png` near mask (1024x512, PNG).
  The UV layout is shared by both, and by the far and near geometry, so one swap upgrades the existing models.
  The hole-closing blur of the mask scales with the atlas (6 px at 2048). Only models with textured images get a near texture
  (`hiTex 0` in models.json opts out); the Audi 80's borrowed Corolla wheel goes under its near texture (1024x2048) and its
  mask above a black half, as the far one does.
- Re-converted: audi80, primera, passat_b3, ibiza2, sprinter, a4_b55, e46_roh, e34, e90, zafira_a, w124, w210, megane2_gt,
  p206_2000, p406, punto1, octavia2_pol. `.bin`/`_hi.bin`/`fleet.json` were rewritten by the same run (geometry the same, UVs
  new; triangle counts differ by +-1 from the simplifier). Not touched: sedan79, wagon79, accord7, v70 (flat paint, no
  textured image: nothing to gain), buses and Kamaz (no mask, not player cars).
- `pipeline/add_cars4.py`: embeds `asset_cars4_<key>_texhi` and `_maskhi` for models whose fleet entry has `hiTex`.
- `pipeline/cars4.js`: after boot (4 s), for the police car and the mix models, unless `PHONE`, one model every 300 ms:
  the near image replaces `image` of the model's shared texture and mask objects (`dispose()` first, the size changes).
  Everything that holds those objects (moving, parked InstancedMesh2, doors' cut copy, police livery, carpaint) gets it.
  The far image's `onload` no longer overwrites a near one that came first. carpaint.js, doors.js, carentry.js untouched.
  Phones keep the 512 textures.
- Credits unchanged.

## Payload (bytes, raw files; page base64 = x4/3)
| model | far jpg+mask before | far after | near webp | near mask | near total |
|---|---|---|---|---|---|
| audi80 | 84142 | 83816 | 99020 | 26434 | 125454 |
| primera | 31625 | 30814 | 85370 | 35974 | 121344 |
| passat_b3 | 33793 | 25184 | 175408 | 12436 | 187844 |
| ibiza2 | 32533 | 24588 | 77764 | 12436 | 90200 |
| sprinter | 29551 | 19672 | 144454 | 12436 | 156890 |
| a4_b55 | 31787 | 22123 | 78828 | 31055 | 109883 |
| e46_roh | 28890 | 27105 | 72858 | 34750 | 107608 |
| e34 | 28465 | 18240 | 59836 | 12420 | 72256 |
| e90 | 16620 | 15410 | 60776 | 12436 | 73212 |
| zafira_a | ~50000 | 10455 | 57028 | 12436 | 69464 |
| w124 | 14468 | 10176 | 43642 | 12436 | 56078 |
| w210 | 28695 | 15010 | 69552 | 12436 | 81988 |
| megane2_gt | 26742 | 12957 | 105550 | 12436 | 117986 |
| p206_2000 | 51149 | 49396 | 526742 | 12436 | 539178 |
| p406 | 54439 | 29255 | 123306 | 39039 | 162345 |
| punto1 | 42000 | 25688 | 128518 | 32758 | 161276 |
| octavia2_pol | 30525 | 22476 | 55218 | 12436 | 67654 |
| total | ~0.62 MB | 0.44 MB | | | 2.30 MB |

Whole page (work/carpaint/out.html -> work/cartex/out.html): 51,975,785 -> 54,987,680 B, +3.01 MB (+5.8%), under the 4 MB cap, so
no model was dropped from the upgrade. The P206 near texture is the one outlier (527 KB, a noisy source image); at q70 it would
save about 150 KB if the cap ever bites.

Boot (page shown, `#boot` gone and cars in the world; 3 runs each, Metal, alternated): before 3734 3636 3730 3881 3656 3702 ms
(mean 3723), after 3784 3813 3798 3747 3783 3747 (mean 3779): +56 ms (+1.5%), the extra parse of the larger HTML. The near
textures decode after boot, one model per 300 ms. GPU memory: about 11 MB per near texture with mips plus 3 MB per mask, only
for models that appear.

## Looked at
`work/cartex/shots/before` and `after/` (shots.mjs = carpaint's, waiting for the swap): chase view noon/dusk/night/rain/sun
for E46, Audi 80, Passat B3, W124, Punto, police Octavia; 3/4 view for E46, Audi 80, Passat B3. 2x crops: `work/cartex/cmpA.png`
(E46, Audi 80, Passat B3), `cmpB.png` (W124, Punto, police), `cmpQ.png` (E46 and Passat 3/4).
- E46: the clear gain. Badge, tail-lamp outline, bumper strip, window frames and door shut lines are sharp; the mottled
  blur on the boot and arch is gone; the body used to be 4x downsampled from the source.
- Punto, Passat, Audi 80, police: plates, lamp edges and badges read cleaner; paint and mask edges unchanged in look.
- W124 and other flat-paint models: the body is a flat colour, so only lamps, plates and wheels change (small).
- carpaint checks still hold: the mask edge is smoothstep(.25,.75) on a 4x larger mask, so edges are tighter, not different;
  class thresholds work on lightness and height, not on texture size. test_carpaint passes (white not blown, dark paint
  reflects, lens glow).

## Tests (work/cartex/out.html; build = work/cartex/build.sh, v37 + the full chain through carpaint and fixshader)
test_cars4 PASS (incl. wheelsTurnAndSteer, phoneGetsDistantOnly, near/far models), test_carpaint PASS, test_doors PASS,
test_carentry PASS, test_takepark PASS (no page errors), test_carsound ok. Logs: `work/cartex/tests/`.

## Limits
- UV islands are still not cropped to the area they use; where a source image uses only part of its 1024 square, that part is
  still at native size, not more. A crop-and-pack pass would be the next step, and a larger rewrite.
- Models with several small images (W124: 17) keep their small parts at 256-512 px; they are lamps and wheels.
- Cars passed through doors.js before their near textures arrive show the far ones for the first seconds, then the same
  texture objects change under them. No visible pop beyond the sharpening.
- Regenerate: `OUT=<dir>/ node research/assets/vehicles/cars4/convert.mjs <keys>` then copy into `pipeline/cars4/`.
