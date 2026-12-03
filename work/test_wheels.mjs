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
const enterCar=async()=>{await g.x(`(()=>{const P=PARKED.cars;let c=P[0],bd=1e9;for(const q of P){const d=Math.hypot(q.x-CENTRE[0],q.z-CENTRE[1]);if(d<bd){bd=d;c=q;}}
  player.x=c.x+Math.cos(c.h)*2.4;player.z=c.z-Math.sin(c.h)*2.4;player.h=c.h+Math.PI/2;QA.step(20);})()`);
  await g.p.keyboard.press('KeyE');
  for(let i=0;i<60;i++){await g.x('QA.step(10)');if(await g.x("player.mode==='car'&&!CE.ph"))break;}};
await enterCar();
const S=[];
if(await g.x("player.mode==='car'"))for(const s of spots){
  await g.x(`(()=>{const c=player.car;c.x=${s.x};c.z=${s.z};c.h=c.trav=${s.h};c.speed=0;c.ride=null;c.wx=c.x;c.wz=c.z;syncCar(c);player.x=c.x;player.z=c.z;player.h=c.h;QA.step(120);})()`);
  S.push(...(await g.x(`WH.measure(['player']).map(${row})`)).map(r=>({...r,spot:s.kind})));}
for(const k of['dip','crest','kerb']){const l=S.filter(r=>r.spot===k);check('playerCarAtRest_'+k,l.length===spots.filter(s=>s.kind===k).length&&l.length>0&&!l.some(off),{n:l.length,cars:l.map(r=>[r.x,r.z,cm(r)])});}
// world.surf along every car road's centre line every 0.5 m: no step over 15 cm between neighbours. The 5 left (valley
// 2026-12-02) are where a road's 8 m ribbon chord sags 12-23 cm under GY beside the round join of the next point or road, which
// is drawn on GY: service roads at (-252,-1647) and (1841,1935), Prabaudos g. at (1237,1582), Rožių g. onto the dam crest at
// (541,1) and Sukuriškių g. over the dam's foot at (678,1045). HEAD 03a4d3d had 24, 19 of them along the Prabaudos g. pond.
const steps=await g.x(`(()=>{const R=new Set(),o=[];for(let x=-3000;x<=3000;x+=30)for(let z=-3000;z<=3000;z+=30)for(const s of world.roadSegs(x,z))if(s[4].cls<=3)R.add(s[4]);
  for(const r of R){const P=r.pts;let prev=null;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let t=i?.5-(prev?prev.rem:0):0;t<=L;t+=.5){const x=a[0]+(b[0]-a[0])*t/L,z=a[1]+(b[1]-a[1])*t/L,s=world.surf(x,z);
      if(prev&&Math.abs(s-prev.s)>.15)o.push([Math.round(x),Math.round(z),+(s-prev.s).toFixed(2)]);prev={s,rem:L-t};}}}return{roads:R.size,steps:o};})()`);
check('noSurfStepsOnCarRoads',steps.roads>500&&steps.steps.length<=5,steps);
// the player's car driven through the Prabaudos g. pond stretch (x 1519-1592) both ways at up to 9 m/s, from level road 45-70 m
// out: never rolled 25 degrees and still moving at the far end (HEAD 03a4d3d ended on its side at 1524,1765 coming from the west).
// Traffic and the police patrol within 40 m of the car (IDM_LOOK) go, before and on every frame of the drive: traffic covers up
// to 330 m in 25 s, so a clear at the start would not hold. A traffic car stopped 2-4.5 m ahead held the car under 1.2 m/s for
// 8 s, feel.js stuckCheck's resetToRoad turned it round on the nearest node, and the driver below ran it into the pond or down
// the west bank (v92 2026-12-03)
await g.x(`window.dropAI=(x,z,r,keep)=>{for(const o of world.cars.slice())if(o!==keep&&o!==player.car&&(o.ai||o===PW.patrol)&&Math.hypot(o.x-x,o.z-z)<r){world.cars.splice(world.cars.indexOf(o),1);worldGroup.remove(o.g);}}`);
for(const [nm,from,to] of[['fromWest',[1518,1712],[1625,1830]],['fromEast',[1645,1848],[1515,1730]]]){
  if(!await g.x("player.mode==='car'&&!!player.car"))await enterCar();
  const r=await g.x(`(()=>{const roads=new Set();for(let x=1480;x<=1680;x+=15)for(let z=1680;z<=1880;z+=15)for(const s of world.roadSegs(x,z))if(s[4].t&&s[4].t.name==='Prabaudos g.')roads.add(s[4]);
    const L=[...roads].map(r=>r.pts),near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.5;let ch=L.shift();
    for(let k=0;k<20&&L.length;k++){const i=L.findIndex(p=>near(p[0],ch[ch.length-1])||near(p[p.length-1],ch[ch.length-1])||near(p[0],ch[0])||near(p[p.length-1],ch[0]));if(i<0)break;let p=L.splice(i,1)[0];
      if(near(p[0],ch[ch.length-1]))ch=ch.concat(p.slice(1));else if(near(p[p.length-1],ch[ch.length-1]))ch=ch.concat([...p].reverse().slice(1));else if(near(p[p.length-1],ch[0]))ch=p.slice(0,-1).concat(ch);else ch=[...p].reverse().slice(0,-1).concat(ch);}
    const S=[];for(let i=0;i<ch.length-1;i++){const a=ch[i],b=ch[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0;t<l;t+=.5)S.push([a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l]);}
    const at=q=>{let k=0,bd=1e9;S.forEach((p,i)=>{const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<bd){bd=d;k=i;}});return k;},i0=at(${JSON.stringify(from)}),i1=at(${JSON.stringify(to)}),dir=i1>i0?1:-1;
    const c=player.car,p=S[i0],q=S[i0+dir*4];c.x=c.wx=p[0];c.z=c.wz=p[1];c.h=c.trav=Math.atan2(q[0]-p[0],q[1]-p[1]);c.speed=0;c.ride=null;c.steer=0;syncCar(c);player.x=c.x;player.z=c.z;player.h=c.h;dropAI(c.x,c.z,40);QA.step(60);
    const tilt=()=>{const Q=c.g.quaternion,r=new THREE.Vector3(1,0,0).applyQuaternion(Q),f=new THREE.Vector3(0,0,1).applyQuaternion(Q);return[Math.asin(r.y)*57.3,Math.asin(f.y)*57.3];};
    const start={x:+c.x.toFixed(1),z:+c.z.toFixed(1),slope:+((GY(q[0],q[1])-GY(p[0],p[1]))/2).toFixed(3),tilt:tilt().map(v=>+v.toFixed(1))};let j=i0,roll=0,pitch=0,n=0;
    for(;n<2400&&(j-i1)*dir<0;n++){KEY.KeyW=c.speed<9;let b=1e9;for(let t=Math.max(0,j-40);t<Math.min(S.length,j+40);t++){const d=Math.hypot(S[t][0]-c.x,S[t][1]-c.z);if(d<b){b=d;j=t;}}
      const T=S[Math.max(0,Math.min(S.length-1,j+dir*12))];let e=Math.atan2(T[0]-c.x,T[1]-c.z)-c.h;e=Math.atan2(Math.sin(e),Math.cos(e));c.h+=Math.max(-.02,Math.min(.02,e));dropAI(c.x,c.z,40);QA.step(1);
      const[a,b2]=tilt();if(Math.abs(a)>Math.abs(roll))roll=a;if(Math.abs(b2)>Math.abs(pitch))pitch=b2;}
    KEY.KeyW=false;return{n:S.length,start,frames:n,reached:(j-i1)*dir>=0,end:[+c.x.toFixed(1),+c.z.toFixed(1)],speed:+c.speed.toFixed(1),maxRollDeg:+roll.toFixed(1),maxPitchDeg:+pitch.toFixed(1)};})()`);
  check('valleyDrive_'+nm,r.reached&&Math.abs(r.maxRollDeg)<25&&Math.abs(r.speed)>2,r);}
// the police patrol sent up Prabaudos g. from the south to a goal at the pond's west end (the way the v92 roll probe saw it go): it
// gets there, no AI car within 150 m rolls over 25 degrees for more than 2 s on the way and the patrol is not wrecked (v92: it cut
// straight for the goal, down the 1:2 face onto the pond's edge, where GY stands 3.5 m over the shore, was thrown 13 m up and
// tumbled there for good); then a wreck tossed up spinning there (kick 4 m/s up, 8 rad/s roll; 1.7 s in the air) is at rest from
// 4 s: centre of mass at most 1.2 m over the ground (on its roof .9 m), turned under 2 degrees between 4 and 7 s (v92: thrown 30 m up)
// (the player's car, left on Prabaudos g. by valleyDrive, is moved off it first: the patrol queued behind it). A patrol already
// out goes, so the check starts from a new one (one was found dead on Prabaudos g. after the drives). Traffic within the
// 150 m goes at the start (a traffic car on its roof at the goal from before the check), and traffic within 40 m of the patrol on
// every frame: an oncoming traffic car on the narrow road nose to nose with it held it under 2 m/s, backing up and crawling, for the 25 s
const pond=await g.x(`(()=>{const pc=player.car;QA.foot();if(pc){pc.x=pc.wx=world.start[0];pc.z=pc.wz=world.start[1];pc.ride=null;syncCar(pc);}player.x=1553;player.z=1772;player.h=0;heat=0;showWanted();if(PW.patrol){world.cars.splice(world.cars.indexOf(PW.patrol),1);worldGroup.remove(PW.patrol.g);PW.patrol=null;}PW.patrolT=0;for(let i=0;i<900&&!PW.patrol;i++)QA.step(1);
  const c=PW.patrol;if(!c)return{err:'no patrol'};const a=world.graph.get('1542'),b=world.graph.get('1543');c.x=c.px=c.wx=a.x;c.z=c.pz=c.wz=a.z;c.h=Math.atan2(b.x-a.x,b.z-a.z);c.speed=0;c.ride=null;c.nk='1542';
  pwGoal(c,'33667');c.goalT=60;syncCar(c);const goal=c.goal;dropAI(1530,1750,150,c);
  const roll=o=>{const Q=o.g.quaternion,r=new THREE.Vector3(1,0,0).applyQuaternion(Q),u=new THREE.Vector3(0,1,0).applyQuaternion(Q);return Math.atan2(r.y,u.y)*57.3;},run=new Map();let worst=0,wc=null,pr=0;
  let n=0;for(;n<1500&&c.goal===goal;n++){dropAI(c.x,c.z,40,c);QA.step(1);for(const o of world.cars){if(o===player.car||!(o.ai||o.cop||o===c)||Math.hypot(o.x-1530,o.z-1750)>150)continue;
    const t=Math.abs(roll(o))>25?(run.get(o)||0)+1/60:0;run.set(o,t);if(o===c)pr=Math.max(pr,Math.abs(roll(o)));if(t>worst){worst=t;wc=[o===c?'patrol':o.cop?'cop':'ai',+o.x.toFixed(1),+o.z.toFixed(1),+roll(o).toFixed(0)];}}}
  const A={reachedGoalS:c.goal===goal?null:+(n/60).toFixed(1),over25s:+worst.toFixed(2),car:wc,patrolMaxRollDeg:+pr.toFixed(1),patrolDead:!!c.dead,patrolAt:[+c.x.toFixed(1),+c.z.toFixed(1)]};
  if(!world.cars.includes(c))return{...A,err:'patrol gone'};
  c.x=1523.4;c.z=1753;c.h=.143;c.speed=0;c.ride=null;c.hp=0;syncCar(c);kick(c,4,-2,8);
  const cg=()=>c.ride.y-GY(c.x,c.z)-world.surf(c.x,c.z);let hi=0,q3=null;
  for(let n=1;n<=420;n++){QA.step(1);if(n===240)q3=c.g.quaternion.clone();if(n>=240)hi=Math.max(hi,cg());}
  return{...A,wreck:{cgOverGroundM:+hi.toFixed(2),turnedDeg:+(q3.angleTo(c.g.quaternion)*57.3).toFixed(1),dead:!!c.dead,at:[+c.x.toFixed(1),+c.z.toFixed(1)]}};})()`);
check('pondPatrolAndWreck',!pond.err&&pond.reachedGoalS&&pond.over25s<=2&&!pond.patrolDead&&pond.wreck.cgOverGroundM<=1.2&&pond.wreck.turnedDeg<2,pond);
// traffic brakes for the stunt kickers as for a bump: at every kicker, either way, a car at its foot may go at most D3.VB.car + .5 m/s;
// and a traffic car under the traffic speed rule (d3AI at its cruise), driven by hand 1.4 or 1.75 m off Gedimino g.'s centre over
// kicker s3 (692.9,511.15), rolls under 30 degrees. Its outer wheels on the kicker's side slope give 22 and 27 degrees even at a
// crawl (the kicker as drawn since v88); 2be2c08 takes it at its 12.1 m/s cruise, 31 degrees, and v91 at 13.7 m/s 1.75 m off
// lands on its side, as the town probe's traffic car did there
const kick=await g.x(`(()=>{const caps=SJ.sites.flatMap(s=>[1,-1].map(d=>+d3Cap({x:s.x-s.ux*d*(SJ_HALF+.5),z:s.z-s.uz*d*(SJ_HALF+.5),h:Math.atan2(s.ux*d,s.uz*d)},D3.VB.car).toFixed(1)));
  const c=world.cars.find(c=>c.ai&&!c.cop),k=[c.x,c.z,c.h,c.speed],A=[660,485],B=[771,575],L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L,o=[];
  for(const off of[1.4,1.75]){const px=-uz*off,pz=ux*off;c.x=A[0]+px;c.z=A[1]+pz;c.h=Math.atan2(ux,uz);c.speed=c.ai.cruise;c.ride=null;c.steer=0;syncCar(c);let mx=0,vk=0;
    for(let f=0;f<2400&&(c.x-A[0])*ux+(c.z-A[1])*uz<70;f++){c.speed=Math.max(.5,c.speed+d3AI(c,c.ai.cruise,1/60));const s=(c.x-A[0])*ux+(c.z-A[1])*uz,tx=A[0]+ux*(s+8)+px,tz=A[1]+uz*(s+8)+pz;
      let e=Math.atan2(tx-c.x,tz-c.z)-c.h;e=Math.atan2(Math.sin(e),Math.cos(e));c.h+=clamp(e,-.03,.03);c.x+=Math.sin(c.h)*c.speed/60;c.z+=Math.cos(c.h)*c.speed/60;syncCar(c);ride(c,1/60);
      if(Math.abs(c.ride.r)>Math.abs(mx))mx=c.ride.r;if(sjH(c.x,c.z)>0)vk=Math.max(vk,c.speed);}
    o.push({off,maxRollDeg:+(mx*57.3).toFixed(1),maxSpeedOnKicker:+vk.toFixed(1)});}
  [c.x,c.z,c.h,c.speed]=k;c.ride=null;syncCar(c);return{vb:D3.VB.car,caps,cruise:c.ai.cruise,s3:o};})()`);
check('trafficSlowsForKickers',kick.caps.length>=16&&Math.max(...kick.caps)<=kick.vb+.5&&kick.s3.every(r=>Math.abs(r.maxRollDeg)<30),kick);
// the player's car driven at 3 m/s off the bank into the Pašlaitės pond's shallows at (855.4,1564), where GY inside the water
// stands 1.2 m over the shore: it never hangs with all four wheels held out of the step (ride's wl) for over 1 s, nor with its centre
// of mass under the ground under its centre for over .5 s (2be2c08: all four held out for 6.8 s, centre of mass under GY 6.9 s,
// the car 'in the air' to swim's water rule, which never took it; it sat drawn on the pond's bed with its roof at the surface)
if(!await g.x("player.mode==='car'&&!!player.car"))await enterCar();
const shal=await g.x(`(()=>{const c=player.car;for(const k in KEY)KEY[k]=false;c.x=c.wx=862.15;c.z=c.wz=1559.68;c.h=c.trav=-.995;c.speed=0;c.steer=0;c.ride=null;syncCar(c);player.x=c.x;player.z=c.z;QA.step(30);
  let held=0,under=0,mh=0,mu=0,sw=null;for(let n=0;n<600;n++){KEY.KeyW=n<240&&c.speed<3;QA.step(1);if(c.sw){sw=+(n/60).toFixed(2);break;}const s=c.ride;
    held=s.wl&&s.wl[0]&&s.wl[1]&&s.wl[2]&&s.wl[3]?held+1:0;under=s.y<GY(c.x,c.z)+world.surf(c.x,c.z)?under+1:0;mh=Math.max(mh,held);mu=Math.max(mu,under);}
  KEY.KeyW=false;return{heldS:+(mh/60).toFixed(2),underS:+(mu/60).toFixed(2),waterRuleAtS:sw,at:[+c.x.toFixed(1),+c.z.toFixed(1)]};})()`);
check('playerCarIntoPondShallows',shal.heldS<=1&&shal.underS<=.5,shal);
check('noPageErrors',!g.errs.length,g.errs.slice(0,3));
await g.close();process.exit(fails?1:0);
