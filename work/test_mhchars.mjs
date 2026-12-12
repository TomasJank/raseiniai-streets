// MakeHuman townsfolk: one identity per pedestrian at every distance. node test_mhchars.mjs page.html [shotsDir] [first,last]
// (the optional range limits the switch pictures to some bodies while working on them; the full run takes about five minutes)
// The page's own loop is stopped once the models are in, so the test owns time and the camera. Each body is stood 62 m and
// then 58 m from the camera (the switch is at 60 m) and photographed through a 3.2 degree lens.
import {createRequire} from 'module';
import fs from 'fs';
const require = createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium} = require('playwright');
const [file, out = 'shots_mhchars', range] = process.argv.slice(2);
const dir = new URL('.', import.meta.url).pathname, shots = out.startsWith('/') ? out : dir + out;
fs.mkdirSync(shots, {recursive: true});
const h = fs.readFileSync(file, 'utf8'), o = 'function drawMini(){';
if (h.split(o).length !== 2) throw new Error('hook');
const api = `window.__t={get world(){return world},get player(){return player},get peds(){return peds},get CHAR(){return CHAR},get MH(){return typeof MH==='undefined'?null:MH},get phoneMesh(){return typeof MH_PHONE==='undefined'?null:MH_PHONE},get pedPhone(){return pedPhone},
set tod(v){tod=v},get CE(){return typeof CE==='undefined'?null:CE},walk,ceAt,key(type,code){dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));},set cold(v){pedCold=v},set spawn(v){densT=v?0:1e9;if(!v)pedDens=0;},get GY(){return GY},press,enterExit,updatePeople,resetToRoad,renderer,scene,camera,pedMesh,PARTS,PED_N,PLAYER_I,FARE_I,PLAYER_LOOK,THREE,get SAVE_KEY(){return SAVE_KEY},get save(){return save},
look(i,age){return randomLook(i,age)},
steps(n,dt=.033){for(let i=0;i<n;i++)updatePeople(dt);},
hideAll(keep){for(const q of peds)if(!keep.includes(q)){q.mode='hide';q.lead=null;}},
// a child is hidden the moment it has no adult in charge: every subject gets one that goes where it goes
put(q,d,side=0){Object.assign(q,{mode:'idle',timer:999,lead:null,pair:null,grp:null,seat:null,react:0,nerv:0,hp:null,ko:0,fall:0,hop:0,gait:0,yaw:0,dest:null,seen:1e9,pr:.9,
  guard:{mode:'idle',look:{age:'adult'},get x(){return q.x},get z(){return q.z}}});
  const f=player.h,rx=Math.cos(f),rz=-Math.sin(f);q.x=player.x+Math.sin(f)*d+rx*side;q.z=player.z+Math.cos(f)*d+rz*side;q.h=f+Math.PI;return q;},
FOV:3.2,
// the camera d metres in front of q, level with its waist
see(q,d,fov=this.FOV,up=.95){const y=GY(q.x,q.z)+world.surf(q.x,q.z);camera.fov=fov;camera.updateProjectionMatrix();
  camera.position.set(q.x+Math.sin(q.h)*d,y+up,q.z+Math.cos(q.h)*d);camera.lookAt(q.x,y+up,q.z);camera.updateMatrixWorld();},
grab(){renderer.render(scene,camera);const c=document.createElement('canvas'),e=renderer.domElement;c.width=e.width;c.height=e.height;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(e,0,0);return c;},
// q alone at d metres: its picture, which body and instanced gear it shows, and from the difference with the empty street its height and the mean colour of belly and thighs
snap(q,d){const T=this;T.hideAll([q]);T.see(q,d);T.steps(3);T.see(q,d);const A=T.grab(),i=peds.indexOf(q),e=T.MH&&T.MH.on[i],near=!!e,body=e?e.v.k:null,gear=[];let bad=0;
  PARTS.forEach((part,j)=>{if(part.opt&&T.scaleOf(j,i)>1e-6)gear.push(part.opt);});if(e)e.o.traverse(o=>{if(o.isBone&&o.matrixWorld.elements.some(v=>!isFinite(v)))bad++;});
  const x=q.x,z=q.z;q.x+=Math.cos(q.h)*80;q.z-=Math.sin(q.h)*80;T.steps(2);const B=T.grab();q.x=x;q.z=z;T.steps(1);
  return{pic:A,near,body,gear,bad,...T.bands(A,B,d)};},
// the person's pixels (A against the empty street B): height and the mean colour of belly, chest and thighs
bands(A,B,d){const w=A.width,hh=A.height,a=A.getContext('2d').getImageData(0,0,w,hh).data,b=B.getContext('2d').getImageData(0,0,w,hh).data,M=new Uint8Array(w*hh);
  let y0=hh,y1=0,n=0;
  for(let p=0;p<w*hh;p++){const k=p*4;if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>36){M[p]=1;n++;const y=p/w|0;if(y<y0)y0=y;if(y>y1)y1=y;}}
  const H=y1-y0,med=v=>{v.sort((p,q)=>p-q);return v[v.length>>1]||0;},avg=v=>Math.round(v.reduce((s,x)=>s+x,0)/(v.length||1));
  const band=(f0,f1,half)=>{const xs=[];for(let y=y0+f0*H|0;y<y0+f1*H;y++)for(let x=0;x<w;x++)if(M[y*w+x])xs.push(x);const cx=med(xs),R=[],G=[],Bl=[];
    for(let y=y0+f0*H|0;y<y0+f1*H;y++)for(let x=0;x<w;x++)if(M[y*w+x]&&Math.abs(x-cx)<=half*H){const k=(y*w+x)*4;R.push(a[k]);G.push(a[k+1]);Bl.push(a[k+2]);}
    return[avg(R),avg(G),avg(Bl)];};
  return{n,h:+(H/(hh/(2*d*Math.tan(camera.fov*Math.PI/360)))).toFixed(3),top:band(.32,.44,.07),chest:band(.2,.28,.07),legs:band(.56,.68,1)};},
// the player alone at d metres, drawn as the near body or (far) as the instanced figure in its place
psnap(d,far){const T=this,P=player,q={x:P.x,z:P.z,h:P.h},e=()=>MH.on[PLAYER_I],show=v=>{if(e())e().o.visible=v;};T.hideAll([]);T.see(q,d);T.steps(3);T.see(q,d);
  const up=()=>{for(const m of pedMesh)m.instanceMatrix.needsUpdate=true;};
  if(far){show(false);CHAR.use[PLAYER_I]=0;poseAt(PLAYER_I,PLAYER_LOOK,P.x,P.z,P.h,0,0,P.walk,0);up();}
  const A=T.grab();show(false);hidePed(PLAYER_I);up();const B=T.grab();show(true);T.steps(3);return{pic:A,...T.bands(A,B,d)};},
// give ped i the body k (as a respawn would, by rolling looks until the round robin deals it)
wear(i,k){const m=MH.meta[k];for(let n=0;n<400;n++){const l=randomLook(i,m.age==='kid'?'kid':undefined);if(l.mh===k){peds[i].look=l;return true;}}return false;},
// 0 when hidden: scaled to nothing, or parked 10 km under the street as chars.js does
scaleOf(k,i){const m=new THREE.Matrix4();pedMesh[k].getMatrixAt(i,m);return m.elements[13]<-1000?0:Math.hypot(m.elements[0],m.elements[1],m.elements[2]);}};`;
const page = dir + '_mhchars.html';
fs.writeFileSync(page, h.replace(o, api + o));
const b = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 560, height: 800}});
const errs = [];
p.on('pageerror', e => errs.push(e.message));
p.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning' && /MakeHuman|characters/.test(m.text())) && !/fonts|ERR_/.test(m.text())) errs.push(m.text().slice(0, 300)); });
// unpinned, perf3's CPU tier decides whether the near body shows at 58 m
await p.addInitScript('window.__GFX={level:0};');
await p.goto('file://' + page, {timeout: 300000});
await p.waitForFunction(() => window.__t && __t.world && __t.world.cars.length, null, {timeout: 180000});
const fails = [];
const check = async (name, fn, arg) => { let r; try { r = await p.evaluate(fn, arg); } catch (e) { r = {ok: false, err: e.message.split('\n')[0]}; } console.log(name, JSON.stringify(r)); if (!r || !r.ok) fails.push(name); return r; };
const save = (name, url) => fs.writeFileSync(`${shots}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));

await check('setup', () => { const T = __t, L = T.world.labels.find(q => /maxima/i.test(q.text)), c = T.player.car; c.x = L.x + 40; c.z = L.z + 40; c.speed = 0; T.resetToRoad(); T.player.car.speed = 0; T.tod = 13; T.enterExit(); return {ok: T.player.mode === 'foot'}; });
await p.waitForFunction(() => __t.CHAR.ready, null, {timeout: 90000}).catch(() => {});
await p.waitForFunction(() => { __t.steps(1); return __t.MH && __t.MH.ready; }, null, {timeout: 120000, polling: 500}).catch(() => {});
await p.evaluate(() => { window.requestAnimationFrame = () => 0; __t.spawn = false; for (const m of __t.pedMesh) m.castShadow = false; if (__t.MH) for (const v of __t.MH.vars) v.scene.traverse(o => { o.castShadow = false; }); });
await p.waitForTimeout(300);
const NEW = await p.evaluate(() => !!(__t.MH && __t.MH.all));   // false on a page from before this step: only the pictures are taken

// what the game measured on each body, and how far the JSON palette (when a model has one) is from it
await check('bodies', () => {
  const T = __t, hex = c => c ? c.map(x => Math.round(Math.min(1, x) * 255).toString(16).padStart(2, '0')).join('') : null, rows = [], bad = [];
  for (const k of T.MH.all) { const v = T.MH.vars[k], F = v.F, P = F && F.pal, pre = T.MH.pre[k].pal;
    if (!P || !F.hm) { bad.push(k); continue; }
    const tint = []; v.scene.traverse(o => { if (o.isMesh && o.userData.mhT) tint.push(o.userData.mhT + ':' + o.material.name); });
    const eyes = []; v.scene.traverse(o => { if (o.isMesh && !String(o.material.customProgramCacheKey()).startsWith('mh')) eyes.push(o.material.name); });
    // an empty tint list in the JSON means none of the clothes may change colour
    if (eyes.length !== 1 || !tint.some(t => t[0] !== 'h') && !(v.meta.tint && !v.meta.tint.length)) bad.push(k);
    rows.push(`${k} ${v.meta.desc}: h=${F.hm.toFixed(2)} skirt=${+F.skirt} long=${+F.long} hat=${+F.hat} top=${hex(P.top.c)} fore=${P.fore === P.skin ? 'skin' : hex(P.fore.c)} legs=${hex(P.thigh.c)} shin=${P.shin === P.skin ? 'skin' : hex(P.shin.c)} hair=${P.hair === P.skin ? 'none' : hex(P.hair.c)} tint=[${tint}] plain=[${eyes}]`
      + (pre ? ` jsonTopOff=${Math.round(255 * Math.hypot(...pre.top.c.map((x, j) => x - Math.min(1, P.top.c[j]))))} jsonLegsOff=${Math.round(255 * Math.hypot(...pre.hips.c.map((x, j) => x - Math.min(1, P.thigh.c[j]))))}` : '')); }
  return {ok: !bad.length && rows.length === T.MH.all.length, bad, rows};
}).then(r => r && r.rows && r.rows.forEach(l => console.log('  ' + l)));

// every body in turn: far, near, far again
const N = NEW ? await p.evaluate(() => __t.MH.all.length) : 12, res = [];
const [n0, n1] = range ? range.split(',').map(Number) : [0, N - 1];
for (let n = n0; n <= n1; n++) {
  const r = await p.evaluate(n => {
    const T = __t, k = T.MH.all ? T.MH.all[n] : -1, q = T.peds[n];
    if (k >= 0 && !T.wear(n, k)) return {err: 'body ' + k + ' never dealt'};
    T.hideAll([]); T.steps(2); T.put(q, 80);
    const look = q.look, far = T.snap(q, 62), near = T.snap(q, 58), back = T.snap(q, 76);
    const c = document.createElement('canvas'), W = 250, Hh = 560, x = c.getContext('2d'); c.width = W * 2 + 6; c.height = Hh; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, Hh);
    x.drawImage(far.pic, far.pic.width / 2 - W / 2, 140, W, Hh, 0, 0, W, Hh); x.drawImage(near.pic, near.pic.width / 2 - W / 2, 140, W, Hh, W + 6, 0, W, Hh);
    return {k, desc: k >= 0 ? T.MH.meta[k].desc : '', sameLook: q.look === look, mh: look.mh, farNear: [far.near, near.near, back.near], nearBody: near.body,
      top: [far.top, near.top], legs: [far.legs, near.legs], h: [far.h, near.h], s: look.s, gearFar: far.gear, gearNear: near.gear, badBones: near.bad,
      flags: T.MH.vars[k] && T.MH.vars[k].F ? {hat: T.MH.vars[k].F.hat, long: T.MH.vars[k].F.long, skirt: T.MH.vars[k].F.skirt} : null, url: c.toDataURL('image/png')};
  }, n);
  if (r.url) { save('switch_' + String(n).padStart(2, '0'), r.url); delete r.url; }
  res.push(r); console.log('  body', JSON.stringify(r));
}
// colours: per channel, 16 levels plus a fifth of the brighter value (the two bodies catch the sky differently); height: 6 %
const HTOL = .06, off = x => Math.max(...x[0].map((c, j) => Math.abs(c - x[1][j]) - .2 * Math.max(c, x[1][j])));
if (NEW) {
  await check('sameBodyAcrossSwitch', r => ({ok: r.every(x => !x.err && x.sameLook && x.farNear.join() === 'false,true,false' && x.nearBody === x.mh && x.mh === x.k), wrong: r.filter(x => x.err || x.nearBody !== x.mh || x.farNear.join() !== 'false,true,false').map(x => x.k)}), res);
  { const v = res.map(x => Math.round(off(x.top))), w = res.map(x => Math.round(off(x.legs)));
    await check('topColourMatches', v => ({ok: v.every(x => x <= 16), overAllowance: v}), v);
    await check('legColourMatches', v => ({ok: v.every(x => x <= 16), overAllowance: v}), w); }
  await check('heightMatches', ([r, T]) => { const v = r.map(x => +(x.h[1] / x.h[0] - 1).toFixed(3)); return {ok: v.every(x => Math.abs(x) <= T), tol: T, nearOverFar: v}; }, [res, HTOL]);
  await check('noStrayGear', r => { const bad = r.filter(x => x.gearNear.length || x.gearFar.some(g => !x.flags[g]) || Object.keys(x.flags).some(g => x.flags[g] && !x.gearFar.includes(g))); return {ok: !bad.length, bad: bad.map(x => [x.k, x.gearFar, x.gearNear]), farGear: r.map(x => x.gearFar.join('+') || '-')}; }, res);
  await check('noNaN', r => ({ok: r.every(x => x.badBones === 0)}), res);
  // a cold day used to hand out hats, coats, scarves, packs, bags and sticks; none may survive on a look, and every body gets dealt
  await check('respawns', () => { const T = __t, seen = {}, stray = {}, twin = []; T.cold = 1; T.hideAll([]);
    for (let n = 0; n < 400; n++) { const i = n % T.PED_N, l = T.peds[i].look = T.look(i, n % 6 === 5 ? 'kid' : undefined), m = T.MH.meta[l.mh];
      seen[l.mh] = (seen[l.mh] || 0) + 1; for (const g of ['cap', 'pack', 'bag', 'coat', 'scarf', 'tail', 'stick']) if (l[g]) stray[g] = 1;
      if (m.sex !== (l.male === false ? 'f' : 'm') || (m.age === 'kid') !== (l.age === 'kid') || (m.age === 'old') !== (l.age === 'old')) twin.push(l.mh); }
    T.cold = 0; const never = T.MH.all.filter(k => !seen[k]);
    return {ok: !never.length && !Object.keys(stray).length && !twin.length, never, stray: Object.keys(stray), wrongSexOrAge: twin.length, counts: seen}; });
  // two people in the same body are not the same colours
  await check('tintVaries', () => { const T = __t, k = T.MH.all[0], tops = new Set(), legs = new Set(), hairs = new Set(); let skin = new Set();
    for (let n = 0; n < 12; n++) { T.wear(0, k); const m = new T.THREE.Matrix4(), c = new T.THREE.Color(), g = j => { T.pedMesh[j].getColorAt(0, c); return c.getHexString(); };
      tops.add(g(1)); legs.add(g(0)); hairs.add(g(4)); skin.add(g(3)); }
    return {ok: tops.size > 6 && hairs.size > 6 && skin.size === 1, tops: tops.size, legs: legs.size, hairs: hairs.size, skins: skin.size}; });
  // a near person with a phone holds it in the drawn hand, at a phone's size, with the head bowed; the UAL rig's phone is gone.
  // A far one keeps the instanced phone at its own hand.
  await check('phoneInHand', () => { const T = __t, V = T.THREE.Vector3, M = new T.THREE.Matrix4(), rows = [], q = T.peds[0];
    for (const k of [4, 13, 23, 27, 35]) for (const walk of [false, true]) {
      T.wear(0, k); T.hideAll([]); T.steps(2); T.put(q, 6); q.pr = .1; T.hideAll([q]); T.steps(20);
      if (walk) for (let n = 0; n < 15; n++) { q.x += Math.sin(q.h) * .04; q.z += Math.cos(q.h) * .04; q.phase += .25; q.mode = 'walk'; q.gait = 1; T.steps(1); }
      const e = T.MH.on[0], B = e && e.bone; if (!B) { rows.push({k, walk, near: false}); continue; }
      T.phoneMesh.getMatrixAt(0, M); const at = new V().setFromMatrixPosition(M), size = [0, 1, 2].map(j => new V().setFromMatrixColumn(M, j).length());
      const P = n => new V().setFromMatrixPosition(B[n].matrixWorld), palm = P('hand_r').lerp(P('middle_01_r'), .6), g = T.phoneMesh.geometry.parameters || {};
      const nose = new V(0, 0, 1).applyQuaternion(B.head.getWorldQuaternion(new T.THREE.Quaternion())), rig = new T.THREE.Matrix4(); T.pedPhone.getMatrixAt(0, rig);
      rows.push({k, walk, near: true, cm: +(at.distanceTo(palm) * 100).toFixed(1), size: size.map(x => +x.toFixed(2)), geo: [g.width, g.height, g.depth],
        handBelowChin: +(P('neck_01').y - P('hand_r').y).toFixed(2), rigPhone: Math.abs(rig.elements[0]) + Math.abs(rig.elements[5]) > 1e-6 && rig.elements[13] > -1000}); }
    T.wear(0, 23); T.hideAll([]); T.steps(2); T.put(q, 75); q.pr = .1; T.hideAll([q]); T.steps(10); T.see(q, 72, 2, 1.2); T.steps(2);
    const fp = new T.THREE.Matrix4(), mp = new T.THREE.Matrix4(); T.pedPhone.getMatrixAt(0, fp); T.phoneMesh.getMatrixAt(0, mp);
    const far = {near: !!T.MH.on[0], instanced: Math.abs(fp.elements[0]) > 1e-6, mh: Math.abs(mp.elements[0]) > 1e-6};
    const ok = rows.every(r => r.near && r.cm < 6 && r.size.every(x => Math.abs(x - 1) < .01) && !r.rigPhone && r.handBelowChin > .1 && r.handBelowChin < .6) && !far.near && far.instanced && !far.mh;
    return {ok, rows, far}; });
  // the phone hand on every body, blending in (w .15-.85), held (w=1) and while turning: (i) each finger joint folds towards the palm,
  // 0-100 deg, < 25 deg sideways, < 15 deg roll about its own length (from the bind pose); (ii) no finger or thumb joint or tip more than
  // 3 mm inside the phone; (iii) the thumb tip over the screen, within 1.5 cm of it; (iv) the screen within 35 deg of the eyes
  await check('phoneGrip', () => { const T = __t, THREE = T.THREE, V = THREE.Vector3, Q = THREE.Quaternion, q = T.peds[0], F4 = ['index', 'middle', 'ring', 'pinky'], FG = [...F4, 'thumb'], deg = x => x * 180 / Math.PI, bad = {};
    const J = ['01', '02', '03'], dt = .025;
    for (const k of T.MH.all) {
      T.wear(0, k); T.hideAll([]); T.steps(2); T.put(q, 6); q.pr = .1; T.hideAll([q]); T.steps(25);
      const e = T.MH.on[0], v = e.v, B = e.bone, s = v.scene, B0 = {}; s.updateMatrixWorld(true); s.traverse(n => { if (n.isBone) B0[n.name] = n; });
      const P0 = n => new V().setFromMatrixPosition(B0[n].matrixWorld), a0 = P0('middle_01_r').sub(P0('hand_r')).normalize(), n0 = P0('index_01_r').sub(P0('pinky_01_r')).cross(a0).normalize();
      const L = {}, q0 = {}, tip = {}, ms = [], ms0 = []; s.traverse(o => { if (o.isSkinnedMesh) ms0.push(o); }); e.o.traverse(o => { if (o.isSkinnedMesh) ms.push(o); });
      for (const f of FG) for (const j of ['hand', ...J]) { const n = j === 'hand' ? 'hand_r' : f + '_' + j + '_r'; L[n] = n0.clone().applyQuaternion(B0[n].getWorldQuaternion(new Q()).invert()); q0[n] = B0[n].quaternion.clone(); }
      // the fingertip: the skin vertex of the last bone furthest along it
      for (const f of FG) { const bn = f + '_03_r', o3 = P0(bn), y = new V(0, 1, 0).applyQuaternion(B0[bn].getWorldQuaternion(new Q())), u = new V(); let best = -1;
        ms0.forEach((m, mi) => { const kb = m.skeleton.bones.findIndex(x => x.name === bn), G = m.geometry.attributes; if (kb < 0) return;
          for (let i = 0; i < G.position.count; i++) { let dom = -1, w = 0; for (let j = 0; j < 4; j++) if (G.skinWeight.getComponent(i, j) > w) { w = G.skinWeight.getComponent(i, j); dom = G.skinIndex.getComponent(i, j); }
            const d = dom === kb ? u.fromBufferAttribute(G.position, i).applyMatrix4(m.matrixWorld).sub(o3).dot(y) : -1; if (d > best) { best = d; tip[f] = [mi, i]; } } }); }
      const wq = n => B[n].getWorldQuaternion(new Q()), Y = n => new V(0, 1, 0).applyQuaternion(wq(n)), P = n => new V().setFromMatrixPosition(B[n].matrixWorld);
      const tipAt = f => ms[tip[f][0]].getVertexPosition(tip[f][1], new V()).applyMatrix4(ms[tip[f][0]].matrixWorld), M = new THREE.Matrix4(), G = T.phoneMesh.geometry.parameters;
      const measure = tag => { const out = [];
        for (const f of F4) for (const j of J) { const n = f + '_' + j + '_r', par = j === '01' ? 'hand_r' : f + '_0' + (+j - 1) + '_r', dp = j === '01' ? P(n).sub(P('hand_r')).normalize() : Y(par), dc = Y(n);
          const pm = L[par].clone().applyQuaternion(wq(par)); pm.addScaledVector(dp, -pm.dot(dp)).normalize();
          const flex = deg(Math.atan2(dc.dot(pm), dc.dot(dp))), side = deg(Math.asin(Math.max(-1, Math.min(1, dc.dot(new V().crossVectors(dp, pm))))));
          const D = B[n].quaternion.clone().multiply(q0[n].clone().invert()), ax = new V(0, 1, 0).applyQuaternion(q0[n]), tw = ((deg(2 * Math.atan2(D.x * ax.x + D.y * ax.y + D.z * ax.z, D.w)) + 540) % 360) - 180;
          if (flex < -5 || flex > 100 || Math.abs(side) > 25 || Math.abs(tw) > 15) out.push(`${n} flex ${flex.toFixed(0)} side ${side.toFixed(0)} twist ${tw.toFixed(0)}`); }
        T.phoneMesh.getMatrixAt(0, M);
        if (Math.abs(M.elements[0]) > 1e-6) { const inv = M.clone().invert(), hx = G.width / 2, hy = G.height / 2, hz = G.depth / 2;
          for (const f of FG) for (const [nm, pt] of [...J.map(j => [f + '_' + j + '_r', P(f + '_' + j + '_r')]), [f + ' tip', tipAt(f)]]) { const l = pt.applyMatrix4(inv), d = Math.min(hx - Math.abs(l.x), hy - Math.abs(l.y), hz - Math.abs(l.z)); if (d > .003) out.push(`${nm} ${(d * 1000).toFixed(0)} mm in the phone`); }
          const th = tipAt('thumb').applyMatrix4(inv); if (!(th.z - hz > -.003 && th.z - hz < .015 && Math.abs(th.x) < hx + .005 && Math.abs(th.y) < hy)) out.push(`thumb tip at ${th.toArray().map(x => (x * 100).toFixed(1))} cm`);
          const eye = P('head').addScaledVector(new V(0, 1, 0), .07 * e.k).addScaledVector(new V(Math.sin(e.st.o.rotation.y), 0, Math.cos(e.st.o.rotation.y)), .08 * e.k), face = deg(new V().setFromMatrixColumn(M, 2).angleTo(eye.sub(new V().setFromMatrixPosition(M))));
          if (face > 35) out.push(`screen ${face.toFixed(0)} deg off the eyes`); } else if (tag === 'w=1' || tag.startsWith('turn')) out.push('no phone');
        if (out.length) (bad[k] || (bad[k] = [])).push(tag + ': ' + out.join(', ')); };
      for (const w of [.15, .3, .5, .7, .85, 1]) { q.pr = .9; e.phw = 0; T.steps(1, dt); q.pr = .1; e.phw = Math.max(0, w - dt * 4); T.steps(1, dt); measure('w=' + w); }
      for (let n = 0; n < 8; n++) { q.h += .1; T.steps(1); measure('turn ' + n); } }
    return {ok: !Object.keys(bad).length, bodies: T.MH.all.length, failing: Object.keys(bad).length, bad: Object.fromEntries(Object.entries(bad).slice(0, 6).map(([k, v]) => [k, v.slice(0, 2)]))}; });
  await check('playerUntouched', () => { const T = __t, P = T.player, q = {x: P.x, z: P.z, h: P.h}; T.hideAll([]); T.see(q, 6, 40, 1.4); T.steps(3);
    const e = T.MH.on[T.PLAYER_I], c = new T.THREE.Color(), want = new T.THREE.Color(0x16171b); T.pedMesh[1].getColorAt(T.PLAYER_I, c); let tinted = 0, stripes = 0;
    if (e) e.o.traverse(o => { if (o.isMesh) { if (o.userData.mhT || /mhtint/.test(String(o.material.customProgramCacheKey()))) tinted++; if (o.material.userData.stripes) stripes++; } });
    return {ok: !!e && e.v === T.MH.player && e.k === 1 && !e.mats.length && !tinted && stripes === 2 && T.PLAYER_LOOK.mh === undefined && T.PLAYER_LOOK.s === 1 && c.getHex() === 0x16171b,
      attached: !!e, scale: e && e.k, tinted, stripes, look: {mh: T.PLAYER_LOOK.mh, s: T.PLAYER_LOOK.s}, farColour: c.getHexString()}; });
  // the four looks in L's order (the first the default; a save from before them holds 0 or 1)
  await check('playerLooks', () => { const d = __t.MH.pl.map(v => v.meta.desc); return {ok: d.join() === 'male tracksuit,pink crop top,male tank top,gym set', looks: d}; });
  // stripes per look: the tracksuit's as before (grey .92, the same band edges), the tank top's trousers white and 1.25 times as wide
  await check('stripesPerLook', () => { const T = __t, band = (c, e) => `vec3(${c}),step(.5,vMhs.y)*(1.-smoothstep(${e[0]},${e[1]},d)+smoothstep(${e[2]},${e[3]},d)*(1.-smoothstep(${e[4]},${e[5]},d)))`, rows = {};
    const want = {'male tracksuit': [2, band('0.92', ['0.0085', '0.0095', '0.0225', '0.0235', '0.0405', '0.0415'])], 'pink crop top': [0], 'male tank top': [1, band('1.00', ['0.0106', '0.0119', '0.0281', '0.0294', '0.0506', '0.0519'])], 'gym set': [0]};
    let ok = true;
    for (const v of T.MH.pl) { const mats = []; v.scene.traverse(o => { if (o.isMesh && o.material.userData.stripes) mats.push(o.material); });
      const src = mats.map(m => { const sh = {vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>', uniforms: {}}; m.onBeforeCompile(sh); return sh.fragmentShader; });
      const w = want[v.meta.desc]; rows[v.meta.desc] = {striped: mats.length, keys: [...new Set(mats.map(m => m.customProgramCacheKey()))]};
      ok = ok && !!w && mats.length === w[0] && src.every(f => f.includes(w[1])); }
    return {ok, rows}; });
  // the player's far figure in each look against its near body at the townsfolk's switch distance (the allowance of topColourMatches),
  // the top taken at the chest (two looks leave the belly bare); after a round of L the tracksuit's far colours are the ones it had
  await check('playerFarMatchesNear', () => { const T = __t, M = T.MH, v0 = M.player, n = M.pl.length, rows = [], cols = () => T.pedMesh.map(m => { const c = new T.THREE.Color(); m.getColorAt(T.PLAYER_I, c); return c.getHexString(); }).join();
    const off = x => Math.round(Math.max(...x[0].map((c, j) => Math.abs(c - x[1][j]) - .2 * Math.max(c, x[1][j])))), c0 = cols();
    for (let k = 0; k < n; k++) { const near = T.psnap(60, false), far = T.psnap(60, true);
      rows.push({desc: M.player.meta.desc, top: off([far.chest, near.chest]), legs: off([far.legs, near.legs]), h: +(far.h / near.h).toFixed(3), farTop: far.chest, nearTop: near.chest, farLegs: far.legs, nearLegs: near.legs});
      T.key('keydown', 'KeyL'); T.key('keyup', 'KeyL'); T.steps(3); }
    const back = M.player === v0 && cols() === c0;
    return {ok: back && rows.every(r => r.top <= 16 && r.legs <= 16), tracksuitColoursKept: back, rows}; });
  await check('fareUntouched', () => { const T = __t; T.cold = 1; let gear = 0; for (let n = 0; n < 40; n++) { const l = T.look(T.FARE_I); if (l.mh !== undefined) return {ok: false}; if (l.hat || l.coat || l.scarf || l.bag) gear++; } T.cold = 0;
    return {ok: gear > 0 && !T.MH.on[T.FARE_I], looksWithOldGear: gear}; });
}
// pictures: a face close up (eyes), and a crowd as the player meets it
const pic = async (name, fn) => save(name, await p.evaluate(fn));
await pic('face', () => { const T = __t, q = T.peds[3], up = 1.63 * q.look.s; T.hideAll([q]); T.put(q, 30); T.see(q, 1.1, 14, up); T.steps(3); T.see(q, 1.1, 14, up); return T.grab().toDataURL('image/png'); });
await pic('crowd', () => { const T = __t, P = T.peds.slice(0, 24); T.hideAll(P); P.forEach((q, k) => T.put(q, 6 + (k / 6 | 0) * 9, (k % 6 - 2.5) * 1.3)); const f = T.player.h, m = {x: T.player.x + Math.sin(f) * 10, z: T.player.z + Math.cos(f) * 10, h: f + Math.PI};
  T.see(m, 11.5, 50, 1.7); T.steps(3); T.see(m, 11.5, 50, 1.7); return T.grab().toDataURL('image/png'); });
// the street as the player sees it: people from 45 to 75 m, so some stand inside the 60 m switch and some beyond it
await pic('street', () => { const T = __t, P = T.peds.slice(0, 24); T.hideAll(P); P.forEach((q, k) => T.put(q, 45 + (k / 6 | 0) * 8 + (k % 2) * 2, (k % 6 - 2.5) * 2.2)); const f = T.player.h, m = {x: T.player.x - Math.sin(f) * 2, z: T.player.z - Math.cos(f) * 2, h: f + Math.PI};
  T.see(m, .01, 18, 2.6); T.camera.lookAt(T.player.x + Math.sin(f) * 60, T.camera.position.y - 1.6, T.player.z + Math.cos(f) * 60); T.steps(3); T.camera.lookAt(T.player.x + Math.sin(f) * 60, T.camera.position.y - 1.6, T.player.z + Math.cos(f) * 60);
  T.camera.updateMatrixWorld(); return T.grab().toDataURL('image/png'); });
await check('frameTime', () => { const T = __t; const s = performance.now(); T.steps(20); const all = (performance.now() - s) / 20; let m = 0; for (let k = 0; k < 20; k++) { T.updatePeople(.033); m += T.MH.ms; }
  return {ok: all < 25, updatePeopleMs: +all.toFixed(2), mhMs: +(m / 20).toFixed(2), mh: T.MH.n}; });
// L: the player's next body and round to the first; in each one the player walks 1 s and gets into the car by E (seated in that body);
// three more L, and after a reload the game starts in that body (the last look)
await check('lSwitchesBody', () => { const T = __t, P = T.player, M = T.MH, n = (M.pl || []).length, v0 = M.player, rows = [], c = P.car || T.world.cars.reduce((a, b) => Math.hypot(b.x - P.x, b.z - P.z) < Math.hypot(a.x - P.x, a.z - P.z) ? b : a);
  const body = () => { const e = M.on[T.PLAYER_I]; return e && e.st === T.CHAR.list[T.PLAYER_I] ? e.v : null; };
  const step = k => { for (let i = 0; i < k; i++) { if (P.mode !== 'car') T.walk(.016); T.updatePeople(.016); } };
  T.hideAll([]);
  for (let k = 0; k <= Math.max(n, 2); k++) {
    if (k) { T.key('keydown', 'KeyL'); T.key('keyup', 'KeyL'); }
    if (P.mode === 'car') { if (T.CE) T.CE.ph = null; T.enterExit(); }
    const [x, z] = T.ceAt(c, 2.6, -3); c.speed = 0; P.x = x; P.z = z; P.h = c.h; step(3);
    const want = M.pl && M.pl[k % n], onFoot = body(); T.key('keydown', 'KeyW'); step(60); const walked = Math.hypot(P.x - x, P.z - z), walking = body(); T.key('keyup', 'KeyW'); step(20);
    T.key('keydown', 'KeyE'); T.key('keyup', 'KeyE'); let t = 0; while (t < 500 && !(P.mode === 'car' && !(T.CE && T.CE.ph))) { step(1); t++; } step(5);
    rows.push({desc: M.player && M.player.meta.desc, same: !!want && M.player === want && onFoot === want && walking === want && body() === want, walked: +walked.toFixed(2), inCar: P.mode === 'car' && P.car === c, s: +(t * .016).toFixed(2)}); }
  const ok = n >= 2 && rows.every(r => r.same && r.walked > .8 && r.inCar) && new Set(rows.map(r => r.desc)).size === n && M.player === v0;
  if (ok) for (let k = 0; k < 3; k++) { T.key('keydown', 'KeyL'); T.key('keyup', 'KeyL'); }
  return {ok, bodies: n, rows, kept: ok && M.player.meta.desc}; });
const kept = await p.evaluate(() => __t.MH.player && __t.MH.player.meta.desc);
await p.reload({timeout: 300000});
await p.waitForFunction(() => window.__t && __t.world && __t.world.cars.length && __t.MH && __t.MH.ready, null, {timeout: 240000, polling: 500}).catch(() => {});
await check('lBodySurvivesReload', k => ({ok: !!__t.MH.player && __t.MH.player.meta.desc === k && __t.MH.player !== __t.MH.pl[0], kept: k, after: __t.MH.player && __t.MH.player.meta.desc}), kept);
// a save from before the later looks holds body 0 or 1: 1 still loads the pink crop top (set in the page's save too, which it stores on leaving)
await p.evaluate(() => { const T = __t; T.save.body = 1; localStorage.setItem(T.SAVE_KEY, JSON.stringify(T.save)); });
await p.reload({timeout: 300000});
await p.waitForFunction(() => window.__t && __t.world && __t.world.cars.length && __t.MH && __t.MH.ready, null, {timeout: 240000, polling: 500}).catch(() => {});
await check('oldSaveKeepsLook', () => ({ok: !!__t.MH.player && __t.MH.player.meta.desc === 'pink crop top', after: __t.MH.player && __t.MH.player.meta.desc}));
console.log('errors', JSON.stringify(errs.slice(0, 8))); if (errs.length) fails.push('consoleErrors');
console.log(fails.length ? 'FAIL ' + fails.join(' ') : 'PASS');
await b.close();
