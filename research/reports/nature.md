# nature

Splice `pipeline/add_nature.py` inserts `pipeline/nature.js` before `// ---------- boot ----------` (works on `work/round/base.html` alone). Test: `work/test_nature.mjs out.html base.html`. Shots: `work/nature/shots/{before,after}_*.png`.

## What changed
- **Clumpy grass** (always on): `buildGrass` is wrapped and the blade shader patched. Blade height is multiplied by `noise(0.03/m, plus a 0.11/m octave) + .5`, and colour moves between a darker and a yellower green by the same noise.
- **Wildflowers, May-Aug**: one camera-wrapped mesh of 10000 crossed cards (2500 PHONE), 32 m radius, `MeshLambertMaterial` so they take the sun shadow map, night and rain like the grass. They stand only where the grass map says grass. Patches (about 8 m, ~40% of the lawn) come from a 0.13/m noise; they are also dense along the edge of the grass map (4 samples 2.5 m out hit non-grass: walls, fences, paths, roads). Nearest ones 25% smaller, far ones fade between 10 and 22 m. Mix: May 80% density, mostly dandelions; June-July white daisies, blue cornflowers, some dandelions, red poppies only in edge zones; August 50% density. Vanish under snow. Off on perf 4+.
- **Fireflies**, June-August, tod 22-3, no rain or snow: 44 additive points (14 PHONE) around the up to 6 `w4Ponds` within 150 m, blinking.
- **Dawn mist**: three soft planes per pond within 260 m, tod 4.3-7.2, only below about 10-14 C and without rain. Opacity at most about .2. Off on PHONE and perf 4+.
- **Autumn leaves**, September-November: 4500 instanced leaf quads (1000 PHONE, half at perf 4+), 0.14-0.25 m, brown/ochre/rust with a few gold, Lambert-lit with shadows, in a 26 m window. 30% spawn within a few metres of real trees (`world.treeData`, offset downwind), 12% of those fall slowly from the crown. The rest spawn on paved ground (`world.ground()==2`), half of them along kerbs. A car above 1.2 m/s within 2.5 m pushes and lifts them; they tumble and settle. Teleports refill the whole window. Hidden under snow.
- Month comes from `natMonth()`: `NAT.m` if set, else `new Date().getMonth()`. One wrapper of `updateGrass` drives everything.

## Measured (Metal, 1280x720, median of 7, park by the 582,85 pond; GPU frame incl. grass update and readPixels)
| view | before | after |
|---|---|---|
| park, July noon (flowers) | 20.9 to 22.4 ms | 19.8 to 21.9 ms |
| street, October (leaves) | 21.0 to 23.9 ms | 19.8 to 23.7 ms |

Earlier runs of the first version: after was 1 ms faster, equal, and (last run, other agents loading the machine) 17.1 vs 22.8 ms park and 17.2 vs 26.9 ms autumn. The numbers swing by 5 ms between runs, so a real cost of a few ms from 4000 flowers or 480 leaves cannot be excluded; rerun on a quiet machine. The `updateGrass` wrapper alone, flowers hidden by CPU side: 0.01-0.02 ms.

## Tests
`test_nature` PASS: flowers only May-Aug, snow uniform wired, fireflies on a summer night only, leaves populate / are lifted by a car at 12 m/s / settle / absent in June and under snow, mist at dawn only, no page errors. `test_fight2`, `test_policehit` PASS, `test_world2` no errors (exit 0) on out.html.

## Tried and dropped
- Fireflies "over parks": there is no CPU grass classifier (the grass map lives on the GPU), so they stay at ponds.
- Poppies at real field edges: no data, they follow grass-map edges instead.

## Limits
Flowers are only near the player (grass map is 140 m wide, 40 m used). Leaves react to cars only, not pedestrians. Leaves lying on shadowed grass are dim and hard to see; the clearest piles are on roads and kerbs.

## Integrator notes
Wraps `buildGrass` and `updateGrass` (rename-free, chained). Needs `w4Ponds` from water4 (falls back to nothing if empty). Uses `world.ground`, `world.surf`, `ENV.snow`, `ENV.night`, `weather`, `PERF.level`, `PHONE`. No credits needed (no third-party code or textures; ideas from folio-2025 Flowers/Leaves/fireflies rewritten from scratch).
