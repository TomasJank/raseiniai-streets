# police2: police that need to see you, and IDM traffic

Files: `pipeline/police2.js`, `pipeline/add_police2.py` (spliced before `// ---------- boot ----------`),
`work/test_police2.mjs`. Built on `work/build/v84.html`. Ideas come from Helsinki-rides `wanted.ts`/`police.ts` and
slop-newyork `traffic.js`. The code is a rewrite, not a copy.

## What changed

**Wanted level.** `heat` and `stars()` mean what they did before: `stars()=floor(heat)` and 0 means no chase. Stars
stay above 0 through searching and decay, and fall only one step at a time when a timer runs out.
- **Sight.** A unit (chase cop, roadblock cop or the patrol) sees the player within 90 m when he is in a car, or 70 m on
  foot, if `clearLine` (the red-light rule's building test) is clear. Sight is lost on the second failed check in a row.
- **Crimes.** `addHeat` is wrapped, so every existing crime source goes through it: theft, running people or cars over,
  ramming, fight witnesses, a red light, animals, and gvpoker's dawn start.
  - If a unit sees the player, the heat applies at once.
  - Otherwise a report arrives 3–6 s later. It carries where the crime happened and the player's heading at that
    moment, never his position when it arrives.
  - The fight witness toast "Kažkas skambina policijai" now marks the start of that delay.
  - Reports queued together add up. A report raises heat to at least "heat at the crime plus everything pending". This
    keeps gvpoker's `heat=2.2` override from being counted twice.
- **Decay.** Each star level has its own timer: 20/40/70/110/150 s, from Helsinki-rides' `decaySeconds`. A timer runs
  only while no unit sees the player, and any sighting resets it.
  - When the timer runs out, heat drops to `stars-1`.
  - At 0 it shows the same toast as before ("Lost the police"), so dialog's `escaped` event still fires.
  - The old rule (10 s beyond 140 m) is switched off by setting `lostT=-1e9` before the base `updatePolice` runs.
- **Resets.** The garage, Busted, the tow, sinking and drowning all do `heat=0;showWanted()`. The wrapped `showWanted`
  then clears pending reports and the last-seen point.

**Cop states** (`c.st`):
- `pursue`: the cop sees the player, or another unit does (radio). It also holds for 3 s after losing sight. In this
  state the cop runs the unchanged `driveCop`, so ramming, lead aim and roadblocks are the same as before.
- `respond`: drives at chase speed to the last known point.
- `search`: within 25 m of that point, drives three legs (50, 100, 150 m) along the last heading ±30°, then to random
  points within 60 m, at up to 12 m/s.
- `return`: at 0 stars the cop drives off with its lights off, and is removed once it is out of sight or more than
  130 m away.
- `patrol`: one unit drives between random road nodes 80–300 m apart at up to 9 m/s with its lights off. It slows
  for whatever is ahead.
  - It is spawned after 8 s, out of the player's sight, and again 30 s after a chase.
  - It is dropped beyond 450 m.
  - It stays out of `cops`, so it triggers no siren, no bust, no "Too hot" at the garage and no tow. While
    `updateSignals` runs it is added to `cops`, so it can see a red light. When the stars go up it joins the chase.

`driveCop` aims at the player through the global `field`. A cop that is not pursuing therefore gets its own field,
built from its goal, and the player's x/z/mode are set to the goal for the length of that one call (restored in
`finally`).

**Dispatch.** `spawnCop0` still builds the car through the old code, then moves it to a random road node 100–120 m from
the player that has no clear line to him, facing along the route. The base still sets the unit cap (1 per star) and
the 1.5 s spawn interval.

**HUD.**
- While the player is wanted and unseen, the red stars blink red and white (`#stars.unseen`, 1 s).
- The minimap draws an orange circle, 60 m across in world scale, at the last-seen point. It fades over 40 s to 25%.

**Traffic (IDM).**
- `blockedAhead(c)` now returns the nearest thing in the lane: within 40 m, 2.3 m either side; beyond 10 m only things
  heading roughly the same way count. The result is the bumper gap and that thing's speed along the car's heading,
  stored on `c.idm`.
  - Its yes/no answer now feeds only updateTraffic's 4 s deadlock give-up. A queue behind a car going the same way
    never counts as a deadlock. A parked car, a pedestrian, the player or a head-on car still does, after 4 s.
- `d3AI` is wrapped:
  - Free acceleration is drive3's own per-car value towards cruise (bump caps included).
  - The result is `min(free, IDM interaction, red-light stop)`, clamped at −8 m/s² and never reversing.
  - Car: a 2, b 3, T 1.2, s0 2. Bus: a 1.1, b 2.5, T 1.5, s0 2.5.
- Red light: the stop line is 6 m before the signal node, so cars stop 1 m short of it. Amber is ignored when stopping
  would need more than b.
- Bus: `busBlocked` always returns false now. After the old `updateBus` runs, the bus's speed is capped by IDM
  following. Stops, red lights and cruise work as before.

## Numbers

`node work/test_police2.mjs work/police2/out.html`: PASS (14 checks).

| Check | Result |
|---|---|
| Crime seen by a cop | heat +1 at once, nothing pending |
| Crime seen by peds only | heat unchanged, report due 3–6 s later (3.35 s and 5.73 s in two runs) |
| Report | arrived on time (±1 frame); last-seen = crime spot (0 m) and crime heading; player had moved 40 m. Dispatch spawned at 102 m; the cop `respond`s to the crime spot (0 m) |
| Decay | 2 stars held for 60 s while seen; unseen: 2→1 at 40.1 s, 1→0 at 60.1 s, "Lost the police"; stars blink only while unseen |
| Hiding behind a building | still seen after 1 miss, lost after 2; last-seen fixed while unseen; stars gone after 20 s |
| Search heading | legs at 50/100/150 m, 2–29° off the heading; then 43–52 m from the spot, any direction |
| Garage | pending report and last-seen cleared, 0 stars |
| gvpoker escape (driven via `gvpUpdate`) | the dawn `addHeat` is a late report and `heat=2.2` holds 2 stars at once; a cop saw the player 4.5 s in; after `lose()` the stars come back at 2; after `GVP_CHASE` the chase ends unseen in 60.0 s (40 + 20) with stage `toHome` |
| IDM equilibrium | acc = 0 at s0+vT with equal speeds; −10 m/s² (clamped to −8) closing on a stopped car |
| Following a 6 m/s leader | **v84: 10 stop-start dips, gap down to 2.8 m, ends at 10.8 m/s (oscillating). police2: 0 dips, gap ≥ 7.5 m, settles at 6.0 m/s and 9.1 m gap** |
| 3-car queue at a red light | **v84: 1 restart on red, cars overlap (gap −4.5 m); police2: 0 restarts, gaps 1.99 m (= s0), front car 8.8 m from the node, max decel 4.3 m/s²; all move off on green** |

**Frame cost (JS, Metal, best of 5).**
- `updatePolice` with 3 cops: 0.08–0.09 ms per call.
- `updateTraffic`, 26 traffic cars and 82 cars in total: v84 0.34 ms against police2 0.46–0.61 ms in `test_police2`.
  `test_drive2` gives 0.38 against 0.31 ms. Both are noisy with other agents running, so the difference is about
  ±0.1 ms.
- A goal field costs one Dijkstra (as `buildField`), run only when a cop's goal changes.

**Other suites on out.html.** These pass: `test_policehit`, `test_fightvox`, `test_fight2`, `test_drive2`,
`test_drive3`, `test_extra` (roadblock and ram match v84), `test_more`, `test_people`, `test_dialog` and `test_water3`.
- `test_drive2`: signalStop now stops 8.8 m from the node (v84: 12.9 m); blockedAhead min gap 6.5 m.
- `test_drive3`: `pedCrossesBumps` passes here; it fails on v84, which is known.
- `test_water3`: every check passed, but the run exited 1 because another agent deleted the shared `_water3.html` during
  cleanup.
- `test_gvpoker` fails the same way on v84 and on out.html: `gvpReact is not defined`, because the test is newer than
  v84's gvpoker. That is why the escape is covered by `gvpokerChase` above.

Shots (fresh load, same chase camera, 2 stars; `node work/police2/shot.mjs page tmp.html out.png`):
`work/police2/shots/before_hud.png` (v84) and `work/police2/shots/after_hud.png` + `after_hud_blink.png`. The after shots
show the last-seen circle on the minimap and the stars in both blink phases.

## Integrator notes
- Order: splice after `policehit`, `gvpoker` and `dialog`, just before boot, which is where `add_police2.py` puts it.
  It wraps their wrappers and edits none of their files.
- Wrapped: `addHeat`, `showWanted`, `spawnCop0`, `driveCop`, `d3Cop`, `updateSignals`, `updatePolice`, `drawMini`, `d3AI`
  and `updateBus`. Replaced: `blockedAhead` and `busBlocked`, which have no other wrappers.
- Not touched: `carImpact`, `runOver`, `toast` and the 'Ran a red light' text.
- Top-level names are `PW*`, `pw*` and `idm*`. props2 already uses `P2` and `p2*`, and a first draft that used them
  failed to load.
- `stars()` still means the wanted level, with 0 meaning no chase. It stays above 0 during search and decay.

## Tried and dropped
- Copying all of `driveCop` for the non-pursuing states. Borrowing the player's position for one call reuses its route
  following, unsticking and collisions in about 4 lines.
- Detecting resets by watching `heat` fall between frames. The tow resets heat inside the base `updatePolice`, so this
  missed it. Every reset already calls `showWanted`, so that is where the clearing happens.

## Known limits
- Sight uses `clearLine`: 5 samples against building footprints only. Walls, trees and the terrain do not block it.
- Dispatch still places units relative to the player's real position (100–120 m away, out of sight), as Helsinki-rides
  does. Roadblocks still use the live-position field.
- A car that clears amber and then sees red before reaching the line brakes hard, as in slop.
- The patrol shows on the minimap like any cop: a blinking dot.
- In one `test_drive2` traffic300 run the largest heading change in a single frame was 55 rad/s (v84: 2.5). p99.9 is
  the same, and it did not happen in a seeded Metal rerun. It is most likely a sunk car being moved by water3.

## Credits to add
- Helsinki-rides (Matti Tynkä, MIT): wanted and police model (sight ranges, 2-miss sight, witness delay, per-star decay
  table, search legs, dispatch ring).
- slop-newyork (Mr.doob, MIT): IDM constants and the stop-line / amber rule.
