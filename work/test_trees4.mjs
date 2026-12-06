// trees4: node test_trees4.mjs page.html   (Metal; exits 1 on a failed check; writes _trees4.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get T5(){return typeof T5!=='undefined'?T5:null},get world(){return world},get player(){return player},get camera(){return camera},get scene(){return scene},get renderer(){return renderer},
 get t3(){return t3},get t4(){return t4},get bs(){return bs},get T3(){return T3},get T4(){return T4},get TREES(){return TREES},get falling(){return falling},get PERF(){return PERF},THREE,
 GY(x,z){return GY(x,z);},snapTree,perfLevel,updateFalling(dt){updateFalling(dt);},gfxRender(){gfxRender();},aoVis(c){perfAOVis.call({_visibilityCache:c});},
 env(t,k){tod=t;weather.kind=k;weather.amt=weather.want=k==='clear'?0:1;if(typeof W2!=='undefined')W2.cover=k==='snow'?1:0;for(let i=0;i<60;i++)updateEnv(.05);tod=t;updateEnv(.0001);},
 look(from,to){camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();sun.position.set(to[0]+105,to[1]+85,to[2]+65);sun.target.position.set(...to);sun.target.updateMatrixWorld();perfT=0;perfTick(.016);gfxRender();}};`;
fs.writeFileSync(dir+'_trees4.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files']});
let fails=0;
try{
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.addInitScript(()=>{window.__GFX={auto:false};});
await p.goto('file://'+dir+'_trees4.html',{timeout:300000,waitUntil:'commit'});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden,null,{timeout:300000});
await p.waitForTimeout(2500);
// trees5 draws most trees at level 0 when built in; this covers the cards and impostors it falls back to
await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const T=__t;if(T.T5)T.T5.on.fill(0);for(const c of T.world.cars)if(c.g&&c!==T.player.car)c.g.visible=false;T.scene.traverse(o=>{if(o.isSkinnedMesh)o.visible=false;});T.env(13,'clear');});
await p.waitForTimeout(300);
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(r&&r.ok?'PASS':'FAIL',name,JSON.stringify(r));if(!r||!r.ok)fails++;return r;};
// in the page: draw one tree (or plant) alone on black, cards near and impostor far, and measure coverage x d^2 and luminance
await p.evaluate(()=>{const T=__t;
  T.ctr=t=>{const a=t.cr[0].instanceMatrix.array,o=t.cr[1]*16;return[a[o+12],a[o+13],a[o+14]];};
  T.alone=(M,j,cards,grid,fn)=>{const IM=M.instanceMatrix.array.slice(0,16),IC=M.instanceColor.array.slice(0,3),A=M.geometry.attributes.aSl.array,IS=A[0],cnt=M.count,src=[M.instanceMatrix.array.slice(j*16,j*16+16),M.instanceColor.array.slice(j*3,j*3+3),A[j]];
    const up=()=>{M.instanceMatrix.needsUpdate=M.instanceColor.needsUpdate=M.geometry.attributes.aSl.needsUpdate=true;};
    M.instanceMatrix.array.set(src[0],0);M.instanceColor.array.set(src[1],0);A[0]=src[2];M.count=1;up();const g0=grid[0][grid[1]];grid[0][grid[1]]=grid[2];
    const vis=[];T.scene.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine)vis.push([o,o.visible]);});const bg=T.scene.background;T.scene.background=new T.THREE.Color(0,0,0);
    const grab=()=>{for(const [o] of vis)o.visible=o===M||cards.includes(o)&&o.count>0;T.renderer.render(T.scene,T.camera);const gl=T.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
      let n=0,l=0;for(let i=0;i<a.length;i+=4)if(a[i]+a[i+1]+a[i+2]>6){n++;l+=.3*a[i]+.59*a[i+1]+.11*a[i+2];}return{n,l:n?l/n:0};};
    try{return fn(grab);}finally{M.count=cnt;M.instanceMatrix.array.set(IM,0);M.instanceColor.array.set(IC,0);A[0]=IS;up();grid[0][grid[1]]=g0;T.scene.background=bg;for(const [o,v] of vis)o.visible=v;}};
  T.sweep=(M,j,cards,grid,c,dirty,d0=40,d1=80)=>T.alone(M,j,cards,grid,grab=>{const r=[];for(let d=d0;d<=d1;d+=2){T.look([c[0]-d,c[1]-6,c[2]],c);dirty();T.gfxRender();const g=grab();r.push([d,g.n*d*d/1e6,g.l]);}return r;});
  T.steps=r=>{let cov=0,lum=0;for(let i=1;i<r.length;i++){cov=Math.max(cov,Math.abs(r[i][1]/r[i-1][1]-1));lum=Math.max(lum,Math.abs(r[i][2]/r[i-1][2]-1));}return{cov:+cov.toFixed(3),lum:+lum.toFixed(3),
    near:[+r[0][1].toFixed(1),+r[0][2].toFixed(1)],far:[+r[r.length-1][1].toFixed(1),+r[r.length-1][2].toFixed(1)]};};});

await check('every tree has an impostor with its crown matrix, colour and slot; every plant too',()=>{const T=__t,W=T.world,M=T.t4.M,B=T.bs.imp;let bad=0;
  W.treeData.forEach((t,i)=>{const[C,k]=t.cr;for(let j=0;j<16;j++)if(M.instanceMatrix.array[i*16+j]!==C.instanceMatrix.array[k*16+j]){bad++;break;}});
  let plants=0;for(const l of T.bs.grid.values())plants+=l.length;
  return{ok:M.count===W.treeData.length&&!bad&&B&&B.count>=plants&&T.t3.ao.includes(M)&&T.bs.ao.includes(B),trees:M.count,bad,plants,bushImp:B&&B.count};});

await check('the faceted blobs: hidden past the card range, never casting; old plant meshes hidden far away',()=>{const T=__t,W=T.world,t=W.treeData[5000],[x,y,z]=T.ctr(t);T.look([x+20,y+2,z],[x,y,z]);
  const cp=T.camera.position,R=T.T3.R[0];let farVis=0,cast=0,n=0;for(const e of T.TREES)if(e.L&&e.L.material===T.t4.crown){n++;if(e.L.castShadow)cast++;if(e.L.visible&&Math.hypot(e.s.center.x-cp.x,e.s.center.z-cp.z)-e.s.radius>R+8)farVis++;}
  let pv=0;for(const m of T.bs.src){const b=m.boundingSphere;if(m.visible&&b.center.distanceTo(cp)-b.radius>R+8)pv++;}
  return{ok:n>0&&!farVis&&!cast&&!pv,chunks:n,farVis,cast,plantsFarVisible:pv};});

const lone=await p.evaluate(()=>{const T=__t;const out={};for(const k of [0,4,6]){const t=T.world.treeData.find(t=>t.k===k&&t[2]>11&&t[3]>2.5);out[k]=T.world.treeData.indexOf(t);}return out;});
for(const [k,name] of [[0,'round crown'],[4,'weeping crown'],[6,'spruce']])
await check(`hand-over without a pop, ${name}: coverage and brightness change by little per 2 m from 40 to 80 m, impostor close to the cards`,([i,k])=>{const T=__t,t=T.world.treeData[i],c=T.ctr(t),S=T.t3;
  const r=T.sweep(T.t4.M,i,S.m,[S,'grid',new Map([[Math.floor(t[0]/16)+','+Math.floor(t[1]/16),[t]]])],c,()=>{S.dirty=true;});const s=T.steps(r);
  const lim=k===6?.2:.15;return{ok:s.cov<.12&&s.lum<lim&&Math.abs(s.far[0]/s.near[0]-1)<.15&&Math.abs(s.far[1]/s.near[1]-1)<lim,...s};},[lone[k],k]);

await check('hand-over without a pop, a hedge piece: plant cards to impostor',()=>{const T=__t,B=T.bs,M=B.imp;let q=null,j=0;
  for(const l of B.grid.values()){for(const e of l){if(e.k==='clipped'){q=e;break;}j++;}if(q)break;}
  const c=[q.m[12],q.m[13]+.6,q.m[14]];const key=Math.floor(q.x/16)+','+Math.floor(q.z/16);
  // the old mesh under the cards (the dark core) drawn alone too: its instance moved to 0
  const P=q.src,PM=P.instanceMatrix.array.slice(0,16),pc=P.count,core=[...Object.values(B.meshes),P];P.instanceMatrix.array.set(P.instanceMatrix.array.slice(q.i*16,q.i*16+16),0);P.count=1;P.instanceMatrix.needsUpdate=true;
  let r;try{r=T.sweep(M,j,core,[B,'grid',new Map([[key,[q]]])],c,()=>{B.L=-1;},36,76);}finally{P.instanceMatrix.array.set(PM,0);P.count=pc;P.instanceMatrix.needsUpdate=true;}const s=T.steps(r);
  return{ok:s.cov<.15&&s.lum<.15&&Math.abs(s.far[0]/s.near[0]-1)<.15&&Math.abs(s.far[1]/s.near[1]-1)<.15,...s,r:r.map(x=>x.map(v=>+v.toFixed(1)))};});

await check('crowns only, cards everywhere vs impostors everywhere on the same view: same coverage and colour within 12%',()=>{const T=__t,S=T.t3,M=T.t4.M,R0=T.T3.R[0],out={};
  for(const [name,from,to] of [['forestE',[1083,1.7,969],[1311,5,1112]],['park',[154,2.2,-744],[154,4,-714]]]){
    const f=[from[0],T.GY(from[0],from[2])+from[1],from[2]],tt=[to[0],T.GY(to[0],to[2])+to[1],to[2]];const vis=[];T.scene.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine)vis.push([o,o.visible]);});
    const bg=T.scene.background;T.scene.background=new T.THREE.Color(0,0,0);
    const g=R=>{T.T3.R[0]=R;S.dirty=true;T.look(f,tt);for(const [o] of vis)o.visible=o===M||S.m.includes(o)&&o.count>0;T.renderer.render(T.scene,T.camera);const gl=T.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
      let n=0;const s=[0,0,0];for(let i=0;i<a.length;i+=4)if(a[i]+a[i+1]+a[i+2]>6){n++;for(let k=0;k<3;k++)s[k]+=a[i+k];}return[n,...s.map(x=>x/n)];};
    const A=g(120),B=g(0);T.T3.R[0]=R0;S.dirty=true;T.scene.background=bg;for(const [o,v] of vis)o.visible=v;out[name]=[A,B].map(x=>x.map(v=>+v.toFixed(1)));}
  const ok=Object.values(out).every(([A,B])=>Math.abs(B[0]/A[0]-1)<.05&&[1,2,3].every(k=>Math.abs(B[k]/A[k]-1)<.12));return{ok,out};});

await check('impostors cast leaf-shaped shadows inside the shadow range',(lone)=>{const T=__t,t=T.world.treeData[lone[0]],[x,y,z]=T.ctr(t),M=T.t4.M,R0=T.T3.R[0];T.T3.R[0]=0;T.t3.dirty=true;
  const gy=T.GY(x,z);T.look([x-30,gy+40,z-30],[x,gy,z]);const gl=T.renderer.getContext(),px=new Uint8Array(4),shot=()=>{T.gfxRender();const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;};
  const A=shot();M.castShadow=false;const B=shot();M.castShadow=true;T.T3.R[0]=R0;T.t3.dirty=true;
  let darker=0,n=0;for(let i=0;i<A.length;i+=4){const d=(B[i]+B[i+1]+B[i+2])-(A[i]+A[i+1]+A[i+2]);if(Math.abs(d)>3)n++;if(d>30)darker++;}
  return{ok:darker>2000,darker,changed:n};},lone);

await check('snow whitens impostors, night darkens them',(lone)=>{const T=__t,t=T.world.treeData[lone[0]],c=T.ctr(t),S=T.t3,M=T.t4.M;const res={};
  for(const [k,tod,w] of [['day',13,'clear'],['snow',12,'snow'],['night',23,'clear']]){T.env(tod,w);
    res[k]=T.alone(M,lone[0],S.m,[S,'grid',new Map()],grab=>{T.look([c[0]-70,c[1]-6,c[2]],c);S.dirty=true;T.gfxRender();
      for(const o of S.m)o.count=0;const gl=T.renderer.getContext();const g=grab();return +g.l.toFixed(1);});}
  T.env(13,'clear');return{ok:res.snow>res.day*1.15&&res.night<res.day*.5,...res};},lone);

await check('a falling tree takes its impostor along',(lone)=>{const T=__t,W=T.world,t=W.treeData[lone[0]],[x,,z]=T.ctr(t),M=T.t4.M,i=T.t4.idx.get(t),y0=M.instanceMatrix.array[i*16+13];
  const p={x:t[0],z:t[1],tree:t,h:t[2],down:false},car=T.player.car,sp=car.speed;car.speed=12;T.snapTree(p,car);car.speed=sp;for(let k=0;k<200;k++)T.updateFalling(.016);
  const y1=M.instanceMatrix.array[i*16+13],[B,k]=t.cr,same=M.instanceMatrix.array[i*16+13]===B.instanceMatrix.array[k*16+13];return{ok:y1<y0-2&&same,y0:+y0.toFixed(1),y1:+y1.toFixed(1)};},lone);

await check('quality levels: level 5 draws impostors everywhere and no cards',()=>{const T=__t,S=T.t3,t=T.world.treeData[5000],[x,y,z]=T.ctr(t);T.perfLevel(5);T.look([x+10,y,z],[x,y,z]);
  const n=S.m.reduce((a,M)=>a+(M.visible?M.count:0),0),u=S.U.uF3.value.toArray();T.perfLevel(0);T.look([x+10,y,z],[x,y,z]);return{ok:n===0&&u[1]<0,cards:n,uF3:u};});

await check('GTAO normal pass: impostors hidden, put back after',()=>{const T=__t,c=[];T.aoVis(c);const a=c.includes(T.t4.M),b=c.includes(T.bs.imp);for(const o of c)o.visible=true;return{ok:a&&b};});

await check('near leaves are small: many leaves across the texture',()=>{const T=__t,tx=T.t3.U.uLeaf.value;let n=0;const d=tx.image.data,S=tx.image.width;
  // leaf-shaped runs along one row through the middle: many short ones
  for(let y=S*.3|0;y<S*.7;y+=S/16|0){let run=0;for(let x=0;x<S;x++){const on=d[(y*S+x)*4]>77;if(on)run++;else{if(run>2)n++;run=0;}}}
  return{ok:(S===512||S===1024)&&n>40,size:S,runs:n};});

await check('cost: far trees and plants, impostors against hiding them, interleaved (info: ms and draw calls)',()=>{const T=__t,gl=T.renderer.getContext(),px=new Uint8Array(4);T.look([1083,T.GY(1083,969)+1.7,969],[1311,T.GY(1311,1112)+5,1112]);
  const far=[T.t4.M,T.bs.imp],m={on:[],off:[]};for(let r=0;r<10;r++)for(const k of ['on','off']){for(const M of far)M.visible=k==='on';T.gfxRender();for(let i=0;i<5;i++){const t=performance.now();T.gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);m[k].push(performance.now()-t);}}
  for(const M of far)M.visible=true;const md=a=>{a.sort((x,y)=>x-y);return a[a.length>>1];};const R=T.renderer;R.info.autoReset=false;R.info.reset();T.gfxRender();const calls=R.info.render.calls;R.info.autoReset=true;
  return{ok:md(m.on)-md(m.off)<6,addedMs:+(md(m.on)-md(m.off)).toFixed(2),calls};});

await check('no console or shader errors',(e)=>({ok:!e.length,errs:e}),errs);
}finally{await b.close();fs.unlinkSync(dir+'_trees4.html');}
console.log(fails?`FAIL ${fails}`:'PASS');process.exit(fails?1:0);
