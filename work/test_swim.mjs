// swim: node test_swim.mjs page.html   (exits 1 on a failed check; writes _swim.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_swim.html',h.replace(o,'window.__ev=s=>eval(s);'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_swim.html',{timeout:300000});
await p.waitForFunction(()=>window.__ev&&__ev('world&&world.cars.length&&document.getElementById("loader").hidden'),null,{timeout:300000});
await p.waitForTimeout(2500);
const ev=s=>p.evaluate(s=>__ev(s),s);
let fails=0;
const check=async(name,fn)=>{let r;try{r=await fn();}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(r&&r.ok?'PASS':'FAIL',name,JSON.stringify(r));if(!r||!r.ok)fails++;};
const wait=ms=>p.waitForTimeout(ms);
// the town pond (the biggest body within 1.2 km of the centre), its deepest point and a clear shore approach
await ev(`window.__S=(()=>{$('#help').hidden=true;
  const B=world.w3.filter(b=>b.bb&&b.L!=null&&Math.hypot((b.bb[0]+b.bb[2])/2,(b.bb[1]+b.bb[3])/2)<1200).sort((a,b)=>swArea(b)-swArea(a))[0];
  let pole=null,pd=-1;for(let x=B.bb[0];x<B.bb[2];x+=4)for(let z=B.bb[1];z<B.bb[3];z+=4){const d=w3D0(x,z);if(d>pd){pd=d;pole=[x,z];}}
  let best=null;for(const v of B.p){const dx=v[0]-pole[0],dz=v[1]-pole[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;let ok=true;
    for(let s=-14;s<45;s++){const x=v[0]+ux*s,z=v[1]+uz*s;if(world.inBuilding(x,z)||s>1&&inWater(x,z)||collideCar(x,z,1.9,null).hit||world.cars.some(c=>Math.hypot(c.x-x,c.z-z)<4)){ok=false;break;}}
    if(!ok)continue;const sc=Math.abs(GY(v[0]+ux*30,v[1]+uz*30)-B.L);if(!best||sc<best.sc)best={sc,v,ux,uz};}
  return{B,L:B.L,pole,pd,v:best.v,ux:best.ux,uz:best.uz,h:Math.atan2(-best.ux,-best.uz)};})();1`);
const reset=`(()=>{tod=13;weather.kind='clear';weather.amt=0;weather.want=0;weather.force=999;heat=0;while(cops.length)removeCop(cops[0]);fight.pDown=0;player.hp=5;w3Foot=null;
  if(player.mode==='car')enterExit();player.mode='foot';player.car=null;personMesh.visible=true;SW.st=1;SW.warned=0;SW.ex=0;if(SW.swim)swLeave();SW.blend=0;})()`;
const foot=(d)=>ev(`(()=>{${reset};const S=__S;player.x=S.v[0]+S.ux*${d};player.z=S.v[1]+S.uz*${d};player.h=S.h;camH=player.h;snapCamera();})()`);

await check('walking in: a slower wade, the body sinks to the water line, then he swims instead of drowning',async()=>{
  await foot(4);await wait(500);await p.keyboard.down('KeyW');
  let land=0,wade=null,swimAt=null,drown=false;
  for(let i=0;i<60&&!swimAt;i++){await wait(100);const r=JSON.parse(await ev(`JSON.stringify({sp:player.speed,d:swDepth(player.x,player.z),sw:SW.swim,wy:SW.wy,f:!!w3Foot})`));
    if(r.f)drown=true;if(r.d===0&&r.sp>2)land=r.sp;if(r.d>.7&&r.d<1&&!wade)wade=r;if(r.sw&&!swimAt)swimAt=r;}
  await p.keyboard.up('KeyW');
  return{ok:!!swimAt&&!drown&&!!wade&&wade.sp<land*.75&&wade.wy<-.3&&swimAt.d>1.05&&swimAt.d<1.5,land:+land.toFixed(2),wade,swimAt};});
await check('swimming: 1.3 m/s, 2 m/s with Shift, pitched forward with the head and neck at the surface, camera above the water',async()=>{
  await foot(-14);await wait(400);await p.keyboard.down('KeyW');await wait(3000);
  const a=JSON.parse(await ev(`(()=>{const e=MH.on[PLAYER_I],B=e&&e.bone,n=B&&(B.neck_01||B.head).getWorldPosition(new THREE.Vector3()),hd=B&&(B.head||B.Head).getWorldPosition(new THREE.Vector3()),pel=B&&B.pelvis.getWorldPosition(new THREE.Vector3());
    return JSON.stringify({v:SW.v,swim:SW.swim,lv:SW.lv,neck:n&&n.y-SW.lv,head:hd&&hd.y-SW.lv,pelvis:pel&&pel.y-SW.lv,pitch:e&&e.o.rotation.x,cam:camera.position.y-SW.lv});})()`));
  await p.keyboard.down('ShiftLeft');await wait(2500);const run=await ev('SW.v');await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyW');
  // in the water, not on it (2026-12-05): stroking, the pelvis -15..-6 cm and the head joint -3..+7 cm with the nose +1..+13 cm over the
  // surface; on 9169443 the pelvis rode 0..+9 cm and the head +7..+16 cm, the back and thighs dry
  return{ok:a.swim&&Math.abs(a.v-1.3)<.15&&Math.abs(run-2)<.2&&a.pitch>1.1&&Math.abs(a.neck)<.2&&a.head>-.05&&a.pelvis<-.04&&a.cam>.4,...a,run};});
await check('strength: a warning at a quarter, slow when spent, under only after long and far from the bank, woken on dry land',async()=>{
  const r=await ev(`(()=>{${reset};const S=__S,P=player;P.x=S.pole[0];P.z=S.pole[1];KEY.KeyW=true;for(let i=0;i<5;i++)walk(.05);SW.st=.251;let toastAt=null;
    for(let i=0;i<40;i++){walk(.05);if(SW.warned&&!toastAt)toastAt=SW.st;}
    SW.st=0;for(let i=0;i<120;i++)walk(.05);const slow=SW.v;SW.ex=30;walk(.05);const under=!!w3Foot;let t=0;while(w3Foot&&t<400){walk(.05);t++;}KEY.KeyW=false;
    return JSON.stringify({toastAt,slow,under,back:!w3Foot,dry:!inWater(P.x,P.z),swim:SW.swim,st:SW.st});})()`);
  const q=JSON.parse(r);return{ok:q.toastAt!=null&&q.slow<.7&&q.under&&q.back&&q.dry&&!q.swim,...q};});
await check('no fighting in deep water: a foe waits, a swing is ignored',async()=>{
  const r=await ev(`(()=>{${reset};const S=__S,P=player;P.x=S.pole[0];P.z=S.pole[1];walk(.05);walk(.05);const q=peds.find(q=>q.mode!=='hide');q.mode='fight';q.x=P.x+3;q.z=P.z;const x0=q.x;
    const st=fightStep(q,.1);const n=cmb.atks.length;attack('x');return JSON.stringify({swim:SW.swim,moved:Math.abs(q.x-x0),st,atk:fight.anim,mv:!!cmb.mv,n});})()`);
  const q=JSON.parse(r);return{ok:q.swim&&q.moved===0&&q.st[0]===0&&!q.mv,...q};});
await check('a save made while swimming puts him on dry land',async()=>{
  const r=await ev(`(()=>{${reset};const S=__S,P=player;P.x=S.v[0]+S.ux*3;P.z=S.v[1]+S.uz*3;walk(.05);P.x=S.pole[0];P.z=S.pole[1];walk(.05);walk(.05);if(typeof stSnap!=='function')return JSON.stringify({skip:1});
    stSnap();const s=save.st;return JSON.stringify({x:s.x,z:s.z,foot:s.foot,wet:inWater(s.x,s.z)});})()`);
  const q=JSON.parse(r);return{ok:q.skip||q.foot&&!q.wet,...q};});
await check('achievements: drowning is gone, swimming across the big pond counts',async()=>{
  const r=await ev(`(()=>{${reset};const S=__S,P=player,a=ACH.find(q=>q[0]==='swim'),b=S.B;const n0=save.ach.swim||0;
    P.x=S.v[0]+S.ux*2;P.z=S.v[1]+S.uz*2;walk(.05);SW.dry=[P.x,P.z];P.x=S.pole[0];P.z=S.pole[1];walk(.05);walk(.05);
    let far=null,fd=0;for(const v of b.p){const d=Math.hypot(v[0]-S.v[0],v[1]-S.v[1]);if(d>fd){fd=d;far=v;}}
    const ux=far[0]-S.pole[0],uz=far[1]-S.pole[1],l=Math.hypot(ux,uz);P.x=far[0]-ux/l*1.5;P.z=far[1]-uz/l*1.5;walk(.05);walk(.05);
    return JSON.stringify({name:a&&a[1],drown:ACH.some(q=>q[0]==='drown'),got:(save.ach.swim||0)-n0,fd});})()`);
  const q=JSON.parse(r);return{ok:q.name==='Perplaukė'&&!q.drown&&q.got===1,...q};});
await check('driving in at 60 km/h: splash, floats nose-down, under in 4-8 s, rests on the bottom, he comes up swimming over it',async()=>{
  await ev(`(()=>{${reset};const S=__S,x=S.v[0]+S.ux*30,z=S.v[1]+S.uz*30,c=newCar(x,z,S.h,0x24406e);window.__c=c;player.mode='car';player.car=c;personMesh.visible=false;c.speed=16.7;player.x=x;player.z=z;player.h=S.h;camH=S.h;snapCamera();})()`);
  await p.keyboard.down('KeyW');let s0=null,float=null,under=null,rest=null,out=null,spray=0,minP=0,maxP=0;
  for(let i=0;i<120;i++){await wait(100);const r=JSON.parse(await ev(`(()=>{const c=__c,s=c.sw;return JSON.stringify(s?{t:s.t,dy:s.y-s.lv,p:s.p,rest:s.rest,under:s.under,bot:-swDepth(c.x,c.z),mode:player.mode,swim:SW.swim,d:Math.hypot(player.x-c.x,player.z-c.z),spray:swSpray.l.filter(v=>v>0).length,dead:c.dead}:null);})()`));
    if(!r)continue;if(!s0){s0=r;await p.keyboard.up('KeyW');}spray=Math.max(spray,r.spray);maxP=Math.max(maxP,r.p);
    if(r.t>1&&r.t<2.2&&!float)float=r;if(r.under&&!under)under=r;if(r.rest>0&&!rest)rest=r;if(r.mode==='foot'&&!out)out=r;if(rest&&out)break;}
  await p.keyboard.up('KeyW');
  return{ok:!!(float&&under&&rest&&out)&&spray>60&&float.dy<-.3&&float.dy>-1.1&&maxP>.25&&under.t>3.5&&under.t<8.5&&Math.abs(rest.dy-rest.bot)<.05&&out.swim&&out.d<3&&s0.dead,
    float,under,rest,out,spray,maxP:+maxP.toFixed(2)};});
await check('the car stays on the bottom, then is removed once out of sight; the player keeps no sunk car',async()=>{
  const r=await ev(`(()=>{const c=__c,s=c.sw;if(!s)return JSON.stringify({});const n=world.cars.length;s.rt=241;updateTraffic(.05);return JSON.stringify({gone:!world.cars.includes(c),n:[n,world.cars.length],car:player.car===c});})()`);
  const q=JSON.parse(r);return{ok:q.gone&&!q.car&&q.n[1]===q.n[0]-1,...q};});
await check('E while it floats: out through the door and swimming',async()=>{
  await ev(`(()=>{${reset};const S=__S,x=S.v[0]+S.ux*30,z=S.v[1]+S.uz*30,c=newCar(x,z,S.h,0x6e2424);window.__c=c;player.mode='car';player.car=c;personMesh.visible=false;c.speed=14;player.x=x;player.z=z;player.h=S.h;camH=S.h;snapCamera();})()`);
  await p.keyboard.down('KeyW');for(let i=0;i<60;i++){await wait(100);if(await ev('!!__c.sw'))await p.keyboard.up('KeyW');if(await ev('!!__c.sw&&__c.sw.t>1'))break;}await p.keyboard.up('KeyW');
  await p.keyboard.press('KeyE');await wait(2000);
  const q=JSON.parse(await ev(`JSON.stringify({mode:player.mode,swim:SW.swim,t:__c.sw&&__c.sw.t,under:__c.sw&&__c.sw.under,near:nearestCar(4.2)===__c,d:swDepth(player.x,player.z),cd:swDepth(__c.x,__c.z),ce:CE.ph,bank:w3D0(__c.x,__c.z)})`));
  // floatwater: the pond now sits at its lowest bank, so the car can stop where he wades (0.25-1.1 m) instead of swimming
  return{ok:q.mode==='foot'&&(q.swim||q.d>.25)&&!q.near&&!q.under,...q};});
await check('traffic and police cars sink the same way; police leave the chase at once and do not drive in after a swimmer',async()=>{
  const r=await ev(`(()=>{${reset};const S=__S,W=world,t=W.cars.find(q=>q.ai&&!q.sw);t.x=S.pole[0];t.z=S.pole[1];t.speed=8;
    const cop=newCar(S.pole[0]+8,S.pole[1],0,0xcfd2d3);cop.cop=true;cops.push(cop);
    for(let i=0;i<200;i++)updateTraffic(.05);const ts=!!t.sw,cs=!!cop.sw,inCops=cops.includes(cop),dy=t.sw&&t.sw.y-t.sw.lv;
    t.sw.rt=241;updateTraffic(.05);const back=!t.sw&&!!t.ai&&!inWater(t.x,t.z)&&W.cars.includes(t);
    cop.sw.rt=241;updateTraffic(.05);
    const P=player;P.x=S.pole[0];P.z=S.pole[1];walk(.05);walk(.05);heat=2;const c2=makeCop(S.v[0]+S.ux*6,S.v[1]+S.uz*6,S.h);cops.push(c2);c2.speed=12;
    let wet=false;for(let i=0;i<80;i++){driveCop(c2,.05);if(inWater(c2.x,c2.z))wet=true;}removeCop(c2);
    return JSON.stringify({ts,cs,inCops,dy,back,copGone:!W.cars.includes(cop),wet,bust:bustT});})()`);
  const q=JSON.parse(r);return{ok:q.ts&&q.cs&&!q.inCops&&q.dy<-.2&&q.back&&q.copGone&&!q.wet,...q};});
await check('night: the headlights glow through the water over the nose, then fail',async()=>{
  const r=await ev(`(()=>{${reset};tod=23;ENV.night.value=1;const S=__S,c=newCar(S.pole[0],S.pole[1],S.h,0x24406e);c.speed=3;const op=[];
    for(let i=0;i<400;i++){updateTraffic(.05);if(i%40===0)op.push(c.sw&&c.sw.gl&&c.sw.gl.visible?+c.sw.gl.material.opacity.toFixed(3):0);}
    c.sw.rt=241;updateTraffic(.05);return JSON.stringify({op});})()`);
  const q=JSON.parse(r),m=Math.max(...q.op);return{ok:m>.05&&q.op[q.op.length-1]<m*.4,...q};});
await check('streams: channels built, the ground lowered along them, culverts where roads cross, the terrain gives way over them',async()=>{
  const r=await ev(`(()=>{const C=world.swChan,S=SWG.S;let carved=0,n=0,cut=0,wd=0;for(let o=0;o<S.length&&n<400;o+=8*37){n++;const x=(S[o]+S[o+2])/2,z=(S[o+1]+S[o+3])/2,g=GY(x,z),c=swCarve(x,z);if(c<=g+1e-6&&SWG.w>.1)carved++;wd+=SWG.w;}
    let roads=0,rc=0;for(const l of world.waterLines){if(l.w>=8)continue;for(const q of l.pts){const rs=world.roadSegs(q[0],q[1]).filter(s=>{const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((q[0]-s[0])*dx+(q[1]-s[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(q[0]-s[0]-dx*t,q[1]-s[1]-dz*t)<s[4].w/2;});if(rs.length){roads++;if(swCarve(q[0],q[1])<GY(q[0],q[1])+1e-6&&SWG.w>0)rc++;}}}
    return JSON.stringify({segs:C&&C.n,carved,n,meanDepth:+(wd/n).toFixed(2),onRoads:roads,carvedOnRoads:rc,mask:!!SWH.rt,ribbons:world.waterLines.filter(l=>l.w<8).length});})()`);
  const q=JSON.parse(r);return{ok:q.segs>1000&&q.carved>=q.n*.9&&q.onRoads>=1&&q.carvedOnRoads===0&&q.mask,...q};});
await check('cost: swimming walk(), a sinking car, GY with the carve',async()=>{
  const r=await ev(`(()=>{${reset};const S=__S,P=player;P.x=S.pole[0];P.z=S.pole[1];walk(.016);let t=performance.now();for(let i=0;i<500;i++)walk(.016);const sw=(performance.now()-t)/500;
    const c=newCar(S.pole[0]+3,S.pole[1],0,0x24406e);updateTraffic(.016);t=performance.now();for(let i=0;i<200;i++)swCarTick(c,.016);const ct=(performance.now()-t)/200;c.sw.rt=241;updateTraffic(.016);
    const pts=[];for(let i=0;i<20000;i++)pts.push([(Math.random()-.5)*3000,(Math.random()-.5)*3000]);t=performance.now();let s=0;for(const q of pts)s+=GY(q[0],q[1]);const gy=(performance.now()-t)/20000*1000;
    return JSON.stringify({walkMs:+sw.toFixed(4),carMs:+ct.toFixed(4),gyUs:+gy.toFixed(3)});})()`);
  const q=JSON.parse(r);return{ok:q.walkMs<.2&&q.carMs<.2&&q.gyUs<2,...q};});
let swimLog=[];
// stepped: rAF stopped, frames at 1/60 s; wading in from the bank, swimming out, turning and swimming back up the bank
await check('no one-frame jump of the hips or head wading in to swim and getting out; the kick keeps the shoes under',async()=>{
  const L=JSON.parse(await ev(`(()=>{${reset};const S=__S,P=player;P.x=S.v[0]+S.ux*4;P.z=S.v[1]+S.uz*4;P.h=S.h;camH=P.h;snapCamera();
    window.requestAnimationFrame=()=>0;let vt=performance.now();const L=[],at=n=>{const e=MH.on[PLAYER_I],b=e&&e.bone[n];return b?b.getWorldPosition(new THREE.Vector3()).toArray():null;};
    const step=(n,keys,stop)=>{for(const k in KEY)KEY[k]=false;for(const k of keys)KEY[k]=true;
      for(let i=0;i<n;i++){vt+=1000/60;frame(vt);const fl=at('foot_l'),fr=at('foot_r');
        const hl=at('hand_l'),hr=at('hand_r');
        L.push({hip:at('pelvis'),head:at('Head'),w:SW.swim?1:0,bl:+SW.blend.toFixed(3),kick:SW.swim&&SW.blend>=1&&SW.tread<.5,crawl:SW.swim&&SW.blend>=1&&SW.tread<.05,cyc:Math.floor(SW.ph),
          feet:fl&&fr?Math.max(fl[1],fr[1])-SW.lv:null,hand:hl&&hr?Math.max(hl[1],hr[1])-SW.lv:null});if(stop&&stop())break;}
      for(const k in KEY)KEY[k]=false;};
    const back=S.h+Math.PI,da=()=>Math.atan2(Math.sin(back-P.h),Math.cos(back-P.h));
    step(30,[]);step(900,['KeyW'],()=>SW.swim&&SW.blend>=1);step(300,['KeyW']);step(400,['KeyA'],()=>Math.abs(da())<.05);
    step(1500,['KeyW'],()=>!SW.swim&&SW.blend<=0&&!inWater(P.x,P.z));step(60,[]);return JSON.stringify(L);})()`));
  swimLog=L;const r={hip:0,head:0};let n=0,feet=-9;
  for(let i=1;i<L.length-1;i++){if(L[i].kick)feet=Math.max(feet,L[i].feet);
    const a=L[i-1],c=L[i+1];if(!(a.bl>0&&a.bl<1||c.bl>0&&c.bl<1||a.w!==c.w))continue;n++;
    for(const k of['hip','head']){const[x,y,z]=[a[k],L[i][k],c[k]];if(x&&y&&z)r[k]=Math.max(r[k],Math.hypot(...y.map((v,j)=>2*v-x[j]-z[j]))*100);}}
  // limits from the fixed build (2026-12-02: hips and head 9-10 cm, the stroke's own surge as it blends in); the flutter kick keeps the
  // ankles at the surface or under it (heels may break it, shoes not); v91 jumped about a metre
  return{ok:n>20&&r.hip<15&&r.head<15&&feet<.01,frames:n,hip:+r.hip.toFixed(1),head:+r.head.toFixed(1),feet:+feet.toFixed(3),swam:L.some(q=>q.kick),out:!L[L.length-1].w};});
// the crawl reads from the chase camera: in every full arm cycle a hand comes well out of the water (0.28-0.30 m on 2026-12-02; the
// breaststroke's hands came 0.07-0.11 m up)
await check('front crawl: a hand above the water in every arm cycle',async()=>{
  const C={};for(const q of swimLog)if(q.crawl&&q.hand!=null)(C[q.cyc]||(C[q.cyc]=[])).push(q.hand);
  const full=Object.values(C).filter(v=>v.length>=40).map(v=>+Math.max(...v).toFixed(3));
  return{ok:full.length>=2&&full.every(v=>v>.2),cycles:full};});
await check('no console errors',async()=>({ok:!errs.length,errs:errs.slice(0,4)}));
await b.close();fs.unlinkSync(dir+'_swim.html');console.log(fails?'FAILED '+fails:'PASS');process.exit(fails?1:0);
