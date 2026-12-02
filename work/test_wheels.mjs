// wheels: node test_wheels.mjs page.html   (Metal; exits 1 on a failed check)
// Tyres on the drawn ground: every parked car and every car standing on the Maxima lot at load, traffic by the kerbs while it
// drives, and the player's own car at rest in road dips, on crests and by the kerb; lowest drawn tyre vertex against the QA
// height map of the drawn surface (qa/wheels.page.js), within 2 cm; and every parked car stands as syncCar would put it, so
// taking one (takepark) starts the real car where the parked one stood.
import fs from 'fs';import {openGame} from './qa/lib.mjs';
const g=await openGame(process.argv[2]);
let fails=0;const check=(name,ok,info)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));if(!ok)fails++;};
await g.x(fs.readFileSync(new URL('qa/wheels.page.js',import.meta.url),'utf8'));
await g.x(`(()=>{QA.foot();QA.env(13,'clear');})()`);
const row=`r=>({id:r.id,state:r.state,model:r.model,place:r.place,x:Math.round(r.x),z:Math.round(r.z),d:r.W.map(w=>w&&w.d)})`;
const rows=await g.x(`(()=>{const lot=new Set(world.cars.filter(c=>!c.ai&&!c.cop&&c!==player.car&&world.lotPoly&&pip(c.x,c.z,world.lotPoly)).map(c=>'c'+world.cars.indexOf(c)));
  return WH.measure(['parked','left']).filter(r=>r.state==='parked'||lot.has(r.id)).map(${row});})()`);
const off=r=>r.d.some(d=>d!=null&&Math.abs(d)>.02),cm=r=>r.d.map(d=>d==null?null:Math.round(d*1000)/10);
const sum=l=>{const o=l.filter(off);return{n:l.length,off:o.length,unmeasured:l.filter(r=>r.d.filter(d=>d!=null).length<4).length,worst:o.sort((a,b)=>Math.max(...b.d.map(Math.abs))-Math.max(...a.d.map(Math.abs))).slice(0,8).map(r=>[r.id,r.model,r.place,r.x,r.z,cm(r)])};};
const median=l=>{const w=l.flatMap(r=>r.d.filter(d=>d!=null)).sort((a,b)=>a-b);return w[w.length>>1];};
const P=rows.filter(r=>r.state==='parked'),L=rows.filter(r=>r.state!=='parked');
// 59 of 1067 parked cars keep a tyre more than 2 cm off (wheels2 2026-12-02, on the fixed build, each listed with its reason in
// work/v92/wheels2-2026-12-02/allowance.txt), every one on ground that W.surf reads as drawn: 47 rigid cars whose wheels stand on
// surfaces 2-20 cm apart (a ribbon edge, a kerb, a lot or yard edge, a stone strip; syncCar gives one plane), 10 tyres across a
// step edge (the drawn top under the tyre is the higher side, W.surf at its centre the lower), 2 rigid cars on level ground under
// their wheels where one of syncCar's mid-side points falls on a different surface. The median wheel guards against a
// systematic offset (v91: -3.4 cm).
const ALLOW=59,med=median(P);
check('parkedTyresOnDrawnGround',P.length>900&&P.filter(off).length<=ALLOW&&Math.abs(med)<.005,{medianCm:Math.round(med*1000)/10,...sum(P)});
check('lotCarsTyresOnDrawnGround',L.length>20&&!L.some(off),sum(L));
const pose=await g.x(`(()=>{const o={g:new THREE.Object3D(),spin:0,steer:0},q=new THREE.Quaternion();o.g.userData.wheels=[];let n=0,dy=0,da=0,w=null;
  for(const c of PARKED.cars){o.x=o.wx=c.x;o.z=o.wz=c.z;o.h=c.h;syncCar(o);const y=Math.abs(o.g.position.y-c.y),a=o.g.quaternion.angleTo(c.q||q.setFromAxisAngle(Y_AXIS,c.h))*180/Math.PI;
    if(y>.005||a>.2){n++;if(!w||y*100>w.dy)w={x:Math.round(c.x),z:Math.round(c.z),dy:Math.round(y*1000)/10};}dy=Math.max(dy,y);da=Math.max(da,a);}
  return{cars:PARKED.cars.length,apart:n,maxDyCm:Math.round(dy*1000)/10,maxDegrees:Math.round(da*100)/100,worst:w};})()`);
check('parkedStandAsSyncCar',pose.cars>900&&!pose.apart,pose);
// traffic driving round six junctions, sampled every 2 s: the cars whose centre is outside the road edge but within 2.2 m of it
// (turning, pulling in, a junction mouth) and the cars on the road
const stands=await g.x(`(()=>{const n=[...world.graph.values()].filter(q=>q.out.length>=3);return[0,1,2,3,4,5].map(i=>{const q=n[Math.floor(i*n.length/6)];return[q.x,q.z];});})()`);
const T=[];
for(const s of stands){await g.x(`(()=>{player.x=${s[0]}+3;player.z=${s[1]}+3;QA.step(240);})()`);
  for(let k=0;k<5;k++){await g.x('QA.step(120)');T.push(...await g.x(`WH.measure(['traffic']).filter(r=>r.W.every(w=>w&&w.d!=null)).map(r=>({...(${row})(r),W:r.W.map(w=>[w.x,w.z,w.drawn,w.tyre-w.aim,w.aim])}))`));}}
// per car the mean of its four wheels: a car riding on a surface that is not drawn there (the old .14 pavement band) is off as a
// whole; a single wheel off at a ribbon edge is the sprung wheel at its travel limit or the tyre a few cm across the edge
const mean=r=>r.d.reduce((a,b)=>a+b,0)/4,cars=l=>{const m=l.map(mean).sort((a,b)=>a-b),q=p=>Math.round(m[Math.min(m.length-1,Math.floor(p*m.length))]*1000)/10;
  return{n:l.length,p5:q(.05),p50:q(.5),p95:q(.95),up:m.filter(v=>v>.02).length,in:m.filter(v=>v<-.02).length,anyWheelOff:l.filter(off).length,
    worst:[...l].sort((a,b)=>Math.abs(mean(b))-Math.abs(mean(a))).slice(0,6).map(r=>[r.id,r.model,r.x,r.z,cm(r)])};};
// at the kerb, the cases the parked allowance knows are left out: a rigid car across a ribbon, kerb or step edge (its four
// tyre spots drawn, or read by W.surf, at heights no one plane fits within 2 cm) and a car in the air or with a wheel at its
// spring travel limit (a tyre more than 2 cm off the height the car code aims it at)
const twist=(r,k=2)=>{const P=r.W.map(w=>[w[0],w[1],w[k]]),mx=P.reduce((a,w)=>a+w[0],0)/4,mz=P.reduce((a,w)=>a+w[1],0)/4,my=P.reduce((a,w)=>a+w[2],0)/4;let xx=0,xz=0,zz=0,xy=0,zy=0;
  for(const[x,z,y]of P){xx+=(x-mx)**2;xz+=(x-mx)*(z-mz);zz+=(z-mz)**2;xy+=(x-mx)*(y-my);zy+=(z-mz)*(y-my);}
  const D=xx*zz-xz*xz||1,a=(xy*zz-zy*xz)/D,b=(zy*xx-xy*xz)/D;return Math.max(...P.map(([x,z,y])=>Math.abs(y-my-a*(x-mx)-b*(z-mz))));};
const KS=T.filter(r=>r.place==='kerbside'),edge=r=>Math.max(twist(r),twist(r,4))>.02,KX=KS.filter(r=>!edge(r)&&r.W.every(w=>Math.abs(w[3])<=.02));
const K={...cars(KX),of:KS.length,acrossEdge:KS.filter(edge).length,offAim:KS.filter(r=>r.W.some(w=>Math.abs(w[3])>.02)).length},R=cars(T.filter(r=>/^road/.test(r.place)));
check('trafficAtKerbsTyresOnDrawnGround',K.n>=10&&Math.abs(K.p50)<1&&K.up+K.in<=K.n*.1,K);
check('trafficOnRoadsTyresOnDrawnGround',R.n>=100&&Math.abs(R.p50)<1&&R.p95<2.5&&R.up+R.in<=R.n*.08,R);
// the player's car (in with E) at rest in the three deepest dips and on the three sharpest crests of the paved streets, and
// pulled in by three junction mouths
const spots=await g.x(`(()=>{const W=world,B=W.box,seen=new Set(),mids=[];
  for(let x=B.minX;x<B.maxX;x+=25)for(let z=B.minZ;z<B.maxZ;z+=25)for(const s of W.roadSegs(x,z)){const r=s[4];if(seen.has(r))continue;seen.add(r);if(r.cls>3||r.unpaved)continue;
    for(let i=0;i<r.pts.length-1;i++){const a=r.pts[i],b=r.pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let t=5;t<L-5;t+=5){const x=a[0]+(b[0]-a[0])*t/L,z=a[1]+(b[1]-a[1])*t/L,h=Math.atan2(b[0]-a[0],b[1]-a[1]),fx=Math.sin(h),fz=Math.cos(h);if(Math.hypot(x-CENTRE[0],z-CENTRE[1])>2000)continue;
        mids.push({x,z,h,r,bd:GY(x,z)-(GY(x+fx*6,z+fz*6)+GY(x-fx*6,z-fz*6))/2});}}}
  const pick=(l,n,key,kind)=>{const o=[];for(const q of [...l].sort((a,b)=>key(b)-key(a))){if(o.length>=n)break;if(o.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<120))continue;o.push({x:q.x,z:q.z,h:q.h,kind});}return o;};
  // by the kerb where no pavement is drawn (pavements stop short of junctions): the car's centre 1.2 m outside the road edge
  // within 7 m of a junction node, clear of every other road, lot and building
  const J=[...W.graph.values()].filter(n=>n.out.length>=3),kerb=[];
  for(const q of mids){if(kerb.length>=3)break;if(!q.r.pave||q.r.cls>2||!J.some(n=>Math.hypot(n.x-q.x,n.z-q.z)<7))continue;
    for(const sd of[1,-1]){const o=(q.r.w/2+1.2)*sd,x=q.x+Math.cos(q.h)*o,z=q.z-Math.sin(q.h)*o;
      if(W.inBuilding(x,z)||(W.lots||[]).some(R=>Math.abs((x-R.cx)*R.ux+(z-R.cz)*R.uz)<R.L/2+3&&Math.abs((x-R.cx)*R.vx+(z-R.cz)*R.vz)<R.W/2+3))continue;
      if(W.roadSegs(x,z).some(s=>{const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1);return s[4]!==q.r&&Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)<s[4].w/2+3;}))continue;
      if(kerb.some(p=>Math.hypot(p.x-x,p.z-z)<120))continue;kerb.push({x,z,h:q.h,kind:'kerb'});break;}}
  return[...pick(mids,3,q=>-q.bd,'dip'),...pick(mids,3,q=>q.bd,'crest'),...kerb];})()`);
await g.x(`(()=>{const P=PARKED.cars;let c=P[0],bd=1e9;for(const q of P){const d=Math.hypot(q.x-CENTRE[0],q.z-CENTRE[1]);if(d<bd){bd=d;c=q;}}
  player.x=c.x+Math.cos(c.h)*2.4;player.z=c.z-Math.sin(c.h)*2.4;player.h=c.h+Math.PI/2;QA.step(20);})()`);
await g.p.keyboard.press('KeyE');
for(let i=0;i<60;i++){await g.x('QA.step(10)');if(await g.x("player.mode==='car'&&!CE.ph"))break;}
const S=[];
if(await g.x("player.mode==='car'"))for(const s of spots){
  await g.x(`(()=>{const c=player.car;c.x=${s.x};c.z=${s.z};c.h=c.trav=${s.h};c.speed=0;c.ride=null;c.wx=c.x;c.wz=c.z;syncCar(c);player.x=c.x;player.z=c.z;player.h=c.h;QA.step(120);})()`);
  S.push(...(await g.x(`WH.measure(['player']).map(${row})`)).map(r=>({...r,spot:s.kind})));}
for(const k of['dip','crest','kerb']){const l=S.filter(r=>r.spot===k);check('playerCarAtRest_'+k,l.length===spots.filter(s=>s.kind===k).length&&l.length>0&&!l.some(off),{n:l.length,cars:l.map(r=>[r.x,r.z,cm(r)])});}
check('noPageErrors',!g.errs.length,g.errs.slice(0,3));
await g.close();process.exit(fails?1:0);
