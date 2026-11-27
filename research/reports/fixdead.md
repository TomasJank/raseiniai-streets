# fixdead: the "Engine dead, no car, box man" screenshot (2026-11-26)

Owner's screenshot (`work/fixdead/owner.png`, preview2): "ENGINE DEAD / Get out (E)" up, no car anywhere, the player as
the old instanced box figure standing on the road, a dozen black and grey squares in the air beside him, the camera at
car-chase distance. Reproduced exactly (`work/fixdead/shots/tow_before_frame00.jpg`).

## What happened

It is one frame, held on screen by a long freeze:

1. The car died with a police car within 30 m (`phChase`), so policehit towed it in the same frame: car removed, player on
   foot 2.2 m to its left. `hurtCar` had already shown "Engine dead / Get out (E) and take another car"; "Car towed" went into
   goals' toast queue behind it. The tow set `fadeT=.8` but never faded out, so the swap frame itself was drawn unfaded.
2. On that frame the player was drawn by the instanced far rig (the v37 box figure, in the tracksuit colours): `charTick`
   chooses the player's mannequin for the *next* frame, so the first frame of any switch to foot used the far rig.
3. The next frame froze for 270-350 ms here (idle M5 Pro; seconds on a loaded machine): `walk()` calls `lampsSet(drv.last)`,
   and fixfreeze's `carLamps` re-parented the fleet's one headlamp pair into the towed car's body, which is no longer in the
   scene. The scene lost both SpotLights, so every lit material relinked (69-71 programs). The screen kept showing frame 1.
4. The squares were the crash debris (`emitDebris`: 9 cm unlit `Points`), caught mid-flight by the freeze.

## Bugs, causes, fixes

| Bug | Cause | Fix (file) |
|---|---|---|
| Freeze after a tow (and whenever the last-driven car leaves the scene: a coasting car that sinks, etc.) | `carLamps` moves the shared headlamp pair into whichever car asks, even a removed one; light count 2 -> 0 relinks every lit program | `pipeline/fix_freeze.js`: a car with no parent never takes the pair; if it holds it, the pair goes back to `worldGroup`, off |
| Far box figure for one frame on foot (tow, direct `enterExit`, getting out, bail-out, hospital respawn) | `CHAR.use[PLAYER_I]` is set in `charTick`, after `posePlayer` has already posed the far rig | `pipeline/carentry.js` (its `posePlayer` wrapper): the player is given the mannequin as he is posed |
| Car vanishes in plain view | `phTow` swaps with `fadeT=.8`, which only starts fading in from the next frame | `pipeline/policehit.js`: `fade(1)` and `snapCamera()` at the swap, so it happens behind black and fades in on the right view |
| "Engine dead / Get out (E) and take another car" then "Car towed" | base `hurtCar` toasts before the tow is known | `pipeline/policehit.js`: when the tow will follow, `hurtCar` runs with toasts muted; only "Car towed" shows |
| A reload within 5 s of a tow put you back in the towed, dead car | `phTow` saved before the swap (in the car, hp 0) | `pipeline/policehit.js`: `store()` after the swap |
| Floating black/grey squares | base debris is unlit point squares; at rest they also sank under the road ribbon (`GY+.03`, road at `GY+surf`) | `pipeline/crashsnd.js`: one InstancedMesh of lit triangular shards that tumble, bounce, lie flat on `GY+surf` and shrink away after 4-6 s; old `Points` hidden. `add_crashsnd.py` docstring updated |

## Measured (Metal, 1280x720)

| | before (preview2) | after |
|---|---|---|
| frames after a tow (ms) | 7, 17, **350**, 33, 17 | 5, 33, 33, 33, 17 (33 = canvas capture cost) |
| programs linked by the tow | 69-71 | 0-1 |
| SpotLights in scene after the tow | 2 -> 0 | 2 -> 2 |
| frames of far rig on: `enterExit` / E out / bail at 15 m/s / tow (`r14.mjs`) | 1 / 1 / 1 / 1 | 0 / 0 / 0 / 0 |
| toasts on a tow | Engine dead, Car towed | Car towed |
| debris | 160 points, always drawn | 1 instanced draw while any shard lives, `count 0` when idle (program still warmed by fixshader) |

## Shots (looked at), `work/fixdead/shots/`

- `tow_sheet.jpg`: top before, bottom after, in rain at 17:12. Columns: the tow frame (canvas; after it is under the black
  fade), then the page at 150, 500 and 1300 ms. Before: box figure at chase distance, then "Engine dead". After: the MakeHuman
  figure, camera already beside him, "Car towed". Raw: `tow_{before,after}_frame0*.jpg`, `tow_{before,after}_*ms.png`.
- `debris_zoom.jpg`: top in the air, bottom at rest (left before, right after). `debris_{air,rest}_{before,after}.png` full.

## Tests

- `work/test_policehit.mjs`: new `towInRealFrames` (real frames: headlamp count kept, mannequin on the tow frame, fade at 1,
  only "Car towed"). preview2: FAIL (`spots [4,2]`, figure false, fade .83, Engine dead + Car towed); after: PASS.
- `work/test_carentry.mjs`: new `firstFrameOnFootIsTheMannequin`. preview2: FAIL (instanced torso at y -0.28); after: PASS.
- `work/test_crashsnd.mjs`: new `debrisShards` (lit shards, land on the surface, gone after their life, old points hidden). PASS.
- On `work/fixdead/b/out.html`: `test_doors`, `test_fight2`, `test_fightvox`, `test_takepark`, `test_start`, `test_water3`,
  `test_fixshader` PASS, `test_drive2` no failed check (log `work/fixdead/regress.log`). `test_fixshader` `noLateCompiles`
  failed once on a random pedestrian outfit program, passed on two reruns. `test_carsound` fails only "crash: recorded metal"
  (by design since crashsnd). `test_fixfreeze` fails "max step", "mean step" and "no growth" on preview2 as well; its light
  checks pass.

## Build note for the integrator

policehit and fixfreeze are baked into `work/v85/out.html`, so a build that starts from v85 does not pick up these two files.
`pipeline/build.sh` (from v37) does. `work/fixdead/build.sh` reproduces preview2's order from v85 with the new
`policehit.js` and `fix_freeze.js` swapped into the v85 text (the old text is in `work/fixdead/*.orig.js`).

## Tried, did not reproduce

Hard crashes, bail-out at 15 m/s, hold E, getting back into the dead car, two minutes of random driving with crashes,
cops and E presses (`monkey.mjs`): no persistent box figure, no page errors. The figure only showed for one frame; the
freeze on the tow is what made it stay. Not checked frame by frame: LOD switch of a cut car, restore into a dead car.

## Not mine, noted

- The very dark, hard-edged patch on the road and the big flat dark leaves are the tree crown (trees3 leaf cards and their
  shadow), not the wreck: no blob shadow or car mesh is left behind (ambient's blob shadows only cover cars past 90 m).
- The tow fires with 0 stars when any live police car is within 30 m (`phChase`). Kept; say if it should need stars.

## Credits to add
None.
