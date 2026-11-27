# water4: Seascape water, calmed for ponds and the river (2026-11-26)

## What changed
- Files: `pipeline/water4.js`, `pipeline/add_water4.py` (two anchors: the merged water mesh line in `buildWorld`, and
  `// ---------- boot ----------`), `work/test_water4.mjs`. Runs on v84 alone; order: anywhere after `water3`.
- **What is water in v84.** One merged mesh, `water2Mesh` with `waterMat` (v37 Phong plus water3's matte Fresnel),
  holds every pond (265 GRPK ponds, each a flat sheet at its level `b.L`), the stream ribbons (draped on the terrain)
  and the few OSM outlines GRPK does not cover. **No mirror is active in v84**: water3 set `WATER2.planes=false`, so the
  Water.js mirror and its ~2.9 ms are gone. "Combine with the existing planar reflection" therefore meant bringing one back.
- **Shading (all water).** `waterMat.onBeforeCompile` is wrapped once more. The new code overrides `outgoingLight` before
  `opaque_fragment`, so fog, tone mapping and colour space still apply. The wave height is Seascape's `sea_octave`
  sum: the same noise, the same octave matrix, the same choppiness falloff. There is no height-field ray march. Normals
  come from forward differences at the surface point, with Seascape's distance-scaled epsilon. Octaves fade out once
  their wavelength drops below the pixel footprint. Shading follows Seascape: Fresnel `pow(1-n.e,3)` (Seascape caps it at .65, see the dusk fix); sky reflection;
  refracted `base + diffuse^80 * glow * .12`; crest brightening; sun specular. The reflection samples the Sky.js cube
  from gfx.js when it exists, and otherwise the game's three-colour sky gradient (`_sk`, the same formula gfx.js uses).
- **Calmed.** The base octave is about 3.5 m long, the amplitude is 2.5 cm and the speed is 0.35 m/s, over 3 octaves
  (2 on phones). Rain (`ENV.wet`) gives amplitude x2.6, chop 2 to 3.5 and double speed. Night (`ENV.night`) gives
  amplitude x0.4, a body colour 75% darker and less glint.
- **River flow.** Each non-pond vertex gets `aFlow`, which is the direction of the nearest stream line (`mm.waterLines`)
  at 0.6 m/s. Each line points from its higher end to its lower end (DEM). The probe showed that OSM and GRPK lines are
  almost all drawn downstream already. The pattern drifts with two phases half a period apart (a flow map), so it does
  not shear at bends. Ponds have zero flow and skip the second evaluation.
- **Big ponds (6 bodies of 8000 m2 or more).** Their flat triangles move out of the merged mesh into their own meshes,
  which use `w4PondMat` (the same shader with `W4_MIRROR`). Each frame (`gfxRender` is wrapped), the nearest big pond in
  the frustum and within 500 m gets a planar reflection. It uses Reflector.js's oblique-clipped mirror camera and a
  512x512 HalfFloat target, refreshed every second frame. The mirror pass hides instanced props, people, cars and
  grass but keeps trees, houses and lamp halos. It does not redraw the shadow map and uses the sky cube as its
  background. Seascape normals perturb the lookup. The Fresnel is Seascape's, raised to `.25+.75*fr` on the mirror so
  trees read clearly. Only one pond is mirrored at a time. Phones and perf level 4 or higher get no mirror.
- **Ice hook for snow2.** `W4.ice.value` (0..1) blends the colour toward `W4_COL.ice` and flattens the ripples.
- **Colours.** Every water colour is in `W4_COL` at the top of `water4.js`: `base`, `glow` and `ice`, written as display
  (sRGB) hex. If the renderer outputs sRGB with ColorManagement off, they are converted to linear each frame. With
  ColorManagement on, three converts them itself. **For look2:** retune only `W4_COL`. The reflected sky comes from
  `_sk` and the Sky.js cube, which look2 owns.
- Untouched: `inWater`, `water3Depth`, drowning, sinking cars, splashes, snow, and the WA arrays (sinkGround still sees
  every pond triangle). Page size: +11,044 bytes. Two builds are byte-identical.

## Numbers (Metal, 1280x720, the town pond Raseinių III filling most of the screen, median of 7)
| | before | after |
|---|---|---|
| water meshes alone, per frame | 0.15-0.3 ms | 0.85-1.3 ms |
| mirror render, per refresh (every 2nd frame) | none | 3.1-4.0 ms (about 1.6-2 ms averaged) |
| whole frame incl. AO/post | 17.7-20.5 ms | 16.3-22.8 ms (noise from other agents is larger than the change) |

The first version used 4 octaves and Seascape's `sin` hash, and drew the water alone in 1.75 ms. Three octaves (the 4th
is 6 cm and faded out past a few metres) plus a sin-free hash brought that to 0.85 ms with no visible change.

## Tests
- `node work/test_water4.mjs work/water4/out.html work/water4/base.html`: PASS. It checks:
  - big ponds sit on flat meshes;
  - no water triangle is lost or doubled (267,861 vertices);
  - rivers flow and ponds do not;
  - flow runs downhill on 54 of 54 lines with a drop of 1 m or more;
  - both programs carry the ripples;
  - the mirror changes the pond pixels;
  - rain and night move the amplitude;
  - ice blends the colour;
  - the phone path (emulated coarse pointer) has 2 octaves and no mirror.

  The test also writes the shots and the timings.
- `test_water3` 13/13 PASS (depth, drowning, sinking cars, "one matte material, no mirror plane" still holds: the pond material has no `mirrorSampler`), `test_fight2` PASS, `test_policehit` PASS, `test_gfx` PASS.

## Shots (`work/water4/shots/`, before_* and after_*, same camera)
`pond_{noon,dusk,night,rain}` (Raseinių III from the north shore), `small_{...}` (Raseinių II, 3,757 m2, no mirror),
`river_{...}` (the widest stream line, 5.4 m), and `fill_noon` (the timing view).

## Dusk fix (after integrator review)
The pond at dusk read blue-grey because Seascape's Fresnel is capped at 0.65 (`pow(1-n.e,3)*.65`), so even at grazing
angles more than a third of each pixel was the teal body colour. The cap is gone (`pow(1-n.e,3)`, so it reaches 1 at the
horizon). The cube and gradient were checked: the cube refreshes when `tod` changes and uses the same gradient formula
as the visible sky, so it was not the cause. Now the water near the horizon shows the orange band of the horizon, and
nearer water shows the bluer sky higher up, as the sky does at tod 18-21; at night it reflects the dark sky. Re-shot:
`after_{pond,small,river}_dusk`, `after_pond_night` (and every other shot). test_water4 PASS. Timings unchanged (water
alone 0.85 ms, mirror 3.2 ms per refresh).

## Tried and dropped
- Seascape's 0.65 Fresnel cap: it kept the dusk horizon out of the water (see above).
- Seascape's exponent-60 specular on centimetre ripples. It concentrated into a blown-out white disc around the sun's
  mirror point, so it is now exponent 160 x2: a glitter path.
- Seascape's final `pow(c,.8)*1.2` lift. It would push reflections brighter than the sky, so it was left out and the
  colours were chosen instead.
- Mirroring every big pond with its own target: too costly. Only the nearest one in view is mirrored.

## Known limits
- Two big ponds in view at once: the farther one shows the sky reflection, not the mirror.
- Streams and small ponds reflect only the sky. Lamps are reflected only in the mirrored pond (the halo sprites).
- No shoreline transparency or depth fade: the meshes are opaque and there is no depth texture.
- At night the low "sun" (gfx.js keeps it at 12 degrees or more) still leaves a faint moon glint.
- Flow direction on dead-flat lines (end-to-end drop under about 0.3 m) is whatever order the data has.

## Credits to add
- "Seascape" water shader by Alexander Alekseev (TDM), 2014, https://www.shadertoy.com/view/Ms2SD1, CC BY-NC-SA 3.0,
  adapted (via Sketchbook's WaterShader.js by Jan Bláha, MIT). The licence header is kept in `pipeline/water4.js`.
  Because of the NC/SA terms the game must stay non-commercial, and the adapted shader code is CC BY-NC-SA.
- The mirror camera math follows three.js `Reflector.js` (MIT, already credited with three.js).
