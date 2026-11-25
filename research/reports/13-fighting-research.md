# Fighting: research round 2 (2026-11-25)

The research ran 5 search angles over 21 sources and pulled 92 claims from them. 25 claims were checked by 3 reviewers each:
24 held up and 1 was rejected. Every finding below was then checked against `pipeline/fight2.js` (v77). The "Already there"
column says what the code does today, so the list only covers what is new.

| # | Change | Already there | Effort | Source |
|---|---|---|---|---|
| 1 | **Attack budget instead of one token** ("Belgian AI", *Kingdoms of Amalur*). Eight slots around the player, each foe has a weight, and each move has an attack weight under a shared attack capacity. Foes wait on an outer ring and step in only when granted. Light attackers can overlap, heavies take the whole budget. This gives natural flanking and kills the fixed rhythm. | A single token, `cmb.tok`. Whoever takes it blocks everyone for 2 s (`tokUntil=pedClock+2`). That is why `test_fight2` measures attacks every ~3.1 s with a 0.19 s spread. | half a day | Game AI Pro ch. 28, Dawe, "Beyond the Kung-Fu Circle" (gameaipro.com) |
| 2 | **Per-foe jitter on the game clock**, plus random feints (a wind-up with no swing). | `A.atk=1+rand*1.6`, but the shared token hides it. | tiny | Shuyan postmortem (gamedeveloper.com) |
| 3 | **Readable tells.** A warning mark over the attacker's head during start-up (Arkham: blue means counter, red means unblockable). Make the kick or a bouncer haymaker unblockable (red), so dodge has a reason to exist next to block. | Person punches have longer start-up (`PMOVES` su .25/.32). There is no visual tell and no unblockable move. | small | TLOU2 melee design (gamedeveloper.com); Arkham combat analysis (gamedesignskills.com) |
| 4 | **Impact sound and hit sparks.** Layer CC0 punch "thwacks" (Kenney Impact Sounds, OGA "37 hits/punches") under the synth thud and the fightvox cry. Add a small CC0 spark/dust sprite burst at the fist (Kenney Particle Pack). | `punchSnd` is a synthesised sine thud. There are no hit particles. | small | kenney.nl/assets/impact-sounds, opengameart.org/content/37-hitspunches, kenney.nl/assets/particle-pack (all CC0) |
| 5 | **Hit-pause by damage, with a cap.** Make finishers and knockouts clearly longer, e.g. 0.15–0.2 s on a KO, and pause only the attacker on a block. | Per move: 0.06, 0.075, 0.09 s on both fighters. | tiny | Smash Bros. hitlag formulas (ssbwiki.com/Hitlag): reference numbers, not targets |
| 6 | **Target choice and a longer lunge** (Arkham freeflow / Sleeping Dogs pacing). Pick the foe that best matches the stick direction and distance, and slide 2–3 m to striking range during start-up. Townsfolk should go down fast. | The lunge is at most 0.5 m, along the current heading, toward the nearest foe within reach + 0.7 m. | half a day | GameSpot Sleeping Dogs postmortem; Arkham analysis |
| 7 | **Archetypes as data.** Brawler (rushes in, jab-cross), bouncer (walks in, heavy, unblockable), coward (keeps distance, flees early): attack list, preferred distance, gait, enter/exit rules. | Townsfolk share one behaviour. Bouncers have their own code. | 1 day | TLOU2 melee behaviours |
| 8 | **IK on top of the mixer.** Steer the fist to the target's head during active frames. Use `CCDIKSolver` (three/addons, already loadable) or a ~40-line two-bone solver, run after `mixer.update()`. | None. | 1 day | threejs.org CCDIKSolver docs |
| 9 | **Environment slams.** A few tagged objects (walls, cars, benches, bins) with a grab-and-slam pose and extra damage and hit-pause. They are canned moves, not physics. | None. | 2+ days | Sleeping Dogs postmortem |
| 10 | **Knockout ragdoll** (Rapier `rapier3d-compat`, with the WASM inlined as base64; reference: mattvb91/rapierjs-ragdoll, README says MIT but there is no LICENSE file, so treat it as read-only; see repo-ragdolls.md: a hand-written ~12-point verlet ragdoll is the better route). The pose-snapshot get-up (freeze the bones, then blend into a get-up clip) also improves today's code-pose "down" state without physics. | Code poses only. | ragdoll 3+ days; snapshot get-up half a day | dev.to/mattvb91, Unreal pose snapshot docs |

**Not verified:**
- the Rapier WASM size
- verlet or cannon-es ragdolls
- spring-damped directional hit reactions
- grab/throw clips that retarget to the UAL skeleton

One claim was refuted 0-3: that Shuyan's AI predicted player movement to start attacks early.

**Test note.** `test_fight2` "attackWindowsVaryAndNeverOverlap" fails today. It asserts that attacks never overlap, which item 1 deliberately allows for light attackers. Update it with item 1.

## After reading the repos (2026-11-25)

Downloaded to `research/repositories/` (gitignored). Each was read only, never run. Details:
- `repo-annihilate.md`: gonnavis/annihilate, MIT
- `repo-beatemup-template.md`: quiver-dev/template-beat-em-up, MIT, Godot
- `repo-ragdolls.md`: jongomez/ragdoll.js (Apache-2.0); mattvb91/rapierjs-ragdoll, which has no LICENSE file

Neither game beats ours on hit feel. The template has a fixed 3-frame freeze and no shake or sound. annihilate has no hitstop
or shake. Both have better input handling and attack rules.

**Bug found** (verified): `fight2.js:140-141`. A foe that takes the token while out of reach re-takes it every frame and
pushes the 2 s lockout forward, so while the player backs off, no other foe can attack. This, plus the single token, is the
fixed rhythm.

**Merged build list (smallest first):**
1. Fix the token bug: grant the token only within reach. Then 2 light-attack slots, each foe with its own 1–3 s random wait,
   and the token held for the move plus a random 0.3–1.2 s. (template `quiver_ai_wait.gd`, annihilate `MutantAi.js`,
   Belgian AI)
2. Buffer attack presses during startup/active frames and play them when the move allows (`fight2.js:22` drops them today;
   template `quiver_action_attack.gd:92-98`, annihilate `Maria.js:302-325`).
3. Snap hit reactions in with no 0.1 s fade, played 1.6–2× faster (`chars.js:123` blends with `dt*12`; annihilate
   `Maria.js:1453`).
4. Impact sounds (Kenney `impactPunch_heavy/medium`, OGA 37 hits, all CC0) layered under the thud and the cry, plus a pooled
   hit spark at the fist (Kenney particle pack `spark_*`/`star_*`, CC0).
5. A telegraphed enemy heavy attack: a red mark over the head, about 0.6 s wind-up, unblockable, knocks down, long
   recovery you can punish.
6. A knockdown meter: light hits fill it, and a full meter or a heavy hit knocks down. It replaces the ad-hoc stagger rules.
7. Small rules:
   - 0.2–0.3 s of invulnerability while getting up
   - a foe hit 10 times in a row breaks out and counters
   - slow motion at 0.2× on the knockout of the last foe
   - the player recoils when a foe blocks
8. Later: dodge→attack cancel, a hold-Z charged kick, a smooth blend from the knocked-down pose into `getup`, and a
   hand-written ~12-point verlet ragdoll (5–8 KB, no dependency).

Assets downloaded (CC0) to `research/assets/combat/raw/` (gitignored): Kenney Impact Sounds (130), Kenney Particle Pack
(195 PNG), OGA Independent.nu hits (37).
