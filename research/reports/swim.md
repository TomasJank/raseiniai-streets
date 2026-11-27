# swim: swimming instead of drowning, cars that float and sink, streams in carved channels (2026-11-27)

Files: `pipeline/swim.js`, `pipeline/add_swim.py` (new step `swim`, after every step up to roadpaint and before fixshader),
`work/test_swim.mjs` (new), `work/test_water3.mjs` (updated to the new behaviour). `pipeline/water3.js` and
`add_water3.py` are unchanged: water3 runs inside v85, so the new behaviour wraps it at runtime from `swim`.
Build: `work/swim/build.sh` (= `work/v85/out.html` + look2 trees3 bushes water4 weather2 nature police2 carentry doors pad
goals jobs ambient shopsigns interiors partywall credits2 start fun crashsnd roadpaint, saved as `work/swim/base.html`, then swim
and fixshader into `work/swim/out.html`). Two builds are byte-identical. Page +41 KB (36 KB code, 5 KB piped-stream data).

## What happened before (recorded with real key presses, `work/swim/shots/before_*`, sheets `sheet_before_*.jpg`)
- **Walking into the town pond (Raseinių III):** the player walks *on* the water surface at full speed. 1.2 m from the bank
  he flails for 2.2 s inside a flat white ring, the screen fades and he wakes on the bank, with toast "Drowned" and
  the achievement "Nepaplaukė".
- **The river (the widest stream, 5.4 m):** a flat blue ribbon lying on the grass. He walks across it as if it were a rug.
- **Driving in at 20 and 60 km/h, by day and night:** the car glides on top of the water, a flat white ring appears, toast
  "Sunk / Cars can't swim", it slides under in 3.2 s, the screen goes black and he wakes at the hospital with a bill. The car is
  towed there.
- **Bail-out:** he is thrown onto the bank. The car rolls on, and in it goes the same way.

## Swimming (part 1)
- **Depth.** water3 only measures the distance to the bank. Depth is now `min(cap, 0.12 + 0.45 × distance)`, where the cap
  is `sqrt(area)/16`, clamped to 1.6-3.6 m (so the town pond has 3.6 m in the middle). This depth drives wading, swimming, the
  car's resting depth and the bottom under a wader's feet.
- **Wading (0.25-1.1 m):** the walk slows to 0.5× at 1.05 m. The body is lowered so the feet stand on the modelled bottom and
  the water line moves up the legs. Every step leaves a ripple and a splash sound. In a stream channel the same happens; the
  carved ground already puts the feet on the bed.
- **Swimming (deeper than 1.1 m, back to wading under 0.95 m):** the body floats at the surface.
  - **Speed:** 1.3 m/s, 2 m/s with Shift. Breaststroke surges in the pull and glides after the kick. Turns are faster when
    slow. The pad stick works too.
  - **Pose:** there is no swim clip. The clip lists were checked: the game's 24 UAL clips (`clips.glb`), the 24 townsfolk
    clips and KayKit (22) have none. The UAL source zips are no longer on disk, but UAL1 is believed to have
    `Swim_Fwd_Loop`/`Swim_Idle_Loop`, a possible upgrade later. So the pose is procedural, on the MakeHuman bones and after
    `mhPose`:
    - the body is pitched 1.3 rad, the back arched and the head lifted, with the neck at the water line;
    - the breaststroke arms follow a phase: glide, pull out and down, hands meet under the chin, shoot forward;
    - the frog kick follows the arms;
    - with no input he treads water: upright, arms sculling, legs cycling.
    The stroke rate follows speed. He bobs on the ripples.
  - **Surface effects:** a ripple ring at each shoulder on every stroke, a wake ring behind every 0.5 s, and a stroke
    sound through the game's `burst`. The rings come from a pool of meshes, dimmed at night.
  - **Camera:** it follows the water line, not the DEM, and is clamped 0.4 m above any water it is over, so no underwater
    tint was needed.
  - **Strength:** about 300 m of breaststroke, a third of that flat out, and 1.6× faster in water under 4 °C. A bar shows
    while swimming. At 25% the toast reads "Pavargai". When it is spent: "Nebeturi jėgų", 0.6 m/s only. Only after 25 s
    spent *and* more than 6 m from a bank does he go under, through water3's own sequence (flail, fade, wake on the bank).
    It refills on land.
  - **Getting out:** a bank more than 1 m above the water stops him ("Per aukštas krantas", swim to a lower spot). A wader
    cannot step out onto a bank more than 0.9 m up.
- **Fights pause in deep water:** foes in `fight` mode hold and face him, and `attack` and `startDodge` are ignored while he
  swims. **Police** never drive from land into water (`driveCop` is reverted at the edge), and `bustT` is held at 0 while
  he swims. Wanted decay is police2's own and is untouched.
- **Saves:** `stSnap` never writes a position in water. It uses the last dry spot (else `w3Home`), and a sunk car is not
  kept. `stRestore` moves an old wet save to the bank.
- **Achievement:** "Nepaplaukė" (drown) is now **"Perplaukė – Perplauk didįjį tvenkinį"**, in group `swim` with the same
  heading as before. It counts when he gets out of a pond over 20,000 m² (bounding box) at least max(120 m, 0.4 × its
  diagonal) from where he went in. Drowning no longer counts, and the count stays 36.

## Cars (part 2)
Every car in water (the player's, traffic, police, abandoned) runs one sequence. Its `c.sunk` holds a dummy whose clock is
wound back every frame, so water3's 3.2 s timeline and every other `c.sunk` check leave it alone.
- **Entry:** a splash ring, and spray particles in proportion to the impact (`hypot(speed, vertical speed)`): about 100 at
  60 km/h, launched up to 8 m/s. A splash sound, and shake for the player. The engine dies (`c.dead`, so carsound stops),
  with a gurgle of low tones and filtered noise.
- **Float and sink:** buoyancy `sub × (2.6 − 1.9 × fill)`, where `fill` reaches 1 at 5.5 s, with water drag. The car
  first floats with about 0.6-0.8 m of its base under the surface, the nose goes down (front heavy, up to 0.42 rad) and it
  sways. The glide decays at 1.3/s.
  - 60 km/h into the town pond: floating at 1 s, roof under at 4.8 s, on the bottom (2.6 m) at 6.4 s.
  - Ripple rings every 0.9 s. Bubbles break the surface over the car: 6-22 per second while it fills, a burst when the roof
    goes under, then fewer for 13 s.
  - In shallow water it rests partly visible, roof out.
- **Night:** the headlights glow through the water. An additive patch sits on the surface ahead of the nose and grows with
  depth, the player's lamp spots dim under water, and both flicker and fade over about 7 s.
- **The player:** E while it floats gets him out through the door (carentry's slide) into the water, swimming. If he stays,
  once the roof is under (or 8 s on the bottom of a shallow pond) `enterExit()` pushes him out at the surface over the car,
  swimming, with "Išnėrei – Mašina liko dugne". No hospital, no teleport, no fade, and wanted is untouched. A sinking car
  cannot be re-entered. A car driven into water under 0.45 m deep drives on with drag and wheel spray.
- **Traffic and police:** police leave `cops` at once (police2 sends a new unit). Every sunk car stays on the bottom.
  Once it has lain 40 s and is out of view (more than 70 m away and not in front of the camera), or after 240 s, traffic
  comes back on a street 150 m+ away (water3's `w3Place`) and anything else is removed. The headlamp pair is parked in the
  scene first (fixfreeze's rule).
- **Stunts and GPS (fun):** sinking waits until the car is not airborne (`ride.air`), so a jump lands first. GPS is
  untouched.

## Streams (coordinator's item)
- **The park spot** (77, −209, south of the centre; a 3 m OSM stream across the lawn and under the paved paths): the flat
  ribbon on the grass is gone. Most of that stretch runs under the paths, so there is now plain lawn with concrete culvert
  mouths where the stream comes out. Past them it runs in a channel.
- **Channels:** every OSM stream, ditch or drain and every cadastre stream under 8 m (the 8 m+ rivers keep their sheet,
  and phones keep all ribbons) is cut into the ground:
  - The water sits 0.38 m (ditch), 0.48 m (stream) or 0.6 m (cadastre 3.5 m+) below the banks, and never climbs downstream.
  - The banks slope 1:2 and are coloured wet mud, then bare earth, then grass. The outer grass reaches over the cadastre
    channel's full width, which the ground photo map paints pale.
  - `GY` is lowered to the same profile (an 8 m CSR grid, 0.04 µs per call), so walkers and cars step down into it.
  - Widths: OSM stream 2 m (2.6 m if named), ditch and drain 1 m. The cadastre keeps 0.45 × PLOTIS.
  - Reeds (instanced, swaying, up to 5000) stand along the banks.
  - No grass blades or flowers grow in the cut: the footprint is on layer 7, which the grass map sees.
- **How the ground gives way:** every `grainShader` material (ground, grass sheets, paving) discards fragments over the
  channel footprint. The footprints are read from a top-down 2048² R8 mask (4 MB) that spans 1 km around the camera, with
  0.5 m texels, and is re-rendered every 200 m. The real bank meshes show through, so the near bank hides the far water as
  a groove should.
  - Tried first and dropped: drawing the channel pulled toward the camera by its depth under the ground. It drew through the
    near bank and the paving and read as a flat brown band.
- **Culverts:** there is no channel under roads, paths or buildings (within road half-width + half channel + 0.8 m) or
  where the cadastre has the stream piped (`GKODAS …op0`, 81 stretches embedded by `add_swim.py`). A concrete headwall with
  a dark pipe mouth stands at each end.
- **Not available:** `width`, `tunnel`, `layer` and `intermittent` are not in `rasData`. The tag table keeps only
  name/waterway, and Overpass was at capacity, so it could not be refetched. Widths therefore come from the waterway type,
  and culverts come from geometry plus the cadastre's pipes. There is no seasonal dry bed. Brown shallow edges were
  dropped: the channel water uses `waterMat` itself (same program, shading untouched).
- **Size:** 22,417 segments (about 56 km). Banks are 296k vertices (indexed), water 134k, reeds 5000 instances. That is
  +0.41M vertices on a 5.27M-vertex world.

## Numbers (Metal, M-series, 1280×720, median of 25 `gfxRender()+finish`, two alternating runs)
| view | before | after |
|---|---|---|
| park stream | 7.2 / 6.1 ms | 4.7 / 3.9 ms (noise; the stretch in view is now mostly lawn) |
| 5.4 m river | 3.4 / 2.1 ms | 2.0 / 2.0 ms |
| town pond | 4.4 / 3.5 ms | 4.2 / 3.0 ms |

JS costs:
- `walk()` while swimming: 0.0024 ms.
- A sinking car's tick: 0.0025 ms.
- `GY` with the carve: 0.04 µs per call.

The build adds `swChanBuild` at boot (not timed separately; the build was not visibly slower).

## Tests
- `node work/test_swim.mjs work/swim/out.html`: **PASS**, 14 checks:
  - wade (2.36 m/s vs 3.3 on land, body 0.96 m down) then swim at 1.11 m, never drowning;
  - 1.29 / 1.99 m/s, pitch 1.30 rad, neck +0.09 m, head +0.15 m, pelvis −0.14 m, camera 1.8 m over the water;
  - strength warning at 25%, 0.6 m/s spent, goes under only when forced far out, wakes dry;
  - foes wait and swings are ignored;
  - the save is dry;
  - the achievement is renamed and swimming across counts once;
  - 60 km/h drive-in: 100+ spray particles, floats −0.62 m at 1 s, nose 0.42 rad, under at 4.8 s, rests exactly on the
    bottom, the player is swimming 0.9 m from it;
  - removal out of sight;
  - E while floating gets him out swimming;
  - traffic sinks and comes back on a street, the police unit leaves the chase, a cop stops at the bank;
  - the night lamp glow rises and fades;
  - streams: 22,417 segments, 92% of sampled channel points carved, none carved on roads, mask present;
  - costs;
  - no console errors.
- `test_water3`: **PASS**. Its three drowning and sinking checks were rewritten: wade then swim, never the old drowning;
  placed deep he swims, and when spent and far out goes under and wakes on dry land; traffic, police and abandoned cars
  sink, rest, then are respawned or removed.
- `test_fight2`, `test_start`, `test_doors`: PASS.
- These fail on `work/swim/before.html` too, so swim does not cause them:
  - `test_policehit` `towInRealFrames`: the test was updated with the debug agent's fixfreeze change, which v85 does not
    carry;
  - `test_goals` `tables`: 36 achievements against a cap of 35, which start and fun already reached;
  - `test_carentry` `firstFrameOnFootIsTheMannequin` and `headUnderRoof`: the base fails these plus five more.
- `test_water4` fails by design on its merged-mesh checks: the triangle count drops from 267,861 to 181,185 and "rivers
  flow" finds nothing, because the stream ribbons now live in the channel mesh with their own `aFlow`. Its mirror-render
  count compares against a base that has no mirror either. Its other checks pass. The counts and "rivers flow" should move
  to the channel mesh; I did not edit that test.
- Logs: `work/swim/tests/`.

## Shots (`work/swim/shots/`)
- Before: `before_{walk_lake,walk_lake_n,walk_river,drive20,drive60,drive60_n,drive60_bail}_NN.jpg`, sheets `sheet_before_*.jpg`.
- After, the same scenarios: `after_*`, sheets `sheet_after_*.jpg`. Plus `after_swim_{side,front,night}` (close orbit
  camera), `sheet_pose_nowater.jpg` (the stroke with the water hidden: glide, pull, kick, front, treading) and
  `streams_before_after.jpg` (park, road crossing, second path, river; before left, after right). `after_stream_*.jpg`
  are single frames.

## Known limits
- Streams are visible only within the 1 km mask window; past 500 m they are hidden by the uncut ground. At that distance a
  2-3 m stream was a pixel or two. Mask edges step at 0.5 m.
- GTAO's normal pass does not see the cut, so the groove gets no ambient occlusion.
- An NPC driver does not swim out of a sinking traffic car: the car just sinks.
- The instanced far figure (no MakeHuman body) only gets a pitch and lift, not the stroke.
- There is no UAL swim clip: the stroke is procedural on the MakeHuman bones (MH and UAL bone names match).
- On a high bank a swimmer must find a low spot. There is no ladder or climb animation.
- Phones keep the flat stream ribbons and skip the mask; swimming and sinking cost the same there, with half the
  particles.

## Credits to add
None: no new assets.
