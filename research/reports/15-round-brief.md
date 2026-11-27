# Round brief: looks, water, feel, goals (2026-11-26)

Source of every idea: `research/reports/14-similar-games-research.md` (part 2 has the file:line references into the
repos in `research/repositories/similar/`). Read `ARCHITECTURE.md` first.

## Rules for every agent
- **Base:** `work/build/v84.html` (= `index.html`). Copy it into your scratch dir and run your own splice on the copy:
  `cp work/build/v84.html $D/base.html && cp $D/base.html $D/out.html && python3 pipeline/add_<step>.py $D/out.html`.
  `$D` = `work/<step>/` (gitignored). Do not run `pipeline/build.sh` and do not edit it.
- **Never touch:** `pipeline/build.sh`, `index.html`, `work/build/`, git (no commits), `pipeline/gvidas.js`,
  `pipeline/gvpoker.js`, `add_gvpoker.py`, `fightvox.js`, `policehit.js`, `housetypes.js` and their `add_*.py`, and
  `voice.py`'s GEMINI_ORUS (another session owns those), or another agent's files. `fightvox`, `policehit` and
  `housetypes` already wrap `toast`, `dmgPed`, `hurtCar`, `updatePolice`, `buildingSpec`, `camFeel` and `frame` at
  runtime, and gvpoker wraps `carImpact`, `runOver` and `toast` and listens for the toast text 'Ran a red light': wrap
  them again, never replace or rename, keep that toast text, and run `test_fightvox`/`test_policehit`/`test_housetypes`. Known flaky:
  `test_cars4` wheelsTurnAndSteer (rerun on a 0); `test_drive3` pedCrossesBumps already fails on v76+. Existing pipeline files are read-only:
  change behaviour from your own splice (wrap by renaming, `fn0 -> fn`, or patch shader text at runtime), as every step
  since v37 does.
- **Your files:** `pipeline/<step>.js`, `pipeline/add_<step>.py` (anchors guarded by `assert h.count(a)==1`; inserting
  before `// ---------- boot ----------` is the usual place), `work/test_<step>.mjs` (the `window.__t` hook before
  `function drawMini(){`, see `work/test_policehit.mjs`), `research/reports/<step>.md`, and assets under
  `pipeline/<step>/` with a `SOURCE.md` (url, licence, author).
- **Order:** your step will run after `dialog` and after the steps listed above yours on the board, so it must work on
  top of v84 alone and must not depend on another new step.
- **Tests:** Playwright on Metal (`--use-angle=metal`), loaded from career-ops as the existing tests do. The machine has
  24 GB and up to eight agents: run **one browser at a time**, close it, and do not leave servers running. Your test must
  PASS, and `node work/test_fight2.mjs`, `test_policehit.mjs` and any existing test that touches what you wrapped must
  still PASS on your out.html. Report frame cost in ms (render or JS), not just fps: vsync hides headroom, and other
  agents make fps noisy.
- **Screenshots:** before and after, same camera, saved in `work/<step>/shots/`; look at them yourself.
- **Credits:** anything that needs attribution goes in your report under "Credits to add"; the integrator adds it.
- **Code style (owner's rules):** minimal comments, only for what the code cannot say; no narration, no step comments,
  no emoji, no speculative config or abstractions; smallest change that works; no new runtime dependency unless the
  brief says so. Lithuanian for in-game text.
- **Report** (`research/reports/<step>.md`, plain English, short): what changed, numbers measured, before/after shot
  paths, what you tried and dropped, known limits, credits to add.
- **Phones:** `PHONE` is the phone flag. Anything costly must be off or cheaper there.

**Later agents (weather2, nature, goals, ambient, bushes, ...):** use `work/round/base.html` instead of v84. It is v85
(v84 + groundtex) + water4 + credits2, so new ground tiles and the Seascape water are already in it. Water hooks:
`W4.ice.value` (0..1), pond meshes `w4Ponds`, colours `W4_COL` in `pipeline/water4.js`. Ground tiles: `pipeline/groundtex.js`
wraps `grainShader`.

**Agents started after look2 (interiors, shopsigns, jobs, ...):** use `work/round/base2.html` = v85 + look2 + trees3 +
water4 + police2 + carentry + credits2. look2 changed the colour pipeline: author colours and textures as display (sRGB)
values with `NoColorSpace` (the pipeline converts), never set `SRGBColorSpace`, pass display constants mixed in after lighting
through `lk2()`, keep emissive under .5 unless it should bloom at night. Read `research/reports/look2.md`.

## Board
| Wave | Step | Model | What |
|---|---|---|---|
| 1 | `fixshader` | opus | Program cache keys for patched materials (Maxima glow/sign and every landmark loader), shader warm-up behind the loader, stutter test, `rasData` through the deflate path |
| 1 | `look2` | opus | Tone mapping on + palette retune, night windows by hour and switching on one by one, bloom, sky-coloured fog with sun glow |
| 1 | `groundtex` | sonnet | Tiled photo textures with cracks and grime on asphalt, pavement, grass and gravel |
| 1 | `water4` | opus | Sketchbook's Seascape water, calmed for ponds and the river, combined with the existing mirrors |
| 1 | `carentry` | opus | Walk to the door, sit, slide in; hold E to brake and get out; roll out at speed; walking springs and lean; gear-change torque cut |
| 1 | `police2` | opus | Police that need to see you; IDM traffic following |
| 2 | `trees3` | opus | Leaf-card crowns near the camera, light through leaves |
| 2 | `goals` | sonnet | Achievements + paint unlocks, daily race, splits, ghost, toast queue, respawn fade, confetti |
| 2 | `ambient` | sonnet | Birds, crickets, owl, rooster; blob shadows under cars |
| 3 | `snow2` | opus | Snow that builds up and melts, ruts, frozen ponds you can drive on |
| 3 | `shopsigns` | sonnet | Shop signs from OSM |
| 3 | `interiors` | opus | Fake rooms behind windows and shop interiors |
| 3 | `pad` | sonnet | Gamepad and analogue phone stick |
| 3 | `jobs` | sonnet | Hidden spots in unvisited streets, local odd jobs, crowd hotspots |

## Round 2 (2026-11-26, after v86)
Base for every round-2 agent: `work/round/base3.html` (= v86 = index.html). To test, copy it and re-run your own changed
step on top only if your step is new; if you edit an existing step file, rebuild from `work/v85/out.html` with the v86
order in `research/reports/16-round-integration.md` (`work/v86/build86.sh` shows how). Same rules as above. Each agent
owns only the files named in its brief.
