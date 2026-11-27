// pad checks: node test_pad.mjs page.html   (Metal; writes _pad.html beside itself). Synthetic gamepad and synthetic touches.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get fight(){return fight},get CE(){return CE},get KEY(){return KEY},get PADN(){return PADN},get PG(){return PG},get PT(){return PT},get PADU(){return PADU},get padRoot(){return padRoot},get PAD_TF(){return PAD_TF},
CHAR,enterExit,resetToRoad,padStep,walk,ceAt,toggleMap,
set mapOpen(v){mapOpen=v},
steps(n,dt=.016,each){for(let i=0;i<n;i++){padStep();if(player.mode==='car')driveCar(player.car,dt);else walk(dt);updateTraffic(dt);if(each&&each(i))return i+1;}return n;},
hideAll(){for(const q of peds){q.mode='hide';q.lead=null;}},
home(){window.GP=null;for(const k of Object.keys(KEY))KEY[k]=false;CE.ph=null;CE.coast=null;fight.pDown=fight.pStag=0;player.hp=5;
  if(player.mode!=='car'){player.mode='car';player.car=window.MYCAR;personMesh.visible=false;}
  const c=player.car;c.speed=0;c.steer=0;resetToRoad();c.speed=0;this.steps(2);return c;},
foot(){const c=this.home();enterExit();const[x,z]=ceAt(c,3,0);player.x=x;player.z=z;player.h=c.h;this.steps(2);return c;}};
window.__keys=[];addEventListener('keydown',e=>window.__keys.push(e.code),true);
window.GP=null;navigator.getGamepads=()=>[window.GP];
window.gp=(btn={},ax=[0,0,0,0],id='Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)')=>{window.GP={connected:true,index:0,id,mapping:'standard',axes:ax,
  buttons:Array.from({length:17},(_,i)=>({value:btn[i]??0,pressed:(btn[i]??0)>.5}))};};`;
fs.writeFileSync(dir+'_pad.html',h.replace(o,api+o));
const fails=[];
const launch=async(ctxOpts)=>{
  const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
  const ctx=await b.newContext(ctxOpts);const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
  await p.goto('file://'+dir+'_pad.html',{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.CHAR.ready&&document.querySelector('#loader').hidden,null,{timeout:300000,polling:500});
  await p.waitForTimeout(1500);
  await p.evaluate(()=>{window.MYCAR=__t.player.car;__t.hideAll();});
  const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};
  return{b,ctx,p,errs,check};
};

// ---- desktop: gamepad ----
{
const {b,p,errs,check}=await launch({viewport:{width:960,height:560}});
await p.keyboard.press('KeyM');await p.waitForTimeout(300);
await check('desktopNoTouchUi',()=>({ok:!__t.PAD_TF&&!__t.padRoot&&!document.querySelector('#padT')&&getComputedStyle(document.querySelector('#touch')).display==='none'}));

await check('deadZoneAndRemap',()=>{const T=__t;T.home();const r=[];
  for(const x of[.1,.18,.6,1,-.6]){gp({},[x,0,0,0]);T.padStep();gp({},[x,0,0,0]);T.padStep();r.push(+T.PG.x.toFixed(3));}
  GP=null;T.padStep();
  return{ok:r[0]===0&&r[1]===0&&Math.abs(r[2]-.512)<.002&&r[3]===1&&Math.abs(r[4]+.512)<.002,r};});

await check('keyboardUnchanged',()=>{const T=__t,run=()=>{const c=T.home();T.KEY.KeyW=true;T.steps(120);T.KEY.KeyA=true;T.steps(20);const r=[c.speed,c.steer,c.x,c.z,c.h];T.KEY.KeyW=T.KEY.KeyA=false;return r;};
  const a=run(),b2=run();return{ok:a.every((v,i)=>v===b2[i])&&a[0]>5&&a[1]>.8&&T.PADN.th===null,a:a.map(v=>+v.toFixed(3)),b:b2.map(v=>+v.toFixed(3))};});
globalThis.KB=await p.evaluate(()=>{const c=__t.home();__t.KEY.KeyW=true;__t.steps(120);__t.KEY.KeyA=true;__t.steps(20);__t.KEY.KeyW=__t.KEY.KeyA=false;return[c.speed,c.steer,c.x,c.z,c.h];});

await check('analogSteer',()=>{const T=__t,c=T.home();c.speed=12;gp({},[0,0,0,0]);T.steps(1);gp({},[.59,0,0,0]);T.steps(60);
  const half=c.steer;gp({},[-1,0,0,0]);T.steps(60);const full=c.steer;gp({},[0,0,0,0]);T.steps(60);GP=null;T.steps(1);
  const k=(()=>{const c2=T.home();c2.speed=12;T.KEY.KeyD=true;T.steps(60);T.KEY.KeyD=false;return c2.steer;})();
  return{ok:Math.abs(half+.5)<.03&&full>.99&&Math.abs(k+1)<.01,half:+half.toFixed(3),full:+full.toFixed(3),kb:+k.toFixed(3)};});

await check('analogThrottle',()=>{const T=__t,run=(r2)=>{const c=T.home();gp({},[0,0,0,0]);T.steps(1);gp({7:r2},[0,0,0,0]);T.steps(250);const s=c.speed,up=T.KEY.ArrowUp;GP=null;T.steps(1);return[s,up];};
  const lo=run(.4),hi=run(1),kb=(()=>{const c=T.home();T.KEY.KeyW=true;T.steps(251);T.KEY.KeyW=false;return c.speed;})();
  return{ok:lo[0]>3&&lo[0]<hi[0]*.8&&Math.abs(hi[0]-kb)<.2&&lo[1]===true,lo:+lo[0].toFixed(2),hi:+hi[0].toFixed(2),kb:+kb.toFixed(2),proxyUp:lo[1]};});

await check('analogBrakeAndReverse',()=>{const T=__t,c=T.home();c.speed=20;gp({},[0,0,0,0]);T.steps(1);gp({6:.3},[0,0,0,0]);T.steps(30);const soft=c.speed;
  c.speed=20;gp({6:1},[0,0,0,0]);T.steps(30);const hard=c.speed;gp({6:1},[0,0,0,0]);T.steps(300);const rev=c.speed;GP=null;T.steps(1);
  return{ok:soft>hard+2&&hard<20&&rev<-3,soft:+soft.toFixed(1),hard:+hard.toFixed(1),rev:+rev.toFixed(1)};});

await check('buttonsInCar',()=>{const T=__t,c=T.home();const log=[];__keys.length=0;
  gp({},[0,0,0,0]);T.steps(1);
  const hit=(i)=>{__keys.length=0;gp({[i]:1});T.steps(1);const down={sp:T.KEY.Space,q:T.KEY.KeyQ};const k=[...__keys];gp({});T.steps(1);return[k.join(),down,T.KEY.Space,T.KEY.KeyQ];};
  const A=hit(0),X=hit(2),Y=hit(3),Mp=hit(12),N=hit(13),R=hit(8),S=hit(9);T.KEY.KeyH=false;const none=hit(5);
  return{ok:A[0]==='Space'&&A[1].sp&&!A[2]&&X[0]==='KeyQ'&&X[1].q&&!X[3]&&Y[0]==='KeyC'&&Mp[0]==='KeyM'&&N[0]==='KeyN'&&R[0]==='KeyR'&&S[0]==='KeyH'&&none[0]==='',
    A:A[0],X:X[0],Y:Y[0],Mp:Mp[0],N:N[0],R:R[0],S:S[0]};});

await check('exitUsesCarentryPath',()=>{const T=__t,P=T.player,c=T.home();c.speed=8;gp({},[0,0,0,0]);T.steps(1);
  gp({1:1});T.steps(2);const heldE=T.KEY.KeyE,ph1=T.CE.ph;gp({1:1});T.steps(12);const ph2=T.CE.ph,sp=Math.abs(c.speed);gp({});T.steps(1);
  T.steps(200,.016,()=>P.mode==='foot'&&!T.CE.ph);
  return{ok:heldE&&ph1==='stop'&&ph2==='stop'&&sp<8&&P.mode==='foot',ph1,ph2,mode:P.mode,sp:+sp.toFixed(2)};});

await check('buttonsOnFoot',()=>{const T=__t;T.foot();gp({},[0,0,0,0]);T.steps(1);
  const hit=(i)=>{__keys.length=0;gp({[i]:1});T.steps(1);const k=[...__keys],kb=T.KEY.KeyB;gp({});T.steps(1);return[k.join(),kb,T.KEY.KeyB];};
  const A=hit(0),X=hit(2),Y=hit(3),LB=hit(4),RB=hit(5);
  return{ok:A[0]==='Space'&&X[0]==='KeyX'&&Y[0]==='KeyZ'&&LB[0]==='KeyJ'&&RB[0]==='KeyB'&&RB[1]===true&&RB[2]===false,A:A[0],X:X[0],Y:Y[0],LB:LB[0],RB:RB[0]};});

await check('walkAnalog',()=>{const T=__t,P=T.player,sp=y=>{T.foot();gp({},[0,0,0,0]);T.steps(1);gp({},[0,-y,0,0]);T.steps(60);const v=P.speed;GP=null;T.steps(1);return v;};
  const a=sp(.62),b2=sp(1),back=sp(-1);
  T.foot();gp({},[0,0,0,0]);T.steps(1);const h0=P.h;gp({},[1,0,0,0]);T.steps(60);const turn=P.h-h0;GP=null;T.steps(30);
  return{ok:a>2.9&&a<4&&b2>6.5&&back<-1.5&&back>-2&&turn<-1.5,half:+a.toFixed(2),full:+b2.toFixed(2),back:+back.toFixed(2),turn:+turn.toFixed(2)};});

await check('stickCancelsWalkUp',()=>{const T=__t,P=T.player,c=T.home();T.enterExit();const[x,z]=T.ceAt(c,2.6,2.8);P.x=x;P.z=z;P.h=c.h;T.steps(2);
  gp({},[0,0,0,0]);T.steps(1);gp({1:1});T.steps(10);const was=T.CE.ph;gp({},[0,-1,0,0]);T.steps(5);const now=T.CE.ph;GP=null;T.steps(1);
  return{ok:was==='walk'&&!now&&P.mode==='foot',was,now};});

await check('heldButtonOnConnectIgnored',()=>{const T=__t;T.foot();__keys.length=0;gp({0:1,2:1});T.steps(3);const k=[...__keys];GP=null;T.steps(1);return{ok:k.length===0,k};});

await check('firefoxPS5Table',()=>{const T=__t,c=T.home();const ax=Array(10).fill(0);ax[3]=-1;ax[4]=-1;ax[9]=1.2857;
  const id='Wireless Controller (054c)';const mk=(b,a)=>{GP={connected:true,index:0,id,mapping:'',axes:a,buttons:Array.from({length:18},(_,i)=>({value:b[i]??0,pressed:(b[i]??0)>.5}))};};
  mk({},ax);T.steps(1);
  const a2=ax.slice();a2[4]=1;mk({},a2);T.steps(40);const gas=T.PG.th,sp=c.speed;
  mk({1:1},ax);__keys.length=0;T.steps(1);const cross=[...__keys];mk({},ax);T.steps(1);
  const a3=ax.slice();a3[9]=-1;mk({},a3);__keys.length=0;T.steps(1);const up=[...__keys];mk({},ax);T.steps(1);
  const rows=[...document.querySelectorAll('#help .padh')].map(e=>e.textContent);const ty=T.PG.type;GP=null;T.steps(1);
  return{ok:gas===1&&sp>3&&cross.join()==='Space'&&up.join()==='KeyM'&&ty==='ps'&&rows.includes('Cross')&&rows.includes('R2 / L2'),gas,cross,up,ty,rows:rows.length};});

await check('disconnectCleans',()=>{const T=__t;T.home();gp({},[0,0,0,0]);T.steps(1);gp({0:1,7:1},[.8,0,0,0]);T.steps(5);const was=T.KEY.Space;GP=null;T.steps(2);
  return{ok:was&&!T.KEY.Space&&!T.KEY.ArrowUp&&T.PADN.st===null&&T.PADN.th===null&&!document.querySelector('#help .padh')};});

await check('noPageErrors',e=>({ok:!e.length,errs:e.slice(0,3)}),errs);
await b.close();
}

// the same page with driveCar0's three patched spots put back to the originals
{
  const un=[["const th=PADN.th??(down('KeyW','ArrowUp')?1:0),bk=PADN.bk??(down('KeyS','ArrowDown')?1:0),up=!c.dead&&!(c.ride&&c.ride.tip)&&th>.04,dn=bk>.04,hand=down('Space');\n  const st=PADN.st??((down('KeyA','ArrowLeft')?1:0)-(down('KeyD','ArrowRight')?1:0));",
    "const up=!c.dead&&!(c.ride&&c.ride.tip)&&down('KeyW','ArrowUp'),dn=down('KeyS','ArrowDown'),hand=down('Space');\n  const st=(down('KeyA','ArrowLeft')?1:0)-(down('KeyD','ArrowRight')?1:0);"],
    ["c.speed+=(c.speed<0?20*th:P3.A*SF.acc*th*(1-c.speed/(MAX*th)))*dt;","c.speed+=(c.speed<0?20:P3.A*SF.acc*(1-c.speed/MAX))*dt;"],
    ["c.speed-=(c.speed>0?P3.brake:6)*bk*dt;","c.speed-=(c.speed>0?P3.brake:6)*dt;"]];
  let hb=h.replace(o,api+o);
  for(const[a,b]of un){if(hb.split(a).length!==2)throw new Error('unpatch anchor');hb=hb.replace(a,b);}
  fs.writeFileSync(dir+'_padbase.html',hb);
  const bb=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
  const pp=await bb.newPage({viewport:{width:960,height:560}});
  await pp.goto('file://'+dir+'_padbase.html',{timeout:300000});
  await pp.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.CHAR.ready&&document.querySelector('#loader').hidden,null,{timeout:300000,polling:500});
  await pp.waitForTimeout(1500);
  await pp.evaluate(()=>{window.MYCAR=__t.player.car;__t.hideAll();});await pp.keyboard.press('KeyM');await pp.waitForTimeout(300);
  const ref=await pp.evaluate(()=>{const c=__t.home();__t.KEY.KeyW=true;__t.steps(120);__t.KEY.KeyA=true;__t.steps(20);__t.KEY.KeyW=__t.KEY.KeyA=false;return[c.speed,c.steer,c.x,c.z,c.h];});
  await bb.close();
  const same=ref.every((v,i)=>v===KB[i]);console.log('keyboardIdenticalToUnpatched',JSON.stringify({ok:same,ref,KB}));if(!same)fails.push('keyboardIdenticalToUnpatched');
}

// ---- phone: touch stick and context buttons ----
{
const {b,ctx,p,errs,check}=await launch({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});
const cdp=await ctx.newCDPSession(p);
const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id=1])=>({x,y,id}))});
const stick=await p.evaluate(()=>{const r=document.querySelector('#padS').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.width];});
const btn=(t)=>p.evaluate(t=>{const b=[...document.querySelectorAll('#padB button')].find(x=>x.textContent===t&&x.offsetParent);if(!b)return null;const r=b.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2];},t);
await p.evaluate(()=>__t.home());
await check('touchFirstUi',()=>{const d=x=>getComputedStyle(document.querySelector(x)).display;return{ok:__t.PAD_TF&&d('#padT')==='block'&&d('#touch')==='none'&&document.body.classList.contains('tf'),mode:document.querySelector('#padT').dataset.m};});
await check('carButtons',()=>{const v=[...document.querySelectorAll('#padB>button')].filter(b=>b.offsetParent).map(b=>b.textContent);return{ok:v.join()==='Signalas,Rankinis,Stabdis,Išlipti',v};});

await touch('touchStart',[[stick[0]+30,stick[1]-70]]);await p.waitForTimeout(300);
await check('stickUpIsThrottle',()=>{const T=__t;return{ok:T.PT.on&&T.PT.y>.4&&Math.abs(T.PT.x)<.5&&T.PADN.th>.4&&T.PADN.bk===null&&T.PADN.st<0&&T.KEY.ArrowUp===true,PT:[+T.PT.x.toFixed(2),+T.PT.y.toFixed(2)],th:T.PADN.th,st:T.PADN.st};});
await p.waitForTimeout(1200);
await check('carMovesOnStick',()=>({ok:__t.player.car.speed>2,speed:+__t.player.car.speed.toFixed(1)}));
const hb=await btn('Rankinis');
await touch('touchStart',[[stick[0]+30,stick[1]-70,1],[hb[0],hb[1],2]]);await p.waitForTimeout(200);
await check('multiTouchHandbrakeWhileStick',()=>({ok:__t.KEY.Space===true&&__t.PT.on&&document.querySelector('#padS').classList.contains('on')}));
await touch('touchEnd',[[hb[0],hb[1],2]]);await p.waitForTimeout(150);
await check('handbrakeReleased',()=>({ok:!__t.KEY.Space&&__t.PT.on}));
await touch('touchMove',[[stick[0]+30,stick[1]+70,1]]);await p.waitForTimeout(200);
await check('stickDownIsBrake',()=>{const T=__t;return{ok:T.PADN.bk>.4&&T.PADN.th===null&&T.KEY.ArrowDown===true,bk:T.PADN.bk};});
await touch('touchCancel',[]);await p.waitForTimeout(150);
await check('cancelClears',()=>{const T=__t;return{ok:!T.PT.on&&T.PADN.th===null&&T.PADN.bk===null&&T.PADN.st===null&&!T.KEY.ArrowUp&&!T.KEY.ArrowDown};});

await touch('touchStart',[[stick[0]+60,stick[1],1]]);await p.waitForTimeout(150);
await p.evaluate(()=>dispatchEvent(new Event('blur')));await p.waitForTimeout(100);
await check('blurClears',()=>({ok:!__t.PT.on&&__t.PADN.st===null}));
await touch('touchEnd',[[stick[0]+60,stick[1],1]]);

const ex=await btn('Išlipti');
await p.evaluate(()=>{__t.player.car.speed=0;});
await touch('touchStart',[[ex[0],ex[1],3]]);await touch('touchEnd',[[ex[0],ex[1],3]]);await p.waitForTimeout(1800);
await check('exitButtonThenFootButtons',()=>{const T=__t,v=[...document.querySelectorAll('#padB>button')].filter(b=>b.offsetParent).map(b=>b.textContent);
  return{ok:T.player.mode==='foot'&&document.querySelector('#padT').dataset.m==='f'&&v.join()==='Blokas,Išsukti,Sėsti,Spyris,Smūgis,Šuolis',mode:T.player.mode,v};});

await touch('touchStart',[[stick[0],stick[1]-70,1]]);await p.waitForTimeout(900);
await check('walkOnStick',()=>{const T=__t;return{ok:T.PADN.my>.5&&Math.abs(T.player.speed)>2,speed:+T.player.speed.toFixed(2),my:T.PADN.my};});
await touch('touchEnd',[[stick[0],stick[1]-70,1]]);await p.waitForTimeout(200);
await check('stickReleaseStops',()=>({ok:__t.PADN.my===null&&!__t.PT.on}));

await p.click('#padC button:nth-child(2)');
await check('mirrorSaved',()=>{const s=JSON.parse(localStorage.getItem('raseiniai-pad'));return{ok:s.m===true&&document.querySelector('#padT').classList.contains('m')&&document.querySelector('#padS').getBoundingClientRect().left>400,s};});
await p.click('#padC button:nth-child(3)');
await check('sizeSaved',()=>{const s=JSON.parse(localStorage.getItem('raseiniai-pad'));return{ok:s.s===1.25&&document.querySelector('#padS').getBoundingClientRect().width>200,s};});
await p.screenshot({path:dir+'pad/shots/phone_foot_mirrored.png'});
await p.click('#padC button:nth-child(2)');await p.click('#padC button:nth-child(3)');await p.click('#padC button:nth-child(3)');
await p.evaluate(()=>{__t.home();});await p.waitForTimeout(400);
await touch('touchStart',[[stick[0]+40,stick[1]-70,1]]);await p.waitForTimeout(500);
await p.screenshot({path:dir+'pad/shots/phone_car_stick.png'});
await touch('touchEnd',[[stick[0]+40,stick[1]-70,1]]);
await check('noPageErrors',e=>({ok:!e.length,errs:e.slice(0,3)}),errs);
await b.close();
}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
