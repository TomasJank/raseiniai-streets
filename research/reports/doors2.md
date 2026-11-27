# doors2: getting in and out, played like a player (2026-11-26)

Files changed: `pipeline/carentry.js`, `pipeline/doors.js`, `pipeline/add_carentry.py` and `pipeline/add_doors.py` (docstrings
only), `work/test_carentry.mjs`, `work/test_doors.mjs`. No other pipeline file was touched. Scratch dir: `work/doors2/`.
- `base.html` is the preview (v85 + this round).
- `out.html` is v85 + `look2 trees3 bushes water4 weather2 nature police2 carentry doors pad goals jobs ambient shopsigns interiors credits2 fixshader`, built with `work/doors2/build.sh`. Every splice applied cleanly.

## How it was played

`work/doors2/play.mjs` loads a page, waits for the town and then plays with **real key presses** (Playwright keyboard, real
frames, real dt). Every ~50 ms of game time it saves a frame from the chase camera (`cNNN.jpg`) and one from a fixed camera
next to the car (`sNNN.jpg`: side, near, top, back or a close view of the hand), plus a per-frame log in `log.json`. The log
has the phase, the figure's position in the car's frame, its heading, both door angles, the clip and the car speed, and the
car sounds with their times. Scenarios are in `s1.mjs`, `s2.mjs` and `s3.mjs`:
- approaches from the passenger side, the front, the back, the driver side at 1 m, 3.8 m and standing at the door, and while running;
- getting in and out repeatedly (E every 0.42 s for 6 s), E pressed during the walk-up and the door animation;
- holding E at 5, 10 and 20 m/s, tapping E at 15 m/s;
- a car parked alongside the driver's door;
- Audi 80, Passat B3, E34, W124, W210, Punto, 206, Zafira, Sprinter and the police Octavia;
- night and rain, getting in and driving off at once, takepark, and a stopped traffic car whose driver runs off.

`pair.py` makes the before/after sheets: the same scenario on `base.html` (top row) and `out.html` (bottom row). They are in
`work/doors2/final/pair_*.jpg`, and the frames themselves are in `work/doors2/final/{before,after}/<scenario>/`.

## Bugs found (before → after)

1. **From the passenger side no door opened.** He walked straight at the driver's door point, through the car. The collision
   ring stopped him against the right flank, and after 0.8 s with no progress the fallback put him in the seat in one frame.
   Both doors stayed shut throughout. Before: `final/before/pass_side_top/s013`–`s024` (pressed into the side), `s029` (gone,
   doors 0/0). After: he opens the **passenger door**, climbs in and slides across to the wheel, and the passenger door shuts
   (`final/after/pass_side_top/s013`–`s028`, `final/after/pass_side/s007`–`s034`). The passenger door is cut on every model
   and version (`cutEveryModel`).
2. **Any stalled walk-up meant a teleport with no door.** This happened with a car parked tight, a sign post or a hedge: the
   same 0.8 s fallback put him straight in the seat. Now the fallback runs the full door sequence from where he stands, or from
   the door point if he is more than 1.5 m away (`blockedStillOpensTheDoor`). A side whose door point is blocked by a building,
   a moving car or a parked car is avoided, so he uses the other door.
3. **The walk-up went through the body.** From in front of the bonnet or behind the boot he walked straight at the door and
   slid round the bumper on the collision ring. Now the route is straight, or round one or two of the car's corners, whichever
   is shortest and misses the body. Before: `final/before/front_top/s015`–`s028`. After: `final/after/front_top/s009`–`s036`.
   Test `walkRoundTheFront` checks the figure never enters the body's footprint.
4. **The door opened into him.** The door point was 1.35 m out and 0.15 m behind the car's centre, which is inside the
   door's swing on every model. The door swept through his legs. Before: `final/before/drv_3m/s023`–`s026`. Now he stops
   behind the door's rear edge, 0.3 m clear of its swing.
5. **The slide went through the B-pillar.** From wherever the walk stopped (up to 0.3 m off) he slid sideways in a straight
   line to a seat at lon −0.15. That is level with or behind the B-pillar: 4 cm in front of it on the Audi and 10 cm behind it
   on the Passat. Before: `final/before/drv_3m/s026`–`s030`. Now:
   - he steps forward into the opening on a curve;
   - he sits down facing out (the sit clip sits backwards, so his back goes into the seat first);
   - he swings his legs in;
   - the seat is 0.4 m in front of the door's rear edge, from the cut's own numbers.

   After: `final/after/drv_3m/s019`–`s036`.
6. **Camera whip.** At the door the body turned 150° to the car's heading in 0.25 s, and the chase camera (which follows
   `player.h`) whipped round with it. Before: `final/before/drv_3m/c020`–`c028`. Now `player.x/z/h` (what the camera follows)
   glide once from where he started to the car over the whole sequence, and the figure is posed separately. After:
   `final/after/drv_3m/c020`–`c036`. Per 16 ms frame the camera anchor moves at most 3.4 cm and turns at most 0.059 rad, with
   no jump at the hand-over to driving (`walkUpSitSlide`).
7. **The door shut through him on getting out.** He slid out to 1.35 m, inside the swing, and the door closed through his
   body at 0.6 s. Before: `final/before/exit/s012`–`s016`. Now he steps out to 1.42 m and the door **stays open while he
   stands in its swing**. It shuts with its sound once he walks off. After: `final/after/exit/s012`–`s028`.
8. **Getting out next to a parked car used the blocked side.** The exit only checked buildings, so the driver's door opened
   into the car alongside. Before: `final/before/pass_blocked/s041`–`s052`. Now cars and parked cars count as blockers: he
   slides across and gets out by the passenger door. After: `final/after/pass_blocked/s043`–`s057`.
9. **The open door was a ghost.** Walking into it passed straight through. Now an open door pushes the player out of its
   panel (`openDoorPushesPlayer`, 0.315 m from the panel after walking into its middle).
10. **Hole at the A-pillar when the door was open.** The cut took the A-pillar's outer skin with the door's window frame, so
    a black wedge showed between the windscreen and the open door (`work/doors2/after2/arm_jamb.jpg`). The slanted front cut
    now sits 5 cm behind the pillar line, so the pillar stays on the body (`work/doors2/dbg/jamb.jpg`, six models). The black
    crescent still visible on the Audi's windscreen is the cabin's steering wheel seen through the glass, not a hole.
11. **Getting in and out quickly made the door flicker.** This was found in a first version of this rework and fixed: on
    walking back to a door that is still open, the door no longer starts to close and then reopens (`final/after/rapid`).
12. **A standing figure appeared in the middle of the car for one frame** on getting out after braking: the exit started
    inside `driveCar`, before the pose was set. The seated pose is now set at the start (`ceStep(0)`).
13. **Sounds out of sync on getting out.** carsound's door-open (+0.35 s) and door-close (+0.9 s) were on fixed timers that
    did not match the door. They are now left out on exit, and the door plays its own door-open and door-close (positional)
    when it actually starts to open and when it lands. Getting in keeps carsound's door-close and starter, which land with
    the door: it closes 0.15 s after control passes to the car, the same moment carsound plays the close. Before:
    `final/before/exit/log.json` snd `door_close 0.9`. After: `door_close` when he walked off (2.38 s).

Checked and fine: E while running, E during the walk-up and the door animation (ignored), holding E at 5/10/20 m/s, tapping
at 15 m/s (bail-out unchanged), night and rain, takepark, a stopped traffic car (the driver's door is open and he walks round
it), and getting in then driving off at once (the door finishes shutting as the car pulls away). E while sprinting from 4.3 m
does nothing, but that is the car's 4.2 m reach and the prompt is not shown there either.

## The sequence now (`carentry.js`)

- **Walk** (brisk, 4 m/s, 6 with Shift) along the route to the door point Q. Q is behind the rear edge of the door on his
  side (driver or passenger), clear of its swing, and at least 1.35 m out. If he starts within 1.5 m of Q, there is no walk:
  the reach phase is longer and carries him there.
- **Reach** (0.2 s, plus 0.3 s per metre still to go): he turns towards the handle and the near arm (MakeHuman bones, `mhAim`)
  swings towards it. The door opens from 0.08 s (ease-out, 0.35 s).
- **Step** (0.26 s): walking gait, a curve forward into the opening, turning his back to the seat.
- **Sit** (0.38 s): `sit_in` squeezed into the phase, sliding into the seat. A tall cab (Sprinter) lifts him to its seat height.
- **Swing** (0.18 s): he turns to face forward while seated. By the passenger door, an extra 0.28 s takes him across to
  the wheel.
- The door starts closing 0.15 s before control passes to the car, so it lands with carsound's door-close.
- **Out** is the same backwards: across (passenger side), swing out while the door opens, stand (`sit_out`) and step out to
  1.42 m, facing 45° outwards. The door stays open until he leaves its swing.

All of it is in game time from `dt`, so it is frame-rate independent.

`ceGeom(c)` gives the door opening in the car's frame. carentry's own default comes from the axles; doors.js returns the cut's
measured rear edge, hinge and belt height, so the spots fit every model. The door is driven by `CE.dopen`/`CE.dhold` (doors.js
no longer guesses carentry's timing from `CE_T`, which is gone).

## Timings (game time, from the E press)

| | before | after |
|---|---|---|
| standing at the door → driving | 0.58 s (a slide, door into him) | **1.02 s** |
| 3.5 m off the front wing, facing the car (real keys) | 1.73 s | **1.97 s** |
| same, facing away (test) | n/a | 2.37 s |
| passenger side, 2.6 m out (test) | 1.47 s teleport, no door | **1.74 s**, passenger door, across |
| from in front of the bonnet, round the corner (test) | slid round the bumper | 2.56 s |
| getting out, stopped | 0.6 s | 0.78 s (driver), 1.06 s (passenger) |
| hold E at 8 m/s | brakes 0.38 s, then out | same |

## Tests (on `work/doors2/out.html`)

- `test_carentry`: **PASS**, 21 checks. Changed: `walkUpSitSlide` (sequence 0.95–1.12 s, figure never in the body during the
  walk, camera anchor step and turn limits), `exitSlidesOut` (ends 1.42 m out, 0.75–1 s) and `blockedStillOpensTheDoor`
  (replaces `blockedFallsBackToInstant`). New: `passengerSideEntry`, `walkRoundTheFront`, `fromTheDoor` (0.9–1.08 s).
- `test_doors`: **PASS**, 17 checks. Changed: the door is fully open at 0.46 s (was 0.36), it is checked open through the
  step and sit, and on getting out it must be held while he stands in its swing and shut once he walks away. New:
  `openDoorPushesPlayer`. JS cost is unchanged: `updateTraffic` 0.2036 ms with a swinging door, 0.2029 ms without.
- `test_fight2`, `test_policehit`, `test_carsound` (every line ok), `test_pad`: **PASS**. One earlier `test_pad` run failed
  `keyboardIdenticalToUnpatched` by 2 mm; the rerun on the same page and a run on `base.html` passed, so it is flaky.
- `test_takepark`: **1 FAIL by design.** Its first check presses E 2.5 m beside a parked car and looks 0.8 s later. Getting
  in now takes about 1.4 s (door point 1.3 m away, then the door sequence). With the wait at 1.8 s every check passes: see
  `work/doors2/test_takepark_wait.mjs`, which is the same file with that one number changed.

## For the integrator

- **`work/test_takepark.mjs` line 19**: change the `waitForTimeout(800)` after the E press to `1800`. It is not my file. The
  rest of that test passes.
- The step order is unchanged (`doors` after `carentry`). carentry now also wraps `posePlayer`. doors.js wraps `ceGeom` and
  `walk0_` instead of `ceEnter`/`ceOut`. No other step references `CE_T`, `ceEnter` or `ceOut`.

## Known limits

- He reaches towards the handle, but his hand stops about 0.35 m short: he stands clear of the door's swing and there is no
  arm IK beyond aiming the arm.
- The sit clip is a chair sit: his feet stay on the road while he sits, and as the legs swing in they pass through the sill.
  This is mostly hidden by the closing door.
- Coming at the car from the front or the rear, the chase camera still swings up to 150° to end behind the car. It is now one
  smooth swing over about a second instead of a whip.
- If he stands in the door's swing after getting out, the door stays open until he moves.
- The open door only pushes the player, not pedestrians or cars.
- Moving the slanted front cut 5 cm back leaves a thin strip of the door's front window frame on the body when the door opens.

## Credits to add
None (no new assets).
