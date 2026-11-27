# Step `roadpaint`: marking lines as filtered strips (2026-11-26)

## What changed
Source: slop-newyork `road-paint.js` / `tsl-materials.js:2323-2338`, rewritten as GLSL through `onBeforeCompile`.
- `pipeline/roadpaint.js`: `ribbon(MK, ...)` now goes to `markStrip`, which builds one indexed strip per line (mitred joins, closed rings
  closed) with attributes `paint` (metres along, period, duty), `side` (centre offset) and `cr` (-1..1 across). The centre-dash loop in
  `buildWorld` (one ribbon of two triangles plus 16 join triangles per 3 m dash) is replaced by one strip per way: period 9, duty 1/3, same phase as before.
  Pitch, stadium and parking lines become solid strips. The old MK mesh is empty and skipped; `buildMarks` adds one mesh, `roadpaint`.
- Material: Lambert, transparent, no depth write, polygon offset, `grainShader(sh)` called first so tiles-by-colour (white = none), wet darkening,
  snow cover, ruts and every later wrapper of `grainShader` still apply. Vertex: strips under 1.5 px are widened (up to 16x) and faded by 1/widen.
  Fragment: exact box filter of the dash pattern over `fwidth` of the along coordinate, plus a one pixel lateral edge filter.
- `add_roadpaint.py`: 5 anchored edits (MK flag, `ribbon` redirect, dash loop, `buildMarks` before `water2Install`, insert before boot). Runs after
  `credits2`, before `fixshader`; the material has its own `customProgramCacheKey`.

## Measured (`work/test_roadpaint.mjs out.html base.html`, Metal, 1280x720, v86 vs v86+roadpaint)
Eight frames, camera moving 0.2 m per frame with 5 cm sway. Marking-only signal (frame with the marking mesh minus frame without) compared per pixel
with a 3x3 supersampled render of the same camera. Error is mean luma error; bad = pixels off by more than 25 of 255, over all eight frames.
| view | PHONE path (no MSAA) err | bad px | desktop (MSAA) err | bad px |
|---|---|---|---|---|
| far, 1.7 m (90 m+) | 1.32 -> 0.31 | 145 -> 8 | 1.40 -> 0.67 | 144 -> 64 |
| far, wide crop | 0.077 -> 0.023 | 615 -> 121 | 0.084 -> 0.046 | 612 -> 284 |
| grazing, 0.5 m | 2.81 -> 0.58 | 291 -> 20 | 3.27 -> 1.55 | 310 -> 146 |
| far from 40 m | 1.52 -> 0.34 | 145 -> 13 | 1.61 -> 0.64 | 145 -> 49 |
Draw calls: world meshes 1 -> 1 for markings (child count of the world group unchanged). Geometry: 7.5k vertices, 12.7k triangles in one mesh.
Frame cost (median, incl. post): phone path 5.9 -> 6.6 ms, desktop 13.4 -> 11.5 ms; noise level, no measurable change.
Other tests: `test_roads2` PASS, `test_fight2` PASS, `test_policehit` PASS, `test_weather2` PASS with base `round/base.html` (with base3 as base its
"before it vanished" check cannot hold, base3 already has weather2). `test_groundtex` against v84: tiles loaded and detail up, but the mean-colour
checks fail by 20-60% exactly as they do for `round/base3.html` without this step (look2 and the rest of the round change the colour), not caused here.

## Shots (`work/roadpaint/shots/`)
`before_*` and `after_*` (desktop), `before_phone_*` / `after_phone_*`: `far_day|wet|night`, `mid_day`, `near_day|wet|night`, `graze_day`;
`cmp_near_*` stack before over after. Wet darkening and night lamp pools are unchanged; far dashes fade to grey instead of breaking into dots.

## Known limits
- The game only has centre dashes on class 0 roads plus pitch, stadium and parking lines; there are no edge lines, stop lines or crossings in the
  scene, so none were converted. Bump zebras (`drive3`) are their own mesh and untouched.
- Markings are blended (transparent) and are hidden from the AO normal pass like other no-depth meshes.
- Width of mirrored/refraction render targets uses the main buffer size for the widen test.
- Dashes are no longer cut at polyline vertices (they used to end at every vertex); a dash may now bend round a corner.
