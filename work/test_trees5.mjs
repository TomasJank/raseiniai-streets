// trees5: node test_trees5.mjs page.html   (Metal; exits 1 on a failed check; writes _trees5.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get TREES5(){return TREES5},t2Shape,
 step(n){let vt=performance.now();for(let i=0;i<n;i++){vt+=1000/60;frame(vt);}},
 chase(h){const P=player;camH=h;desiredCam(camPos);camera.position.copy(camPos);camera.fov=60;camera.updateProjectionMatrix();camera.lookAt(P.x+Math.sin(h)*2,GY(P.x,P.z)+1.3,P.z+Math.cos(h)*2);camera.updateMatrixWorld();},
 foot(){if(player.mode==='car')enterExit();},get world(){return world},get player(){return player},get camera(){return camera},get scene(){return scene},get renderer(){return renderer},get sun(){return sun},
 get t3(){return t3},get t4(){return t4},get t5(){return t5},get T3(){return T3},get T5(){return T5},get TREES(){return TREES},get props(){return props},get falling(){return falling},THREE,
 GY(x,z){return GY(x,z);},snapTree,perfLevel,updateFalling(dt){updateFalling(dt);},gfxRender(){gfxRender();},aoVis(c){perfAOVis.call({_visibilityCache:c});},
 env(t,k){tod=t;weather.kind=k;weather.amt=weather.want=k==='clear'?0:1;if(typeof W2!=='undefined')W2.cover=k==='snow'?1:0;for(let i=0;i<60;i++)updateEnv(.05);tod=t;updateEnv(.0001);},
 look(from,to){camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();sun.position.set(to[0]+105,to[1]+85,to[2]+65);sun.target.position.set(...to);sun.target.updateMatrixWorld();perfT=0;perfTick(.016);gfxRender();}};`;
fs.writeFileSync(dir+'_trees5.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files']});
let fails=0;
try{
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.addInitScript(()=>{window.__GFX={auto:false};});
await p.goto('file://'+dir+'_trees5.html',{timeout:300000,waitUntil:'commit'});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden&&__t.t5,null,{timeout:300000});
await p.waitForTimeout(2500);
await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const T=__t;for(const c of T.world.cars)if(c.g&&c!==T.player.car)c.g.visible=false;T.scene.traverse(o=>{if(o.isSkinnedMesh)o.visible=false;});T.env(13,'clear');T.perfLevel(0);});
await p.waitForTimeout(300);
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(r&&r.ok?'PASS':'FAIL',name,JSON.stringify(r));if(!r||!r.ok)fails++;return r;};
// in the page: crown centre, one tree drawn alone on black (its models, its impostor), coverage x d^2 and luminance
await p.evaluate(()=>{const T=__t;
  T.ctr=t=>{const a=t.cr[0].instanceMatrix.array,o=t.cr[1]*16;return[a[o+12],a[o+13],a[o+14]];};
  T.models=()=>T.t5.ms.flatMap(q=>[q.L,q.B]);
  T.solo=i=>{const M=T.t5.M,L=[M.instanceMatrix,M.instanceColor,...Object.values(M.geometry.attributes).filter(a=>a.isInstancedBufferAttribute)],keep=L.map(a=>a.array.slice(0,a.itemSize)),c=M.count;
    for(const a of L){a.array.set(a.array.slice(i*a.itemSize,(i+1)*a.itemSize),0);a.needsUpdate=true;}M.count=1;return()=>{L.forEach((a,k)=>{a.array.set(keep[k],0);a.needsUpdate=true;});M.count=c;};};
  T.lone=k=>T.world.treeData.find(t=>t.k===k&&t.t5&&t[2]>10&&t[3]>2&&Math.hypot(t[0],t[1])<1500&&!T.world.treeData.some(q=>q!==t&&Math.hypot(q[0]-t[0],q[1]-t[1])<25)&&!T.falling.some(f=>f.p.tree===t));
  T.alone=(t,fn)=>{const S=T.t5,M=S.M,g=S.g5,back=T.solo(T.t4.idx.get(t));
    S.g5=new Map([[Math.floor(t[0]/16)+','+Math.floor(t[1]/16),[t]]]);S.dirty=true;
    const vis=[];T.scene.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine)vis.push([o,o.visible]);});const bg=T.scene.background;T.scene.background=new T.THREE.Color(0,0,0);
    const grab=()=>{T.gfxRender();for(const [o] of vis)o.visible=o===M||T.models().includes(o)&&o.count>0;T.renderer.render(T.scene,T.camera);const gl=T.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
      let n=0,l=0;for(let j=0;j<a.length;j+=4)if(a[j]+a[j+1]+a[j+2]>6){n++;l+=.3*a[j]+.59*a[j+1]+.11*a[j+2];}for(const [o,v] of vis)o.visible=v;return{n,l:n?l/n:0};};
    try{return fn(grab);}finally{back();S.g5=g;S.dirty=true;T.scene.background=bg;for(const [o,v] of vis)o.visible=v;}};});

await check('every model-kind tree within range is drawn as its model with its crown matrix, none past range plus margin; only willow, spruce and thuja keep cards',()=>{
  const T=__t,W=T.world,S=T.t5,R=S.uF5.value.y,c=T.ctr(T.lone(0));T.look([c[0]+20,c[1]+2,c[2]+5],c);const cp=T.camera.position;
  const have=new Set();let far=0;for(const q of S.ms){const a=q.L.instanceMatrix.array;for(let i=0;i<q.L.count;i++){have.add(a.slice(i*16,i*16+16).join());if(Math.hypot(a[i*16+12]-cp.x,a[i*16+13]-cp.y,a[i*16+14]-cp.z)>R+T.T3.move+2.01)far++;}}
  let inR=0,missing=0,wrongModel=0;for(const t of W.treeData){if(!t.t5)continue;const q=T.ctr(t);if(Math.hypot(q[0]-cp.x,q[1]-cp.y,q[2]-cp.z)>R)continue;inR++;
    const a=t.cr[0].instanceMatrix.array,k=a.slice(t.cr[1]*16,t.cr[1]*16+16).join();if(!have.has(k))missing++;
    const m=S.ms[t.t5[0]].L,b=m.instanceMatrix.array;let f=false;for(let i=0;i<m.count&&!f;i++)f=b.slice(i*16,i*16+16).join()===k;if(!f)wrongModel++;}
  // cards: none for a model kind
  const cardKinds=new Set();for(const l of T.t3.grid.values())for(const t of l)cardKinds.add(t.k);
  return{ok:inR>0&&!missing&&!wrongModel&&!far&&[...cardKinds].every(k=>k===4||k===6||k===7)&&S.M.visible&&!T.t4.M.visible,inRange:inR,missing,wrongModel,far,models:S.ms.map(q=>q.L.count),cardKinds:[...cardKinds]};});

await check('no models far away or high above',()=>{const T=__t,S=T.t5,c=T.ctr(T.lone(0));T.look([c[0]+300,c[1]+200,c[2]],c);const n=S.ms.reduce((a,q)=>a+q.L.count,0),vis=T.models().some(m=>m.visible);
  T.look([c[0]+20,c[1]+2,c[2]+5],c);return{ok:n===0&&!vis,models:n};});

for(const [k,name] of [[0,'lime/oak'],[1,'birch'],[3,'alder']])
await check(`hand-over without a pop, ${name}: models to impostor, coverage and brightness change by little per 2 m across the band, impostor close to the model`,k=>{const T=__t,t=T.lone(k),c=T.ctr(t),R=T.t5.uF5.value.y;
  const r=T.alone(t,grab=>{const r=[];for(let d=R-20;d<=R+10;d+=2){T.look([c[0]-d,c[1]-4,c[2]],c);const g=grab();r.push([d,g.n*d*d/1e6,g.l]);}return r;});
  let cov=0,lum=0;for(let i=1;i<r.length;i++){cov=Math.max(cov,Math.abs(r[i][1]/r[i-1][1]-1));lum=Math.max(lum,Math.abs(r[i][2]/r[i-1][2]-1));}
  const n=r[0],f=r[r.length-1];return{ok:cov<.15&&lum<.15&&Math.abs(f[1]/n[1]-1)<.2&&Math.abs(f[2]/n[2]-1)<.15,worstCov:+cov.toFixed(3),worstLum:+lum.toFixed(3),near:[+n[1].toFixed(1),+n[2].toFixed(1)],far:[+f[1].toFixed(1),+f[2].toFixed(1)],
    r:r.map(x=>x.map(v=>+v.toFixed(1)))};},k);

// crowns as full as the cards they replace: leaf pixels of one lone crown (the least lifted of its kind) from four sides at 25 m,
// cards against the model's twig cards (branches not counted), from the model's lowest leaf row up: below it is the low crown a
// lift for a clear trunk drops by design
await check('crowns as full as the old cards: twig-card coverage of a lone crown is 80% or more of its trees3 cards (lime, birch, apple, alder)',()=>{
  const T=__t,W=T.world,S=T.t5,gl=T.renderer.getContext(),out={};
  const shot=keep=>{const vis=[];T.scene.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine){vis.push([o,o.visible]);o.visible=keep.includes(o)&&o.count>0;}});const bg=T.scene.background;T.scene.background=new T.THREE.Color(0,0,0);
    T.renderer.render(T.scene,T.camera);const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);const m=new Uint8Array(w*h);for(let i=0;i<w*h;i++)m[i]=a[i*4]+a[i*4+1]+a[i*4+2]>6;
    T.scene.background=bg;for(const [o,v] of vis)o.visible=v;return{m,w};};
  for(const [k,name] of [[0,'lime'],[1,'birch'],[2,'apple'],[3,'alder']]){const t=W.treeData.filter(t=>t.k===k&&t.t5&&t[2]>(k===2?3:8)&&Math.hypot(t[0],t[1])<1500&&!W.treeData.some(q=>q!==t&&Math.hypot(q[0]-t[0],q[1]-t[1])<25)).sort((p,q)=>Math.abs(q.t5[4])-Math.abs(p.t5[4]))[0];
    const c=T.ctr(t),cell=new Map([[Math.floor(t[0]/16)+','+Math.floor(t[1]/16),[t]]]);let A=0,B=0;
    for(let a=0;a<4;a++){const h=a*Math.PI/2+.4;T.camera.position.set(c[0]+Math.sin(h)*25,c[1],c[2]+Math.cos(h)*25);T.camera.lookAt(...c);T.camera.updateMatrixWorld();
      T.T5.on[0]=0;T.gfxRender();const g3=T.t3.grid;T.t3.grid=cell;T.t3.dirty=true;T.gfxRender();const ca=shot(T.t3.m);T.t3.grid=g3;
      T.T5.on[0]=1;T.gfxRender();const g=S.g5;S.g5=cell;S.dirty=true;T.gfxRender();const mb=shot(S.ms.map(q=>q.L));S.g5=g;S.dirty=true;
      let y0=0;while(y0*mb.w<mb.m.length&&!mb.m.subarray(y0*mb.w,(y0+1)*mb.w).some(v=>v))y0++;for(let i=y0*mb.w;i<mb.m.length;i++){A+=ca.m[i];B+=mb.m[i];}}
    out[name]=+(B/A).toFixed(2);out[name+"Squash"]=+Math.abs(t.t5[4]).toFixed(2);}
  T.T5.on[0]=1;T.t3.dirty=true;T.gfxRender();return{ok:['lime','birch','apple','alder'].every(n=>out[n]>=.8),...out};});

// the user's "trees change shape as I get close": a model (twig cards and branches) and the impostor that replaces it, alone on
// black from eye level at the middle of the hand-over band (85 m since the hand-over moved to 90 m; 55 m before), four directions,
// from the lowest leaf up (below it trees2's cylinder is the trunk); intersection over union of their masks. trees3's cards against
// trees4's impostor score .89; this pair scored .81 when its hand-over was at 45 m with full twig wind, .83-.85 at 55 m, .86 at
// 85 m (run to run the wind moves it by about .01)
const overlap=()=>{const T=__t,W=T.world,S=T.t5,gl=T.renderer.getContext(),M=S.M,A=M.geometry.attributes.aSl.array,out={},all=[];
  const vis=[];T.scene.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine)vis.push([o,o.visible]);});const bg=T.scene.background;T.scene.background=new T.THREE.Color(0,0,0);
  const mask=keep=>{for(const [o] of vis)o.visible=keep.includes(o);T.renderer.render(T.scene,T.camera);const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
    const m=new Uint8Array(w*h);for(let j=0;j<w*h;j++)m[j]=a[j*4]+a[j*4+1]+a[j*4+2]>6;return m;};
  const u=S.uF5.value.clone(),g=S.g5;
  for(const [k,n] of [[0,'lime'],[1,'birch'],[3,'alder'],[2,'apple'],[5,'pine']]){const t=W.treeData.find(t=>t.k===k&&t.t5&&t[2]>(k===2?4:10)&&Math.hypot(t[0],t[1])<1500&&!W.treeData.some(q=>q!==t&&Math.hypot(q[0]-t[0],q[1]-t[1])<30));
    const c=T.ctr(t),dy=c[1]-T.GY(t[0],t[1])-1.7,i=T.t4.idx.get(t);S.g5=new Map([[Math.floor(t[0]/16)+','+Math.floor(t[1]/16),[t]]]);S.dirty=true;T.camera.position.set(c[0]+5,c[1],c[2]);T.gfxRender();
    const back=T.solo(i);let s=0;
    for(let az=0;az<4;az++){const h=az*1.57+.3,d=(u.x+u.y)/2,el=-Math.atan2(dy,d),D=Math.hypot(d,dy);T.camera.position.set(c[0]+Math.sin(h)*Math.cos(el)*D,c[1]+Math.sin(el)*D,c[2]+Math.cos(h)*Math.cos(el)*D);T.camera.lookAt(...c);T.camera.updateMatrixWorld();
      S.uF5.value.set(1e4,1e4+1);const lf=mask(S.ms.map(q=>q.L)),a=mask(S.ms.flatMap(q=>[q.L,q.B]));S.uF5.value.set(-2,-1);const b=mask([M]),w=gl.drawingBufferWidth;
      let y0=0;while(y0*w<lf.length&&!lf.subarray(y0*w,(y0+1)*w).some(v=>v))y0++;a.fill(0,0,y0*w);b.fill(0,0,y0*w);
      let I=0,U=0;for(let j=0;j<a.length;j++){I+=a[j]&b[j];U+=a[j]|b[j];}s+=I/U;}
    back();out[n]=+(s/4).toFixed(3);all.push(s/4);}
  S.uF5.value.copy(u);S.g5=g;S.dirty=true;T.scene.background=bg;for(const [o,v] of vis)o.visible=v;
  const mean=all.reduce((a,b)=>a+b,0)/all.length;return{ok:mean>=.83&&all.every(v=>v>=.79),mean:+mean.toFixed(3),px:[gl.drawingBufferWidth,gl.drawingBufferHeight],...out};};
await check('same tree near and far: model and impostor silhouettes overlap (IoU) at the hand-over, 720p',overlap);
await p.setViewportSize({width:2560,height:1440});await p.waitForTimeout(500);await p.evaluate(()=>__t.perfLevel(0));
await check('same tree near and far: model and impostor silhouettes overlap (IoU) at the hand-over, 1440p',overlap);
await p.setViewportSize({width:1280,height:720});await p.waitForTimeout(500);await p.evaluate(()=>__t.perfLevel(0));

// see-through: sky inside the crown's convex outline (from its lowest leaf up: below, trees2's cylinder is the trunk) and the
// small gaps between twigs (background a 2 px closing fills; reported, the blend keeps .7-.85 of them), model (twig cards and
// branches) against its impostor, same views
// as the overlap check; and an orbit at 70 m, where the impostor is drawn, in 1 degree steps
await p.evaluate(()=>{const T=__t;
  T.hull=({m,w,h,c})=>{const P=[];for(let y=0;y<h;y++){let a=-1,b=-1;for(let x=0;x<w;x++)if(m[y*w+x]){if(a<0)a=x;b=x;}if(a>=0)P.push([a,y],[b+1,y],[a,y+1],[b+1,y+1]);}
    P.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),L=[],U=[];
    for(const p of P){while(L.length>=2&&cr(L[L.length-2],L[L.length-1],p)<=0)L.pop();L.push(p);}for(let i=P.length-1;i>=0;i--){const p=P[i];while(U.length>=2&&cr(U[U.length-2],U[U.length-1],p)<=0)U.pop();U.push(p);}
    const H=L.slice(0,-1).concat(U.slice(0,-1)),cv=new OffscreenCanvas(w,h),x=cv.getContext('2d');x.beginPath();H.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill();
    const d=x.getImageData(0,0,w,h).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>127)n++;return 1-c/Math.max(n,1);};
  T.gaps=({m,w,h})=>{const r=2,mx=(src,f)=>{const t=new Uint8Array(w*h),o=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=f?0:1;for(let k=-r;k<=r;k++){const q=src[y*w+Math.min(w-1,Math.max(0,x+k))];v=f?Math.max(v,q):Math.min(v,q);}t[y*w+x]=v;}
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=f?0:1;for(let k=-r;k<=r;k++){const q=t[Math.min(h-1,Math.max(0,y+k))*w+x];v=f?Math.max(v,q):Math.min(v,q);}o[y*w+x]=v;}return o;};
    const c=mx(mx(m,1),0);let a=0,g=0;for(let i=0;i<m.length;i++)if(c[i]){a++;if(!m[i])g++;}return g/Math.max(a,1);};
  // one tree's model and impostor alone on black; fn(put, shot, S, M) with put(distance, azimuth) placing the eye-level camera
  T.pair=(k,fn)=>{const W=T.world,S=T.t5,M=S.M,A=M.geometry.attributes.aSl.array,B=M.geometry.attributes.aBk5,gl=T.renderer.getContext();
    const t=W.treeData.find(t=>t.k===k&&t.t5&&t[2]>(k===2?4:10)&&Math.hypot(t[0],t[1])<1500&&!W.treeData.some(q=>q!==t&&Math.hypot(q[0]-t[0],q[1]-t[1])<30)),c=T.ctr(t),dy=c[1]-T.GY(t[0],t[1])-1.7,i=T.t4.idx.get(t);
    const vis=[];T.scene.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine)vis.push([o,o.visible]);});const bg=T.scene.background;T.scene.background=new T.THREE.Color(0,0,0);
    const u=S.uF5.value.clone(),g=S.g5;
    S.g5=new Map([[Math.floor(t[0]/16)+','+Math.floor(t[1]/16),[t]]]);S.dirty=true;T.camera.position.set(c[0]+5,c[1],c[2]);T.gfxRender();
    const back=T.solo(i);
    const put=(d,h)=>{const el=-Math.atan2(dy,d),D=Math.hypot(d,dy);T.camera.position.set(c[0]+Math.sin(h)*Math.cos(el)*D,c[1]+Math.sin(el)*D,c[2]+Math.cos(h)*Math.cos(el)*D);T.camera.lookAt(...c);T.camera.updateMatrixWorld();T.t3.U.uCam3.value.copy(T.camera.position);};
    const shot=keep=>{for(const [o] of vis)o.visible=keep.includes(o);T.renderer.render(T.scene,T.camera);const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
      const m=new Uint8Array(w*h);let n=0,l=0;for(let j=0;j<w*h;j++)if(a[j*4]+a[j*4+1]+a[j*4+2]>6){m[j]=1;n++;l+=.3*a[j*4]+.59*a[j*4+1]+.11*a[j*4+2];}return{m,w,h,c:n,l:n?l/n:0};};
    try{return fn(put,shot,S,M);}finally{back();
      S.uF5.value.copy(u);S.g5=g;S.dirty=true;T.scene.background=bg;for(const [o,v] of vis)o.visible=v;}};});

await check('far as open as near: sky inside the crown outline, impostor within 20% of the model, at the hand-over (twig gaps kept: info)',()=>{
  const T=__t,out={};let ok=true;
  for(const [k,n] of [[0,'lime'],[1,'birch'],[3,'alder'],[2,'apple'],[5,'pine']])out[n]=T.pair(k,(put,shot,S,M)=>{let sm=0,si=0,gm=0,gi=0;const d=(S.uF5.value.x+S.uF5.value.y)/2;
    for(let az=0;az<4;az++){put(d,az*1.57+.3);S.uF5.value.set(1e4,1e4+1);const lf=shot(S.ms.map(q=>q.L)),a=shot(S.ms.flatMap(q=>[q.L,q.B]));S.uF5.value.set(-2,-1);const b=shot([M]);
      let y0=0;while(y0<lf.h&&!lf.m.subarray(y0*lf.w,(y0+1)*lf.w).some(v=>v))y0++;for(const q of[a,b]){q.m.fill(0,0,y0*q.w);q.c=q.m.reduce((s,v)=>s+v,0);}
      sm+=T.hull(a)/4;si+=T.hull(b)/4;gm+=T.gaps(a)/4;gi+=T.gaps(b)/4;}
    const r={sky:[+sm.toFixed(3),+si.toFixed(3)],gaps:[+gm.toFixed(3),+gi.toFixed(3)]};r.gapsKept=+(gi/gm).toFixed(2);ok=ok&&Math.abs(si/sm-1)<=.2;return r;});
  return{ok,...out};});

await check('no jump while circling a tree 10 m past the hand-over: coverage and brightness change by less than the hand-over sweep allows (.15) per 1 degree',()=>{
  const T=__t,out={};let worst=0;
  for(const [k,n] of [[0,'lime'],[1,'birch'],[3,'alder'],[2,'apple'],[5,'pine']])out[n]=T.pair(k,(put,shot,S,M)=>{let w=[0,0],prev=null;
    let empty=0;const d=S.uF5.value.y+10;for(let s=0;s<=60;s++){put(d,.3+s*Math.PI/180);const b=shot([M]);if(!b.c){empty++;continue;}if(prev)w=[Math.max(w[0],Math.abs(b.c/prev.c-1)),Math.max(w[1],Math.abs(b.l/prev.l-1))];prev=b;}
    worst=Math.max(worst,...w,empty);return[...w.map(v=>+v.toFixed(3)),empty];});
  return{ok:worst<.15,worst:+worst.toFixed(3),...out};});

await check('clear trunks: the lowest limb of every model tree is 2.2 m (apple 1.6 m) or more above its own ground, none below it',()=>{
  const T=__t,MD=T.TREES5.models;let n=0,low=0,under=0,out=0,min=1e9;
  for(const t of T.world.treeData){if(!t.t5)continue;n++;const a=t.cr[0].instanceMatrix.array,o=t.cr[1]*16,cy=Math.hypot(a[o+4],a[o+5],a[o+6]),m=MD[t.t5[0]],s=t.t5[4];
    if(s<0){out++;continue;}const h=a[o+13]+(1+(m.ys-1)*s)*cy-T.GY(t[0],t[1]);min=Math.min(min,h);if(h<(t.k===2?1.6:2.2)-.02)low++;if(h<0)under++;}
  return{ok:n>0&&!low&&!under,trees:n,underLimit:low,belowGround:under,limbsLeftOut:out,lowestLimb:+min.toFixed(2)};});

await check('trees2 trunk cylinders: flagged for model kinds only, shrunk inside the band, whole past it and at other levels; model trunks as wide as them',()=>{const T=__t,S=T.t5,W=T.world;let bad=0;
  for(const t of W.treeData){const [K,i]=t.tk,a=K.geometry.attributes.aE5;if(!a||(a.array[i]===1)!==!!t.t5)bad++;}
  const R=T.T5.R[0],u=S.uF5.value.toArray();T.perfLevel(3);T.gfxRender();const u1=S.uF5.value.toArray();T.perfLevel(0);T.gfxRender();
  // a model's trunk base radius (crown radius x the model's unit radius x the widening) against the cylinder's (trees2's w)
  let n=0,off=0;for(const t of W.treeData){if(!t.t5)continue;n++;const m=T.TREES5.models[t.t5[0]],a=t.cr[0].instanceMatrix.array,o=t.cr[1]*16,r=Math.hypot(a[o],a[o+1],a[o+2]),w=(.12+t[2]*.012)*(t.k===1?.7:1);
    if(Math.abs(r*m.rb*t.t5[3]/w-1)>.05)off++;}
  return{ok:!bad&&u[0]===R-T.T3.band&&u[1]===R&&u1[1]<0&&off/n<.05,bad,uF5:u,level3:u1,trunkRadiusOff:+(off/n).toFixed(3)};});

await check('models cast leaf-shaped shadows',()=>{const T=__t,t=T.lone(0),[x,y,z]=T.ctr(t),gy=T.GY(x,z);
  const shot=()=>{T.look([x+.01,gy+30,z],[x,gy,z]);T.sun.position.set(x+2,gy+120,z+1);T.renderer.render(T.scene,T.camera);const gl=T.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;};
  const M=T.models(),blob=T.TREES.map(e=>e.L).filter(Boolean),hide=v=>{for(const m of[...M,...blob])m.material.colorWrite=m.material.depthWrite=v;};
  const cast=v=>{for(const m of M)m.castShadow=v;};
  hide(false);const a=shot();cast(false);const r=shot();cast(true);hide(true);const gl=T.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  let dark=0,lit=0,n=0;for(let j=h/2-60;j<h/2+60;j++)for(let i=w/2-60;i<w/2+60;i++){const k=(j*w+i)*4,l=a[k]+a[k+1]+a[k+2];n++;if(l<.75*(r[k]+r[k+1]+r[k+2]))dark++;else lit++;}
  T.look([x+20,y+2,z+5],[x,y,z]);return{ok:dark>n*.15&&lit>n*.05,shadowed:+(dark/n).toFixed(2),litThroughGaps:+(lit/n).toFixed(2)};});

await check('snow whitens the models, night darkens them',()=>{const T=__t,t=T.lone(0),c=T.ctr(t),res={};
  for(const [k,tod,w] of [['day',13,'clear'],['snow',12,'snow'],['night',23,'clear']]){T.env(tod,w);res[k]=T.alone(t,grab=>{T.look([c[0]-14,c[1]+3,c[2]],c);const g=grab();return +g.l.toFixed(1);});}
  T.env(13,'clear');return{ok:res.snow>res.day*1.15&&res.night<res.day*.5,...res};});

await check('wind turns the twigs (the leaves change between two times), shadows too',()=>{const T=__t,t=T.lone(0),c=T.ctr(t),U=T.t3.U;
  const sh=()=>T.alone(t,grab=>{T.look([c[0]-14,c[1],c[2]],c);return grab().n;});U.uWind3.value=1;const t0=U.uT.value,a=sh();U.uT.value+=.7;const b=sh();U.uT.value=t0;
  return{ok:a!==b,a,b};});

await check('a falling tree takes its model and its impostor along',()=>{const T=__t,S=T.t5;let q=null;
  for(const l of T.props.values()){for(const p of l)if(p.tree&&p.snap&&!p.down&&p.tree.t5){q=p;break;}if(q)break;}
  if(!q)return{ok:false,err:'no snappable model tree'};const t=q.tree,[x,y,z]=T.ctr(t);T.look([x+15,y,z+15],[x,y,z]);
  const car=T.player.car;car.x=q.x;car.z=q.z-2;car.h=0;car.speed=12;T.snapTree(q,car);car.speed=0;for(let k=0;k<40;k++)T.updateFalling(1/60);T.gfxRender();
  const a=t.cr[0].instanceMatrix.array,o=t.cr[1]*16,key=a.slice(o,o+16).join(),moved=Math.hypot(a[o+12]-x,a[o+13]-y,a[o+14]-z);
  const m=S.ms[t.t5[0]].L,b=m.instanceMatrix.array;let found=false;for(let i=0;i<m.count;i++)if(b.slice(i*16,i*16+16).join()===key)found=true;
  const i=T.t4.idx.get(t),imp=S.M.instanceMatrix.array.slice(i*16,i*16+16).join()===key;
  return{ok:moved>1&&found&&imp,moved:+moved.toFixed(2),found,imp};});

await check('GTAO normal pass: models and their impostors hidden, put back after',()=>{const T=__t,c=[],M=[...T.models(),T.t5.M],was=M.filter(m=>m.visible);T.aoVis(c);
  const ok=was.length>2&&was.every(m=>c.includes(m)&&!m.visible);for(const o of c)o.visible=true;return{ok,hidden:was.length};});

// levels 1-2 keep the models to 20 m (to 45 m they left level 1 saving 9-14% of the GPU frame; work/v93/leaftrees2-2026-12-05/cost/)
await check('levels 1-2 keep the models to 20 m, 3-5 fall back to cards and trees4 impostors, level 0 back to models',()=>{const T=__t,S=T.t5,c=T.ctr(T.lone(0)),r={};
  for(const L of[1,2,3,5,0]){T.perfLevel(L);T.look([c[0]+12,c[1]+2,c[2]+5],c);r[L]={models:S.ms.reduce((a,q)=>a+(q.L.visible?q.L.count:0),0),cards:T.t3.m.reduce((a,M)=>a+M.count,0),t4:T.t4.M.visible,t5:S.M.visible,R:S.uF5.value.y};}
  const lo=L=>r[L].models>0&&r[L].t5&&!r[L].t4&&r[L].R===20,off=L=>!r[L].models&&r[L].t4&&!r[L].t5;
  return{ok:lo(1)&&lo(2)&&off(3)&&r[3].cards>0&&off(5)&&r[0].models>0&&!r[0].t4&&r[0].t5,...r};});

// water2 redraws its reflection every other frame, so a sample is two frames and the order runs off, on, on, off
await check('cost: models against trees3 cards and trees4 impostors, same views, off/on/on/off blocks of frame pairs (densest stand, a street)',()=>{
  const T=__t,W=T.world,TD=W.treeData,G=T.GY,gl=T.renderer.getContext(),px=new Uint8Array(4),out={};
  const near=(x,z,d)=>TD.filter(t=>Math.hypot(t[0]-x,t[1]-z)<d).length;let bc=null;for(let i=0;i<TD.length;i+=37){const t=TD[i];if(Math.hypot(t[0],t[1])>2500)continue;const n=near(t[0],t[1],40);if(!bc||n>bc.n)bc={n,x:t[0],z:t[1]};}
  const md=a=>{a.sort((x,y)=>x-y);return a[a.length>>1];};
  for(const [k,f,t] of [['forest',[bc.x,1.7,bc.z],[bc.x+30,4,bc.z+10]],['street',[456,1.7,-374],[453,4,-391]]]){T.look([f[0],G(f[0],f[2])+f[1],f[2]],[t[0],G(t[0],t[2])+t[1],t[2]]);const m={1:[],0:[]};
    for(let r=0;r<8;r++)for(const c of[0,1,1,0]){T.T5.on[0]=c;T.t5.dirty=true;T.gfxRender();T.gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
      for(let i=0;i<3;i++){const a=performance.now();T.gfxRender();T.gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);m[c].push((performance.now()-a)/2);}}
    T.T5.on[0]=1;T.t5.dirty=true;T.gfxRender();out[k]={models:+md(m[1]).toFixed(2),cards:+md(m[0]).toFixed(2),trees:T.t5.ms.reduce((a,q)=>a+q.L.count,0)};}
  return{ok:Object.values(out).every(o=>o.models-o.cards<2),...out};});

// the chase camera with the player standing under low crowns (QA's apple at -297.8,-420.9, the lowest-crowned lime and oak in
// town), 1.5 and 3 m from the trunk, walking away from it (just off the line, so the camera is beside the trunk in the crown)
// and across: a magenta body stands in for the player; what the limbs hide of it, the trunks' share taken out by drawing
// every tree's trunk alone
await check('chase camera under low trees: no limb in front of the player (apple, lime, oak; 1.5 and 3 m; three headings)',()=>{
  const T=__t,W=T.world,TD=W.treeData,MD=T.TREES5.models,S=T.t5,gl=T.renderer.getContext(),out={};let worst=0;T.foot();
  const free=t=>!TD.some(q=>q!==t&&Math.hypot(q[0]-t[0],q[1]-t[1])<4)&&!W.inBuilding(t[0]+2,t[1]),bottom=t=>t[2]-T.t2Shape(t.k,t[2],t[3]).slice(1).reduce((a,b)=>a+b,0);
  let apple=null;for(const t of TD)if(t.t5&&MD[t.t5[0]].id==='apple1'&&(!apple||Math.hypot(t[0]+297.8,t[1]+420.9)<Math.hypot(apple[0]+297.8,apple[1]+420.9)))apple=t;
  const pick=id=>{let b=null;for(const t of TD)if(t.t5&&MD[t.t5[0]].id.startsWith(id)&&t[2]>7&&Math.hypot(t[0],t[1])<900&&free(t)&&(!b||bottom(t)<bottom(b)))b=t;return b;};
  const B=S.ms.map(q=>q.B),cap=new T.THREE.Mesh(new T.THREE.CapsuleGeometry(.28,1.2,4,12),new T.THREE.MeshBasicMaterial({color:0xff00ff,fog:false}));cap.frustumCulled=false;
  for(const [name,t,b] of [['apple',apple,-2.51],['lime',pick('lime'),.7],['oak',pick('oak'),.7]])for(const d of [1.5,3])for(const [hn,ho] of [['awayL',Math.PI+.15],['awayR',Math.PI-.15],['side',Math.PI/2]]){
    const P=T.player,px=t[0]+Math.sin(b)*d,pz=t[1]+Math.cos(b)*d,h=Math.atan2(t[0]-px,t[1]-pz)+ho;P.x=px;P.z=pz;P.h=h;P.speed=0;T.step(6);T.chase(h);S.dirty=true;T.gfxRender();T.chase(h);T.gfxRender();
    cap.position.set(px,T.GY(px,pz)+.9,pz);T.scene.add(cap);const vis=[];T.scene.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine)vis.push([o,o.visible]);});
    const cnt=keep=>{for(const [o] of vis)o.visible=keep.includes(o);cap.visible=true;T.renderer.render(T.scene,T.camera);const w=gl.drawingBufferWidth,hh=gl.drawingBufferHeight,a=new Uint8Array(w*hh*4);gl.readPixels(0,0,w,hh,gl.RGBA,gl.UNSIGNED_BYTE,a);
      let n=0;for(let i=0;i<a.length;i+=4)if(a[i]>200&&a[i+1]<60&&a[i+2]>200)n++;return n;};
    const n0=cnt([]),n1=cnt(B);for(const q of S.ms){const a=q.s.array;for(let i=3;i<a.length;i+=4)a[i]=-Math.abs(a[i]);q.s.needsUpdate=true;}const n2=cnt(B);
    for(const [o,v] of vis)o.visible=v;T.scene.remove(cap);S.dirty=true;T.gfxRender();const lim=n0?(n2-n1)/n0:0;worst=Math.max(worst,lim);out[`${name} ${d} ${hn}`]=+lim.toFixed(3);}
  return{ok:worst<=.01,worst:+worst.toFixed(3),...out};});

await check('no console or shader errors',e=>({ok:!e.length,errs:e}),errs);
}finally{await b.close();fs.unlinkSync(dir+'_trees5.html');}
console.log(fails?`FAIL ${fails}`:'PASS');process.exit(fails?1:0);
