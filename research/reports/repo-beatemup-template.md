# quiver-dev/template-beat-em-up vs fight2.js

Source: `research/repositories/template-beat-em-up` (Godot 4, MIT, (c) 2022 Quiver). Only read, never run.
Paths below are shortened: `A/` = `addons/quiver.beat_em_up/`, `C/` = `characters/`.
fight2 refs are `pipeline/fight2.js:line`.

Short version: the template's combat data model and reaction logic are good and small. Its enemy AI is a simple per-enemy loop with **no group coordination at all**, and its hit feel is close to nothing: a fixed 3-frame freeze, with no shake, particles or sound anywhere in the repo.

---

## 1. Enemy coordination

**There is none.** There are no tokens, slots, rings or attacker counts. `grep token|slot|attackers|surround` finds nothing, and the only `get_nodes_in_group` calls are for finding players or boss markers. Each enemy runs its own loop:

- `C/enemies/sargent/sarge_ai.gd:39-50`: `Wait -> Chase -> Attack -> Wait -> ...`. Being hurt goes to `WaitTillIdle` and then resumes the interrupted state. A knockout restarts at `Wait`. See `A/characters/ai/quiver_ai_state_machine.gd:127-154`, which defaults to `_ai_state_after_reset="Wait"`.
- The timings are set in `C/enemies/sargent/sarge.tscn:176-231`:
  - `Wait`: `randf_range(1.0, 3.0)`. The code is `A/characters/ai/states/quiver_ai_wait.gd:62-65`.
  - `Chase` is a sequence of `ChaseClosestPlayer` (max 5 s, `quiver_ai_chase_closest_player.gd:20,67-77`) followed by a fixed 0.2 s wait. After a timeout it still attacks, so it can whiff.
  - `Attack` is a sequence (`A/utilities/custom_nodes/state_machines/quiver_state_sequence.gd:91-107`): one jab, a fixed 0.5 s pause, then a 3-hit auto-combo (`quiver_ai_call_attack.gd:36-41`, which passes `auto_combo = n-1` into the attack state).
- Approach (`A/characters/action_states/ground_actions/move_actions/quiver_action_follow.gd:149-165,102-105`): the target point is the player's position ±230 px on whichever side the enemy already stands. The enemy arrives when it is within 10 px and in the same depth lane. Every enemy on one side heads for the **same point**, so there is no flanking or surrounding. Our sidestep circling (`fight2.js:133-136`) is already better.
- The boss (`C/enemies/tax_man/tax_man.tscn:169-333`) picks attacks with weights per phase (`quiver_ai_choose_random_behavior.gd:137-145`). The wait between attacks shrinks each phase:

  | Phase | Wait | Attack weights |
  |---|---|---|
  | P1 | fixed 1.0 s | combo 1.41 / dash 0.59 |
  | P2 | 0.5–1.0 s | adds area attack |
  | P3 | 0.2–0.7 s | dash-heavy, 1.5 |

  Phases trigger at 50% and 15% HP (`tax_man.gd:36-41`).

**Would it fix our rhythm?** Only in part. Its variety comes from three sources: a random 1–3 s wait per enemy, a chase of variable length, and a two-part attack string (one jab, then a pause, then the combo). Our cadence comes from constants:

- One global token (`fight2.js:107,140`).
- A fixed 0.5 s hold after the move ends (`:125`).
- A 0.25 s retry poll (`:138`).
- Only the attacker's own 1–2.6 s cooldown (`:142`) is random, and while other foes are queued that randomness is hidden.

There is also a bug: while the token holder is still out of reach (`d>1.25`), it re-takes the token **every frame** and pushes `tokUntil` 2 s ahead again (`:140-141`). A foe the player keeps backing away from therefore holds the token indefinitely, and everyone else freezes.

Copying the template's lack of coordination would give unfair pile-ons in 3D, because stage room 3 sends 6 enemies at once. Recommended hybrid:

- Keep the token.
- Grant it only once the foe is in range.
- Hold it for the chosen string's real length plus `rand(0.3, 1.2)`.
- Pick the string with weights (single jab / jab, pause, combo / lunge).
- Give each foe its own random post-attack wait.
- Allow a second token when 3 or more foes are present.

## 2. Attacks as data and how reactions are chosen

**What an attack is** (`A/combat/quiver_attack_data.gd:16-38`): `attack_damage`, `hurt_type` (HIGH or MID), `knockback` (NONE, WEAK, MEDIUM, STRONG or MASSIVE) and `launch_angle` (degrees, turned into `launch_vector`). The values per attack:

| attack (.tres) | dmg | hurt | knockback | angle |
|---|---|---|---|---|
| chad punch1 | 10 | HIGH | WEAK | 15 |
| chad punch2 | 15 | HIGH | WEAK | 30 |
| chad punch3 (finisher) | 30 | MID | STRONG | 30 |
| chad air_kick | 20 | HIGH | STRONG | 45 |
| sarge punch_1 / _2 / _3 | 3 / 5 / 8 | HIGH / MID / MID | WEAK / STRONG / STRONG | 0 / 75 / 5 |
| sarge dash | 2 | HIGH | MEDIUM | 90 |

**Timing lives in animation tracks, not in the data.** Each attack animation keys:

- the hitbox shape's `disabled` flag
- `end_of_input_frames()`, which marks the cancel point
- `end_of_skin_animation()`
- `start_attack_movement(dir, speed)` / `stop_attack_movement()`
- `has_superarmor` / `is_invulnerable`

All values are in seconds, at 24 fps:

| anim | length | hitbox active | cancel to next | notes |
|---|---|---|---|---|
| chad attack1 | 0.333 | 0.042–0.125 | 0.208 | `C/playable/chad/resources/animations/attack1_right.tres` |
| chad attack2 | 0.458 | 0.125–0.25 | 0.292 | |
| chad attack3 | 0.708 | 0.333–0.458 | none (finisher) | |
| sarge punch_1 | 0.333 | 0.208–0.25 | 0.25 | `C/enemies/sargent/resources/animations/` |
| sarge punch_2 | 0.625 | 0.292–0.375 | 0.375 | |
| sarge punch_3 | 1.417 | dash box 0–0.167, punch 0.583–0.708 | none | superarmor 0–1.0; moves 900 px/s for 0–0.25 |

**How a reaction is chosen** (`A/utilities/helpers/autoload/quiver_combat_system.gd:51-71`, `A/characters/quiver_attributes.gd:36-42,137-157`):

1. Knockback works like poise, as an accumulator. Each hit adds `{WEAK:60, MEDIUM:600, STRONG:1200, MASSIVE:2400}` to `knockback_amount`.
2. If `knockback_amount >= 600`, or the target is dead, the target is knocked out. Otherwise it gets a hurt reaction, unless it has superarmor.
3. The hurt reaction plays `hurt_high` or `hurt_mid` according to the attack's `hurt_type` (`A/.../ground_actions/quiver_action_hurt.gd:57-65`).
4. The accumulator resets whenever the target enters idle/walk (`quiver_action_move.gd:57`) or gains superarmor or invulnerability (`quiver_attributes.gd:79-93`). So light hits only build up during a continuous hit-stun chain.
5. A death always adds at least MEDIUM, so **every kill launches** (`quiver_attributes.gd:137-142`).
6. The launch velocity is `knockback_amount * launch_vector`, capped at 2000 px/s, and then the accumulator resets (`air_actions/quiver_action_knockout.gd:88-95`).
7. Direction: the launch vector is mirrored if the hitbox is to the right of the target (`A/combat/collision_areas/quiver_hurt_box.gd:126-134`).
8. Any hit while airborne relaunches the target, which allows juggles (`quiver_action_knockout.gd:116-122`).
9. On landing, the target bounces again if knockback is left, otherwise it goes to Recovery and then getting up (`knockout_actions/quiver_action_bounce.gd:90-97`). Getting up is invulnerable for 0.167 s (Chad) or 0.333 s (Sarge), keyed in `getting_up_right.tres`.

**Boss reactions** (`C/enemies/tax_man/resources/custom_states/taxman_hurt.gd:64-94`):

- The hurt animation escalates with the damage taken in this combo: light up to 5% HP, medium up to 10%, then knockdown.
- Crossing a phase threshold forces a knockdown.
- After 10 consecutive hits the boss becomes invulnerable and counterattacks at once (`tax_man_ai_state_machine.gd:17,98-104`). This is the template's anti-infinite rule.

## 3. Hit feel

This is the weak part of the template.

- **Hitstop:** `HitFreeze.start()` runs on every damaging hit (`quiver_combat_system.gd:55`). It pauses the whole scene tree for a fixed 3 physics frames, about 50 ms at 60 Hz, with no scaling by hit strength (`A/utilities/helpers/autoload/hit_freeze/hit_freeze.gd:14,42-46`). Ours is already better: 60–90 ms scaled per move, and it freezes only the two combatants (`fight2.js:5-7,16,211`).
- **Shake, particles, sound:** none. Grepping for `shake`, `Particles` and `AudioStreamPlayer` returns nothing, and the repo contains no .wav, .ogg or .mp3 files.
- **The only extra:** when the player dies, `Engine.time_scale = 0.2` (`knockout_actions/quiver_action_launch.gd:21-22,81-82,110-114`). The launch arc and bounce themselves do most of the "impact" work.

There is nothing to learn here for VFX or SFX. Look at another source for spark, decal and sound layering.

## 4. Other things worth knowing

- **Input buffer and cancels** (`A/characters/action_states/quiver_action_attack.gd:82-98,175-182`):
  - A press at **any** point during the attack sets `_should_combo`.
  - The chain fires at the authored cancel frame (`end_of_input_frames`), not on the press.
  - The finisher has no cancel.
  - Ours **drops** presses made during startup or active frames (`fight2.js:22`) and chains the instant the button is pressed in recovery. Missed inputs and uneven chain timing both come from this.
- **Movement during attacks** is keyed in the animation (`quiver_action_attack.gd:185-192`). For example, Sarge's punch_3 dashes at 900 px/s for 0.25 s and carries its own hitbox. Our `cmb.lunge` (`fight2.js:32`) already does the player half of this, but enemies have no lunge attack.
- **Superarmor on a telegraphed heavy:** Sarge's punch_3 has 0.58 s of startup under superarmor. It is a "you must dodge this" move, which suits our dodge i-frames well.
- **Enemy variety:** there is only one grunt (Sarge: 50 HP, speed 350, against the player's 100 HP and speed 500) plus the boss. That is thin, and there is nothing to copy for archetypes.
- **Wave and arena pacing:**
  - A fight room clamps the camera (`A/utilities/custom_nodes/quiver_fight_room.gd:132-164`).
  - A spawner starts its next wave only when every enemy of the current wave is dead (`A/utilities/custom_nodes/enemy_spawner/quiver_enemy_spawner.gd:63-124`).
  - Enemies either spawn in place or walk in to a marker.
  - Stage 1 runs: room 1 has 1 enemy; room 2 has 2 spawners on opposite sides, each sending 1 enemy and then 2; room 3 sends 6 at once; room 4 has 2 guards, then the boss (`stages/stage_01/stage_01.tscn:777-961`, `stage_01.gd:39-61`).
- **Grab and throw:** hold toward the enemy to grab, press attack to throw forward, or hold back and press attack to throw backward (`grab_actions/quiver_action_grab_idle.gd:70-95`). Bosses can deny grabs.

---

## Worth porting to fight2 (ranked)

1. **Buffered combo input plus a fixed cancel point.** Why: it fixes dropped presses and gives chains a steady cadence. Source: `quiver_action_attack.gd:92-98,175-182`. Port: add `m.buf=1` on any press, plus a per-move `cx` cancel time (about 0.6 × (su+ac+rc)); at `m.t>=cx && m.buf`, call `startMove(next)`. Effort: S (about 10 lines).
2. **Fix the token and add randomized enemy pacing.** Why: it removes the fixed rhythm and the stuck-token bug.
   - Grant the token only within reach.
   - Hold it for the string's length plus `rand(.3, 1.2)`.
   - Give each foe a post-attack `rand(1, 3)` wait.
   - Pick strings by weight (jab / jab, 0.5 s pause, jab-cross / lunge).

   Source: `sarge_ai.gd:39-50`, `sarge.tscn:197-231`, `quiver_ai_wait.gd:62-65`, `quiver_ai_choose_random_behavior.gd:137-145`. Effort: M.
3. **Knockback accumulator that drives reactions.** Why: it replaces the ad-hoc `stg`/`chain` rules (`fight2.js:49,58-61`). Light hits build up, heavies or a full meter knock down, the meter resets when the foe recovers, and every kill knocks down. Source: `quiver_attributes.gd:36-42,137-157`, `quiver_combat_system.gd:58-71`, `quiver_action_move.gd:57`. Effort: S.
4. **A telegraphed enemy heavy with superarmor and a lunge.** Why: it adds enemy variety and something the player must read and dodge. Shape: 0.58 s startup with armor, a 900 px/s dash, a long recovery that leaves a punish window. Source: `sarge/resources/animations/punch_3_right.tres` (tracks 0, 7, 11, 16). Effort: S–M (procedural pose like our kick).
5. **Anti-infinite rule for bouncers.** Why: after N consecutive hits the bouncer gets brief invulnerability and counterattacks, so the player can't stun-lock it. Source: `tax_man_ai_state_machine.gd:17,98-104`. Effort: S.
6. **Wake-up invulnerability** (0.17–0.33 s when a downed foe gets up). Why: no free hits on a target that is still standing up. Source: `getting_up_right.tres`, `knockout_landed_right.tres`. Effort: S.
7. **Hit direction for reactions:** high or mid from the move, front or back from the attacker's side, which picks the clip. Source: `quiver_action_hurt.gd:57-65`, `quiver_hurt_box.gd:126-134`. Effort: S (we already set `rx`).
8. **Slow motion on the final KO** (time scale 0.2, briefly). Source: `quiver_action_launch.gd:81-82`. Effort: S.
9. **Boss-style escalation for club bouncers:** shrinking waits and new attacks below HP thresholds. Source: `tax_man.gd:36-41`, `tax_man.tscn:169-333`. Effort: M.

## Not worth it

- **HitFreeze:** a fixed 3 frames that freezes the whole world. Ours is already scaled per move and freezes only the two combatants.
- **VFX, SFX and shake:** the template has none.
- **Depth "hit lanes"** (`quiver_attributes.gd:197-212`): a 2.5D side-scroller trick. Our 3D arc test covers it.
- **Follow/approach logic:** everyone converges on one ±230 px point, so there is no surround. Our circling is better.
- **The node-tree state machine and editor inspector code** (about half of each .gd file): Godot-only boilerplate, with no logic in it.
- **Fight-room camera locks and wave spawners:** these are linear-level pacing. In the open world, the only idea worth keeping is "next group joins when this one is down", which is a few lines if the club fight ever wants it.
- **Grab and throw:** needs new clips, grab and grabbed states, and throw physics. That is L effort for a mechanic fight2 doesn't currently have room for.

Credit line if adapting: "Combat logic adapted from quiver-dev/template-beat-em-up (MIT, (c) 2022 Quiver)".
