// trees3: node test_trees3.mjs page.html   (Metal; exits 1 on a failed check; writes _trees3.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,shots]=process.argv.slice(2);if(shots)fs.mkdirSync(shots,{recursive:true});
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get T5(){return typeof T5!=='undefined'?T5:null},get world(){return world},get player(){return player},get camera(){return camera},get scene(){return scene},get renderer(){return renderer},get sun(){return sun},
 get t3(){return t3},get bs(){return typeof bs!=='undefined'?bs:null},get t4(){return typeof t4!=='undefined'?t4:null},t3Cloud,t3Mat,get T3(){return T3},get TREES(){return TREES},get props(){return props},get falling(){return falling},get PERF(){return PERF},THREE,GY,snapTree,perfLevel,updateFalling(dt){updateFalling(dt);},
 gfxRender(){gfxRender();},aoVis(c){perfAOVis.call({_visibilityCache:c});},
 env(t,k){tod=t;weather.kind=k;weather.amt=weather.want=k==='clear'?0:1;if(typeof W2!=='undefined')W2.cover=k==='snow'?1:0;for(let i=0;i<60;i++)updateEnv(.05);tod=t;updateEnv(.0001);},
 look(from,to){camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();sun.position.set(to[0]+105,to[1]+85,to[2]+65);sun.target.position.set(...to);sun.target.updateMatrixWorld();perfT=0;perfTick(.016);gfxRender();}};`;
fs.writeFileSync(dir+'_trees3.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.addInitScript(()=>{window.__GFX={auto:false};});
await p.goto('file://'+dir+'_trees3.html',{timeout:300000,waitUntil:'commit'});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden,null,{timeout:300000});
await p.waitForTimeout(2500);
// trees5 draws most trees at level 0 when built in; this covers the cards and impostors it falls back to
await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const T=__t;if(T.T5)T.T5.on.fill(0);for(const c of T.world.cars)if(c.g&&c!==T.player.car)c.g.visible=false;T.scene.traverse(o=>{if(o.isSkinnedMesh)o.visible=false;});T.env(13,'clear');});
await p.waitForTimeout(300);
let fails=0;
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(r&&r.ok?'PASS':'FAIL',name,JSON.stringify(r));if(!r||!r.ok)fails++;return r;};
// helpers in the page: an isolated broadleaf tree, crown centre from its instance matrix, crown-only renders on black
await p.evaluate(()=>{const T=__t,W=T.world;
  T.ctr=t=>{const a=t.cr[0].instanceMatrix.array,o=t.cr[1]*16;return[a[o+12],a[o+13],a[o+14]];};
  const G=new Map();for(const t of W.treeData){const k=Math.floor(t[0]/30)+','+Math.floor(t[1]/30);G.set(k,(G.get(k)||0)+1);}
  T.lone=W.treeData.find(t=>t.k===0&&t[2]>9&&t[3]>2.5&&Math.hypot(t[0],t[1])<1500&&!W.treeData.some(q=>q!==t&&Math.hypot(q[0]-t[0],q[1]-t[1])<25)&&!T.falling.some(f=>f.p.tree===t));
  T.crownOnly=(fn)=>{const keep=new Set(T.t3.ao),vis=[];T.scene.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine){vis.push([o,o.visible]);if(!keep.has(o))o.visible=false;}});
    const bg=T.scene.background;T.scene.background=new T.THREE.Color(0,0,0);try{return fn();}finally{T.scene.background=bg;for(const [o,v] of vis)o.visible=v;}};
  T.grab=()=>{for(const M of T.t3.m)M.visible=M.count>0;T.renderer.render(T.scene,T.camera);const gl=T.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return{a,w,h};};});

await check('every crown within range has its cards, copied from the crown; none past range plus margin',()=>{const T=__t,W=T.world,S=T.t3,R=T.T3.R[0],c=T.lone,[x,y,z]=T.ctr(c);
  T.look([x+20,y+2,z+5],[x,y,z]);const cp=T.camera.position;let inR=0,missing=0;
  const have=new Set();for(const M of S.m){const a=M.instanceMatrix.array;for(let i=0;i<M.count;i++)have.add(a.slice(i*16,i*16+16).join());}
  let far=0;for(const M of S.m){const a=M.instanceMatrix.array;for(let i=0;i<M.count;i++)if(Math.hypot(a[i*16+12]-cp.x,a[i*16+13]-cp.y,a[i*16+14]-cp.z)>R+T.T3.move+2.01)far++;}
  for(const t of W.treeData){const q=T.ctr(t);if(Math.hypot(q[0]-cp.x,q[1]-cp.y,q[2]-cp.z)>R)continue;inR++;const a=t.cr[0].instanceMatrix.array;if(!have.has(a.slice(t.cr[1]*16,t.cr[1]*16+16).join()))missing++;}
  const n=S.m.map(M=>M.count);return{ok:inR>0&&!missing&&!far&&S.m[0].visible,inRange:inR,missing,far,cards:n};});

await check('no cards far away or high above: blobs only',()=>{const T=__t,S=T.t3,[x,y,z]=T.ctr(T.lone);T.look([x+300,y+200,z],[x,y,z]);const n=S.m.map(M=>M.count),vis=S.m.some(M=>M.visible);
  T.look([x+20,y+2,z+5],[x,y,z]);return{ok:n.every(c=>c===0)&&!vis,cards:n};});

await check('cards shrink into the blob as it grows: a lone crown covers about the same area at every distance through the band (no pop)',()=>{const T=__t,R=T.T3.R[0],t=T.lone,[x,y,z]=T.ctr(t),r=t.cr[0];
  const m=new T.THREE.Matrix4();r.getMatrixAt(t.cr[1],m);const rad=new T.THREE.Vector3().setFromMatrixScale(m).x,f=720/2/Math.tan(T.camera.fov*Math.PI/360);
  const cov=d=>{T.look([x+d*.97,y+d*.12,z+d*.2],[x,y,z]);return T.crownOnly(()=>{const {a,w,h}=T.grab(),rr=Math.ceil(rad*1.6*f/d)+4;let n=0;
    for(let j=h/2-rr;j<h/2+rr;j++)for(let i=w/2-rr;i<w/2+rr;i++){const k=(j*w+i)*4;if(a[k]+a[k+1]+a[k+2]>6)n++;}return n*d*d/1e6;});};
  const ds=[];for(let d=R-16;d<=R+4;d+=2)ds.push(d);const c=ds.map(cov);let worst=0;for(let i=1;i<c.length;i++)worst=Math.max(worst,Math.abs(c[i]/c[i-1]-1));
  const card=c[0],blob=c[c.length-1];T.look([x+20,y+2,z+5],[x,y,z]);
  return{ok:worst<.25&&card/blob>.55&&card/blob<1.45,steps:ds,coverage:c.map(v=>+v.toFixed(1)),worstStep:+worst.toFixed(2),cardOverBlob:+(card/blob).toFixed(2)};});

await check('seen from above, card crowns are as bright as the blobs (core blob, lift)',()=>{const T=__t,S=T.t3,R0=T.T3.R[0],L=T.world.labels.find(l=>/Raseinių parkas/.test(l.text)),gy=T.GY(L.x,L.z);
  const lum=R=>{T.T3.R[0]=R;S.dirty=true;T.look([L.x-4,gy+45,L.z+24],[L.x,gy,L.z]);return T.crownOnly(()=>{const {a}=T.grab();let v=0,n=0;for(let i=0;i<a.length;i+=4){const l=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];if(a[i]+a[i+1]+a[i+2]>6){v+=l;n++;}}return v/Math.max(1,n);});};
  const c=lum(300),b=lum(0);T.T3.R[0]=R0;S.dirty=true;const [x,y,z]=T.ctr(T.lone);T.look([x+20,y+2,z+5],[x,y,z]);return{ok:c/b>.94&&c/b<1.08,cards:+c.toFixed(1),blobs:+b.toFixed(1),ratio:+(c/b).toFixed(3)};});

await check('cards cast leaf-shaped shadows; inside range the blob casts none',()=>{const T=__t,[x,y,z]=T.ctr(T.lone),gy=T.GY(x,z);
  // ground under the crown, seen from above with the sun overhead: darker with the tree's shadow, lit through the gaps between leaves
  const shot=()=>{T.look([x+.01,gy+30,z],[x,gy,z]);T.sun.position.set(x+2,gy+120,z+1);T.renderer.render(T.scene,T.camera);const gl=T.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;};
  const hide=v=>{for(const M of T.t3.m)M.material.colorWrite=M.material.depthWrite=v;for(const e of T.TREES)if(e.L)e.L.material.colorWrite=e.L.material.depthWrite=v;};
  // shadowed = darker than the same ground with no crown shadows (an absolute level moves with the tone curve)
  const cast=v=>{for(const M of T.t3.m)M.castShadow=v;for(const e of T.TREES)if(e.L)e.L.castShadow=v;};
  hide(false);const a=shot();cast(false);const r=shot();cast(true);hide(true);const w=T.renderer.getContext().drawingBufferWidth,h=T.renderer.getContext().drawingBufferHeight;
  let dark=0,lit=0,n=0;for(let j=h/2-60;j<h/2+60;j++)for(let i=w/2-60;i<w/2+60;i++){const k=(j*w+i)*4,l=a[k]+a[k+1]+a[k+2];n++;if(l<.75*(r[k]+r[k+1]+r[k+2]))dark++;else lit++;}
  T.look([x+20,y+2,z+5],[x,y,z]);return{ok:dark>n*.2&&lit>n*.05,shadowed:+(dark/n).toFixed(2),litThroughGaps:+(lit/n).toFixed(2)};});

await check('light through leaves: a backlit card crown is brighter with it on, a front-lit one barely changes',()=>{const T=__t,U=T.t3.U,[x,y,z]=T.ctr(T.lone),s=new T.THREE.Vector3(105,85,65).normalize();
  const lum=(sign)=>T.crownOnly(()=>{T.look([x+s.x*14*sign,y+s.y*14*sign*.25,z+s.z*14*sign],[x,y,z]);T.sun.position.set(x+105,y+85,z+65);T.sun.target.position.set(x,y,z);T.sun.target.updateMatrixWorld();
    const {a}=T.grab();let v=0,n=0;for(let i=0;i<a.length;i+=4){const l=a[i]+a[i+1]+a[i+2];if(l>6){v+=l;n++;}}return v/Math.max(1,n);});
  const tr=U.uTr3.value,back=lum(-1),front=lum(1);U.uTr3.value=0;const back0=lum(-1),front0=lum(1);U.uTr3.value=tr;T.look([x+20,y+2,z+5],[x,y,z]);
  return{ok:back>back0*1.08&&front<front0*1.05,back:[+back0.toFixed(1),+back.toFixed(1)],front:[+front0.toFixed(1),+front.toFixed(1)]};});

await check('snow whitens card crowns',()=>{const T=__t,[x,y,z]=T.ctr(T.lone);
  const sat=k=>{T.env(13,k);return T.crownOnly(()=>{T.look([x+12,y+9,z+6],[x,y,z]);const {a}=T.grab();let s=0,n=0;for(let i=0;i<a.length;i+=4){const mx=Math.max(a[i],a[i+1],a[i+2]);if(mx<12)continue;s+=(mx-Math.min(a[i],a[i+1],a[i+2]))/mx;n++;}return n?s/n:0;});};
  const c=sat('clear'),s=sat('snow');T.env(13,'clear');T.look([x+20,y+2,z+5],[x,y,z]);return{ok:s<c*.75,clear:+c.toFixed(2),snow:+s.toFixed(2)};});

// a spruce in snow: white on top of the boughs, green needles still showing between and under them (it was one flat cream).
// 2026-12-05, green under the boughs snow/clear: v93-all .06, branch snowtrees .66; brightness from above: 3.19 and 2.37
await check('snowy spruce keeps its needles: green under the boughs, white on top',()=>{const T=__t,W=T.world,t=W.treeData.find(t=>t.k===6&&t[2]>9&&!W.treeData.some(q=>q!==t&&Math.hypot(q[0]-t[0],q[1]-t[1])<10));
  if(!t)return{ok:false,err:'no lone spruce'};const [x,y,z]=T.ctr(t),gy=T.GY(t[0],t[1]);
  const px=(k,from)=>{T.env(13,k);return T.crownOnly(()=>{T.look(from,[x,from[1]>y?y:gy+4,z]);const {a}=T.grab();let g=0,l=0,n=0;
    for(let i=0;i<a.length;i+=4){if(a[i]+a[i+1]+a[i+2]<=6)continue;n++;l+=.3*a[i]+.59*a[i+1]+.11*a[i+2];if(a[i+1]-Math.max(a[i],a[i+2])>4)g++;}return{green:+(g/Math.max(1,n)).toFixed(2),luma:+(l/Math.max(1,n)).toFixed(1)};});};
  const below=[x+6,gy+2,z+3],above=[x+10,y+14,z+5],bc=px('clear',below),bs=px('snow',below),ac=px('clear',above),as=px('snow',above);
  T.env(13,'clear');T.look([x+20,y+2,z+5],[x,y,z]);return{ok:bs.green>bc.green*.35&&as.luma>ac.luma*1.6,below:{clear:bc,snow:bs},above:{clear:ac,snow:as}};});
await check('a falling tree takes its cards along',()=>{const T=__t,S=T.t3;let q=null;
  for(const l of T.props.values()){for(const p of l)if(p.tree&&p.snap&&!p.down&&p.tree.cr){q=p;break;}if(q)break;}
  if(!q)return{ok:false,err:'no snappable tree'};const [x,y,z]=T.ctr(q.tree);T.look([x+15,y,z+15],[x,y,z]);
  const car=T.player.car;car.x=q.x;car.z=q.z-2;car.h=0;car.speed=12;T.snapTree(q,car);car.speed=0;for(let k=0;k<40;k++)T.updateFalling(1/60);T.gfxRender();
  const a=q.tree.cr[0].instanceMatrix.array,o=q.tree.cr[1]*16,key=a.slice(o,o+16).join(),moved=Math.hypot(a[o+12]-x,a[o+13]-y,a[o+14]-z);
  let found=false;for(const M of S.m){const b=M.instanceMatrix.array;for(let i=0;i<M.count;i++)if(b.slice(i*16,i*16+16).join()===key)found=true;}
  return{ok:moved>1&&found,moved:+moved.toFixed(2),found};});

await check('quality levels: shorter range and fewer cards at 3-4, none at 5',()=>{const T=__t,S=T.t3,[x,y,z]=T.ctr(T.lone),r=[];
  for(const L of[0,3,4,5]){T.perfLevel(L);T.look([x+20,y+2,z+5],[x,y,z]);r.push({L,R:T.T3.R[L],cards:S.m.reduce((a,M)=>a+M.count,0),range:S.m[0].geometry.drawRange.count/6,uF:S.U.uF3.value.toArray()});}
  T.perfLevel(0);T.look([x+20,y+2,z+5],[x,y,z]);
  return{ok:r[0].cards>=r[1].cards&&r[1].cards>=r[2].cards&&r[3].cards===0&&r[1].range<r[0].range&&r[3].uF[1]<0,levels:r};});

// with trees4 the far crown chunks are not drawn at all (impostors are), so only the drawn ones count
await check('GTAO normal pass: cards and crowns hidden, put back after',()=>{const T=__t,c=[],was=T.t3.ao.filter(M=>M.visible);T.aoVis(c);const hid=was.filter(M=>!M.visible).length,inCache=T.t3.ao.filter(M=>c.includes(M)).length;
  for(const o of c)o.visible=true;return{ok:inCache>(T.t4?3:50)&&hid===was.length&&inCache===was.length&&was.every(M=>M.visible),hidden:inCache};});

await check('cost: cards against blobs only, same view, interleaved',()=>{const T=__t,S=T.t3,R0=T.T3.R[0],[x,y,z]=T.ctr(T.lone),gl=T.renderer.getContext(),px=new Uint8Array(4),A=[],B=[];
  // a leafy view: the park
  const L=T.world.labels.find(l=>/Raseinių parkas/.test(l.text)),gy=T.GY(L.x,L.z);T.look([L.x,gy+2.2,L.z],[L.x,gy+4,L.z+30]);
  for(let r=0;r<10;r++)for(const [k,arr] of[[R0,A],[0,B]]){T.T3.R[0]=k;S.dirty=true;T.gfxRender();T.gfxRender();for(let i=0;i<6;i++){const t=performance.now();T.gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);arr.push(performance.now()-t);}}
  T.T3.R[0]=R0;S.dirty=true;T.gfxRender();const med=a=>a.sort((p,q)=>p-q)[a.length>>1];const d=med(A)-med(B);
  return{ok:d<2,cardsMs:+med(A).toFixed(2),blobsMs:+med(B).toFixed(2),addedMs:+d.toFixed(2),cards:S.m.reduce((a,M)=>a+M.count,0)};});

await check('seam for other steps: a leaf-card hedge (box cloud, no fade) draws, shares one material per look',()=>{const T=__t,TH=T.THREE,[x,y,z]=T.ctr(T.lone),gy=T.GY(x+30,z+30);
  const {mat,depth}=T.t3Mat('leaf',false),M=new TH.InstancedMesh(T.t3Cloud({box:4},120),mat,1);M.customDepthMaterial=depth;M.instanceColor=new TH.InstancedBufferAttribute(new Float32Array([.2,.35,.12]),3);
  M.setMatrixAt(0,new TH.Matrix4().compose(new TH.Vector3(x+30,gy+.6,z+30),new TH.Quaternion(),new TH.Vector3(1,1.2,.9)));M.castShadow=true;T.scene.add(M);
  T.look([x+30,gy+2,z+36],[x+30,gy+.6,z+30]);const n=(()=>{const keep=T.t3.ao;T.t3.ao=[M];try{return T.crownOnly(()=>{const {a}=T.grab();let n=0;for(let i=0;i<a.length;i+=4)if(a[i+1]>8)n++;return n;});}finally{T.t3.ao=keep;}})();
  T.scene.remove(M);T.look([x+20,y+2,z+5],[x,y,z]);return{ok:n>20000&&T.t3Mat('leaf',false).mat===mat&&T.t3Mat('leaf',true).mat!==mat,pixels:n};});
// the chase camera inside a hedge, a thuja, a shrub or a low crown (10 spots): leaves within 1.5 m of the camera and near the line to
// the player thin out. A magenta ball stands in for the player; vis: its pixels with foliage drawn over its pixels without (same
// shadows); all: share of the frame that foliage covers
{const spots=await p.evaluate(()=>{const T=__t,B=T.bs,G=T.GY,W=T.world,out=[],by={};
  for(const l of B.grid.values())for(const q of l)if(Math.hypot(q.x,q.z)<1500)(by[q.k]||(by[q.k]=[])).push([q.m[12],q.m[13],q.m[14]]);
  by.crown=W.treeData.filter(t=>Math.hypot(t[0],t[1])<1500).map(t=>T.ctr(t)).filter(c=>c[1]-G(c[0],c[2])<4.2&&c[1]-G(c[0],c[2])>2);
  // the player 2.3 m in front of the foliage facing away from it, so the chase camera (4.6 m behind him, 2.2 m up) is on its far side
  // (a crown's line passes 0.9 m beside the centre: its trunk is not foliage)
  const spot=(c,k)=>{for(let a=0;a<8;a++){const h=a*Math.PI/4,dx=Math.sin(h),dz=Math.cos(h),o=k==='crown'?.9:0,pl=[c[0]+dx*2.3+dz*o,c[2]+dz*2.3-dx*o],cm=[c[0]-dx*2.3+dz*o,c[2]-dz*2.3-dx*o];
    if([0,.25,.5,.75,1].some(t=>W.inBuilding(cm[0]+(pl[0]-cm[0])*t,cm[1]+(pl[1]-cm[1])*t)))continue;return{k,cam:[cm[0],G(cm[0],cm[1])+2.2,cm[1]],pl};}return null;};
  for(const [k,n] of [['clipped',2],['loose',2],['thuja',2],['upright',1],['crown',3]]){const a=(by[k]||[]).sort((p,q)=>Math.hypot(p[0],p[2])-Math.hypot(q[0],q[2]));
    for(let i=0,got=0;i<a.length&&got<n;i+=Math.max(1,Math.floor(a.length/(n*4)))){const s=spot(a[i],k);if(s){out.push(s);got++;}}}
  const ball=new T.THREE.Mesh(new T.THREE.SphereGeometry(.35,16,12),new T.THREE.MeshBasicMaterial({color:0xff00ff,fog:false}));ball.frustumCulled=false;T.ball=ball;
  return out;});
  const res=[];if(shots)await p.evaluate(()=>document.querySelectorAll('#help,#hud,.hud,#mini,#toast,#prompt').forEach(e=>e.style.visibility='hidden'));
  for(const [i,s] of spots.entries()){res.push(await p.evaluate(s=>{const T=__t,P=T.player,G=T.GY;P.x=s.pl[0];P.z=s.pl[1];
    const hide=[...T.t3.ao,...T.bs.ao],tgt=[s.pl[0],G(s.pl[0],s.pl[1])+1.1,s.pl[1]];T.ball.position.set(...tgt);T.scene.add(T.ball);T.look(s.cam,tgt);
    const SM=T.renderer.shadowMap,gl=T.renderer.getContext(),rd=()=>{T.renderer.render(T.scene,T.camera);const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;};
    const mag=a=>{let n=0;for(let j=0;j<a.length;j+=4)if(a[j]>200&&a[j+1]<60&&a[j+2]>200)n++;return n;};
    const a=rd(),vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);SM.autoUpdate=false;const b=rd();SM.autoUpdate=true;hide.forEach((o,k)=>o.visible=vis[k]);
    let n=0;for(let j=0;j<a.length;j+=4)n+=Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>40;
    const nb=mag(b);T.scene.remove(T.ball);T.gfxRender();return{k:s.k,ball:nb,vis:nb?+(mag(a)/nb).toFixed(2):null,all:+(n/(a.length/4)).toFixed(3)};},s));
    if(shots)await p.screenshot({path:`${shots}/camleaves_${i}_${s.k}.jpg`,quality:80});}
  const seen=res.filter(r=>r.ball>3000),ok=res.length===10&&seen.length>=6&&seen.every(r=>r.vis>=.8&&r.all<.6);
  console.log(ok?'PASS':'FAIL','camera inside foliage: leaves near the camera and the line to the player thin out',JSON.stringify(res));if(!ok)fails++;}
console.log((errs.length?'FAIL':'PASS')+' no console errors',JSON.stringify(errs.slice(0,4)));if(errs.length)fails++;
await b.close();
console.log(fails?'FAILED '+fails:'PASS');process.exit(fails?1:0);
