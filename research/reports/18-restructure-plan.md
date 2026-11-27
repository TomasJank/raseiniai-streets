# Restructure plan: from splice steps to source modules (2026-11-27)

Written by a Fable planning agent after v87 (read-only study; nothing prototyped). To be executed after v88 is
integrated, by Opus agents in waves. Gate for every wave: v87's test pass/fail set (report 17) and the QA bot (work/qa)
diff within its noise floor.

## Findings that shape the plan
- The shipped module is one closure: 2.24 MB, ~16,100 lines, ~894 top-level functions, ~150 mutable top-level names.
- Wrapping is mostly runtime reassignment (`{const be=buildExtra;buildExtra=function(){...}}`): ~144 reassigned names
  against 24 textual `fn0` renames. Worst: buildExtra (21 wrappers), addBuilding (20), buildFacadeDetails (9),
  charAnim, charTick (7), press, buildWorld, gfxRender (6).
- ES modules forbid assigning to an imported binding, so every chain must be collapsed before its function can leave
  the shared scope. This fixes the wave order.
- The web build already exists: `pipeline/split.py`, `split.js`, `sw.js` turn a built page into index.html plus
  `assets/<id>.<hash>.<ext>` (test: `work/test_split.mjs`, numbers: `research/reports/13-load-performance.md`);
  `pipeline/assets.js` already falls back to `window.RAS_FILES`. Reuse it.
- 118 of 162 step .js files are inserted verbatim; add_facades2.py (45) and add_solid.py (38) are the heavy inline patchers.
- 122 test files inject their API before `function drawMini(){`; setters are mostly scalars (tod, heat, cash); 6 suites stub functions.
- Commit a baseline before anything moves.

## Recommendation
Incremental, not big-bang. First materialise the build output as source fragments that a ~200-line Node script
concatenates into the same closure (byte-identical gate), removing every text anchor at no behavioural risk. Then
collapse wrapper chains and shader stacks while still in the shared scope (test-gated). Only then remove the closure and
move systems into real ES modules bundled by esbuild, leaf-first.

## Target layout
```
src/  shell.html  main.js  manifest.json (transitional, empties out)
  core/  boot loop(frame) order(ordered call lists) state(S) util input(press,pad) save perf(perf,perf2,perf3) debug
  data/  osm assets(ASSETS,agUnpack) blocks
  world/ build(buildWorld,addBuilding) terrain(GY,ground,steps) roads(roads2,roadpaint,signals) env(tod,updateEnv,weather)
         water(water3,water4,swim) props(props2,objects,yardprops,breakables,shopsigns)
         buildings/(facades,facades2,roofs,kit,housetypes,bld2,interiors,partywall,slim) landmarks/ nature/(trees,bushes,grass,nature)
  render/ renderer(gfx,gfxRender,GTAO,bloom) look(look2) warmup(fixshader) patch materials shaders/
  vehicles/ drive models(cars,cars3,cars4) mesh(makeCarMesh,carlook,carpaint,doors) traffic parked entry(carentry) sound
  people/ peds chars(chars,mhchars,clothes) talk(dialog,react,voice) fight(fight,fight2,kick,jump,fightvox) animals pedbush
  police/ police(updatePolice,driveCop,police2) hit(policehit)
  missions/ missions races story(story,gvidas,gvpoker,club,marozas) goals jobs start fun
  audio/ synth ambient sounds     ui/ hud(hud2,drawMini) toast credits
pipeline/ offline Python only: geo/, lidar.py, voice.py, data/*.py, emit.py; legacy/ (frozen build.sh, add_*.py)
tools/ build.mjs materialise.py harvest.py chains.mjs
build/ gitignored: assets/ (all binaries incl. Quaternius), data/*.json, legacy.js
dist/  raseiniai.html (single file)  web/ (index.html, sw.js, assets/)
```

## The v37 closure: incremental extraction
- A, materialise (wave 0): `tools/materialise.py` runs build.sh, splits the module at its 154 `// ---------- name ----------`
  markers into fragments under src/ (hand-written marker-to-path table), lifts markup to shell.html and data blocks to
  build/assets/, writes manifest.json in order. `tools/build.mjs` concatenates them back. Gate: byte-identical vs
  build.sh. Rerunnable; during the dual period src/ is generated and features keep landing in pipeline/.
- B, switch (end of wave 1): src/ becomes the source of truth; build.sh and add_*.py move to pipeline/legacy/.
- C, real modules (waves 4-5): remove the IIFE so the legacy concat is one module (build/legacy.js); systems leave it
  leaf-first (util, data, synth, state, patch first; loop and boot last). Rule: no top-level side effects beyond constant
  tables; each module exports init(), called in explicit order by core/boot.js (avoids TDZ errors from import cycles).

## Wrapper chains: direct composition with ordered lists
No event bus or priority registry. `tools/chains.mjs` lists every reassigned function with its wrapper sites in order.
- Before/after (updateEnv, updateTraffic, gfxRender, buildExtra, frame, updateFalling, drawMini): each wrapper body
  becomes a named function; `src/core/order.js` holds one array per chain in old build order (e.g.
  `ENV_STEPS=[envBase,look2Env,weather2Env]`); the owner runs `for(const f of ENV_STEPS)f(dt)`.
- Claim/dispatch (addBuilding landmark claims, press keys): a Map / ordered handler list in the owner; returning true consumes.
- Around/guard/state swap (d3Cop clamps, policehit's muted toast, perf3 swapping world.cars, jobs hiding mission):
  hand-merge into one function with an explicit parameter or flag; one named test each (these caused the jobs freeze,
  perf3 car loss and the tow bug).
When chains.mjs reaches 0, build.mjs fails on any assignment to a top-level function name.

## Shader patches: named, ordered lists per material
`src/render/patch.js` (~25 lines): `patched(mat,list)` sets onBeforeCompile to apply list items in order and
customProgramCacheKey to the joined patch keys; `rep(sh,stage,a,b)` throws on a missing anchor (today a failed GLSL
replace is silent). `render/materials.js` declares lists (GROUND, FACADE, LEAF_CARD, crown, water, car paint, character);
patch objects live in render/shaders/. Replaces 99 onBeforeCompile sites and the grainShader/hsShader/fdMat/facadeShader
wrappers. Keep fixshader's hash key until every material uses patched(). Gate: `work/shaderdump.mjs old new` compares
per-material shader text hashes; must match v87 exactly.

## Global state
`src/core/state.js` exports `S` for scalars written by more than one module (tod, heat, cash, mission, waypoint,
mapOpen, shake, fadeT, weather, muted, camMode ...). Other state stays a module-level let in its owner, exported
read-only. esbuild's "cannot assign to import" errors locate every outside writer; those names move to S.

## Data, assets, two builds
- Python stays offline; each add_X.py keeps its data half as pipeline/data/X.py writing through a 15-line emit.py to
  build/assets/, build/data/, build/assets.json. Gate: byte-equal to files harvested from v87.
- Small tables (TEXL, CARS4_FLEET, CARS4_MIX) become JSON imports. Large blocks (rasData, rasVoice, rasCarSnd, gvpVoice)
  stay `<script id>` blocks so offline tools that read rasData keep working.
- `tools/harvest.py <shipped.html>` generalises extract_assets.py; build/ stays gitignored (licence-restricted GLBs).
- Single file: `node tools/build.mjs` -> dist/raseiniai.html (regenerates hud2's boot-progress table).
- Web: split.py on dist until wave 6, then `build.mjs --web` emits directly using split.py's boot/late/lazy classes.
- esbuild from wave 4: `--bundle --format=esm --charset=utf8 --tree-shaking=false`, three/bvh/instanced-mesh external.

## Debug API replacing the drawMini injection
`window.__dbg`: a Proxy over the game's top-level names (a direct-eval accessor in the shared-scope stage; generated
from exports in the module stage, writes via S, an explicit stubs seam for the 6 stubbing suites). It calls
`window.__onDbg(__dbg)` at the old anchor point. `work/lib/hook.mjs` (~20 lines) keeps every suite's API string:
`addInitScript("window.__onDbg=d=>new Function('__dbg','with(__dbg){'+api+'}')(d)")`. Suites then run on the
unmodified shipped file. Spike on test_police2, test_drive2, test_look2 first.

## Waves
| Wave | Work | Gate | Effort |
|---|---|---|---|
| 0 | Baseline commit; materialise.py, build.mjs (concat + duplicate-name check), __dbg, hook.mjs spike | byte-identical HTML; test_split on the split of dist | 2 agents, 1 day |
| 1 | Python data emitters; 122 suites to hook.mjs; QA baseline + noise floor; switch | emitted assets byte-equal; suites = baseline; QA diff within noise | 3 agents, 1 day; ~1 h freeze |
| 2 | Collapse chains per family: frame/update; render; world build; input/UI; vehicles; people/fight; police | family suites per merge; full suite + QA at end; chains.mjs 144 -> 0 | 7 agents, 2-3 days |
| 3 | patch.js, materials.js per material family | shaderdump identical; test_fixshader; QA | 3 agents, 1.5 days |
| 4 | Remove IIFE, esbuild, state.js, leaf modules | full suite, QA, stutter.mjs, boot time | 2 agents, 1 day |
| 5 | Systems leave legacy.js, one agent per src/ directory | per system: suites, QA, no-undef check | 8 agents, 3-4 days |
| 6 | build.mjs --web; delete pipeline/legacy and split.py; rewrite ARCHITECTURE.md | test_split; load numbers vs report 13 | 1 agent, 0.5 day |

About 9-11 calendar days; the game stays shippable daily; from wave 1, new features are a fragment plus one line in order.js.

## The other session
gvpoker.js, gvidas.js, fightvox.js, policehit.js, housetypes.js and voice.py stay at their paths (verbatim inserts,
referenced in place by the manifest) and move with git mv only when that session agrees. They wrap 22 functions (toast,
press, camFeel, carImpact, endStory, placeStoryMarks, runOver, startWorld, updateMission, buildPoker, gvpUpdate,
charAnim, charTick, poseAt, storyTick, dmgPed, frame, hitBouncer, hurtPlayer0, updateFight, hurtCar, updatePolice):
those chains collapse last in wave 2, coordinated with that session.

## Risks
Semantic drift in hand-merged around-wrappers (one chain per commit, named tests, golden v87 alongside); ESM evaluation
order (init() rule); missed imports (no-undef check); shader order/cache keys (shaderdump + fixshader key); flaky suites
(fixed baseline, three reruns, QA noise floor, fixed views/seeds); uncommitted work lost (baseline commit, new dirs only);
add_*.py edits during the dual period (byte gate, rerun materialise).

## Not to do
No big-bang ESM or export-everything codemod; no event bus, ECS, priority hooks, TypeScript or framework; no new web
build system; no gameplay rewrites, renames or formatting during the move; no rasData deflate or async boot; no hand
edits to src/ before the switch; no minify or tree-shaking; do not remove fixshader's key or drawMini early; nothing
from build/assets/ in git.
