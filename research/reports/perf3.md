# perf3: weak GPUs, slow CPUs and phones (2026-11-27)

Step `perf3` (`pipeline/perf3.js`, `pipeline/add_perf3.py`), test `work/test_perf3.mjs page.html`. It runs after every
other step and before `fixshader` (which wraps `perfLevel` again and must stay last):
`... shopsigns interiors credits2 perf3 fixshader`. Build: `sh work/perf3/build.sh out.html` (v85 + the v86 order + perf3);
`work/perf3/out.html`, base for comparisons `work/perf3/base.html` (same sources, no perf3). Two builds are byte-identical.
perf2's files are untouched: perf3 wraps `perfLevel`, replaces the `perfAuto` binding (perf2's `perfTick` wrapper calls it
by name), and wraps `frame`, `charAnim`, `mhPose`, `updateAnimals`, `updateTraffic` and `grainShader` at runtime.

Tools: `work/perf3/tools/run.mjs` (page runner: Metal or SwiftShader, size, DPR, phone context, CDP CPU throttling),
`costs.mjs` (per-feature cost, static camera), `live.mjs` (real frames with the game running), `prof.mjs` (JS per system),
`shots.mjs`. Raw numbers in `work/perf3/m/`. All numbers are from the M5 Pro, shared with other agents (load 4-8).

## 1. Cost table

Method: the main loop paused, the camera fixed on a view; "frame" = 6 `gfxRender` then a 1 px `readPixels` (GPU drained),
per render. Each feature is switched off then on three times; the cost is the median of the three differences, and the
median over the views (street day, park, night with bloom, snow, crowd at the square, car chase; SwiftShader: street,
park, night). Brackets: the JS (CPU) part, one render timed with the GPU idle before it. SwiftShader is software
rendering on the CPU (1.1-1.4 s a frame at 720p), so it is given as a share of its frame: a worst-case GPU, relative only.

| feature (ms a frame) | Metal 1280x720 | Metal 2560x1440 | Metal 3840x2160 | SwiftShader 720p |
|---|---|---|---|---|
| whole frame / JS | 7.6 / 5.7 | 10.6 / 6.2 | 17.0 / 7.4 | 1290 ms / 4.2 |
| GTAO (AO pass + its normal pass) | 1.9 (1.6) | 4.5 (2.0) | 10.6 (2.0) | ~0 (noise) |
| sun shadows | 1.2 (1.1) | 1.5 (1.6) | 0.9 (1.8) | **23%** |
| pixel ratio x.75 | 0.4 | 2.1 | 6.2 | 8% |
| pixel ratio x.5 | 0.5 | 2.2 | 8.8 | 13% |
| bloom (night) | 0.5 | 0.8 | 2.1 | ~0 |
| leaf cards (trees3 + bushes) off | 0.0 | 0.4 | 0.7 | 0% |
| leaf cards to 35 m | 0.0 | 0.4 | 0.4 | - |
| ground tiles (groundtex) | 0.1 | 0.3 | 0.4 | 4% |
| nature (grass, leaves, fireflies) | ~0 | 0.1 | 0.1 | 6% |
| interiors | 0.1 | ~0 | 0.1 | 1% |
| shadow map 2048 -> 1024 | ~0 | 0.1 | 0.1 | 2% |
| ambient blob shadows, shop signs | ~0 | ~0-0.3 | ~0.1 | - |

Noise is about +-0.4 ms at 720p and +-0.7 ms at 4K; anything under that is "nothing measurable". JS per system with the
game running (720p, x1, `prof.mjs`): rendering 5.4-8.0 ms of a 7-11 ms frame; people 0.8-2.1 (of which skinned
animation and retargeting 0.3-1.4 with 3-19 people near); traffic 0.5; everything else under 0.2.

What it says:
- Fill-rate GPU (Metal at 1440p/4K, the integrated-laptop proxy): GTAO is by far the largest cost, then resolution,
  then bloom at night. Leaf cards, ground tiles and interiors are each under half a millisecond even at 4K.
- Vertex-bound GPU (SwiftShader, about 5 M triangles over the three passes): sun shadows (the shadow pass draws the
  world again), then resolution, grass, ground tiles. AO and bloom are lost in its noise.
- CPU: drawing is most of the JS. AO (a second submission of the scene) and shadows (a third) are 1.1-2.0 ms of JS each;
  people come next.

## 2. What changed

**GPU-bound vs CPU-bound** (Helsinki-rides `frame-pacing.ts` / `quality-governor.ts`). perf3 times the JS inside each
frame callback. A slow 2 s window (perf2's windows and medians) is GPU-bound when the median JS is under .6 of the median
frame interval, CPU-bound otherwise.
- GPU-bound: the resolution scale drops first, 1 -> .85 -> .7 (floor; .6 on phones), then the level, one at a time.
- CPU-bound: resolution and level 1 are never used (they only save GPU time). The first step turns on the CPU tier and
  goes to level 2 in one step; later steps go 3, 4, 5. The CPU tier: animation cadence (below), at most 12 skinned
  people instead of 24 and within 45 m instead of 60, and traffic past 400 m of the camera (which `perfTick` already
  hides) is not driven until it is nearer. Level 2 is in that first step because the tier alone saves under 10% where
  nobody is about (it would be undone and held for a minute), and AO's pass is a whole second submission of the scene:
  1.5-2.4 ms of JS a frame at full speed, the largest CPU item after the beauty pass.
- Fast windows climb back along the same path (a stack of the states passed through), so the last thing dropped comes
  back first.
- perf2's rules are kept: two slow windows to step down, three fast ones to step up and twice as many after a relapse
  within 12 s (up to 30, now keyed by the state), a step that does not shorten frames by 10% is undone and everything is
  held for a minute, windows over 5 s and the first 6 s are not judged. One change: a CPU-bound step is judged on its JS
  time, because the frame interval moves in whole vsyncs. Under CDP throttling v86 often stayed on level 0 at 33 or 50 ms
  for this reason: the step made the frame 20% cheaper, but the interval stayed on the same vsync, so it was undone.
- Slow and fast thresholds follow the target interval: slow over target + 8.3 ms (25 ms at 60 fps, as before), fast
  under target x 1.07 (17.9 ms, as before).

**Pixel ceiling and resolution scale.** The pixel ratio is `min(perf2's base, sqrt(ceiling / window pixels)) x scale`,
with a ceiling of 2560x1440 on desktops and 1280x720 on phones, reapplied on resize. A 4K window now draws 2560x1440 (at
4K, GTAO alone was 10.6 ms). Level 5 still caps the ratio at .75. A level forced by `__GFX.level` or the menu uses scale 1.

**30 fps on phones.** `PHONE` presents every other 60 Hz frame (Helsinki-rides `FramePacer`, half a millisecond of slack,
re-armed after a 250 ms gap). Skipped callbacks only ask for the next frame, so the game's own `dt` is the whole elapsed
time and the clock keeps real time. The level thresholds then follow the 33.3 ms target, so 30 fps reads as fast.

**Animation cadence** (Helsinki-rides `animation-cadence.ts`), on phones and in the CPU tier: skinned people beyond 30 m
pose at 15 Hz, beyond 65 m at 10 Hz, and so do the GLB animals' mixers. Skipped frames add to the character's own clock,
so the next pose gets the whole elapsed time; a change of mode, a snap (a freshly dressed person) and the player always
pose at once. On skipped frames a MakeHuman person still follows its rig's root position and heading, so people do not
stutter across the ground, only their limbs update less often.

**Weak devices start lower** (Helsinki-rides `device.ts`): `p3Weak(renderer, navigator)` is 2 for software renderers
(SwiftShader, llvmpipe, Basic Render), 1 for Intel (not discrete Arc), Mali, PowerVR, Adreno under 600, "Apple GPU" on
a touch device, and for 4 cores or 4 GB or less. Start level 0 / 2 / 4. Auto can climb from there.

**Ladder** (level 0 is unchanged; the screenshots `work/perf3/shots/pair_{park,street}.jpg` show v86 above, perf3 level 0
below, the same within the wind sway):

| level | v86 (perf2) | perf3 |
|---|---|---|
| 1 | pixel ratio at most 1 | bloom off, interiors off, leaf cards to 45 m (was 60) |
| 2 | no AO (bloom goes with it) | no AO |
| 3 | shadow map 1024, tree shadows 70 m, small casters 35 m, interiors off, leaf cards 45 m | same, leaf cards 35 m |
| 4 | small-thing cull 8 px, crowns 90 m, trunks 200 m, grass lite, house shading off, leaf cards 35 m | same, plus ground tiles off, leaf cards 25 m |
| 5 | no sun shadows, pixel ratio .75, no leaf cards | same |

Resolution, which was level 1, is now the scale knob in front of the ladder (GPU-bound only). Why this order, from the
table: bloom, interiors and far leaf cards cost little but show least, so they go first and cost nothing on the CPU path
(which skips level 1). GTAO is the largest cost on every fill-rate proxy and in JS, so it is the next step, before any
shadow change. Ground tiles were going to be in level 1, but they are under 0.4 ms even at 4K and are the most visible of
the cheap features (cobbles and pavers go flat), so they moved to level 4 with the grass, where SwiftShader says the
vertex-bound GPUs pay for them. The shadow map size (level 3) measured nothing on Metal and 2% on SwiftShader; it was left
where it was, as were levels 4 and 5, which hold what SwiftShader shows as expensive (geometry and shadows).

**Tree knobs used** (for the merge with the trees3/bushes rework): only `T3.R`, which perf3 replaces with its own array
`P3.R = [60,45,45,35,25,0]` (leaf-card radius per level; trees3 and bushes both read `T3.R[PERF.level]`). Nothing else
in trees3 or bushes is touched.

Ground tiles: `grainShader` is wrapped so groundtex's per-pixel weight is multiplied by a uniform `uGQ` (no recompile when a
level changes it). Interiors: `IN_U.inQ` now reads level >= 1. Bloom: `LK.bloom` is set per level.

## 3. Before / after (v86 = `base.html`, perf3 = `out.html`, auto quality on, the game running)

Each page boots, then visits six views in turn (20 s to settle, 10 s measured; phone 10 + 10). Frame = time between
renders (rendered frames only, so the phone's skipped callbacks are not counted), median / p95 in ms; JS = median JS of
a rendered frame; L = levels seen while measuring; "cpu" = CPU tier on; ">50" = frames over 50 ms in the 10 s. Raw:
`work/perf3/m/f_*.txt`, summary `node work/perf3/tools/sum.js`. Machine load 6-10 from other agents, so the two CPU x6
rounds differ from each other; compare within a round (v86 and perf3 ran back to back).

| run | view | v86 frame (med / p95) | JS | L | >50 | perf3 frame | JS | L | >50 |
|---|---|---|---|---|---|---|---|---|---|
| CPU x6 (1) | street | 39.6 / 43.2 | 37.4 | 2 | 1 | 30.5 / 42.0 | 28.8 | 2 cpu | 0 |
| | park | 35.2 / 38.4 | 33.3 | 2 | 0 | 26.2 / 28.7 | 24.6 | 2 cpu | 0 |
| | night | 42.4 / 45.4 | 40.3 | 2 | 0 | 28.7 / 32.4 | 27.0 | 2 cpu | 0 |
| | snow | 43.5 / 47.5 | 41.4 | 2 | 4 | 34.3 / 39.0 | 32.6 | 2 cpu | 0 |
| | square (crowd) | 70.5 / 74.8 | 68.0 | 3, 2 | 144 | 45.8 / 51.5 | 43.6 | 3, 2 cpu | 17 |
| | chase | 49.1 / 54.6 | 46.6 | 2 | 79 | 42.0 / 49.7 | 40.3 | 2 cpu | 10 |
| CPU x6 (2) | street | 31.9 / 36.1 | 30.3 | 2 | 0 | 27.0 / 30.1 | 25.4 | 2 cpu | 0 |
| | park | 27.3 / 31.8 | 25.8 | 2 | 0 | 24.9 / 27.9 | 23.3 | 2 cpu | 0 |
| | night | 33.6 / 40.5 | 31.5 | 2 | 0 | 27.0 / 29.9 | 25.4 | 2 cpu | 0 |
| | snow | 31.4 / 37.0 | 29.7 | 2 | 0 | 27.4 / 30.9 | 25.8 | 2 cpu | 0 |
| | square (crowd) | 63.8 / 69.8 | 61.9 | 3, 2 | 157 | 37.2 / 43.1 | 35.8 | 3, 2 cpu | 1 |
| | chase | 57.5 / 64.2 | 54.2 | 2 | 168 | 33.8 / 38.4 | 32.2 | 2 cpu | 2 |
| CPU x4 | street | 20.4 / 22.4 | 19.4 | 2 | 0 | 19.0 / 20.8 | 18.0 | 2 cpu | 0 |
| | park | 21.1 / 23.7 | 20.1 | 0 | 0 | 22.6 / 24.8 | 21.5 | 0 | 0 |
| | night | 24.5 / 26.8 | 23.4 | 0 | 0 | 19.8 / 27.4 | 18.3 | 0, 2 cpu | 1 |
| | snow | 22.4 / 25.0 | 21.3 | 0 | 1 | 18.7 / 20.5 | 17.7 | 2 cpu | 0 |
| | square (crowd) | 32.3 / 34.8 | 31.5 | 2 | 0 | 25.8 / 29.5 | 24.8 | 2 cpu | 0 |
| | chase | 23.8 / 29.1 | 22.4 | 2 | 1 | 19.1 / 22.3 | 18.0 | 2 cpu | 0 |
| SwiftShader 720p, after 90 s | street | 1263 / 1284 | 5.3 | 3, 4 | all | 814 / 822 | 3.9 | 5, scale .7 | all |
| phone 844x390 DPR 3 | all six | 16.7 / 17.7-18.2 | 4.3-6.8 | 0 | 0 | 33.3-33.5 / 34.7-35.6 | 6.3-8.3 | 0 | 0 |
| phone, CPU x4 | street | 17.6 / 19.3 | 16.6 | 0 | 0 | 33.2 / 35.8 | 15.2 | 0 | 0 |
| | square | 27.5 / 29.7 | 26.4 | 0 | 0 | 33.5 / 37.2 | 21.8 | 0 | 0 |
| | chase | 24.0 / 26.9 | 22.9 | 0 | 0 | 33.4 / 37.6 | 24.1 | 0 | 0 |

Medians over the six views, CPU x6: v86 43.5 / 47.5 ms and 33.6 / 40.5 ms (rounds 1, 2), perf3 34.3 / 42.0 and
27.4 / 30.9. Worst view p95: 74.8 and 69.8 against 51.5 and 43.1. Frames over 50 ms in the 60 s: 228 and 325 against 27
and 3. Both pages sit on the same levels (2, the crowd at 3); the difference is the CPU tier, most of all where people are
(the square: 70.5 -> 45.8 ms, the chase 57.5 -> 33.8 ms in round 2).

- **CPU x6**: steadier than v86 in median and p95 in every view in both rounds.
- **CPU x4**: lower or equal everywhere except the park in this run, where perf3 had climbed back to level 0 (it was fast
  enough there) and v86 was on 0 too.
- **SwiftShader**: a software renderer starts at level 4 (weak class 2), is GPU-bound in every window (JS 4 ms of a
  1 s frame), so it lowers the resolution to the floor and goes to level 5 and stays: 814 ms a frame against v86's
  1263 ms (v86 was still at level 3-4 after 90 s). That is the bottom
  of the ladder; no setting makes a software renderer playable (the frame is about 5 M triangles of vertex work: shadows
  were the largest part and are off at level 5). The CPU tier was on as well: one early window (a compile) read as
  CPU-bound.
- **Phone**: presents at 30 (33.3 ms, p95 under 36), never changes level, also under CPU x4, where v86 swings between
  17 and 27 ms. Per rendered frame the JS is a little higher (the game advances 33 ms a frame), per second about 40% lower.
  The phone context's buffer is 1266x585 (perf2's 1.5 cap already keeps it under the 1280x720 ceiling).

Per-level static cost after the change (Metal 2560x1440, `m/levels_metal_1440_*.txt`; frame ms / JS ms / draw calls):

| view | L0 | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|---|
| street | 8.4 / 5.0 / 896 | 8.3 / 4.8 | 4.4 / 3.5 / 695 | 4.4 / 3.4 | 4.3 / 3.3 | 3.2 / 2.5 / 484 |
| night | 8.3 / 4.4 / 805 | 7.3 / 3.8 | 4.0 / 3.0 / 617 | 3.9 / 3.1 | 3.9 / 3.0 | 3.6 / 2.3 / 434 |
| square | 8.5 / 5.9 / 1049 | 8.4 / 5.9 | 5.0 / 4.1 / 808 | 5.0 / 4.1 | 5.0 / 4.0 | 3.9 / 3.2 / 555 |

(v86 at the same views: L0 8.2-8.3, L2 4.4-5.1, L5 2.9-4.2; level 1 there changes nothing on a pixel-ratio-1 screen. Draw
calls differ between loads with how many people are near.)

## 4. Tests (on `work/perf3/out.html`, logs in `work/perf3/tests/`)

- `test_perf3`: PASS (all 20 checks). Renderer strings and core/memory counts; level 0 is the full look (bloom,
  interiors, ground tiles, leaf cards 60 m, AO, 2048 shadows) and each level drops what the ladder says (read after the
  shadow/AO programs are linked); GPU-bound windows go 1 -> .85 -> .7 -> levels 1-4 and fast windows climb back the same
  way; CPU-bound windows go to level 2 with the CPU tier, then 3-5, resolution kept, and climb back; a step that does not
  help is undone and held; a 4K window draws 2560x1440; at the square on the CPU tier, people 30-65 m away pose at ~13 Hz
  and near ones every frame, every clock advancing at 0.98-1.02 of real time; animals beyond 30 m at 15 Hz or less (only
  when one happens to be near: often none); a faked Intel UHD renderer starts at level 2; phone context presents at 29.9
  fps (median 33.3 ms, p95 34.7), no level change in 12 s, game time at 1.0x real time, buffer under 1280x720.
- `test_perf`: 2 FAILED, by design. "auto steps down, back up, and backs off after a relapse" and "a 30 Hz cap ... undone
  and held" feed synthetic slow windows and expect `PERF.level` to move 0 -> 2. Those windows read as GPU-bound (no JS
  time in them), so perf3 lowers the resolution scale first and the level stays 0 (the cap check's step is undone and
  held, `held: true`, as it expects). The same behaviour is covered in `test_perf3`. Everything else passes, including
  "4x slower CPU steps down to 2 or more within 25 s", every forced level's contents, and "full speed stays at level 0".
  For the integrator: if `test_perf` must stay green, those two checks need `P3.sc` added to what they read.
- `test_fixshader`, `test_trees3`, `test_bushes`, `test_interiors`, `test_look2`, `test_fight2`: PASS.
- `test_policehit`: `towInRealFrames` FAILS, the same way on `work/perf3/base.html` (v86 order from the same sources,
  no perf3): `spots [4,2]`, "Engine dead" said with "Car towed", fade .81. Not perf3; it came with the other sessions'
  carentry/cars4 changes since v86.
- Two builds from the same sources are byte-identical. The numbers and suites above were taken on the 01:20 build;
  `carentry.js`, `cars4.js` and others changed afterwards in other sessions, and `work/perf3/out.html` is now the final
  rebuild (those changes plus one comment line in perf3.js), on which `test_perf3` passes again. Page +7.7 KB.

## Tried and dropped
- **CPU tier as its own first step** (cadence, crowd, far traffic, no level change). Where nobody is about it saves
  under 10% of the JS, so it was undone and everything held for a minute: under CPU x6 the street stayed at level 0 at
  50-67 ms for the first minute. It now goes with level 2.
- **Judging every step on the frame interval** (perf2). Under throttling the interval moves in whole vsyncs, so steps that
  cut the JS by 20% were undone. CPU-bound steps are now judged on JS time.
- **Judging the window right after a shadow or AO step.** fixshader keeps the old AO and shadow state until the new
  programs are linked (several seconds at CPU x6), so that window saw no gain and the step was undone. Windows are not
  judged while that is pending.
- **Ground tiles in level 1** (the brief's guess for cheap features): moved to level 4, see the ladder.
- **4x MSAA target off** as a knob: wired into the measuring tool (`msaa`) but not measured in time and not in the ladder.
  On fill-limited integrated GPUs it is likely the next thing worth a level (the composer's half-float target has 4
  samples); not verified.

## Known limits
- No real weak hardware: Metal at large sizes stands in for a fill-limited integrated GPU, SwiftShader for a
  vertex-limited one, CDP throttling for a slow CPU. Absolute numbers will differ; the GPU/CPU split (JS < .6 of the
  interval) is the part that has to hold on real devices, and on a GPU that blocks inside WebGL calls a GPU-bound frame
  can read as CPU-bound (it then takes the CPU path, which still drops AO and shadows from level 2 on).
- SwiftShader reaches level 5 at scale .7 and stays there at 0.8 s a frame: nothing in the ladder makes software rendering
  playable. The vertex load (buildings, terrain, roads) would need coarser LODs, which is outside this step.
- Crowd counts are random per load (3-20 people near the square), which moves single runs by several ms; the two CPU x6
  rounds both favour perf3 in every view.
- Phones are judged on a Mac in a phone-sized touch context: the 30 fps pacing and its thresholds are verified, a real
  phone GPU is not.
- The weak-GPU start (level 2 / 4) is not remembered between sessions; a device climbs back from it each time.

## Credits to add
None. Only ideas were used (no code): Helsinki-rides by Matti Tynkä (MIT), `render/frame-pacing.ts`,
`quality-governor.ts`, `quality-tiers.ts`, `animation-cadence.ts`, `device.ts`; it is already in the credits line.
