# polish: simple water on the big ponds, police-chase hitch, tree band and top-down crowns (2026-11-26)

Files changed: `pipeline/water4.js`, `pipeline/add_water4.py` (docstring only), `pipeline/trees3.js`, `work/test_water4.mjs`,
`work/test_trees3.mjs`. `pipeline/fixshader.js` is unchanged: removing the mirror removed the cause of the hitch.
Build: `sh work/v86/build86.sh $PWD/work/polish/out.html` (v85 + v86 order). Two builds are byte-identical. Base for
comparisons: `work/polish/base.html` (= `work/v86/out.html`). Logs: `work/polish/tests/`.

## 1. Big ponds use the small ponds' water (no mirror)
- The planar mirror is gone: no mirror camera, no render target, no every-second-frame mirror pass, no `W4_MIRROR` branch,
  no `uW4Mir`/`uW4MirOn`/`uW4TM` uniforms and no `vMir` varying.
- The six big ponds keep their own flat meshes, because nature's mist and fireflies find them through `w4Ponds`. They now
  draw with `waterMat` itself, with the same colours and normals as the merged mesh, so they compile to the same program
  as the small ponds and the river.
- `w4PondMat` stays as an alias of `waterMat`, because weather2 still assigns `w4PondMat.onBeforeCompile`.
- Ripples, river flow, rain rings, dusk sky reflection, the glint fixes and the phone path are untouched. They live in
  the shared shader.
- Shots: `work/polish/shots/sheet_water.jpg`, with three columns (v86 big pond with the mirror, polish big pond, small
  pond) and four rows (noon, dusk, night, rain). Single frames are in `shots/water/{before,after}_{pond,small,river}_*.png`.
  The big pond now reads like the small pond the owner liked: sky colours on the ripples, the orange dusk band near the
  horizon, and the darker sky higher up nearer the shore. It no longer shows mirrored trees or shore.
- `test_water4` was updated. Two mirror checks were replaced by two new checks. The first: every big pond uses the small
  ponds' material, the program is the same (same text length, 3 octaves, no mirror code). The second: there are fewer
  scene renders per two frames than with the mirror (15 to 14), and draw calls drop from 1114 to 908.

**Cost, main lake (Raseinių III)**

| view | v86 | polish |
|---|---|---|
| pond filling the screen, 720p (`test_water4`, median of 7) | 13.3 ms | 9.0 ms |
| water meshes alone | 0.57 ms | 0.47 ms |
| `perf.mjs` snowy pond, 720p | 8.4 ms (730 calls) | 5.6 ms (646 calls) |
| `perf.mjs` snowy pond, 1440p | 9.6 ms | 8.4 ms |
| `perf.mjs` park, 720p (a big pond in view) | 9.7 ms (1389 calls) | 6.6 ms (849 calls) |
| `perf.mjs` park, 1440p | 11.2 ms | 10.4 ms |

`perf.mjs` (`work/polish/tests/perf_{base,out}.txt`) took one load per page, run back to back, on a busy machine (load 8-15).

## 2. Police-chase hitch
- **Cause:** the pond mirror, not perf2.
- **How it was found:** a copy of `stutter.mjs` (scratch) recorded a stack at every late `linkProgram`. All ~37 late
  programs linked under `w4Mirror → renderer.render`. Then 8 shadow-depth variants linked in the next main pass.
- **Why the warm-up missed them:** the mirror renders into its own HalfFloat target. With look2's tone mapping on the
  renderer, three.js renders a non-null target with `NoToneMapping`. So every lit material needs a separate program
  variant for the mirror pass. fixshader warms only the composer's target, so those variants were never built ahead.
- **Why it hit during the police event:** the hitch came the first time a big pond entered the view, which in
  `stutter.mjs` happens a few seconds into the police chase. v85 had no mirror, which is why v85 has no hitch.
- Removing the mirror removes both the variants and the hitch.

`stutter.mjs`:

| | v86 | polish |
|---|---|---|
| programs linked after boot | 40-44 | 1 and 3 (two runs) |
| frames over 50 ms | 2 (the worst, 183 ms, is this hitch) | 1 (100-117 ms at 1.6 s, the JS long task v84 also has) |
| loader | 4.1 s | 3.9 s |

The 1-3 programs left are per-person outfit variants made when someone is dressed. This is the known limit in
fixshader.md.

## 3. Trees: no stipple in the 50-60 m band, top-down crowns match the blobs
**Band.** The per-pixel screen-door dither is gone from cards, blobs and both shadow materials. Through the band, two
things happen at once:
- **Cards:** each card scales into the crown centre over its own slice of the band (`transformed *= 1 -
  smoothstep(.6·aPh, .6·aPh+.4, fade)`). `aPh` is already random per card.
- **Blob:** it grows from the crown centre (`transformed *= smoothstep(0, .5, fade)`).

The shrinking cards slide into the growing blob. The outer cards go last, so the silhouette holds. Each crown pixel is
either solid leaf or solid blob, so a still frame shows no stipple.

There is a side benefit: a blob inside 50 m used to run its fragment shader and then discard. It is now degenerate and
draws nothing.

Coverage of a lone crown through the band (`test_trees3`): worst 2 m step 5%, card/blob 0.97, a peak of +8% at 52 m.

Shots:
- `shots/trees_band_strip.jpg`: a lone tree at 44-64 m, 2.5x nearest-neighbour crops. v86 at 54 and 57 m shows the
  checkerboard; polish shows leaves thinning into the blob.
- `shots/trees_band_crop_street.jpg`: the lime row on the street view, cropped.

**Top-down.** From above, card crowns were darker and see-through to their shaded insides. Two changes, both driven by
how steeply the camera looks down on the crown (`smoothstep(.3, .6, dy/dist)`, which is 0 at eye level and on the
chase cam):
- The blob stays inside the card crown as a core at 0.75 scale (`T3.core`). It does not cast shadows, because the depth
  material builds without the core.
- The cards are lifted by up to 18% (`T3.top`).

Crowns-only mean colour, cards vs blobs, from 45 m above the park (`t3shots.mjs cmp2` with `R:300`):

| view | v86 | polish |
|---|---|---|
| park from 45 m, card/blob luminance | -24% | -2% |
| lime street from 40 m, card/blob luminance | -19% | 0% |
| eye-level street and park | unchanged (core and lift are 0 there) | unchanged |

A new `test_trees3` check ("seen from above, card crowns are as bright as the blobs") gives 0.742 on v86 (FAIL) and 0.977
on polish.

Shots, v86 above and polish below: `shots/trees_pair_{top,top2,street,park}_day.jpg`. Full sets: `shots/trees_{base,out}/`
(day, dusk, snow, backlit).

**Cost.** `test_trees3` interleaved park check: cards added +0.7 ms over blobs only (the v86 report had -1.3 to +0.9).
`perf.mjs` street 720p: 7.1 ms on v86, 5.8 ms on polish. Draw calls are unchanged (the core is the existing blob draw).

## Tests (final `work/polish/out.html`)
PASS: `test_water4`, `test_water3` (13/13), `test_weather2` (rain rings on both water programs), `test_trees3` (13 checks),
`test_bushes`, `test_fixshader`, `test_fight2`, `test_policehit`. `stutter.mjs` ran with no page errors.

On a first attempt, `test_water4` died with "browser has been closed" while another session's chromium was being killed.
It passed on rerun.

## Tried and dropped
- **Alpha-to-coverage for the band.** The composer target has 4x MSAA, so A2C would work there. But three.js cannot set
  `gl_SampleMask` in WebGL2, and the hardware picks the same samples for alpha a and 1-a. The blob and the cards would
  overlap instead of complementing each other, so a crown would turn half see-through mid-band. The shadow pass has no
  MSAA either.
- **Temporal dither (noise changing every frame).** There is no TAA to resolve it, so it would fizz instead of stipple.
- **Fading the cards by raising the alpha-test threshold.** The coverage-preserving mipmaps saturate at 50-60 m, so the
  leaves would vanish all at once at the end.
- **Core blob at 0.85 scale.** Its facets showed on the largest merged crowns. 0.75 plus the lift reads better.
- **Warming up the mirror's render-target variants in fixshader.** Not needed once the mirror was removed.

## Known limits
- The big ponds no longer reflect the town: no mirrored trees, houses or lamp halos. Like every other water body, they
  show only the sky.
- Mid-band (52-56 m), crowns are about 5-8% fuller than the cards or blob alone, because the blob is already large while
  the last outer cards shrink. This is not visible as a pop.
- From above, the core blob's facets show through the gaps on the biggest crowns (merged LiDAR crowns, 80 cards over a
  large ellipsoid).
- The new top-down lift is tuned on day views. The dusk and snow shots look consistent, but they were not measured.

## Credits to add
None. The Reflector.js credit for the mirror camera math is no longer needed; the Seascape credit stays.
