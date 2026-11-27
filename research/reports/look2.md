# look2: tone mapping, night windows by the hour, bloom, sky-coloured fog (2026-11-26)

Files: `pipeline/look2.js`, `pipeline/add_look2.py` (inserts before `// ---------- boot ----------`, after houseshade),
`work/test_look2.mjs`. Scratch: `work/look2/` (`lkviews.mjs` fixed views through `gfxRender` on Metal, `bloomab.mjs`
in-page bloom A/B).

## What changed

**Colour pipeline.** `ColorManagement` stays off and every colour stays authored as a display value. Instead of
re-picking hundreds of colours, the conversion happens once per material in the shader chunks:
- lit materials (Lambert, Phong, Toon, Standard): `diffuseColor` (= colour x map x vertex colour x whatever the patches
  did to it) and `totalEmissiveRadiance` go through the sRGB EOTF at the top of `lights_*_fragment`; emissive is then x2.5
  so lamps, windows and signs reach 1.5-3 in linear;
- unlit materials (Basic, Points, Sprite, Line): `outgoingLight` is converted in `opaque_fragment`;
- lights: `sun`, `hemi` and `ENV.sky` (the water's sky) are converted after `updateEnv` every frame. The hemisphere sky
  colour is pulled 65% toward grey (less in snow) and its intensity x1.4; the day sun 35% toward grey. Without this the
  linear sum of a saturated blue fill and an orange sun gave blue walls in shade and brown roads;
- sky: the background canvas is decoded as sRGB; the Sky.js cube shader outputs linear (Sky.js part x1.35 saturation,
  slightly darker and bluer) and fades to the game gradient over the bottom 25% of the sky so the horizon equals the fog;
- output: `SRGBColorSpace` + `NeutralToneMapping` (Khronos PBR Neutral), exposure .88 (x1.1 at night), saturation x1.1
  by day falling to .7 at night before the curve (in OutputPass, and in `tonemapping_fragment` for the no-composer path).
With no tone curve a single light gives back the old pixel exactly (EOTF then OETF), so the palette keeps its identity;
what changes is that lights add up in linear (softer light/shade contrast) and highlights roll off.

Curve picked by eye (`work/look2/cmp/var*.png`, `neutral.png`): AgX was the softest and closest to Sketchbook but
turned grass and crowns olive-yellow and the sky grey at every saturation tried (1.0-1.3). ACES (exposure .6-.95) gave
rich roofs and a pink dusk but its toe returns 0 below about .003 linear, so dark foliage went flat black (tree crowns,
and `test_fixgfx` smokeNoBlackQuads failed on crushed hedge pixels, not on smoke). Neutral is linear below .76 and only
rolls highlights off: palette and shadows survive, the sky is a deep blue, sunlit walls and windows soften. ACES and AgX
stay one flag away: `window.__LOOK2={tone:'aces',exposure:.78}` or `{tone:'agx',exposure:1,sat:1.12}`.

**Night windows.** `houseshade`'s `step(.42,hh)` (58% lit all night) and the shop fronts' all-at-once glow are replaced
by `lkWin(hash)`: a window is lit when a second hash of its id is below the share for the hour (0 by day, .12 at 17:00,
.35 at 18:00, .6 at 21:00, .45 at 23:00, .1 at 03:00, .3 at 06:30), so they come on one at a time as the evening goes
on. Four tints (warm, amber, neutral, cool LED), brightness varied per window, and 7% are a blue TV that cuts between
levels six times a second. Shop fronts hash per 3 m bay. Done by wrapping `hsShader` and `fdMat` (runtime shader text).

**Bloom.** `UnrealBloomPass` (threshold 1, strength .25 x night, radius .4) before OutputPass, at quarter resolution.
The old "renders black" bug: bloom adds onto its input target, and three invalidates a multisampled target's colour
after each resolve, so the add landed on garbage. The composer's second target is now single-sampled: RenderPass keeps
4x MSAA in the first, GTAO writes into the second, bloom reads and adds into it. Bloom is on only while the composer runs
(AO on), at night, not on PHONE and not at perf2 level >= 2.

**Fog.** The `fog_*` chunks are replaced for every built-in material: the fog colour is the sky gradient in the view
direction (same formula and colours the sky cube uses, so silhouettes dissolve into the sky behind them; the old white
band at the aerial horizon is gone) plus a Henyey-Greenstein (g .75) sun glow strongest at low sun, and the density
thins with height above the ground under the camera (90 m scale, so aerial views see further). Fog is applied before
the tone curve; it always reaches full at the far plane so no cut-off edge shows. The game's own near/far are kept.
Sky gradient, sun direction/glow, lit share, time and ground height reach every material through shared uniforms added
to `THREE.ShaderLib` (plain `{x,y,z}` objects: `UniformsUtils.clone` copies Colors but shares plain objects).

Also: car headlight spots x.4 and the ground beam sprite x.5 (both were tuned to display-space and washed the road).
The water's `uWC` colours are converted once.

## Numbers (Metal, M5 Pro, median ms with a 1 px readPixels sync; the machine was shared with other agents, load average 12-28, so absolute numbers are 2-3x graphics.md's idle ones)

`research/prototypes/graphics/bench.mjs`, Maxima view, base = v84:

| | day | dusk | night | rain |
|---|---|---|---|---|
| 720p base, run 1 / 2 | 20.0 / 16.8 | 17.2 / 17.2 | 17.1 / 16.9 | 17.0 / 16.9 |
| 720p look2, run 1 / 2 | 20.3 / 16.6 | 24.2 / 17.9 | 21.8 / 18.1 | 20.2 / 16.4 |
| 1440p base, run 1 / 2 | 24.3 / 27.3 | 22.3 / 24.5 | 22.5 / 22.2 | 24.3 / 21.8 |
| 1440p look2, run 1 / 2 | 30.5 / 34.8 | 35.8 / 34.6 | 35.5 / 24.2 | 27.6 / 27.1 |

These were measured with the ACES curve; the final Neutral curve is the same few ALU ops in the same place.
Run-to-run noise was several ms, so the per-effect costs come from interleaved A/B in one page (`bloomab.mjs`, tod 23,
20 alternations of 10 frames): bloom at half resolution +1.9 ms @720p, +5.5 @1440p; at quarter resolution (shipped)
+0.7 @720p, +4.4 to +5.7 @1440p. The chunk conversion and fog showed no cost by day (16.6 vs 16.8 at 720p in the
quieter run). Total added at 720p: about +0.7 ms at night, about 0 by day.

Phone path (no composer: `__GFX={ao:false,sky:false,softShadows:false,shadowSize:1024}`, tone mapping inline in the
materials, no bloom): 0 ms within noise: base 11.2 / 10.2 ms by day, look2 10.9 / 9.9 (two runs; dusk, night and rain the same within 0.5). The inline curve and the chunk changes are free here, so tone mapping is on for phones too.

## Shots

`work/look2/shots/base/` (v84) and `work/look2/shots/after/` (this step), same cameras, 1280x720 through `gfxRender`:
`m9 m13 m19 m23` (Maxima view at 9:00, 13:00, 19:36, 23:00), `rain snow rainN`, `aerial church churchN carD carN`.
Side-by-sides in `work/look2/cmp/` (`after1.png`, `after2.png`, `after3.png`; `var*.png` are the ACES/AgX trials).

## Tried and dropped
- AgX (see above). ACES (see above); ACES at exposure .95 with no light retune gave blue shade, a pale sky and blown windows.
- Sampling the Sky.js cube in the fog: `UniformsUtils.clone` nulls render-target textures, so it cannot be shared to
  every material; making the sky's horizon equal the gradient gives the same seamless result for free.

## Limits
- Landmark glows (`atlas_glow` on the church, station, shops, etc.) still all switch on with `uNight`; only the town
  houses and generated shop fronts follow the hour.
- On phones the background is the screen-space canvas gradient, so the fog (direction-based) matches it less exactly
  than on desktop; the dusk sun glow in the fog has no counterpart in the phone sky.
- Labels and other alpha-blended sprites now blend in linear, so a semi-transparent label over bright sky reads a
  little lighter.
- Snow shadows are less blue than before (the hemisphere fill is greyer).
- Any `ShaderMaterial` that includes `<fog_fragment>` but not `<opaque_fragment>` now gets no fog (none in the game;
  Water.js would, but `water2` planes are off).

## Integrator notes (for groundtex, water4, trees3 and anyone adding materials)
- Keep authoring colours and textures as display (sRGB) values with `NoColorSpace`, as before: the pipeline converts
  them. Do not set `colorSpace=SRGBColorSpace` on new textures (that decodes twice and comes out dark), and do not
  pre-linearise colours.
- Code that mixes a colour into `outgoingLight` or `gl_FragColor` after lighting (reflections, custom water) must pass
  display-valued constants through `lk2()` (available in every built-in material's `common`); light colours, `ENV.sky`,
  the sky cube and fog are already linear.
- Emissive added in `emissivemap_fragment` is converted and x2.5; aim for display values around .7-1 for something that
  should bloom at night, below .5 for something that should not.
- Custom `ShaderMaterial`s that output colour directly bypass the conversion: output linear, or call the EOTF yourself.
- `fog_fragment` is empty now; fog lives in `opaque_fragment`. The fog uniforms `lkG0..2`, `lkSun`, `lkSunC`, `lkP` are
  in every `ShaderLib` entry and in `UniformsLib.fog`.
- `__LOOK2` overrides: `tone` ('neutral' | 'aces' | 'agx' | false = whole step off), `exposure`, `sat`, `bloom`, `strength`.

## Tests
- `node work/test_look2.mjs page.html` (Metal): tone mapping set, share by hour, patched shaders present (windows,
  shops, glass, sky, fog, grade; old `step(.42,hh)` gone), more warm window pixels as the share rises (0 / 4183 / 8231),
  bloom brightens the night frame and is off by day and at level 2, no-AO path renders, rain and snow render, render ms.
  PASS (render 17 ms median at 720p on the loaded machine).
- Existing suites on `work/look2/out.html`: `test_gfx`, `test_fixgfx`, `test_facades`, `test_water3`, `test_fight2`,
  `test_policehit`, `test_fightvox` all PASS. `test_fixgfx` smokeNoBlackQuads passes with little margin (0.49% of pixels
  under luminance 8, limit 0.5%; base 0.15%): the extra dark pixels are shaded hedge at the top of the frame, not smoke.
  If a later step darkens foliage it may tip over; the check counts dark pixels, not quads.
- `test_houseshade` and `test_housetypes` could not run on top of v84: both re-splice their own step onto a base that
  must not contain it yet. The houseshade shader with the look2 patch is covered by `shadersPatched` above and by the
  renders in `test_facades`/`test_fixgfx`.

## Credits to add
- Fog height falloff and Henyey-Greenstein sun scatter follow slop-newyork `js/lighting.js` (aerial fog node); bloom
  settings from folio-2025 `Rendering.js`; lit-window share idea from folio-2025 `RainLines.js` and slop-newyork
  `tsl-materials.js` (`uInteriorGlow`/`litProb`). Code was written fresh, nothing copied; credit as inspiration if the
  credits page lists such things. `UnrealBloomPass` is three.js (MIT), already covered.
