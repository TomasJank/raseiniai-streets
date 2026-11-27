# carentry: getting in and out as a sequence, walking springs and lean, gear-change torque cut (2026-11-26)

Files: `pipeline/carentry.js`, `pipeline/add_carentry.py` (inserted before `// ---------- boot ----------`),
`work/test_carentry.mjs`. Base: `work/build/v84.html`. Source: Sketchbook (`VehicleEntryInstance.ts`, `EnteringVehicle.ts`,
`ExitingVehicle.ts`, `Car.ts:97-161`, `Character.ts:521-588`).

## What changed

**Getting in (E or F, keyboard or the phone button).** The enterExit chain still picks the car (takepark turns a parked car into
a real one, a driver runs off and heat goes up), with carsound's sounds held back. Then the player is put back on foot and:
- walks (springs below, auto-steered, walk clip) to the driver's door point, 1.35 m out on the left and 0.15 m behind centre. If
  a building stands 2.2 m out on the left, the passenger door is used, the same rule the exit already had;
- if the door point is already within 1.3 m, the walk is skipped;
- at the door: door-open sample, turns to the car's heading in 0.25 s, plays `sit_in` (squeezed to 0.6 s) while sliding to the
  seat (0.38 m left of centre) over 0.6 s with an ease-in-out-sine; then the chain runs again from the seat, so carsound plays the
  door close and the starter as before;
- a newly pressed movement key cancels the walk-up (keys already held when E was pressed do not);
- no progress for 0.8 s, more than 6 s, or a door point over 10 m away or inside a building: instant entry, as before;
- a car still moving when its driver is pulled out (or one you bailed out of) coasts to a stop at 4 m/s² instead of freezing.

**Getting out.**
- At 1 m/s or less: out at once. The player appears in the seat and slides to the door point over 0.6 s while `sit_out` plays.
- Moving, E held: the game's own brake keys are held for you (S going forwards, W in reverse) until under 0.6 m/s, then the
  slide out. Releasing E after 0.25 s cancels.
- Moving, E tapped (released within 0.25 s) at 10 m/s or less: latched, the car brakes to a stop and you get out. W cancels it.
  The phone button always latches, since it has no hold.
- Tapped above 10 m/s: bail-out. The player is thrown out of the door side at 60% of the car's speed plus 2.5 m/s sideways,
  slides with drag, falls through `death` at 2.5x speed, lies for the rest of 1.3 s, then `getup` plays. It costs 1 HP
  (2 HP above 20 m/s), with toast `Iššokai lekiant` and the landing thud from jump. The car coasts on and stops.
- The `Slow down first` toast is no longer reachable from a key. A direct `enterExit()` call keeps it.

**Walking springs and lean** (`walk0_` wrapped over jump's wrapper, the way jump wraps the base). The base still runs (water,
jump take-off and landing, knockdown) and then speed and heading are redone from springs that use drive.js `susStep`'s integrator
(`ceSpr`, 0.016 s sub-steps):
- speed: ω 10.2, critically damped;
- sprint start: ω 9 with ζ 0.3 while below the target. Once past the target it is critically damped, so stopping never overshoots
  backwards;
- turn rate: ω 11, critically damped, towards ±2.8 rad/s;
- gait comes from the actual speed: 0.5 at 3.3 m/s and 0.9 at 7 m/s, as before, and in between while speeding up or slowing
  down.

The body leans `roll = -0.01·yawRate·speed`, clamped to ±0.3 rad. The roll is applied to the MakeHuman body (or the mannequin
when there is no MakeHuman body) after `mhPose`, about its origin at the feet. That makes the body drop slightly while the feet
stay planted. The camera is untouched.

**Gear-change torque cut** (`driveCar0` wrapped). While `drv.shiftT > 0` the speed gained that frame is multiplied by 0.3.
drive.js's sprung body sees the lower acceleration on the same frame, so the nose rises on each upshift.

## Measured (`node work/test_carentry.mjs work/carentry/out.html`: PASS, 18 checks)

| | before (v84) | after |
|---|---|---|
| Walk 0 → 90% of 3.3 m/s | instant | 0.384 s, peak 0.998 (no overshoot) |
| Sprint 0 → 7 m/s | instant | peak 7.95 m/s (+13.6%), 90% at 0.19 s; stopping from a sprint undershoots 0.011 m/s |
| Turn rate 0 → 90% of 2.8 rad/s | instant | 0.368 s |
| Lean in a steady turn | none | 5.2° walking, 11.2° running |
| Getting in from 3.8 m away | teleport | 1.66 s walk + 0.61 s sit and slide |
| Getting out stopped | teleport 2.2 m out | 0.6 s slide to the door point (1.35 m out) |
| E at 8 m/s | toast `Slow down first` | brakes to a stop in 0.38 s (1.5 m), then out |
| Tap E at 15 m/s | toast | bail-out: slid 3.4 m, down 1.31 s, HP 5 → 4, car coasts to a stop |
| Acceleration in the shift window | 6.93 m/s² | 2.08 m/s² (0.30x); body pitch differs by up to 0.87° from a run with no cut |
| JS cost of `walk()` | | 0.0125 ms per call |

Blocked walk-up (player boxed in): instant entry after 0.80 s. A direct `enterExit()` call stays instant both ways.

Frames (looked at), `work/carentry/shots/`:
- `enter_00`–`enter_16`: walk to the door, sit, slide in;
- `exit_00`–`exit_07`: slide out of the seat and stand;
- `bail_00`–`bail_13`: thrown out at 15 m/s, flat on the road, the car rolling away.

## Regression runs on out.html
- PASS: `test_carentry`, `test_fight2`, `test_policehit`, `test_jump`, `test_takepark` (it presses E 2.5 m from a parked car
  and checks 0.8 s later: the door point is within 1.3 m, so it is a 0.6 s slide), `test_fixwalk`, `test_drive2`,
  `test_carsound`, `test_fightvox`.
- `test_drive3`: only `pedCrossesBumps` fails, already failing on v76+.
- `test_cars4`: only `wheelsTurnAndSteer` fails (`wheelInstances: 0`), the known flaky one, and it fails the same way on v84.
- `test_mhchars`: crowd colour, height and gear checks fail on v84 too (random looks). The player checks pass.
- `test_gvidas`: `a combo staggers him and the kick puts him down` is timing-flaky on both pages (v84 failed 2 of 3, out.html
  passed 2 of 5). Everything else passes.
- `test_gvpoker`: same result on v84 and out.html. `once all three are in, the ring is at his house` fails, then the test stops
  on `gvpReact is not defined`: the test is ahead of v84's gvpoker.
- `test_housetypes` needs a page without housetypes as its first argument. Run as v84 against out.html: every building spec
  and kind count is the same, so carentry does not touch `buildingSpec`.

`test_jump` first failed `runningArc`, `lowObstacleJumpClears` and `buildingAndTallFenceBlockMidJump`. Those checks press W and
jump one frame later, and with the speed spring the take-off speed was near 0. Fix: during jump's 0.07 s crouch the take-off speed
is raised to the held-key speed, so the push-off reaches it.

## Tried and dropped
- Turning to face the car's side before sitting. The only sit clip sits backwards onto a chair, so facing the car would put him
  in the seat facing the door. He turns to the car's heading instead, which is the seat's own orientation, the same end pose as
  Sketchbook's slerp to the seat rotation.
- A "before" frame sequence: on v84 E is a one-frame teleport, so there is nothing to film.
- Running the sequences from `enterExit` itself. Missions, takepark, policehit and about 15 tests call `enterExit()` and expect
  an instant switch, so only the E/F press (`press0`) starts a sequence.

## Known limits
- No door opens on the car models (the GLB fleet has no door nodes), so during the 0.6 s slide the seated body passes through
  the door skin.
- A coasting car only checks buildings and walls (`nudge`). It does not hit people, props or other cars, and it slows at a flat
  4 m/s².
- The phone button cannot bail out (no hold, so every press latches a stop).
- For the first frame after getting out, the instanced figure shows at the seat before the mannequin takes over. This was
  already true of the old exit.

## Credits to add
None (no new assets).
