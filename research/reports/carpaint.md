# carpaint: glossy paint, glass, lenses, trim, rubber and dirt on the car fleet (2026-11-27)

Files: `pipeline/carpaint.js`, `pipeline/add_carpaint.py` (inserted before `// ---------- boot ----------`; runs after
carlook, cars4 and doors, before fixshader; it asserts both), `work/test_carpaint.mjs`. Scratch: `work/carpaint/`
(`build.sh` = v85 + the round order with carpaint before fixshader, `shots.mjs` chase/side/sun/parked/perf shots,
`sheet.py` contact sheets, `tests.sh` regression runner). No other file was changed.

## What was wrong (investigation)

- **LOD: not the cause.** Within 40 m the chase car draws its close-up version: E46 5,270 tris (5,106 + underside),
  W124 11,166, Punto 11,192, police Octavia 20,189. The doors cut copy is made from `F.hi.paint` when it is loaded.
  The one gap: a car cut before the close-up data has inflated (an exit/entry in the first seconds after boot) stays on
  the distant version, like a dented car. Not fixed here (see limits).
- **Textures: low resolution in the source data, not mip or filter settings.** Each model has one 512 px atlas, and the
  mask is 256 px. On the E46 the whole body sits in the top-left 256x256 quarter of that atlas, and its mask in 128x128 of
  the mask. Under the chase camera the paint is magnified 2-3x. Anisotropy was 4 (max 16), with correct
  `LinearMipmapLinear` mipmaps. The blur is the source; mip or anisotropy settings cannot add detail.
- **Material: `MeshLambertMaterial` for every car (traffic, parked InstancedMesh2, police, bus, standing vehicles).**
  cars4 recolours the paint through the mask (`T*min(L,1.6)`, with the texel's lightness against the model's base
  colour). carlook (v76) had added a Blinn-Phong glint and a sky-cube reflection: `.03+.5*c` with an inverted Fresnel
  term (c = NdotV, so it was strongest face-on, at .53), and the cube only. Under look2 the conversion linearises
  `diffuseColor` at the top of `lights_lambert_fragment`. Paint up to 1.6x the target colour, linearised and lit by the
  look2 sun, came out near-white, so white clipped. There was no ground or horizon in the reflection, so sides and glass
  had nothing to reflect except a uniform sky. The rear window was a dark texel with a small reflection: the flat slab.

## What changed

All of it is shader text and uniforms on the existing materials: same programs per model, same draw calls.
- **Classes per texel**: paint (mask, sharpened with `smoothstep(.25,.75)` so the 128-256 px mask edge reads crisp),
  glass (dark, non-paint, above 0.8-0.92 m), metal trim (neutral mid-to-light grey, non-paint: rims, chrome, reflectors),
  rubber/black plastic (very dark, below 0.55-0.8 m; instanced wheels count as low), and lamp lenses (red texels at the
  tail and light neutral texels at the nose, in the last 0.75 m of the car, off the centre line).
- **Clear-coat paint**: reflection weight `.08+.75*(1-NdotV)^3` (stylised, stronger than Schlick at mid angles). The base
  colour is attenuated by only `1-.45*F`, so dark paints show the sky and cars do not go black at night. A tight sun
  glint (`pow(NdotH,2000)`, Fresnel-weighted, unnormalised so it stays a point) and a faint broad sheen.
  Paint albedo is capped at 0.8 (display), and the mottled baked lightness in the texture is pulled 75% toward flat
  (`cpFl`); seams and panel lines (low lightness) are kept. Respray, palette, achievement paints and the police livery go
  through the same recolour, so they all keep working.
- **Environment**: the Sky.js cube gfx already renders (256 px, refreshed with the time of day and weather), x1.3,
  above a skyline band. The band's height varies with azimuth (two value-noise octaves) and has a sharp,
  `fwidth`-antialiased edge. Below it, a dark neutral ground. That gives the horizon line on doors and the darker lower
  body. No PMREM: clear coat is sharp, and the sky has no detail worth blurring.
- **Glass**: darker base, reflection `.14+.8*(1-NdotV)^3`, sun glint. It reads as tinted glass reflecting the sky, not a
  slab. A see-through interior was not attempted (the bodies are opaque single meshes).
- **Metal trim** is mirror-like, tinted by its texel; **rubber/plastic** is darker, with almost no reflection.
- **Lights**: the cars2 glow quads are x1.5 in display (= x2.5 in linear, as look2 does for emissive), so head and tail
  quads reach the bloom threshold at night, and braking blooms. Lens texels glow at night as emissive (moving cars only,
  not parked ones). There is no indicator logic in the game, so indicators were not added.
- **Dirt**: object-space value noise, strongest along the sills and lower doors and fading by 0.6 m. The amount
  varies by paint colour (a hash), is x2 in rain or snow (`ENV.wet`/`ENV.snow`), and is lighter on glass. Dirt dulls the
  paint toward a grey-brown and removes most of its reflection.
- **Anisotropy 16** on every car atlas and mask (4 on phones).
- **Cheap path**: one uniform (`CP.q`, a getter, so no recompile) switches the cube lookup to an analytic sky from the
  hemisphere light on phones, at perf level >= 3, or when the sky cube is off. The rest of the shading stays (a handful of
  ALU ops).
- carlook's own glint and reflection are switched off in the same programs (`clS=clK=clG=0`): its text stays, does nothing.

## Numbers

Render ms is the median of 60 `gfxRender` calls with a 1 px `readPixels` sync, 30 traffic cars spawned in front of the
chase camera plus the player's car. Measured on Metal (M5 Pro), with other agents running. Runs alternated base and out,
two rounds.

| | base noon | out noon | base night | out night | draw calls base / out (noon) |
|---|---|---|---|---|---|
| 1280x720 | 16.6 / 13.7 | 12.3 / 12.5 | 15.1 / 12.5 | 16.7 / 16.5 | 911, 889 / 905, 907 |
| 2560x1440 | 16.7 / 18.6 | 20.2 / 18.2 | 17.8 / 21.4 | 21.5 / 18.0 | 1065, 1064 / 1061, 1067 |

There are no new draw calls or triangles (the differences are which traffic happened to be around), and InstancedMesh2
parked cars stay batched. The cost is within run-to-run noise (several ms on this shared machine). At most a cube lookup
and two value noises per car pixel.

## Shots (looked at)

`work/carpaint/shots/`: `before/` (base) and `after/`, each holding `<model>_<noon|dusk|night|rain|sun|q34>.png`
(E46 in white 0xe6e6e1, Audi 80, Passat B3, W124, Punto, police Octavia; chase camera, plus a sun-facing view and a
low 3/4 view). Contact sheets: `before_*.png` / `after_*.png`; 2x crops `cmp_noon2x.png`, `cmp_e46.png`, `e46q.png`
vs `after_e46q.png`. Parked row: `parked_base/`, `parked_out/`, `parked_cmp.png`. Cheap path: `lvl3/`, `nosky/`,
`cheap.png`. Class debug colours: `dbg_*.png`.

## Tried and dropped
- Normalised Blinn-Phong for the glint (three's `BRDF_BlinnPhong`, shininess 700-6000): its peak (~240x irradiance) with
  Fresnel -> 1 when looking toward the sun saturates a wide area, so it showed as a soft white blob on bonnets.
- Physical Schlick `(1-c)^5` on paint: correct but invisible at chase angles. `(1-c)^3` reads as gloss.
- Full energy loss `1-F` on the base: night cars went much darker than before.
- The hemisphere ground colour in reflections: olive sides in rain. Reflections use its luminance only.
- Switching to `MeshStandard/Physical` + PMREM: every cars4, police, livery and underside patch is written against
  Lambert chunks, PMREM needs a re-bake on each sky refresh, and Physical with clearcoat is the more costly program.
  Not worth it for the look reached here.

## Known limits
- **Texture resolution** stays 512 / 256 px (128 px of mask on the E46 body). The sharpened mask and the flattened paint
  hide it, but window frames and badges are still soft. Real sharpness needs re-converting atlases at 1024 (page bytes:
  about +4x the car JPEGs).
- **Audi 80**: its mask covers the windows and number plate (a legacy conversion), so these are shaded as paint:
  reflective, which suits the glass but lowers the plate's contrast a little.
- Glass classification is a heuristic (dark texel above about 0.85 m). Very dark paints have their own mask so are not
  affected, but a dark non-paint panel high on a van could read as glass.
- The E46's window frames are mid-grey in its texture and come out as bright trim (they are black on the real car).
- Dirt is per model and colour, not per car. Wheels on the route bus are plain meshes in wheel space, so their dirt turns
  with them.
- Reflections are of the sky only: no buildings, no street lamps at night.
- A car cut by doors before the close-up data has loaded keeps the distant version until repaired (doors.js behaviour).

## Tests
`node work/test_carpaint.mjs work/carpaint/out.html` (Metal, 960x540): all checks pass:
- fleetPatched: 25 fleet materials, anisotropy 16.
- trafficParkedResprayPatched: 33 parked meshes. Respray and palette colours are patched and keep their colour.
- shaderCompiles.
- darkPaintReflects: a black W124's mean luma is 49.5 with the sky, 17 with the env removed.
- whiteNotBlown: 0% clipped pixels on three white cars.
- lensGlowAtNight.
- lampQuadsBloom.
- dirtGrowsInRain: lower body luma 40.3 dry, 29.3 wet.
- cheapPathLevel3: CP.q 0 at level 3, back to 1 at level 0.
- renderMs.
Regression on `work/carpaint/out.html` (logs in `work/carpaint/tests/out`, `out2`, `base`), one browser at a time:
- PASS: `test_carpaint`, `test_cars4` (including `wheelsTurnAndSteer` on this run), `test_doors`, `test_takepark`,
  `test_look2`, `test_fixshader` (noSharedPrograms included), `test_fight2`, `test_carsound` (all ok), and `test_goals`
  apart from `tables` (paint unlock checks pass).
- These fail identically on `work/carpaint/base.html` (the same build without carpaint), so they predate this step:
  - `test_goals` `tables`;
  - `test_policehit` `towInRealFrames`;
  - `test_carentry` `headUnderRoof`: base fails on all 20 models, out on e90 and octavia2_pol only. That is head
    placement against the roof, untouched here; base also fails `firstFrameOnFootIsTheMannequin`.
  - One `test_carentry` run on out timed out waiting for the page; the rerun loaded fine.
- A first run of `test_cars4` failed `policeCar` and `parkedInstancesTextured`: they compare the exact program keys
  (`'cars4police'`, `'cars4paint'`), and carpaint had appended `|cp`. The suffix was not needed: every material holding
  those keys is patched here, so the shader text per key is still one. The keys are now unchanged.

## Credits to add
None (no assets; the shading is written here).
