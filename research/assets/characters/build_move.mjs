// Builds clips_move.glb (jump take-off, air, landing, climb-up, tuck) from the two Quaternius UAL zips, same skeleton as clips.glb.
// usage: node build_move.mjs <node_modules dir with @gltf-transform/* + meshoptimizer> <ual1 godot glb> <ual2 glb> <out dir>
import {createRequire} from 'module';
const [nm, ual1, ual2, out] = process.argv.slice(2);
const req = createRequire(nm + '/');
const {NodeIO} = req('@gltf-transform/core');
const {ALL_EXTENSIONS} = req('@gltf-transform/extensions');
const {prune, dedup, resample, meshopt} = req('@gltf-transform/functions');
const {MeshoptEncoder, MeshoptDecoder} = req('meshoptimizer');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});
const CLIPS = {jump_start: [1, 'Jump_Start'], jump_loop: [1, 'Jump_Loop'], jump_land: [1, 'Jump_Land'], climb: [2, 'ClimbUp_1m_RM'], tuck: [2, 'NinjaJump_Idle_Loop']};
// same filters and UAL1 bone mapping as build.mjs; ClimbUp's root motion lives on `root`, which is dropped: the game moves the body itself
const KEEP = /^(root|pelvis|spine_0[123]|neck_01|Head|clavicle_[lr]|upperarm_[lr]|lowerarm_[lr]|hand_[lr]|thigh_[lr]|calf_[lr]|foot_[lr]|ball_[lr])$/;
const DEF = {'DEF-hips': 'pelvis', 'DEF-spine.001': 'spine_01', 'DEF-spine.002': 'spine_02', 'DEF-spine.003': 'spine_03', 'DEF-neck': 'neck_01', 'DEF-head': 'Head'};
const mapName = n => DEF[n] || n.replace(/^DEF-(shoulder|upper_arm|forearm|hand|thigh|shin|foot|toe)\.([LR])$/, (_, b, s) =>
  ({shoulder: 'clavicle', upper_arm: 'upperarm', forearm: 'lowerarm', hand: 'hand', thigh: 'thigh', shin: 'calf', foot: 'foot', toe: 'ball'}[b] + '_' + s.toLowerCase()));
const dropAnim = a => { for (const s of a.listSamplers()) { s.getInput()?.dispose(); s.getOutput()?.dispose(); s.dispose(); } a.dispose(); };

const doc = await io.read(ual2), root = doc.getRoot(), src1 = await io.read(ual1);
for (const m of root.listMeshes()) m.dispose();
for (const s of root.listSkins()) s.dispose();
for (const m of root.listMaterials()) m.dispose();
const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
const own = new Map(root.listAnimations().map(a => [a.getName(), a]));
const buf = root.listBuffers()[0];
for (const [game, [s, name]] of Object.entries(CLIPS)) {
  const A = s === 2 ? own.get(name) : src1.getRoot().listAnimations().find(a => a.getName() === name);
  if (!A) throw new Error('missing clip ' + name);
  const N = doc.createAnimation(game);
  for (const ch of A.listChannels()) {
    const nn = s === 2 ? ch.getTargetNode().getName() : mapName(ch.getTargetNode().getName()), path = ch.getTargetPath();
    if (!KEEP.test(nn) || path === 'scale' || path === 'weights' || path === 'translation' && nn !== 'pelvis') continue;
    const sm = ch.getSampler(), copy = acc => doc.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buf);
    const S = doc.createAnimationSampler().setInput(copy(sm.getInput())).setOutput(copy(sm.getOutput())).setInterpolation(sm.getInterpolation());
    N.addSampler(S).addChannel(doc.createAnimationChannel().setTargetNode(byName.get(nn)).setTargetPath(path).setSampler(S));
  }
}
for (const a of [...own.values()]) dropAnim(a);
for (const n of root.listNodes()) if (!KEEP.test(n.getName()) && n.listChildren().length === 0 && n.getName() !== 'Armature') n.dispose();
await doc.transform(resample({tolerance: 1e-3}), prune({keepLeaves: true}), dedup(), meshopt({encoder: MeshoptEncoder, level: 'high'}));
await io.write(`${out}/clips_move.glb`, doc);
console.log('clips_move.glb:', Object.keys(CLIPS).join(' '));
