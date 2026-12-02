// wheels: node test_wheels.mjs page.html   (Metal; exits 1 on a failed check)
// Tyres on the drawn ground at load: every parked car and every car standing on the Maxima lot, lowest drawn tyre vertex against
// the QA height map of the drawn surface (qa/wheels.page.js), within 2 cm; and every parked car stands as syncCar would put it,
// so taking one (takepark) starts the real car where the parked one stood.
import fs from 'fs';import {openGame} from './qa/lib.mjs';
const g=await openGame(process.argv[2]);
let fails=0;const check=(name,ok,info)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));if(!ok)fails++;};
await g.x(fs.readFileSync(new URL('qa/wheels.page.js',import.meta.url),'utf8'));
await g.x(`(()=>{QA.foot();QA.env(13,'clear');})()`);
const rows=await g.x(`(()=>{const lot=new Set(world.cars.filter(c=>!c.ai&&!c.cop&&c!==player.car&&world.lotPoly&&pip(c.x,c.z,world.lotPoly)).map(c=>'c'+world.cars.indexOf(c)));
  return WH.measure(['parked','left']).filter(r=>r.state==='parked'||lot.has(r.id)).map(r=>({id:r.id,state:r.state,model:r.model,place:r.place,x:Math.round(r.x),z:Math.round(r.z),d:r.W.map(w=>w&&w.d)}));})()`);
const off=r=>r.d.some(d=>d!=null&&Math.abs(d)>.02),cm=r=>r.d.map(d=>d==null?null:Math.round(d*1000)/10);
const sum=l=>{const o=l.filter(off);return{n:l.length,off:o.length,unmeasured:l.filter(r=>r.d.filter(d=>d!=null).length<4).length,worst:o.sort((a,b)=>Math.max(...b.d.map(Math.abs))-Math.max(...a.d.map(Math.abs))).slice(0,8).map(r=>[r.id,r.model,r.place,r.x,r.z,cm(r)])};};
const P=rows.filter(r=>r.state==='parked'),L=rows.filter(r=>r.state!=='parked');
// 118 of 1067 parked cars keep a tyre more than 2 cm off for reasons outside the flat areas (wheels 2026-12-01, measured on the
// fixed build): 57 where the ground mesh is drawn off GY (terrain cells, sheets W.surf does not know), 29 a rigid car on uneven
// ground (syncCar's four points cannot touch all four tyres), 13 by a road where W.surf's road band is not the drawn ribbon,
// 8 under something drawn over the road or lot mesh, 11 on W.surf's .14 pavement band where no pavement is drawn (10 of them
// float 14-18 cm: streets.json kerbside cars). The median wheel guards against a systematic offset (v91: -3.4 cm).
const ALLOW=118,wd=P.flatMap(r=>r.d.filter(d=>d!=null)).sort((a,b)=>a-b),med=wd[wd.length>>1];
check('parkedTyresOnDrawnGround',P.length>900&&P.filter(off).length<=ALLOW&&Math.abs(med)<.005,{medianCm:Math.round(med*1000)/10,...sum(P)});
check('lotCarsTyresOnDrawnGround',L.length>20&&!L.some(off),sum(L));
const pose=await g.x(`(()=>{const o={g:new THREE.Object3D(),spin:0,steer:0},q=new THREE.Quaternion();o.g.userData.wheels=[];let n=0,dy=0,da=0,w=null;
  for(const c of PARKED.cars){o.x=o.wx=c.x;o.z=o.wz=c.z;o.h=c.h;syncCar(o);const y=Math.abs(o.g.position.y-c.y),a=o.g.quaternion.angleTo(c.q||q.setFromAxisAngle(Y_AXIS,c.h))*180/Math.PI;
    if(y>.005||a>.2){n++;if(!w||y*100>w.dy)w={x:Math.round(c.x),z:Math.round(c.z),dy:Math.round(y*1000)/10};}dy=Math.max(dy,y);da=Math.max(da,a);}
  return{cars:PARKED.cars.length,apart:n,maxDyCm:Math.round(dy*1000)/10,maxDegrees:Math.round(da*100)/100,worst:w};})()`);
check('parkedStandAsSyncCar',pose.cars>900&&!pose.apart,pose);
check('noPageErrors',!g.errs.length,g.errs.slice(0,3));
await g.close();process.exit(fails?1:0);
