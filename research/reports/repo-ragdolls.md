# Ragdoll repos: ragdoll.js vs rapierjs-ragdoll (knockout use)

Read-only review. Nothing was run, installed or built. Paths are relative to `research/repositories/`.

## Our baseline (what a ragdoll would replace)

- A KO sets `mode='down'` (`pipeline/fight.js:47`, `pipeline/fight2.js:57,60`). The mannequin then holds the last frame of the `death` clip (`pipeline/chars.js:108`), and on leaving `down` it plays `getup` (`chars.js:105`, played at 1.4x speed at `:115`). Clip weights cross-fade at `dt*12` (`chars.js:122-124`).
- Extras: a pelvis tumble tilt applied after the mixer (`pipeline/fix_people.js:89-91`), heading flipped to the push direction (`fix_people.js:72-74`), and the instanced or bouncer fallback that rotates the whole model by `fall` (`fight.js:107,114`, `people.js:132-135`).
- So the get-up clip and the post-mixer bone override (`st.sv` restore, `fix_people.js:83`) already exist. A ragdoll only has to replace the held `death` frame.

## 1. ragdoll.js (jongomez, Apache-2.0, Babylon.js, 2020)

- **Physics:** it has none of its own. It is glue code over Babylon's legacy physics plugin API: `BABYLON.PhysicsImpostor` box per bone (`ragdoll.js:84`) and `BABYLON.PhysicsJoint` (`:122`, joined via `addJoint` at `:134`). The example uses Oimo (`example.html:62`); Cannon and Ammo are commented out (`:60-61`). Bundled engine: `external/oimo.js` 360 KB unminified; `babylon.max.js` 9.5 MB.
- **Bodies:** one box per configured bone (`:30-94`), placed at the bone's world position plus an offset along a bone-local axis (`:76-80`), or at the bone centre using `bone.length` (`:63-69`).
- **Joints:** the default is a Hinge (`:24`) with limits of -90..90 degrees (`:25-26`), passed as `nativeParams` (`:128-131`). Only Oimo honours these limits, and only on some joint types (readme). Each bone joins its nearest configured ancestor (`:168-182`). The skeleton must have exactly one root bone, and it must be in the config (`:151-166`). Pivots are computed in the parent box's local space (`:112-120`).
- **Skeleton mapping:** it stores each bone's initial world rotation (`:91`). Every frame it sets `boneWorld = boxRot * initialRot` (`:145-148`). Only the root translates, by moving the whole mesh so the root bone sits on its box (`:213-221`).
- **Bugs:** `mass` and `restitution` are read as booleans via `hasOwnProperty` (`:82-83`). Box names use `boneNames[ii]` before that array is filled (`:52`). `dispose` is a TODO (`:192-194`). `ragdollOff` just zeroes `mesh.position` (`:196-199`).
- **Size:** 268 lines, 14 KB including comments, of which about 120 lines are logic.
- **Can it be lifted?** Not usefully. Its "core" is Babylon impostor and joint calls. In three.js with no engine, nothing is left except the rest-relative rotation formula, which is textbook (one line). Lifting it would mean porting it to three.js *and* adding Oimo or cannon-es. Apache-2.0 would allow that if we kept the licence and NOTICE text plus a "modified" note, but there is nothing worth taking.

## 2. rapierjs-ragdoll (mattvb91, Rapier + three 0.184, TypeScript and Vite)

**Licence:** there is no LICENSE file and package.json has no `license` field. The README *claims* MIT (`README.md:71`). Per instruction we treat it as all rights reserved: ideas only, no code. Note that `13-fighting-research.md:18` calls it "MIT"; that should be corrected.

- **Bodies are not built from bones.** Ten hard-coded cuboids with dimensions "taken from blender bone lengths" (`src/Ragdoll.ts:110-174`) spawn in a T-pose at a fixed point `(0,10,0)` (`:117`). Bones are matched by a hard-coded name map (`:28-39`) and used only for sync, never to size or place the bodies.
- **Joints:** 9 `JointData.spherical` impulse joints (`:203-216`) with **no limits**, so knees and elbows bend any way. Neighbour self-collision is avoided with a 0.03 m "stiffness" gap between anchors instead of collision groups (`:107,112-115,176-201`). Density is 0.16 (`:108`), from the last PR, `fix/ragdoll-density` (#7, May 2026).
- **Sync (the "bone-sync fix"):** `update()` at `:226-278`. It walks bones top-down so each child reads a fresh parent world transform (`:232-240`, `updateMatrixWorld` per bone at `:276`). Only the root (torso) takes a position from physics; children keep their rest offsets so the skin does not stretch (`:255-256`). The torso offset is rotated into the body frame before use (`:259-264`, which fixes drift). The rotation is `local = inv(parentWorld) * bodyRot * initialBoneWorld` (`:267-275`). The initial world quaternions are captured at load ("otherwise your mesh will be twisted", `:67-88`). I did not fetch the forum thread; this is the fix as it stands in the code.
- **Per-frame cost:** it calls `getObjectByName` (`:245`) and allocates new objects per bone every frame (`:253,261,267,272`). That is fine for one or two ragdolls.
- **Rapier build:** `@dimforge/rapier3d-compat` `^0.19.3` (`package.json`); the lockfile pins 0.19.3, Apache-2.0 (`package-lock.json:22-27`). Init is async with `await RAPIER.init()` (`main.ts:65`). The `-compat` build embeds the WASM as base64 inside the JS.
- **Size:** the lockfile has no size fields and `node_modules` is absent, so the size is **unknown locally**. From general knowledge (unverified) it is roughly 2-3 MB of JS once the base64 WASM is inlined. Our `index.html` is already 50 MB, so the bytes matter less than the extra startup parse/compile and the async init.
- **General technique (free to reuse):** rest-relative rotation, the parent-inverse conversion, top-down order, root-only translation, gaps instead of collision filters.
- **Not copyable:** the TypeScript itself, the dimension and anchor tables, and `character.glb`/`.blend`.

## 3. Hand-over: animation → ragdoll → get-up

| Step | ragdoll.js | rapierjs-ragdoll | Needed |
|---|---|---|---|
| Pose snapshot on entry | yes: boxes seeded from current bones (`ragdoll.js:252-258`) | no: always T-pose spawn (`Ragdoll.ts:117`) | seed from current bone world positions |
| Velocity matching | **zeroed** on purpose, "may explode" (`:259-261`) | none; only mouse-pull impulses (`main.ts:216`) | velocity from the last two frames of bone positions, plus the hit impulse on the struck part |
| Settle detection | none | none | max particle speed below a threshold for about 0.3 s, or a 2-3 s cap |
| Root realign | none (`ragdollOff` zeroes position, `:196-199`) | none | put character x/z under the pelvis, heading from pelvis→head projected on the ground |
| Face-up vs face-down | none | none | sign of chest forward · up; pick the get-up clip or mirror |
| Blend into get-up | snaps to idle (`example.html:146-149`) | none | snapshot local quaternions, start `getup` at t=0, then after the mixer runs slerp bones from snapshot→clip with weight 1→0 over 0.3-0.5 s (same post-mixer slot as `fix_people.js:89`) |

Both repos only show "go limp". Neither handles the transitions, and the transitions are where knockouts look good or bad.

## 4. Recommendation: (a), a hand-written verlet/PBD mini-ragdoll

**(a) Verlet/PBD, about 12 particles:** pelvis, chest, head, 2 elbows, 2 hands, 2 knees, 2 feet, plus shoulder and hip points derived from the torso frame.

- **Physics:** distance constraints along bones plus a few cross braces in the torso. Ground is `GY(x,z)+world.surf`, walls use the existing grid `nudge`, and friction comes from damping x/z on contact.
- **Bones:** aimed with `setFromUnitVectors(restDir, particleDir)`, applied rest-relative as in section 2. Torso rotation comes from a 3-particle frame, so it does not twist.
- **Velocity matching for free:** set `prev = cur - v*dt`, with `v` from the previous frame's bone world positions.
- **Effort:** 1-2 days working, plus about 1 day tuning.
- **Size:** about 150-200 lines, 5-8 KB. No dependency, no async init. Only the KO'd one or two characters step it.
- **Risks:**
  - There are no real joint limits. Knees and elbows can hyper-extend; fix this with a hinge-plane projection for knee and elbow, and minimum distances for hand↔shoulder and foot↔hip.
  - Bone roll is not simulated, which is fine for 3 s.
  - There is no self-collision; limbs can pass through the torso.
  - The MakeHuman retarget needs its rest directions checked per rig.

**(b) Lift ragdoll.js:** not viable. It contains no physics, so we would also have to port it from Babylon and add an engine (Oimo is 360 KB unminified). It takes 2-4 days and gives a worse result than (a).

**(c) Rapier compat:**
- **Gains:** real constraint solving, revolute limits for knees and elbows, contacts.
- **Size:** about 2-3 MB (unverified).
- **Engine plumbing:** async WASM init, and a second physics world that needs a terrain proxy alongside our grid collision.
- **Code:** a body builder written from scratch, since the reference hard-codes a T-pose and is unlicensed. That is 3+ days (matches `13-fighting-research.md:18`).
- **Verdict:** only worth it if we later want props or vehicles in Rapier too (rejected in `00-fable-strategic-review.md:14`).

**Do first, whichever option:** build the snapshot→`getup` blend. It takes about half a day and also improves today's `death`-hold knockdown.
