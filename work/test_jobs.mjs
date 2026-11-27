// jobs checks (hidden spots, odd jobs, crowd hotspots): node test_jobs.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get peds(){return peds},get bus(){return bus},get club(){return club},get mission(){return mission},
  get cash(){return cash},set cash(v){cash=v},get tod(){return tod},set tod(v){tod=v},get streak(){return streak},get cargo(){return cargo},get save(){return save},get fare(){return fare},
  get voiceInfo(){return voiceInfo},get voiceBuffer(){return voiceBuffer},get voiceData(){return voiceData},get hidSpots(){return hidSpots},get HID(){return HID},get J(){return J},get jHot(){return jHot},set jDow(v){jDow=v},set jHotOff(v){jHotOff=v},get ANIMALS(){return ANIMALS},get garages(){return garages},get landmarks(){return landmarks},get races(){return races},
  startJob:(...a)=>startJob(...a),jobPick:(...a)=>jobPick(...a),jobTick:(...a)=>jobTick(...a),jobEnd:(...a)=>jobEnd(...a),updateMore:(...a)=>updateMore(...a),updateMission:(...a)=>updateMission(...a),hurtCargo:(...a)=>hurtCargo(...a),newMission:(...a)=>newMission(...a),press:(...a)=>press(...a),jdist:(...a)=>jdist(...a),GY:(...a)=>GY(...a),newCar:(...a)=>newCar(...a),enterExit:(...a)=>enterExit(...a),updatePeople:(...a)=>updatePeople(...a),updateBus:(...a)=>updateBus(...a),updateAnimals:(...a)=>updateAnimals(...a),busLeft:(...a)=>busLeft(...a),jobsInit:(...a)=>jobsInit(...a),hotNow:(...a)=>hotNow(...a),
  toasts:[],
  car(){if(player.mode!=='car'){const c=player.car||world.cars.find(q=>!q.ai&&!q.cop)||newCar(player.x,player.z,0,0x74767a);}return player.mode==='car'?player.car:null;},
  foot(){if(player.mode==='car')enterExit();player.mode='foot';player.car=null;player.hp=5;},
  at(x,z){player.x=x;player.z=z;if(player.mode==='car'){player.car.x=x;player.car.z=z;player.car.speed=0;}},
  step(n,dt=.05){for(let i=0;i<n;i++){updateAnimals(dt);updateMore(dt);updateMission(dt);}}};`;
fs.writeFileSync(dir+'_jobs.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:520}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_jobs.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(500);
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};
const ev=(fn,a)=>p.evaluate(fn,a);

await check('spotsBuilt',()=>{__t.jobsInit();const S=__t.hidSpots,ids=new Set(S.map(s=>s.id)),kinds=[...new Set(S.map(s=>s.kind))];
  let md=1e9;for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++)md=Math.min(md,__t.jdist(S[i].x,S[i].z,S[j].x,S[j].z));
  return{ok:S.length>=12&&S.length<=20&&ids.size===S.length&&md>=150&&kinds.length>=5,n:S.length,minGap:Math.round(md),kinds,list:S.map(s=>[s.kind,s.id])};});
await check('spotsQuiet',()=>{const S=__t.hidSpots,att=[...__t.garages,...__t.landmarks,...__t.races];let m=1e9;for(const s of S)for(const a of att)m=Math.min(m,__t.jdist(s.x,s.z,a.x,a.z));
  return{ok:m>=60,minToAttraction:Math.round(m)};});
await check('spotHiddenThenFound',()=>{const s=__t.hidSpots[0];__t.foot();__t.cash=0;
  __t.at(s.x+30,s.z);__t.step(2);const far=s.mk.visible;
  __t.at(s.x+10,s.z);__t.step(2);const near=s.mk.visible;
  __t.at(s.x+1,s.z);__t.step(2);
  const ok=!far&&near&&s.found&&__t.cash===40&&__t.HID.has(s.id)&&__t.save.hid.includes(s.id);
  __t.at(s.x+1,s.z);__t.step(3);return{ok:ok&&__t.cash===40,far,near,cash:__t.cash};});
await check('jobLinesVoiced',async()=>{__t.voiceInfo('');const V=__t.voiceData,k=Object.keys(V.jobs);__t.press&&0;const b=await Promise.all(k.map(t=>__t.voiceBuffer(V.jobs[t])));
  return{ok:k.length===18&&b.every(x=>x&&x.duration>.5),n:k.length};});
await check('spotsSavedAcrossRebuild',()=>{const id=__t.hidSpots[0].id;__t.jobsInit();return{ok:__t.hidSpots.find(s=>s.id===id).found};});

const jobCheck=(id,pre)=>()=>{};
await check('malkosFlow',()=>{__t.tod=10;__t.foot();const c=__t.newCar(__t.player.x,__t.player.z,0,0x74767a);__t.world.cars.push(c);
  __t.player.mode='car';__t.player.car=c;
  const okStart=__t.startJob('malkos');const J=__t.J;if(!okStart)return{ok:false,why:'plan'};
  const m=__t.mission;const a=J.a,b=J.b;
  __t.at(a.x,a.z);c.speed=0;__t.step(2);const loaded=!!J.load&&J.stage==='b';
  c.speed=30;for(let i=0;i<40;i++){__t.step(1,.016);}const cap=c.speed;
  const cash0=__t.cash;__t.at(b.x,b.z);__t.step(2);
  return{ok:okStart&&m.kind==='job'&&loaded&&cap<=15.5&&__t.cash>cash0&&!__t.mission&&!J.load.parent,loaded,cap,pay:__t.cash-cash0};});
await check('neighbourComplainsAndWalks',()=>{__t.tod=22.5;__t.cash=0;const P=__t.player;P.mode='car';
  const ok0=__t.startJob('soz');if(!ok0)return{ok:false,why:'noPlan',club:!!__t.club};
  const J=__t.J,c=P.car;__t.at(J.a.x,J.a.z);c.speed=0;__t.step(2);
  const stageB=J.stage==='b';c.speed=12;__t.step(1,.016);c.speed=0;__t.step(1,.016);const cargoBrake=__t.cargo;
  J.cd=0;__t.hurtCargo(.06);const h1=J.hits;J.cd=0;__t.hurtCargo(.06);
  return{ok:stageB&&cargoBrake<1&&h1===1&&!__t.J&&!__t.mission&&!!__t.fare&&__t.streak===0,stageB,cargoBrake,h1,fare:!!__t.fare};});
await check('neighbourPaysLessWhenRough',()=>{__t.tod=22.5;__t.cash=0;const P=__t.player,c=P.car;
  const run=rough=>{__t.startJob('soz');const J=__t.J;__t.at(J.a.x,J.a.z);c.speed=0;__t.step(2);if(rough){c.speed=12;__t.step(1,.016);c.speed=0;__t.step(1,.016);}const cg=__t.cargo;__t.at(J.b.x,J.b.z);__t.step(2);return cg;};
  const smooth=run(false),rough=run(true);return{ok:smooth===1&&rough<1,smooth,rough};});
await check('dogFlow',()=>{__t.tod=12;__t.foot();__t.cash=0;const P=__t.player;
  if(!__t.startJob('sunis'))return{ok:false,why:'plan'};const J=__t.J;
  __t.at(J.dog.x+60,J.dog.z);for(let i=0;i<6;i++)__t.step(1);
  const dog=()=>__t.ANIMALS.quad.find(q=>q.name==='dog_stray'&&q.mode!=='hide');
  const spawned=!!dog();__t.at(J.dog.x+4,J.dog.z);for(let i=0;i<8;i++)__t.step(1,.05);
  const follow=J.dog.dm==='follow'&&J.stage==='b';
  const a=dog();for(let i=0;i<10;i++){a.x=J.b.x+2;a.z=J.b.z;}__t.at(J.b.x+3,J.b.z);__t.step(2);
  return{ok:spawned&&follow&&!__t.J&&__t.cash>0&&!__t.mission&&!dog(),spawned,follow,cash:__t.cash};});
await check('grandmaBusDeadline',()=>{__t.tod=10;__t.foot();__t.cash=0;const P=__t.player,B=__t.bus,n=B.at.length;
  const sIdx=B.at.findIndex(a=>/autobusų stotis/.test(a.name));B.wait=0;B.next=(sIdx-1+n)%n;
  B.s=B.at[sIdx].s-1200;B.v=7;
  const L0=__t.busLeft();__t.at(B.at[sIdx].st.x+150,B.at[sIdx].st.z+90);
  if(!__t.startJob('senele'))return{ok:false,why:'plan',left:L0};
  const J=__t.J;const t0=J.m.time;__t.at(J.a.x,J.a.z);P.mode='car';P.car=P.car||__t.newCar(P.x,P.z,0,0x74767a);
  const c=P.car;__t.at(J.a.x,J.a.z);c.speed=0;__t.step(2);const sB=J.stage==='b';
  __t.at(J.b.x,J.b.z);__t.step(2);
  const ok1=sB&&!__t.J&&__t.cash>0;
  __t.cash=0;B.wait=0;B.next=(sIdx-1+n)%n;B.s=B.at[sIdx].s-1500;
  const started=__t.startJob('senele');const J2=__t.J;if(!started)return{ok:false,why:'plan2'};
  const idx=J2.bus;B.s=B.at[idx].s-1;B.next=idx;B.v=3;
  for(let i=0;i<400&&__t.J===J2;i++){__t.updateBus(.1);__t.step(1,.1);}
  return{ok:ok1&&!__t.J2&&!__t.mission&&__t.cash===0,ok1,t0:Math.round(t0),left:L0};});
await check('nKeyOffersJob',()=>{__t.tod=10;__t.foot();let jobs=0,n=0;const orig=Math.random;
  for(let i=0;i<30;i++){__t.press('KeyN');n++;if(__t.mission&&__t.mission.kind==='job')jobs++;}
  return{ok:jobs>=3&&jobs<=22,jobs,n};});
await check('jobCancelledByN',()=>{__t.tod=10;__t.foot();__t.jobEnd('cancel');__t.startJob('malkos');const J=__t.J;let ok=false;
  for(let i=0;i<20&&__t.J===J;i++)__t.press('KeyN');__t.step(1);return{ok:__t.J!==J,j:!!__t.J};});

await check('hotspotsWindow',()=>{const H=__t.jHot;const sq=H.length>0;
  __t.jDow=0;__t.tod=10;const church=H.filter(h=>h.on()&&h.k===.8).length;
  __t.jDow=3;__t.tod=8;const school=H.filter(h=>h.on()&&h.k===.8).length;
  __t.jDow=3;__t.tod=10;const none=H.filter(h=>h.on()&&h.k===.8).length;
  __t.jDow=6;__t.tod=8;const sat=H.filter(h=>h.on()&&h.k===.8).length;
  __t.jDow=-1;return{ok:sq&&church>=1&&school>=1&&none===0&&sat===0,n:H.length,church,school,none,sat};});

const crowd=async off=>{await ev(o=>{__t.jDow=3;__t.tod=13.5;__t.jHotOff=o;__t.foot();const H=__t.jHot[0];__t.at(H.x+95,H.z);for(const q of __t.peds)q.mode='hide';},off);
  let best=0,sum=0,k=0;for(let i=0;i<45;i++){await p.waitForTimeout(1000);await ev(()=>{__t.tod=13.5;});const n=await ev(()=>{const H=__t.jHot[0];return __t.peds.filter(q=>q.mode!=='hide'&&__t.jdist(q.x,q.z,H.x,H.z)<40).length;});if(i>=20){sum+=n;k++;best=Math.max(best,n);}}
  return{avg:sum/k,best};};
const on=await crowd(false),offc=await crowd(true);console.log('crowd',JSON.stringify({on,off:offc}));
if(!(on.avg>offc.avg))fails.push('crowdMoreAtHotspot');

await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
