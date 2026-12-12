# Raseiniai Streets: how it is built (as of v75, 2026-11-25; v77 adds fightvox, policehit, housetypes, dialog and more)

An open-world driving/walking game set in the real town of Raseiniai, Lithuania. It runs in the browser as **one
self-contained 32 MB HTML file** (`index.html`) on three.js 0.187. It has no npm, no bundler and no asset server. The
only network use is loading three.js and two small libraries from jsdelivr.

Two earlier docs are now out of date: `research/reports/01-architecture.md` describes v38 and the README says v46 is the
latest build. This file supersedes both.

---

## 1. The big idea: a frozen base plus ordered patches

```
work/build/v37.html  (frozen hand-built base, 2.8 MB)
        │
        ▼  pipeline/build.sh
for step in importmap cars solid talk fight ... gvpoker:   (~75 steps, order matters)
    python3 pipeline/add_<step>.py out.html               (edits the file in place)
        │
        ▼
work/build/vNN.html  ──►  copied to index.html when a version ships
```

- **`v37.html` is never edited.** It holds the original game (v1–v36 were built by an earlier script series:
  `add_town`, `add_more`, `add_extra`, `add_story`, `add_play`, `add_world2`, and so on), frozen on 2026-11-09.
- **Each feature is one splice script, `pipeline/add_X.py`.** It usually pulls in a sibling `X.js` (or `X/*.js`, or
  data from `X/*.json`) and inserts it with `rep(old, new)` guarded by `assert h.count(old) == 1`. When an anchor
  string drifts or appears twice, the build fails loudly instead of patching the wrong place.
- **The build is deterministic.** Two runs produce byte-identical files, and a run takes a few seconds.
- **Versions are cut by hand.** Shipped builds are kept as `work/build/vNN.html` (git-tracked through `.gitignore`
  exceptions), and the commit message records `index.html = vNN`.

### Feature layering: wrapping by renaming

Later steps rarely rewrite earlier code. They rename the original function with a `0` suffix and wrap it:

```js
function driveCar(c,dt){ const sp0=c.speed; driveCar0(c,dt); /* sprung body, brake lights, damage sag... */ }
function updateAnimals(dt){ if(!AG){updateAnimals_0(dt);return;} ... updateAnimals_0(dt); /* GLB rigs */ }
```

The shipped script contains several of these chains: `driveCar0→driveCar`, `walk0→walk`, `punch0/fightStep0/updateFight0`
→ fight2, `makeCarMesh0/addParkedCars0/addParkedCars1` → cars2/parked2, `poseAnimals_0/updateAnimals_0` → animals2, and
`charAnim0` → charAnim. Every system keeps its oldest behaviour as the bottom layer. The cost is that the real code path is
spread across several files, so the order in `build.sh` is the only way to tell which layer wins.

`pipeline/WRAPS.md` is the map of those layers: every function that a later step wraps, replaces, renames or patches, with the
files involved in `build.sh` order. It is generated (`python3 pipeline/wrapmap.py > pipeline/WRAPS.md`); rebuild it after adding
or reordering a step, and read a function's row before changing it.

---

## 2. Repository layout

| Path | What it is |
|---|---|
| `index.html` | The playable game, the same file as the latest `work/build/vNN.html` |
| `work/build/v37.html` | Frozen base that every build starts from |
| `pipeline/build.sh` | The whole build: one loop over the ordered step list |
| `pipeline/add_*.py` (~95) | Splice scripts, one per feature, fix or landmark |
| `pipeline/*.js` (~70) | The JS each splice inserts (gameplay, rendering, AI) |
| `pipeline/cars/`, `cars3/`, `cars4/` | Car models: lofted tables (`CAR_MODELS.x={...}`) and later GLB fleets |
| `pipeline/animals/*.js` | One behaviour file per species (`<species>_behave`, `_place`, ...) |
| `pipeline/streets/*.json` | Per-street looks, props, signs and Lithuanian dialogue lines. Validated by `add_streets.py` |
| `pipeline/kit/`, `lm*/`, `house5a/`, `maxima/`, `gvhouse/` | Per-building descriptions and landmark models |
| `pipeline/geo/`, `lidar.py`, `roofs.py`, `audit_heights.py` | Offline geodata processing: LiDAR, GRPK, orthophoto, roads, trees |
| `pipeline/voice.py`, `extract_assets.py` | TTS clip generation, and restoring GLBs from a shipped build |
| `work/test_*.mjs` (~85) | Playwright assertion suites, one per step |
| `work/fps.mjs`, `views.mjs`, `imgdiff.mjs`, `photomatch.mjs` | Performance, fixed reference views, image diffs, photo matching |
| `research/` | Reports per step (`research/reports/<step>.md`), licence report, asset catalogue, prototypes |
| `refs/` | Reference photos for cars, landmarks and streets |

---

## 3. What is inside `index.html`

The page is a set of `<script>` blocks. Exactly one of them is code.

| Block | Size | Contents |
|---|---|---|
| `<script type="importmap">` | – | `three`, `three/addons/`, `bvh.js`, `@three.ez/instanced-mesh` (all jsdelivr, pinned versions) |
| `<script type="module">` | 1.66 MB, ~10.5k lines | The whole game inside one `(function(){"use strict"; ...})()` closure, ~580 named functions |
| `rasData` (JSON) | 2.6 MB | The world: OSM ways (`w`), tag table (`t`), LiDAR DEM (`dem`), ground heights (`gh`), LiDAR building heights, roofs and polygons (`lh`/`lr`/`lp`), trees, sky data |
| `rasVoice` (JSON) | 5.1 MB | About 900 TTS dialogue clips |
| `rasCarSnd`, `rasAnim` (JSON) | 0.3 MB | Recorded engine samples, extra animation data |
| `asset_mh_*`, `asset_ubc_*` | 11 MB | 37 townsperson character GLBs plus the phone; the player's four Quaternius looks (L cycles them) |
| `asset_cars4_*`, `agz_cars4_*` | 5 MB | GLB car fleet: body, texture, paint mask, and deflated extras |
| `asset_props2_*` | 1.4 MB | Street furniture: shelters, bins, lamps, signs, playgrounds, fences |
| `asset_lm*`, `asset_house5a`, `asset_maxima`, ... | ~2.4 MB | Hand-modelled landmarks: churches, station, municipality, shops, police, sports hall |
| `asset_char_*`, `agz_clothes_*`, `agz_kick_clips` | 1 MB | Rigged base bodies, 24 animation clips, modular outfits |
| `agz_<animal>` | 0.4 MB | Cat, deer, fox, husky, shiba GLBs (deflate compressed) |
| `groundIn` / `groundOut`, `tex_atlas` | 1.7 MB | Ground texture maps (webp) and the facade/material atlas |

**Asset loading.** Binary assets are base64 text inside `application/octet-stream` script tags. `ASSETS` (from
`pipeline/assets.js`) decodes `asset_<name>` into an ArrayBuffer and hands it to a lazily imported `GLTFLoader` with
`MeshoptDecoder` and `SkeletonUtils`. Blocks named `agz_*` are also deflated: `agUnpack` decompresses them with the
browser's `DecompressionStream` and re-registers them as `asset_*` tags. This is how a "no asset folder" game ships GLBs.

---

## 4. Runtime architecture

### Boot
1. The module imports three.js and sets `ColorManagement.enabled=false`. The palette was tuned in linear space with no
   tone mapping.
2. It builds the renderer, scene, sun (`DirectionalLight`), `HemisphereLight` and fog. A loading screen covers this.
3. `startWorld(ways, meta)` → `buildWorld()` parses `rasData`, or a user-dropped `.osm` file (`readFile` → `parseOSM`),
   and builds everything static. The game also accepts any OSM export and falls back to a made-up "Test town" grid.
4. Assets that need async decoding (characters, animals, cars4) stream in after the world is up.

### `buildWorld`: real geography to meshes
- **Projection.** An equirectangular projection centred on the building bounding box, in metres. `CENTRE` is
  Žemaičio aikštė.
- **Terrain.** A LiDAR / Copernicus DEM grid, sampled everywhere through `GY(x,z)`.
- **Buildings.** 6,675 OSM footprints are extruded to LiDAR-measured heights. Roof shapes (flat, gable, hip) come from
  LiDAR point clouds (`roofs.py`) and roof colours from the 2024 orthophoto. Everything merges into a few large
  BufferGeometries.
- **Facades.** `MeshLambertMaterial` patched with `onBeforeCompile` (`facadeShader`). It samples a style atlas through a
  per-vertex `sty` attribute, with night window glow and snow driven by `ENV` uniforms. Detail is added in layers:
  `facades2` (two-tone walls, per-face windows, balconies, chimneys, dormers), `kit` (doors, windows, porches,
  extensions and wings described per house in JSON), and `tex` (texture-array walls).
- **Roads.** About 8,300 ways become roads, paths, green areas and water ribbons. `roads2` classifies surfaces
  (asphalt, gravel, cobbles) and those surfaces drive grip.
- **Landmarks.** Hand-built GLBs replace their OSM footprints. Each one has its own step (`lmchurch`, `lmstation`, ...)
  that hides the generic building and places the model on an oriented bounding box.
- **Spatial indexes.** Hash grids: 16 m road segments, 32 m buildings, 8 m props, wall segments, 30 m street names.
  Collision, AI and the HUD all query these grids. There is no physics engine.

### Main loop (`frame`)
```
requestAnimationFrame → dt = min(50 ms, elapsed)
  player:  driveCar(player.car) | walk()
  world:   updateTraffic, updateMission, updateStreet, updatePolice, updatePeople,
           updateSmoke, updateMore, updateExtra       (each a wrapper chain, see §1)
  env:     updateEnv (time of day, weather, lamps), updateGrass
  audio:   updateAudio
  camera:  chase cam with exponential smoothing, shake, camFeel
  HUD:     speed, minimap at 30 Hz (drawMini)
  perfTick (LOD, culling, adaptive near/far), gfxRender (sky, sun path, GTAO, render)
```
Everything runs in one thread on plain objects. State lives in module-level variables: `world`, `player`, `peds[]`,
`world.cars`, `cops`, `bus`, `weather`, `tod`. There is no ECS, scene manager or event bus. Systems call each other
directly.

### Subsystems

| System | Main pieces | Notes |
|---|---|---|
| **Driving** | `driveCar0` (arcade model, `SURF` grip table, handbrake drift, damage pulls the steering), `driveCar` (sprung body layer, brake lights, damage sag), `drive3` (per-model performance curves, speed bumps), `syncCar` (4-point terrain pitch and roll) | Collision against grids of props, walls and building polygons. Poles and signs can be knocked down |
| **Vehicles** | `buildCar(M,lot)` lofts procedural bodies from `cars/*.js` tables. `cars4` swaps in a GLB fleet of about 25 period-correct cars (Audi 80, Passat B3, E34/E46/E90, W124/W210, Punto, 406, Kamaz, buses...) with paint masks | Parked cars are drawn with `InstancedMesh2` and can be taken (`takepark`) |
| **Traffic / police** | `updateTraffic` (pure-pursuit steering on the road graph, drift counter-steer), `buildSignals`/`updateSignals`, `updateBus` on a fixed route, `updatePolice` (wanted level, `driveCop`, ramming, roadblocks) | |
| **People** | `peds[]` records with a `mode` (walk/idle/sit/talk/flee/cower/watch/fight/down...). `updatePeople` → `stepPed`/`pedAct`/`perceive` | **Seam:** behaviour only calls `poseAt`/`hidePed`/`dress`. The renderer behind them changed from instanced boxes to rigged Quaternius mannequins (`chars`) and then to 37 MakeHuman-style townsfolk (`mhchars`) without touching behaviour |
| **Dialogue / voice** | `TALKS`, `pickTalk`, speech bubbles, about 900 TTS clips, per-street flavour lines from `streets/*.json`, `react` (passers-by comment on what you do) | Written in Lithuanian |
| **Combat** | `fight` (v1 hit arc), wrapped by `fight2` (frame-data jab/cross/kick, block, dodge, knockback, hitstop, AI that circles and waits for an opening), `kick` (retargeted CC0 clip), `jump` | Witnesses add heat and call the police |
| **Animals** | 11 species with day/night schedules in `animals/*.js`, drawn on a shared instanced rig. `animals2` upgrades five of them to GLB plus `AnimationMixer` | |
| **Missions** | deliveries, taxi fares, races (`raceRoute`), story (`story.js`), friend errands, poker and the club (`gvpoker`, `club`) | |
| **Environment** | `tod` (one game hour = 40 s), `updateEnv` (sky, sun, lamps, window glow), weather rules (rain, snow), `water3` (lake and river with depth, splashes, sinking cars), ground texture maps | |
| **Graphics** | `WebGLRenderer`, PCFSoft shadows, GTAO, `Sky.js`, a sun-path cap of 44° | No PBR. Lambert and Phong materials keep the stylised low-poly look |
| **Audio** | Web Audio synthesis (`burst`, `tone`), recorded engine samples with gear simulation (`carsound`: `csEngine`, `csGear`), recorded animal calls | |
| **Performance** | `perfTick` (3-level tree LOD, hides cars past 400 m, shadow distance), `perf2` (`perfLevel`/`perfAuto` quality tiers), `slim` | Phones get model cars and an adaptive pixel ratio |

---

## 5. Data pipeline (offline, Python)

Real-world sources become `rasData` and per-step JSON before any build runs:

```
OpenStreetMap ─────────────► ways, tags, building footprints
geoportal.lt LiDAR (.laz) ─► lidar.py:  building heights, ground grid      (laspy, pyproj, rasterio, scipy)
                           ► roofs.py:  roof type, ridge direction, chimneys
                           ► audit_heights.py: checks heights against LiDAR
ORT10LT orthophoto 2024 ──► roof colours, ground_map.py → groundIn/groundOut webp
GRPK (LKS-94) ────────────► geo/fetch_grpk.py, bld2_build.py: extra buildings
                           ► roads2_classify.py: road surfaces
                           ► trees2_map.py: tree positions
Street photos (refs/) ────► hand-written streets/*.json, kit/looks/*.json: facade "photo-match" per building
```

Coordinates pass between WGS84 and LKS-94 (EPSG:3346) through `pyproj`. These scripts are run manually and rarely. Their
outputs are committed, so `build.sh` never needs the raw data.

---

## 6. Testing

- **One Playwright suite per step** (`work/test_<step>.mjs`). It loads Playwright from `career-ops`' `node_modules`.
- **The hook pattern.** Each suite injects a `window.__t = {get world(){...}, driveCar, ...}` API right before the
  unique anchor `function drawMini(){`. That anchor is inside the closure, so tests can reach private state and
  monkey-patch functions (`stub()` swaps out collision, water and so on). The suite writes `_<step>.html` next to itself,
  runs a set of `check(name, fn)` assertions in the page and prints JSON plus PASS or a list of failures.
- **Two GPU modes.** Most suites run headless Chrome on Metal (`--use-angle=metal`). Older ones use SwiftShader, which
  manages about 1.3 fps.
- **Visual and performance tools.** `fps.mjs` (real-GPU fps and load time), `views.mjs` and `imgdiff.mjs` (7 fixed
  camera views, diffed against earlier builds), `photomatch.mjs` (compares rendered buildings with reference photos).
- `pipeline/extract_assets.py` restores the licence-restricted GLBs from a shipped build, after which `build.sh`
  reproduces that build byte for byte. This doubles as a reproducibility check.

---

## 7. How it was developed

- **v1–v36 (Nov 2–8).** A single hand-grown HTML file built by early `add_*` scripts. The basics: town, driving,
  traffic, police, missions, pedestrians, dialogue.
- **v37 frozen and git init (Nov 9).** The build.sh-plus-splices pipeline begins. An orchestrating agent session wrote
  the strategic review, the architecture notes and an agent board (`research/reports/00`–`05`), then ran waves of
  parallel subagents. Each agent owned one step, meaning its own `add_X.py`, `X.js`, test and report. Ownership was per
  file instead of per branch: every agent built into its own scratch directory and merged only through `build.sh` order.
- **Waves.** Wave 1 added the asset pipeline, characters behind the seam, graphics and water, facades and drive feel.
  Wave 2 added combat v2 and GLB animals. Wave 3 was a library review that brought in InstancedMesh2 and bvh.js. Later
  rounds photo-matched individual streets, modelled landmarks, swapped in the GLB car fleet, recorded engine sounds and
  checked heights against LiDAR.
- **In progress (uncommitted, v76).** New steps at the end of `build.sh`: `carlook`, `drive3`, `hud2`, `objects`,
  `slim`, `houseshade`, `gvhouse`, `gvidas`, `gvpoker`.

---

## 8. Trade-offs

**What works**
- Shipping is trivial: one file, double-click to play, no server.
- Every feature can be isolated and tested, and many agents can work in parallel without merge conflicts.
- `assert count == 1` anchors make patch drift a build failure instead of a silent bug.
- The seams (`poseAt`, `makeCarMesh`, `ASSETS`) let renderers be replaced without touching gameplay.
- Determinism plus `extract_assets.py` means any shipped build can be reproduced exactly.

**What it costs**
- **No single readable source.** To see what `driveCar` does you have to read `v37.html` plus every step that wraps
  it, in `build.sh` order. Wrapper chains (`fn0` → `fn`) grow with every round.
- **Anchors are fragile.** Any edit near an anchor string can break later splices. `build.sh` is a strict linear
  chain, and reordering it is risky.
- **The payload is 32 MB.** Base64 adds about 33% to binary assets. Characters (10 MB) and voice clips (5 MB) dominate,
  and cold loads on phones are slow.
- **One 10.5k-line closure with global mutable state.** No modules, no types, and tests have to inject hooks to see
  inside it.
- `v37.html` is a 2.8 MB blob that is effectively unreviewable source. Fixes to base behaviour have to be made as patches.

**If it ever needs restructuring:** the step list already maps cleanly onto ES modules. Each `X.js` would become a module
and each wrapper chain a single function. A small Vite or esbuild step could then produce the same single-file output,
with assets fetched as real `.glb` files during development.
