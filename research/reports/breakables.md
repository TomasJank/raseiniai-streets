# breakables: fences you can drive through, yard and street things that go over (2026-11-27)

Owner: "I should be able to break fences near houses and some other objects."

Files: `pipeline/breakables.js`, `pipeline/add_breakables.py`, `pipeline/breakables/` (5 clips, `make.py`, `SOURCE.md`),
`work/test_breakables.mjs`, `work/breakables/build.sh` (v86 order with `crashsnd breakables roadpaint fixshader` at the end, from
`work/v85/out.html`; `sh work/breakables/build.sh <abs>/out.html [nobreak]`). Page +45 KB (25 KB JS, 20 KB clips). Two builds are
byte-identical. Runtime wraps only (`buildExtra`, `collideCar0`, `landHit`, `updateFalling`, `cxInit`); no other step file edited.

## Map: where fences and small objects come from and how they collided (before)
| source | drawn as | collision |
|---|---|---|
| Generated garden boundaries (v37 town code, `boundary()`) and OSM barrier lines: picket 6,123 segs, wire mesh 3,861, hedge 4,463, wall | merged double-sided quads (`FP` picket, `FM` wire; one quad per segment, OSM lines up to 227 m), hedges as props2 plant pieces, walls as boxes | one wall per segment in the 8 m `walls` grid (`world.hedgeSegs`, 5-value entries) |
| Street-file fences (`STREETS[].fences`): picket 115 runs, mesh 88, hedge 87, wall 12, panel 5, slat 2 | picket/panel: props2 model panels (`fpicket_477`, `fpanel_470`); mesh/slat: unit-box instances running the whole segment (boards, rails, transparent wire), posts, plinths; hedge: props2 plants | one wall per polyline segment (up to 73 m) |
| House models (gvhouse, aivhouse, house5a) | parts of the GLB | the model's own wall list |
| props2 street furniture and yard things: benches 188, bins 122, planters 11, mailboxes 286, log piles 305, playgrounds 66, shelters 8, lamps, signs, bollards | InstancedMesh per model per 200 m cell | knockables (`snap`, fall over: signs, bollards, lamps, mailboxes, park bins) or round props / walls |
| objects step: garden tables 479, rain barrels 820, gas bottles, hoops | InstancedMesh per model, culled by `objCull` | `p2Solid` walls/props |

## What changed
**Fences.** At `buildExtra` every breakable fence wall is replaced in the grid by pieces: generated picket and wire segments longer than
1.6 m are cut to ~1.25 m, street-file segments to their props2 panel width (picket 2.2 m, panel 1.5 m) or ~2.5 m (mesh, slat). Their
drawing is cut to the same pieces: the merged quads are re-laid in ~1.25 m quads that follow the ground (a 227 m quad used to float), the
long street boxes are re-instanced per piece (same mesh count, same materials). 15,129 pieces (picket 10,701, mesh 4,343, panel 73,
slat 12); 49 have nothing drawn on them. Jump tops carry over (`jt`).
- The player's car hitting a piece with more than 3.3 m/s (12 km/h) closing speed breaks it before the old collision runs, plus the
  nearest pieces until the gap is `1 + 0.12 (v - 3.3) sqrt(mass/1300)` m (1 m at a crawl, 3 m cap); the car's own width then takes out
  what it still touches, so real gaps are 2.4 m (picket, mesh), 2.6 m (slat), 4 m (three 1.33 m panels). Slower, it is a wall as before.
- Slowdown once per run into a fence, divided by sqrt(mass/1300): wire 7%, picket 10%, slat 21%, concrete panel 33% (+ a little damage).
  Brick/stone walls (street `wall`, generated `wall`, church wall, cemetery) stay solid.
- Merged quads drop to jagged 10-35 cm stubs (UVs cut too, so the picket stubs are picket feet); panels and boxes go; broken post stubs
  stand at the ends of street-fence pieces. Debris per piece (half on phones): picket 3 pickets + rail, wire 1 mesh panel + post, slat 3
  boards + post, panel 2 slabs + post; thrown along the car, spinning, bouncing, sliding, then laid flat and left until the piece returns.
- On foot, a kick (Z) with no one in reach breaks a picket within 0.75 m.
- Hedges never break: the player's car passes through (the hedge's wall is moved aside for that collision call only), its speed is capped
  at 70% on entry and the cap falls 3 m/s² while in the leaves (floor 3 m/s), with a leaf puff, falling leaf chips and a rustle.
  On foot and for traffic the hedge is still a wall.

**Other things** (contact at more than their speed, player's car): benches, street bins (the non-knockable ones), garden tables, rain
barrels tip over (onto the edge they are pushed over, sliding; bins and barrels roll, bins spill litter); planters shatter (shards, soil,
leaves; pot clip); log piles scatter as logs; the two swing models wobble and stay solid. Their colliders leave the grid while down.
Existing knockdowns (signs, bollards, lamps, mailboxes, park bins) are unchanged. Kept solid: lamp posts, trees, walls, buildings,
dumpsters, wells, kiosks, shelters.

**Persistence.** A broken piece or item comes back after 240 s once out of view (frustum test) or as soon as the camera is 150 m away,
never within 8 m of the player; its debris goes with it. ("3-5 game minutes" is 2-3 s at 40 s per game hour, so I read it as real minutes.)

**Witnesses.** A pedestrian within 30 m who can see the spot (in front of him or within 8 m) makes the break cost 0.25 heat through
`addHeat` (police2 turns it into a pending report), at most once per 3 s; the nearest within 22 m shouts a fitting line from react's
voiced pools (e.g. "Žmonės, kvieskit policiją!", "Policiją kviesiu, chuligane!") through `reactSay`.

**Sound** through crashsnd's `cxPlay`: wood (picket, slat, bench, logs, table: new `wood` clips), wire and metal things `pole`, concrete
panel `wall`, planters `pot` (new). The new buffers are non-enumerable on `CX.buf` so crashsnd's own clip count stays 15.

**Collision grids.** Only the shared `walls` and `props` grids change, so peds (`pedPush`), the jump code, line-of-sight and traffic see
gaps at once. pedbush's people-only grid holds leaves and house-model boxes, none of which break, so it needs no update.

## Numbers
| | |
|---|---|
| picket 20/40/60 km/h (real W held, contact 21/37/57) | gap 2.4 m, speed -10.4%, crossed, debris settled, sound wood |
| wire mesh | gap 2.4 m, -7.3%, crossed, pole |
| slat (only fence of its kind with open ground on one side; a house wall is behind it) | gap 2.55 m, -21%, car stops at the wall behind |
| concrete panel | gap 4 m, -33.5%, crossed, wall |
| hedge at 30 km/h (W held) | 32 -> 15 km/h in the leaves, through, hedge still in the grid and solid on foot |
| 8 km/h into a picket | no break, car stopped |
| `bkUpdate` with 44 pieces flying | 0.006 ms |
| `collideCar0` per call, player's car vs other | 3.1 vs 1.8 µs (about 6 calls a frame: under 0.01 ms) |
| render, 30 broken pieces in view, debris meshes on/off (median of 31, 3 pairs) | 10.8/11.3, 12.8/11.2, 11.0/11.6 ms: within noise |
| draw calls | +2 (debris boxes, wire panels) +2 shadow; fence meshes unchanged in count |
| phone | 48 + 6 debris pool, half the pieces per break, no debris shadows |

## Tests (all on `work/breakables/out.html`)
- `test_breakables`: PASS. Each of picket, mesh, slat, panel at 20/40/60 km/h driven with real key presses (car placed 4.6 m off a piece
  with open ground found in the page, W held): gap, pieces out of the grid, a ped can stand in the gap, debris settled flat, crossed,
  sound type; slowdown ordered mesh < picket < slat < panel; witness heat + shout; 8 km/h stays solid; not restored while in view,
  restored (walls, quads, debris) once 200 m away; hedge push-through; items (tip/shatter/scatter/wobble + restore); kick; clips decode;
  grid consistency (no long original fence wall left); cost; phone context.
- `test_pedbush` all passed, `test_props2` all PASS (two builds byte-identical), `test_crashsnd` PASS, `test_police2` PASS,
  `test_drive2` no failures, `test_fight2` PASS. `test_policehit`: `towInRealFrames` fails, and fails the same way on the same build
  without breakables (`nobreak`), so it is not this step.

## Shots (`work/breakables/shots/`, looked at)
`<kind><kmh>_a.jpg` / `_b.jpg` before and 2.6 s after for picket, mesh, slat, panel at 20/40/60; `picket40_seq00..`: frame sequence of
a picket fence break (`sheet_picket40_seq.jpg`); `hedge30_seq..` (`sheet_hedge30_seq.jpg`); `sheet_before_after_40.jpg`. Camera fixed on the
far side of the fence. A dark shape at the top of the slat and panel views is something above the camera at those spots, not this step.

## Not done / limits
- House-model fences (Gvidas's, Aivaras's, Vyšnių g. 5A) are part of their GLBs and stay solid.
- Bus shelter glass: the pane is part of the shelter model and cannot be removed, so no shatter; crashsnd already layers glass on hard hits.
- Existing knockdowns (signs, bollards, lamps) still never come back, as before.
- Only the player's car breaks things; traffic and cops do not.
- A generated fence piece lying within 0.35 m of a street-file fence can take that fence's post or panel with it when it breaks.
- Leaf chips are small green boxes, not trees3 card material (kept cheap).
- Nobody has listened to the clips (no audio output here): chosen by title and envelope like crashsnd's.

## Credits to add
None required (CC0): "Break sounds: NeoSpica, DeltaCode, Bertsz, anna_bliss, Fission9 on freesound.org (CC0)" if the credit list
names CC0 authors as crashsnd's does. Sources in `pipeline/breakables/SOURCE.md`.
