// crashsnd checks: node test_crashsnd.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get CXD(){return CXD},get debris(){return debris},get emitDebris(){return emitDebris},get updateDebris(){return updateDebris},GYl:(x,z)=>GY(x,z)+world.surf(x,z),get player(){return player},get CX(){return CX},get snd(){return snd},get AC(){return AC},get camera(){return camera},
  get cops(){return cops},get peds(){return peds},get CS(){return CS},get heat(){return heat},set heat(v){heat=v},get muted(){return muted},set muted(v){muted=v},
  get cxPlay(){return cxPlay},get cxStatic(){return cxStatic},get carImpact(){return carImpact},get crashFX(){return crashFX},get carHitCar(){return carHitCar},get copRam(){return copRam},get runOver(){return runOver},get carBumpSound(){return carBumpSound},get csShot(){return csShot},get stars(){return stars},makeCop,newCar,d3P,parkedNear};`;
fs.writeFileSync(dir+'_crashsnd.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:520}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_crashsnd.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.keyboard.press('KeyW');await p.waitForTimeout(1500);
await p.waitForFunction(()=>__t.CX.ok,null,{timeout:30000});
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};
await p.evaluate(()=>{const T=__t,A=T.AC,s0=A.createBufferSource.bind(A),p0=A.createStereoPanner.bind(A);window.__log=[];
  const names=new Map(Object.entries(T.CX.buf).map(([k,v])=>[v,k]));
  A.createBufferSource=()=>{const s=s0(),st=s.start.bind(s);s.start=(t)=>{const n=names.get(s.buffer);if(n)__log.push({n,rate:s.playbackRate.value,pan:s.__pan});return st(t);};
    return s;};
  window.__go=(fn)=>{__log.length=0;T.CX.t={};T.CX.o.clear();return fn();};
  window.__cam=()=>T.camera.position;});

await check('allClipsDecode',()=>({ok:__t.CX.ok&&Object.keys(__t.CX.buf).length===15,n:__t.CX.n}));
await check('volumeRisesWithSpeed',()=>{const T=__t,c=T.camera.position;const v=s=>{T.CX.t={};return T.cxPlay('wall',s,c.x+5,c.z,1300);};
  const a=[4,8,11,14,17].map(v);return{ok:a.every((x,i)=>i==0||x>a[i-1])&&v(2)===0,a};});
await check('poleQuieterThanWall',()=>{const T=__t,c=T.camera.position,v=t=>{T.CX.t={};return T.cxPlay(t,10,c.x+5,c.z,1300);};const w=v('wall'),q=v('pole');return{ok:q<w*.5,w,q};});
await check('neverSameVariantTwice',()=>{const T=__t,c=T.camera.position;let bad=0,seen=new Set(),last=null;
  for(const t of['car','wall','pole','thud','body','glass']){last=null;for(let i=0;i<60;i++){__go(()=>T.cxPlay(t,20,c.x+4,c.z,1300));const n=__log.find(x=>x.n.startsWith(t)).n;if(n===last)bad++;last=n;seen.add(n);}}
  return{ok:bad===0&&seen.size===15,bad,seen:seen.size};});
await check('rateRanges',()=>{const T=__t,c=T.camera.position;const r={};
  for(const t of['car','wall','pole','thud','body']){let lo=9,hi=0;for(let i=0;i<80;i++){__go(()=>T.cxPlay(t,20,c.x+4,c.z,1300));const x=__log[0].rate;lo=Math.min(lo,x);hi=Math.max(hi,x);}r[t]=[+lo.toFixed(3),+hi.toFixed(3)];}
  const ok=r.car[0]>=.9/1.001&&r.car[1]<=1.15*1.0001&&r.pole[0]>=.95/1.001&&r.pole[1]<=1.25*1.0001&&r.car[1]-r.car[0]>.1;return{ok,r};});
await check('minGapAndPerObject',()=>{const T=__t,c=T.camera.position;T.CX.t={};T.CX.o.clear();const a=T.cxPlay('wall',15,c.x+5,c.z,1300),b=T.cxPlay('wall',15,c.x+5,c.z,1300);
  T.CX.t={};const k={};const d=T.cxPlay('wall',15,c.x+5,c.z,1300,k);T.CX.t={};const e=T.cxPlay('wall',15,c.x+5,c.z,1300,k);T.CX.t={};const f=T.cxPlay('wall',15,c.x+5,c.z,1300,{});
  return{ok:a>0&&b===0&&d>0&&e===0&&f>0,a,b,d,e,f};});
await check('glassAboveTwelve',()=>{const T=__t,c=T.camera.position;__go(()=>T.cxPlay('wall',9,c.x+5,c.z,1300));const lo=__log.map(x=>x.n);
  __go(()=>T.cxPlay('wall',16,c.x+5,c.z,1300));const hi=__log.map(x=>x.n);__go(()=>T.cxPlay('pole',20,c.x+5,c.z,1300));const po=__log.length;
  return{ok:lo.length===1&&hi.length===2&&hi.some(n=>n.startsWith('glass'))&&po===1,lo,hi,po};});
await check('positional',()=>{const T=__t,c=T.camera.position;T.camera.getWorldDirection(new T.camera.position.constructor());
  const f=T.camera.getWorldDirection(new c.constructor());const rx=-f.z,rz=f.x;let pans=[];const A=T.AC,p0=A.createStereoPanner.bind(A);A.createStereoPanner=()=>{const q=p0();pans.push(q);return q;};
  T.CX.t={};const r=T.cxPlay('car',15,c.x+rx*20,c.z+rz*20,1300);const pr=pans.at(-1).pan.value;
  T.CX.t={};const l=T.cxPlay('car',15,c.x-rx*20,c.z-rz*20,1300);const pl=pans.at(-1).pan.value;
  T.CX.t={};const near=T.cxPlay('car',15,c.x+rx*6,c.z+rz*6,1300);T.CX.t={};const far=T.cxPlay('car',15,c.x+rx*90,c.z+rz*90,1300);T.CX.t={};const out=T.cxPlay('car',15,c.x+rx*200,c.z+rz*200,1300);
  A.createStereoPanner=p0;
  return{ok:pr>.3&&pl<-.3&&near>r&&r>far&&far>0&&out===0,pr,pl,near,r,far,out};});
await check('massLouderAndLower',()=>{const T=__t,c=T.camera.position;const run=m=>{__go(()=>T.cxPlay('wall',15,c.x+5,c.z,m));return{r:__log[0].rate,v:T.cxPlay('wall',15,c.x+5,c.z,m)};};
  let a=0,b=0,ra=0,rb=0;for(let i=0;i<40;i++){__go(()=>{T.cxPlay('wall',15,c.x+5,c.z,1100)});ra+=__log[0].rate;T.CX.t={};a=T.cxPlay('wall',15,c.x+5,c.z,1100);}
  for(let i=0;i<40;i++){__go(()=>{T.cxPlay('wall',15,c.x+5,c.z,12000)});rb+=__log[0].rate;T.CX.t={};T.CX.o.clear();b=T.cxPlay('wall',15,c.x+5,c.z,12000);}
  return{ok:b>a*1.5&&rb<ra*.75,a,b,ra:ra/40,rb:rb/40};});
await check('staticClassification',()=>{const T=__t,c=T.world.cars[0],pc={x:c.x,z:c.z,h:c.h,g:c.g,speed:0};
  const kind=(n)=>{__go(()=>T.cxStatic(pc,n,15));return __log[0]?.n.replace(/\d+$/,'');};
  const park=T.parkedNear(c.x,c.z)[0];const pk=park?{x:park.x,z:park.z,h:park.h,speed:0}:null;
  const r={prop:kind({nx:1,nz:0,prop:{x:0,z:0,r:.1}}),shortSeg:kind({nx:1,nz:0,prop:[0,0,.2,0]}),longSeg:kind({nx:1,nz:0,prop:[0,0,9,0]}),bld:kind({nx:1,nz:0})};
  if(pk){__go(()=>T.cxStatic(pk,{nx:1,nz:0},15));r.parked=__log[0]?.n.replace(/\d+$/,'');}
  return{ok:r.prop==='pole'&&r.shortSeg==='pole'&&r.longSeg==='wall'&&r.bld==='wall'&&(!pk||r.parked==='car'),r};});
await check('carImpactWrapperWalls',()=>{const T=__t;T.player.mode='car';const c=T.player.car;
  T.CX.t={};T.CX.o.clear();__log.length=0;T.carImpact(c,{nx:1,nz:0},14);const n1=__log.map(x=>x.n.replace(/\d+$/,''));
  T.CX.t={};T.CX.o.clear();__log.length=0;T.carImpact(c,{nx:1,nz:0,prop:{x:1,z:1,r:.1}},14);const n2=__log.map(x=>x.n.replace(/\d+$/,''));
  return{ok:n1[0]==='wall'&&n2[0]==='pole'&&n2.length===1,n1,n2};});
await check('carHitCarWrapper',()=>{const T=__t;T.player.mode='car';const c=T.player.car,o=T.world.cars.find(q=>q!==c);o.hitT=0;o.x=c.x+3;o.z=c.z;
  __go(()=>T.carHitCar(c,o,1,0,12));const a=__log.map(x=>x.n.replace(/\d+$/,''));__log.length=0;T.CX.t={};T.carHitCar(c,o,1,0,12);const b=__log.length;
  return{ok:a[0]==='car'&&b===0,a,b};});
await check('copRamPositional',()=>{const T=__t,c=T.player.car;T.heat=99;while(T.cops.length)T.cops.pop();const cop=T.makeCop(c.x+2,c.z,0);T.cops.push(cop);cop.ramT=0;cop.speed=12;
  __go(()=>T.copRam(cop,.016));const a=__log.map(x=>x.n.replace(/\d+$/,''));return{ok:a.includes('car'),a,stars:T.stars()};});
await check('runOverBody',()=>{const T=__t,c=T.player.car;c.speed=10;const p=T.peds.find(q=>q.mode!=='down'&&q.mode!=='hide')||T.peds[0];
  const fx=Math.sin(c.h),fz=Math.cos(c.h);p.mode='walk';p.x=c.x+fx*1.5;p.z=c.z+fz*1.5;__go(()=>T.runOver(p));const a=__log.map(x=>x.n.replace(/\d+$/,''));
  return{ok:a[0]==='body'&&p.mode==='down',a};});
await check('bumpThud',()=>{const T=__t;__go(()=>T.carBumpSound(.8));const a=__log.map(x=>x.n.replace(/\d+$/,''));__go(()=>T.carBumpSound(.15));const b=__log.length;
  return{ok:a.includes('thud')&&b===0,a,b};});
await check('oldCrashClipsSilenced',()=>{const T=__t;return{ok:T.csShot('crash_big',T.snd.master,1)===0&&T.csShot('crash_small',T.snd.master,1)===0&&T.csShot('glass',T.snd.master,0)>0};});
await check('mutedPlaysNothing',()=>{const T=__t;T.muted=true;const c=T.camera.position;const v=__go(()=>T.cxPlay('wall',20,c.x+5,c.z,1300));T.muted=false;return{ok:v===0&&__log.length===0};});
await check('lowSpeedSilent',()=>{const T=__t,c=T.camera.position;__go(()=>T.cxPlay('wall',1.5,c.x+5,c.z,1300));return{ok:__log.length===0};});
await check('costPerPlay',()=>{const T=__t,c=T.camera.position;const t0=performance.now();for(let i=0;i<200;i++){T.CX.t={};T.CX.o.clear();T.cxPlay('wall',20,c.x+5,c.z,1300);}const ms=(performance.now()-t0)/200;return{ok:ms<.5,ms};});
// fixdead: debris is lit shards that land on the surface and go, not the unlit point squares
await check('debrisShards',()=>{const T=__t,P=T.player,D=T.CXD;D.s.length=0;T.emitDebris(P.x+3,P.z,0,0,15,P.car);const n=D.s.filter(Boolean).length,up=D.m.count>0&&!T.debris.visible;
  for(let i=0;i<60;i++)T.updateDebris(.025);const L=D.s.filter(Boolean),rest=L.every(d=>d.rest&&Math.abs(d.y-T.GYl(d.x,d.z)-.012)<1e-3);
  for(let i=0;i<300;i++)T.updateDebris(.025);return{ok:n===18&&up&&rest&&!D.s.some(Boolean)&&!D.m.count,n,up,rest};});
console.log('errs',errs);await b.close();
console.log(fails.length||errs.length?'FAIL '+fails.join(','):'PASS');process.exit(fails.length||errs.length?1:0);
