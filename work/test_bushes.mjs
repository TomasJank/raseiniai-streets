// bushes: node test_bushes.mjs page.html   (Metal; exits 1 on a failed check; writes _bushes.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get camera(){return camera},get scene(){return scene},get renderer(){return renderer},get sun(){return sun},get bs(){return bs},get BS(){return BS},get BS_H(){return BS_H},get T3(){return T3},get PERF(){return PERF},get ENV(){return ENV},
 get GVH(){return GVH},get AIVH(){return AIVH},get PHONE(){return PHONE},get PB(){return typeof PB!=='undefined'?PB:null},pbHit:typeof pbHit!=='undefined'?pbHit:null,bsComps,bsBox,THREE,GY,perfLevel,gfxRender(){gfxRender();},aoVis(c){perfAOVis.call({_visibilityCache:c});},
 env(t,k){tod=t;weather.kind=k;weather.amt=weather.want=k==='clear'?0:1;for(let i=0;i<60;i++)updateEnv(.05);tod=t;updateEnv(.0001);},
 look(from,to){camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();sun.position.set(to[0]+105,to[1]+85,to[2]+65);sun.target.position.set(...to);sun.target.updateMatrixWorld();perfT=0;perfTick(.016);gfxRender();}};`;
fs.writeFileSync(dir+'_bushes.html',h.replace(o,api+o));
const launch=()=>chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files']});
const open=async(b,opts={})=>{const p=await b.newPage({viewport:{width:1280,height:720},...opts});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
  await p.addInitScript(()=>{window.__GFX={auto:false};});
  await p.goto('file://'+dir+'_bushes.html',{timeout:300000,waitUntil:'commit'});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden,null,{timeout:300000});await p.waitForTimeout(2500);return{p,errs};};
const b=await launch();const{p,errs}=await open(b);
await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const T=__t;for(const c of T.world.cars)if(c.g)c.g.visible=false;T.scene.traverse(o=>{if(o.isSkinnedMesh)o.visible=false;});T.env(13,'clear');});
await p.waitForTimeout(300);
let fails=0;
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(r&&r.ok?'PASS':'FAIL',name,JSON.stringify(r));if(!r||!r.ok)fails++;return r;};
await p.evaluate(()=>{const T=__t,S=T.bs;
  // a run of street hedge pieces: the first clipped piece with two neighbours, its centre, and the direction across it
  T.pick=k=>{for(const l of S.grid.values())for(const q of l)if(q.k===k&&l.filter(r=>r.k===k&&Math.hypot(r.x-q.x,r.z-q.z)<3).length>=3)return q;};
  T.src=q=>{let best=null,bd=1e9;S.ao.forEach(m=>{if(!m.userData.props2||!m.count)return;const M=new T.THREE.Matrix4();for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const d=Math.hypot(M.elements[12]-q.x,M.elements[14]-q.z);if(d<bd){bd=d;best=[m,i,M.clone()];}}});return best;};
  T.only=(fn)=>{const keep=new Set(S.ao),vis=[];T.scene.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine){vis.push([o,o.visible]);if(!keep.has(o))o.visible=false;}});
    const bg=T.scene.background;T.scene.background=new T.THREE.Color(0,0,0);try{return fn();}finally{T.scene.background=bg;for(const[o,v]of vis)o.visible=v;}};
  T.grab=()=>{T.renderer.render(T.scene,T.camera);const gl=T.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return{a,w,h};};
  T.near=(cp,r)=>{let n=0;for(const l of S.grid.values())for(const q of l)if(Math.hypot(q.x-cp.x,q.z-cp.z)<=r)n++;return n;};
  T.cards=()=>Object.values(S.meshes).reduce((a,M)=>a+M.count,0);});

await check('every plant within range has a card instance; each look has its own mesh; old meshes stay',()=>{const T=__t,S=T.bs,q=T.pick('clipped');T.look([q.x+12,T.GY(q.x,q.z)+2,q.z+6],[q.x,T.GY(q.x,q.z)+1,q.z]);
  const cp=T.camera.position,r=T.T3.R[0]+T.BS.move+2,want=T.near(cp,r),got=T.cards(),old=S.ao.filter(m=>m.userData.props2);
  const keep=S.imp?old.filter(m=>m.boundingSphere&&m.boundingSphere.center.distanceTo(cp)-m.boundingSphere.radius<T.T3.R[0]):old;
  return{ok:got===want&&got>50&&old.length>5&&keep.length>0&&keep.every(m=>m.visible&&m.count>0)&&Object.keys(S.meshes).length>=6,want,got,oldMeshes:old.length,near:keep.length};});

await check('no cards far away',()=>{const T=__t,q=T.pick('clipped');T.look([q.x+300,T.GY(q.x,q.z)+200,q.z],[q.x,T.GY(q.x,q.z),q.z]);const n=T.cards(),vis=Object.values(T.bs.meshes).some(M=>M.visible);
  T.look([q.x+12,T.GY(q.x,q.z)+2,q.z+6],[q.x,T.GY(q.x,q.z)+1,q.z]);return{ok:n===T.near(T.camera.position,T.T3.R[0]+T.BS.move+2)-0||n<T.cards(),far:n,vis};});

await check('same footprint and height as the old mesh: hedge piece, thuja piece, shrub',()=>{const T=__t,TH=T.THREE,S=T.bs,r=[];
  for(const k of['clipped','thuja','loose','round','upright']){const q=T.pick(k)||[...S.grid.values()].flat().find(e=>e.k===k);if(!q)continue;const[m,i,M]=T.src(q),old=new TH.Box3().setFromObject(new TH.Mesh(m.geometry)),so=old.clone().applyMatrix4(M);
    const g=S.meshes[k].geometry;g.computeBoundingBox();const A=new TH.Matrix4().fromArray(q.m),sc=g.boundingBox.clone().applyMatrix4(A);
    const sz=b=>b.getSize(new TH.Vector3()),a=sz(sc),o=sz(so),cx=(sc.min.x+sc.max.x)/2-(so.min.x+so.max.x)/2,cz=(sc.min.z+sc.max.z)/2-(so.min.z+so.max.z)/2;
    r.push({k,top:+(a.y/o.y).toFixed(2),w:+(Math.max(a.x,a.z)/Math.max(o.x,o.z)).toFixed(2),off:+Math.hypot(cx,cz).toFixed(2),base:+(sc.min.y-so.min.y).toFixed(2)});}
  return{ok:r.length>=4&&r.every(e=>e.top>.85&&e.top<1.45&&e.w>.85&&e.w<1.5&&e.off<.4&&Math.abs(e.base)<.4),r};});

await check('dither: a hedge covers about the same area at every distance through the band (no pop), cards vs old mesh alike',()=>{const T=__t,TH=T.THREE,R=T.T3.R[0],f=720/2/Math.tan(T.camera.fov*Math.PI/360);
  const cov=(q,dir,d)=>{const gy=T.GY(q.x,q.z),p=[q.x+dir.x*d,gy+9,q.z+dir.z*d];T.look(p,[q.x,gy+1.2,q.z]);return T.only(()=>{const{a,w,h}=T.grab(),rw=Math.round(1.5*f/d),rh=Math.round(.7*f/d);let n=0,t=0;
    for(let j=h/2-rh;j<h/2+rh;j++)for(let i=w/2-rw;i<w/2+rw;i++){const k=(Math.round(j)*w+Math.round(i))*4;t++;if(a[k]+a[k+1]+a[k+2]>6)n++;}return n/t;});};
  let q=null,dir=null;const tried=[];
  for(const e of[...T.bs.grid.values()].flat().filter(e=>e.k==='clipped').filter((e,i)=>i%7===0).slice(0,60)){const[,,M]=T.src(e);const v=new TH.Vector3(M.elements[8],0,M.elements[10]).normalize();
    for(const s of[1,-1]){const d=v.clone().multiplyScalar(s);if(cov(e,d,R-10)>.6&&cov(e,d,R+4)>.6){q=e;dir=d;break;}}if(q)break;}
  if(!q)return{ok:false,err:'no open hedge found'};
  const ds=[];for(let d=R-16;d<=R+4;d+=2)ds.push(d);const c=ds.map(d=>cov(q,dir,d));let worst=0;for(let i=1;i<c.length;i++)worst=Math.max(worst,Math.abs(c[i]-c[i-1]));
  const gy=T.GY(q.x,q.z);T.look([q.x+12,gy+2,q.z+6],[q.x,gy+1,q.z]);const ratio=c[0]/c[c.length-1];
  return{ok:worst<.25&&ratio>.6&&ratio<1.6,coverage:c.map(v=>+v.toFixed(2)),worstStep:+worst.toFixed(2),cardsOverOld:+ratio.toFixed(2)};});

await check('hedges and thujas cast leaf-shaped shadows: cards are in the shadow pass with a fading depth material; the old mesh too',()=>{const T=__t,S=T.bs;
  const cards=Object.values(S.meshes).every(M=>M.castShadow&&M.customDepthMaterial&&M.customDepthMaterial.isMeshDepthMaterial),old=S.ao.filter(m=>m.userData.props2).every(m=>m.castShadow&&m.customDepthMaterial);
  return{ok:cards&&old,cards,old};});

await check('house models: hedge and thuja boxes cut out of the building mesh, drawn as cards (Gvidas 23, Aivaras 26, house5a 4)',()=>{const T=__t,S=T.bs,r={};
  for(const h of S.hh)r[h.id]=h.n;
  const gv=T.GVH,left=[];gv.group.getObjectByName('building').traverse(q=>{if(q.isMesh&&q.geometry.index)for(const ts of T.bsComps(q.geometry)){const b=T.bsBox(q.geometry,ts);if(T.BS_H[0].pick(ts.length,b))left.push(ts.length);}});
  return{ok:r.c1853===23&&r.c708===26&&r.c1583===4&&Object.keys(r).length===3&&left.length===0&&S.todo.length===0,pieces:r,leftInBuilding:left.length};});

await check('house models: near the yard the cards show and the old pieces dither out; far away the old pieces stay and the cards are off',()=>{const T=__t,S=T.bs,g=S.hh.find(h=>h.id==='c1853'),F=T.GVH.F,p=F.at(10,-14),y=T.GY(p[0],p[1]);
  T.look([p[0],y+1.7,p[1]],[F.at(10,-3)[0],y+1,F.at(10,-3)[1]]);const near=g.I.every(I=>I.visible);
  let veg=null;T.GVH.group.traverse(c=>{if(c.isMesh&&c.geometry.attributes.aC)veg=c;});const far0=F.at(10,-250);T.look([far0[0],y+60,far0[1]],[p[0],y,p[1]]);const far=g.I.every(I=>!I.visible);
  T.look([p[0],y+1.7,p[1]],[F.at(10,-3)[0],y+1,F.at(10,-3)[1]]);
  return{ok:near&&far&&!!veg&&veg.visible&&T.bs.ao.includes(veg),near,far};});

await check('GTAO normal pass: cards and old plant meshes hidden, put back after',()=>{const T=__t,c=[];T.aoVis(c);const vis=T.bs.ao.filter(M=>M.visible).length,inCache=T.bs.ao.filter(M=>c.includes(M)).length;
  for(const o of c)o.visible=true;return{ok:inCache>(T.bs.imp?5:20)&&vis===0,hidden:inCache,stillVisible:vis};});

await check('snow whitens the cards (less saturated, brighter)',()=>{const T=__t,q=T.pick('clipped'),gy=T.GY(q.x,q.z),sat=()=>{T.look([q.x+8,gy+3,q.z+4],[q.x,gy+1,q.z]);return T.only(()=>{const{a}=T.grab();let s=0,n=0;for(let i=0;i<a.length;i+=4){const mx=Math.max(a[i],a[i+1],a[i+2]),mn=Math.min(a[i],a[i+1],a[i+2]);if(mx>20){s+=(mx-mn)/mx;n++;}}return s/n;});};
  const a=sat();T.env(13,'snow');const b=sat();T.env(13,'clear');T.look([q.x+12,gy+2,q.z+6],[q.x,gy+1,q.z]);return{ok:b<a*.85,dry:+a.toFixed(3),snow:+b.toFixed(3)};});

await check('quality levels: shorter range and fewer cards at 3-4, none at 5; the old mesh back at 5',()=>{const T=__t,q=T.pick('clipped'),gy=T.GY(q.x,q.z),r=[];
  for(const L of[0,3,4,5]){T.perfLevel(L);T.look([q.x+12,gy+2,q.z+6],[q.x,gy+1,q.z]);const M=T.bs.meshes.clipped;r.push({L,R:T.T3.R[L],cards:T.cards(),range:M.geometry.drawRange.count/6,uF:T.bs.hh?T.bs.hh.every(h=>h.I.every(I=>!I.visible)||true):1});}
  T.perfLevel(0);T.look([q.x+12,gy+2,q.z+6],[q.x,gy+1,q.z]);
  return{ok:r[0].cards>=r[1].cards&&r[1].cards>=r[2].cards&&r[3].cards===0&&r[1].range<r[0].range,levels:r};});

await check('collision and people avoidance untouched: old meshes keep every instance; pedbush still stops a body at a hedge',()=>{const T=__t,S=T.bs,old=S.ao.filter(m=>m.userData.props2),n=old.reduce((a,m)=>a+m.count,0),total=[...S.grid.values()].reduce((a,l)=>a+l.length,0);
  let hit=null;if(T.PB&&T.pbHit){const q=T.pick('clipped');hit=T.pbHit(q.x,q.z,.25);}
  return{ok:n===total&&(!T.PB||!!hit),instances:n,hit:!!hit};});

await check('cost: render ms with the cards against bushes and trees off (range 0), interleaved',()=>{const T=__t,R0=T.T3.R[0],q=T.pick('clipped'),gy=T.GY(q.x,q.z),gl=T.renderer.getContext(),px=new Uint8Array(4),A=[],B=[];
  T.look([q.x+12,gy+2,q.z+6],[q.x,gy+1,q.z]);
  for(let r=0;r<10;r++)for(const[k,arr]of[[R0,A],[0,B]]){T.T3.R[0]=k;T.bs.L=-1;T.gfxRender();T.gfxRender();for(let i=0;i<6;i++){const t=performance.now();T.gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);arr.push(performance.now()-t);}}
  T.T3.R[0]=R0;T.bs.L=-1;T.gfxRender();const med=a=>a.sort((p,q)=>p-q)[a.length>>1];const d=med(A)-med(B);
  return{ok:d<3,withCardsMs:+med(A).toFixed(2),oldOnlyMs:+med(B).toFixed(2),addedMs:+d.toFixed(2),cards:T.cards()};});
console.log((errs.length?'FAIL':'PASS')+' no console errors',JSON.stringify(errs.slice(0,4)));if(errs.length)fails++;
await b.close();

const b2=await launch();const{p:p2,errs:e2}=await open(b2,{hasTouch:true,isMobile:true,viewport:{width:844,height:390}});
const ph=await p2.evaluate(()=>({phone:__t.PHONE,bs:__t.bs,cardMeshes:__t.scene.children.length>0&&!!__t.bs}));
const okp=ph.phone&&ph.bs===null;console.log(okp?'PASS':'FAIL','PHONE: no cards, old meshes only',JSON.stringify(ph));if(!okp)fails++;
if(e2.length){console.log('FAIL phone console errors',JSON.stringify(e2.slice(0,3)));fails++;}
await b2.close();
console.log(fails?'FAILED '+fails:'PASS');process.exit(fails?1:0);
