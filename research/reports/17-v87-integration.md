# Round integration: v87 (2026-11-27)

`work/v87/out.html` is a full build from `work/build/v37.html` (not from v85: `policehit.js`, `fix_freeze.js` and the cars4 data
changed since v85 was baked). Built with `work/v87/build87.sh` (pipeline/build.sh's loop with the new order). It prints
`gvpoker ok: 45 lines voiced, 35 in Orus` and `jobs ok: 18 voiced lines` (voice cache in `work/voice`, nothing had to be
generated). Two builds are byte-identical (`cmp`, checked on the final sources). Page 55,054,589 B (v86: 51,602,909 B; +3.45 MB, of which cartex's near car textures are 3.0 MB).

## Build order (after `dialog`)

```
groundtex look2 trees3 bushes trees4 water4 weather2 nature police2 carentry doors pad goals jobs ambient shopsigns interiors
partywall credits2 start fun swim crashsnd breakables roadpaint carpaint perf3 fixshader
```

The brief's order holds; nothing had to move. What each report or splice requires, and how the order meets it:
- trees4 after trees3 and bushes (asserted: `trees3Init`, `bushesInit`).
- partywall after interiors; start, fun, swim, crashsnd, breakables, roadpaint, carpaint, perf3 before fixshader (all asserted
  or stated; fixshader stays last because it wraps `perfLevel`, `startWorld` and `gfxRender` as it finds them).
- swim after carentry and doors (asserted). swim's own build had it after crashsnd and roadpaint; here it is before them. No
  anchor is shared (swim's are in the waterway ribbons, roadpaint's in the marks) and the one shared wrapper, `grainShader`,
  composes at run time (roadpaint's material calls it by name, so the stream-channel cut applies either way).
- breakables after crashsnd (asserted: it plays through `cxPlay`); carpaint after carlook, cars4 and doors (asserted).
- perf3 last before fixshader, so its `updateTraffic`/`grainShader` wrappers sit outside swim's and groundtex's.

## What I changed, per file, and why

| File | Change | Why |
|---|---|---|
| `pipeline/trees3.js` | New `T3GL.near`: every leaf-card material (trees3 crowns, bushes' hedges/thujas/shrubs and house hedges, all through `t3Mat`) multiplies the leaf alpha by `t3Near()` before the alpha test; one view-space uniform `uPv3` (the player 0.5 m short of him, set per render in `trees3Update`) | owner item: chase camera inside a bush, hedge or low crown (`work/swim/shots/after_stream_field.jpg`). Leaves thin out within 1.5 m of the camera and within about 0.7-1 m of the line to the player. No camera jump, no recompile, one dot product per leaf pixel. Off in photo mode and when the camera is over 14 m from the player (top-down camera) |
| `pipeline/trees3.js`, `pipeline/bushes.js` | the solid cores (trees3's top-down core blob, the bushes' dark old-mesh core) are discarded where `t3Near() < .5` | they have no leaf alpha to thin, and a thuja core alone hid the player |
| `pipeline/perf3.js` | the CPU tier's `updateTraffic` wrapper no longer throws away cars removed or added inside the call | it swapped `world.cars` for a filtered copy and put the old array back: a car swim removed after sinking (and a new police2 unit) was undone whenever the CPU tier was on. `test_water3` failed its two removal checks on the first build |
| `work/test_perf.mjs` | the two auto-step checks read `P3.sc|level` and `P3.bad`; they wait until level 0's AO/shadow programs are linked | perf3 lowers the resolution scale first; perf3 judges no window while fixshader is still linking (passed once, failed once without the wait) |
| `work/test_water4.mjs` | "rivers flow" and "flow runs downhill" read swim's channel water (`world.swChan.water`); "no water triangle lost" now counts pond-surface triangles; base is `work/build/v86.html` | swim moved every stream under 8 m into its channel mesh (no river here is 8 m wide) |
| `work/test_goals.mjs` | achievement cap 35 -> 45 | 36 now (start, fun's stunts, swim's renamed one) |
| `work/test_carsound.mjs` | crash check: with crashsnd present it expects one of crashsnd's clips and no `crash_big`/`crash_small` | crashsnd silences carsound's crash clips by design |
| `work/test_look2.mjs` | the snow view sets `W2.cover` (snow lies, as v86 did for trees2/trees3/nature) | `rainSnow` passed on a margin of 0.01-0.17 of 255 (falling snow only); with the leaves in front of its camera now thinned (the camera sits 4.8 m from a crown) it lost that margin. Now 65.6 vs 118.5 |
| `work/test_cars4.mjs` | `sinksInWater` steps `updateTraffic` too | swim's float-and-sink sequence runs from `updateTraffic`; the old check only stepped `driveCar`, so the car never moved (`drop 0`) |
| `work/test_fixground.mjs` | the green-sheet-over-surface check skips swim's channel banks and water | they lie in a cut below the green sheet by design (the sheet is discarded over them) |
| `work/test_trees3.mjs` | new check: camera inside foliage (10 spots) | see below |

Other integration points checked, nothing to change:
- perf3 and trees4 already agree: perf3 does `T3.R = P3.R` (the same array), and trees3, bushes and trees4 all read
  `T3.R[`work/v86/tools/perf.mjs` (copy in `work/v87/tools/`), two loads per page, two alternating rounds, load 2-4
(`work/v87/tests/perf.txt`). ms per frame (8 `gfxRender` + one readPixels, median of 10) / draw calls.

| | v86 (round 1 / 2) | v87 (round 1 / 2) |
|---|---|---|
| boot to `#boot` gone | 3.3, 3.4 / 3.4, 5.2 s | 3.9, 3.7 / 4.5, 4.0 s |
| street 720p / 1440p | 5.0, 4.3 / 8.1, 7.8 ms (826 calls) | 4.0, 4.0 / 7.6, 7.9 ms (644) |
| park 720p / 1440p | 7.4, 6.5 / 9.0, 8.7 (1349) | 4.9, 4.5 / 7.3, 7.6 (682) |
| night (bloom) 720p / 1440p | 5.6, 4.8 / 7.9, 7.7 (896) | 4.8, 4.7 / 7.7, 8.2 (733) |
| snowy pond 720p / 1440p | 6.0, 5.3 / 7.3, 7.0 (683) | 3.8, 3.6 / 6.5, 6.7 (522) |
| page size | 51.6 MB | 55.1 MB |

v87 is cheaper per frame in every view (the pond mirror is gone, far trees are one impostor draw), with half the draw calls in the
park. Boot is about 0.5 s longer: trees4's bakes, the stream channel build, partywall's pre-pass and the 3 MB more HTML to parse..level]` at run time, so the impostors take over at exactly the radius where cards stop, at every level; at level 5
  (`R = 0`) everything is impostor (`test_trees4` "level 5 draws impostors everywhere and no cards" passes).
- No duplicate top-level names: the module script passes `node --check` (a duplicate `const` is an early error) and the page
  boots with no errors.
- `test_policehit` `towInRealFrames` passes on the full build (`spots [4,4]`, mannequin, fade 1, only "Car towed").
- Credits: `add_credits2.py` already carries crash and break sounds and slop-newyork; nothing to add.

## Camera in foliage (owner item)

Fade, not push-in. `test_trees3` "camera inside foliage": ten spots (2 clipped hedges, 2 loose hedges, 2 thujas, 1 upright
shrub, 3 low crowns), the player 2.3 m in front of the plant facing away, the chase camera 4.6 m behind him and 2.2 m up, so the
plant is between them. A magenta ball stands in for the player; `vis` = its pixels with foliage over its pixels without.

| spot | v87 before the fix (`work/v87/r1.html`) | v87 |
|---|---|---|
| thuja | 0.00 | 1.00 |
| upright shrub | 0.22 | 1.00 |
| low crown (lime) | 0.03 | 0.97 |
| the other six (camera above a low hedge, or a crown edge) | 0.97-1.00 | 1.00 |

One clipped-hedge spot has the ball mostly hidden by a wall without foliage, so it does not count. Shots:
`work/v87/shots/camleaves_before/` and `camleaves_after/` (same cameras). The hole is a soft tunnel along the line to the player;
foliage away from it and every shadow is unchanged (shadows use the depth materials, which are not patched).

## Tests (final out.html)

Logs: `work/v87/tests/final/` (every suite, one browser at a time, runner `work/v87/tools/tests.sh page tag suites...`), reruns in
`r2/`, `final_rerun*/` (all on the same final file, md5 in `work/v87/tests/out_final.md5`; `r2` predates only test-file edits).
`r1/` is the first build (before the foliage fade and the perf3 fix). Pre-existing failures were checked on `work/build/v86.html`
(`work/v87/tests/v86/`).

| Suite | Result | Note |
|---|---|---|
| start, fun, swim, crashsnd, roadpaint, partywall, breakables, carpaint, trees4, perf3, policehit, carentry, doors | PASS | policehit `towInRealFrames` PASS on the full build. trees4 failed its hedge sweep once on `r1` (far coverage 1.3 vs 1.0), passed on every later run. perf3's cadence check failed once on `r1` (no people 30-65 m from the square that load), passed after |
| gvpoker (HEAD test) | PASS | |
| look2, trees3, bushes, water4, weather2, nature, police2, pad, goals, jobs, shopsigns, interiors, fixshader, takepark | PASS | look2 after the snow-cover change; trees3 includes the new foliage check |
| fight2, fightvox, drive2, jump, carsound, people, dialog, water3, gfx, fixgfx, facades, maxima, drive3, perf | PASS | dialog failed once on `r1` (theft talk 13 of 17), passed on the final build. perf: after the wait for level-0 programs |
| cars4 | PASS (`r2`, final file) | the final-run copy hung for 40 min in SwiftShader (see below) and was killed |
| world2 | PASS (`final_rerun3`) | timed out in the slow final run |
| mhchars | `topColourMatches` FAIL (pre-existing) | on `r1`; same colour-check failures in the v86 logs. The final-file rerun was stopped after 40 min (SwiftShader crawl); nothing in the r1-to-final diff touches characters |
| ambient | 1 FAIL (pre-existing, flaky) | `streamByWater` (the game loop moves the camera back during the test's 2.5 s wait) fails the same way on v86; `blobsPhoneEverywhere` failed once (random parked car, as in v86) |
| trees2 | 1 FAIL (pre-existing) | `missingOrMoved 6`, same on v86 |
| fixground | 2 FAIL (pre-existing) | stadium flicker and sheet1 3 green px, same on v86. The channel check now passes |
| groundtex | `mean_*` FAIL (pre-existing) | against v84, same on v86 |
| parked2 | `parkedCount` FAIL (pre-existing, needs a baseline file) | on `r1` and on v86; the final-run copy timed out in SwiftShader |
| stutter | ran | loader 3.85 s; 4 programs linked after boot (one at 0.5 s, 2 outfit variants at 5.3 s, 1 at 22.4 s); 1 frame over 50 ms (67 ms at 1.6 s, the JS long task v84 also has); no page errors |

The SwiftShader suites (trees2, world2, cars4, parked2, mhchars) ran 10-15x slower from about 04:20 on (other sessions' load):
`test_world2` on the pre-fix `r1.html` also took 16 min instead of 58 s at that time, so it is the machine, not the build.

## Performance

`work/v86/tools/perf.mjs` (copy in `work/v87/tools/`), two loads per page, two alternating rounds, load 2-4
(`work/v87/tests/perf.txt`). ms per frame (8 `gfxRender` + one readPixels, median of 10) / draw calls.

| | v86 (round 1 / 2) | v87 (round 1 / 2) |
|---|---|---|
| boot to `#boot` gone | 3.3, 3.4 / 3.4, 5.2 s | 3.9, 3.7 / 4.5, 4.0 s |
| street 720p / 1440p | 5.0, 4.3 / 8.1, 7.8 ms (826 calls) | 4.0, 4.0 / 7.6, 7.9 ms (644) |
| park 720p / 1440p | 7.4, 6.5 / 9.0, 8.7 (1349) | 4.9, 4.5 / 7.3, 7.6 (682) |
| night (bloom) 720p / 1440p | 5.6, 4.8 / 7.9, 7.7 (896) | 4.8, 4.7 / 7.7, 8.2 (733) |
| snowy pond 720p / 1440p | 6.0, 5.3 / 7.3, 7.0 (683) | 3.8, 3.6 / 6.5, 6.7 (522) |
| page size | 51.6 MB | 55.1 MB |

v87 is cheaper per frame in every view (the pond mirror is gone, far trees are one impostor draw), with half the draw calls in the
park. Boot is about 0.5 s longer: trees4's bakes, the stream channel build, partywall's pre-pass and the 3 MB more HTML to parse.

## Known issues

- Foliage fade: a soft tunnel shows in a hedge or crown when the camera is behind it; foliage within about 1 m of the player
  (beyond the half metre in front of him) is not cut, so a player standing inside a thick bush is still partly hidden. Level 5 draws
  every tree as an impostor, which has no fade (cards are off there).
- `pipeline/fun.js-E` is a stray `sed -i -E` backup (untracked, not built); delete it.
- ambient `streamByWater` is a race with the game loop (fails on v86 too); look2's other checks and trees4's hedge sweep pass with
  small margins.
- The SwiftShader suites were slow on this machine in the last hours; rerun them on an idle machine if a number looks off.
- Everything listed in the round reports' own limits (no real weak GPU, nobody has listened to crash/break/job clips, swim's
  streams only within the 1 km mask, etc.).
