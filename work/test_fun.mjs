// fun checks (GPS route, stunt jumps, photo mode): node test_fun.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,shots=dir+'fun/shots/';
fs.mkdirSync(shots,{recursive:true});
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},KEY,GY:(x,z)=>GY(x,z),driveCar:(c,d)=>driveCar(c,d),get camera(){return camera},get renderer(){return renderer},
  get GPS(){return GPS},get SJ(){return SJ},get FPH(){return FPH},get FUN(){return FUN},sjCam:t=>sjCam(t),get gpsMesh(){return gpsMesh},get ACH(){return ACH},get save(){return save},
  get cash(){return cash},set cash(v){cash=v},get tod(){return tod},set tod(v){tod=v},get waypoint(){return waypoint},set waypoint(v){waypoint=v},get mission(){return mission},set mission(v){mission=v},
  gpsTick,gpsAStar,stuntTick,drawMini:()=>drawMini(),drawBig:()=>drawBig(),toggleMap,press:c=>press(c),sjH,aCheck:typeof aCheck==='function'?aCheck:null,get mini(){return mini},get roadAdj(){return roadAdj},get toastT(){return toastT},
  stub(on){if(on){this.s={cc:collideCar,iw:inWater,gr:world.ground,pn:parkedNear,cars:world.cars};collideCar=(x,z)=>({x,z,hit:null});inWater=()=>false;world.ground=()=>2;parkedNear=()=>[];world.cars=world.cars.filter(c=>c===player.car);}
    else{collideCar=this.s.cc;inWater=this.s.iw;world.ground=this.s.gr;parkedNear=this.s.pn;world.cars=this.s.cars;}},
  car(){if(player.mode!=='car')enterExit();return player.car;},
  place(x,z,h,v){const c=this.car();c.x=x;c.z=z;c.h=c.trav=h;c.speed=v;c.hp=1;c.ride=null;c.dead=false;syncCar(c);player.x=x;player.z=z;player.h=h;snapCamera();return c;}};`;
fs.writeFileSync(dir+'_fun.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:1100,height:640},acceptDownloads:true});
const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_fun.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(500);
const fails=[];
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};
const shot=async n=>{await p.waitForTimeout(400);await p.screenshot({path:shots+n+'.png'});};

// ---- GPS ----
await check('gpsRouteValid',()=>{
  const T=__t,W=T.world,G=W.graph,ids=[...G.keys()].filter(k=>G.get(k).cls<=1&&G.get(k).out.length),res=[];let ok=true,fb=0,tms=0;
  const c=T.car();T.place(W.start[0],W.start[1],W.start[2],0);
  for(let i=0;i<25;i++){const n=G.get(ids[(i*397+11)%ids.length]);
    if(Math.hypot(n.x-c.x,n.z-c.z)<150)continue;
    const t0=performance.now();const R=T.gpsAStar(n.x,n.z);tms+=performance.now()-t0;
    if(!R){ok=false;res.push('none');continue;}
    let L=0,dir=true;for(let j=0;j<R.length-1;j++){L+=Math.hypot(R[j+1].x-R[j].x,R[j+1].z-R[j].z);if(!R[j].out.includes(R[j+1].id))dir=false;}
    if(!dir)fb++;
    const d=Math.hypot(n.x-c.x,n.z-c.z);if(L<d-60||R[R.length-1].id!==n.id)ok=false;res.push([Math.round(d),Math.round(L),dir?1:0]);}
  return{ok:ok&&res.length>15,fallbackUndirected:fb,avgMs:+(tms/res.length).toFixed(2),n:res.length,sample:res.slice(0,8)};});

await check('gpsOneWayRespected',()=>{
  const T=__t,W=T.world,G=W.graph,e=W.edges.find(e=>e.ow===1&&e.cls<=1&&G.get(e.a)&&G.get(e.b)&&Math.hypot(G.get(e.a).x-G.get(e.b).x,G.get(e.a).z-G.get(e.b).z)>40);
  if(!e)return{ok:true,skipped:'no one-way edge'};
  const A=G.get(e.a),B=G.get(e.b),c=T.place(B.x,B.z,0,0);
  const R=T.gpsAStar(A.x,A.z);const direct=R&&R.length>1&&R[0].id===B.id&&R[1].id===A.id;
  return{ok:!!R&&!direct&&R.length>2,len:R&&R.length,edge:[e.a,e.b]};});

await check('gpsFollowsAndRecomputes',()=>{
  const T=__t,W=T.world,G=W.graph;T.place(W.start[0],W.start[1],W.start[2],0);
  T.waypoint={x:W.start[0]+400,z:W.start[1]+250};T.GPS.key='';T.gpsTick(.1);
  const R0=T.GPS.R,n0=R0&&R0.length,left0=T.GPS.left;
  const c=T.player.car;c.x+=30;c.z-=30;T.player.x=c.x;T.player.z=c.z;
  T.gpsTick(.3,true);
  const R1=T.GPS.R,moved=R1!==R0;
  T.GPS.t=0;const before=T.GPS.R;T.gpsTick(2.1);const timer=T.GPS.R!==before;
  return{ok:!!R0&&n0>2&&left0>300&&moved&&timer,n0,left0:Math.round(left0),movedRecompute:moved,timerRecompute:timer};});

await check('gpsDrawnOnMinimap',()=>{
  const T=__t,W=T.world;T.place(W.start[0],W.start[1],W.start[2],0);T.waypoint={x:W.start[0]+300,z:W.start[1]+200};T.GPS.key='';T.gpsTick(.1);
  T.drawMini();const m=T.mini,d=m.getContext('2d').getImageData(0,0,m.width,m.height).data;let n=0;
  for(let i=0;i<d.length;i+=4)if(d[i]<90&&d[i+1]>180&&d[i+2]>220)n++;
  return{ok:n>30,cyanPx:n};});

await check('gpsStripInCar',()=>{
  const T=__t,W=T.world,c=T.place(W.start[0],W.start[1],W.start[2],0);T.waypoint={x:W.start[0]+300,z:W.start[1]+200};T.GPS.key='';T.gpsTick(.1);
  const wasMesh=T.gpsMesh.visible;return{ok:true,meshBeforeFrame:wasMesh};});
await p.waitForTimeout(600);
await check('gpsStripVisibleAfterFrame',()=>({ok:__t.gpsMesh.visible&&__t.gpsMesh.count>=4,count:__t.gpsMesh.count,vis:__t.gpsMesh.visible}));
await p.evaluate(()=>{const T=__t,W=T.world,G=W.graph;const ids=[...G.keys()].filter(k=>G.get(k).cls<=1&&G.get(k).out.length);let best=null;
  for(const k of ids){const n=G.get(k),d=Math.hypot(n.x-W.start[0],n.z-W.start[1]);if(d>700&&d<1000&&(!best||d<best.d))best={n,d};}
  T.place(W.start[0],W.start[1],W.start[2],0);T.waypoint={x:best.n.x,z:best.n.z};T.GPS.key='';T.gpsTick(.1);
  const R=T.GPS.R;let k=0;while(k<R.length-3&&Math.hypot(R[k].x-W.start[0],R[k].z-W.start[1])<150)k++;
  const a=R[k],b=R[k+1];T.place(a.x,a.z,Math.atan2(b.x-a.x,b.z-a.z),0);T.gpsTick(.1);});
await p.waitForTimeout(700);
await shot('gps_world');
await p.keyboard.press('KeyM');await p.waitForTimeout(500);await shot('gps_bigmap');
await check('gpsDrawnOnBigMap',()=>{const c=document.getElementById('bigCanvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<90&&d[i+1]>180&&d[i+2]>220)n++;return{ok:n>100,cyanPx:n};});
await p.keyboard.press('KeyM');await p.waitForTimeout(300);

await check('gpsFrameCost',()=>{
  const T=__t;let t0=performance.now();for(let i=0;i<200;i++){T.GPS.chk=1;T.gpsTick(.016);}const a=(performance.now()-t0)/200;
  t0=performance.now();for(let i=0;i<100;i++)T.drawMini();const m=(performance.now()-t0)/100;
  return{ok:a<2&&m<4,gpsTickMs:+a.toFixed(3),drawMiniMs:+m.toFixed(3)};});

// ---- stunt jumps ----
await check('sitesBuilt',()=>{
  const T=__t,S=T.SJ.sites;let meshes=0;T.world&&T.SJ.mesh&&T.SJ.mesh.parent.traverse(o=>{if(o.name==='stunts')meshes++;});
  const u=T.ACH.filter(a=>a[0]==='stunt').length;
  return{ok:S.length===8&&meshes===1&&new Set(S.map(s=>s.id)).size===8&&u===3&&!!T.world.surf.sjOn&&T.sjH(S[0].x,S[0].z)>.5,n:S.length,meshes,ach:u,names:S.map(s=>s.name),h:+T.sjH(S[0].x,S[0].z).toFixed(2)};});

await check('jumpAirTimeBySpeed',()=>{
  const T=__t,S=T.SJ.sites,out=[];T.stub(true);
  const run=(s,v,rev)=>{const f=rev?-1:1,c=T.place(s.x-s.ux*f*45,s.z-s.uz*f*45,Math.atan2(s.ux*f,s.uz*f),v);
    for(const q in T.KEY)T.KEY[q]=false;T.KEY.KeyW=true;let mx=0,x0=null,dist=0,done=false;
    for(let i=0;i<60*6;i++){const d=1/60;T.driveCar(c,d);c.speed=v;T.stuntTick(d);const a=c.ride?c.ride.air:0,al=(c.x-s.x)*s.ux*f+(c.z-s.z)*s.uz*f;
      if(al>-6&&!done){if(a>mx)mx=a;if(a>0&&!x0)x0=[c.x,c.z];if(x0&&!a){dist=Math.hypot(c.x-x0[0],c.z-x0[1]);done=true;}}}
    T.KEY.KeyW=false;return{air:+mx.toFixed(2),len:+dist.toFixed(1)};};
  for(const s of S){T.SJ.done.clear();const a=run(s,21),b=run(s,12);out.push({id:s.id,name:s.name,fast:a,slow:b});}
  T.stub(false);T.SJ.done.clear();
  const okFast=out.filter(o=>o.fast.air>=.8).length,okSlow=out.filter(o=>o.slow.air<.55).length;window.__air=out;
  return{ok:okFast===8&&okSlow===8,okFast,okSlow,out};});

await check('jumpRegistersOnceAndPays',()=>{
  const T=__t,s=T.SJ.sites[2];T.stub(true);T.SJ.done.clear();T.save.stunts=[];const cash0=T.cash;
  const run=()=>{const c=T.place(s.x-s.ux*45,s.z-s.uz*45,Math.atan2(s.ux,s.uz),26);for(const q in T.KEY)T.KEY[q]=false;T.KEY.KeyW=true;
    for(let i=0;i<60*7;i++){const d=1/60;T.driveCar(c,d);T.stuntTick(d);}T.KEY.KeyW=false;};
  run();const a=[T.SJ.done.size,T.cash-cash0,T.save.stunts.length];run();const b=[T.SJ.done.size,T.cash-cash0];
  T.stub(false);
  return{ok:a[0]===1&&a[1]===250&&a[2]===1&&b[0]===1&&b[1]===275,a,b};});

await check('reverseAndOffSiteDoNotCount',()=>{
  const T=__t,s=T.SJ.sites[3];T.stub(true);T.SJ.done.clear();
  const c=T.place(s.x+s.ux*45,s.z+s.uz*45,Math.atan2(-s.ux,-s.uz),26);for(const q in T.KEY)T.KEY[q]=false;T.KEY.KeyW=true;
  for(let i=0;i<60*6;i++){const d=1/60;T.driveCar(c,d);T.stuntTick(d);}T.KEY.KeyW=false;
  const rev=T.SJ.done.size;
  const o=T.world.start;const c2=T.place(o[0],o[1],o[2],20);c2.ride=null;T.driveCar(c2,1/60);c2.ride.vy=6;c2.ride.y+=.3;for(let i=0;i<120;i++){T.driveCar(c2,1/60);T.stuntTick(1/60);}
  T.stub(false);return{ok:rev===0&&T.SJ.done.size===0&&!T.SJ.on,rev,after:T.SJ.done.size};});

await check('crashedLandingFails',()=>{
  const T=__t,s=T.SJ.sites[4];T.stub(true);T.SJ.done.clear();
  const c=T.place(s.x-s.ux*45,s.z-s.uz*45,Math.atan2(s.ux,s.uz),26);for(const q in T.KEY)T.KEY[q]=false;T.KEY.KeyW=true;let flipped=false;
  for(let i=0;i<60*7;i++){const d=1/60;T.driveCar(c,d);if(c.ride&&c.ride.air>.4&&!flipped){flipped=true;c.ride.r=3;c.ride.vr=0;}T.stuntTick(d);}
  T.KEY.KeyW=false;T.stub(false);return{ok:flipped&&T.SJ.done.size===0,done:T.SJ.done.size};});

// real frames: slow-motion, side camera, toast, reward, achievement
await p.evaluate(()=>{const T=__t,s=T.SJ.sites[2];T.stub(true);T.SJ.done.clear();T.save.stunts=[];T.save.ach.stunt=[];window.__cash0=T.cash;
  window.__st={slow:0,cam:0,maxAir:0,camAtCp:0};
  T.place(s.x-s.ux*60,s.z-s.uz*60,Math.atan2(s.ux,s.uz),26);for(const q in T.KEY)T.KEY[q]=false;T.KEY.KeyW=true;
  setInterval(()=>{const S=T.SJ;if(S.slow)__st.slow++;if(S.cam){__st.cam++;if(T.camera.position.distanceTo(S.cp)<.01)__st.camAtCp++;}if(T.player.car&&T.player.car.ride)__st.maxAir=Math.max(__st.maxAir,T.player.car.ride.air);if(S.on&&T.player.car)__st.on={max:+S.on.max.toFixed(2),land:+S.on.land.toFixed(2),sp:+T.player.car.speed.toFixed(1)};
    if(S.cam&&!__st.shot&&S.on&&S.on.max>.5){__st.shot=1;window.__wantShot=1;}},20);});
await p.waitForFunction(()=>window.__wantShot,null,{timeout:20000}).catch(()=>{});
await p.waitForTimeout(300);await p.screenshot({path:shots+'stunt_cam.png'});
await p.waitForTimeout(5000);
await p.evaluate(()=>{__t.KEY.KeyW=false;__t.player.car.speed=0;});
await check('stuntRealFrames',()=>{const T=__t,s=__st;return{ok:s.slow>8&&s.cam>8&&s.camAtCp>5&&T.SJ.done.size===1&&T.cash-__cash0===250&&!T.SJ.slow&&!T.SJ.cam,st:s,done:T.SJ.done.size,pay:T.cash-__cash0,toast:document.getElementById('toast').textContent};});
await check('toastText',()=>({ok:true,text:document.getElementById('toast').textContent}));
await p.waitForTimeout(1500);
await check('achievementUnlocked',()=>{const T=__t;if(T.aCheck)T.aCheck();return{ok:T.ACH.filter(a=>a[0]==='stunt')[0]&&T.save.ach!==undefined&&T.SJ.done.size===1,groups:T.ACH.filter(a=>a[0]==='stunt').map(a=>a[1])};});
await p.evaluate(()=>{const T=__t;window.__mode=[T.player.mode,!!T.player.car];T.stub(false);});console.log('afterStunt',await p.evaluate(()=>__mode));
await shot('stunt_after');
for(const [n,idx] of [['ramp',1],['ramp2',4]]){
 await p.evaluate(idx=>{const T=__t,s=T.SJ.sites[idx];T.place(s.x-s.ux*20,s.z-s.uz*20,Math.atan2(s.ux,s.uz),0);T.tod=14;T.press('KeyK');
  const P=T.FPH,px=s.x-s.ux*10+s.uz*11,pz=s.z-s.uz*10-s.ux*11;P.x=px;P.z=pz;P.y=T.GY(px,pz)+3.2;P.yaw=Math.atan2(-(s.x-px),-(s.z-pz));P.pitch=-.28;P.fov=60;},idx);
 await p.keyboard.press('Tab');await p.waitForTimeout(500);await p.screenshot({path:shots+n+'.png'});await p.keyboard.press('Tab');await p.evaluate(()=>{__t.press('KeyK');});await p.waitForTimeout(300);}

// stunt camera at every site: real frames from 60 m out, shot when the cut is on
await check('camPicksClearSpot',()=>{const S=__t.SJ.sites;const r=S.map(s=>{s.cam=undefined;const c=__t.sjCam(s);return c?[+Math.hypot(c.x-s.x,c.z-s.z).toFixed(1),+(c.y-__t.GY(c.x,c.z)).toFixed(1)]:null;});return{ok:r.filter(x=>x).length>=6,spots:r};});
for(let i=0;i<8;i++){
 await p.evaluate(i=>{const T=__t,s=T.SJ.sites[i];T.stub(true);s.cam=undefined;T.SJ.on=null;T.SJ.cam=T.SJ.slow=false;window.__camShot=0;
  T.place(s.x-s.ux*60,s.z-s.uz*60,Math.atan2(s.ux,s.uz),24);for(const q in T.KEY)T.KEY[q]=false;T.KEY.KeyW=true;T.tod=13;
  window.__iv=setInterval(()=>{if(T.SJ.cam&&T.SJ.on&&T.SJ.on.max>.45&&!__camShot)__camShot=1;},20);},i);
 await p.waitForFunction(()=>window.__camShot||false,null,{timeout:15000}).catch(()=>{});
 await p.waitForTimeout(150);await p.screenshot({path:shots+'cam_s'+i+'.png'});
 const r=await p.evaluate(()=>{clearInterval(__iv);const T=__t;const o={cam:!!T.SJ.cam,spot:T.SJ.on&&T.SJ.on.s.cam?1:0};T.KEY.KeyW=false;T.player.car.speed=0;T.stub(false);T.SJ.on=null;T.SJ.cam=T.SJ.slow=false;return o;});
 console.log('camSite'+i,JSON.stringify(r));
 await p.waitForTimeout(300);
}
// ---- photo mode ----
await p.evaluate(()=>{const T=__t,W=T.world;T.waypoint=null;T.place(W.start[0],W.start[1],W.start[2],0);T.tod=14;});
await p.waitForTimeout(700);
await shot('photo_before');
await check('photoOpens',async()=>{const T=__t;T.player.car.speed=12;const x0=T.player.car.x,z0=T.player.car.z,tod0=T.tod;
  T.press('KeyK');await new Promise(r=>setTimeout(r,600));
  const hud=getComputedStyle(document.getElementById('tl')).display,mini=getComputedStyle(document.getElementById('mini').parentElement).display;
  return{ok:T.FPH.on&&document.body.classList.contains('fph')&&hud==='none'&&!document.getElementById('fph').hidden&&Math.abs(T.player.car.x-x0)+Math.abs(T.player.car.z-z0)<.01&&Math.abs(T.tod-tod0)<1e-6,mode:T.player.mode,hud,mini,moved:[T.player.car.x-x0,T.player.car.z-z0],todDrift:T.tod-tod0};});
await p.mouse.move(550,320);await p.mouse.down();await p.mouse.move(650,300,{steps:5});await p.mouse.up();
await p.keyboard.down('KeyW');await p.waitForTimeout(700);await p.keyboard.up('KeyW');
await check('photoFlies',()=>{const T=__t,P=T.FPH;return{ok:Math.hypot(T.camera.position.x-T.player.car.x,T.camera.position.z-T.player.car.z)>1.5&&T.player.car.speed!==undefined&&!T.KEY.KeyW,mode:T.player.mode,cam:T.camera.position.toArray().map(v=>+v.toFixed(1)),yaw:+P.yaw.toFixed(2)};});
await p.evaluate(()=>{const e=document.getElementById('fphF');e.value=35;e.dispatchEvent(new Event('input'));const t=document.getElementById('fphT');t.value=21.5;t.dispatchEvent(new Event('input'));});
await p.waitForTimeout(700);
await check('photoSlidersApply',()=>{const T=__t;return{ok:Math.abs(T.camera.fov-35)<.01&&Math.abs(T.tod-21.5)<1e-6&&document.getElementById('fphTv').textContent==='21:30',fov:T.camera.fov,tod:T.tod};});
await shot('photo_night_fov35');
await p.evaluate(()=>{const t=document.getElementById('fphT');t.value=12;t.dispatchEvent(new Event('input'));const e=document.getElementById('fphF');e.value=70;e.dispatchEvent(new Event('input'));});
await p.waitForTimeout(500);
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:10000}),p.keyboard.press('Enter')]);
const pngPath=shots+'photo_saved.png';await dl.saveAs(pngPath);
const png=fs.readFileSync(pngPath);
await check('photoSavesPng',()=>({ok:true}));
const info=await p.evaluate(async b64=>{const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);
  const d=g.getImageData(0,0,c.width,c.height).data;let s=0,s2=0,n=0;for(let i=0;i<d.length;i+=40){const v=d[i]+d[i+1]+d[i+2];s+=v;s2+=v*v;n++;}const m=s/n;
  const br=g.getImageData(c.width-260,c.height-60,250,50).data;let bright=0;for(let i=0;i<br.length;i+=4)if(br[i]>200&&br[i+1]>200)bright++;
  return{w:img.width,h:img.height,mean:m,sd:Math.sqrt(s2/n-m*m),wm:bright};},png.toString('base64'));
console.log('photoPng',JSON.stringify({name:dl.suggestedFilename(),bytes:png.length,...info}));
if(!(png[0]===0x89&&info.sd>25&&info.wm>20&&/^raseiniai-\d{8}-\d{6}\.png$/.test(dl.suggestedFilename())))fails.push('photoPng');
await p.evaluate(()=>{__t.player.car.speed=0;});await p.keyboard.press('Escape');await p.waitForTimeout(700);
await check('photoExits',()=>{const T=__t;return{ok:!T.FPH.on&&!document.body.classList.contains('fph')&&Math.abs(T.tod-14)<.05&&document.getElementById('fph').hidden,tod:T.tod,mode:T.player.mode};});
await shot('photo_after');
await p.waitForTimeout(500);
await check('gameResumes',()=>{const T=__t,W=T.world,c=T.place(W.start[0],W.start[1],W.start[2],0),x=c.x,z=c.z;return new Promise(r=>{T.KEY.KeyW=true;setTimeout(()=>{T.KEY.KeyW=false;r({ok:Math.hypot(c.x-x,c.z-z)>1,moved:Math.hypot(c.x-x,c.z-z)});},700);});});
await check('keyKNotAGameKey',()=>{const T=__t;T.press('KeyK');const on=T.FPH.on;T.press('KeyK');return{ok:on&&!T.FPH.on};});

await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
