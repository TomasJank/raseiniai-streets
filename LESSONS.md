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
- `test_carentry`: `headUnderRoof` (a sample sits on the zone edge, about 1.05 m to the side). Failed 1 of 2.
- `test_carentry`: `doorNeverThroughBody` (w124, 279 vertices on the passenger side getting in; sprinter, 55 vertices on the passenger side; data unchanged). Failed 1 of 6 on the w124; on the sprinter 2 of 4 (2026-12-01, two runs, each passed on rerun).
- `test_trees5`: "same tree near and far ... 1440p" (IoU 0.829). Failed 1 of 2.
- `test_kit`: `cost` (`meshesAdded` 0 instead of 1). Failed 1 of 2.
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
- QA bot model "floats": vertical edges whose foot is on the ground are reported from the upper vertex (tower, lmstation,
  lmvil3a, lmmaxx), and the bus, goals and bushes are not buildings.

**Failing every run: not flaky, do not rerun** (each is an open line in `CLAIMS.md`)
- `test_mhchars`: `topColourMatches`: the far figure has no midriff for crop tops (bodies 4, 6), and body 7's print depends on the run's tint.
- `test_chars` `clipSwitches` (no `getup` clip name after `death`: fight3 plays the get-up as a layer) and `test_marozas` `stripesEveryPose` (every stripe count 0), both on HEAD 12f4f02's own build as well; `test_fight` `heatWithWitness` and `playerKnockedOut` on v91 and on 12f4f02 + the swim/climb fix (seen 2026-12-02, not looked into).

**Limits moved** (the game measured right, the check sat on the old number)
- `test_fun` `jumpAirTimeBySpeed` slow-run air `< .5` -> `< .55` s (2026-12-02): since 03a4d3d the wheels read the road as drawn, and at ramp s2 (Rytų g.) the drawn road under the kicker's crest is a 6 m ribbon chord sagging 4-5 cm under the old GY+10.6 cm (a round-join disc's rim stands 4.5 cm proud of it at u -1.25 m); the ramp is drawn on that road on both builds, so its crest is 4 cm lower, the rear wheels leave it 2 frames sooner and the hop goes 0.47 -> 0.50 s (landing frame unchanged). Slow runs v91/v92, s0-s7: .32/.33 .38/.40 .47/.50 .40/.40 .38/.38 .37/.37 .40/.37 .37/.35; fast 0.92-1.40 / 1.03-1.38 (limit >= .8). Margin left: 3 frames. Evidence `work/v92/funjump-2026-12-02/`.

**What the runner supplies**
- `test_nature`: base `work/build/v88.html`. `test_water4`: base `work/build/v86.html`.
- `test_grass2`: HEAD's chain without `grass2`. `test_edges`: without `edges` and `grass2` (grass2 asserts it runs after edges).
- `test_kit`: the chain does not build without `kit` (yardprops needs its `defDoor`), so it runs on HEAD's chain cut after `kit`
  against the chain cut before it, not on the page given. `test_slim`, `test_houseshade` and `test_tex` the same way (the chain
  does not build without them). `test_housetypes`: HEAD's chain without `housetypes`.
- `test_doors`: the see-through glass checks run only while `doors.js` has `D.glass` on; with it off `glassOpaque` runs instead.

A broken check filed as flaky hides real regressions: `test_cars4` `wheelsTurnAndSteer` was listed here as flaky while the test
was reading a traffic car that perf.js had hidden.

## 8. Run one browser at a time
- Another job's `pkill` or memory pressure kills headless Chrome mid-run (`Target page closed`, exit 144). Run tests in the foreground, one at a time.
- `sleep` is blocked: wait on a condition instead.
- A wait loop on `pgrep -f <pattern>` matches its own command line and never ends. Run long jobs in the foreground with a timeout.
- An idle Mac sleeps in 15-minute naps and the suite in progress stalls with it (`pmset -g log`): pedbush took 1010 s and gvpoker
  failed two timed checks. `work/runtests.sh` holds `caffeinate` for its run; do the same for any other long job.
- Do not edit a shell script while it runs: sh reads it as it goes.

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
