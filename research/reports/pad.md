# pad: gamepad, analog driving, phone thumbstick (2026-11-26)

Files: `pipeline/pad.js`, `pipeline/add_pad.py` (inserted before `// ---------- boot ----------`, runs after carentry),
`work/test_pad.mjs`. Sources: folio-2025 `Gamepad.js` (mappings, dead zone, controller-type regex), slop-newyork
`gamepad-controls.js` (connect handling: a button held at connect is ignored until released), folio-2019 `Controls.js`
(stick knob travel), Helsinki-rides `device.ts` (touch-first test). All MIT.

## What changed

**Analog path in driveCar0.** `add_pad.py` patches three spots of the base `driveCar0` text (each guarded by `assert count==1`):
steer `st`, throttle `th` and brake `bk` now come from `PADN.st/th/bk`, and fall back to the keys when `PADN` is null. Keys give
exactly 1/0/1, so the arithmetic is the same: a 140-step keyboard run on the patched page and on the same page with the three spots
put back ends on identical floats (speed, steer, x, z, heading; `keyboardIdenticalToUnpatched`). Throttle scales the pull and
the speed it stops pulling at (`1-v/(MAX*th)`), so half throttle holds about a third of top speed instead of just
accelerating slower; brake scales the braking and the reverse pull. The sprung body, brake lights and engine sound read digital
keys, so the pad also holds `ArrowUp`/`ArrowDown` in `KEY` while throttle/brake is above 4%. A `driveCar` wrapper nulls `PADN` for any
car but the player's and while carentry's hold-to-stop is running (`CE.ph==='stop'`).

**On foot** carentry's `ceKeys()` returns `padWalk()` while the stick is active: forward 0..0.6 maps to 0..3.3 m/s, 0.6..1 to
3.3..7 m/s, backwards to 1.8 m/s at most, turn rate is stick X times 2.8 rad/s. It goes through carentry's speed and turn springs, so
the walk-up, take-off speed of a jump and lean all work unchanged. Walking is tank-style like the keys (the camera follows the
player's heading, so there is nothing camera-relative to do). Pushing the stick while the walk to a car door is under way cancels it.

**Gamepad** (`padPoll`, once per frame from a `frame` wrapper). First connected pad; `mapping:'standard'` or the Firefox PS5 tables
for 10 axes (Windows) and 7 axes (macOS): L2/R2 read from axes (-1..1 to 0..1), d-pad from one hat axis with the angle lists from
folio. Sticks: `remapClamp(|x|,.18,1,0,1)*sign`; triggers have a 6% dead zone. Buttons are sent as `keydown`/`keyup` on `window`, so
they take exactly the keyboard path (`press`, the loader guard, carentry's E handling, jump's Space). That gives hold-to-stop on B
for free: B held is E held. A button held when the pad connects is ignored until released. Pad unplugged, or tab hidden: all held
buttons are released. A Lithuanian toast `Valdiklis prijungtas` shows on connect. The controls panel (H) gets rows with the
right names (Xbox or PlayStation by the id regex, `054c` counts as PlayStation) while a pad is connected.

**Phone** (`padUI`, only when touch-first: `(pointer:coarse)`, or touch points with no fine pointer, no hover and no
fine any-pointer, so a touchscreen laptop stays on the desktop layout). Adds `body.tf`, which hides the old `#touch` buttons. Left: a
170 px DOM thumbstick on one tracked pointer id (second finger ignored); knob travel is 1:1 to 20 px and then log-compressed up to 43 px;
analog radius 10 px dead to 60 px full. In the car, X steers, up is throttle, down is brake and reverse. On foot it is the walk
vector. Right: a 3x2 grid of context buttons that swap with the mode (Lithuanian labels):

| In the car | On foot |
|---|---|
| Signalas (horn, hold), Rankinis (handbrake, hold), Stabdis (brake, hold), Išlipti (exit, latches the stop like before) | Blokas (hold), Išsukti (dodge), Sėsti (enter), Spyris (kick), Smūgis (punch), Šuolis (jump) |

Under them a small row: Kamera, mirror (⇄) and size (A↕, 0.85, 1, 1.25), saved in `localStorage` `raseiniai-pad` (try/catch). Stick,
buttons and `KEY` holds are cleared on blur, resize, orientation change, page hide and tab hide, and on a mode change. Multi-touch works
(a button can be held while the stick is).

## Mapping

| Control | In a car | On foot |
|---|---|---|
| Left stick | X = analog steer | walk direction and speed (X turns, Y walks) |
| RT / R2 | analog throttle | none |
| LT / L2 | analog brake, then reverse | none |
| A / Cross | handbrake (Space, hold) | jump (Space) |
| B / Circle | E: exit, hold to stop first; closes the map when it is open | E: enter nearest car |
| X / Square | horn (Q, hold) | punch (X) |
| Y / Triangle | camera (C) | kick (Z) |
| LB / L1 | none | dodge (J) |
| RB / R1 | none | block (B, hold) |
| D-pad up / down | map (M) / new job (N) | same |
| Start (Menu / Options) | controls panel (H) | same |
| Select (View / Create) | R, put the car back on the road | same |
| Right stick | skipped: the game has no orbit camera, only C | |

## Measured (`node work/test_pad.mjs work/pad/out.html`: PASS, 30 checks)

| | result |
|---|---|
| Dead zone | 0.10 and 0.18 give 0; 0.6 gives 0.512; 1 gives 1 |
| Steer at stick 0.5 / 1 | -0.50 / 1.00 (keys: 1.00) |
| 250 steps from rest: R2 0.4 / R2 1.0 / W key | 8.6 / 23.78 / 23.83 m/s |
| Brake from 20 m/s over 30 steps: L2 0.3 / L2 1.0 | 17.4 / 10.2 m/s; held L2 then reverses to -9 |
| Walk: stick 0.62 / 1.0 / back | 2.94 / 7.01 / -1.8 m/s |
| B at 8 m/s | `CE.ph` stays `stop`, stopped to 3.4 m/s in 14 frames, then out on foot |
| Phone: stick up 70 px | throttle 0.92, steer -0.39 at 30 px right; car at 15 km/h after about 1.5 s |
| Phone: stick held plus handbrake held | both on; releasing the button leaves the stick on |

The Firefox PS5 test uses a fake 10-axis pad with `mapping:''`: Cross (button 1) gives Space, R2 axis 4 at +1 gives throttle 1, the hat at -1 gives M,
and the panel rows show `Cross` and `R2 / L2`. Touch tests use real CDP `Input.dispatchTouchEvent` in a 844x390 `isMobile` context.

Regressions on `work/pad/out.html`: `test_carentry`, `test_fight2`, `test_policehit`, `test_jump` PASS; `test_drive2` exits 0 (no failed check).

## Screenshots
`work/pad/shots/phone_car_stick.png` (car buttons, stick held, knob moved), `phone_foot_mirrored.png` (foot buttons, mirrored, size 1.25).

## Tried and dropped
- Right stick orbit camera: there is none in the game. Right stick is unused.
- Camera-relative walking: the game's camera follows the player's heading, so tank-style stays consistent with the keys.
- A pad-only code path for exit: dispatching key events was simpler than calling carentry, and it keeps every other wrapper
  of `press` (jump, gvpoker cine lock) in play.
- Showing the pad rows in Lithuanian: the panel itself is English, so the rows follow it.

## Known limits
- Mid-air steering and double-tap dodge still read digital keys: stick X above 35% holds A/D, but a double-tap of the stick does not dodge
  (LB does).
- The thumbstick is a fixed ring, not a floating one; only its tracked pointer follows the finger.
- Sprint on foot is the stick's top 40%; there is no L3 run.
- A pad at the title screen is ignored (the loader guard of the keydown handler).

## Credits to add
None (folio, slop and Helsinki-rides are MIT and only ideas and tables were taken; the integrator may list them if wanted).
