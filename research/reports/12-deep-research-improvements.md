# Deep research: sound, fighting, matching houses, overall (2026-11-25)

The research ran 5 search angles, fetched 19 sources and pulled 95 claims from them. 25 claims were checked by 3
independent reviewers each: 23 held up and 2 were rejected. Two extra searches filled gaps (house data, enemy AI). Each
finding below was then checked against what v75 already does. Several of the research's top suggestions turned out to be
**already done**, and the house data has a blind spot the research did not know about.

## What the game already has (so skip these suggestions)

- **Model compression is done.** All 103 embedded GLBs already use `EXT_meshopt_compression` with
  `KHR_mesh_quantization`, and textures are WebP. Running them through gltfpack (the research's top payload suggestion)
  would save almost nothing.
- **Voice clips are already WebM.** All 955 clips use a compressed web audio format, so re-encoding is not a big win.
- **Doppler is done.** `carsound.js` `csTraffic` already scales pitch by `343/(343+v_radial)`. Ignore §3 item 1.
- **Straight-skeleton roofs are done.** The base already builds irregular outlines from `t.skel` / `skelV` (hip roofs,
  per-face triangulation). Ignore §1 item 2, unless a check shows some irregular houses still lack `skel` data.
- **OpenStreetMap has almost no 3D tags for Raseiniai.** Of 8,332 buildings, 7,121 are just `building=yes`, there are
  **0** `roof:shape` tags and only 4 `building:levels` tags. Streets GL's tag-driven roofs (the research's main building
  suggestion) would produce nothing here. LiDAR stays the source of truth.

## 1. Houses that match the real town (the main problem)

**Why houses look random.** Facades are chosen from street-level looks plus random styles, because no data says what
each building *is*. Adding more random styles will not fix that. Each building needs to be classified into a real local
type.

1. **Classify every building into a local type using data already in the build** (my recommendation; not taken from a
   source). The inputs exist per building: footprint area and shape, LiDAR wall height and roof rise, roof type
   (`roofs.py`), orthophoto roof colour, the OSM `building=` value, the GRPK layer and distance from the centre. Map
   them to about 8 types that occur in Raseiniai, each with fixed facade, roof and window rules:
   - 5-storey Soviet silicate-brick block: about 15 m tall, long rectangle, flat roof.
   - 5- and 9-storey panel block: flat roof, a regular panel grid.
   - 1960s–80s brick or silicate house: 1–2 storeys, about 80–150 m², a hip or gable roof in asbestos slate (grey in
     the orthophoto).
   - Pre-war wooden house: small, low, gable roof, plank walls.
   - Post-2000 house: complex footprint, dark tile or metal roof.
   - Garage row, shed, farm outbuilding: `building=shed`, `garages` or `farm_auxiliary` (756 of these are tagged).
   - Shop or retail box.
   - Public building.

   Then fit each type's rules to the photo-matched streets, which act as labelled examples: the existing
   `kit/looks/*.json` and `streets/*.json`. This is one offline Python step that writes `sty` and window rules for every
   footprint, and it replaces randomness with something likely to be right.
2. **Straight-skeleton roofs for non-rectangular footprints.** `roofs.py` only fits roofs to *four-corner* buildings.
   L-shaped, T-shaped and irregular houses fall back to generic roofs, and those are what look most wrong. blender-osm's
   `bpypolyskel` reports correct hipped roofs on 99.99% of about 320k OSM roofs, and the F4 Map renderer also uses a
   straight skeleton. OSM2World's rectangle approximation is the thing to avoid. Port it into the offline step and use
   the LiDAR rise for the height. [OSM 3D renderer comparison](https://wiki.openstreetmap.org/wiki/3D_development/Comparison_of_3D_renderers%27_features), [OSArch thread](https://community.osarch.org/discussion/423)
3. **Construction year and wall material from Registrų centras: dropped** (2026-11-25, owner's decision). House types are
   built from the data already in the build: `research/housetypes`, `pipeline/housetypes.js`.
4. **Streets GL (MIT) as a code reference only.** Read `Tile3DExtrudedGeometryBuilder.ts` and the roof builders for
   extrusion and roof geometry. Do not adopt its renderer or rely on its tag path (there are no tags here).
   [strandedkitty/streets-gl](https://github.com/strandedkitty/streets-gl)
5. **No coverage found** for facade recognition from street photos (Mapillary or KartaView) or for Lithuanian 3D city
   data (CityGML LOD2). Mapillary coverage of Raseiniai is worth checking by hand before spending effort there.

## 2. Fighting

1. **Quaternius Universal Animation Library 2** (CC0, Jan 2026, GLB). It has 130+ clips, including 3- and 4-hit melee
   combos split into individual hits with their recoveries. That maps directly onto the existing jab/cross/kick frame
   data. Use the *root-motion-disabled* export. The game's characters already come from the first version of this
   library, so retargeting should be easy. Caveats: the free tier is about 60–70% of the clips, and it is unconfirmed
   whether the combo clips are in it. [UAL2](https://quaternius.com/packs/universalanimationlibrary2.html)
2. **Attack tokens for group fights** (a design pattern, no three.js library). The target holds a small pool of attack
   tokens (for example 2), and an enemy must take one before attacking. Requests are scored, and a much higher score can
   steal a token. This replaces "circle and wait for a window" with readable group fights and is about 30 lines on top of
   `fight2`.
   [Unreal devlog](https://pavankrao-qlp.github.io/portfolio/blog/unreal-rpg-devlog-part-1---state-tree-based-ai--unreal), [itch devlog](https://lghts.itch.io/iron-reclamation/devlog/1092177/making-combat-feel-good-fair-readable-and-responsive-ai), [battle circle AI](https://code.tutsplus.com/battle-circle-ai-let-your-player-feel-like-theyre-fighting-lots-of-enemies--gamedev-13535t)
3. **Ragdolls: no verified browser solution was found.** The closest is Knight's Waltz (three.js with the Rapier physics
   engine, GPL-3.0). It is useful to read, but copying its code would put the game under the GPL. A partial ragdoll
   needs a physics engine alongside the grid collision, which is a large step. Try cheaper hit reactions first:
   directional hit clips and bone offsets layered on top of the animation.
   [Knight's Waltz](https://discourse.threejs.org/t/knights-waltz-a-top-down-physics-sword-dueling-game-three-js-rapier-no-game-engine/93523)
4. **Pain and grunt sounds:** OpenGameArt "Hurt Sound Effects" (CC0) is six MP3s of 4–9 KB each, cheap to embed. It is
   probably a single voice, so vary pitch and playback rate per person, and source attack-effort sounds elsewhere.
   [OGA](https://opengameart.org/content/hurt-sound-effects)

## 3. Sound

1. **Fake doppler on passing cars** (cheapest audible win). Browsers removed the Web Audio velocity API, so three.js
   `PositionalAudio` produces no doppler. Each frame, take the car's speed towards or away from the listener and
   multiply `playbackRate` by about `c / (c - v_radial)` on top of the rpm pitch, with smoothing.
   [web.dev](https://web.dev/articles/webaudio-positional-audio)
2. **Better Lithuanian stress with the Piper voice `lt_LT-reginute1-medium`.** It skips espeak-ng, which misplaces
   Lithuanian stress in roughly half of words, and uses a 189k-word stress dictionary instead. It was trained on the
   CC BY 4.0 LIEPA corpus, so the game must credit it. Both Lithuanian Piper voices are single-speaker with no emotion
   control, so it does not replace edge-tts for variety. A/B test about 50 lines against edge-tts for stress errors
   before regenerating everything. [piper-voices](https://huggingface.co/rhasspy/piper-voices), [reginute1](https://huggingface.co/RobertasTa/lt_LT-reginute1-medium)
3. **Procedural engine sound: test it before adopting.** Antonio-R1/engine-sound-generator (MIT) runs a waveguide
   engine model in an AudioWorklet, with `rpm` as an AudioParam that `csEngine` could drive directly. It sets cylinder
   count and pipe lengths per car. It has not been updated since 2022 and is experimental, and v74 just shipped recorded
   engines. Try it on one car, with the worklet loaded through a Blob URL. DasEtwas/enginesound (MIT, Rust) uses the same
   model to render clean, licence-free loops offline for the current sample system.
   [engine-sound-generator](https://github.com/Antonio-R1/engine-sound-generator), [enginesound](https://github.com/DasEtwas/enginesound)
4. **Keep the sample set small.** Chrome Racer got a better result from 3 good files than from 5–6 crossfaded
   layers. [Racer case study](https://web.dev/case-studies/racer-sound)
5. **No verified coverage** for tyre squeal, footsteps per surface, town ambience, HRTF or reverb between buildings.
   The two reverb and panner claims were rejected because the article's API details are outdated, not because the
   techniques are wrong.

## 4. Overall and performance

1. **`@three.ez/batched-mesh-extensions`** (MIT, pre-1.0). It adds a BVH over a `BatchedMesh` for culling, plus
   index-only LODs from meshoptimizer `simplify`. Buildings are already merged into a few large geometries, so the gain
   is per-house culling and LOD rather than fewer draw calls. Medium priority, and it pairs naturally with the
   type-based rebuild in §1. [repo](https://github.com/agargaro/batched-mesh-extensions/)
2. **Payload.** Compression is done (see the top section). What is left: `asset_mh_*` is 10 MB for 37 townsfolk,
   because each carries its own mesh and texture. Sharing base bodies and varying them with textures or morphs is the
   largest remaining cut. 44 loose JPEG and PNG images could also become WebP.
3. **No verified coverage** for traffic or pedestrian AI, stylised post-processing, ecctrl or Bruno Simon's folio.

## Suggested order

1. Building type classifier + straight-skeleton roofs (fixes the "random houses" complaint directly)
2. Attack tokens + UAL2 combo clips (fighting)
3. Doppler + hurt sounds + reginute1 A/B test (sound)
4. Batched-mesh LOD and townsfolk asset sharing (performance)

## Open questions

- Are the UAL2 combo clips in the free tier, and do they retarget cleanly onto the `mhchars` rigs?
- Does a physics-based partial ragdoll cost too much next to the custom grid collision?
