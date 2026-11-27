// floatwater: water, paths and houses sit on the ground they are drawn over (research/reports/floatwater.md)
// node test_floatwater.mjs page.html [before.html]   (exits 1 on a failed check; writes _floatwater*.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,base]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,o='function drawMini(){';
// ponds: shore samples where the water stands >10 cm over the bank beside it (one 8 x 12 m island at -941,-2304 is finer than the 6 m ground: 0.9 m); roads: ribbon edges >25 cm proud of the ground past them;
// levels: every pond's water at or under its lowest bank (where no other pond touches it; before swim cuts stream mouths into GY); walk: GY against the visible ground on the banks; buildings: wall bottoms >10 cm over the ground at a corner
const MEASURE=`(()=>{
const C=8,key=(i,j)=>i*100003+j;
const S=(o)=>{const g=o.geometry,P=g.attributes.position,I=g.index,n=(I?I.count:P.count)/3,m=o.matrixWorld,v=new THREE.Vector3(),T=new Float32Array(n*9),grid=new Map();o.updateMatrixWorld(true);
  for(let t=0;t<n;t++){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let q=0;q<3;q++){const i=I?I.getX(t*3+q):t*3+q;v.fromBufferAttribute(P,i).applyMatrix4(m);T.set([v.x,v.y,v.z],t*9+q*3);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);z0=Math.min(z0,v.z);z1=Math.max(z1,v.z);}
    if(x1-x0>200||z1-z0>200)continue;
    for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=key(i,j);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(t);}}
  return(x,z)=>{const l=grid.get(key(Math.floor(x/C),Math.floor(z/C)));let y=-1e9;if(!l)return y;
    for(const t of l){const b=t*9,ax=T[b],az=T[b+2],bx=T[b+3],bz=T[b+5],cx=T[b+6],cz=T[b+8],d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)continue;
      const l0=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,l1=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,l2=1-l0-l1;if(l0<-1e-6||l1<-1e-6||l2<-1e-6)continue;y=Math.max(y,l0*T[b+1]+l1*T[b+4]+l2*T[b+7]);}
    return y;};};
const wg=worldGroup.children.filter(o=>o.isMesh&&!o.isInstancedMesh);
const plane=wg.find(o=>o.geometry.parameters&&o.geometry.parameters.widthSegments>100);
const flat=wg.filter(o=>!o.geometry.parameters&&!o.geometry.attributes.sty&&o.material.isMeshLambertMaterial&&o.geometry.attributes.position.count>20000);
const GRm=flat.find(o=>o.userData.grass&&o.name!=='groundFine'),RDm=flat.filter(o=>!o.userData.grass&&!o.material.polygonOffset).sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count)[0];
const YDm=flat.find(o=>o.material.polygonOffsetUnits===-1);
const bank=world.swChan&&world.swChan.banks;
const s={plane:S(plane),gr:S(GRm),rd:S(RDm),yd:YDm?S(YDm):()=>-1e9,bank:bank?S(bank):()=>-1e9,fine:(F=>(x,z)=>Math.max(-1e9,...F.map(f=>f(x,z))))((world.gFine||[]).map(S))};
const wet=(x,z)=>typeof swCarve==='function'&&SWG.st&&swCarve(x,z)<1e8||water3At(x,z);
const ground=(x,z,road=true)=>Math.max(s.plane(x,z),s.fine(x,z),s.gr(x,z),road?s.rd(x,z):-1e9,s.yd(x,z),s.bank(x,z));
const R={};
// ponds: every 3 m along each shore, the visible ground 1.5 m onto the land side (water standing more than 10 cm above it floats)
// and 1.5 m into the water (ground above the water level pokes through)
{let bodies=0,bad=0,worst=0,samp=0,badS=0,poke=0;const list=[];
 for(const b of world.w3.filter(b=>b.L!=null)){bodies++;let mx=0,at=null;
  for(const r of[b.p,...b.H])for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.5)continue;const n=Math.max(1,Math.ceil(L/3)),nx=(c[1]-a[1])/L,nz=-(c[0]-a[0])/L;
    for(let j=0;j<n;j++){const px=a[0]+(c[0]-a[0])*(j+.5)/n,pz=a[1]+(c[1]-a[1])*(j+.5)/n,A=[px+nx*1.5,pz+nz*1.5],B=[px-nx*1.5,pz-nz*1.5],wa=water3At(...A),wb=water3At(...B);if(wa===wb)continue;
     const[o,w]=wa?[B,A]:[A,B];if(wet(o[0],o[1]))continue;const g=ground(o[0],o[1]),gi=ground(w[0],w[1]);if(g<-1e8)continue;samp++;if(gi>b.L+.1)poke++;const d=b.L-g;if(d>.1)badS++;if(d>mx){mx=d;at=o;}}}
  if(mx>.1){bad++;list.push([+mx.toFixed(2),Math.round(at[0]),Math.round(at[1]),+b.L.toFixed(2)]);}worst=Math.max(worst,mx);}
 list.sort((a,b)=>b[0]-a[0]);R.ponds={bodies,bad,worst:+worst.toFixed(2),samp,badS,poke,top:list.slice(0,12)};}
// paths and roads: every 2 m along each ribbon, the edge of the ribbon against the visible ground 0.6 m past it, both taken
// relative to the terrain (so a cross-slope is not a step); skipped where another road, water or a building is there
{const G0=world.gy0||GY;let samp=0,bad=0,worst=0,ways=new Set(),badWays=new Set();const list=[];
 const RA=new Set(),B=world.box;for(let x=B.minX;x<B.maxX;x+=60)for(let z=B.minZ;z<B.maxZ;z+=60)for(const q of world.roadSegs(x,z))RA.add(q[4]);
 [...RA].forEach((r,ri)=>{const p=r.pts;for(let i=0;i<p.length-1;i++){const a=p[i],c=p[i+1],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.5)continue;const n=Math.ceil(L/2),ux=(c[0]-a[0])/L,uz=(c[1]-a[1])/L;
  for(let j=0;j<n;j++){const x=a[0]+ux*L*(j+.5)/n,z=a[1]+uz*L*(j+.5)/n;
   for(const sg of[-1,1]){const ex=x-uz*sg*(r.w/2-.1),ez=z+ux*sg*(r.w/2-.1),ox=x-uz*sg*(r.w/2+.6),oz=z+ux*sg*(r.w/2+.6),y=s.rd(ex,ez);
    if(y<-1e8||s.rd(ox,oz)>-1e8||wet(ox,oz)||wet(ex,ez)||world.inBuilding(ox,oz))continue;
    const g=Math.max(s.plane(ox,oz),s.fine(ox,oz),s.gr(ox,oz),s.yd(ox,oz));if(g<-1e8)continue;samp++;ways.add(ri);const d=(y-G0(ex,ez))-(g-G0(ox,oz));
    if(d>.25){bad++;badWays.add(ri);if(d>worst)worst=d;list.push([+d.toFixed(2),Math.round(ox),Math.round(oz),r.cls,r.unpaved?1:0]);}}}}});
 list.sort((a,b)=>b[0]-a[0]);const seen=[],top=[];for(const q of list){if(seen.some(o=>Math.hypot(o[1]-q[1],o[2]-q[2])<60))continue;seen.push(q);top.push(q);if(top.length>=12)break;}
 R.roads={ways:ways.size,samp,bad,badWays:badWays.size,worst:+worst.toFixed(2),top};}
// walking ground: GY (where people, cars and props stand) against the visible ground on the banks, 1-5 m from each shore
{let samp=0,bad=0,worst=0;const list=[],by={};
 for(const b of world.w3.filter(b=>b.L!=null))for(const r of[b.p,...b.H])for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.5)continue;const n=Math.max(1,Math.ceil(L/6)),nx=(c[1]-a[1])/L,nz=-(c[0]-a[0])/L;
   for(let j=0;j<n;j++){const px=a[0]+(c[0]-a[0])*(j+.5)/n,pz=a[1]+(c[1]-a[1])*(j+.5)/n;for(const sg of[-1,1])for(const d of[1,3,5]){const x=px+nx*sg*d,z=pz+nz*sg*d;
     if(water3At(x,z)||wet(x,z)||s.rd(x,z)>-1e8||world.inBuilding(x,z))continue;const g=ground(x,z,false);if(g<-1e8)continue;samp++;const e=Math.abs(GY(x,z)-g);if(e>.15){bad++;list.push([+e.toFixed(2),Math.round(x),Math.round(z)]);const src=['plane','fine','gr','yd','bank'].find(k=>s[k](x,z)===g)+(GY(x,z)>g?'-low':'-high');by[src]=(by[src]||0)+1;}worst=Math.max(worst,e);}}}
 list.sort((a,b)=>b[0]-a[0]);R.walk={by,samp,bad,worst:+worst.toFixed(2),top:list.slice(0,8)};}
// buildings: lowest wall vertex of each building (the merged mesh, by footprint) against the visible ground at each corner, 0.3 m outside
{const bm=wg.filter(o=>o.geometry.attributes.sty);let n=0,bad=0,worst=0;const list=[];
  for(const b of world.buildings){if(!b.pts||b.pts.length<3)continue;n++;let cx=0,cz=0;for(const q of b.pts){cx+=q[0];cz+=q[1];}cx/=b.pts.length;cz/=b.pts.length;let mx=0,at=null;
  let glo=1e9;for(const q of b.pts)glo=Math.min(glo,GY(q[0],q[1]));const yb=glo-.3;
  for(const q of b.pts){const dx=q[0]-cx,dz=q[1]-cz,l=Math.hypot(dx,dz)||1,x=q[0]+dx/l*.3,z=q[1]+dz/l*.3;if(wet(x,z))continue;const g=ground(x,z);if(g<-1e8)continue;const d=yb-g;if(d>mx){mx=d;at=[x,z];}}
  if(mx>.1){bad++;list.push([+mx.toFixed(2),Math.round(at[0]),Math.round(at[1]),b.kind||'',b.name||'']);}worst=Math.max(worst,mx);}
 list.sort((a,b)=>b[0]-a[0]);R.buildings={n,bad,worst:+worst.toFixed(2),top:list.slice(0,15)};}
{let over=0;for(const b of world.w3.filter(b=>b.L!=null)){let lo=1e9;for(const r of[b.p,...b.H])for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],n=Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/3));
  for(let j=0;j<n;j++){const x=a[0]+(c[0]-a[0])*j/n,z=a[1]+(c[1]-a[1])*j/n;if([[2,0],[-2,0],[0,2],[0,-2]].some(q=>{const o=w3Body(x+q[0],z+q[1]);return o&&o!==b;}))continue;lo=Math.min(lo,(world.gy0||GY)(x,z));}}if(b.L>lo+.02)over++;}R.levels={over};}
R.fine=(world.gFine||[]).reduce((s,o)=>{const p=o.geometry.attributes.position.array;for(let i=0;i<p.length;i++)if(!isFinite(p[i]))s.nan++;s.v+=p.length/3;return s;},{v:0,nan:0});
return R;})();
`;
const run=async(f,tag)=>{let h=fs.readFileSync(f,'utf8');if(h.split(o).length!==2)throw new Error('hook');const t=dir+'_floatwater_'+tag+'.html';fs.writeFileSync(t,h.replace(o,'window.__ev=s=>eval(s);'+o));
  const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
  const p=await b.newPage({viewport:{width:960,height:540}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+t,{timeout:300000});
  await p.waitForFunction(()=>window.__ev&&__ev('world&&world.cars.length&&document.getElementById("loader").hidden'),null,{timeout:300000});
  await p.waitForTimeout(2000);const r=await p.evaluate(s=>__ev(s),MEASURE);await b.close();r.errs=errs;return r;};
const strip=r=>JSON.stringify(Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v&&v.top?Object.fromEntries(Object.entries(v).filter(([q])=>q!=='top')):v])));
if(base)console.log('before',strip(await run(base,'base')));
const R=await run(file,'new');console.log('after ',strip(R));
let fails=0;const check=(n,ok,v)=>{console.log(ok?'PASS':'FAIL',n,JSON.stringify(v));if(!ok)fails++;};
check('waterNoHigherThanItsLowestBank',R.levels.over===0,R.levels);
check('pondsDoNotFloat',R.ponds.badS<=30&&R.ponds.worst<1,{badS:R.ponds.badS,of:R.ponds.samp,worst:R.ponds.worst,top:R.ponds.top.slice(0,3)});
check('walkersOnTheBanks',R.walk.bad<=R.walk.samp*.02,{bad:R.walk.bad,of:R.walk.samp,top:R.walk.top.slice(0,3)});
check('pathsNotProud',R.roads.bad<=R.roads.samp*.005,{bad:R.roads.bad,of:R.roads.samp,ways:R.roads.badWays,top:R.roads.top.slice(0,3)});
check('housesOnTheGround',R.buildings.bad<=3,{bad:R.buildings.bad,of:R.buildings.n,top:R.buildings.top.slice(0,3)});
check('fineGround',R.fine.v>50000&&R.fine.nan===0,R.fine);
check('noPageErrors',!R.errs.length,R.errs.slice(0,3));
console.log(fails?'FAIL '+fails:'PASS');process.exit(fails?1:0);
