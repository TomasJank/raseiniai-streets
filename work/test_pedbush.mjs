// pedestrians go round bushes, hedges and thujas: node test_pedbush.mjs page.html [secondsPerPlace=30]
// Footprints come from what is drawn: props2's hedge pieces and bushes (instance matrices), trees2's thujas (crown radius) and the
// closed wall boxes of Gvidas's and Aivaras's house models (their hedges and thuja rows).
// A centre more than 2 cm inside one counts as walking through it. Positions are the drawn ones (poseAt's x,z). Exits 1 on a failed check.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,secs='30']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,html=dir+'_pedbush_'+process.pid+'.html';
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`{const pa=poseAt;window.__D=[];poseAt=function(i,look,x,z,...r){__D[i]=[x,z];return pa(i,look,x,z,...r);};}
window.__t={get world(){return world},get player(){return player},get peds(){return peds},get P2(){return P2},get STREETS(){return STREETS},get houseWalls(){return[GVH.walls||[],AIVH.walls||[]]},
LL:(a,b)=>LL(a,b),t2Shape:(k,h,c)=>t2Shape(k,h,c),set tod(v){tod=v},enterExit:()=>enterExit(),resetToRoad:()=>resetToRoad(),
updateTraffic:d=>updateTraffic(d),updatePeople:d=>updatePeople(d),updateExtra:d=>updateExtra(d)};`;
fs.writeFileSync(html,h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:800,height:500}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+html,{timeout:240000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:240000,polling:500});await p.waitForTimeout(1500);
let fails=0;const check=(name,ok,info)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));if(!ok)fails++;};

const r=await p.evaluate(secs=>{const T=__t,W=T.world,P=T.player;T.tod=13;{let s=777;Math.random=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;}
  const G=new Map(),add=(f,x,z,r)=>{for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){const k=i+','+j;(G.get(k)||G.set(k,[]).get(k)).push(f);}};
  const count={hedge:0,bush:0,thuja:0};
  for(const{r,l}of T.P2.rows.values()){if(r.kind!=='fence_hedge'&&r.kind!=='bush')continue;
    for(const q of l){const e=q.m4.elements,sx=Math.hypot(e[0],e[2]),sz=Math.hypot(e[8],e[10]),x=e[12],z=e[14];
      if(r.kind==='bush'){add({tag:'bush',x,z,r:(sx+sz)/4},x,z,sx);count.bush++;}
      else{add({tag:'hedge',x,z,ux:e[0]/sx,uz:e[2]/sx,a:sx/2,b:sz/2},x,z,sx/2+sz);count.hedge++;}}}
  // the house models' closed wall boxes (Gvidas's and Aivaras's hedges, thuja rows, boulder)
  count.house=0;for(const w of T.houseWalls)for(let k=0;k+3<w.length;k++){const q=w.slice(k,k+4),c=q.map(s=>[s[0],s[1]]);
    if(!q.every((s,j)=>{const n=q[(j+1)%4];return Math.abs(s[2]-n[0])+Math.abs(s[3]-n[1])<1e-6;}))continue;
    const x=(c[0][0]+c[2][0])/2,z=(c[0][1]+c[2][1])/2,la=Math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1]),lb=Math.hypot(c[2][0]-c[1][0],c[2][1]-c[1][1]);
    add({tag:'house',x,z,ux:(c[1][0]-c[0][0])/la,uz:(c[1][1]-c[0][1])/la,a:la/2,b:lb/2},x,z,Math.max(la,lb)/2+1);count.house++;k+=3;}
  for(const t of W.treeData||[])if(t.k===7){const r=T.t2Shape(7,t[2],t[3])[0];add({tag:'thuja',x:t[0],z:t[1],r},t[0],t[1],r);count.thuja++;}
  const IN=.02,inside=(x,z)=>{for(const f of G.get(Math.floor(x/8)+','+Math.floor(z/8))||[]){const dx=x-f.x,dz=z-f.z;
    if(f.a){if(Math.abs(dx*f.ux+dz*f.uz)<f.a-IN&&Math.abs(dz*f.ux-dx*f.uz)<f.b-IN)return f.tag;}else if(dx*dx+dz*dz<(f.r-IN)**2)return f.tag;}return null;};
  const near=(x,z,m)=>{for(const f of G.get(Math.floor(x/8)+','+Math.floor(z/8))||[]){const dx=x-f.x,dz=z-f.z;
    if(f.a){if(Math.abs(dx*f.ux+dz*f.uz)<f.a+m&&Math.abs(dz*f.ux-dx*f.uz)<f.b+m)return true;}else if(dx*dx+dz*dz<(f.r+m)**2)return true;}return false;};
  // two spots per hedge street (its longest street-file hedges), the two model houses, then the three 40 m cells with the most hedge and bush pieces
  const places=[];
  for(const slug of['gintaro','zvyryno','jurbarko']){const S=T.STREETS.find(s=>s.slug===slug);if(!S)continue;
    const fs=(S.fences||[]).filter(f=>f.style==='hedge').map(f=>f.ll.map(q=>T.LL(...q))).sort((a,b)=>b.length-a.length).slice(0,2);
    for(const l of fs){const m=l[Math.floor(l.length/2)];places.push([slug,m[0],m[1]]);}}
  T.houseWalls.forEach((w,i)=>{if(w.length)places.push([i?'aivaras house':'gvidas house',w[0][0],w[0][1]]);});
  {const D=new Map();for(const l of G.values())for(const f of l){const k=Math.floor(f.x/40)+','+Math.floor(f.z/40);D.set(k,(D.get(k)||0)+1);}
    const top=[...D].sort((a,b)=>b[1]-a[1]);for(const[k]of top){if(places.length>=11)break;const[i,j]=k.split(',').map(Number),x=i*40+20,z=j*40+20;
      if(places.some(q=>Math.hypot(q[1]-x,q[2]-z)<80))continue;places.push(['dense '+k,x,z]);}}
  if(P.mode==='car')T.enterExit();
  const tab={},ev={},stuck={},seen=new Set();let samples=0,walkS=0,walkD=0,still=0,stillNear=0,walkers=0;
  for(const[name,x,z]of places){P.x=x;P.z=z;T.resetToRoad();for(const q of T.peds){q.mode='hide';q.lead=null;q.grp=null;}
    const mark=new Map(),last=new Map();
    for(let f=0,N=Math.round(secs*30);f<N;f++){
      T.updateTraffic(1/30);T.updatePeople(1/30);T.updateExtra(1/30);
      T.peds.forEach((q,i)=>{if(q.mode==='hide'||q.mode==='sit'||q.mode==='goto'&&q.then==='hide'||!__D[i]){last.delete(q);mark.delete(q);return;}samples++;seen.add(q);
        const w=inside(__D[i][0],__D[i][1]);
        if(w){const k=w+' | '+q.mode+(q.lead?'+follow':'');tab[k]=(tab[k]||0)+1;if(last.get(q)!==w){last.set(q,w);ev[k]=(ev[k]||0)+1;}}else last.delete(q);
        // every 5 s: how far each plain walker got since the last mark (walking the whole time)
        if(f%150===0){const m=mark.get(q);
          if(m&&m.mode==='walk'&&q.mode==='walk'&&!q.lead){const d=Math.hypot(q.x-m.x,q.z-m.z);walkers++;walkS+=d;
            if(d<.5){still++;const n=near(q.x,q.z,.6);if(n)stillNear++;const k=name+(n?' near bush':'');stuck[k]=(stuck[k]||0)+1;}}
          mark.set(q,{x:q.x,z:q.z,mode:q.mode,e:q.e});}});}}
  return{footprints:count,places:places.map(q=>q[0]),samples,people:seen.size,through:Object.values(tab).reduce((a,b)=>a+b,0),frames:tab,events:ev,
    walk:{checks:walkers,meanSpeed:+(walkS/Math.max(1,walkers)/5).toFixed(2),still,stillNear,stuck}};},+secs);
console.log('footprints',JSON.stringify(r.footprints),'places',JSON.stringify(r.places));
check('footprints found (hedge pieces, bushes, thujas, house-model boxes)',r.footprints.hedge>500&&r.footprints.bush>20&&r.footprints.thuja>20&&r.footprints.house>2,r.footprints);
check('nobody drawn inside a bush, hedge or thuja',r.through===0,{samples:r.samples,people:r.people,through:r.through,frames:r.frames,events:r.events});
check('walkers keep moving (mean > 0.8 m/s over 5 s)',r.walk.meanSpeed>.8,r.walk);
check('no walker wedged against a bush or hedge for 5 s',r.walk.stillNear===0,r.walk);
check('enough people sampled',r.samples>20000,{samples:r.samples,people:r.people});
check('no page errors',errs.length===0,errs.slice(0,5));
await b.close();fs.unlinkSync(html);
if(fails){console.log(fails+' failed');process.exit(1);}
console.log('all passed');
