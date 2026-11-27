# Round integration: v86 (2026-11-26)

`work/v86/out.html` = `work/v85/out.html` (v84 + groundtex, built from HEAD's gvpoker.js) + this round's steps. Built with
`work/v86/build86.sh`; two builds from the same sources are byte-identical (checked after every change).

## Build order (for build.sh, after `groundtex`)

```
look2 trees3 bushes water4 weather2 nature police2 carentry doors pad goals jobs ambient shopsigns interiors credits2 fixshader
```

The order in the brief holds; no report asks for another. Constraints it satisfies: look2 before interiors (asserted) and before
water4 (water4 now checks for `LK`); trees3 before bushes (asserted); water4 before weather2 (runtime anchors) and nature/ambient
(`w4Ponds`, `w3Bodies`); carentry before doors (asserted) and pad (patches `ceKeys`); goals before jobs; police2/goals/jobs after
gvpoker, dialog, policehit, fightvox (already in v85); fixshader last (it keeps the `gfxRender` chain it finds).

Note: `pipeline/doors.js` and `pipeline/carentry.js` were being changed by another session while I worked (11:38). The final
out.html was rebuilt at 12:19 from their finished versions (sha1 in `work/v86/tests/doors_carentry_at_build.sha`); I did not
edit those files.

## What I changed, per file, and why

| File | Change | Why |
|---|---|---|
| `ambient.js` (+ `test_ambient.mjs` hook) | its blob-shadow object `BS` renamed `AMBS`; the stream gain no longer reads `W4.ice` | bushes also declares `const BS`: the combined page threw `Identifier 'BS' has already been declared` and never booted. Ice is gone (below) |
| `look2.js` | lamp pools: opacity folded into the colour before the shader linearises it, colour paler (`0xffe8c8`) | (c) the brown road at night was the street-lamp pool decal, not the headlights: added in linear at 0.42 x the linearised orange it came out 2-3x brighter and saturated; the dim edge read as brown |
| `look2.js` | bloom: `radius 0`, mip factors `[1,.55,.2,.05,0]` | (c) the brown/maroon night sky: the coarse bloom mips spread every lit window over the whole frame. Sky pixel 19,3,2 -> 0,1,10 (no bloom: 0,3,12) |
| `look2.js` | fog distance term eased in (`x^1.5`) | owner item 1: the far shore 200-300 m away sat in a flat haze |
| `water4.js` | with look2 the Seascape shading mixes display values (linear sky cube and mirror converted back, sun colour too) and is linearised once at the end (`W4LIN`); `W4_COL` no longer converted by water4 | (a) mixing in linear made reflections dominate: pale river, and the dusk sky's purple top showed through the ripples as blotches |
| `water4.js` | glint: the wave epsilon is at least the pixel footprint (`fwidth`), octaves fade earlier (`.2-.6`), the sun highlight widens and dims with normal roughness across the pixel and with distance (exponent 160 -> 18, peak x.2) | owner item 2: sparkling pixels in motion |
| `water4.js` | the pond mirror is drawn without fog (fog near/far pushed out for that pass only, no recompile) | owner item 1: the reflected far shore was fogged in the mirror and again on the water: a washed-out band |
| `water4.js`, `weather2.js`, `add_weather2.py` | frozen ponds removed: no `W4`/`uW4Ice`/ice colour, no Voronoi ice, no `aShore`, no `inWater`/`surf`/`ground` wrappers, no ice `SURF` entry, no ice growth | owner item 3. Snow cover, ruts, footprints and rain rings stay. Why he saw ice at +3 C: the ice only melted at `T/400` per second and grew below -3 C, so a cold night left plates that took hours of game time to go, and a pond vertex exactly on the shore froze at any ice value above 0; moot now |
| `trees3.js` | `T3.shade [.88,.9,1]`, `T3.sun [1.14,1.1,1.1]`, `T3.snow [.98,.96,.9]` | (b) cards were up to 49% brighter and yellower than the blobs under look2; now within about 0-5% of the blobs on the street views, hue matched (crowns-only renders, `cmp2` method). Bushes share these, so hedges darkened with them; their own colours needed no change |
| `nature.js` | leaves no longer start in the crown on respawn; one flurry of 6-15 leaves from a crown near the camera every 20-60 s (sooner in rain) | owner item 4: driving past trees kept ~67 leaves in the air at all times; now 0 most of the time and one flurry per 20-60 s. Lying and kicked-up leaves unchanged |
| `pad.js` | the phone credit line sits above the stick (portrait) or right of it (landscape); `--ps` moved to the root so the credit can follow the size option | (e) it ran across the thumbstick |
| `jobs.js` | during a job, `updateMission`'s wrapper chain still runs, with the mission hidden from it; only the base delivery update is skipped | jobs skipped the whole chain, which froze gvpoker's scenes (`test_gvpoker` HEAD: Gvidas never took the beer when a job had been offered after the errand) |
| `fixshader.js` | waits for look2's bloom import and draws the warm-up frame with bloom on | the 8 bloom programs linked at the first night (`noLateCompiles`) |
| `add_credits2.py` | ambient authors and one inspiration line added (see Credits) | |
| `weather2.js` | ice sky lookup through `w4D` (then removed with the ice) | |

Tests changed because behaviour changed on purpose:
- `test_world2` 'tracks': counts rut texels (weather2 replaced `uTrail`), runs `updateEnv` so cars stamp.
- `test_trees2`, `test_trees3`, `test_nature`: snow sets `W2.cover` (snow now lies). `test_trees3` shadow check compares with the
  same ground without crown shadows (an absolute brightness threshold moved with the tone curve).
- `test_cars4` recolourOnlyPaint: the paint mask is read with tone mapping off. It was the measurement, not paint: look2's curve
  keeps white under 247, so no pixel counted as mask (`paintPx 0`). Respray and paint colours are fine.
- `test_fixshader` maximaOwnEmissive: expected colour is look2's (linearised, x2.5).
- `test_goals` confettiGone: flushes pending achievement checks before starting the 3.3 s confetti (an achievement unlocked during
  the wait restarted it; legitimate).
- `test_weather2`: white-pixel threshold 150 under look2; ice checks and shots replaced by "pond stays water at -8 C";
  `test_water4`: ice check removed.

## Colour reconciliation: before/after

Tools: `work/v86/tools/views.mjs` (look2's views plus water views, full snow cover), `t3sweep.mjs`/`t3shots.mjs cmp2`
(crowns only), `diagN.mjs`/`diagC.mjs` (night pipeline toggles), `phone.mjs`, `run.mjs` (generic page job runner).
- Overall: `work/v86/shots/before/*.png` (v86 as first assembled) vs `work/v86/shots/after/*.png`, look2's own in
  `work/look2/shots/after/`. Sheets: `work/v86/shots/cmp_lk2.jpg`, `cmp_final1.jpg`.
- (a) water: `cmp_water2.jpg` (water4's own / before / after: river noon and dusk, small pond and big pond dusk).
- (b) crowns: `cmp_t3.jpg` (before), `cmp_t3b.jpg` (after, crowns only), `t3sweep/`; bushes `cmp_bushes.jpg`.
- (c) night: `diag/carN_sheet.jpg`, `diag/carN2_sheet.jpg` (pools off/on, headlights on: headlights were already white-grey),
  `diag/mainN2_sheet.jpg` (shopsigns view, brown sky before / blue after), `after_shopsigns/`.
- (d) snow and nature: `cmp_snow.jpg` (weather2's own vs v86), nature before/after in `work/v86/shots/t_final/nature/`.
- (e) phone: `work/v86/shots/phone/phone_{land,land125,port}.png`.

Owner items (before = `work/preview/raseiniai-preview.html`):
1. Fog over the big pond: `work/v86/shots/owner/sheet_pond_ba.jpg` (19:36 from two shores, 20:18); all views in `owner/before`
   and `owner/after` (`pond_<hour>_<shore>.png`).
2. Glitter: frames `owner/glint_{before,after}/glint_18.3_0..5.png` (camera sliding 6 cm a frame toward the sun),
   strip `owner/strip_glint.jpg`. Pixels changing by more than 60 between consecutive frames: 8193 -> 4116 per frame; mean
   frame difference 6.85 -> 4.06 (`tools/glint.mjs`).
3. Ice: `owner/ice_before.png` (the shore at +3 C with the ice he saw) and `owner/ice_after.png`.
4. Leaves: `tools/leaves.mjs` (60 s driving past the lime rows, October): leaves high in the air per second, before 47-128 every
   second, after 0 except one 12-leaf flurry.

## Tests (final out.html)

Final build (12:19, with the door-fix session's carentry/doors). Logs: `work/v86/tests/final/` (all suites, 11:42 build, which
differs only in carentry.js/doors.js) and `work/v86/tests/final2/` (every suite touching cars, entry or the player, re-run on the
final build). Earlier runs in `r1`-`r4`, `core`; v85 comparisons in `v85`. Runner: `sh work/v86/tools/tests.sh page tag suites...`.

| Suite | Result | Note |
|---|---|---|
| look2, trees3, bushes, water4, weather2, nature, police2, goals, jobs, ambient, shopsigns, interiors, fixshader | PASS | ambient: one random check (bird phrase count, stream gain racing the game loop) failed once in three runs, passed on rerun |
| carentry, doors, takepark, pad | PASS (final2) | failed on the 11:42 build while the door fix was half done. pad `keyboardIdenticalToUnpatched` differs by ~2 mm in 2 of 5 runs (two page loads not bit-identical in the car step; not the pad patch) |
| groundtex (base v84) | detail checks PASS, `mean_*` FAIL | the mean-colour checks compare against v84; look2 changes the whole frame on purpose. Passes on a look2-free page (weather2's run) |
| stutter | ran | see Performance |
| fight2, policehit, fightvox, drive2, jump, carsound, people, dialog, water3, gfx, fixgfx, facades, maxima, world2, drive3 | PASS | drive3 `pedCrossesBumps` now passes (police2). fixgfx smokeNoBlackQuads 0.30% (limit 0.5%) |
| perf | PASS | `level 5: no sun shadows` failed once: fixshader keeps `sun.castShadow` until the new programs are linked, and the check reads it at once; passed on rerun |
| gvpoker (HEAD test) | PASS, heard 35 | failed before the jobs fix (above); passes on v85 |
| trees2 | 1 FAIL (pre-existing) | `missingOrMoved 6`, same on v84 (trees3 report). Snow check passes with `W2.cover` |
| cars4 | `wheelsTurnAndSteer` FAIL (known flaky) | `recolourOnlyPaint` PASS after the measurement fix |
| mhchars | colour checks FAIL (pre-existing) | same as v84/v85 |
| fixground | stadium flicker FAIL (pre-existing, also v85); `sheet1` 3 "green" px | new: the teal sports-court surface at sheet1 now passes the green test under look2 (shot `work/v86/shots/t_core/fixground/sheet1.png`); no grass bleed |
| parked2 | `parkedCount` FAIL (needs a baseline file, pre-existing); `street/within60Drawn` 1 of 19 in 2 of 4 runs | flaky on v85 too |

## Performance (this Mac, M5 Pro, one session, ms per frame = 8 `gfxRender` then one 1 px readPixels, median of 10; boot = navigation to `#boot` gone)

Same session, load average 7-8 (`work/v86/tests/perf_final.txt`, tool `work/v86/tools/perf.mjs`; `work/fps.mjs` still waits for
`#loader`). Views: street = lime row at (-79,-536) by day, park = Raseinių parkas, night = Maxima at 23:00 with bloom,
snowy pond = Raseinių III under full snow cover.

| | v84 | v85 | v86 |
|---|---|---|---|
| boot to `#boot` gone (2 loads) | 4.3 / 4.1 s | 5.0 / 4.8 s | 4.8 / 4.9 s |
| street 720p / 1440p | 4.8 / 8.5 ms | 4.3 / 8.6 | 4.4 / 8.1 |
| park 720p / 1440p | 5.4 / 8.9 | 5.0 / 9.2 | 6.8 / 9.0 |
| night (bloom) 720p / 1440p | 5.2 / 8.4 | 4.5 / 8.3 | 5.2 / 8.0 |
| snowy pond 720p / 1440p | 4.3 / 7.4 | 3.7 / 7.5 | 5.5 / 7.3 |
| draw calls, park 720p | 915 | 857 | 1265 |

An earlier session on a busier machine (`perf2.txt`): boot 3.1-3.2 s (v84) against 4.3-4.5 s (v86); frames +0.5 to +2.3 ms at 720p.
The boot difference is fixshader's warm-up hold (by design: about 0.8-1.5 s of it is waiting for GLBs that used to arrive during
play).

Stutter (`work/stutter.mjs`, v85 / v86): frames over 50 ms 5 / 2, programs linked after boot 63 / 44, no page errors. v85's
hitches are all in the first 0.7 s after the boot screen; v86 has one 150 ms long task about 3 s after the police event, where
about 36 programs (every material type, depth variants included) link together. That pattern is a global define change, most
likely a perf2 auto quality step on this machine (fixshader compiles the new set in one synchronous `compile` call); not
verified.

v86 is not clearly heavier than v84 here: equal on streets and at night, +1.2 to +1.4 ms at 720p only where a big pond is in view,
and level at 1440p. Per-system costs measured by switching each off in one page (`work/v86/tests/costs720.txt`, `tools/costs.mjs`):
the pond mirror is the one real new cost (+1.9 ms and about +450 draw calls in the park view, a second scene render every other
frame); interiors +0.4-0.7 ms; jobs' props and ambient's blob shadows about +0.4 ms each in the park; leaf cards, nature, shop
signs and bloom are within noise. GTAO (old) is still the largest single cost at 3.7-4.9 ms. If perf2 needs to drop something
first: the pond mirror (move its cutoff from level 4 to level 1 or 2), then GTAO.

## Credits line (added in `add_credits2.py`, after Seascape and Poly Haven)

`Ambient sound: isaiah658 (birds), Wolfgang_ (crickets), Thimras (stream) on OpenGameArt (CC0); rooster by alys, Wikimedia
Commons (public domain) · Ideas from folio-2025 by Bruno Simon, slop-newyork by Mr.doob, Helsinki-rides by Matti Tynkä (MIT) and
interior mapping by Joost van Dongen`

## Known issues left

- The door/entry suites passed on the final build, but they changed while I was integrating; worth one more `test_takepark`/`test_carentry`
  run after any further change there.
- The late 36-program link (150 ms) about 3 s after the police event in `stutter.mjs` (see Performance).
- Card crowns under snow lean slightly blue on their shaded side; the ground snow is fine.
- Pond mirror: only the nearest big pond is mirrored, and its reflection still refreshes every second frame.
- Lamp pools are deliberately dimmer and paler than in v84 (a pale warm wash, not an orange disc).
- fixground's green-on-road check counts the teal sports court (measurement, not bleed).
- After a leaf flurry, a leaf the camera has driven past can hang in the air until the respawn picks it up (seconds).
