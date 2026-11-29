# Characters: sources and licences

All three GLBs here are built by `build.mjs` from two Quaternius packs downloaded 2026-11-09. Nothing else is used.

| Pack | URL | Author | Licence | Downloaded file (sha256) |
|---|---|---|---|---|
| Universal Animation Library (Standard, 2025-03) | https://opengameart.org/content/universal-animation-library (mirror of https://quaternius.com/packs/universalanimationlibrary.html) | Quaternius | zip `License.txt` and OGA page: CC0 1.0. Quaternius site now: **Quaternius Asset License v1.0** (quaternius.com/license.html, 2026-08-28) | `universal_animation_librarystandard.zip` (18ff1a7215f4852b320203e8aaf02a1578b5c8eef9027fbaedfcedc7b85a3ac2) |
| Universal Animation Library 2 (Standard, 2026-01) incl. Female Mannequin | https://opengameart.org/content/universal-animation-library-2 | Quaternius | same as above (zip says CC0 1.0; site says QAL v1.0) | `universal_animation_library_2standard.zip` (ec0e40d6d78fe9aaad59e322f40865a8675c22f0745e291622e54520391a9217) |

Licence handling (orchestrator ruling 2026-11-09): treat both as **QAL v1.0**. Embedding in the built game HTML is allowed
("distributing a completed Product that merely incorporates the Assets"); redistributing the raw or processed files as assets,
including in a public repository, is not. So the `.glb` files in this folder stay out of git (only this file and `build.mjs`
are tracked); `build.mjs` regenerates them from the two zips. No credit is required; the report credits Quaternius anyway.

Also downloaded and **not used**: Ultimate Animated Character Pack (Nov 2019, Quaternius, https://opengameart.org/content/animated-characters-pack,
sha256 0295062cbc72da52ee804f39ac38694901a40458011f9b2638fc7ef13ed509da). Chibi proportions and FBX-only; rejected on style.

## Files

| File | From | Modifications |
|---|---|---|
| `body_m.glb` (55 KB) | UAL2 `Unreal-Godot/UAL2_Standard.glb`, mesh `Mannequin` | animations and UVs removed, both materials folded into one, welded, simplified 13,744 → 4,946 tris (meshoptimizer), quantized, EXT_meshopt_compression |
| `body_f.glb` (55 KB) | UAL2 `Female Mannequin/Unreal-Godot/Mannequin_F.glb` | same, 14,612 → 4,993 tris |
| `clips.glb` (224 KB) | 24 clips from UAL1 `Godot/AnimationLibrary_Godot_Standard.glb` and UAL2 `UAL2_Standard.glb`, on the UAL2 skeleton (no mesh) | renamed (table in `research/reports/characters.md`); UAL1 Rigify `DEF-*` bone names mapped to the UAL2 (UE-style) names, rest poses are identical; finger, scale and non-pelvis translation tracks dropped; resampled; meshopt-compressed |

Rebuild: `npm i @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer@0.22` in any scratch
directory, unzip both packs, then
`node build.mjs <scratch>/node_modules "<ual1>/Godot/AnimationLibrary_Godot_Standard.glb" "<ual2>/Unreal-Godot/UAL2_Standard.glb" "<ual2>/Female Mannequin/Unreal-Godot/Mannequin_F.glb" .`

## Fight clips (`clips_fight.glb`, built by `build_fight.mjs`, 2026-11-27)

Inputs: the two UAL zips above (re-downloaded 2026-11-27 to `ual/`, same sha256) and the full **KayKit Character Animations 1.1**
zip (`kaykit/KayKit_Character_Animations_1.1.zip`, CC0 1.0, sha256 `65882f31…0be20f`, see `kaykit/SOURCE.md`). All zips are gitignored.
KayKit clips are retargeted onto body_m's skeleton by world-space rotation deltas from each rig's rest pose, with each limb's rest
direction aligned first; the hips are grounded on the lowest of the feet, knees, hands, pelvis and head. Mirrors swap left and right
bones and reflect each bone's turn from rest across the body's mid-plane.

| Clip | From | Notes |
|---|---|---|
| hook_l, hook_r | UAL1 Punch_Jab, Punch_Cross | reshaped in the script as the fist goes out: torso turns further, elbow swings out, forearm comes across. UAL2 Melee_Hook was dropped: it is a sword swipe that winds the fist up behind the back and drops into a lunge |
| upper | KayKit Rig_Medium Melee_Unarmed_Attack_Punch_A | stepping straight right |
| haymaker | UAL2 OverhandThrow 0-0.8 s | 0.7 of the swing; the left arm keeps the guard, the right leaves it only as the throw starts (the clip cocks it behind the back) |
| kick2 | KayKit Rig_Large Melee_Unarmed_Kick | the kicker's slow heavy kick; the left arm keeps the guard |
| rx_head(_m), rx_body(_m) | UAL1 Hit_Head, Hit_Chest | turned 1.7x / 1.6x further from the first frame; _m mirrored |
| rx_light(_m), rx_stumble(_m) | KayKit Rig_Medium Hit_A, Hit_B | |
| ko_fwd, ko_fly_m, getup_f | KayKit Death_B, UAL2 Hit_Knockback mirrored, KayKit Lie_StandUp | |
| dodge_l, dodge_r, dodge_b | KayKit Rig_Medium Dodge_Left/Right/Backward | in place (the game moves the body) |
| block, block_hit | UAL1 Punch_Enter last frame, forearms raised, chin down; a 0.45 s rock back | posed in the script |
| fs_l, fs_r, fs_b, fs_f | guard upper body over KayKit Running_Strafe_Left/Right, Walking_Backwards, UAL1 Walk_Loop legs | legs at 45-60% of the stride |

Rebuild: `node build_fight.mjs <node_modules with three@0.187, @gltf-transform/*@4, meshoptimizer@0.22> "<ual1>/Godot/AnimationLibrary_Godot_Standard.glb"
"<ual2>/Unreal-Godot/UAL2_Standard.glb" <kaykit zip>/KayKit_Character_Animations_1.1/Animations/gltf body_m.glb .`

## Jump and climb clips (`clips_move.glb`, built by `build_move.mjs`, 2026-11-27)

| Game clip | Source clip |
|---|---|
| `jump_start`, `jump_loop`, `jump_land` | UAL1 Jump_Start, Jump_Loop, Jump_Land |
| `climb` | UAL2 ClimbUp_1m_RM |
| `tuck` | UAL2 NinjaJump_Idle_Loop |

Same skeleton as `clips.glb`, so no retarget. Same licence handling as the UAL packs above; the GLB stays out of git.
