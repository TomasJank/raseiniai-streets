// terrain2: dams on tilted ponds, stream banks that meet the lawn, landmark models on their ground (research/reports/terrain2.md)
// node test_terrain2.mjs page.html [before.html]   (exits 1 on a failed check; writes _terrain2*.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,base]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,o='function drawMini(){';
const MEASURE=`(()=>{
const R={};
// a mesh's highest surface at (x,z) (NaN where it has none), through an 8 m grid of its triangles
const S0=o=>{const C=8,g=o.geometry,P=g.attributes.position,I=g.index,n=(I?I.count:P.count)/3,v=new THREE.Vector3(),T=new Float32Array(n*9),grid=new Map();o.updateMatrixWorld(true);
  for(let t=0;t<n;t++){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let q=0;q<3;q++){v.fromBufferAttribute(P,I?I.getX(t*3+q):t*3+q).applyMatrix4(o.matrixWorld);T.set([v.x,v.y,v.z],t*9+q*3);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);z0=Math.min(z0,v.z);z1=Math.max(z1,v.z);}
    if(x1-x0>200||z1-z0>200||x1-x0<1e-4&&z1-z0<1e-4)continue;
    for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=i*100003+j;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(t);}}
  return(x,z)=>{const l=grid.get(Math.floor(x/C)*100003+Math.floor(z/C));let y=NaN;if(!l)return y;
    for(const t of l){const b=t*9,ax=T[b],az=T[b+2],bx=T[b+3],bz=T[b+5],cx=T[b+6],cz=T[b+8],d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)continue;
      const l0=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,l1=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,l2=1-l0-l1;if(l0<-1e-6||l1<-1e-6||l2<-1e-6)continue;const h=l0*T[b+1]+l1*T[b+4]+l2*T[b+7];if(!(h<=y))y=h;}
    return y;};};
const GRS=worldGroup.children.filter(o=>o.isMesh&&o.userData.grass).map(S0),grs='g';
const top=(ms,x,z)=>{if(ms!==grs)return ms(x,z);let y=NaN;for(const f of GRS){const h=f(x,z);if(h===h&&!(h<=y))y=h;}return y;};
const shore=(b,f)=>{for(const r of[b.p,...b.H])for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.5)continue;
  let nx=(c[1]-a[1])/L,nz=-(c[0]-a[0])/L;const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if(water3At(mx+nx*1.5,mz+nz*1.5)){nx=-nx;nz=-nz;}
  for(let j=0;j<Math.max(1,Math.ceil(L/6));j++){const t=(j+.5)/Math.ceil(L/6);f(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,nx,nz);}}};
const tilted=typeof T2!=='undefined'?T2.list:[];
// every pond whose shore spans more than 1.5 m (of the raw DEM): its level against the median shore, its banks and dams
{const G=typeof T2!=='undefined'?T2.G:(world.gy0||GY),L=[];let steep=0,samp=0,cliff=0,crown=0,crownBad=0,gnd=0,gndBad=0;
 for(const b of world.w3.filter(b=>b.L!=null)){const ys=[];shore(b,(x,z)=>ys.push(G(x,z)));ys.sort((u,v)=>u-v);if(ys[ys.length-1]-ys[0]<=1.5)continue;
  const D=tilted.find(q=>q.bb.join()===b.bb.join()),med=D?D.Lt:ys[ys.length>>1];
  L.push({c:[Math.round((b.bb[0]+b.bb[2])/2),Math.round((b.bb[1]+b.bb[3])/2)],L:+b.L.toFixed(2),med:+med.toFixed(2),lo:+ys[0].toFixed(2),dam:D?+(D.Lc-D.lo).toFixed(2):0});
  shore(b,(x,z,nx,nz)=>{if(world.inBuilding(x+nx*4,z+nz*4)||[1,2,4].some(d=>water3At(x+nx*d,z+nz*d)))return;samp++;
   // the bank 4 m in: no higher than a 1:2 slope from the water (a road or yard there would stand on a cliff)
   const h4=GY(x+nx*4,z+nz*4)-b.L;if(h4>2.3)cliff++;if(GY(x+nx,z+nz)-b.L>.75)steep++;
   if(D&&D.dam&&G(x+nx*(D.di+1.5),z+nz*(D.di+1.5))<D.Lc-.3){crown++;if(Math.abs(GY(x+nx*(D.di+1.5),z+nz*(D.di+1.5))-D.Lc)>.08)crownBad++;}
   for(const d of[1,2.5,4,7]){const y=top(grs,x+nx*d,z+nz*d);if(y!==y)continue;gnd++;if(Math.abs(y-GY(x+nx*d,z+nz*d))>.2)gndBad++;}});}
 R.tilted={n:L.length,ponds:L.sort((a,b)=>b.dam-a.dam).slice(0,8),samp,cliff,steep,crown,crownBad,gnd,gndBad,
   offMedian:L.filter(q=>q.med-q.lo>.2&&Math.abs(q.L-(q.med-.01))>.03).length};}
// swimming in a dammed pond and climbing out over its dam
if(tilted.length){const D=tilted.find(q=>q.Lc-q.lo>1.5&&q.bb[2]-q.bb[0]>150),b=world.w3.find(q=>q.bb.join()===D.bb.join());let deep=0,out=null;
 shore(b,(x,z,nx,nz)=>{deep=Math.max(deep,swDepth(x-nx*25,z-nz*25));if(out)return;if(T2.G(x+nx*2,z+nz*2)<D.Lc-.5)out={x,z,bank:+(GY(x+nx*1.5,z+nz*1.5)-swLevel(x-nx,z-nz)).toFixed(2)};});
 R.swim={deep:+deep.toFixed(2),out};}
// streams leaving a dam run in a pipe through it, not in a cut
if(tilted.length&&SWG.S){const Q=SWG.S;let n=0;for(let q=0;q<Q.length/8;q++)if(t2DamAt((Q[q*8]+Q[q*8+2])/2,(Q[q*8+1]+Q[q*8+3])/2))n++;R.damCut=n;}
// stream banks against the lawn at the mask's edge and past it (the old outer row stood 3 cm over the ground, inner rows under it);
// the wide cadastre channels keep their outer grass over the ground's pale stripe on purpose
if(world.swChan){const S=SWG.S,B=S0(world.swChan.banks);let n=0,bad=0,worst=0;
 for(let q=0;q<S.length/8;q+=7){const ax=S[q*8],az=S[q*8+1],bx=S[q*8+2],bz=S[q*8+3],l=Math.hypot(bx-ax,bz-az);if(l<.5)continue;const nx=-(bz-az)/l,nz=(bx-ax)/l,hw=S[q*8+6],mx=(ax+bx)/2,mz=(az+bz)/2;if(hw>1.7)continue;
  for(const s of[-1,1])for(const d of[1.95,2.4]){const x=mx+nx*s*(hw+d),z=mz+nz*s*(hw+d),g=top(grs,x,z),k=top(B,x,z);if(g!==g||k!==k||Math.abs(g-k)>1)continue;n++;const e=k-g;worst=Math.max(worst,Math.abs(e));if(e>.03||e<-.08)bad++;}}
 R.banks={n,bad,worst:+worst.toFixed(2),fray:/swVN/.test(grainShader.toString())||!!(SWH.scene.children[1]&&SWH.scene.children[1].geometry.attributes.color)};}
// landmark models: plinths and drops
if(typeof T2!=='undefined'&&T2.models)R.models=T2.models.map(m=>{let hang=0,low=1e9;if(m.plinth){const P=m.plinth.geometry.attributes.position,v=new THREE.Vector3();m.plinth.updateMatrixWorld(true);
  for(let i=0;i<P.count;i+=6){const a=v.fromBufferAttribute(P,i).applyMatrix4(m.plinth.matrixWorld).y,f=new THREE.Vector3().fromBufferAttribute(P,i+5).applyMatrix4(m.plinth.matrixWorld);hang=Math.max(hang,a-f.y);low=Math.min(low,f.y-GY(f.x,f.z));}}
  return{n:m.name,drop:+(m.drop||0).toFixed(2),gap:+(m.gap||0).toFixed(2),quads:m.quads||0,hang:+hang.toFixed(2),under:m.plinth?+low.toFixed(2):null};});
// GY cost beside a dam and away from water
{const t=(x,z)=>{let s=0;const t0=performance.now();for(let i=0;i<2e5;i++)s+=GY(x+(i%97)*.1,z+(i%89)*.1);return +((performance.now()-t0)/2e5*1000).toFixed(3);};
 R.gyUs={dam:t(1620,2140),town:t(0,0)};}
return R;})()`;
const run=async(f,tag)=>{let h=fs.readFileSync(f,'utf8');if(h.split(o).length!==2)throw new Error('hook');const t=dir+'_terrain2_'+tag+'.html';fs.writeFileSync(t,h.replace(o,'window.__ev=s=>eval(s);'+o));
  const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
  const p=await b.newPage({viewport:{width:960,height:540}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+t,{timeout:300000});
  await p.waitForFunction(()=>window.__ev&&__ev('world&&world.cars.length&&document.getElementById("loader").hidden'),null,{timeout:300000});
  // the landmark models stream in after the world is up
  await p.waitForFunction(()=>__ev('typeof T2==="undefined"||!T2.models||T2.models.every(m=>!m.asset||m.drop!=null)'),null,{timeout:60000});
  await p.waitForTimeout(2000);const r=await p.evaluate(s=>__ev(s),MEASURE);await b.close();r.errs=errs;fs.unlinkSync(t);return r;};
if(base)console.log('before',JSON.stringify(await run(base,'base')));
const R=await run(file,'new');console.log('after ',JSON.stringify(R));
let fails=0;const check=(n,ok,v)=>{console.log(ok?'PASS':'FAIL',n,JSON.stringify(v));if(!ok)fails++;};
const T=R.tilted;
check('tiltedPondsAtTheirMedianShore',T.n>=15&&T.offMedian===0&&['1448,2495','1621,1560','-1599,3122'].every(c=>T.ponds.some(q=>q.c.join()===c&&q.dam>1)),{n:T.n,offMedian:T.offMedian,ponds:T.ponds.slice(0,4)});
check('damCrownsFlat',T.crown>100&&T.crownBad<=T.crown*.03,{crown:T.crown,bad:T.crownBad});
check('noCliffsOnTheHighSide',T.cliff===0&&T.steep<=T.samp*.01,{samp:T.samp,cliff:T.cliff,steep:T.steep});
check('groundAsDrawnFollowsGY',T.gndBad<=T.gnd*.02,{n:T.gnd,bad:T.gndBad});
check('swimAndClimbOut',R.swim&&R.swim.deep>1.5&&R.swim.out&&R.swim.out.bank<.9,R.swim);
check('streamsPipedThroughDams',R.damCut===0,{cut:R.damCut});
check('streamBanksMeetTheLawn',R.banks.fray&&R.banks.bad<=R.banks.n*.03,R.banks);
check('modelsOnTheirGround',R.models&&R.models.length>=6&&R.models.every(m=>m.drop<=.6&&m.hang<=1.3&&(m.gap<=.03||m.quads>0)&&(m.under==null||m.under<-.1)),R.models);
check('gyCost',R.gyUs.dam<1.5&&R.gyUs.town<.1,R.gyUs);
check('noPageErrors',!R.errs.length,R.errs.slice(0,3));
console.log(fails?'FAIL '+fails:'PASS');process.exit(fails?1:0);
