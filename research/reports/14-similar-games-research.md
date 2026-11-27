# Similar games: what to copy for engagement and looks (2026-11-25)

The research ran 5 search angles and fetched 21 sources. 25 claims were checked by 3 reviewers each: 23 held up and 2
were rejected. Each finding was then checked against the code (v79). Like the last round, a few of its suggestions are
**already in the game**. None of the sources gives retention or player numbers. Each item below shows only that a
respected game chose to do it, not that it measurably keeps players.

## Closest games

| Game | Why it is close | What it shows |
|---|---|---|
| **Helsinki Online** (solo developer, Steam Feb 2027) | A 1:1 real city. The developer says every tree, bench, bin and path is where it really is | Locals come for recognising their own streets. [Kill Screen](https://www.killscreen.com/every-bench-in-helsinki-online-sits-where-it-really-is/) |
| **My Summer Car** | Rural Finland in 1995, period cars under invented names, local odd jobs | Odd jobs for neighbours (firewood, septic tank, a drunk neighbour home) carry the game. Teimo's shop was "inspired by" a real village shop. [Wikipedia](https://en.wikipedia.org/wiki/My_Summer_Car) |
| **A Short Hike** | A small open world built for exploring | Landmarks and some collectibles pull players off the main path, dig spots are hinted only by scenery, and parkour races reuse movement that was already built. [Game Developer](https://www.gamedeveloper.com/disciplines/road-to-the-igf-adam-robinson-yu-s-i-a-short-hike-i-), [PS Blog](https://blog.playstation.com/?p=351732) |
| **The Simpsons: Hit & Run** | A small GTA-like | The lead designer names exploration as the key idea taken from GTA 3, and says "do the physics first", with the car fun on an empty flat surface. [GamesRadar](https://www.gamesradar.com/20-years-on-the-simpsons-hit-and-run-designer-reflects-on-the-enduring-legacy-of-the-beloved-gta-for-kids) |
| **Bruno Simon folio 2025** | A three.js browser driving world | Achievements (easy, hard, cryptic) unlock car skins and show total completion time, and a race has a daily top 10. [Case study](https://www.awwwards.com/brunos-portfolio-case-study.html) |
| **Slow Roads** | A three.js browser driving game | Expensive setup waits behind a splash-screen button, and low FPS triggers a settings hint and a hardware-acceleration warning. [web.dev](https://web.dev/case-studies/slow-roads) |
| **Forza Horizon 4** (Edinburgh) | A dense real city at night | Layered window shader: an atlas of fake interiors, a night-light texture, and its own lights-on time for each building. [Game Developer](https://www.gamedeveloper.com/design/game-tech-deep-dive-a-window-into-playground-games-latest-shader-development) |

## Already in the game, so skip these suggestions

- **Save.** `more.js` saves cash, best streak, found landmarks and the best time per race to `localStorage` every 5 s.
  Save is not missing, but it is thin: there is no position, car, story progress or achievements.
- **Collectibles.** There are 20 landmark tokens (`more.js:136-142`, +€75 each, +€1,000 for all of them). They sit next
  to landmarks, which players find anyway, so they do not pull anyone into streets they have not seen.
- **Best race times.** These are saved and pay out on a new record. A ghost car and a "your best" display are what's
  missing.
- **Bruno Simon's grass.** `world2.js` `buildGrass` already uses one triangle per blade in a patch that follows the camera.
- **Tone mapping.** It is wired in (`gfx.js:2-3`) but off by default (`tone:false`). Turning it on means retuning the
  palette, not writing new code.
- **Speed FOV.** This is in `feel.js:17`. Look-ahead and lean were removed on purpose because they were dizzying, so do
  not bring them back.
- **Night windows.** `facades.js:117` lights every window-coloured pixel at the same moment with the same colour. The
  missing parts are on/off times per building and per window, plus some colour variety.

## A. More engaging (ranked)

1. **Achievements list + completion % + total time, with car colours or skins as rewards.** *About a day, high impact.*
   This extends the existing `save`. Mix easy, hard and cryptic goals (Bruno Simon). Local goals work well here: ride
   the whole bus route, visit every church, win a fight on Vytauto Didžiojo g., drive across the town at night without
   police, find the 20 tokens.
2. **Move collectibles to streets players skip, and add hidden spots hinted only by scenery.** *1-3 days, high impact.*
   For example a crack in a garage-row wall or a dog that always sits in one yard (A Short Hike). Build heat-map
   placement from roads with no mission or landmark within N metres.
3. **Odd jobs from local life that reuse deliveries, taxi and combat.** *Hours each, medium impact.* In the My Summer
   Car style: deliver firewood, bring a drunk neighbour home from the club, return a stray husky to its yard, take
   granny to the bus station before the bus leaves. A Short Hike's lesson: new activities should reuse systems already
   built.
4. **Ghost car and "best" line on the existing races.** *Hours, medium impact.* Record the position every 0.1 s into
   `save.races` and replay it with a translucent copy of the car. A shared daily top 10 needs a backend, so skip it.
5. **A camera and assist pass, not a handling rewrite.** *About a day, medium-high impact.* Criterion's GDC 2018 point
   is that feel comes from the camera and handling assists on top of the physics. Check that the car is fun on an empty
   flat road first (Hit & Run). Only the talk abstracts were verified, so the research gives no exact formulas.
6. **Splash "Play" button that delays heavy setup, plus a local low-FPS hint pointing to reduced mode.** *Hours, medium
   impact on first impressions* (Slow Roads). A 50 MB file means the download itself remains the main wait.

## B. Better looking (ranked)

1. **Night windows that live.** *Hours to a day, high impact at night.* Hash per building and per window: on/off times
   (some lit at dusk, most off after midnight, a few all night), 3-4 warm and cool tints, and an occasional TV blue
   flicker. This all fits in the existing `fdMat` `onBeforeCompile`.
2. **Fake interiors on shop fronts and ground-floor windows.** *Several days, medium-high impact up close.* An interior
   atlas of about 8 rooms whose UVs shift with the view angle, fading to flat at distance (Forza Horizon 4). Start with
   the landmark shops, not all 8,321 buildings.
3. **Real-position benches, bins and trees.** *Several days, medium impact, strongest for locals* (Helsinki Online).
   `props2` already places models from street files. The missing part is pulling more of them from OSM and the
   orthophoto.
4. **Tone mapping on (AgX or ACES) + retuned palette.** *A day, unknown impact.* The flag already exists. No claim on
   tone mapping, bloom or colour grading survived verification, so A/B it with `views.mjs`/`imgdiff.mjs` and measure
   frame cost with `fps.mjs`.
5. **Optional low-resolution pixel mode with a size slider.** *Hours, a matter of taste* (A Short Hike). It also lightens
   the phone mode. A Short Hike added the slider because some players disliked the look.

## Legal

- **Car badges and model names.** `cars4/fleet.json` uses real names (Audi 80, BMW E34, Peugeot 406...). In Ferrari v
  Take-Two (France, GTA 4) the claim over the body shape failed, but €100,000 was awarded at first instance over a
  Ferrari-like emblem, lettering and naming. The risk sits in badges and names: remove the emblems from the textures and
  show invented names, as My Summer Car does (Satsuma, Corris Rivett). It is a non-commercial game, so the risk is low,
  but not zero. [IBA](https://www.ibanet.org/ip-july-2021-3d-object-video-games-ip)
- No claim addressed real shop brands (Maxima, Lidl, Baltic Petroleum) or real people. That gap remains open.

## Not covered (no claim survived)

Bloom, colour grading, fog, water, many night lamps, wet roads, post-Soviet art direction, police-chase design, radio
and music licensing, GPS route line, photo mode, onboarding, and how real-town games spread among locals. Two claims
were rejected 0-3: "only 52% of Slow Roads players exceed 55 FPS" and "A Short Hike found NPC chatting hurt pacing".

## Suggested order

1. Achievements + completion tracker (A1): it builds on the existing save and every later reward hangs on it.
2. Night windows (B1): cheapest big visual win, all in one shader.
3. Collectibles in skipped streets + 2-3 local odd jobs (A2, A3).
4. Ghost races (A4), then the tone-mapping A/B (B4).

---

# Part 2: the repos, read in full (2026-11-25)

Six MIT repos were cloned to `research/repositories/similar/` (not tracked in git). Each one's `SOURCE.md` gives the URL,
the commit and the licence. Nothing has been copied into `pipeline/` yet. If code is copied, keep the MIT notice
in `add_credits` and update that repo's `SOURCE.md`.

| Repo | What it is | Licence notes |
|---|---|---|
| `folio-2025` | Bruno Simon 2025, three.js **WebGPU/TSL** + Rapier | Every shader is TSL, so ideas have to be rewritten in GLSL, not pasted |
| `folio-2019` | Bruno Simon 2019, three.js WebGL + cannon | gsap uses its own licence; the sound files' origin is unstated, so do not copy them |
| `Sketchbook` | swift502, three.js WebGL + cannon GTA-like sandbox | The water is TDM's "Seascape" (identified from the code; the header was stripped), normally CC BY-NC-SA 3.0 |
| `slop-newyork` | mrdoob, Manhattan, WebGPU/TSL | No art assets in the repo |
| `slop-helsinki` | Port of the above to Helsinki | Do not reuse its Helsinki logo SVGs |
| `Helsinki-rides` | Matti Tynkä, three.js + Rapier GTA-like | Code is MIT. Assets are mixed: the Mi-17, Snow/Rain characters, Cathedral and Alexander II models are **not** reusable |

## How Helsinki Online built its map

- **Who and what.** Pietari Niinimäki, solo, 23, about two years of work. It is a **three.js + WebGPU browser game**, the
  same kind of thing as this one. Its own site credits three.js, HBAO and klatt-syn.
  [credits](https://helsinkionlinegame.com/credits/)
- **Data sources**, from its attribution page ([attribution](https://helsinkionlinegame.com/attribution)):
  - City of Helsinki: the 2021 laser scan, the street and green-area register (YLRE), the tree register, the
    buildings and building register, water areas, parking areas, and the **3D city model**. All CC BY 4.0, "processed
    into game terrain, meshes and textures".
  - HSY: land cover and bare rock, used for ground materials.
  - OpenStreetMap: road, walking, tram and rail networks.
  - HSL: transit timetables (GTFS), so buses and trams run real routes.
  - DVV: name lists for random characters.
- **AI use.** It found trees in aerial images, cleaned the photogrammetry textures on some buildings, generated some
  tree billboard textures, and removed shadows and distortion from aerial photos. Landmarks and bridges are modelled by
  hand or bought. [ai](https://helsinkionlinegame.com/ai/)
- **Size and price.** The first visit downloads about 130 MB, so it streams in tiles. The centre is free; the whole
  city costs €9.99. Steam is planned for 2027.
- **Not published:** the conversion pipeline itself. "How I created my entire city as a game"
  (https://www.youtube.com/watch?v=kZOW9hWmV_w) probably explains it, but there was no transcript. *Inference:*
  buildings come straight from the city's photo-textured 3D model. His earlier Minecraft Helsinki conversion turned
  that mesh into voxels automatically, in 250 m tiles.
- **What carries over.** Lithuania has no photo-textured city mesh and no tree or furniture registers for Raseiniai,
  so footprints + LiDAR + photo-matching remains the right approach. What does transfer:
  - LiDAR + orthophoto trees already stand in for the tree register.
  - A land-cover raster for ground materials.
  - GTFS for the bus.
  - Mapillary detected benches, bins and signs, if Raseiniai has street-level coverage (not checked).
- slop-helsinki and Helsinki-rides show a lighter alternative: the city's 3D Tiles streamed at runtime, or baked into
  304 streamed cells. Neither fits a fully resident 4.7 km town.

## Sketchbook against Raseiniai, measured on this Mac

Both games ran at a steady 60 fps (vsync), with the slowest 5% of frames at 16.7–16.8 ms, including Raseiniai while
driving at 102 km/h. Sketchbook's world is one hand-built island of about 700 meshes with no traffic or crowds.
Screenshots:
`/private/tmp/claude-501/-Users-tomasjankauskas/81b3e3bf-e8a8-4de3-a70b-1aa557ee2bcc/scratchpad/cmp/compare.png`.

Why it looks better, in order of how much it shows:
1. Every surface has a tiled photo texture with grime on it. In Raseiniai the walls have textures (`tex`), but road,
   pavement and grass are flat colours.
2. Raseiniai's tree crowns are faceted low-poly blobs.
3. Sketchbook uses ACES tone mapping with sRGB output. Raseiniai's `GFX.tone` is off because the palette was authored
   without it. Switching it on (`__GFX={tone:'aces',exposure:.8}`) already gives the softer light, but washes the
   colours out, so it needs a palette retune.
4. Three cascaded shadow maps (CSM, 2048 each, far 250 m) against one 2048 map at ±95 m here.
5. FXAA.

Raseiniai is already ahead on car handling, body sway, engine sound and the chase camera. Sketchbook's camera is a
plain mouse orbit with no spring smoothing.

## What to take, by area

### Fixes found while reading (do first)
- **Maxima material shader collision (confirmed in code).** In `mxrBuild`, `atlas_glow` and `atlas_sign` share one
  `onBeforeCompile` source that differs only in the captured `e`. three.js keys programs on that source, so both
  materials compile to the same program and one shows the other's emissive. Fix: `m.customProgramCacheKey=()=>e`.
  Check the other landmark loaders that use the same `mk` pattern.
- **No shader warm-up.** There are 0 calls to `compileAsync`, `initTexture` or `renderer.compile`. The first rain,
  night, police car, race ring and every streamed GLB compile on their first visible frame, which shows up as a hitch.
  Fix, about half a day:
  - Behind `#loader`, set `ENV.night`/`snow`/`wet` to 1 and make the hidden pools visible.
  - Run `await renderer.compileAsync(scene,camera)`, then render one frame with culling off.
  - Do the same for each GLB in `assets.js`, and again after each `perfLevel` change that toggles shadows or AO.
  - Sources: Helsinki-rides `render/warmup.ts`, folio-2025 `PreRenderer.js`.
- **Stutter test for `fps.mjs`** (Helsinki-rides `tools/verify/verify-startup-smoothness.ts`). Wrap `linkProgram` and
  long tasks, and fail on any frame over 50 ms after Play. It names every program linked late.

### Looks
| # | What | From | Effort |
|---|---|---|---|
| 1 | Tone mapping on + palette retune (saturation up), checked with `views.mjs`/`imgdiff.mjs` | Sketchbook | 1 day |
| 2 | Tiled CC0 asphalt, pavement and grass textures with cracks, patches and grime (Poly Haven/ambientCG, as `tex` already does for walls) | Sketchbook | 1 day |
| 3 | Night windows: lit share follows the hour (now a fixed `step(.42,hh)`, 58% lit all night) and lights switch on one by one through dusk (`step(hash, uNight*1.3-.15)`) | slop `uInteriorGlow`, folio `RainLines.js:206` | 15 min – 2 h |
| 4 | Bloom at night (`UnrealBloomPass`, threshold 1, strength .25) with lamp, window and headlight emissive raised to 1.5–3. Earlier bloom failed on a multisampled target and an unchanged palette, so it needs both fixed | folio `Rendering.js:81` | 2–4 h |
| 5 | Leaf-card crowns for trees within about 60 m (80 alpha-tested quads, normals blended 85% toward a sphere, two-tone N·L, wind rotating the UVs), with the current blobs kept as LOD; plus light shining through leaves (3 lines in `RE_Direct_Lambert`) | folio `Foliage.js`, slop `tsl-materials.js:1436` | 1–2 days |
| 6 | Fog coloured from the sky in the view direction, height falloff, sun glow (Henyey–Greenstein). One global `fog_fragment` override covers every Lambert/Phong material | slop `lighting.js:315`, folio `Fog.js` | half a day |
| 7 | Snow that builds up and melts (`ENV.cover` integrates snowfall, melts with `weather.temp`) with tyre ruts; ponds freezing from the shore below 0 °C, drivable with ice grip about .1; rain rings and shore ripples | folio `Snow.js`, `WaterSurface.js` | 1–1.5 days |
| 8 | Fake interiors behind windows: a ray-box room per 3.2 × 3 m tile using the derivatives `WIN_GLSL` already computes; shop interiors with shelves and a counter; fades to the mean colour at distance | slop `tsl-materials.js:308-712` | 1 day |
| 9 | Shop signs from OSM `shop`/`amenity` nodes: one canvas atlas, one mesh, one draw call; plain-colour wordmarks for Maxima, IKI, Norfa, Rimi, Lidl and other chains, never logos; font must cover ąčęėįšųūž | slop-helsinki `shop-signs.js` | half a day |
| 10 | Blank party walls between attached buildings (sample 3 points 1 m outside each wall; if all land inside a neighbour, no windows below its height) | slop `building-footprints.js:5` | 2–3 h |
| 11 | Colour grade per time of day (contrast around 0.18 grey, saturation, cool shadows and warm highlights, 12% vignette) as one ShaderPass in the existing composer | slop `post-processing.js` | 2–3 h |
| 12 | Blob shadows under cars that have no shadow-map shadow (phones, and beyond ±95 m) | folio-2019 `Shadows.js` | half a day |
| 13 | Road dashes as continuous strips, box-filtered, widened under 1.5 px to stop flicker | slop `road-paint.js` | half a day |

### Feel and engagement
| # | What | From | Effort |
|---|---|---|---|
| 1 | Police that need to see you: witness reports arrive 3–6 s late with the incident's place and heading; stars decay only while unseen; sight is 90 m in a car and 70 m on foot; a search drives along the last heading; a "last seen" circle on the minimap | Helsinki-rides `wanted.ts`, `police.ts` | 1–1.5 days |
| 2 | Achievements: `[group,title,desc,total,unique]` tuples, only group progress saved (so retuning needs no save migration), paints unlocking evenly across the total, a completion timer | folio `Achievements.js`, `data/achievements.js` | about 4 h + 1 line per trigger |
| 3 | Walking with springs: speed reaches 90% in 0.38 s; sprint surges with 29% overshoot; turning takes 0.35 s; lean `≈ -0.01·yawRate·speed` | Sketchbook `Character.ts:521-588` | 2–4 h |
| 4 | Traffic on the Intelligent Driver Model (`{a:2,b:3,T:1.2,s0:2}`, bus `{1.1,2.5,1.5}`); `blockedAhead` returns gap and speed instead of yes or no | slop `traffic.js:860` | 3–4 h |
| 5 | Gamepad plus an analog phone stick, phone layouts that change between foot and car, low graphics by default on weak GPUs | folio `Gamepad.js`, Helsinki-rides `touch-controls.ts`, slop `gamepad-controls.js` | 1 day |
| 6 | Ambient sound: birds by day (one of 6 clips every 0.5–5.5 s, never the same twice), an owl at night, a rooster at dawn, crickets fading in over 15 s | folio `Audio.js:257` | about 2 h + clips |
| 7 | Getting into a car as a sequence: walk to the driver point, sit clip, 0.6 s slide; holding E brakes to a stop and gets out | Sketchbook `VehicleEntryInstance.ts`, `EnteringVehicle.ts` | 1–2 days |
| 8 | Daily race seeded from the date with no server (`raceRoute(start,rnd)` already takes an `rnd`); split times shown as ±s at each checkpoint; R returns you to the last checkpoint | folio `CircuitArea.js` | 2–3 h |
| 9 | Toast queue with de-duplication (today a new toast erases the last one), a 0.25 s fade on respawn, confetti on records | folio `Notifications.js`, `Confetti.js` | 2 h |
| 10 | Tyre trails in a 256² world-wrapped texture instead of the 48-uniform loop per grass vertex (about 8.6 M evaluations a frame); snow ruts reuse it | folio `Tracks.js` | 1–2 h |
| 11 | Shorter gear-change torque cut (×0.3 while `drv.shiftT>0`, the body nod comes free) | Sketchbook `Car.ts:97` | 1 h |
| 12 | Crowd hotspots (square, Maxima, bus station, school gates at 8:00) | slop `pedestrian-system.js` | 1 h |
| 13 | `rasData` through the existing `agz` deflate path: 2.56 MB → about 1.06 MB | slop `build-osm.mjs` (idea) | 1 h |

## Suggested order (replaces part 1's)
1. Maxima shader-key fix and shader warm-up, with a stutter test. Fixes hitches and a real bug; about half a day.
2. Tone mapping + palette retune, tiled ground textures, night windows that follow the hour. The biggest visual change
   for the effort; 2–3 days.
3. Police that need to see you, walking springs, achievements. The biggest feel and engagement change; 2–3 days.
4. Leaf-card trees, sky-coloured fog, bloom.
5. Snow cover and frozen ponds, shop signs, interiors, gamepad and phone stick.
