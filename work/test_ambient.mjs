// ambient checks: node test_ambient.mjs page.html [baseline.html]   (page = base + add_ambient.py; baseline gives the before shots)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,base]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,shots=dir+'ambient/shots/';fs.mkdirSync(shots,{recursive:true});
const o='function drawMini(){';
const api=`window.__t={get world(){return world},get player(){return player},get AMB(){return AMB},get BS(){return AMBS},get G(){return AMB_G},get PARKED(){return PARKED},get w3Bodies(){return w3Bodies},
get snd(){return snd},get AC(){return AC},get ENV(){return ENV},get weather(){return weather},get tod(){return tod},set tod(v){tod=v},get GY(){return GY},get sun(){return sun},
set paused(v){mapOpen=v},set ambPlay(f){ambPlay=f},get ambPlay(){return ambPlay},ambUpdate,ambShadow,updateEnv,camera,renderer,scene,THREE,press,PHONE,
shot(from,to){camera.position.set(...from);camera.up.set(0,1,0);camera.lookAt(...to);camera.updateMatrixWorld();renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');}};`;
const prep=(f,tag)=>{let h=fs.readFileSync(f,'utf8');if(h.split(o).length!==2)throw new Error('hook');const t=dir+'_ambient_'+tag+'.html';
  const a=tag==='base'?api.replace(/get AMB\(\)\{return AMB\},get BS\(\)\{return AMBS\},get G\(\)\{return AMB_G\},/,'').replace(/set ambPlay.*?ambShadow,updateEnv,/,'set paused(v){mapOpen=v},updateEnv,'):api;fs.writeFileSync(t,h.replace(o,a+o));return t;};
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const errs=[],fails=[];
const open=async(t,ctxOpts={})=>{const c=await b.newContext({viewport:{width:1100,height:640},...ctxOpts}),p=await c.newPage();
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
  await p.goto('file://'+t,{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.PARKED.cars.length,null,{timeout:300000});await p.waitForTimeout(3000);return[c,p];};
const check=async(p,name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};
// a street view with parked cars 100-150 m from the player, so desktop blobs show
const view=`(()=>{const T=__t,cs=T.PARKED.cars;let best=cs[0],bn=-1;for(const c of cs.filter((_,i)=>i%5===0)){const n=cs.reduce((s,d)=>s+((d.x-c.x)**2+(d.z-c.z)**2<900),0);if(n>bn){bn=n;best=c;}}return best;})()`;

const [c1,p]=await open(prep(file,'new'));
await p.keyboard.press('KeyH');await p.keyboard.press('KeyW');await p.waitForTimeout(1500);
await check(p,'clipsDecoded',async()=>{await __t.AMB.ready;const k=Object.keys(__t.AMB.buf);return{ok:k.length===9,k:k.length};});
await p.evaluate(()=>{__t.paused=true;});
const birds=(setup)=>p.evaluate(s=>{const T=__t,A=T.AMB;eval(s);const ids=[];const f=T.ambPlay;T.ambPlay=(b,x,z,v,r,l)=>{ids.push(b&&b.duration<2.5&&b.duration>1.9?A.last:-1);return f(b,x,z,v,r,l);};
  A.n.bird=0;A.dens=1;A.densT=1e9;for(let i=0;i<600;i++){T.ambUpdate(.25);}T.ambPlay=f;let rep=0;const bi=ids.filter(i=>i>=0);for(let i=1;i<bi.length;i++)if(bi[i]===bi[i-1])rep++;
  return{n:A.n.bird,rep,distinct:new Set(bi).size};},setup);
const S=(o)=>`{const T=__t;T.tod=${o.tod};T.weather.kind='${o.kind||'clear'}';T.weather.amt=${o.amt||0};T.weather.want=${o.amt||0};T.ENV.night.value=${o.night};T.AMB.month=${o.month};T.AMB.temp=${o.temp??15};}`;
// updateEnv would overwrite ENV.night, so the simulated calls go to ambUpdate directly
let r=await birds(S({tod:12,night:0,month:6}));console.log('birdsSummer',JSON.stringify(r));if(!(r.n>10&&r.rep===0&&r.distinct===6))fails.push('birdsSummer');
let day=r.n;
r=await birds(S({tod:12,night:0,month:0,temp:-3}));console.log('birdsWinter',JSON.stringify(r));if(!(r.n>0&&r.n<day*.6))fails.push('birdsWinter');
r=await birds(S({tod:2,night:1,month:6}));console.log('birdsNight',JSON.stringify(r));if(r.n!==0)fails.push('birdsNight');
r=await birds(S({tod:12,night:0,month:6,kind:'rain',amt:1}));console.log('birdsHeavyRain',JSON.stringify(r));if(r.n!==0)fails.push('birdsHeavyRain');
r=await birds(S({tod:12,night:0,month:6,kind:'rain',amt:.1}));console.log('birdsLightRain',JSON.stringify(r));if(!(r.n>0))fails.push('birdsLightRain');

await check(p,'owlNightOnly',()=>{const T=__t,A=T.AMB;const run=night=>{A.n.owl=0;T.ENV.night.value=night;T.weather.kind='clear';T.weather.amt=0;for(let i=0;i<400;i++){A.to=Math.min(A.to,0);T.ambUpdate(.5);}return A.n.owl;};
  const d=run(0),n=run(1);return{ok:d===0&&n>100,d,n};});
await check(p,'roosterOnceAtDawn',()=>{const T=__t,A=T.AMB;A.n.rooster=0;T.ENV.night.value=0;T.tod=5.2;T.ambUpdate(.1);T.tod=5.3;T.ambUpdate(.1);const a=A.n.rooster;T.tod=5.45;T.ambUpdate(.1);T.tod=5.5;T.ambUpdate(.1);return{ok:a===0&&A.n.rooster===1,a,n:A.n.rooster};});
await check(p,'dogsInTown',()=>{const T=__t,A=T.AMB,P=T.player;T.ENV.night.value=0;let tot=0;
  for(let k=0;k<12;k++){const c=T.world.cars[k%T.world.cars.length],x=T.PARKED.cars[k*37%T.PARKED.cars.length];T.camera.position.set(x.x,5,x.z);P.x=x.x;P.z=x.z;A.n.dog=0;for(let i=0;i<100;i++){A.td=Math.min(A.td,0);T.ambUpdate(.5);}tot+=A.n.dog;}
  return{ok:tot>10,tot};});
await p.evaluate(()=>{window.crick=(night,secs)=>{const T=__t,A=T.AMB;T.ENV.night.value=night;T.weather.kind='clear';T.weather.amt=0;A.month=6;A.temp=15;for(let i=0;i<secs*10;i++)T.ambUpdate(.1);return A.cv;};});
await check(p,'cricketsFadeInOver15s',()=>{const T=__t,A=T.AMB,v=[];for(const s of[1,2,12])v.push(crick(1,s));return{ok:!!A.cs&&v[0]<.25*T.G.crickets&&v[2]>.6*T.G.crickets&&v[2]<T.G.crickets,v};});
await check(p,'cricketsOffByDay',()=>{const A=__t.AMB;crick(0,1);const mid=!!A.cs;crick(0,40);return{ok:mid&&!A.cs};});
await check(p,'cricketsWinterOff',()=>{const T=__t,A=T.AMB;T.ENV.night.value=1;A.month=null;A.temp=-5;T.ambUpdate(.1);const m=new Date().getMonth();return{ok:!A.cs,m};});
await check(p,'streamByWater',async()=>{const T=__t,A=T.AMB,B=T.w3Bodies.slice().sort((a,b)=>(b.bb[2]-b.bb[0])*(b.bb[3]-b.bb[1])-(a.bb[2]-a.bb[0])*(a.bb[3]-a.bb[1]))[0],q=B.p[0];
  T.ENV.night.value=0;A.month=6;T.camera.position.set(q[0]+4,5,q[1]);A.sT=0;T.ambUpdate(.1);const near=A.sd,g=A.sg&&A.sg.gain.value;
  await new Promise(r=>setTimeout(r,2500));A.sT=0;T.ambUpdate(.1);const g1=A.sg&&A.sg.gain.value;
  T.camera.position.set(q[0]+4000,5,q[1]+4000);A.sT=0;T.ambUpdate(.1);await new Promise(r=>setTimeout(r,3500));A.sT=0;T.ambUpdate(.1);
  return{ok:near<8&&g1>.2&&!A.ss&&A.wp.length>200,near,g1,wp:A.wp.length/2,gone:!A.ss};});
await check(p,'gustsOnlyInStorm',()=>{const T=__t,A=T.AMB;T.ENV.night.value=0;T.weather.kind='rain';T.weather.amt=1;A.tg=0;T.ambUpdate(.1);const on=A.gg.gain.value>=0;T.weather.kind='clear';T.weather.amt=0;A.tg=0;T.ambUpdate(.1);return{ok:on&&!!A.gs};});
await p.evaluate(()=>{__t.snd.master.gain.value=.6;});await p.keyboard.press('KeyV');const muted=await p.evaluate(()=>__t.snd.master.gain.value);await p.keyboard.press('KeyV');
const unmuted=await p.evaluate(()=>__t.snd.master.gain.value);console.log('muteV',muted,unmuted);if(muted!==0||Math.abs(unmuted-.6)>1e-6)fails.push('muteV');

// blob shadows (desktop): beyond 90 m of the player only, under the cars, on the ground; the player stands 140 m from the densest parked block
await p.evaluate(v=>{const c=eval(v);__t.player.x=c.x-140;__t.player.z=c.z;},view);
await check(p,'blobsDesktopBeyondBox',()=>{const T=__t,B=T.BS,P=T.player,cs=T.PARKED.cars;B.t=0;T.ENV.night.value=0;T.tod=12;T.ambShadow(.016);
  const m=new T.THREE.Matrix4(),v=new T.THREE.Vector3();let near=0,off=0,tooHigh=0;
  for(let i=0;i<B.n;i++){B.mesh.getMatrixAt(i,m);v.setFromMatrixPosition(m);const d=Math.hypot(v.x-P.x,v.z-P.z);if(d<85)near++;
    const c=cs.reduce((a,c)=>Math.hypot(c.x-v.x,c.z-v.z)<Math.hypot(a.x-v.x,a.z-v.z)?c:a);if(Math.hypot(c.x-v.x,c.z-v.z)>3){if(i<B.pn)off++;continue;}if(i<B.pn&&Math.abs(v.y-.02-c.y)>.3)tooHigh++;}
  return{ok:!T.PHONE&&B.n>20&&near===0&&off===0&&tooHigh===0,n:B.n,pn:B.pn,near,off,tooHigh};});
await check(p,'blobOpacityByTime',()=>{const T=__t,B=T.BS;const at=(tod,night,kind,amt)=>{T.tod=tod;T.ENV.night.value=night;T.weather.kind=kind;T.weather.amt=amt;T.ambShadow(0);return B.mat.opacity;};
  const noon=at(12,0,'clear',0),eve=at(12,.5,'clear',0),night=at(1,1,'clear',0),rainy=at(12,0,'rain',1);return{ok:noon>eve&&eve>night&&night>0&&night<.2&&rainy<noon*.6,noon,eve,night,rainy};});
// a traffic car with the player and camera 150 m from it: perfTick draws only cars within 400 m of the camera, and the
// camera was left wherever earlier checks put it (950 m away on some runs), so no car may be drawn there
await p.evaluate(()=>{const T=__t,P=T.player,c=T.world.cars.find(c=>c.ai&&c!==P.car&&!c.sunk&&!c.sw);window.__bc={c,o:[P.x,P.z]};
  P.x=c.x+150;P.z=c.z;T.camera.position.set(P.x,T.GY(P.x,P.z)+5,P.z);});
await p.waitForTimeout(600);
await check(p,'blobFollowsMovingCar',()=>{const T=__t,B=T.BS,P=T.player,{c,o:[ox,oz]}=window.__bc,drawn=c.g.visible;const sx=c.x;
  B.t=0;T.ambShadow(.016);const m=new T.THREE.Matrix4(),v=new T.THREE.Vector3();let best=1e9;
  for(let i=B.pn;i<B.n;i++){B.mesh.getMatrixAt(i,m);v.setFromMatrixPosition(m);best=Math.min(best,Math.hypot(v.x-c.x,v.z-c.z));}
  c.x+=7;c.h=1;T.ambShadow(.016);let best2=1e9;for(let i=B.pn;i<B.n;i++){B.mesh.getMatrixAt(i,m);v.setFromMatrixPosition(m);best2=Math.min(best2,Math.hypot(v.x-c.x,v.z-c.z));}
  c.x=sx;P.x=ox;P.z=oz;return{ok:drawn&&best<3&&best2<3,drawn,best,best2};});

// cost
const ms=await p.evaluate(()=>{const T=__t,B=T.BS;T.ENV.night.value=0;T.weather.kind='clear';T.weather.amt=0;const t0=performance.now();for(let i=0;i<300;i++)T.ambUpdate(.016);const a=(performance.now()-t0)/300;
  const t1=performance.now();for(let i=0;i<300;i++)T.ambShadow(.016);const s=(performance.now()-t1)/300;return{audioMs:+a.toFixed(3),shadowMs:+s.toFixed(3),n:B.n};});
console.log('jsMs',JSON.stringify(ms));
const rend=await p.evaluate(async v=>{const T=__t,B=T.BS,gl=T.renderer.getContext();const run=n=>{T.renderer.render(T.scene,T.camera);gl.finish();const t=performance.now();for(let i=0;i<n;i++){T.renderer.render(T.scene,T.camera);}gl.finish();return(performance.now()-t)/n;};
  const c=eval(v);T.camera.position.set(c.x-60,T.GY(c.x,c.z)+25,c.z-60);T.camera.lookAt(c.x,0,c.z);T.camera.updateMatrixWorld();T.player.x=c.x-140;T.player.z=c.z;B.t=0;T.ambShadow(.016);
  B.mesh.visible=true;let on=0,off=0;for(let k=0;k<3;k++){B.mesh.visible=true;on+=run(40)/3;B.mesh.visible=false;off+=run(40)/3;}B.mesh.visible=true;return{on:+on.toFixed(2),off:+off.toFixed(2),n:B.n};},view);
console.log('renderMs',JSON.stringify(rend));

// shots from a street, player 110+ m away from the cars; after, and a same-camera baseline when given
const shotView=async(pg,name)=>{const d=await pg.evaluate(v=>{const T=__t,c=eval(v);T.paused=true;T.ENV.night.value=0;T.tod=11;T.player.x=c.x-130;T.player.z=c.z-30;if(T.BS){T.BS.t=0;}
  const cam=[c.x-18,T.GY(c.x,c.z)+9,c.z-18];return{cam,tgt:[c.x,T.GY(c.x,c.z)+.5,c.z]};},view);await pg.waitForTimeout(1200);
  const u=await pg.evaluate(d=>{const T=__t;T.tod=11;T.ENV.night.value=0;T.ambShadow&&T.ambShadow(0);return T.shot(d.cam,d.tgt);},d);fs.writeFileSync(shots+name+'.png',Buffer.from(u.split(',')[1],'base64'));return d;};
await shotView(p,'after_street_desktop');
await c1.close();
if(base){const [c0,p0b]=await open(prep(base,'base'));await p0b.keyboard.press('KeyH');await shotView(p0b,'before_street_desktop');await c0.close();}

// phone: every parked car gets a blob, including the ones next to the player
const [c2,pp]=await open(prep(file,'phone'),{viewport:{width:480,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:1});
await pp.evaluate(v=>{const c=eval(v);__t.player.x=c.x;__t.player.z=c.z;},view);
await check(pp,'blobsPhoneEverywhere',()=>{const T=__t,B=T.BS,P=T.player;B.t=0;T.ENV.night.value=0;T.tod=12;T.ambShadow(.016);
  const m=new T.THREE.Matrix4(),v=new T.THREE.Vector3();let near=0;for(let i=0;i<B.pn;i++){B.mesh.getMatrixAt(i,m);v.setFromMatrixPosition(m);if(Math.hypot(v.x-P.x,v.z-P.z)<60)near++;}
  return{ok:T.PHONE&&near>0&&B.n>=B.pn,phone:T.PHONE,near,n:B.n,pn:B.pn,parked:T.PARKED.cars.length,pl:[P.x,P.z]};});
const phoneMs=await pp.evaluate(()=>{const T=__t;const t=performance.now();for(let i=0;i<300;i++)T.ambShadow(.016);return{shadowMs:+((performance.now()-t)/300).toFixed(3),n:__t.BS.n};});
console.log('phoneJsMs',JSON.stringify(phoneMs));
await shotView(pp,'after_street_phone');
await c2.close();

if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
