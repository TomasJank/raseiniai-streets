// yardprops checks (firewood piles, framed shed/garage doors, yard clearances, seating, grass mask): node test_yardprops.mjs page.html [page2.html]
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,file2]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_yardprops.html',h.replace(o,'window.__e=s=>eval(s);'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_yardprops.html',{timeout:300000});
await p.waitForFunction(()=>window.__e&&__e('world')&&__e('world.cars.length'),null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(500);
const fails=[];
const check=async(name,fn)=>{let r;try{r=typeof fn==='string'?await p.evaluate(c=>__e(c),fn):await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};
const E=s=>s;

if(file2){const same=fs.readFileSync(file).equals(fs.readFileSync(file2));console.log('twoBuildsIdentical',same);if(!same)fails.push('twoBuildsIdentical');}

await check('pilesPlaced',E(`(()=>{const L=P2.sites.filter(q=>q.r.kind==='logs'),by={};for(const q of L)by[q.r.key]=(by[q.r.key]||0)+1;
  return{ok:L.length>200&&Object.keys(by).length===2&&L.every(q=>q.r.yp),n:L.length,by};})()`));
// the back of each pile 6-12 cm off its wall: just behind the box is open ground, 15 cm behind is the shed
await check('pilesAgainstWallWithClearance',E(`(()=>{let bad=[];for(const q of P2.sites.filter(q=>q.r.kind==='logs')){const nx=Math.sin(q.h),nz=Math.cos(q.h),bx=q.x-nx*q.s[2]/2,bz=q.z-nz*q.s[2]/2;
  if(world.inBuilding(bx-nx*.04,bz-nz*.04)||!world.inBuilding(bx-nx*.12,bz-nz*.12))bad.push([q.x,q.z]);}return{ok:!bad.length,bad:bad.slice(0,5)};})()`));
await check('noPileOnGarageOrDoor',E(`(()=>{const L=P2.sites.filter(q=>q.r.kind==='logs');let door=0,gar=0;
  for(const q of L){if(ypAtDoor(q.x,q.z,q.h,q.s[0],q.s[2]))door++;const b=world.inBuilding(q.x-Math.sin(q.h)*(q.s[2]/2+.2),q.z-Math.cos(q.h)*(q.s[2]/2+.2));if(YP.doors.some(d=>d.b===b&&d.kind==='garage'))gar++;}
  return{ok:!door&&!gar,door,gar};})()`));
await check('noYardThingAtADoor',E(`(()=>{let n=0;for(const q of P2.sites)if(YP_P2.test(q.r.kind)&&ypAtDoor(q.x,q.z,q.h,q.s[0],q.s[2]))n++;
  for(const q of OBJ.sites)if(!q.wall&&!q.post&&ypAtDoor(q.x,q.z,q.h,q.r.s[0],q.r.s[2]))n++;return{ok:n===0,n,drop:YP.drop};})()`));
await check('pileFrames',E(`(()=>{const F=worldGroup.children.filter(m=>m.name==='yp_frame'),n=F.reduce((s,m)=>s+m.count,0),L=P2.sites.filter(q=>q.r.kind==='logs'&&q.r.yp.frame).length;
  return{ok:F.length===1&&n===L,meshes:F.length,n,L};})()`));
await check('pileMeshesShown',E(`(()=>{const M=worldGroup.children.filter(m=>m.isInstancedMesh&&/^logs/.test(m.userData.props2||''));
  return{ok:M.length>0&&M.every(m=>m.visible&&m.material===YP.woodMat&&m.geometry.attributes.position.count>3000),n:M.length,v:M[0]&&M[0].geometry.attributes.position.count};})()`));
await check('doorsFramed',E(`(()=>{const D=YP.doors,k={};for(const d of D)k[d.kind]=(k[d.kind]||0)+1;const Ms=worldGroup.children.filter(o=>o.name==='yp_doors'),m=Ms[0],n=Ms.reduce((s,o)=>s+o.count,0);
  return{ok:!!m&&n===k.shed+k.garage&&k.shed===DEF.n.shedDoor&&k.garage===DEF.n.garage&&k.shed>1000&&k.garage>500&&m.material===YP.doorMat,k,instances:n,meshes:Ms.length};})()`));
// leaf behind the frame: in a shed door's geometry the frame reaches 4 cm out, the leaf 2.2 cm, the hinges 5 cm
await check('doorDepth',E(`(()=>{const d=YP.doors.find(d=>d.kind==='shed'),G=ypG();ypDoorGeo(G,d);let mx=0,mn=1;
  for(let i=0;i<G.p.length;i+=3){const o=(G.p[i]-d.a[0])*d.n[0]+(G.p[i+2]-d.a[1])*d.n[1];mx=Math.max(mx,o);mn=Math.min(mn,o);}return{ok:mx>.045&&mx<.07&&mn>-1e-6,mx,mn,tris:G.p.length/9};})()`));
// every yard thing stands on its lowest corner (a little under GY), so no corner floats over the ground (posts and signs on their foot)
await check('seated',E(`(()=>{let bad=[],n=0;const M=new THREE.Matrix4();
  for(const{r,l}of P2.rows.values()){if(!YP_SEAT.test(r.kind)||/^(sign_|lamp|bollard)/.test(r.kind))continue;for(const q of l){const e=q.m4.elements,sx=Math.hypot(e[0],e[1],e[2]),sz=Math.hypot(e[8],e[9],e[10]),hh=Math.atan2(e[8],e[10]);n++;
    if(ypCorners(e[12],e[14],hh,sx,sz,Math.min(.05,sx/4,sz/4)).some(([x,z])=>e[13]>GY(x,z)-.015))bad.push([r.kind,e[12],e[14]]);}}
  for(const q of OBJ.sites){if(q.wall||q.post)continue;n++;if(ypCorners(q.x,q.z,q.h,q.r.s[0],q.r.s[2],Math.min(.05,q.r.s[0]/4,q.r.s[2]/4)).some(([x,z])=>q.m[13]>GY(x,z)-.015))bad.push([q.r.kind,q.x,q.z]);}
  return{ok:bad.length===0&&n>2500,bad,n};})()`));
// blades (and flowers, which read the same map) inside the footprint of solid yard things, sampled as the blade shader does
await check('noGrassUnderSolidThings',E(`(()=>{if(!grass)buildGrass();const N=GR_PX,buf=new Uint16Array(N*N*4),H=THREE.DataUtils.fromHalfFloat,items=[];
  for(const{r,l}of P2.rows.values())if(YP_MASK.test(r.kind))for(const q of l){const e=q.m4.elements;items.push([e[12],e[14],Math.atan2(e[8],e[10]),Math.hypot(e[0],e[1],e[2]),Math.hypot(e[8],e[9],e[10])]);}
  for(const q of OBJ.sites)if(!q.wall&&!q.post&&YP_MASK.test(q.r.kind))items.push([q.x,q.z,q.h,q.r.s[0],q.r.s[2]]);
  const pick=items.filter((_,i)=>i%7===0).slice(0,160);let bad=0,pts=0;
  for(const[x,z,hh,w,d]of pick){grassMap(x,z);renderer.readRenderTargetPixels(grass.rt,0,0,N,N,buf);
    const tx=(i,j)=>H(buf[(Math.min(N-1,Math.max(0,j))*N+Math.min(N-1,Math.max(0,i)))*4+1]),samp=(px,pz)=>{const X=((px-x)/GR_S+.5)*N-.5,Y=((z-pz)/GR_S+.5)*N-.5,i=Math.floor(X),j=Math.floor(Y),fx=X-i,fy=Y-j;
      return(tx(i,j)*(1-fx)+tx(i+1,j)*fx)*(1-fy)+(tx(i,j+1)*(1-fx)+tx(i+1,j+1)*fx)*fy;};
    if(ypCorners(x,z,hh,w,d,.02,4).some(([a,c])=>{pts++;return samp(a,c)>=.5;}))bad++;}
  grass.cx=1e9;return{ok:bad===0&&pick.length>100,bad,checked:pick.length,pts};})()`));
// the shared list: another owner's rectangle takes the blades out too
await check('grassMaskShared',E(`(()=>{if(!grass)buildGrass();const N=GR_PX,buf=new Uint16Array(4),H=THREE.DataUtils.fromHalfFloat;let at=null;
  for(let k=0;k<400&&!at;k++){const x=(hash(k*1.3)-.5)*1200,z=(hash(k*7.1)-.5)*1200;grassMap(x,z);renderer.readRenderTargetPixels(grass.rt,N/2,N/2,1,1,buf);if(H(buf[1])>.5)at=[x,z];}
  if(!at)return{ok:false,err:'no lawn'};GRASS_MASK.test=[[at[0],at[1],1,1,.3]];grassMap(...at);renderer.readRenderTargetPixels(grass.rt,N/2,N/2,1,1,buf);const g=H(buf[1]);delete GRASS_MASK.test;
  grassMap(...at);renderer.readRenderTargetPixels(grass.rt,N/2,N/2,1,1,buf);const g2=H(buf[1]);grass.cx=1e9;
  return{ok:g<.5&&g2>.5&&GRASS_MASK.yardprops.length>2000,at,masked:g,back:g2,mine:GRASS_MASK.yardprops.length};})()`));
// breakables: a pile scatters as split logs and comes back; its frame (rails, posts, slate) stays
await check('pileScattersAndReturns',E(`(()=>{const it=BK.it.find(i=>i.kn==='logs');if(!it)return{ok:false,err:'no logs item'};const M=new THREE.Matrix4(),m=worldGroup.children.find(o=>o.isInstancedMesh&&/^logs/.test(o.userData.props2||'')&&(()=>{for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);if(Math.abs(M.elements[12]-it.x)+Math.abs(M.elements[14]-it.z)<1e-3)return true;}})());
  const F=worldGroup.children.filter(o=>o.name==='yp_frame'),fr=()=>F.reduce((s,o)=>s+o.instanceMatrix.array.reduce((a,v)=>a+Math.abs(v),0),0),f0=fr();
  const c={x:it.x,z:it.z,h:0,speed:10,mass:1300};bkItem(it,c,10);const logs=BK.d.filter(d=>d.st&&d.o===it&&Math.abs(d.s.z-.42)<1e-6).length;
  let hidden=false;for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);if(M.elements[0]===0&&M.elements[5]===0)hidden=true;}
  const e=BK.broken.find(e=>e.o===it);bkRestore(e);m.getMatrixAt(0,M);
  return{ok:it.down===false&&logs>=3&&hidden&&fr()===f0&&it.cols.every(c=>Array.isArray(c)?walls.get(Math.floor(c[0]/8)+','+Math.floor(c[1]/8)).includes(c):true),logs,hidden};})()`));
// cost: the grass map with and without the mask drawing, and the draw calls this step adds
await check('cost',E(`(()=>{const t=k=>{const a=performance.now();for(let i=0;i<k;i++)grassMap(player.x+i*.01,player.z);renderer.getContext().finish();return(performance.now()-a)/k;};
  t(3);const on=t(10),keep=GRASS_MASK.yardprops;GRASS_MASK.yardprops=[];const off=t(10);GRASS_MASK.yardprops=keep;grass.cx=1e9;
  const F=worldGroup.children.filter(o=>o.name==='yp_frame'||o.name==='yp_doors').length;return{ok:on-off<3,gmapMs:+on.toFixed(2),noMaskMs:+off.toFixed(2),meshes:F};})()`));
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();fs.unlinkSync(dir+'_yardprops.html');process.exit(fails.length?1:0);
