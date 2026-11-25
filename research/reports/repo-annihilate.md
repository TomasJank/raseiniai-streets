# annihilate (gonnavis/annihilate, MIT): combat techniques for fight2

Read-only study of `research/repositories/annihilate/src` (nothing was run). Paths below are relative to that `src/`. Ours means `pipeline/fight2.js` (+ fight.js, kick.js, chars.js, fightvox.js).

Headline: annihilate's **state structure** and **input handling** are worth copying. Its **hit feel is weaker than ours**. It has no hitstop, no screen shake and no audio at all (a grep for shake/hitstop/Audio/sound finds nothing). Its VFX are a fading red cube and an additive sphere. Its **AI is cruder than ours**: fixed per-enemy cooldowns with no randomness. The useful parts are patterns, not code volume.

---

## 1. State machines (XState)

**Player (Maria.js 67-685).** Every move is split into clip-sized phases, with **tags** saying what each phase allows:

- `attackStartWithCharge` (wind-up, 177-185). If `keyJUp` comes before the clip ends you get `attackStart`→`attack`. If you keep holding, `finish` goes to `charging`. After 500 ms (192-194) you reach `charged1`, and 500 ms later (203-205) `charged2`. Releasing in either charged state gives `chargeAttack`. A charged attack plays the same clips at `timeScale × chargeAttackCoe (2)` (913-920). At level 2 it also spawns a projectile.
- **Combo = nested `main`/`prepareNext` substates** (302-325, and the same at 361-383). Pressing attack **at any time during the move** sets `prepareNext`. On clip `finish` that goes to the next move's Start state; otherwise `finish`→idle. This is an input buffer built into the state machine. The chain is attack → fistStart/fist → strikeStart/**strike (tag `knockDown`, 392-400)** → strikeEnd (recovery).
- Tags: `canDamage` (the hitbox is live), `canMove`, `canFacing`, `canLaunch`, `knockDown` (this hit floors the target). Weapons check the tag rather than the state name (Sword.js 37, GreatSword.js 53, 64).
- Nearly every non-air state has `hit: 'hit'` and `dash: 'dash'` (e.g. 180-183, 297-299). **Getting hit interrupts everything, and dash cancels everything, including wind-up.** `hit` also has `hit: 'hit'` (629-635), so a second hit re-enters the state and restarts the reaction.
- `dash` (642-650) lasts 300 ms via `after`. `attack` during a dash gives `dashAttack` (651-658): a dodge→attack cancel.

**Enemies (Mutant.js 60-319, Paladin.js 62-287):**
- `hit` → `knockDown` is allowed (Mutant 271-279), but **`knockDown` has no `hit` transition** (283-289, Paladin 243-249). A floored enemy cannot be hit and only leaves on `finish` or `dead`.
- Paladin holds the knockdown pose **300 ms after the clip ends** before getting up (Paladin.js 594-597).
- `dead` is a `final` state. On death the body's collision mask drops to scene-only (Mutant 483-494).
- Paladin can be `blocked`, which plays an `impactBlock` recoil (Paladin 250-257, 428-430). This triggers when Maria's sword hits the shield collider (GreatSword.js 45-48).
- Mutant's charged attack has a **telegraph**: an emissive cyan ramp `t²·0.5` over 0.5 s, then full 0.7 while charged (Mutant 323-363). MutantAi holds the attack button for 1600 ms (MutantAi.js 33-37), so every Mutant attack is a slow, glowing, readable heavy.
- RobotBoss: when a hit reaction ends it fires `pop`, a radial shove (RobotBoss.js `hit.on.finish`, Pop.js 57-72), unless the boss is in its weak window. This is a combo breaker.

**Rules worth bringing to fight2:**
1. **Buffer presses during startup/active.** Ours drops them: `if(m&&m.t<m.d.su+m.d.ac)return;` (fight2.js:22). That is the main reason chained combos feel unreliable.
2. **Dodge→attack cancel.** X during a dodge becomes a lunging cross.
3. **Attacker recoil when the foe blocks.** At fight2.js:46-47 a foe block only plays a sound and a 0.04 s hitstop.
4. **Foe heavy with telegraph** (glow, then a slow move that knocks down) as a second rhythm next to jab/cross.
5. Optional: a getup hold of about 0.3 s with no hits accepted on wake. Ours already skips `down` foes in `alive()`.

## 2. Hit detection and hit feel

**Detection.** Cannon trigger bodies (`mass 0, DYNAMIC, collisionResponse:false`, Attacker.js 18-33) are copied every frame to an Object3D "delegate" parented to the weapon bone (Sword.js 23-31, GreatSword.js 32-40, Mutant hand: HandKnife.js 20-30). Bit-mask groups split role/enemy/attacker/shield (global.js 6-13). Damage applies only while the owner's state has `canDamage`, so **the timing window is the state, which is the clip**.

**One hit per swing is only approximate.** Each body keeps a `collidings` list and only the first contact counts (Attacker.js 46-56). A weapon that leaves and re-enters during a swing hits again, and the author notes double hits (HandKnife.js 37, Mutant.js 573-575, PaladinHadouken.js 132). GreatSword stores contacts during the step and resolves them in `update`, with **shield taking priority over body** in the same frame (GreatSword.js 45-91). That ordering is a cheap and correct way to resolve a block.

Our `arc2` + `nearestFoe` + `m.hit` flag (fight2.js:12, 38, 44) is cheaper and exactly one hit per swing. Keep it.

**Hit feel:**
- Splash (Splash.js 8-58): a single 0.1 m red cube placed at the contact point (`body.position + contact.ri`). It rises 1.5 m and fades with `opacity = tv**0.5` over 0.5 s. The idea (spawn at the contact point) is right; the visual is weak.
- Pop (Pop.js 19-107): an additive cyan sphere scaling 0→3.7 m in 0.2 s. Its body is added to the world for one tick (`addBody`, then `removeBody` in `setTimeout 0`). Every enemy inside gets a 12 m/s radial velocity and `knockDown`.
- SwordBlink (SwordBlink.js 66-110): on reaching a charge level, two crossed additive planes and 12 streaks collapse into the blade over 10 frames. The weapon's emissive/colour also steps up (Maria.js 901-912).
- Knockback: a dash sets velocity to 15 m/s (Maria 779-781). A Mutant charge attack lunges at 20 m/s (Mutant 396-399).
- **Air juggle**: with `canLaunch`, gsap tweens the enemy's y by +3.7 m over 0.3 s, then zeroes vy (GreatSword.js 64-83). Every hit on an airborne enemy sets `vy = airLiftVelocity (1.5)` (Mutant 472-474, Paladin 416-418), and Maria's air attacks lift her by the same amount (Maria 1040-1057), so both float together.
- Snappy reactions: the hit clip plays at `timeScale 3` on the player (Maria 1090) and 1.7 on Paladin (409). Attack actives hard-cut with fade 0 (Maria 871, 979, 999).
- **No hitstop, no shake, no sound.** Ours already has all three (fight2.js:16, 53, fight.js:9-13, fightvox.js).

## 3. Enemy AI

- Ai.js: a trigger sphere of radius `detectorRadius` (10 or 12) sets the target on `beginContact` and clears it on `endContact` (Ai.js 20-38). If farther than `distance`, the enemy runs at the target (67-78), otherwise it calls `attack()` (82-92). With no target it walks back to its spawn (93-114). It has no circling, spacing or flanking; ours does more (fight2.js:131-136).
- MutantAi / RobotAi / PaladinAi: a two-state FSM, `canAttack --attack--> canNotAttack --after 4000/6000 ms--> canAttack` (MutantAi 18-29, PaladinAi 24-27). Each enemy keeps **its own clock and there is no shared token**, so enemies desync naturally by arrival time. The cooldowns have no jitter. While cooling down in range the enemy sends `stop` so it doesn't run in place (MutantAi 53-54).
- RobotBossAi (20-62): a fixed script, `attack` (7 s) → `attacked` rest (2 s) → `bash` (7 s) → `bashed` rest (2 s) → idle. `restore` resets it to idle when the player breaks the boss's weak points (RobotBoss `playWeak`, RobotBossWeakness.js 53-58). Explicit rest windows act as punish windows.

**What to copy:** per-foe cooldowns instead of our single token (`cmb.tokUntil=pedClock+2` at fight2.js:140 plus `+.5` at :125 is what produces the fixed ~3.1 s beat), with jitter added. From the boss, take "attack, then a visible rest", i.e. a longer recovery after a heavy. From Mutant, take the telegraphed heavy. A sketch for fight2:

```js
// ponytail: 2 slots + random global gap; tune SLOTS down if 5 hp feels unfair
const SLOTS=2;
const canSwing=p=>pedClock>=cmb.nextSwing&&peds.filter(q=>q!==p&&q.mode==='fight'&&q.mv).length<SLOTS;
// on swing start (replaces the tok lines at :138-142)
cmb.nextSwing=pedClock+.35+Math.random()*.7;A.atk=1.2+Math.random()*1.8;
```

## 4. AnimationMixer use

- `fadeToAction(name, duration=0.1)` (Maria 1424-1459, Mutant 659-675): `next.reset().play(); cur.crossFadeTo(next, d)`. With **d = 0 it hard-cuts** (`cur.stop(); next.reset().play()`). It cuts into attack actives and fades 0.1-0.3 into idle, run and wind-ups.
- One-shots: a name list gets `LoopOnce` + `clampWhenFinished` (Maria 1359-1362, Mutant 635-638, Paladin 585-588).
- The **mixer `finished` event drives the state machine** (`service.send('finish')`, Maria 1366-1373). The animation is the clock. There are no events at animation times; mid-clip effects use `setTimeout(…,150)` (launch lift, Maria 878-895, 931-946), which ignores pause and hitstop.
- Per-move speed is set on entry with `action.timeScale` (attackSpeed 1.4, charged ×2, hit ×3, dash ×2).
- Assets are pre-split into `punchStart/punch`, `strikeStart/strike/strikeEnd` and `jumpAttackStart/jumpAttack/jumpAttackEnd`, so each phase maps to one clip.

Ours already does better here. We scrub `action.time` from move frame data (fight2.js:217; kick.js:16-19 puts the clip's contact frame in the middle of the active window) and blend weights ourselves (chars.js:99-130), so hitstop freezes animation exactly. The one gap: `charOne` reactions fade in at `k=dt*12` (chars.js:126). A hit reaction therefore takes about 100-150 ms to show, which softens hits. Annihilate hard-cuts and speeds the clip up.

## 5. Other cheap ideas

- Input (RoleControls.js): a `holdKey` guard against OS key-repeat and stuck double-attacks (25). Charge release comes from keyup events (`keyJUp`, `keyUUp`, 75-93). Motion inputs (↓→+J, →↓→+J, ↓←+K) work only while blocking, with a 150 ms sequence timeout (31-57). A chord of J+K+L triggers pop (113-115).
- Projectile parry: an active weapon touching Paladin's hadouken reverses it and switches its collision group to the player's (PaladinHadouken.js 63-67, 129-130).
- Camera: a fixed-offset follow (index.js 660-663). Nothing to take.

---

## Ranked: worth adopting in fight2

| # | What | Why | annihilate ref | Effort |
|---|---|---|---|---|
| 1 | **Buffer attack presses during startup/active** and fire the buffered press when the active window ends | Presses are dropped today (fight2.js:22), so combos feel unreliable | Maria.js 302-325 (`main`/`prepareNext`) | ~4 lines: `m.buf=key` in `attack`, consumed in `playerMove` |
| 2 | **Snap hit reactions**: `st.snap=true` on `charOne` for `rx` clips, and play hit clips at about 1.6-2× for the first part | Removes the ~120 ms fade-in that makes hits feel flat | Maria.js 1090 (`timeScale 3`), 1453-1457 (fade 0); Paladin.js 409 | ~3 lines in fight2 `charAnim` (:214, :217) |
| 3 | **Per-foe jittered cooldowns + 2 attack slots + random global gap** replacing the single 2 s token | Fixes the fixed ~3.1 s rhythm | MutantAi.js 18-29, PaladinAi.js 24-27 (per-foe clock); RobotBossAi.js 27-62 (attack/rest) | ~10 lines around fight2.js:107, 125, 138-142 |
| 4 | **Contact-point hit spark**: a pooled additive sprite burst plus a ring at the attacker's hand bone, 0.15-0.25 s | No hit VFX today; the spawn-at-contact idea is the useful part | Splash.js 38-58, Pop.js 88-106 (scale/opacity tween) | ~25 lines; keep the pool to avoid GC |
| 5 | **Telegraphed foe heavy**: about 0.6 s glow/tint wind-up, then a knockdown move with long recovery, picked ~25% of the time | Rhythm variety, a readable dodge cue, a punish window | Mutant.js 323-363, MutantAi.js 33-37 | ~20 lines; tint per ped (not a shared material) or a glow sprite on the fist |
| 6 | **Dodge→attack cancel**: X during a dodge gives a lunging cross with extra reach | Gives the dodge a reward; cheap expressiveness | Maria.js 642-658 | ~6 lines |
| 7 | **Attacker recoil on a foe block**: a short player stagger and a longer hitstop | A block should cost the player something | GreatSword.js 45-48, Paladin.js 250-257 | ~3 lines at fight2.js:47 |
| 8 | Hold-Z **charged kick** (0.5 s gives level 1 with more kb and a guaranteed down, plus a flash) | A risk/reward heavy for the player | Maria.js 177-214, 901-912; SwordBlink.js 66-110 | ~20 lines |
| 9 | Foe **shove-breaker** after 3 hits in 2 s (radial push of the player + ring) for bouncers | Stops infinite jab-locks better than plain back-off (fight2.js:129-131) | RobotBoss `hit.finish`→`pop`; Pop.js 57-72 | ~10 lines |

MIT (Copyright (c) 2021 Vis). Adapted snippets need the notice kept, e.g. `// adapted from gonnavis/annihilate (MIT)` plus a line in the license report.

## Not worth it for us

- **cannon-es weapon colliders** (Attacker.js, Sword.js): this needs a physics engine. Their per-contact dedupe double-hits (HandKnife.js 37). Our arc test with a per-swing flag is exact and cheaper.
- **XState as a library**: it is a new dependency for a single-file game. Take the patterns (tags, buffered `prepareNext`, universal hit/dash interrupts), not the library.
- **`finished`-event and `setTimeout` timing**: they ignore hitstop and pause. Our frame-data scrubbing is deterministic.
- **Launch and air juggles** (GreatSword.js 64-83): there is no physics or jumping, and juggles don't suit a grounded street brawl.
- **Motion inputs** (RoleControls.js 31-57): too fighting-game for an open-world brawler, and they conflict with WASD movement.
- **Projectiles, reflect and boss weak points** (PaladinHadouken, RobotBossWeakness): we have no projectiles or bosses.
- **Hit feel, camera, AI targeting**: they have no hitstop, shake or sound, a fixed camera and sphere-trigger aggro. We are already ahead on all three.
