// Builds trees5.glb, leaves.webp, bark.webp and trees5.json: low-poly trees grown with ez-tree (MIT) for the trees5 step. See SOURCE.md.
// usage: node build.mjs <node_modules with three@0.187, @dgreenheck/ez-tree@1.1.0, @gltf-transform/*@4, meshoptimizer@0.22, sharp> [out dir]
// Each model is stored in its crown's unit frame (trees2's crown instance matrix places it): leaves fill x,z -1 to 1 and y -1 to 1
// (-.5 to .5 for the spruce cone), the trunk runs on down to the ground at gm, and nothing but the trunk is below ys.
import {createRequire} from 'module';
import {writeFileSync} from 'fs';
import {pathToFileURL} from 'url';
const [nm, out = new URL('.', import.meta.url).pathname] = process.argv.slice(2);
const req = createRequire(nm + '/');
// ez-tree loads its textures when imported; only the geometry is used here
globalThis.document = {createElementNS: () => ({addEventListener() {}, removeEventListener() {}, style: {}})};
const {Tree} = await import(pathToFileURL(nm + '/@dgreenheck/ez-tree/build/ez-tree.es.js').href);
const {Document, NodeIO} = req('@gltf-transform/core');
const {EXTMeshoptCompression, KHRMeshQuantization} = req('@gltf-transform/extensions');
const {quantize} = req('@gltf-transform/functions');
const {MeshoptEncoder} = req('meshoptimizer');
const sharp = req('sharp');
await MeshoptEncoder.ready;
const assets = nm + '/@dgreenheck/ez-tree/src/lib/assets/';

// leaf atlas tiles (2 x 2) and bark tiles (stacked); bark is matched in the game to each kind's trunk colour
const LEAF = ['ash', 'aspen', 'oak', 'pine'], BARK = ['birch', 'oak', 'pine'];
const FILL = 1.15;
// kind: trees2's species (0 lime/maple/oak, 1 birch, 2 apple/plum, 3 alder, 5 pine); cone: trees2's tiered-cone frame (spruce,
// kept on trees3's cards: ez-tree's evergreens come out ragged next to them).
// T: the kind's median crown half height over radius in the game (cv/r, trees2's t2Shape): the crown is stretched to it there,
// so each leaf card is squashed by the inverse here about its stem and comes out in its own proportions.
const set = (o, p) => { for (const [k, v] of Object.entries(p)) if (v && typeof v === 'object' && !Array.isArray(v)) set(o[k], v); else o[k] = v; return o; };
const LOOKS = [
  {name: 'lime', T: 1.5, kind: 0, preset: 'Oak Medium', leaf: 'aspen', bark: 'oak', seeds: [35729, 101], o: {
    branch: {levels: 3, angle: {1: 34, 2: 50, 3: 32}, start: {1: .45}, force: {strength: .01}, children: {0: 5, 1: 3, 2: 3}, sections: {0: 4, 1: 3, 2: 2, 3: 1}, segments: {0: 6, 1: 5, 2: 4, 3: 3}}, leaves: {count: 4, size: 10, start: 0}}},
  {name: 'oak', T: 1.5, kind: 0, preset: 'Oak Medium', leaf: 'oak', bark: 'oak', seeds: [777], o: {
    branch: {levels: 3, angle: {1: 40, 2: 55, 3: 32}, start: {1: .45}, children: {0: 5, 1: 3, 2: 3}, sections: {0: 4, 1: 3, 2: 2, 3: 1}, segments: {0: 6, 1: 5, 2: 4, 3: 3}}, leaves: {count: 4, size: 10, start: 0}}},
  {name: 'birch', T: 2, kind: 1, preset: 'Aspen Medium', leaf: 'aspen', bark: 'birch', seeds: [18020, 202], o: {
    branch: {angle: {1: 38, 2: 32}, start: {1: .5}, children: {0: 10, 1: 3}, sections: {0: 6, 1: 3, 2: 3}, segments: {0: 6, 1: 4, 2: 3}}, leaves: {count: 6, size: 8.5, start: 0}}},
  {name: 'apple', T: 0.85, kind: 2, preset: 'Oak Small', leaf: 'aspen', bark: 'oak', seeds: [30895, 303], o: {
    branch: {start: {1: .6}, children: {0: 4, 1: 3, 2: 3}, sections: {0: 4, 1: 3, 2: 2, 3: 1}, segments: {0: 6, 1: 5, 2: 4, 3: 3}}, leaves: {count: 4, size: 7.5, start: 0}}},
  {name: 'alder', T: 1.4, kind: 3, preset: 'Ash Medium', leaf: 'ash', bark: 'oak', seeds: [36330, 404], o: {
    branch: {angle: {1: 30, 2: 60, 3: 50}, force: {strength: .01}, start: {1: .4}, children: {0: 6, 1: 3, 2: 2}, sections: {0: 5, 1: 3, 2: 2, 3: 1}, segments: {0: 6, 1: 5, 2: 4, 3: 3}}, leaves: {count: 4, size: 11.5}}},
  {name: 'pine', T: 0.87, kind: 5, preset: 'Ash Medium', leaf: 'pine', bark: 'pine', seeds: [505, 506], o: {type: 'deciduous',
    branch: {levels: 2, angle: {1: 70, 2: 50}, children: {0: 9, 1: 4}, start: {1: .66, 2: .2}, length: {0: 45, 1: 16, 2: 7}, radius: {0: 1.6, 1: .5, 2: .6},
      gnarliness: {0: .03, 1: .25, 2: .2}, force: {strength: .02}, taper: {0: .6, 1: .7, 2: .7}, sections: {0: 6, 1: 3, 2: 3}, segments: {0: 6, 1: 4, 2: 3}}, leaves: {count: 6, size: 7.5, angle: 30, start: 0}}},
];

const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
const acc = (a, type) => doc.createAccessor().setArray(a).setType(type).setBuffer(buf);
const meta = {leaf: LEAF, bark: BARK, models: []};
const pct = (a, p) => { a = Float64Array.from(a).sort(); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
let rnd = 1;
const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
for (const L of LOOKS) for (const seed of L.seeds) {
  const t = new Tree();
  t.loadPreset(L.preset);
  set(t.options, L.o);
  t.options.seed = seed;
  t.generate();
  const B = t.branches, F = t.leaves, o = t.options.branch;
  // crown: the leaf cloud, centred on the trunk in x,z
  const lp = F.verts, frame = () => {
    const hr = [], ys = [];
    for (let i = 0; i < lp.length; i += 3) { hr.push(Math.hypot(lp[i], lp[i + 2])); ys.push(lp[i + 1]); }
    const R = pct(hr, .98), lo = pct(ys, .01), hi = pct(ys, .995);
    return [R, (lo + hi) / 2, (hi - lo) / 2, (hi - lo) / 2 / R];
  };
  const raw = lp.slice();
  let q0 = 1;
  for (let k = 0; k < 3; k++) {
    q0 = frame()[3] / L.T;
    for (let i = 0; i < lp.length; i += 12) { const y0 = (raw[i + 4] + raw[i + 7]) / 2; for (let j = 1; j < 12; j += 3) lp[i + j] = y0 + (raw[i + j] - y0) * q0; }
  }
  // the outer twigs reach a little past the unit crown, as trees3's cards do (they spread to about 1.2)
  const [R0, cy, hy, ratio] = frame(), R = R0 / FILL, sy = hy / FILL * (L.cone ? 2 : 1);
  const U = (x, y, z) => [x / R, (y - cy) / sy, z / R];
  // branches: the trunk is the first (sections + 1) x (segments + 1) vertices
  const nT = (o.sections[0] + 1) * (o.segments[0] + 1), bv = B.verts.length / 3;
  // each branch ring (segments + 1 vertices, the last repeating the first) is squashed in y about its centre as the leaf cards
  // are, so a level limb's section comes out round after the game's stretch, not a tall blade
  for (let i = 0; i < bv;) {
    let j = i + 1;
    while (B.verts[j * 3] !== B.verts[i * 3] || B.verts[j * 3 + 1] !== B.verts[i * 3 + 1] || B.verts[j * 3 + 2] !== B.verts[i * 3 + 2]) j++;
    let cy = 0;
    for (let k = i; k < j; k++) cy += B.verts[k * 3 + 1] / (j - i);
    for (let k = i; k <= j; k++) {
      B.verts[k * 3 + 1] = cy + (B.verts[k * 3 + 1] - cy) * q0;
      const n = [B.normals[k * 3], B.normals[k * 3 + 1] / q0, B.normals[k * 3 + 2]], l = Math.hypot(...n);
      for (let c = 0; c < 3; c++) B.normals[k * 3 + c] = n[c] / l;
    }
    i = j + 1;
  }
  const bp = new Float32Array(bv * 3), bn = new Float32Array(bv * 3), bt = new Float32Array(bv * 2), bi = BARK.indexOf(L.bark);
  const sx = t.options.bark.textureScale.x, svy = 1 / t.options.bark.textureScale.y;
  let ymin = 1e9;
  for (let i = 0; i < bv; i++) {
    const p = U(B.verts[i * 3], B.verts[i * 3 + 1], B.verts[i * 3 + 2]);
    bp.set(p, i * 3);
    if (i >= nT) ymin = Math.min(ymin, p[1]);
    bn.set([B.normals[i * 3], B.normals[i * 3 + 1], B.normals[i * 3 + 2]], i * 3);
    bt[i * 2] = B.uvs[i * 2] * Math.min(1, sx);
    bt[i * 2 + 1] = (bi + .02 + .96 * B.uvs[i * 2 + 1] * Math.min(1, svy)) / BARK.length;
  }
  // leaves: atlas uv (inset so the tile is known from any corner), a phase per leaf (both cards of a double leaf), and normals
  // 85% out from the crown centre, 15% the corner's own position, as trees3's cards
  const lv = F.verts.length / 3, per = t.options.leaves.billboard === 'double' ? 8 : 4, li = LEAF.indexOf(L.leaf), tx = li % 2, ty = li >> 1;
  const fp = new Float32Array(lv * 3), fn = new Float32Array(lv * 3), ft = new Float32Array(lv * 2), ph = new Float32Array(lv);
  let ph0 = 0;
  for (let i = 0; i < lv; i++) {
    const p = U(F.verts[i * 3], F.verts[i * 3 + 1], F.verts[i * 3 + 2]);
    fp.set(p, i * 3);
    ymin = Math.min(ymin, p[1]);
    if (i % per === 0) ph0 = rand();
    ph[i] = ph0;
    ft[i * 2] = (tx + .002 + .996 * F.uvs[i * 2]) / 2;
    ft[i * 2 + 1] = (ty + .002 + .996 * F.uvs[i * 2 + 1]) / 2;
  }
  for (let q = 0; q < lv; q += 4) {
    const c = [0, 1, 2].map(k => (fp[q * 3 + k] + fp[q * 3 + 3 + k] + fp[q * 3 + 6 + k] + fp[q * 3 + 9 + k]) / 4), l = Math.hypot(...c) || 1;
    for (let j = q; j < q + 4; j++) for (let k = 0; k < 3; k++) fn[j * 3 + k] = .85 * c[k] / l + .15 * fp[j * 3 + k];
  }
  const id = L.name + L.seeds.indexOf(seed), gm = U(0, 0, 0)[1];
  const mk = (n, attrs, idx) => {
    const prim = doc.createPrimitive().setIndices(acc(Uint16Array.from(idx), 'SCALAR'));
    for (const [k, a, ty] of attrs) prim.setAttribute(k, acc(a, ty));
    scene.addChild(doc.createNode(n).setMesh(doc.createMesh(n).addPrimitive(prim)));
  };
  mk(id + '_b', [['POSITION', bp, 'VEC3'], ['NORMAL', bn, 'VEC3'], ['TEXCOORD_0', bt, 'VEC2']], B.indices);
  mk(id + '_l', [['POSITION', fp, 'VEC3'], ['NORMAL', fn, 'VEC3'], ['TEXCOORD_0', ft, 'VEC2'], ['_PH', ph, 'SCALAR']], F.indices);
  const m = {id, kind: L.kind, cone: !!L.cone, T: L.T, trunk: [o.sections[0] + 1, o.segments[0] + 1], rb: +(o.radius[0] / R).toFixed(4), bark: bi, ys: +ymin.toFixed(4), gm: +gm.toFixed(4), ratio: +ratio.toFixed(2), squash: +q0.toFixed(2), tris: [B.indices.length / 3, F.indices.length / 3]};
  meta.models.push(m);
  console.log(JSON.stringify(m));
}

doc.createExtension(KHRMeshQuantization).setRequired(true);
await doc.transform(quantize({quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeGeneric: 8}));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE});
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({'meshopt.encoder': MeshoptEncoder});
const glb = await io.writeBinary(doc);
writeFileSync(out + '/trees5.glb', glb);

// leaf atlas, 1024 px (grey, so lossy webp keeps it all in luma; alpha lossless), flipped so a leaf's stem (uv v = 0) is on the first row: luminance (the leaf's shade, stretched to .2-1
// over its covered texels) and alpha
const S = 512, atl = Buffer.alloc(4 * S * S * 4);
for (const [i, n] of LEAF.entries()) {
  const {data} = await sharp(assets + 'leaves/' + n + '_color.png').resize(S, S).flip().ensureAlpha().raw().toBuffer({resolveWithObject: true});
  const L = [];
  for (let k = 0; k < S * S; k++) if (data[k * 4 + 3] > 128) L.push(.3 * data[k * 4] + .59 * data[k * 4 + 1] + .11 * data[k * 4 + 2]);
  const a = pct(L, .03), b = pct(L, .97), x0 = (i % 2) * S, y0 = (i >> 1) * S;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const s = (y * S + x) * 4, d = ((y0 + y) * 2 * S + x0 + x) * 4, l = .3 * data[s] + .59 * data[s + 1] + .11 * data[s + 2];
    atl[d] = atl[d + 1] = atl[d + 2] = Math.round(255 * (.2 + .8 * Math.min(1, Math.max(0, (l - a) / (b - a)))));
    atl[d + 3] = data[s + 3];
  }
}
await sharp(atl, {raw: {width: 2 * S, height: 2 * S, channels: 4}}).webp({nearLossless: true, quality: 60, effort: 6}).toFile(out + '/leaves.webp');

// bark: 256 px colour tiles, birch / oak / pine from the top; each tile's mean linear colour goes in the json
const T = 256, bk = Buffer.alloc(T * T * 3 * BARK.length);
meta.barkMean = [];
const lin = c => Math.pow(c / 255, 2.2);
for (const [i, n] of BARK.entries()) {
  const {data} = await sharp(assets + 'bark/' + n + '_color_1k.jpg').resize(T, T).removeAlpha().raw().toBuffer({resolveWithObject: true});
  data.copy(bk, i * T * T * 3);
  const m = [0, 0, 0];
  for (let k = 0; k < T * T; k++) for (let c = 0; c < 3; c++) m[c] += lin(data[k * 3 + c]) / (T * T);
  meta.barkMean.push(m.map(v => +v.toFixed(4)));
}
await sharp(bk, {raw: {width: T, height: T * BARK.length, channels: 3}}).webp({quality: 80}).toFile(out + '/bark.webp');
writeFileSync(out + '/trees5.json', JSON.stringify(meta, null, 1));
console.log('glb', glb.length, 'B');
