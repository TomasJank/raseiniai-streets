# defaults: better rules for the houses nobody described (Phase 2, 2026-11-24)

Phase 2 of `reports/Better houses without memory cost.md`: the ~5,300 houses with no hand description get rules instead of data.
Everything lives in `pipeline/kit.js` (a block before the kit's own `addBuilding` wrapper, plus two lines in its `buildWorld`
wrapper). `pipeline/add_kit.py` is unchanged; no other step file was touched; `work/test_kit.mjs` got a 7-line change (Tests).
No per-house data, no new step. Tools and the new test are in `research/prototypes/defaults/`.

## What changed
| rule | how | where it applies |
|---|---|---|
| Windows per wall | n = round(L / 4.2) (houses), floor(L / 5) (sheds, 0 = blank wall), garages none. Fitted to the 40 walls of described houses: the old one-per-3.2 m-bay rule was on average 0.7 windows too many (mean error 0.93); L/4.2 has mean error 0.55 and no bias. One-storey walls (whose windows `winFix` already sizes in metres, v73) spread the n windows evenly by widening the atlas bay: **no new triangles**, window size unchanged. Taller walls (2-3 storeys) keep their 3.2 m bays and their tested window size; the spare bays at one end (hash) take the blank tiles: one more quad per wall | 11,353 one-storey walls widened, 9,123 taller walls given a blank end, 707 shed/garage walls blanked |
| Attic window | one window (0.9 m) or, on wide steep gables, a pair (0.8 m) in each open gable triangle of a pitched house roof with a rise of 2.3 m+ and a span of 5.5 m+, 3 cm in front of the gable. An atlas quad in the merged mesh, so it has frame, glass and night glow like the wall windows. Not on gables between the rectangles of a split outline, not where a look blanks the wall (`faces`, `blankGable`), not where it does not fit under the boards | 4,362 windows |
| Front door and step | on the long wall (70 %+ of the longest) that faces the nearest street most (service roads and tracks count 15 m further), in the middle of a stretch with no window on any wall drawn on that line, inner stretches first; leaf 0.95 x 2.0 m with a light frame, 0.3 m above the ground, a concrete step 0.85 m deep; not where another building stands within 1.2 m in front | 4,929 houses |
| Garage doors | OSM `garage`/`garages`, cadastre garages (bld2 class g), and sheds of a garage's size (short side 2.8-4.6 m, long 5-8.5 m) whose short wall faces a road within 25 m (70 % of those). Rows (long side 9 m+ and twice the short) get one door per 3.3 m box on the long wall facing the road, both long walls when 9 m+ deep; each box its own colour | 1,190 doors |
| Shed door | other sheds (not greenhouses): a plank door 0.85 x 1.85 m on the longest wall, clear of windows | 1,970 |
| Roof boards | barge boards along the gable rakes (0.22 m) and fascia under the eaves (0.15 m), hanging from the roof edge 2 cm out; on every pitched four-corner roof the core draws, described houses included (except `halfHip`). Colour by hash: the roof's own colour darkened (70 %), dark brown (22 %), off-white (8 %) | 34,560 boards |

Described houses: a house with a KIT entry keeps every explicit value and gets no default window count, attic window or door
(test: its merged-mesh triangles hash identical with the defaults on and off, 44 of 44). It only gets roof boards, which are a
separate mesh. Houses with only a street look get the rules; what their look says still wins (`faces` and `blankGable` blank walls
stay blank and get no attic window, `balcony: true` keeps one window per bay, look colours and roofs untouched).
Kept: LiDAR roof shapes (the boards follow whatever roof the core drew, and are skipped when an inner step drew something else),
two-tone walls (the blank-end quad copies the wall's `tone` and `tex`), night glow, collision (doors and steps are not solid,
nothing changed in `hedgeSegs`/walls), and the `roofsRestOnWalls` sweep (passes, 477 houses, defaults on).

`window.__kitNoDef = true` before boot turns all of it off; `work/test_kit.mjs` sets it on the pages it compares with builds that
have no defaults (see Tests).

## How it is drawn
- Windows: the core draws each wall as two triangles from the start of the `addBuilding` call. The defaults' wrapper (inside the
  kit's, so kit extensions pass through it) checks those triangles are where the core puts them, then rescales u (one-storey) or
  moves the far corner in and appends one blank quad (taller). Anything an inner step drew differently is left alone.
- Attic windows are added when the house is whole (`facadeRec`), because a gable between two rectangles of a split outline is
  inside the house and must be skipped.
- Doors, steps, garage doors and boards need the street network, which exists only after the world is built, and are many small
  parts: they go into one `InstancedMesh` (`def_quads`: a unit quad, 2 triangles, stretched by its matrix into any parallelogram;
  a step is four of them), `MeshLambertMaterial`, instance colour, no shadow cast, receive shadow, static matrix.
  Instancing keeps a part at 76 B instead of ~200 B per triangle in the merged mesh.

## Numbers
All on the final build (`build.sh` chain with this kit.js, page `/private/tmp/claude-501/defaults-agent/defaults.html`) against
the same chain before (= v75, byte-identical to `work/build/v75.html`). Two builds are byte-identical.

| | before | after | change |
|---|---|---|---|
| merged building mesh | 212,558 tris, 43.36 MB of arrays | 239,528 tris, 48.86 MB | +26,970 tris (+12.7 %): 18,246 blank-bay quads, 8,724 attic window quads; +5.5 MB (held in JS and on the GPU, until `slim` quantizes it) |
| instanced parts (`def_quads`) | none | 68,490 quads = 137k tris, one mesh | 34,560 boards, 4,929 doors with frame and 4-quad step, 1,190 garage doors with frame, 1,970 shed doors; 76 B each = 5.2 MB |
| meshes in the scene | | | +1 (no shadow cast; drawn in the main and AO passes) |
| draw calls, start view (`test_perf`, one render, traffic hidden) | 615 | 607 and 611 (two runs) | within the run-to-run noise of about 5; budget 620 |
| triangles per frame, start view | 5.05 M | 5.11-5.12 M | +1.3 %; square view 4.73 to 4.80 M, park 5.80 to 5.88 M |
| page | 32,065,431 B | 32,079,432 B | +14,001 B (kit.js block 13.9 KB, of it 2.7 KB comments); no data |
| JS heap after a forced GC (`mem.mjs`, Metal) | 435-438 MB | 457-464 MB | about +25 MB |
| raw JS heap 2-12 s after load (what `fps.mjs` prints as `mem`) | 440-465 MB (once 730) | 802-833 MB (once falling to 480) | see Risks: garbage V8 has not collected yet, not retained memory |
| fps (`fps.mjs`, Metal, vsync cap) | 60.3 | 60.0-60.3 | none measurable on this Mac |
| load to loader hidden | 4.9-5.0 s | 5.4-5.5 s | +0.4-0.5 s; the defaults' own code takes 60 ms of the 4.2 s `buildWorld` (walls 12, roofs 10, attic 4, doors and meshes 33 ms) |

Counts: 11,353 one-storey walls spread, 9,123 taller walls given blank end bays, 707 shed and garage walls blanked, 4,362 attic
windows, 4,929 front doors, 1,190 garage doors, 1,970 shed doors, 34,560 boards; 5,411 buildings changed in the merged mesh.

## Shots
Same cameras, before (v75 chain) | after, in `research/prototypes/defaults/sheets/` (views `views_all.json`, made with
`shots.mjs` and `pair.py`; raw frames in `/private/tmp/claude-501/defaults-agent/shotsF/`):
- `vysniu.jpg`: Vyšnių g. at house5a (front-right, along the street, the drive side, c1580 next door), `vysniu_aerial.jpg`.
- `vilniaus.jpg`: c2464 and c2463 (described, so only roof boards change) and the street at night (attic windows glow).
- `maironio_vytauto.jpg`: Maironio c2707, c2713, Vytauto Didžiojo c3446, c3451 (owner-reviewed, described: boards only).
- `village.jpg`: Alyvų g. (two views), Pievų g., Dubysos g.
- `garages.jpg`: the garage cooperative rows (c2229, c2237) and a single cadastre garage.
- `close.jpg`, `close2.jpg`: undescribed houses close up (c4718, c935, c6094, c3976, c197, c3761).

What reads better: the long one-storey walls lose one window in three and get evenly spaced, the two-storey ones get a blank end
bay (a staircase or bathroom side) instead of a window in every bay; gables are no longer blank; nearly every house shows a door
and step from the street; roofs have an edge instead of a paper-thin line; garage rows finally look like Soviet garage
cooperatives (one coloured door per box). Vyšnių g. next to house5a reads closer to the benchmark (door, attic window, edged roof)
but still lacks its weathering, contact shadow and real recesses (Phases 1 and 3).

## Tests
Run on copies of the final page in the scratch dir, one page at a time, Metal:
- `research/prototypes/defaults/test_defaults.mjs page page2` (new): PASS. Two builds identical; no errors, no new warnings;
  the 44 described houses' merged-mesh triangles identical with the defaults on and off; window count rule on all 29,221
  undescribed house walls it applies to (count read back from the drawn atlas u span); every one of the 4,929 doors stands
  4.5 cm in front of a wall facing the same way and clear of every window on it (barycentric u at the door, coplanar walls of
  other rectangles included); all 4,362 attic windows 3 cm in front of a gable triangle; one extra mesh, no shadow.
- `work/test_kit.mjs` (updated, see below): PASS, all 15 checks incl. `roofsRestOnWalls` (477 houses, defaults on) and the frozen
  fixture `oldDescriptionsUnchanged` (40 of 40).
- `test_perf`: ALL PASS on the rerun; the first run failed only "4x slower CPU: automatic level steps down to 2 or more within
  25 s" (got level 0), a timing check under CPU throttling that windows.md also saw fail once; the budget checks passed both times.
- `test_streets` PASS (14 streets, no errors), `test_solid` all passed, `test_facades` PASS (6 fx draw calls unchanged),
  `test_house5a` PASS (all 10), `test_bld2` PASS (all 17, garage row still windowless).
- `test_tex`: all texture checks PASS; "two builds are byte-identical and match the page" FAILS on the unchanged v75 page too
  (it expects tex to be the last step; house5a.md notes the same), so not caused here.

Change to a test: `work/test_kit.mjs` now sets `window.__kitNoDef = true` on the pages it compares with builds that have no
defaults (base, kit page, fixture pages), and leaves them on for the `roofsRestOnWalls` sweep (7 lines). Without it
`housesWithoutKeysUnchanged` and `cost` fail by design, because every undescribed house changes.

## Risks
- **Raw JS heap.** `fps.mjs`'s `mem` reads 802-833 MB after instead of 440-465 MB. After a forced GC the difference is about
  25 MB (the merged mesh's +5.5 MB arrays, the instance buffers and noise). The rest is garbage from the whole load that V8 has
  not collected yet: allocation sampling shows the load allocating several GB in both builds and the defaults adding about
  75 MB of it; switching individual parts off flips the raw reading between ~450 and ~800 without a matching change in what is
  allocated or kept (attic pass off: 450; attic pass on with its quads skipped: 756). So it is GC timing, but it is reproducible
  on this chain, and a weak PC with less headroom may feel it. Worth re-measuring after `slim` (which changes the mesh arrays).
- Load +0.4-0.5 s on this Mac, though the defaults' own code takes 60 ms; most of it is probably that same GC difference.
- The instanced parts are one town-wide mesh (137k triangles, culled only as a whole); `slim`'s chunks do not cover it. If
  weak GPUs struggle, it can be split per chunk or hidden past ~150 m in the same way.
- Fascia on flush (no overhang) roofs hangs over the wall top; with a very pale roof its darkened colour still reads as a light
  band (green shed at Maironio g. in `maironio_vytauto.jpg`).
- Garage guess: sheds of garage size facing a road within 25 m get a garage door; some will be saunas or garden sheds.
- Doors go on the street side by rule; on squarish houses that can be the gable end, and many real entrances are on the yard side.
- Window counts now differ from the per-bay rhythm `buildFacadeDetails` assumes for automatic balconies; those only go on 4+
  storey buildings and `balcony: true` looks, which the rule skips, so nothing misaligns today.
- Other steps that wrap `addBuilding` and draw walls differently are detected (triangles not where the core puts them) and left
  alone; a future step that changes the core's wall order would silently switch the window rule off for its buildings.

## What still needs per-house data from Tomas
- Ridge direction where the LiDAR has no fit: attic windows and boards follow the drawn roof, so a ridge 90 degrees off puts the
  attic window on the wrong wall, as the kit reports found. This is now more visible than before (a blank gable hid it).
- Which wall has the door. The rule picks the street-facing long wall; many Lithuanian houses have the entrance on the yard side,
  on a gable end or in a porch. Squarish houses (both sides within 30 %) can get the door on the street gable.
- Real window counts and blank stretches: the rule matches the described houses on average (L/4.2), not each house; blank bays sit
  at a hashed end.
- Which sheds are garages: the size-and-road guess will be wrong for some saunas and garden sheds, and miss garages set back.
- Porches, verandas, extensions: not attempted by rule (kit keys exist for described houses).
