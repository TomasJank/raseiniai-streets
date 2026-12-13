# Lessons: where agent work wasted tokens, and the rule each one gave us

Read this before starting a task. Add a line when a session wastes time in a new way.

## 0. Ask the owner before implementing
- **Rule:** before writing code, confirm with the owner anything you would otherwise guess. Ask everything in one short message, with your default for each question, so a "yes" is enough.
- **Ask about:**
  - a design choice that changes what the player sees;
  - an ambiguous instruction ("continue", "fix it");
  - a change in another agent's files or in `build.sh`;
  - any fix with more than one reasonable shape.
- **Why:**
  - The dam rule put Paklanių's water 2.5 m over its lowest shore with nobody confirming the level.
  - "continue" was read as permission to edit car code, and three wrong theories were chased before the right one.
- **If nobody answers:** take your stated default, carry on with everything that does not depend on the answer, and flag the assumption at the top of the report.
- **When not to ask:** for a mechanical step the brief already settles (rerunning a test, rebuilding), just do it.

## 1. One session per task
- **Rule:** start a fresh session for each bug or feature, with a handoff note of up to 10 lines: the symptom, how to reproduce it, the files involved, and what is already ruled out.
- **Subagents too:** start a fresh agent with a handoff note instead of resuming one whose context has grown large, and leave the build working after each step.
- **Why:** a session that went from the terrain job to three car bugs re-read 300k+ tokens of unrelated history on every step. In the character trial one agent was resumed for hours, up to about 800k tokens, every step re-read all of it, and the usage limit cut work off mid-change three times.

## 2. Claim work before starting
- **Rule:** add a line to `CLAIMS.md` (task, session or agent, date, status) and check it first.
- **Why:** two sessions fixed the same car bug at once (2026-11-28), because nothing said who was on what.

## 3. Build from your own snapshot, not the shared working tree
- **Rule:** use a git worktree per agent (or `git archive HEAD pipeline` into your scratch folder and copy your own files in), and compare against a build of that same snapshot.
- **Why:** other agents edit `pipeline/` while you build, so their half-done changes land in your out.html. A QA diff blamed the terrain change for house windows another agent was rewriting.
- **Check:** HEAD with your files left out should reproduce `work/build/vNN.html` byte for byte. Link `research/`, `refs/` and `work/voice` into the snapshot, or the build tries to fetch assets and TTS. This holds again from v91 (checked 2026-12-01); it did not for v90, which predates the landmark registry step (`lmreg`).
- **Name the folder for your task:** the session scratchpad is shared by every agent of the session. A `git archive | tar` into `scratchpad/snap/` overwrote the car entry agent's snapshot (its uncommitted `carentry.js` and `doors.js`) on 2026-12-02; it was rebuilt from its saved patch. Check the folder does not exist before extracting into it.

## 4. Debugging order (the car-body bug took three wrong theories before this)
1. **Reproduce the user's exact path** (walk up, E, drive), not a shortcut. A shortcut (`takePark` instead of E) gave a different bug.
2. **Bisect by build:** run the same repro on the previous `work/build/vNN.html`.
3. **Measure the broken value, then trap its writers.** Wrap the setter or the array element (`Object.defineProperty(obj.matrixWorld.elements, 12, …)`, or a property's `visible`) and log stack traces during frames.
4. **Keep interventions independent.** Each one gets its own run or is undone before the next. Changing the camera, geometry and material in one sequence made results look like fixes that were not.
5. **Probe during frames, not only between them.** Flags and matrices can be toggled inside the frame and look fine afterwards.

## 5. Use the shared tools instead of writing new ones
- `work/runtests.sh`: every suite against one page, one line each (rule 7).
- `pipeline/WRAPS.md`: which steps wrap, replace or patch each function, in build order (`python3 pipeline/wrapmap.py`).
- `work/qa/run.mjs` and `work/qa/lib.mjs` (`openGame`): open the game with an eval hook.
- `work/terrain2/tools/`:
  - `probe.mjs`: run a JS file inside the game and print JSON.
  - `shots.mjs`: camera views to JPGs.
  - `sheet.py`: contact sheets.
  - `carbug3.mjs`: walk-in-and-drive repro.
- `work/stage/`: pose, capture and measure characters on a one-street copy of any page (`build.mjs` then `drive.mjs`). The body is on screen in about 15 s instead of 2 to 4 min, and bone rotations match the full page to 0.002 degrees (`check.mjs`). Boot the town only for what the stage cannot show.
- `research/mh/trial/ubc/tools/`: character model checks.
  - `inspect_glb.py` (Blender): a raw GLB in rest pose, close-ups plus a count of skin vertices outside the cloth (`POKE` lines).
  - `close.mjs` (stage): zoomed close-ups of the posed body. Zoom from 3 m; a camera nearer than about 0.6 m clips the body.
  - `rim.mjs`, `hem.mjs`, `hands.mjs`, `oneshot.mjs` (stage): open-edge ticks, hem tilt and weights, hand angles, punch and hit frames.
- **Rest pose first:** a fault that is in the rest-pose GLB is geometry; one that only shows posed is weights or the pose itself. His "hem ticks" were the hem ring following a pelvis the idle clip tilts back (its back edge 16 cm below its front), and "teeth" on her back neckline were hair tips, seen only at a 20 cm frame.
- Copy one before writing a new one.
- Trial or spike work lives outside `pipeline/` (for example `research/mh/trial/ubc/` patches a copy of index.html).

## 6. Keep tool output small
- **Don't grep the 55 MB HTML directly.** Grep the code lines: `awk 'length($0)<6000' index.html > code.js`.
- **Print summaries:** counts, top 5, worst value. No raw JSON dumps, base64, or full logs into the context.
- **Long test runs:** use `work/runtests.sh`, or write to a log file and `grep -E '^(PASS|FAIL)'`.

## 7. Run the suites with `work/runtests.sh`; rerun only what is listed as flaky
- `sh work/runtests.sh page.html [suite ...]` runs the suites one at a time, with each one's arguments and base page, and prints
  one line per suite. Logs: `work/testlogs/<page>_<time>/`. All of them take about 75 minutes; name suites to run a few.
- Checked on `work/build/v90.html`, 2026-11-30; the landmark, house, objects, partywall, parked2, cars2, housetypes, slim,
  houseshade and tex suites on HEAD's chain (pipeline tree d2dc5e8) the same day. A check that is not on these lists and fails is a real failure.

**Flaky: rerun once before investigating**
- `test_steps`: "townsfolk: one standing on a stoop" (ped 0's state at that moment). Failed 1 of 2; 2 of 3 on work/build/wheels.html (2026-12-01, the ped had gone to talk or walk), passing on v91 the same evening.
  Twice more on 2026-12-05 on v93-all, each passed on rerun: `FAIL townsfolk: one standing on a stoop is drawn on its top; walkers sent across the test platform go round it {"ok":false,"stand":{"i":0,"drawnLift":0,"top":0.4364128177967428,"mode":"talk"},"walkers":{"samples":1440,"inside":0}}`; the stand is ped 0 and its `mode` is talk or walk when it fails.
  2026-12-12, suite alone: 3 of 11 on the looks page, 5 of 10 on v93.
- `test_steps`: "a 0.8 m edge stops him walking; a running jump lands him on top; walking off is a fall to the ground". 2026-12-12: 1 of 11 on the looks page, 0 of 10 on v93, passed on rerun; the landing read `lift` 0.694 against the 0.7 limit while it was still rising to 0.8 (`jumped.lift` is sampled 0.5 s after the jump, a timing race).
- `test_fight3`: `spacingRingAndVariety`, 2026-12-12 alone: 2 of 8 on the looks page, 2 of 7 on v93 (passed in the full run on v93 the night before). `lockOnAndFightCamera` 1 of 8 and 1 of 7, no other load on the machine.
- `test_doors`: `windowSteady_accord7`, twice on 2026-12-05 on v93-all (the merge runs), each passed on rerun: `windowSteady_accord7 {"ok":false,"flips":0,"jumps":2,"on":false,"frames":60,"lum":[0,75],"state":"false,false,1,MeshLambertMaterial1"}` and `{"ok":false,"flips":0,"jumps":1,"on":false,"frames":60,"lum":[45,72],...}` (passing: jumps 0, lum [75,75]); the first frames of the window read dark.
- `test_carentry`: `noJumpInOut` (one row of the car/side table reads the player moved by hundreds of metres or one limb past the allowance). 2026-12-05 on v93-all, 1 of 9 alone and 1 of 9 with a picture browser beside it, each passed on rerun: `noJumpInOut {"ok":false,"bad":["m audi80-1 hips","m audi80-1 head","m audi80-1 hand","m audi80-1 foot","m audi80-1 onEdge", ...` (row `m audi80 pass`: hips "197.4 in in:0.00") and `{"ok":false,"bad":["m zafira_a1 hips","m zafira_a1 head","m zafira_a1 hand"],...`.
- `test_carentry`: `headUnderRoof` (a sample sits on the zone edge, about 1.05 m to the side). Failed 1 of 2.
- `test_carentry`: `doorNeverThroughBody` (w124, 279 vertices on the passenger side getting in; sprinter, 55 vertices on the passenger side; data unchanged). Failed 1 of 6 on the w124; on the sprinter 2 of 4 (2026-12-01, two runs, each passed on rerun).
- `test_trees5`: "same tree near and far ... 1440p" (IoU 0.829). Failed 1 of 2.
- `test_trees5`: `cost: models against trees3 cards and trees4 impostors ...` (forest 6.8 ms models against 4.8 cards, street 8.85 against 6.4; a timing check). 2026-12-12 1 of 11 on the looks page, 0 of 10 on v93; "wind turns the twigs (the leaves change between two times), shadows too" 1 of 10 on v93, 0 of 11 on the looks page.
- `test_wheels`: `pondPatrolAndWreck` (`over25s` 2.07 against the 2 s limit). 2026-12-12 1 of 11 on the looks page, 0 of 10 on v93.
- `test_kit`: `cost` (`meshesAdded` 0 instead of 1). Failed 1 of 2. 2026-12-12: 1 of 4 (`meshesAdded` 2); it runs HEAD's own chain, not the page given.
- `test_houseshade`: "same draw calls, triangles..." (140971 against 146603 triangles) and "level 5: wall foot darker". Failed 1 of 3 on the v90 chain.
- `test_parked2`: `street/within60Drawn` (1 of 18 parked cars within 60 m not drawn). Failed 1 of 2.
- Seen once on 2026-11-29, not since: `test_carentry` `throttleCancelsLatch`, `test_cars4` `vanCollidesAlongItsLength`.
- Seen once on 2026-12-01: `test_jobs` `crowdMoreAtHotspot` (on avg 5.08 against off 6.48, passed on rerun).
- Seen once each on 2026-12-01 on work/build/wheels.html, `test_drive3`: `aiSlowsBeforeBump` (the test car never came within 9 m of the bump, withBump and noBump null) and `pedCrossesBumps` (one walker in cross mode ended 39 m off); each passed on rerun, and v91 passed once.
- Seen once on 2026-12-02, `test_roadpaint` (not in the runner: it takes a base page, `node work/test_roadpaint.mjs page.html base.html`), work/build/wheels.html as base: the four `flicker*_phone` checks (far 0.295 -> 0.307); wheels.html itself gave 0.307 on the next two runs. Once `flickerGraze_desk` 1.388 -> 1.389. The checks allow no increase at all.
- Seen on 2026-12-01 on `work/build/v91.html`, `test_fight3`: `lockOnAndFightCamera` failed twice (camToMidM 2.15 and 2.22, inView false) and `knockdownFallsThenGetsUp` once (fall null) while the owner's Chrome had the game open at over 100% CPU; the same page passed 11/11 before and after. Load-sensitive: rerun with nothing else rendering.
- Seen once on 2026-12-01 on v91: `test_grass2` `noTuftsInProps_gvhouse` ("tuft px inside 4", passed on rerun); `test_react` `reactionCutsOwnTalkLine` (said held another line, groupSayAfter 2.3, passed on rerun).
- Seen on 2026-12-02 on the swim/climb builds: `test_mhchars` `legColourMatches` once (body 8 over its allowance by 62, passed on rerun); `test_fight3` `lockOnAndFightCamera` once (passed on rerun); `test_kick` `proceduralFallbackWithoutClip` (TypeError reading 'uuid' after the check sets `CHAR.clips.kick` undefined) on HEAD 12f4f02's own build and once on the swim/climb build, passed on the next run; `test_chars` `nearUseGlbFarDoNot` once (a far person at 78.8 m instead of 120, passed on rerun).
- `test_talk` "4 nearby groups all get a bubble" (`live` false for one group): the check takes the first two free townsfolk, and a kid among them has no guard, so people2's guard rule hides it on the next step and its group ends; not the pond rule (no shore within reach of the four spots). 2026-12-02, suite: 2 of 4 on v91, 4 of 4 on work/build/wheels.html (12f4f02, before the pond rule), 2 of 3 on HEAD 03a4d3d; in-page repeats of the check: 5 of 10 on v91 and 4 of 10 on work/build/pedwater_fix.html, every failure a talk member hidden by that rule. "talk 60-80 m"/"95-130 m, run N" ending at once with one member (`s` 0, `mem` 1) is likely the same; the soak and "no group ends on a timeout" failed once on wheels.html (a group cut at line 6 of 9).
- `test_talk2` "no line repeats within a conversation": the greeting block `Sveik{as|a}.` / `Sveik{as|a}.` (A and B the same text, in v94 as well) gives "Sveika.", "Sveika." when both are women. 2026-12-13: 3 of 5 on v94, 1 of 6 on v95-all.
- `test_slim`: the three "frame as before" checks (square, park, night) failed together once on 2026-12-12 on v93-all and passed 18/18 on rerun.
- `test_ambient` `blobsPhoneEverywhere`: failed 2 of 12 on v93-all (2026-12-12; `near` 0, `n` 9, the player back at the spawn point [-121.5,-87.2] instead of the parked block), 0 of 6 on v92; not looked into. `birdsSummer` once on v92 (17 calls covered 5 of 6 clips).
- QA bot model "floats": vertical edges whose foot is on the ground are reported from the upper vertex (tower, lmstation,
  lmvil3a, lmmaxx), and the bus, goals and bushes are not buildings.

**Failing every run: not flaky, do not rerun** (each is an open line in `CLAIMS.md`)
- `test_mhchars`: `topColourMatches`: the far figure has no midriff for crop tops (bodies 4, 6), and body 7's print depends on the run's tint.
- `test_chars` `clipSwitches` (no `getup` clip name after `death`: fight3 plays the get-up as a layer) and `test_marozas` `stripesEveryPose` (every stripe count 0), both on HEAD 12f4f02's own build as well; `test_fight` `heatWithWitness` and `playerKnockedOut` on v91 and on 12f4f02 + the swim/climb fix (seen 2026-12-02, not looked into).
- `test_ambient` `streamByWater`: fails on v92 and v93-all alike.
- `test_talk3` "every script has 2-6 lines and does not end on a question", `test_hud2` `progress rises through the download` and `test_fight` `heatWithWitness`, `playerKnockedOut`: fail on v94 and v95-all alike (2026-12-13).
- `test_streets` "100 street solids do not push a ped out" (`pushed` 2162, the same `bad` list): 5 of 5 on v95-all and 5 of 5 on v94, 2026-12-13. `test_voice` (waitForFunction timeout after the rasVoice check) 5 of 5 and `test_bubbles` (timeout or error) 5 of 5 on both. weather2 needs a base page: `node work/test_weather2.mjs page.html base.html` (v95-all against v94: 14 of 14); the runner does not supply one.

**Limits moved** (the game measured right, the check sat on the old number)
- `test_fun` `jumpAirTimeBySpeed` slow-run air `< .5` -> `< .55` s (2026-12-02): since 03a4d3d the wheels read the road as drawn, and at ramp s2 (Rytų g.) the drawn road under the kicker's crest is a 6 m ribbon chord sagging 4-5 cm under the old GY+10.6 cm (a round-join disc's rim stands 4.5 cm proud of it at u -1.25 m); the ramp is drawn on that road on both builds, so its crest is 4 cm lower, the rear wheels leave it 2 frames sooner and the hop goes 0.47 -> 0.50 s (landing frame unchanged). Slow runs v91/v92, s0-s7: .32/.33 .38/.40 .47/.50 .40/.40 .38/.38 .37/.37 .40/.37 .37/.35; fast 0.92-1.40 / 1.03-1.38 (limit >= .8). Margin left: 3 frames. Evidence `work/v92/funjump-2026-12-02/`.
- `test_perf3` phone clock check ("game time advances at real time") now measures game time by the page's own clock (`todSec` since daypace, else 40 s an hour); daypace runs 245 s by day, so the old fixed 40 s read 0.16 (d8c3b5c).
- `test_ambient` `blobFollowsMovingCar` now places the player and camera 150 m from a traffic car: perfTick draws only cars within 400 m of the camera, which earlier checks leave up to 950 m away (1e3b5a9).

**What the runner supplies**
- `test_nature`: base `work/build/v88.html`. `test_water4`: base `work/build/v86.html`.
- `test_grass2`: HEAD's chain without `grass2`. `test_edges`: without `edges` and `grass2` (grass2 asserts it runs after edges).
- `test_kit`: the chain does not build without `kit` (yardprops needs its `defDoor`), so it runs on HEAD's chain cut after `kit`
  against the chain cut before it, not on the page given. `test_slim`, `test_houseshade` and `test_tex` the same way (the chain
  does not build without them). `test_housetypes`: HEAD's chain without `housetypes`.
- `test_doors`: the see-through glass checks run only while `doors.js` has `D.glass` on; with it off `glassOpaque` runs instead.

A broken check filed as flaky hides real regressions: `test_cars4` `wheelsTurnAndSteer` was listed here as flaky while the test
was reading a traffic car that perf.js had hidden.

## 8. Two browser slots: suites and timings in one, pictures in the other
- Another job's `pkill` or memory pressure kills headless Chrome mid-run (`Target page closed`, exit 144). Run tests in the foreground, one at a time per slot.
- `sleep` is blocked: wait on a condition instead.
- A wait loop on `pgrep -f <pattern>` matches its own command line and never ends. Run long jobs in the foreground with a timeout.
- An idle Mac sleeps in 15-minute naps and the suite in progress stalls with it (`pmset -g log`): pedbush took 1010 s and gvpoker
  failed two timed checks. `work/runtests.sh` holds `caffeinate` for its run; do the same for any other long job.
- Do not edit a shell script while it runs: sh reads it as it goes.
- On battery with the lid closed the Mac sleeps whatever `caffeinate` holds; a full run needs AC power: check `pmset -g batt | head -1` first. Run 4 (2026-12-11) lost 41 suites to page-load timeouts this way.
- The page loads three.js from `cdn.jsdelivr.net`; on 2026-12-12 13:08-13:43 its DNS returned NXDOMAIN and every page load timed out (`ERR_NAME_NOT_RESOLVED`, `page.waitForFunction: Timeout`). Before a run and when loads time out, check `curl -sI -m 10 -o /dev/null -w '%{http_code}' https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js` prints 200.
- `runtests.sh` `base()` links `research` and `refs` from the checkout it runs in, and a worktree lacks the git-ignored `research/assets/**/*.glb`: in a worktree build `work/build/bases/<tree>/snap` by hand with those links pointing at the main repo (edges, grass2 and kit were SKIPped "no base" otherwise). Make `snap/research` a directory of links into the main repo's, except `assets/characters/ubc`, where the branch's tracked `.json` files go over the main repo's files, or `add_mhchars.py` stops on a missing `.json`. A worktree also lacks the git-ignored files of `work/` (`shopsigns_audit.js`, `three`, `voice`, ...): link them from the main repo's `work/` before a run, and remove the links after. `mhchars` takes about 16 minutes: run it with `LIMIT=1800` (the default 900 s ends it TIMEOUT).
- **Slot 1, `work/.browserlock`:** test suites and every timing or frame-cost measurement. Take it in its own simple command, only if the file is absent: `echo <name> > work/.browserlock`. Delete it when done. If it exists, do not wait, poll or sleep: prepare your scripts and hand back with the first line "ready for the browser".
- **`quiet`:** a holder that needs the machine to itself (perf suites, frame-cost or any other timing measurement) writes `<name> quiet` into the lock. A `quiet` run must not start while `work/.shotlock` exists.
- **Slot 2, `work/.shotlock`:** one picture-only browser at a time: screenshots, pose and position measurements, film frames, nothing that judges timing. Take and release it the same way. It may run while `.browserlock` is held, unless the lock says `quiet`, and must not start if it does. If it cannot start, hand back with the first line "ready for a picture slot".
- **What stays valid:** anything proven by pictures taken beside a suite. Any timing number taken while the other slot was in use is not valid.
- **Measured 2026-12-05** (v93-all 2f81eb5; picture load = a second headless Chrome with real rendering at 1280x720 cycling the park, a street with traffic and a close car, flat out, 341 shots a minute alone; machine load average 1.4-3 at the start of each block):
  - Eight suites (steps, doors, wheels, people, start, climb, carentry, swim) x3 each way. Alone: 24 of 24 runs passed every check. With the picture load: 22 of 24; the two failures were the stoop check of steps (listed in rule 7, 1 of 3 with load, 0 of 3 alone) and `noJumpInOut` of carentry (1 of 9 with load, and 1 of 9 alone, so it is flaky either way; now in rule 7). No check failed that does not fail alone.
  - Wall time, mean of 3, alone to with load: steps 80 to 82 s, swim 43 to 45, doors 46 to 52, start 90 to 98, climb 56 to 69, wheels 114 to 138, carentry 61 to 89 (73-108), people 133 to 177. Timings move, results do not.
  - perf3 passed 20 of 20 all six times; its numbers did not move: desktop cadence 60.0-60.1 fps both ways, phone median 33.3-33.4 ms, p95 35.4-47.6 alone and 36.4-49.6 with load, wall 63 to 66 s. They are capped at the display rate, so perf3 cannot show a cost change. A direct probe (step, render and GPU wait of one frame, 300 frames, three runs each way) gave a median of 24.3 ms alone and 24.0 ms with the load, runs spread over 22.6-25.0. Both stay in slot 1 anyway: the load ran on a mostly idle machine, and the suites it slowed by 3 to 46 percent are the ones that judge timing.
  - The picture work itself slowed by 14 percent while a suite ran: 295 shots a minute on average (230-358) against 341 alone.
  - Exclusive list from this test: none beyond perf3 and timing measurements.

## 9. Read less up front
- **Read:** `ARCHITECTURE.md` and the part of the round brief for your step, then only the reports your task names.
- **Look the rest up when needed:** `grep -n` the code, not whole files.

## 10. Choose the model by task
- **Cheaper model:** running suites, rebuilding, contact sheets, rerunning QA.
- **Strongest model:** diagnosis, design and review, and visual or geometry judgement (shapes, garments, posture).
- **Why:** the cheaper model spent six rounds on a body shape that the strongest fixed in one by changing the method.

## 11. A claim needs evidence newer than the thing it describes
- **Rule:** before reporting "fixed", check that the screenshot or log is newer than the build or asset it shows. Scripts must stop loudly when a step fails.
- **Why:** an agent twice reported fixes from captures older than the model, and an export script kept the old GLB when Blender failed.

## 12. Look at it where the player sees it, early
- **Rule:** get a rough version into the game, in the pose and camera the player sees, before polishing.
- **Why:** six rounds went into T-pose renders. The real faults (profile shape, yellow skin, torn seams, hands through hips) only showed in-game with the arms down.

## 13. After two failed tweaks, change the method
- **Rule:** if adjusting constants fails twice, stop and question the approach.
- **Why:** a procedural bump was retuned for six rounds, each fix trading one fault for another. Rebuilding it as real geometry worked first time.

## 14. Measure what can be measured
- **Rule:** turn "looks wrong" into a number (clearance in cm, tilt in degrees, distance from a reference surface) and tune against it.
- **Why:** hand-through-hip clipping and a suspected lean were argued from pictures until measured. The numbers showed one of the theories was wrong.

## 15. One agent per output file
- **Rule:** do not let two agents rebuild the same output. Sequence them or give each its own file, and name captures by what they show, not by index.
- **Why:** two agents rebuilt the same trial page, and index-named captures pointed at the wrong character after the default changed.

## 16. Everything in index.html is public
- **Rule:** the page embeds its assets, so anything built into it ships on the next push. Keep trial assets in an ignored folder and patch a copy of index.html instead. Check licences before embedding.

## 17. Settled owner decisions
- On-screen text is Lithuanian everywhere (owner, 2026-12-12); the name, credits line, key caps and place names excepted. New player-facing text is written in Lithuanian at its source; no translation layer.
