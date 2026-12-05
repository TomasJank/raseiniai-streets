// start checks (onboarding on a first visit, fuller save round-trip, new game): node test_start.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,shots=dir+'start/shots/';fs.mkdirSync(shots,{recursive:true});
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get mission(){return mission},set mission(v){mission=v},get save(){return save},
  get TUT(){return TUT},get tod(){return tod},set tod(v){tod=v},get camMode(){return camMode},get muted(){return muted},get cash(){return cash},
  get mapOpen(){return mapOpen},get weather(){return weather},get heat(){return heat},set heat(v){heat=v},get CENTRE(){return CENTRE},get store(){return store},stMission,
  car(){const c=player.car||stLast,s=c.g.userData.st;return{x:c.x,z:c.z,h:c.h,k:stKey(s.G),col:s.col,paint:s.paint,hp:c.hp??1,shown:c.g.userData.body.children[0].material.uuid};},
  paint(col){const c=player.car;c.g.userData.body.children[0].material=new THREE.MeshPhongMaterial({color:col});},
  model(){const F=TRAFFIC_GEOS.find(G=>G.key&&G.key!=='audi80'),o=player.car,c=stPutCar(o.x,o.z,o.h,0x8a3324,F);player.car=c;return F.key;},
  put(x,z){const c=player.car;c.x=x;c.z=z;c.speed=0;player.x=x;player.z=z;syncCar(c);},
  get TV(){return TV},get camera(){return camera},get KEY(){return KEY},
  normalCam(){const d=camera.getWorldDirection(new THREE.Vector3()),L=look.clone().sub(camera.position).normalize();return{d:+camera.position.distanceTo(camPos).toFixed(2),deg:+(Math.acos(Math.min(1,d.dot(L)))*57.3).toFixed(1)};}};`;
const page='_start.html';fs.writeFileSync(dir+page,h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const fails=[],errs=[];let p;
const open=async ctx=>{await ctx.addInitScript(()=>{window.__TUT=1;});p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
  await p.goto('file://'+dir+page,{timeout:300000});await ready();};
const ready=async()=>{await p.waitForFunction(()=>window.__t&&__t.world&&!document.getElementById('boot'),null,{timeout:300000});await p.waitForTimeout(800);};
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};
const until=async(fn,ms=15000)=>{try{await p.waitForFunction(fn,null,{timeout:ms});return true;}catch(e){return false;}};
const step=()=>p.evaluate(()=>__t.TUT&&__t.TUT.steps[__t.TUT.i]);

// ---- first visit ----
const ctxA=await b.newContext({viewport:{width:1100,height:640}});await open(ctxA);
const t0=Date.now();
await check('firstVisitOnboarding',()=>{const T=__t.TUT,P=__t.player,c=T&&T.car,tip=document.getElementById('stTip');
  return{ok:!!T&&P.mode==='foot'&&!tip.hidden&&/W A S D/.test(tip.textContent)&&Math.hypot(P.x-c.x,P.z-c.z)<8&&Math.hypot(c.x-__t.CENTRE[0],c.z-__t.CENTRE[1])<120
    &&__t.tod>15.5&&__t.tod<17&&__t.weather.kind==='clear'&&!__t.mission,steps:T&&T.steps,tip:tip.textContent,toCar:c&&Math.hypot(P.x-c.x,P.z-c.z),toSquare:c&&Math.hypot(c.x-__t.CENTRE[0],c.z-__t.CENTRE[1]),tod:__t.tod};});
await p.screenshot({path:shots+'01_walk.png'});
await p.keyboard.down('KeyW');await p.waitForTimeout(1500);await p.keyboard.up('KeyW');
await until(()=>__t.TUT.steps[__t.TUT.i]==='enter'&&!document.getElementById('stTip').hidden,5000);
await check('walkDone',()=>({ok:__t.TUT.steps[__t.TUT.i]==='enter'&&/E/.test(document.getElementById('stTip').textContent),tip:document.getElementById('stTip').textContent}));
await p.screenshot({path:shots+'02_enter.png'});
await p.keyboard.press('KeyE');await p.waitForTimeout(1300);await p.screenshot({path:shots+'03_door.png'});
await until(()=>__t.player.mode==='car',10000);
await until(()=>__t.TUT.steps[__t.TUT.i]==='drive'&&__t.mission,5000);
const dm=await check('driveRing',()=>{const m=__t.mission,c=__t.player.car,d=m&&Math.hypot(m.x-c.x,m.z-c.z);
  return{ok:__t.player.mode==='car'&&!!m&&m===__t.TUT.m&&d>200&&d<420&&/geltono/.test(document.getElementById('stTip').textContent),d,name:m&&m.name,time:m&&m.time};});
await p.screenshot({path:shots+'04_drive.png'});
await p.keyboard.down('KeyW');await p.waitForTimeout(1500);await p.keyboard.up('KeyW');
const cash0=await p.evaluate(()=>__t.cash);
await p.evaluate(()=>{const m=__t.mission;__t.put(m.x+2,m.z);});
await until(()=>__t.TUT&&__t.TUT.steps[__t.TUT.i]==='map'&&!document.getElementById('stTip').hidden,6000);
await check('delivered',(c0)=>({ok:__t.cash>c0&&__t.mission!==__t.TUT.m,cash:__t.cash}),cash0);
await p.keyboard.press('KeyM');await until(()=>__t.mapOpen&&__t.TUT.steps[__t.TUT.i]==='job',2000);
await check('mapStep',()=>({ok:__t.mapOpen&&__t.TUT.steps[__t.TUT.i]==='job'}));
await p.keyboard.press('KeyM');await until(()=>!__t.mapOpen&&!document.getElementById('stTip').hidden,3000);
await check('jobChip',()=>({ok:/N/.test(document.getElementById('stTip').textContent),tip:document.getElementById('stTip').textContent}));
await p.keyboard.press('KeyN');await until(()=>__t.TUT.steps[__t.TUT.i]==='ach'&&!document.getElementById('stTip').hidden,3000);
await p.keyboard.press('KeyP');await until(()=>__t.TUT.steps[__t.TUT.i]==='help'&&!document.getElementById('stTip').hidden,3000);
await p.screenshot({path:shots+'05_help_step.png'});
await p.keyboard.press('KeyP');
const cash1=await p.evaluate(()=>__t.cash);
await p.keyboard.press('KeyH');await until(()=>!__t.TUT,3000);await p.waitForTimeout(1200);
await check('onboardingDone',(c1)=>({ok:!__t.TUT&&__t.save.tut===1&&__t.cash===c1+50&&__t.save.ach.start===1&&document.getElementById('stTip').hidden,cash:__t.cash,ach:__t.save.ach.start}),cash1);
console.log('onboarding wall time',((Date.now()-t0)/1000).toFixed(1),'s (keys pressed at once, car teleported to the ring)');
await p.screenshot({path:shots+'06_done.png'});

// a distinctive state to save: resprayed and dented car, late hour, top-down camera, muted, quality 3, a delivery, a wanted level
await p.keyboard.press('KeyH');
const want=await p.evaluate(()=>{const key=__t.model();__t.paint(0x2255aa);__t.player.car.hp=.6;__t.tod=21.3;__t.heat=3;
  const P=__t.player;__t.stMission({x:P.x+400,z:P.z,name:'Testo g.',d:400,time:123});
  for(let i=0;i<4;i++)document.getElementById('stQ').click();__t.store();
  return{key,pos:[P.x,P.z,P.h],car:__t.car(),raw:JSON.parse(localStorage.getItem('raseiniai-streets-save'))};});
await p.keyboard.press('KeyC');await p.keyboard.press('KeyV');await p.evaluate(()=>__t.store());
console.log('store() cost',await p.evaluate(()=>{const t=performance.now();for(let i=0;i<200;i++)__t.store();return((performance.now()-t)/200).toFixed(3)+' ms per call (snapshot + JSON + localStorage)';}));
await check('savedV2',()=>{const s=JSON.parse(localStorage.getItem('raseiniai-streets-save'));return{ok:s.v===2&&s.tut===1&&s.st&&s.st.car&&s.st.set.mute===true&&s.st.set.cam===1&&s.st.set.q===3&&s.st.m&&s.st.m.name==='Testo g.',st:s.st};});
// ---- second visit: a new page with the same localStorage (storageState does not carry file:// storage, so the same context) ----
await p.close();const ctxB=ctxA;await open(ctxB);
await check('secondVisitRestores',(w)=>{const P=__t.player,c=__t.car();
  return{ok:!__t.TUT&&document.getElementById('stTip').hidden&&P.mode==='car'&&Math.hypot(P.x-w.pos[0],P.z-w.pos[1])<.05&&Math.abs(P.h-w.pos[2])<.01
    &&c.k===w.key&&typeof c.k==='string'&&c.paint===0x2255aa&&Math.abs(c.hp-.6)<.01&&Math.abs(__t.tod-21.3)<1&&__t.camMode===1&&__t.muted===true&&(window.__GFX||{}).level===3
    &&__t.heat===0&&__t.mission&&__t.mission.name==='Testo g.'&&Math.abs(__t.mission.time-123)<60,
    pos:[P.x,P.z,P.h],want:w.pos,car:c,wantCar:w.car,tod:__t.tod,cam:__t.camMode,muted:__t.muted,q:(window.__GFX||{}).level,heat:__t.heat,m:__t.mission&&__t.mission.name};},want);
await p.screenshot({path:shots+'07_restored_car.png'});

// on foot beside the car, then a plain reload
await p.keyboard.press('KeyC');
await p.keyboard.press('KeyE');await until(()=>__t.player.mode==='foot',5000);await p.waitForTimeout(1500);
const foot=await p.evaluate(()=>{__t.store();const P=__t.player;return{pos:[P.x,P.z],car:__t.car()};});
await p.reload({timeout:300000});await ready();
await check('reloadOnFoot',(w)=>{const P=__t.player,c=__t.car();
  return{ok:P.mode==='foot'&&Math.hypot(P.x-w.pos[0],P.z-w.pos[1])<.05&&Math.hypot(c.x-w.car.x,c.z-w.car.z)<.05&&c.k===w.car.k&&c.paint===w.car.paint&&!__t.TUT,
    pos:[P.x,P.z],car:c,want:w};},foot);
await p.screenshot({path:shots+'08_restored_foot.png'});

// new game: one click only arms it, the second wipes the save and reloads into the onboarding
await p.keyboard.press('KeyH');
await check('newGameArms',()=>{const b=document.getElementById('stNew');b.click();return{ok:/dar kartą/.test(b.textContent)&&!!localStorage.getItem('raseiniai-streets-save'),label:b.textContent};});
await Promise.all([p.waitForEvent('load',{timeout:300000}),p.evaluate(()=>document.getElementById('stNew').click())]);await ready();
await check('newGameResets',()=>({ok:!!__t.TUT&&__t.player.mode==='foot'&&__t.cash===0&&__t.save.tut===0&&!__t.save.st&&!document.getElementById('stTip').hidden,cash:__t.cash}));
await p.keyboard.press('Escape');await p.waitForTimeout(300);
await check('escSkips',()=>({ok:!__t.TUT&&__t.save.tut===1&&document.getElementById('stTip').hidden&&!__t.save.ach.start}));
await ctxB.close();

// ---- wording on a phone (touch-first: no N or H steps) and with a gamepad ----
const ctxP=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});await open(ctxP);
await check('phoneWording',()=>{const t=document.getElementById('stTip').textContent;return{ok:document.body.classList.contains('tf')&&__t.TUT.steps.join()==='walk,enter,drive,map,ach'&&/svirtelė kairėje/.test(t),steps:__t.TUT.steps,t};});
await p.screenshot({path:shots+'09_phone.png'});await ctxP.close();
const ctxG=await b.newContext({viewport:{width:1100,height:640}});
await ctxG.addInitScript(()=>{const v=Array.from({length:17},()=>({pressed:false,value:0}));navigator.getGamepads=()=>[{id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c)',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:v}];});
await open(ctxG);
await check('padWording',async()=>{const tip=document.getElementById('stTip');let a=tip.textContent;__t.TUT.i=1;__t.TUT.shown=false;await new Promise(r=>setTimeout(r,300));
  return{ok:/kairioji svirtelė/.test(a)&&/Circle/.test(tip.textContent),a,b:tip.textContent};});
await ctxG.close();

// ---- title: asked for with #title (automated browsers skip it otherwise) ----
const ctxT=await b.newContext({viewport:{width:1100,height:640}});
const titleAt=async()=>{p=await ctxT.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+dir+page+'#title',{timeout:300000});await ready();};
const startsPlay=async(name,t0)=>{const ok=await until(()=>!__t.TV,2500-(Date.now()-t0));const ms=Date.now()-t0;await p.waitForTimeout(150);
  return check(name,([ok,ms])=>{const c=__t.normalCam(),h=document.getElementById('tl');return{ok:ok&&c.d<.8&&c.deg<3&&getComputedStyle(h).display!=='none'&&document.getElementById('tv').hidden,ms,cam:c};},[ok,ms]);};
await titleAt();
await check('titleShown',async()=>{const tv=document.getElementById('tv'),H={tv:!!__t.TV,shown:!tv.hidden,focus:document.activeElement===tv.querySelector('button'),
    hud:['tl','bl'].some(k=>getComputedStyle(document.getElementById(k)).display!=='none')},C=__t.world.cars.filter(c=>c.ai&&!c.cop),P=__t.player,cam=__t.camera.position.clone(),c0=C.map(c=>[c.x,c.z]),p0=[P.x,P.z];
  await new Promise(r=>setTimeout(r,3000));const moved=Math.max(...C.map((c,i)=>Math.hypot(c.x-c0[i][0],c.z-c0[i][1])));
  return{ok:H.tv&&H.shown&&!H.hud&&H.focus&&/Raseiniai Streets/.test(document.getElementById('tv').textContent)&&__t.camera.position.distanceTo(cam)>1&&moved>3&&Math.hypot(P.x-p0[0],P.z-p0[1])<.01,
    ...H,cam:+__t.camera.position.distanceTo(cam).toFixed(1),car:+moved.toFixed(1),you:+Math.hypot(P.x-p0[0],P.z-p0[1]).toFixed(3)};});
await p.screenshot({path:shots+'10_title.png'});
// W starts it; he does not walk while the camera comes down
let t1=Date.now(),me=await p.evaluate(()=>[__t.player.x,__t.player.z]);await p.keyboard.down('KeyW');await p.waitForTimeout(900);
await check('keysDoNotMove',w=>({ok:!!__t.TV&&__t.TV.go!=null&&!__t.KEY.KeyW&&Math.hypot(__t.player.x-w[0],__t.player.z-w[1])<.01,go:__t.TV&&__t.TV.go}),me);
await startsPlay('keyStarts',t1);await p.keyboard.up('KeyW');
await p.keyboard.press('Escape');await p.evaluate(()=>__t.store());
// a returning player: the save made during the title still holds where he is
const was=await p.evaluate(()=>JSON.parse(localStorage.getItem('raseiniai-streets-save')).st);await p.close();
await titleAt();await p.waitForTimeout(5600);
await check('titleSaveKeepsPlace',w=>{__t.store();const s=JSON.parse(localStorage.getItem('raseiniai-streets-save')).st,P=__t.player;
  return{ok:!!__t.TV&&Math.hypot(s.x-w.x,s.z-w.z)<.05&&Math.hypot(P.x-w.x,P.z-w.z)<.05,saved:[s.x,s.z],want:[w.x,w.z],cam:[__t.camera.position.x|0,__t.camera.position.z|0]};},was);
t1=Date.now();await p.click('#tv button');await startsPlay('clickStarts',t1);
await p.screenshot({path:shots+'11_after_start.png'});
await p.goto('file://'+dir+page,{timeout:300000});await ready();
await check('automationSkipsTitle',()=>({ok:!__t.TV&&document.getElementById('tv').hidden&&!document.body.classList.contains('tv')&&getComputedStyle(document.getElementById('tl')).display!=='none'}));
await ctxT.close();

if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
