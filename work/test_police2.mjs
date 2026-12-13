// police2 checks: node test_police2.mjs page.html   (ONLY=traffic runs just the traffic checks, e.g. on a base page)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get cops(){return cops},get heat(){return heat},set heat(v){heat=v},
get bus(){return bus},set bus(v){bus=v},get peds(){return peds},get signals(){return signals},get garages(){return garages},set cash(v){cash=v},
get PW(){return PW},get GVP(){return GVP},get gvpUpdate(){return gvpUpdate},get IDM(){return IDM},get idmAcc(){return idmAcc},get pwSight(){return pwSight},get pwCops(){return pwCops},
get addHeat(){return addHeat},get updatePolice(){return updatePolice},get updateTraffic(){return updateTraffic},get updateMore(){return updateMore},get drawMini(){return drawMini},
light,clearLine,makeCop,removeCop,newCar,aiPlace,syncCar,stars,showWanted,
stub(on){if(on){if(!this._d)this._d=driveCop;driveCop=function(){};}else if(this._d){driveCop=this._d;this._d=null;}},
toastText:()=>document.getElementById('toast').textContent,
reset(){heat=0;showWanted();while(cops.length)removeCop(cops[0]);clearBlocks();const p=PW.patrol;if(p){worldGroup.remove(p.g);world.cars.splice(world.cars.indexOf(p),1);PW.patrol=null;}
  PW.patrolT=1e9;PW.pend.length=0;PW.last=null;PW.seen=false;copSpawnT=0;const c=player.car||world.cars.find(q=>!q.ai&&!q.cop);player.mode='car';player.car=c;
  c.x=world.start[0];c.z=world.start[1];c.h=world.start[2];c.speed=0;player.x=c.x;player.z=c.z;player.h=c.h;syncCar(c);},
at(x,z,h){const c=player.car;c.x=x;c.z=z;if(h!=null)c.h=h;player.x=x;player.z=z;player.h=c.h;},
spot(d,clear){const P=player;for(let k=0;k<72;k++){const a=k/72*TAU,x=P.x+Math.sin(a)*d,z=P.z+Math.cos(a)*d;if(!world.inBuilding(x,z)&&clearLine(x,z,P.x,P.z)===clear)return[x,z];}return null;},
cop(x,z){const c=makeCop(x,z,0);c.block=false;cops.push(c);return c;},
police(n,dt){for(let i=0;i<n;i++)updatePolice(dt);}};`;
fs.writeFileSync(dir+'_police2.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1100,height:640}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
p.setDefaultTimeout(240000);await p.goto('file://'+dir+'_police2.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(500);
const fails=[];
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};
const only=process.env.ONLY;

await check('trafficCost',()=>{const T=__t,W=T.world;let ms=1e9;for(let r=0;r<7;r++){const t=performance.now();for(let i=0;i<300;i++)T.updateTraffic(1/60);ms=Math.min(ms,(performance.now()-t)/300);}
  return{ok:true,msPerUpdateTraffic:+ms.toFixed(4),cars:W.cars.length};});

if(only!=='traffic'){
await check('seenByCopCountsAtOnce',()=>{const T=__t;T.reset();const s=T.spot(20,true);if(!s)return{ok:false,err:'no clear spot'};T.cop(s[0],s[1]);T.pwSight();
  T.addHeat(1);const r={heat:T.heat,pending:T.PW.pend.length,sees:T.cops[0].sees};T.reset();return{ok:r.heat===1&&r.pending===0&&r.sees,...r};});

await check('pedOnlyReportsLate',()=>{const T=__t;T.reset();T.pwSight();T.addHeat(1);const r=T.PW.pend[0];
  return{ok:T.heat===0&&!!r&&r.at-T.PW.t>=3&&r.at-T.PW.t<=6,heat:T.heat,delayS:r&&+(r.at-T.PW.t).toFixed(2)};});

await check('reportCarriesIncident',()=>{const T=__t;T.stub(true);const P=T.player,x0=P.x,z0=P.z,h0=P.h,due=T.PW.pend[0].at-T.PW.t;
  T.at(x0+Math.sin(h0)*40,z0+Math.cos(h0)*40);let t=0;while(T.heat<1&&t<8){T.police(1,.05);t+=.05;}
  const L=T.PW.last,arrived=+t.toFixed(2);T.police(40,.05);const c=T.cops.find(c=>c.goal);
  const r={arrivedS:arrived,dueS:+due.toFixed(2),lastAtCrimeM:L&&+Math.hypot(L.x-x0,L.z-z0).toFixed(2),lastHeadingErr:L&&+Math.abs(L.h-h0).toFixed(3),
    lastToPlayerM:L&&+Math.hypot(L.x-P.x,L.z-P.z).toFixed(1),cops:T.cops.length,copState:c&&c.st,copGoalToCrimeM:c&&+Math.hypot(c.goal.x-x0,c.goal.z-z0).toFixed(1),
    spawnM:T.cops.map(c=>Math.round(Math.hypot(c.x-P.x,c.z-P.z)))};
  T.stub(false);T.reset();
  return{ok:arrived>=3&&arrived<=6.05&&Math.abs(arrived-due)<.06&&r.lastAtCrimeM<.01&&r.lastHeadingErr<1e-6&&r.lastToPlayerM>39&&r.cops>=1&&(c?c.st==='respond'||c.st==='search':false)&&r.copGoalToCrimeM<30
    &&r.spawnM.every(d=>d>=95&&d<=125),...r};});

await check('starsDecayOnlyUnseen',()=>{const T=__t;T.reset();T.stub(true);T.heat=2.5;T.showWanted();const s=T.spot(15,true);const c=T.cop(s[0],s[1]);
  T.police(600,.1);const seenStars=T.stars(),seenFlash=document.getElementById('stars').classList.contains('unseen');
  c.x+=600;let t=0,to1=null,to0=null,flash=false;while(t<70&&T.stars()>0){T.police(1,.1);t+=.1;if(T.stars()===1&&to1==null)to1=+t.toFixed(1);if(document.getElementById('stars').classList.contains('unseen'))flash=true;}
  to0=+t.toFixed(1);const toast=T.toastText();T.stub(false);T.reset();
  return{ok:seenStars===2&&!seenFlash&&flash&&Math.abs(to1-40)<.3&&Math.abs(to0-60)<.4&&/Pabėgai nuo policijos/.test(toast),seenStarsAfter60s:seenStars,toOneStarS:to1,toNoStarsS:to0,flashedWhileUnseen:flash,toast};});

await check('hideBehindBuilding',()=>{const T=__t;T.reset();T.stub(true);T.heat=1.5;T.showWanted();const s=T.spot(25,true);const c=T.cop(s[0],s[1]);T.police(3,.05);
  const was=T.PW.seen,P=T.player,x0=P.x,z0=P.z;let hide=null;
  for(let d=10;d<45&&!hide;d+=3)for(let k=0;k<48;k++){const a=k/48*Math.PI*2,x=x0+Math.sin(a)*d,z=z0+Math.cos(a)*d;if(!T.world.inBuilding(x,z)&&!T.clearLine(c.x,c.z,x,z)&&Math.hypot(c.x-x,c.z-z)>12){hide=[x,z];break;}}
  if(!hide){T.stub(false);T.reset();return{ok:false,err:'no hiding spot'};}
  T.at(hide[0],hide[1]);T.police(1,.05);const oneMiss=T.PW.seen;T.police(1,.05);const twoMiss=T.PW.seen;
  T.drawMini();const L=T.PW.last,lastAt=L&&+Math.hypot(L.x-hide[0],L.z-hide[1]).toFixed(2);T.police(20,.05);const kept=T.PW.last===L;
  let t=.1;while(t<30&&T.stars()>0){T.police(1,.1);t+=.1;}const toast=T.toastText();T.stub(false);T.reset();
  return{ok:was&&oneMiss&&!twoMiss&&lastAt<.01&&kept&&Math.abs(t+1-20)<.4&&/Pabėgai nuo policijos/.test(toast),seenBefore:was,afterOneMiss:oneMiss,afterTwoMisses:twoMiss,lastSeenAtLastSeenFrameM:lastAt,lastKeptWhileUnseen:kept,lostAfterUnseenS:+(t+1).toFixed(1),copToHideM:+Math.hypot(c.x-hide[0],c.z-hide[1]).toFixed(1)};});

await check('searchFollowsHeading',()=>{const T=__t;T.reset();T.stub(true);const P=T.player,x0=P.x,z0=P.z,H=.7;T.heat=1.5;T.showWanted();
  T.PW.last={x:x0,z:z0,h:H,t:T.PW.t};T.at(x0+400,z0);const c=T.cop(x0+4,z0);T.pwSight();const legs=[];
  for(let i=0;i<5;i++){if(i)c.goalT=0;T.pwCops(.016);const a=c.aim;legs.push({st:c.st,r:+Math.hypot(a[0]-x0,a[1]-z0).toFixed(1),degOff:+(Math.abs(Math.atan2(Math.sin(a[2]-H),Math.cos(a[2]-H)))*57.3).toFixed(1),goalToAimM:+Math.hypot(c.goal.x-a[0],c.goal.z-a[1]).toFixed(1)});}
  T.stub(false);T.reset();
  return{ok:legs.every(l=>l.st==='search')&&legs.slice(0,3).every((l,i)=>Math.abs(l.r-50*(i+1))<.1&&l.degOff<=30)&&legs.slice(3).every(l=>l.r<=60),legs};});

await check('garageLosesPolice',()=>{const T=__t;T.reset();const g=T.garages[0];if(!g)return{ok:false,err:'no garage'};T.cash=1000;T.heat=2.5;T.showWanted();T.pwSight();T.addHeat(1);
  const pend=T.PW.pend.length,c=T.player.car;c.hp=.5;T.at(g.x+40,g.z);T.updateMore(.03);T.at(g.x,g.z);c.speed=0;T.updateMore(.03);
  const r={pendBefore:pend,heat:T.heat,pend:T.PW.pend.length,last:T.PW.last,toast:T.toastText()};T.reset();return{ok:pend===1&&r.heat===0&&r.pend===0&&!r.last,...r};});

// a cop beside the stopped player fills the busted bar under the stars; it must have a visible width while it fills
await check('bustBarShowsWhileArrest',()=>{const T=__t;T.reset();T.stub(true);T.heat=2.5;T.showWanted();const s=T.spot(4,true);if(!s)return{ok:false,err:'no spot'};T.cop(s[0],s[1]);
  T.police(40,1/60);const w=document.getElementById('bustWrap'),bar=document.getElementById('bust'),r={hidden:w.hidden,wrapW:Math.round(w.getBoundingClientRect().width),barW:Math.round(bar.getBoundingClientRect().width)};
  while(T.cops.length)T.removeCop(T.cops[0]);T.police(40,1/60);r.hiddenAfter=w.hidden;T.reset();T.stub(false);
  return{ok:!r.hidden&&r.wrapW>=100&&r.barW>0&&r.hiddenAfter,...r};});

// gvpoker's escape: dawn starts it, the chase holds two stars for GVP_CHASE s, then it ends once the stars run out unseen
await check('gvpokerChase',()=>{const T=__t,G=T.GVP,P=T.player;T.reset();G.busted=false;G.scene=null;G.stage='dawn';G.dawnT=0;
  T.gvpUpdate(.05);const reported=T.PW.pend.length===1&&T.stars()===0;T.gvpUpdate(.05);const held=T.stars();
  let near=1e9,seenAt=null;for(let i=0;i<600&&seenAt==null;i++){P.car.speed=5;T.updatePolice(.05);T.gvpUpdate(.05);for(const c of T.cops)near=Math.min(near,Math.hypot(c.x-P.x,c.z-P.z));if(T.PW.seen)seenAt=+(i*.05).toFixed(1);}
  T.heat=0;T.showWanted();while(T.cops.length)T.removeCop(T.cops[0]);T.gvpUpdate(.05);const back=T.stars();
  G.escT=300;T.stub(true);let t=0;while(t<90&&G.stage==='escape'){P.car.speed=5;T.updatePolice(.1);T.gvpUpdate(.1);t+=.1;}
  const r={reportedLate:reported,starsHeld:held,copsNearestM:+near.toFixed(1),copSawPlayerAtS:seenAt,starsBackAfterShakeOff:back,stageAfter:G.stage,endedAfterS:+t.toFixed(1),busted:G.busted};
  P.car.speed=0;T.stub(false);G.stage=null;T.reset();
  return{ok:reported&&held>=2&&seenAt!=null&&back>=2&&r.stageAfter==='toHome'&&Math.abs(t-60)<1.5,...r};});

await check('policeCost',()=>{const T=__t;T.reset();T.heat=3.5;T.showWanted();T.police(120,1/60);
  let ms=1e9;for(let r=0;r<5;r++){const t=performance.now();T.police(120,1/60);ms=Math.min(ms,(performance.now()-t)/120);}
  const st=T.cops.map(c=>c.st);T.reset();return{ok:ms<1,msPerUpdatePolice:+ms.toFixed(3),cops:st};});
}

await p.evaluate(()=>{window.fresh=()=>{const T=__t,W=T.world;for(const c of W.cars)if(c!==T.player.car&&c.ai){c.x=-9999;c.z=-9999;c.ai=null;}
  const pc=T.player.car;pc.x=-9000;pc.z=-9000;T.player.x=pc.x;T.player.z=pc.z;window.__bus=T.bus;T.bus=null;for(const q of T.peds)if(q.mode==='cross'||q.mode==='flee'||q.mode==='down')q.mode='walk';return W;};});

if(only!=='traffic')await check('idmEquilibrium',()=>{const T=__t,P=T.IDM.car,v=10,s=P.s0+v*P.T;return{ok:Math.abs(T.idmAcc(P,v,s,v))<1e-9&&Math.abs(T.idmAcc(P,0,P.s0,0))<1e-9&&T.idmAcc(P,v,s,0)<-2,
  accAtEqGap:T.idmAcc(P,v,s,v),closingAcc:+T.idmAcc(P,v,s,0).toFixed(2)};});

await check('followMovingLeader',()=>{const T=__t,W=fresh(),G=W.graph;let e=null,best=0;
  for(const [k,n] of G)for(const o of n.out){const m=G.get(o);if(!m||n.cls>1)continue;const L=Math.hypot(m.x-n.x,m.z-n.z);if(L>best){best=L;e=[k,o,L];}}
  const [k,o,L]=e,A=G.get(k),B=G.get(o),hx=(B.x-A.x)/L,hz=(B.z-A.z)/L,place=(c,s)=>{c.x=A.x+hx*s-hz*1.7;c.z=A.z+hz*s+hx*1.7;c.h=Math.atan2(hx,hz);};
  const f=T.newCar(0,0,0,0xaa2222),ld=T.newCar(0,0,0,0x2222aa);f.ai={from:k,to:o,t:.02,len:L,cruise:13};T.aiPlace(f,true);f.speed=10;
  let s=35,minGap=99,dips=0,low=false,maxDec=0,v0=f.speed;ld.speed=6;place(ld,s);
  for(let i=0;i<60*40&&s<L-6;i++){s+=6/60;place(ld,s);T.updateTraffic(1/60);const g=Math.hypot(ld.x-f.x,ld.z-f.z)-4.5;minGap=Math.min(minGap,g);
    maxDec=Math.max(maxDec,(v0-f.speed)*60);v0=f.speed;if(f.speed<2&&!low){low=true;dips++;}if(f.speed>4)low=false;}
  const r={edgeM:+L.toFixed(0),minGapM:+minGap.toFixed(2),endGapM:+(Math.hypot(ld.x-f.x,ld.z-f.z)-4.5).toFixed(2),endSpeed:+f.speed.toFixed(2),leader:6,stopDips:dips,maxDecel:+maxDec.toFixed(1)};
  for(const c of[f,ld]){W.cars.splice(W.cars.indexOf(c),1);c.g.parent&&c.g.parent.remove(c.g);}
  return{ok:r.minGapM>1.5&&Math.abs(r.endSpeed-6)<1&&r.endGapM>5&&r.endGapM<14&&dips===0,...r};});

await check('redLightQueue',()=>{const T=__t,W=fresh(),G=W.graph,keyOf=n=>{for(const [k,v] of G)if(v===n)return k;};let S=null;
  for(const s of T.signals){const kn=keyOf(s.n);for(const [k,v] of G)if(v.out.includes(kn)){const L=Math.hypot(s.n.x-v.x,s.n.z-v.z);if(L>=55&&(!S||L>S.L))S={s,k,kn,L};}}
  if(!S)return{ok:false,err:'no approach'};
  const {s,k,kn,L}=S,A=G.get(k),hd=Math.atan2(s.n.x-A.x,s.n.z-A.z);let tr=0,tg=0;
  for(let t=0;t<30;t+=.5){s.t=t;if(T.light(s,hd)==='r'){tr=t;break;}}for(let t=0;t<30;t+=.5){s.t=t;if(T.light(s,hd)==='g'){tg=t;break;}}
  const cars=[.05,.3,.55].map(t=>{const c=T.newCar(0,0,0,0xaa2222);c.ai={from:k,to:kn,t,len:L,cruise:11};T.aiPlace(c,true);c.speed=9;return c;});
  const al=c=>(s.n.x-c.x)*Math.sin(hd)+(s.n.z-c.z)*Math.cos(hd);
  let restarts=0,minGap=99,maxDec=0;const low=cars.map(()=>false),v0=cars.map(c=>c.speed);
  for(let i=0;i<60*14;i++){s.t=tr;T.updateTraffic(1/60);cars.forEach((c,j)=>{if(c.speed<.3)low[j]=true;else if(low[j]&&c.speed>1){restarts++;low[j]=false;}maxDec=Math.max(maxDec,(v0[j]-c.speed)*60);v0[j]=c.speed;});
    for(let j=1;j<3;j++)minGap=Math.min(minGap,Math.hypot(cars[j].x-cars[j-1].x,cars[j].z-cars[j-1].z)-4.5);}
  const stop={frontCarToSignalM:+al(cars[2]).toFixed(2),gapsM:[1,2].map(j=>+(Math.hypot(cars[j].x-cars[j-1].x,cars[j].z-cars[j-1].z)-4.5).toFixed(2)),speeds:cars.map(c=>+c.speed.toFixed(2))};
  const p0=cars.map(c=>[c.x,c.z]);let gMin=99;for(let i=0;i<60*6;i++){s.t=tg;T.updateTraffic(1/60);for(let j=1;j<3;j++)gMin=Math.min(gMin,Math.hypot(cars[j].x-cars[j-1].x,cars[j].z-cars[j-1].z)-4.5);}
  const moved=cars.map((c,j)=>+Math.hypot(c.x-p0[j][0],c.z-p0[j][1]).toFixed(1));
  for(const c of cars){W.cars.splice(W.cars.indexOf(c),1);c.g.parent&&c.g.parent.remove(c.g);}
  return{ok:restarts===0&&minGap>1.2&&stop.frontCarToSignalM>4&&stop.speeds.every(v=>v<.2)&&moved.every(m=>m>8)&&gMin>1,approachM:+L.toFixed(0),restartsOnRed:restarts,minGapOnRedM:+minGap.toFixed(2),maxDecel:+maxDec.toFixed(1),stop,movedOnGreenM:moved,minGapOnGreenM:+gMin.toFixed(2)};});


await p.evaluate(()=>{__t.bus=window.__bus;});
await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
