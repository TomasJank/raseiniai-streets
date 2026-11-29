// Builds clips_fight.glb: fight clips from UAL1/UAL2 (Quaternius) and KayKit Character Animations 1.1 (CC0) on body_m.glb's skeleton,
// plus left/right mirrors and guard-stance stepping (guard upper body over stepping legs). See SOURCE.md.
// usage: node build_fight.mjs <node_modules with three@0.187, @gltf-transform/*, meshoptimizer> <ual1 godot glb> <ual2 glb> <KayKit Animations/gltf dir> <body_m.glb> <out dir>
import {createRequire} from 'module';
import {readFileSync} from 'fs';
import {pathToFileURL} from 'url';
const [nm, ual1, ual2, kkDir, bodyFile, out] = process.argv.slice(2);
const req = createRequire(nm + '/');
const THREE = await import(pathToFileURL(nm + '/three/build/three.module.js').href);
const {GLTFLoader} = await import(pathToFileURL(nm + '/three/examples/jsm/loaders/GLTFLoader.js').href);
const {MeshoptDecoder: MD} = await import(pathToFileURL(nm + '/three/examples/jsm/libs/meshopt_decoder.module.js').href);
const {NodeIO} = req('@gltf-transform/core');
const {ALL_EXTENSIONS} = req('@gltf-transform/extensions');
const {resample, prune, meshopt} = req('@gltf-transform/functions');
const {MeshoptEncoder, MeshoptDecoder} = req('meshoptimizer');
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MD.ready;
const L = new GLTFLoader().setMeshoptDecoder(MD);
const parse = f => { const b = readFileSync(f); return new Promise((r, j) => L.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '', r, j)); };
const FPS = 30, Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3();

const KEEP = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r',
  'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
const LEGS = new Set(['pelvis', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r']);
const mirrorName = n => n.replace(/_([lr])$/, (_, s) => s === 'l' ? '_r' : '_l');

const body = await parse(bodyFile);
body.scene.updateMatrixWorld(true);
const T = {}; body.scene.traverse(o => { if (o.isBone) T[o.name] = o; });
const order = KEEP.filter(n => T[n]);
const restLocal = {}, restW = {}, restPos = {};
for (const n of order) { restLocal[n] = T[n].quaternion.clone(); restW[n] = T[n].getWorldQuaternion(Q()); restPos[n] = T[n].getWorldPosition(V()); }
const parentW = n => T[n].parent.getWorldQuaternion(Q());
const armW = parentW('root');

// a source: its scene, a target-name -> source-bone map, per-bone alignment of the rest directions
const UAL1MAP = {pelvis: 'DEF-hips', spine_01: 'DEF-spine001', spine_02: 'DEF-spine002', spine_03: 'DEF-spine003', neck_01: 'DEF-neck', Head: 'DEF-head',
  clavicle_l: 'DEF-shoulderL', upperarm_l: 'DEF-upper_armL', lowerarm_l: 'DEF-forearmL', hand_l: 'DEF-handL', thigh_l: 'DEF-thighL', calf_l: 'DEF-shinL', foot_l: 'DEF-footL', ball_l: 'DEF-toeL'};
for (const [k, v] of Object.entries(UAL1MAP)) if (k.endsWith('_l')) UAL1MAP[mirrorName(k)] = v.replace(/L$/, 'R');
const KKMAP = {pelvis: 'hips', spine_01: 'spine', spine_03: 'chest', Head: 'head', upperarm_l: 'upperarml', lowerarm_l: 'lowerarml', hand_l: 'wristl',
  thigh_l: 'upperlegl', calf_l: 'lowerlegl', foot_l: 'footl', ball_l: 'toesl'};
for (const [k, v] of Object.entries(KKMAP)) if (k.endsWith('_l')) KKMAP[mirrorName(k)] = v.replace(/l$/, 'r');
// the bone each direction is measured to
const CHILD = {upperarm_l: 'lowerarm_l', lowerarm_l: 'hand_l', thigh_l: 'calf_l', calf_l: 'foot_l', foot_l: 'ball_l'};
for (const [k, v] of Object.entries(CHILD)) CHILD[mirrorName(k)] = mirrorName(v);

async function source(file, map, kk) {
  const g = await parse(file), s = g.scene, B = {};
  s.traverse(o => { if (o.isBone) B[o.name] = o; });
  s.updateMatrixWorld(true);
  const S = {g, s, map, kk, B, mx: new THREE.AnimationMixer(s), rest: {}, C: {}, hip0: B[map.pelvis].getWorldPosition(V())};
  S.scale = kk ? restPos.pelvis.y / S.hip0.y : 1;
  for (const n of order) {
    const sb = B[map[n]]; if (!sb) continue;
    S.rest[n] = sb.getWorldQuaternion(Q());
    const c = CHILD[n], sc = c && B[map[c]];
    S.C[n] = sc ? Q().setFromUnitVectors(restPos[c].clone().sub(restPos[n]).normalize(), sc.getWorldPosition(V()).sub(sb.getWorldPosition(V())).normalize()) : Q();
  }
  return S;
}
const RAD = {ball_l: .02, ball_r: .02, foot_l: .08, foot_r: .08, calf_l: .06, calf_r: .06, pelvis: .12, spine_03: .13, Head: .11, hand_l: .04, hand_r: .04, lowerarm_l: .05, lowerarm_r: .05};

// one frame: target world rotations and the pelvis world position
function sample(S, clip, t, inplace) {
  if (S.clip !== clip) { S.mx.stopAllAction(); S.mx.clipAction(clip).setLoop(THREE.LoopOnce).play().clampWhenFinished = true; S.clip = clip; }
  S.mx.setTime(t); S.s.updateMatrixWorld(true);
  const W = {};
  for (const n of order) {
    const sb = S.B[S.map[n]];
    W[n] = sb ? sb.getWorldQuaternion(Q()).multiply(S.rest[n].clone().invert()).multiply(S.C[n]).multiply(restW[n])
      : (n === 'root' ? armW.clone() : W[T[n].parent.name].clone()).multiply(restLocal[n]);
  }
  const dp = S.B[S.map.pelvis].getWorldPosition(V()).sub(S.hip0).multiplyScalar(S.scale);
  if (inplace) dp.x = dp.z = 0;
  const P = restPos.pelvis.clone().add(dp);
  if (S.kk) { const f = {W, P}; pose(f); let low = 1e9; for (const n in RAD) low = Math.min(low, T[n].getWorldPosition(V()).y - RAD[n]); P.y -= low; }
  return {W, P};
}
function local(f) {
  const l = {};
  for (const n of order) l[n] = (n === 'root' ? armW.clone() : f.W[T[n].parent.name].clone()).invert().multiply(f.W[n]);
  const pp = T.pelvis.parent; pp.updateMatrixWorld(true);
  return {l, p: pp.worldToLocal(f.P.clone())};
}
function pose(f) { const {l, p} = local(f); for (const n of order) T[n].quaternion.copy(l[n]); T.pelvis.position.copy(p); body.scene.updateMatrixWorld(true); }
function mirror(f) {
  const W = {};
  for (const n of order) {
    const m = mirrorName(n), d = f.W[m].clone().multiply(restW[m].clone().invert());
    W[n] = new THREE.Quaternion(d.x, -d.y, -d.z, d.w).multiply(restW[n]);
  }
  return {W, P: new THREE.Vector3(-f.P.x, f.P.y, f.P.z)};
}
// frames of [t0, t1] of a source clip, speed k (>1 plays faster)
function frames(S, name, {t0 = 0, t1, k = 1, inplace = true, mir = false, amp = 1, hs = 1} = {}) {
  const clip = S.g.animations.find(a => a.name === name); if (!clip) throw new Error('missing ' + name);
  t1 = t1 ?? clip.duration; const n = Math.max(2, Math.round((t1 - t0) / k * FPS) + 1), F = [];
  for (let i = 0; i < n; i++) { const f = sample(S, clip, t0 + (t1 - t0) * i / (n - 1), inplace); f.P.x *= hs; f.P.z = restPos.pelvis.z + (f.P.z - restPos.pelvis.z) * hs; F.push(mir ? mirror(f) : f); }
  return amp === 1 ? F : exaggerate(F, amp);
}
// every bone's turn away from the first frame, scaled: a sharper reaction from the same clip
function exaggerate(F, k) {
  const W0 = F[0].W;
  return F.map(f => { const W = {}; for (const n of order) { const d = f.W[n].clone().multiply(W0[n].clone().invert()), a = 2 * Math.acos(Math.min(1, Math.abs(d.w)));
    W[n] = (a < 1e-6 ? Q() : Q().setFromAxisAngle(V().set(d.x, d.y, d.z).normalize().multiplyScalar(Math.sign(d.w) || 1), a * k)).multiply(W0[n]); }
    return {W, P: F[0].P.clone().lerp(f.P, k)}; });
}
// turn a bone and everything below it about a body axis (x left, y up, z forward)
const below = n => order.filter(m => { for (let o = T[m]; o; o = o.parent) if (o.name === n) return true; return false; });
function turn(f, spec) {
  const W = {...f.W};
  for (const [n, x, y, z, deg] of spec) { const R = Q().setFromAxisAngle(V().set(x, y, z), deg * Math.PI / 180); for (const m of below(n)) W[m] = R.clone().multiply(W[m]); }
  return {W, P: f.P.clone()};
}
// the guard's upper body (held frame) over a stepping clip's legs and hips
function stepping(legF, guardF, amp) {
  const g = local(guardF);
  return legF.map(f => { const a = local(f), l = {}; for (const n of order) l[n] = LEGS.has(n) ? g.l[n].clone().slerp(a.l[n], amp) : n === 'root' ? a.l[n] : g.l[n]; return {l, p: g.p.clone().lerp(a.p, amp)}; });
}
// contact: the frame a hand or foot is furthest from the pelvis, forward and to the side, at head or body height
function contact(F, bones) {
  let best = 0, bd = -1e9, hand;
  F.forEach((f, i) => { pose(f); const p = T.pelvis.getWorldPosition(V()); for (const b of bones) { const e = T[b].getWorldPosition(V()).sub(p), d = Math.hypot(e.z, e.x * .5); if (d > bd) { bd = d; best = i; hand = b; } } });
  return {contact: +(best / FPS).toFixed(3), hand};
}

const U1 = await source(ual1, UAL1MAP, false), U2 = await source(ual2, Object.fromEntries(order.map(n => [n, n])), false);
const kk = f => `${kkDir}/${f}.glb`;
const KM = await source(kk('Rig_Medium/Rig_Medium_CombatMelee'), KKMAP, true), KG = await source(kk('Rig_Medium/Rig_Medium_General'), KKMAP, true),
  KA = await source(kk('Rig_Medium/Rig_Medium_MovementAdvanced'), KKMAP, true), KS = await source(kk('Rig_Medium/Rig_Medium_Simulation'), KKMAP, true),
  KL = await source(kk('Rig_Large/Rig_Large_CombatMelee'), KKMAP, true);

const guard = frames(U1, 'Punch_Enter').at(-1);
const OUT = {};
const add = (name, F, extras) => { OUT[name] = {F, extras}; };
const HANDS = ['hand_l', 'hand_r'], FEET = ['foot_l', 'foot_r'];
// hooks from the UAL punches: as the jab (lead hand) or cross (rear hand) extends, the torso turns further into it, the elbow swings out
// to the side and the forearm comes back across, so the fist arrives from the side. (UAL2's Melee_Hook is a sword swipe: the fist winds
// up behind the back and the body drops into a lunge.) s: +1 left hand, -1 right
function hookFrom(F, s) {
  const h = s > 0 ? 'l' : 'r', fwd = f => { pose(f); return T['hand_' + h].getWorldPosition(V()).z - T.spine_03.getWorldPosition(V()).z; };
  const z = F.map(fwd), z0 = z[0], zm = Math.max(...z);
  return F.map((f, i) => { const w = Math.max(0, (z[i] - z0) / (zm - z0)), k = w * w * (3 - 2 * w);
    return turn(f, [['spine_01', 0, 1, 0, -9 * s * k], ['spine_03', 0, 1, 0, -9 * s * k], ['upperarm_' + h, 0, 1, 0, 45 * s * k], ['lowerarm_' + h, 0, 1, 0, -85 * s * k]]); });
}
// the arm that does not strike keeps its guard (OverhandThrow and the big kick fling it behind the back); with from/to, the arm
// leaves the guard only over that span of the clip (OverhandThrow cocks the fist behind the back first)
const ARM = s => ['clavicle_' + s, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s];
function guardArm(F, s, from, to) {
  const g = local(guard);
  return F.map((f, i) => { const a = f.l ? f : local(f), t = i / FPS, k = to ? Math.min(1, Math.max(0, (t - from) / (to - from))) : 0;
    for (const n of ARM(s)) a.l[n] = g.l[n].clone().slerp(a.l[n], k * k * (3 - 2 * k)); return a; });
}
// attacks; the game lines each contact frame up with the move's active window
for (const [n, F, ends] of [['hook_l', hookFrom(frames(U1, 'Punch_Jab'), 1), HANDS], ['hook_r', hookFrom(frames(U1, 'Punch_Cross'), -1), HANDS],
  ['upper', frames(KM, 'Melee_Unarmed_Attack_Punch_A', {hs: .6}), HANDS]]) add(n, F, contact(F, ends));
for (const [n, F, ends] of [['haymaker', frames(U2, 'OverhandThrow', {t1: .8, amp: .7}), HANDS], ['kick2', frames(KL, 'Melee_Unarmed_Kick', {hs: .5}), FEET]])
  OUT[n] = {L: n === 'haymaker' ? guardArm(guardArm(F, 'l'), 'r', .22, .3) : guardArm(F, 'l'), extras: contact(F, ends)};
// reactions: sharper copies of the UAL hits and their mirrors, KayKit hits, knockdowns and the get-ups that fit them
for (const [n, S, c, o] of [['rx_head', U1, 'Hit_Head', {amp: 1.7}], ['rx_head_m', U1, 'Hit_Head', {amp: 1.7, mir: true}],
  ['rx_body', U1, 'Hit_Chest', {amp: 1.6}], ['rx_body_m', U1, 'Hit_Chest', {amp: 1.6, mir: true}],
  ['rx_light', KG, 'Hit_A', {}], ['rx_light_m', KG, 'Hit_A', {mir: true}], ['rx_stumble', KG, 'Hit_B', {hs: .7}], ['rx_stumble_m', KG, 'Hit_B', {hs: .7, mir: true}],
  ['ko_drop', KG, 'Death_A', {t1: .76, inplace: false, hs: .45}], ['ko_fwd', KG, 'Death_B', {t1: 2.5, inplace: false, hs: .45}],
  ['ko_fly_m', U2, 'Hit_Knockback', {mir: true}], ['getup_f', KS, 'Lie_StandUp', {t1: 2.25}],
  ['dodge_l', KA, 'Dodge_Left', {hs: .4}], ['dodge_r', KA, 'Dodge_Right', {hs: .4}], ['dodge_b', KA, 'Dodge_Backward', {hs: .4}]]) add(n, frames(S, c, o));
// unarmed block: the guard with the forearms up in front of the face, chin down; a blocked blow rocks it back
const block = turn(guard, [['spine_01', 1, 0, 0, 8], ['spine_03', 1, 0, 0, 6], ['Head', 1, 0, 0, 14], ['upperarm_l', 1, 0, 0, -22], ['upperarm_r', 1, 0, 0, -22],
  ['lowerarm_l', 1, 0, 0, -18], ['lowerarm_r', 1, 0, 0, -18], ['upperarm_l', 0, 1, 0, -10], ['upperarm_r', 0, 1, 0, 10]]);
add('block', [block, block]);
add('block_hit', [0, .08, .16, .3, .45].map((t, i) => { const k = [0, 1, .7, .2, 0][i], f = turn(block, [['spine_01', 1, 0, 0, -10 * k], ['Head', 1, 0, 0, -12 * k], ['spine_03', 0, 1, 0, 6 * k]]); f.P.z -= .06 * k; f.t = t; return f; }));
// guard-stance stepping, driven by the stride phase like walk and jog
for (const [n, S, c, amp] of [['fs_l', KA, 'Running_Strafe_Left', .45], ['fs_r', KA, 'Running_Strafe_Right', .45], ['fs_b', KA, 'Walking_Backwards', .6], ['fs_f', U1, 'Walk_Loop', .55]])
  OUT[n] = {L: stepping(frames(S, c, {hs: 0}), guard, amp)};

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(bodyFile), root = doc.getRoot();
for (const m of root.listMeshes()) m.dispose();
for (const s of root.listSkins()) s.dispose();
for (const m of root.listMaterials()) m.dispose();
const byName = new Map(root.listNodes().map(n => [n.getName(), n])), buf = root.listBuffers()[0];
const mk = (arr, ty) => doc.createAccessor().setType(ty).setArray(arr).setBuffer(buf);
const info = {};
for (const [name, {F, L: LF, extras}] of Object.entries(OUT)) {
  const Ls = LF || F.map(local), n = Ls.length, times = new Float32Array(n).map((_, i) => F && F[i].t != null ? F[i].t : i / FPS);
  const A = doc.createAnimation(name); if (extras) A.setExtras(extras);
  for (const b of order) {
    if (b === 'root') continue;
    const v = new Float32Array(n * 4);
    Ls.forEach((f, i) => { const q = f.l[b]; if (i && q.dot(new THREE.Quaternion().fromArray(v, (i - 1) * 4)) < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(v, i * 4); });
    const S = doc.createAnimationSampler().setInput(mk(times, 'SCALAR')).setOutput(mk(v, 'VEC4')).setInterpolation('LINEAR');
    A.addSampler(S).addChannel(doc.createAnimationChannel().setTargetNode(byName.get(b)).setTargetPath('rotation').setSampler(S));
  }
  const pv = new Float32Array(n * 3); Ls.forEach((f, i) => f.p.toArray(pv, i * 3));
  const S = doc.createAnimationSampler().setInput(mk(times, 'SCALAR')).setOutput(mk(pv, 'VEC3')).setInterpolation('LINEAR');
  A.addSampler(S).addChannel(doc.createAnimationChannel().setTargetNode(byName.get('pelvis')).setTargetPath('translation').setSampler(S));
  info[name] = [+times[n - 1].toFixed(2), extras?.contact, extras?.hand];
}
const KEEPN = new Set([...KEEP, 'Armature']);
for (const n of root.listNodes()) if (!KEEPN.has(n.getName()) && n.listChildren().length === 0) n.dispose();
await doc.transform(resample({tolerance: 1e-3}), prune({keepLeaves: true}), meshopt({encoder: MeshoptEncoder, level: 'high'}));
await io.write(`${out}/clips_fight.glb`, doc);
console.log(JSON.stringify(info));
