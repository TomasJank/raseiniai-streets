# fixshader: program cache keys, shader warm-up, stutter probe

Files: `pipeline/fixshader.js`, `pipeline/add_fixshader.py`, `work/test_fixshader.mjs`, `work/stutter.mjs`.
Base `work/build/v84.html`; scratch and shots in `work/fixshader/`.

## What changed

**Program keys.** three.js keys a program on `customProgramCacheKey()`, which defaults to `onBeforeCompile.toString()`.
`Material.prototype.customProgramCacheKey` now runs the material's `onBeforeCompile` once on the stock shader text and
keys on a hash of what it produces (cached per material, function and version). Closures that inline a captured value
(`'+e+'` in the landmark `mk` helpers) or wrap a different `old` chain now get their own program. Keys set by hand (cars4,
clothes, mh*) are own properties, so they still apply and the tests that read them are unchanged.

A runtime audit (`noSharedPrograms` in the test) checks every patched material in the scene for two different shader
texts on one program. On v84 it finds exactly one: Maxima's `atlas_glow` and `atlas_sign` (program 83). The sign
compiled first, so at night the shop windows were lit with the sign's cold `diffuse*.9` instead of the warm glow. With
fixshader the audit finds none. The lmmaxx and lmpublic `mk` closures have the same source text as Maxima's, so v84 keyed
all their glow and sign materials alike. lmmaxx uses the same glow string as Maxima, and the audit saw only those two
texts on program 83. All of them are now keyed by their own text.

**Warm-up behind the boot screen** (`#boot`, the real loading screen; `#loader` is the OSM-file dialog and is hidden from
the start):
1. `add_fixshader.py` makes the boot script wait while `#boot` has `data-hold`. One anchor, asserted once.
2. After the first `startWorld`, no frames are drawn while the GLBs requested during the build are still arriving
   (`ASSETS.load`/`bytes` promises are tracked, then 3 quiet frames). The EffectComposer and Sky imports must also be in.
   The wait is capped at 2.5 s (`window.__FS_CAP` overrides it).
3. A police car is made, `renderer.compileAsync(scene,camera)` runs against the render target the composer draws into,
   then one real `gfxRender()` frame uploads what is in view and builds the AO-normal and shadow-depth variants. The cop
   is removed and the hold released.

`compile()` walks hidden objects too (`scene.traverse`, not `traverseVisible`). Rain, snow, lamp pools and halos, the race
ring and beam are therefore compiled without being shown. Night, wet and snow are uniform values only and change no
program, so forcing them on, as the brief suggested, does nothing. Both points are confirmed by the probe: no late
programs at night, rain, snow, race or police.

**Shadow type.** three.js 0.187 removed `PCFSoftShadowMap`. On the first shadow draw it switches the renderer to
`PCFShadowMap` with a warning. Anything compiled before that draw had a different key and was never used. In v84 this
already doubled the first grass height-map programs, and it made the whole warm-up useless until fixed. fixshader sets
PCF at splice time, which is exactly what three.js does one frame later, so there is no visual change.

**Late GLBs.** A GLB that resolves after the hold triggers a scene `compile()` in the next task (31 ms measured). Meshes
whose programs are still linking leave layer 0 (beauty, AO and shadow passes) until `isReady()`.

**Quality steps.** When a `perfLevel` step switches sun shadows or AO, the level, pixel ratio and other settings
apply at once. `sun.castShadow` and `GFX.ao` keep their old values until the program set for the new values (compiled
with them flipped for the synchronous `compile`) is linked. On v84 the step to level 5
linked 47 programs on the frames after the switch; now 0.

## Numbers

The stutter probe (`node work/stutter.mjs page.html [--json]`) runs a 31 s scripted drive after `#boot` is gone:
drive, steer, night at 6 s, rain at 9 s, heat +3 at 12 s, race at 16 s, snow at 19 s, out of the car and walking at 22 s,
another car at 25 s, day and clear at 28 s. It wraps `shaderSource/attachShader/linkProgram`, times
`getProgram*`/info-log calls, records rAF frame times and long tasks, and lists the GLBs resolved after boot.

| | loader (nav to `#boot` gone) | programs linked after boot | frames > 50 ms | worst frame |
|---|---|---|---|---|
| v84, quiet machine | 2737 / 2854 / 2887 ms | 57 / 61 / 63 | 6 / 4 / 6 | 267 / 250 / 250 ms |
| v84, loaded machine (same session as below) | 5408 / 4908 ms | 59 / 60 | 8 / 7 | 450 / 483 ms |
| fixshader, loaded machine | 6274 / 6041 ms | 2 / 3 | 1 / 1 | 183 / 150 ms |
| fixshader with `__FS_CAP=0` (phone-like) | 5473 / 4924 ms | 59-78 | 6-8 | 367 ms |

- Every v84 hitch over 50 ms is in the first 0.75 s after the boot screen goes (45 programs, plus the townsfolk and
  landmark GLBs landing). Later events linked programs too: night 2-3, rain 1, police 6-8, day 2, another car 1. They
  cost 4-17 ms of synchronous wait each on Metal. A phone GPU pays far more.
- With fixshader the one frame over 50 ms is a JS long task at about 1.5 s (120-200 ms) that v84 also has. It is not a
  shader. The two or three programs still linked late are per-person skinned outfit variants made when someone is dressed
  (for example the player's striped jacket on getting into a car), at 6-14 ms each.
- Loader cost: +0.9 to +1.1 s in the same-session pairs. `FS.ms` (startWorld return to release) breaks down into
  0.8-1.5 s waiting for the GLB stream (it was arriving during play before), 0.08-0.2 s `compileAsync` and 0.4-0.5 s for
  the one real frame. The time until play is smooth is shorter than before: v84 is playable earlier but hitches for
  about 0.75 s.
- With the cap at 0 the hitches are back, which shows that the late GLB path is dominated by JS (GLTF parse, `mhInit`
  building 37 characters, 7-10 long tasks) and not by linking on Metal. Hiding until ready is aimed at phone drivers,
  where linking is the slow part. It cannot be measured on this Mac.

Measurements were taken on a shared machine with up to eight agents; loader times swing by about 2 s between sessions.
Compare within a row pair, not across.

## Tests

- `node work/test_fixshader.mjs work/fixshader/out.html`: PASS. On v84 all 6 checks FAIL as they should:
  `maximaOwnPrograms` (ids 83,83 on v84; 37,36 fixed), `maximaOwnEmissive` (with no lights or fog the sign quad drew the
  glow's `[191,157,105]` on v84; fixed it is `[72,68,74]`), `noSharedPrograms`, `noLateCompiles` (night, rain, snow,
  race, heat: 5 late programs on v84, 0 fixed), `qualityStepCompilesFirst`, `lateGlbCompiles`.
- Existing tests on out.html: see "Regression" below.

## Regression
All on `work/fixshader/out.html`, one browser at a time:
- PASS: `test_fight2`, `test_policehit`, `test_fightvox`, `test_perf` (all checks), `test_gfx`, `test_fixgfx`,
  `test_maxima`.
- PASS: `test_housetypes noht.html out.html`. Here `noht.html` is out.html with the housetypes splice cut back out. Run
  as base against out, `changesFollowTypes` fails because both pages already have housetypes, so the comparison does
  not apply.
- `test_cars4`: only `wheelsTurnAndSteer` fails (`wheelInstances:0`), twice on out and the same on v84. This is the known
  flaky or pre-existing case.
- `test_mhchars`: `topColourMatches` and `heightMatches` fail with the same values on v84, so the failure predates
  fixshader.
- The first version of the quality-step change held back `PERF.level` itself and broke two `test_perf` auto-level
  checks, which read the level synchronously. Now the level applies at once and only `sun.castShadow` and `GFX.ao` wait
  for the compile.

## Shots

`work/fixshader/shots/{base,out}_{day,night}.png`, same camera in front of Maxima. Night: in base the shop windows
glow cold white-blue (the sign's shader); in out they glow warm as `mxrBuild` intends. Day: unchanged. The pixel
differences come from grass, traffic and HUD.

## Tried and dropped

- **Forcing everything visible with frustum culling off for the warm-up frame.** The frame took 1.8 s. Once the shadow
  type was fixed it removed no more late programs than a normal frame, because `compile()` already covers hidden
  objects. A normal frame takes 0.4-0.5 s.
- **Spreading the first use of each late program (`getUniforms`, one per task).** No measurable change with the cap at 0,
  so it was removed.
- **`rasData` through the deflate path.** Measured: 2,557,788 B raw, 1,058,055 B deflated, 1,410,740 B as base64
  (the research note's 1.06 MB leaves out base64). The saving is 1.15 MB of the 50.7 MB page (2.3%). Over gzip HTTP the
  raw JSON is 1,058,067 B against 1,048,789 B for the base64, so 9 KB. Boot CPU goes up: atob, inflate and decode take
  19-50 ms against 8-27 ms for `JSON.parse`. Boot would have to become async, because `startWorld(builtInWays())` is
  synchronous at module end. It would also break every offline tool that reads `rasData` from the page
  (`audit_heights`, `lidar`, `roofs`, `measure`, `score`, `trace`, `views`, `street_ids`, `split.py`) and any later step
  that patches it in Python. Not done.
- **Initialising GLB textures before their loader runs.** Unsafe: loaders change `colorSpace` after the load (Maxima
  sets `NoColorSpace`), and a texture uploaded earlier would keep its sRGB upload.

## Known limits

- The GLB wait is capped at 2.5 s. On slow phones, what lands after that hitches as before, with the late-compile path
  softening only the link part.
- Per-person outfit variants (tint, stripes) made at dress time are not warmed: 2-3 programs, under 15 ms each on Metal.
- Later `startWorld` calls (a dropped .osm file) get a background `compileAsync` only, with no hold.
- `work/fps.mjs` waits for `#loader` to hide, but `#loader` is hidden from the start, so its `loadMs` does not measure
  boot. `stutter.mjs` measures `#boot` removal instead.

## Integrator notes

- **Put `fixshader` last in `build.sh`.** It keeps the `gfxRender` it finds at splice time for the warm-up frame. A
  later step that wraps `gfxRender` (bloom, colour grade) would be skipped during the hold, and its passes would compile
  on the first visible frame. `compile()` still covers that step's scene materials whatever the order.
- It wraps `startWorld`, `gfxRender`, `perfLevel`, `ASSETS.load` and `ASSETS.bytes` (all by reassignment, chain kept), and
  `THREE.Material.prototype.customProgramCacheKey`.
- With look2's tone mapping on, `fsCompile` picks the composer's target when `GFX.ao || GFX.tone`, as `gfxRender` does.

## Credits to add

None required. Only ideas were used, no code: Helsinki-rides `render/warmup.ts`, `scene.ts`
`prepareObject` and `verify-startup-smoothness.ts` (MIT, Matti Tynkä), and folio-2025 `PreRenderer.js`.
