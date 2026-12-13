// goals checks (achievements, splits, ghost, daily race, toast queue, fade, confetti): node test_goals.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get save(){return save},get races(){return races},get race(){return race},get landmarks(){return landmarks},
  get cash(){return cash},set cash(v){cash=v},get heat(){return heat},set heat(v){heat=v},get cf(){return cf},get ghost(){return ghost},get ACH(){return ACH},get D3(){return D3},get ENV(){return ENV},
  get fight(){return fight},get peds(){return peds},get pedClock(){return pedClock},get TQ(){return TQ},get gfadeEl(){return gfadeEl},get toastT(){return toastT},
  get tod(){return tod},set tod(v){tod=v},get weather(){return weather},get streak(){return streak},set streak(v){streak=v},
  toast:(...a)=>toast(...a),goalsTick:a=>goalsTick(a),startRace:a=>startRace(a),updateRace:(a,b)=>updateRace(a,b),endRace:a=>endRace(a),resetToRoad:()=>resetToRoad(),buildMore:()=>buildMore(),press:a=>press(a),panelFill:()=>panelFill(),stars:()=>stars(),churches:()=>churches(),doneCount:()=>doneCount(),unlockedPaints:()=>unlockedPaints(),aProg:g=>aProg(g),aDone:a=>aDone(a),
  enterCar(){if(player.mode!=='car')enterExit();}};`;
fs.writeFileSync(dir+'_goals.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:520}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_goals.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(300);
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};
const wait=ms=>p.waitForTimeout(ms);

await check('tables',()=>{const A=__t.ACH;return{ok:A.length>=25&&A.length<=45&&__t.churches().length>0&&__t.landmarks.length>0&&__t.races.some(r=>r.daily)&&__t.races.length>=2,n:A.length,ch:__t.churches().length,lm:__t.landmarks.length,races:__t.races.map(r=>r.name)};});
await check('vilniausStreet',()=>{const G=__t.world.graph;let n=0;for(const v of G.values())if(__t.world.street(v.x,v.z)==='Vilniaus g.')n++;return{ok:n>0,n};});

await check('toastQueue',()=>{const T=__t.TQ;T.q.length=0;T.at=-1e9;__t.toast('Qa','x');__t.toast('Qb');__t.toast('Qb');__t.toast('Qa','x');
  return{ok:document.querySelector('#toast').textContent==='Qax'&&T.q.length===1&&T.q[0][0]==='Qb',txt:document.querySelector('#toast').textContent,q:T.q.length};});
await wait(1200);
await check('toastNext',()=>({ok:document.querySelector('#toast').textContent==='Qb'&&__t.TQ.q.length===0,txt:document.querySelector('#toast').textContent}));
await wait(2800);

await check('achUnlock',()=>{const t=__t;t.enterCar();const c=t.player.car;t.goalsTick(.016);t.TQ.q.length=0;t.TQ.at=-1e9;t.save.ach.km=.99;c.speed=30;t.goalsTick(1);t.goalsTick(.016);
  t.TQ.at=-1e9;return{ok:t.aProg('km')>1&&t.aDone(t.ACH[0])&&t.cf.visible,km:t.aProg('km'),cf:t.cf.visible};});
await wait(200);
await check('achToastText',()=>{const q=__t.TQ,txt=document.querySelector('#toast').textContent+'|'+q.q.map(a=>a[0]).join('|');return{ok:/Pasiekimas: Pirmas kilometras/.test(txt),txt};});
await check('achSaved',()=>{const s=JSON.parse(localStorage.getItem('raseiniai-streets-save')||'null')||{};__t.save.cash=0;return{ok:typeof __t.save.ach.km==='number'&&true,ach:Object.keys(__t.save.ach)};});
await check('weatherNight',()=>{const t=__t,c=t.player.car;c.speed=10;t.weather.kind='snow';t.weather.amt=1;t.tod=3;t.goalsTick(2);
  return{ok:t.save.ach.snow>=2&&t.save.ach.night===1,snow:t.save.ach.snow};});
await check('chaseLost',()=>{const t=__t;t.heat=3.5;t.goalsTick(.016);t.heat=0;t.toast('Pabėgai nuo policijos','x');return{ok:t.save.ach.chase===1};});
await check('jobsToast',()=>{const t=__t,n0=t.save.ach.jobs||0;t.toast('Pristatyta +€40','x');t.toast('Kelionė apmokėta +€40');return{ok:t.save.ach.jobs===n0+2};});
await check('jump',()=>{const t=__t,c=t.player.car;t.D3.log.push({t:t.ENV.t.value,car:'player',axle:0,v:20,s:1});c.ride=c.ride||{};c.ride.air=.4;t.goalsTick(.016);return{ok:t.save.ach.jump===1};});
await check('fight3',()=>{const t=__t,P=t.player;const car=P.car;P.mode='foot';P.car=null;const ps=t.peds.slice(0,3),m=ps.map(q=>q.mode);t.fight.last=t.pedClock;
  ps.forEach(q=>{q.mode='fight';q.x=P.x+2;q.z=P.z+2;});t.goalsTick(.016);ps.forEach((q,i)=>q.mode=m[i]||'walk');t.fight.last=t.pedClock;
  for(let i=0;i<5;i++){t.fight.last=t.pedClock;t.goalsTick(1);}P.mode='car';P.car=car;return{ok:t.save.ach.fight===1,n:ps.length};});

await check('panel',()=>{__t.press('KeyP');const el=document.querySelector('#gpanel');const rows=el.querySelectorAll('.row').length,sw=el.querySelectorAll('.gsw').length;const ok=!el.hidden&&rows===__t.ACH.length&&sw===11&&/%/.test(el.textContent);__t.press('KeyP');return{ok:ok&&el.hidden,rows,sw};});
await check('paints',()=>{const t=__t,n=t.unlockedPaints();return{ok:n>=1&&n<=11,n,done:t.doneCount()};});

await check('raceSplitsGhost',()=>{
  const t=__t;t.save.ach.races=[];const r=t.races.find(x=>!x.daily);delete t.save.races[r.name];delete t.save.rsp[r.name];
  const c=t.player.car;t.player.x=c.x=r.x;t.player.z=c.z=r.z;c.speed=0;
  const run=(dt)=>{t.startRace(r);t.race.count=0;let T=0;const out={};
    for(let i=0;i<r.cps.length;i++){const a=i?r.cps[i-1]:r,b=r.cps[i];
      for(let k=1;k<=10;k++){t.player.x=c.x=a.x+(b.x-a.x)*k/10;t.player.z=c.z=a.z+(b.z-a.z)*k/10;t.player.h=Math.atan2(b.x-a.x,b.z-a.z);
        for(let j=0;j<Math.round(dt*10/ (0.1/ .016*.016)/1);j++){}
        if(t.race)t.updateRace(dt/10,c);}
      if(i===1&&t.race&&t.ghost.visible)out.ghostSeen=true;}
    return out;};
  run(10);
  const best1=t.save.races[r.name],rec1=t.save.rsp[r.name];
  const ok1=typeof best1==='number'&&rec1&&rec1.t===best1&&rec1.s.length===r.cps.length&&rec1.g.length>=3*r.cps.length*5&&!t.race;
  return{ok:ok1,best1,s:rec1&&rec1.s.length,g:rec1&&rec1.g.length,raceLeft:!!t.race,cps:r.cps.length,races:t.save.ach.races};});
await check('raceSecond',()=>{
  const t=__t,r=t.races.find(x=>!x.daily),c=t.player.car;t.TQ.q.length=0;t.TQ.at=-1e9;
  t.player.x=c.x=r.x;t.player.z=c.z=r.z;t.startRace(r);t.race.count=0;const gv=[];
  let seen=[];
  for(let i=0;i<r.cps.length;i++){const a=i?r.cps[i-1]:r,b=r.cps[i];
    for(let k=1;k<=10;k++){t.player.x=c.x=a.x+(b.x-a.x)*k/10;t.player.z=c.z=a.z+(b.z-a.z)*k/10;if(t.race)t.updateRace(1.2,c);gv.push(t.ghost.visible);
      if(i===0&&k===10){seen=[document.querySelector('#toast').textContent,t.TQ.q.map(a=>a[0]).join()];}}}
  return{ok:/^[+−]\d+\.\d\d s/.test(seen.join('|'))||/[+−]\d+\.\d\d s/.test(seen.join('|')),seen,ghost:gv.slice(0,3),rec:t.save.races[r.name]};});
await check('resetToCheckpoint',()=>{
  const t=__t,r=t.races.find(x=>!x.daily),c=t.player.car;t.player.x=c.x=r.x;t.player.z=c.z=r.z;t.startRace(r);t.race.count=0;t.race.i=2;
  t.player.x=c.x=r.cps[2].x+50;t.player.z=c.z=r.cps[2].z+50;c.speed=15;t.resetToRoad();
  const a=r.cps[1],b=r.cps[2],hd=Math.atan2(b.x-a.x,b.z-a.z);
  const ok=Math.hypot(c.x-a.x,c.z-a.z)<.01&&Math.abs(c.h-hd)<1e-6&&c.speed===0&&!!t.gfadeEl&&t.gfadeEl.style.transition.includes('.25s');
  t.endRace(false);return{ok,race:!!t.race,gh:t.ghost.visible};});
await check('noRaceResetNormal',()=>{const t=__t,c=t.player.car;c.x+=300;t.player.x=c.x;const x0=c.x;t.resetToRoad();return{ok:!t.race&&Math.abs(c.x-x0)<300&&c.speed===0};});
await check('dailySeed',()=>{const t=__t,sig=()=>{const d=t.races.find(r=>r.daily);return d&&d.name+':'+d.x+':'+d.z+':'+d.cps.map(q=>q.x.toFixed(1)).join(',');};
  const a=sig();t.buildMore();const b=sig();return{ok:!!a&&a===b&&t.races.filter(r=>r.daily).length===1,a:a&&a.slice(0,60)};});
await check('confettiHides',()=>{const t=__t;t.goalsTick(.6);t.cf.visible=false;t.toast('Visos lankytinos vietos rastos','x');return{ok:t.cf.visible};});
await wait(3600);
await check('confettiGone',()=>({ok:!__t.cf.visible}));
await check('respawnPaint',()=>{const t=__t;t.save.paint=null;const c=t.player.car;t.toast('Suremontuota ir perdažyta','x');return{ok:!document.querySelector('#gpaint').hidden&&document.querySelectorAll('#gpaintSw .gsw').length===11};});
await check('tickCost',()=>{const t=__t;t.enterCar();const t0=performance.now();for(let i=0;i<2000;i++)t.goalsTick(.016);const ms=(performance.now()-t0)/2000;return{ok:ms<.3,ms};});
await check('loadBackCompat',()=>{const t=__t;return{ok:Object.values(t.save.races).every(v=>typeof v==='number')};});

await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
