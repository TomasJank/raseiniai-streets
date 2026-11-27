# cardetail: legs tucked while seated, mirrors on the door, open door blocks peds and traffic (2026-11-26)

Files: `pipeline/carentry.js`, `pipeline/doors.js`, `work/test_carentry.mjs`, `work/test_doors.mjs` (the `add_*.py` files needed no change).
Build: `sh work/v86/build86.sh` from `work/v85/out.html`, output `work/cardetail/out.html` (all 16 steps apply). `work/cardetail/base.html` is the same build without these changes.

## What changed
1. **Legs.** `carentry.js` sequences return `tuck` (0 to 1: ramps up over the slide into the seat, 1 through the swing and across, ramps down while standing up on exit). In the `charTick` wrapper, after mhPose, both thighs turn 0.6 rad forward and both shins 1.1 rad back (MakeHuman bones through `mhTurn` about the figure's side axis; `rotB` on the mannequin if there is no MakeHuman body). Feet leave the road and go into the footwell, reversed on exit.
2. **Mirrors.** In `doorSplit`, a triangle whose centroid is outside the body's side line (belt half width, narrowing to the gutter half width, plus 3 cm), above the belt and in front of the door's rear edge, goes whole to the door before the clip can split it. The body half widths are now measured from vertices behind the mirror (z below front edge minus 0.45 m, widened if empty) so the mirror does not inflate them. No per-model table; mirror triangles on the door: 12 to 343 per side on all 21 models (e34 only on the passenger side, 54 vs 0).
3. **Open door is solid.** `doorOut(x,z,r)` pushes a point out of every open door panel. The player push uses it (r 0.3), `pedPush` is wrapped (r 0.4, all pedestrians), and `idmLead` is wrapped so traffic sees two points on each open door panel (lateral window 1.6 m) and brakes for it.

## Frames (looked at), `work/cardetail/shots/`
- `before_in_L/R.jpg`, `after_in_L/R.jpg`: audi80, passat_b3, e34, w210, punto1 (rows), four moments from door open to swing, side camera, both sides. Before: feet on the road while seated. After: feet up, legs folded in the swing.
- `before_out_L/R.jpg`, `after_out_L/R.jpg`: the same getting out.
- `mirror_top_before.jpg` / `mirror_top_after.jpg`: top view at door open, audi80, sedan79, e34, w210, punto1, sprinter. After: the mirror sits on the open door (before: on the body).
- Raw frames from real key presses (`work/cardetail/play.mjs`, a copy of `work/doors2/play.mjs` with extra camera views): `work/cardetail/{before,after}/<model>_<L|R>_<in|out>/`.

## Tests on `work/cardetail/out.html`
- `test_carentry`: PASS (22 checks). New `legsTuckedWhileSeated`: foot height above the body base 0.445 m seated on entry, 0.449 on exit, 0.067 once standing.
- `test_doors`: PASS. New `mirrorsOnTheDoor` (all 21 models, both sides: door has mirror triangles, body keeps at most 4 slivers; ibiza2 and p206 keep 2 to 3) and `openDoorBlocksPedsAndTraffic` (a pedestrian dropped in the panel ends 0.40 m out; a traffic probe in the next lane sees the open door at gap 5.1 m, the shut door not). `cutEveryModel` upper bounds loosened to let mirrors stick out. JS cost: `updateTraffic` 0.205 ms with a swinging door, 0.198 without.
- `test_takepark`, `test_pad`, `test_fight2`, `test_policehit`, `test_carsound`: all exit 0.

## Known limits
- The tuck angles are fixed, not fitted to each seat height (the Sprinter's tall seat looks fine, not checked frame by frame).
- Peds are nudged out of the panel and slide along it; they do not path round it.
- Traffic brakes for the door by the IDM leader gap; a car already alongside is not stopped by physics.
- Mirrors are found by position, not by name: slivers of a mirror can stay on the body (ibiza2, p206: 2 to 3 triangles); the e34 driver side has no mirror triangles detected.

## Credits to add
None.

## Addendum: head through the roof on entry (owner bug)
Cause: the sit and step clips keep the standing height of the head, so at the door and in the seat it stood above the roof line of every low car.
Fix (`pipeline/carentry.js`, `ceCeil` + the `charTick` wrapper): each frame of the sequence the roof over the head is read from the body triangles (cached per model), the roof edge standing in for the gutter when he is beside the car and only under the door's header. If the top of the head is within 3 cm of it: seated, the body sinks up to 20 cm; standing, the knees bend (up to 40 cm lower hips, feet stay put); then the spine and neck bend forward (up to 1.6 rad). It fades in as he comes within 45 cm of the roof edge and out on exit, so the same code ducks him out of the car. `doors.js` hands the cut's roof-edge width and window front to `ceGeom`.
Test: `headUnderRoof` (last check in `test_carentry`): all 21 models, both sides, in and out, head bone + 15 cm against the roof height sampled from the body triangles; worst margin is 1 to 6 cm under on every model (sprinter 41 cm).
Run on `work/cardetail/out.html`: `test_carentry`, `test_doors`, `test_takepark` all exit 0.
Frames: `work/cardetail/shots/head_<model>_<side>_before_over_after.jpg` (top row before, bottom row after; side camera at roof height: punto1, e46_roh, w124 passenger side, audi80, sprinter). Before: at the door he stands with the head and torso above the roof; after: stooped, head below the roof edge through step-in and slide.
Limits: the stoop is deep (up to 90 degrees on the lowest roofs); the Sprinter hardly ducks. The Punto check margin is 1 cm.
