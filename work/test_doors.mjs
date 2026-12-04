// doors checks: node test_doors.mjs page.html [shotsDir]   (Metal; writes _doors.html beside itself, frames into doors/shots)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out='doors/shots']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;fs.mkdirSync(dir+out,{recursive:true});
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get fight(){return fight},get CE(){return CE},get CARS4(){return CARS4},get DOORS(){return DOORS},
get KEY(){return KEY},set tod(v){tod=v},THREE,enterExit,resetToRoad,renderer,scene,camera,ceAt,ceLoc,newCar,syncCar,get dent(){return dent},get fixCar(){return fixCar},get doorsFit(){return doorsFit},get doorSplit(){return doorSplit},
get driverRunsOff(){return driverRunsOff},get cabField(){return cabField},get CAB_GLASSL(){return typeof CAB_GLASSL!=='undefined'?CAB_GLASSL:{}},get CAB_MASKGLASS(){return CAB_MASKGLASS},get ENV(){return ENV},get GY(){return GY},get gfxRender(){return gfxRender},get doorStep(){return doorStep},get cabBuild(){return cabBuild},get cabCards(){return cabCards},get cab1(){return cab1},get camera(){return camera},get PERF(){return PERF},walk,get pedPush(){return pedPush},get idmLead(){return idmLead},peds,grassMap,updateTraffic,
steps(n,dt=.016,each){for(let i=0;i<n;i++){if(player.mode==='car')driveCar(player.car,dt);else walk(dt);updateTraffic(dt);updatePeople(dt);if(each&&each(i))return i+1;}return n;},
hideAll(){for(const q of peds){q.mode='hide';q.lead=null;}},
key(type,code){dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));},
tap(code){this.key('keydown',code);this.key('keyup',code);},
upAll(){for(const k of['KeyW','KeyA','KeyS','KeyD','KeyE','ShiftLeft','Space'])this.key('keyup',k);},
home(){this.upAll();CE.ph=null;CE.coast=null;fight.pDown=fight.pStag=0;player.hp=5;
  if(player.mode!=='car'){player.mode='car';player.car=window.MYCAR;personMesh.visible=false;}
  const c=player.car;c.speed=0;resetToRoad();c.speed=0;this.steps(2);return c;},
// (shots render twice: the first render after steps comes out over-lit, the lights are converted for the next one)
// a car of model k where the start car stood (the start car moved 25 m back), the player on foot. Traffic within 150 m goes:
// one that stops for the player standing in its lane is nearer than the new car, and E takes it
spawn(k){const m=this.home();m.speed=0;enterExit();const F=k==='octavia2_pol'?CARS4.police:CARS4.models[k],x=m.x,z=m.z,h=m.h;
  for(const q of world.cars.slice())if(q.ai&&Math.hypot(q.x-x,q.z-z)<150)this.drop(q);
  m.x-=Math.sin(h)*25;m.z-=Math.cos(h)*25;syncCar(m);const c=newCar(x,z,h,0x8d9196,F);c.g.userData.body.children[0].material={color:new THREE.Color(0x8d9196)};
  this.steps(2);return c;},
drop(c){const i=world.cars.indexOf(c);if(i>=0)world.cars.splice(i,1);worldGroup.remove(c.g);},
D(c){return c.g.userData.body.children[0].userData.doors;},
shot(name,c,v=[4.6,1.7,3.6]){const f=Math.sin(c.h),g=Math.cos(c.h),y=c.g.position.y,W=(a,b,cc)=>[c.x+g*a+f*cc,y+b,c.z-f*a+g*cc];
  camera.position.set(...W(...v));camera.lookAt(...W(.4,.85,.1));camera.updateMatrixWorld();renderer.render(scene,camera);renderer.render(scene,camera);window.__shots[name]=renderer.domElement.toDataURL('image/jpeg',.85);}};
window.__shots={};`;
fs.writeFileSync(dir+'_doors.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:960,height:560}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_doors.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.CARS4.hi&&document.querySelector('#loader').hidden,null,{timeout:300000,polling:500});
await p.waitForTimeout(1500);
await p.evaluate(()=>{window.MYCAR=__t.player.car;__t.tod=13;__t.hideAll();});
await p.keyboard.press('KeyM');await p.waitForTimeout(300);
const fails=[];
// see-through glass is a switch in doors.js (D.glass); its checks run only while it is on, glassOpaque while it is off
const SEE=await p.evaluate(()=>{const T=__t,c=T.spawn('audi80'),g=!!T.doorsFit(c).glass;T.drop(c);T.home();return g;});
if(!SEE)console.log('SKIP cabinThroughTheGlass glassNeverOnPaint sideWindowIsGlass glassSwitchInvisible: see-through glass is off for every car (doors.js D.glass=false)');
const ONLY=process.env.ONLY&&process.env.ONLY.split(',');
const check=async(name,fn,arg)=>{if(ONLY&&!ONLY.includes(name))return{ok:true};let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};

// every model, both versions: the cut keeps every bit of the surface (area), each door is on its side inside its box, the cost
await check('cutEveryModel',()=>{const T=__t,area=(P,I)=>{let s=0;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,
    ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];s+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;}return s;};
  const rows={},bad=[];
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){for(const[v,g]of[['far',F.paint],['near',F.hi&&F.hi.paint]]){if(!g)continue;
    const t0=performance.now(),S=T.doorSplit(g,F.M),ms=performance.now()-t0,a0=area(g.attributes.position.array,g.index.array),
      a1=area(S.P,S.body)+area(S.P,S.inner)+area(S.P,S.door[1].subarray(0,S.edgeAt[1]))+area(S.P,S.door[-1].subarray(0,S.edgeAt[-1])),B=S.box;
    let out=0;for(const s of[1,-1])for(const i of S.door[s]){const x=S.P[i*3],y=S.P[i*3+1],z=S.P[i*3+2];if(x*s<.29||y<B.y0-1e-3||y>B.y1+.5||z>B.zF+.5||z<Math.min(B.zB,B.zBt)-1e-3)out++;}
    const r={ms:+ms.toFixed(2),tris:g.index.count/3,door:[S.door[1].length/3,S.door[-1].length/3],area:+(a1/a0).toFixed(5),added:B.added};
    rows[F.key+'/'+v]=r;if(Math.abs(a1/a0-1)>1e-3||r.door[0]<20||r.door[1]<20||out)bad.push(F.key+'/'+v+(out?' out'+out:''));}}
  return{ok:!bad.length,bad,rows};});

// get in: shut on the walk-up, still shut until his hand is on its handle, then open (~65 degrees) by the end of the step and through
// the sit, shut as the legs come in; out: open as he turns, then he pushes it shut as he leaves: shut by the time he is on foot
const seq=async(k,shots)=>check('enter_exit_'+k,([k,shots])=>{const T=__t,P=T.player,c=T.spawn(k),[x,z]=T.ceAt(c,2.6,2.8);P.x=x;P.z=z;P.h=c.h;T.steps(2);
  T.tap('KeyE');const tr=[];let t=0,inT=null,carT=null,sh=0;
  T.steps(400,.016,i=>{t+=.016;const D=T.D(c),a=D?D[T.CE.side].a:0;tr.push([+t.toFixed(3),T.CE.ph,+a.toFixed(3)]);if(T.CE.ph==='in'&&inT==null)inT=t;if(P.mode==='car'&&carT==null)carT=t;
    if(shots&&(T.CE.ph==='in'||carT!=null)&&i%3===0)T.shot(k+'_in_'+String(sh++).padStart(2,'0'),c);return carT!=null&&t>carT+.4;});
  const D=T.D(c),walkMax=Math.max(0,...tr.filter(r=>r[1]==='walk').map(r=>r[2])),at=s=>(tr.find(r=>r[0]>=s)||[0,0,0])[2];
  const t0=(tr.find(r=>r[1]==='in'&&r[2]>.005)||[9])[0]-inT,open35=at(inT+t0+.7),slide=Math.min(...tr.filter(r=>r[1]==='in'&&r[0]>inT+t0+.7&&r[0]<inT+t0+1.2).map(r=>r[2])),shut=D[T.CE.side].a;
  // get out: open, slide out, shut behind him
  c.speed=0;T.tap('KeyE');const tr2=[];t=0;let outEnd=null;sh=0;
  T.steps(180,.016,i=>{t+=.016;const a=D[T.CE.side].a;tr2.push([+t.toFixed(3),T.CE.ph,+a.toFixed(3)]);if(!T.CE.ph&&outEnd==null)outEnd=t;
    if(shots&&i%3===0&&i<75)T.shot(k+'_out_'+String(sh++).padStart(2,'0'),c);return outEnd!=null&&t>outEnd+.45;});
  const outMax=Math.max(...tr2.filter(r=>r[1]==='out').map(r=>r[2])),outAt3=(tr2.find(r=>r[0]>=.3)||[])[2],held=D[T.CE.side].a,mode=P.mode;
  const[ax,az]=T.ceAt(c,T.CE.side*3.2,.3);P.x=ax;P.z=az;T.steps(40);const after=D[T.CE.side].a,cabin=D.cabin.visible===D.near;
  T.home();T.drop(c);
  return{ok:walkMax===0&&t0>.3&&open35>1.1&&slide>1.1&&shut===0&&mode==='foot'&&outAt3>1&&outMax>1.1&&held<.05&&after===0&&cabin,
    flags:[walkMax===0,t0>.3,open35>1.1,slide>1.1,shut===0,mode==='foot',outAt3>1,outMax>1.1,held<.05,after===0,cabin].map(Number).join(''),walk:+inT.toFixed(2),firstMove:+t0.toFixed(2),open35,slide,shutAfterSeat:+(carT-inT).toFixed(2),outAt3,outMax,held,after,trace:tr.filter((r,i)=>r[1]==='in'&&i%4===0).map(r=>r[2])};},[k,shots]);
for(const k of['audi80','passat_b3','e34','e46_roh','w124','w210','punto1','octavia2_pol'])await seq(k,['audi80','passat_b3','e34','w210','punto1'].includes(k));

await check('passengerSideWhenBlocked',()=>{const T=__t,P=T.player,c=T.spawn('a4_b55'),W=T.world,ib=W.inBuilding,[lx,lz]=T.ceAt(c,2.2,0);
  W.inBuilding=(x,z)=>Math.hypot(x-lx,z-lz)<.5||ib(x,z);let side,a=0,b2=0;
  try{const[x,z]=T.ceAt(c,-2.6,2.8);P.x=x;P.z=z;T.steps(2);T.tap('KeyE');side=T.CE.side;T.steps(200,.016,()=>{const D=T.D(c);if(D){a=Math.max(a,D[-1].a);b2=Math.max(b2,D[1].a);}return P.mode==='car';});}
  finally{W.inBuilding=ib;}T.home();T.drop(c);return{ok:side===-1&&a>1.1&&b2===0,side,passenger:a,driver:b2};});

// the door is the body's: same material (palette, respray, livery), shared vertex buffer (dents), shadows; parked and other cars untouched
await check('sameMaterialDentsShadows',()=>{const T=__t,c=T.spawn('w124'),D=T.doorsFit(c),b=c.g.userData.body.children[0],F=c.g.userData.car2;
  T.grassMap(c.x,c.z);const same1=D[1].d.material===b.material&&!!b.material.map;b.material={color:new T.THREE.Color(0x5a181c)};const same2=D[1].d.material===b.material&&b.material.userData.paint.getHex()===0x5a181c;
  const pa=D[1].d.geometry.attributes.position,sum=()=>{let s=0;for(const k of D[1].d.geometry.index.array)s+=Math.abs(pa.getX(k));return s;},s0=sum();
  const shared=pa===b.geometry.attributes.position;T.dent(c,Math.cos(c.h),-Math.sin(c.h),.15);const dented=s0-sum();
  const oth=T.newCar(c.x+50,c.z,c.h,0x8d9196,F),ob=oth.g.userData.body.children[0];const untouched=(ob.geometry===F.paint||ob.geometry===F.hi.paint)&&!ob.userData.doors&&F.hi.paint.index.count===F.hi.paint.index.count;
  const P=T.spawn('octavia2_pol'),Dp=T.doorsFit(P),pb=P.g.userData.body.children[0],livery=Dp[1].d.material===pb.material&&pb.material===T.CARS4.police.mat;
  const r={ok:same1&&same2&&shared&&D[1].d.castShadow===b.castShadow&&untouched&&livery&&dented>.05,
    dented:+dented.toFixed(2),same1,same2,shared,untouched,livery,shadow:D[1].d.castShadow};T.drop(oth);T.drop(c);T.drop(P);T.home();return r;});

await check('fixCarKeepsDoors',()=>{const T=__t,c=T.spawn('e90'),D=T.doorsFit(c),n=D[1].d.geometry.index.count;T.dent(c,1,0,.1);T.fixCar(c);
  const E=T.D(c),b=c.g.userData.body.children[0];const r={ok:!!E&&E!==D&&E[1].d.geometry.index.count===n&&b.children.length===4+(E.glass?2:0),n};
  T.drop(c);T.home();return r;});

// bail-out at 15 m/s: the door flies open, the air swings it back while fast, it hangs open as the car slows and shuts when it stops
await check('bailDoorSwings',()=>{const T=__t,P=T.player,c=T.home();c.speed=15;T.key('keydown','KeyE');T.steps(3);T.key('keyup','KeyE');T.steps(1);
  const D=T.D(c);if(!D||T.CE.ph!=='bail')return{ok:false,ph:T.CE.ph};const s=(P.x-c.x)*Math.cos(c.h)-(P.z-c.z)*Math.sin(c.h)>0?1:-1,tr=[];let t=0,stop=null,shutT=null,sh=0;
  T.steps(600,.016,i=>{t+=.016;tr.push([+t.toFixed(2),+c.speed.toFixed(1),+D[s].a.toFixed(3)]);if(c.speed===0&&stop==null)stop=t;if(D[s].a===0&&!D[s].sw&&shutT==null)shutT=t;
    if(i%8===0&&i<300)T.shot('bail_'+String(sh++).padStart(2,'0'),c,[4.5,2.2,-4.5]);return shutT!=null;});
  const first=Math.max(...tr.filter(r=>r[0]<.5).map(r=>r[2])),back=Math.min(...tr.filter(r=>r[0]>.5&&r[0]<1.6).map(r=>r[2])),late=Math.max(...tr.filter(r=>stop&&r[0]>stop-1&&r[0]<stop).map(r=>r[2]));
  return{ok:first>1&&back<first-.3&&late>back&&stop!=null&&shutT>stop&&shutT<stop+4,first,back,late,stop:stop&&+stop.toFixed(2),shut:shutT&&+shutT.toFixed(2),trace:tr.filter((r,i)=>i%15===0)};});

await check('driverJumpsOutOfTheDoor',()=>{const T=__t,P=T.player,c=T.spawn('v70');const ib=T.world.inBuilding;T.world.inBuilding=()=>false;
  try{T.driverRunsOff(c);}finally{T.world.inBuilding=ib;}const D=T.D(c);let mx=0;T.steps(60,.016,()=>{mx=Math.max(mx,D[1].a);});const mid=D[1].a;T.steps(80);
  const r={ok:mx>1.1&&D[1].a===0,max:mx,at1s:mid,after:D[1].a};T.drop(c);T.home();return r;});

// an open door is solid to a player walking into it
await check('openDoorPushesPlayer',()=>{const T=__t,P=T.player,c=T.spawn('passat_b3'),D=T.doorsFit(c),o=D[1];o.a=o.to=1.13;o.tw=null;
  const mid=[D.hx+D.L*.5*Math.sin(o.a),D.box.zF-D.L*.5*Math.cos(o.a)],[x,z]=T.ceAt(c,...mid);P.x=x;P.z=z;T.steps(3);
  const[a,b]=T.ceLoc(c,P.x,P.z),d=Math.abs((a-D.hx)*Math.cos(o.a)+(b-D.box.zF)*Math.sin(o.a));o.a=o.to=0;T.drop(c);T.home();
  return{ok:d>.28,distFromPanel:+d.toFixed(3)};});

// the mirror goes with the door: door triangles above the belt stick out past the body's side, and the body keeps none there
await check('mirrorsOnTheDoor',()=>{const T=__t,rows={},bad=[];
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const g=F.hi?F.hi.paint:F.paint,S=T.doorSplit(g,F.M),B=S.box,P=S.P;
    const out=(I,s)=>{let n=0,mx=0;for(let t=0;t<I.length;t+=3){const x=(P[I[t]*3]+P[I[t+1]*3]+P[I[t+2]*3])/3*s,y=(P[I[t]*3+1]+P[I[t+1]*3+1]+P[I[t+2]*3+1])/3,z=(P[I[t]*3+2]+P[I[t+1]*3+2]+P[I[t+2]*3+2])/3;
      if(x>B.wb+(B.wt-B.wb)*(y-B.yb)/(B.y1-B.yb)+.03&&y>B.yb-.02&&y<B.y1+.1&&z>B.zB&&z<B.zF){n++;mx=Math.max(mx,x);}}return[n,mx];};
    const r=[1,-1].map(s=>[out(S.door[s],s)[0],out(S.body,s)[0]]);rows[F.key]=r.map(a=>a.join('/')).join(' ');
    if(r.some(a=>a[1]>4))bad.push(F.key);}
  return{ok:!bad.length,bad,rows};});

// an open door is solid to pedestrians and traffic
await check('openDoorBlocksPedsAndTraffic',()=>{const T=__t,c=T.spawn('passat_b3'),D=T.doorsFit(c),o=D[1],p=T.peds[0];o.a=o.to=1.13;o.tw=null;
  const mid=[D.hx+D.L*.5*Math.sin(o.a),D.box.zF-D.L*.5*Math.cos(o.a)],[x,z]=T.ceAt(c,...mid);Object.assign(p,{mode:'cross',x:x+.03,z});T.pedPush(p);
  const[a,b]=T.ceLoc(c,p.x,p.z),d=Math.abs((a-D.hx)*Math.cos(o.a)+(b-D.box.zF)*Math.sin(o.a));
  const[tx,tz]=T.ceAt(c,3.3,D.box.zF-8),cars=T.world.cars.slice(),pm=T.player.mode;T.player.mode='car';T.world.cars.length=0;T.world.cars.push(c);p.mode='hide';const L1=T.idmLead(tx,tz,c.h,2.25,null);o.a=o.to=0;const L0=T.idmLead(tx,tz,c.h,2.25,null);T.world.cars.length=0;T.world.cars.push(...cars);T.player.mode=pm;
  T.drop(c);T.home();
  return{ok:d>.38&&L1.who===c&&L1.gap<8&&L0.who!==c,pedFromPanel:+d.toFixed(3),gapOpen:+L1.gap.toFixed(2),who:L1.who===c,shut:L0.who===c};});

// the cabin of every model stays inside the car's box, and the cards inside the doors' region
await check('cabinEveryModel',()=>{const T=__t,bad=[],rows={};
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const g=F.hi?F.hi.paint:F.paint,S=T.doorSplit(g,F.M),[L,W,H]=F.M.dims;
    {const K=T.cabBuild(S,F.M),C=T.cabCards(S);let out=0;
      const chk=(geo,f)=>{const a=geo.attributes.position.array;for(let i=0;i<a.length;i+=3)if(!isFinite(a[i]+a[i+1]+a[i+2])||!f(a[i],a[i+1],a[i+2]))out++;};
      chk(K.cabin,(x,y,z)=>Math.abs(x)<W/2&&y>0&&y<H&&Math.abs(z)<L/2);for(const s of[1,-1])chk(C[s],(x,y,z)=>x*s>.25&&x*s<W/2&&y<S.box.yb+.02);
      rows[F.key]=K.cabin.attributes.position.count/3;if(out)bad.push(F.key+' '+out);}}
  return{ok:!bad.length,bad,tris:rows};});

// the player's car near the camera: glass-less body and a glass pass over a lit cabin; the cabin shows through the rear window
await check(SEE?'cabinThroughTheGlass':'glassOpaque',see=>{const T=__t,P=T.player,c=T.spawn('passat_b3');P.mode='car';P.car=c;T.CE.ph=null;const D=T.doorsFit(c),b=c.g.userData.body.children[0];
  const f=Math.sin(c.h),g=Math.cos(c.h),y=c.g.position.y;T.camera.position.set(c.x-f*5.6,y+2.3,c.z-g*5.6);T.camera.lookAt(c.x+f*1.5,y+1,c.z+g*1.5);T.camera.updateMatrixWorld();T.steps(2);
  const r=T.renderer,rt=new T.THREE.WebGLRenderTarget(320,180),px=new Uint8Array(320*180*4),grab=()=>{r.setRenderTarget(rt);r.render(T.scene,T.camera);r.readRenderTargetPixels(rt,0,0,320,180,px);r.setRenderTarget(null);return px.slice();};
  const cv=D.cabin.visible;D.cabin.visible=true;const on=grab();D.cabin.visible=false;const off=grab();D.cabin.visible=cv;let d=0,sum=0;for(let i=0;i<px.length;i+=4)sum+=on[i];for(let i=0;i<px.length;i+=4)d+=Math.abs(on[i]-off[i])+Math.abs(on[i+1]-off[i+1])+Math.abs(on[i+2]-off[i+2])>24?1:0;
  const glassless=D.on&&!b.layers.isEnabled(0)&&b.children.some(q=>q.material&&q.material.side===T.THREE.DoubleSide),overlays=[];c.g.traverse(q=>{if(q.isMesh&&q.renderOrder===1)overlays.push(q.material.transparent);});
  rt.dispose();P.car=window.MYCAR;T.home();T.drop(c);
  if(!see)return{ok:!D.near&&!D.on&&!cv&&b.layers.isEnabled(0)&&!overlays.length&&d<20,near:D.near,on:D.on,cabinShown:cv,overlays,cabinPx:d};
  return{ok:D.near&&D.cabin.visible&&glassless&&overlays.length===3&&overlays.every(Boolean)&&d>150,near:D.near,glassless,overlays,cabinPx:d,sum};},SEE);

// every car shows the shared cabin (doors.js cab1), textured: its cushion top under the driver's seat number (a ray down from
// 30 cm above it, within 1 cm), its steering wheel's rim at the wheel number's radius (1 cm), the atlas loaded
await check('sharedCabin',()=>{const T=__t,TH=T.THREE,bad=[],rows={},C1=T.cab1(),img=!!(T.DOORS.cabin.map&&T.DOORS.cabin.map===C1.tex&&C1.tex.image&&C1.tex.image.complete);
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const c=T.spawn(F.key),D=T.doorsFit(c);T.steps(1);const G=T.DOORS.geom(c),st=G.seat,w=D.wheel.m.geometry.attributes.position.array;
    let rx=0;for(let i=0;i<w.length;i+=3)rx=Math.max(rx,Math.abs(w[i]));
    const m=new TH.Mesh(D.cabin.geometry,new TH.MeshBasicMaterial({side:2})),h=new TH.Raycaster(new TH.Vector3(st.x,st.y+.3,st.z),new TH.Vector3(0,-1,0),0,.6).intersectObject(m)[0];
    const cy=h?h.point.y:null,uv=!!D.cabin.geometry.attributes.uv&&!!D[1].card.geometry.attributes.uv;
    rows[F.key]={cushionVsSeatCm:cy==null?null:+((cy-st.y)*100).toFixed(1),rimCm:+(rx*100).toFixed(1),r:G.wheel.r,uv};
    if(cy==null||Math.abs(cy-st.y)>.01||Math.abs(rx-G.wheel.r)>.01||!uv||D.cabin.material!==T.DOORS.cabin)bad.push(F.key);T.drop(c);}
  T.home();return{ok:img&&!bad.length,atlas:img,bad,rows};});
// getting out he pushes the door shut with his hand: (nearly) shut when he is on foot, shut .5 s later, the whole exit under 2 s
await check('doorShutAsHeLeaves',()=>{const T=__t,P=T.player,c=T.spawn('audi80');P.mode='car';P.car=c;T.CE.ph=null;T.steps(2);T.tap('KeyE');let t=0,end=null,push=0;
  const D=T.doorsFit(c),hold=[];T.steps(400,.016,()=>{t+=.016;if(T.CE.dh!=null)push++;if(!T.CE.ph&&end==null)end=t;if(end!=null)hold.push([+(t-end).toFixed(2),+D[T.CE.ds].a.toFixed(2)]);return end!=null&&t>end+1;});
  const at=s=>(hold.find(r=>r[0]>=s)||[0,-1])[1];const r={ok:push>5&&end<2&&at(0)<=.12&&at(.5)===0,pushFrames:push,exit:+end.toFixed(2),at0:at(0),at0_5:at(.5)};P.car=window.MYCAR;T.home();T.drop(c);return r;});

// the underbody is closed: a car on its roof seen from straight above, lifted over a magenta sheet (no shadows), shows (almost) none
// of the sheet through its footprint; the Passat keeps 1.2% in two slots by its sills, where test_cars4's width rule (vertices
// within 15 cm) caps the floor at a lone inner vertex
await check('underbodyClosed',()=>{const T=__t,TH=T.THREE,r=T.renderer,N=200,rt=new TH.WebGLRenderTarget(N,N),cam=new TH.PerspectiveCamera(32,1,.5,40),rows={},bad=[];
  const grab=()=>{r.setRenderTarget(rt);r.render(T.scene,cam);const px=new Uint8Array(N*N*4);r.readRenderTargetPixels(rt,0,0,N,N,px);r.setRenderTarget(null);return px;},red=new TH.MeshBasicMaterial({color:0xff0000,side:TH.DoubleSide});
  const sheet=new TH.Mesh(new TH.PlaneGeometry(14,14).rotateX(-Math.PI/2),new TH.MeshBasicMaterial({color:0xff00ff,toneMapped:false,fog:false}));T.scene.add(sheet);
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const c=T.spawn(F.key);T.steps(1);
    c.g.rotation.z=Math.PI;c.g.position.y+=F.M.dims[2]+3;c.g.updateMatrixWorld(true);const y=c.g.position.y;sheet.position.set(c.x,y-F.M.dims[2]-1,c.z);sheet.visible=true;
    cam.position.set(c.x+.01,y+8,c.z);cam.lookAt(c.x,y,c.z);cam.updateMatrixWorld();
    const ms=[];c.g.traverse(q=>{if(q.isMesh){ms.push([q,q.castShadow,Object.getOwnPropertyDescriptor(q,'material')]);q.castShadow=false;}});
    const A=grab();sheet.visible=false;for(const[q]of ms)Object.defineProperty(q,'material',{configurable:true,writable:true,value:red});const M=grab();
    for(const[q,cs,d]of ms){delete q.material;if(d)Object.defineProperty(q,'material',d);q.castShadow=cs;}
    // the footprint less 2 px at its outline (the shell's sides seen edge-on there)
    const inF=(x,y)=>{const i=(y*N+x)*4;return M[i]>200&&M[i+1]<40&&M[i+2]<40;};let foot=0,hole=0;
    for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){let all=true;for(let dy=-2;dy<=2&&all;dy++)for(let dx=-2;dx<=2;dx++)if(!inF(x+dx,y+dy)){all=false;break;}
      if(!all)continue;foot++;const i=(y*N+x)*4;if(A[i]>200&&A[i+1]<60&&A[i+2]>200)hole++;}
    rows[F.key]=[foot,hole];if(!foot||hole>foot*.015)bad.push(F.key);T.drop(c);}
  T.scene.remove(sheet);rt.dispose();T.home();return{ok:!bad.length,bad,footHoles:rows};});

// the glass pass never covers paint: silver and white cars near the camera (the glass on), whole and after three dents, seen from
// the side, rear and front; B pixels (alpha in a render of the car alone with A writing depth only) against paint pixels (the paint
// mask and a light texel, lighter than the glass's range on models whose mask covers the windows, drawn by A in a flat paint-id material), and none of that paint left undrawn by A itself
if(SEE)await check('glassNeverOnPaint',()=>{const T=__t,TH=T.THREE,r=T.renderer,P=T.player,N=256,rt=new TH.WebGLRenderTarget(N,N),cam=new TH.PerspectiveCamera(50,1,.1,30),rows={},bad=[];
  const grab=c=>{r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(c.g,cam);const px=new Uint8Array(N*N*4);r.readRenderTargetPixels(rt,0,0,N,N,px);r.setRenderTarget(null);return px;};
  const cc=new TH.Color(),ca=r.getClearAlpha();r.getClearColor(cc);
  for(const[k,col]of[['audi80',0xb7bbbf],['passat_b3',0xe6e6e1],['w124',0xb7bbbf],['e46_roh',0xe6e6e1],['primera',0xb7bbbf],['sedan79',0xe6e6e1],['ibiza2',0xe6e6e1],['punto1',0xb7bbbf]]){
    const c=T.spawn(k);c.g.userData.body.children[0].material={color:new TH.Color(col)};P.mode='car';P.car=c;T.CE.ph=null;const D=T.doorsFit(c),F=c.g.userData.car2;
    const f=Math.sin(c.h),g=Math.cos(c.h),y=c.g.position.y,W=(a,b,cz)=>new TH.Vector3(c.x+g*a+f*cz,y+b,c.z-f*a+g*cz);
    T.camera.position.copy(W(3,1.6,-3));T.steps(2);let paint=0,under=0,gone=0;
    const id=new TH.ShaderMaterial({uniforms:{map:{value:F.tex},mk:{value:F.mask}},side:TH.DoubleSide,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D map,mk;varying vec2 vU;void main(){float p=0.;if(vU.x<1.5){vec3 a=texture2D(map,vU).rgb;p=step(.5,texture2D(mk,vU).r)*step('+(T.CAB_MASKGLASS[k]&&T.CAB_GLASSL[k]?(T.CAB_GLASSL[k][1]+.06).toFixed(2):'.3')+',dot(a,vec3(.3,.59,.11)));}gl_FragColor=vec4(p,0.,0.,1.);}'});
    for(let round=0;round<2;round++){if(round)for(let i=0;i<3;i++){T.dent(c,Math.cos(c.h)*(i?1:-1),-Math.sin(c.h)*(i?1:-1),.2);T.steps(1);}
      const As=[],Bs=[];c.g.traverse(q=>{if(q.isMesh&&q.parent&&q.parent.isMesh&&q.geometry===q.parent.geometry)(q.renderOrder?Bs:As).push(q);});
      for(const v of[[3.4,1.3,0],[-2.8,1.7,-4.4],[2.9,1.6,4],[-3.4,1.3,0]]){cam.position.copy(W(...v));cam.lookAt(W(0,.7,0));cam.updateMatrixWorld();
        const cab=[D.cabin,D[1].card,D[-1].card];for(const m of cab)m.visible=false;
        const A=As.map(q=>q.material);for(const m of A)m.colorWrite=false;const b1=grab(c);for(const m of A)m.colorWrite=true;
        for(const q of Bs)q.visible=false;const b3=grab(c);for(const q of As)q.material=id;const b2=grab(c);for(const q of As)q.material=null;for(const q of Bs)q.visible=true;
        for(let i=0;i<b1.length;i+=4){if(b2[i]>128){paint++;if(b1[i+3]>8)under++;if(b3[i+3]<8)gone++;}}}}
    rows[k]={on:D.on,paint,underGlass:under,notDrawn:gone};if(!D.on||!paint||under>paint*.005||gone>paint*.005)bad.push(k);P.car=window.MYCAR;T.home();T.drop(c);}
  r.setClearColor(cc,ca);rt.dispose();return{ok:!bad.length,bad,rows};});

// standing beside the car after getting out, 60 real frames: the glass state never toggles and the rear window's pixels hold steady
// (owner: the Accord's rear window blinked black and normal)
await p.keyboard.press('KeyM');await p.waitForTimeout(500);
for(const k of['accord7','audi80','p406']){
  await p.evaluate(k=>{const T=__t,P=T.player,c=T.spawn(k);P.mode='car';P.car=c;T.CE.ph=null;T.doorsFit(c);window.__fc=c;T.tap('KeyE');},k);
  await p.waitForTimeout(3500);
  await check('windowSteady_'+k,()=>new Promise(res=>{const T=__t,c=window.__fc,b=c.g.userData.body.children[0],D=b.userData.doors,gl=T.renderer.getContext(),cv=T.renderer.domElement,px=new Uint8Array(4*49),st=[],lum=[];let n=0;
    const B=D.box,v=new T.THREE.Vector3();
    const tick=()=>{const S=[D.on,D.cabin.visible,b.layers.mask];b.children.forEach(q=>{if(q.isMesh&&q.geometry===b.geometry)S.push(q.material.type+(q.material.userData.cab?1:0));});st.push(S.join());
      v.set(0,B.yb+.18,D.z0+.25).applyMatrix4(b.matrixWorld).project(T.camera);const x=Math.round((v.x+1)/2*cv.width),y=Math.round((v.y+1)/2*cv.height);
      if(x>3&&y>3&&x<cv.width-4&&y<cv.height-4){gl.readPixels(x-3,y-3,7,7,gl.RGBA,gl.UNSIGNED_BYTE,px);let L=0;for(let i=0;i<px.length;i+=4)L+=px[i]*.3+px[i+1]*.59+px[i+2]*.11;lum.push(L/49);}
      if(++n<60)requestAnimationFrame(tick);else{const flips=st.filter((q,i)=>i&&q!==st[i-1]).length,jumps=lum.filter((q,i)=>i&&Math.abs(q-lum[i-1])>25).length;
        res({ok:!flips&&!jumps&&D.on===!!D.glass,flips,jumps,on:D.on,frames:n,lum:[Math.min(...lum),Math.max(...lum)].map(Math.round),state:st[0]});}};
    requestAnimationFrame(()=>requestAnimationFrame(tick));}));
  await p.evaluate(()=>{const T=__t,P=T.player;P.car=window.MYCAR;T.home();T.drop(window.__fc);});}
await p.keyboard.press('KeyM');await p.waitForTimeout(300);

// the paint mask leaves the lamps alone: faces facing along the car inside each model's lamp quads (cars4 M.lamps) are hardly
// recoloured on the one-texture models with convert's trim rule (owner: a silver Primera had its lamps, grille, trim and mirrors in
// body colour); elsewhere the quads also take in painted panels round the lamps, so the bound is loose
await check('lampsNotPainted',()=>{const T=__t,cv=document.createElement('canvas'),x=cv.getContext('2d',{willReadFrequently:true}),rows={},bad=[];
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){if(!F.mask||!F.mask.image)continue;cv.width=F.mask.image.width;cv.height=F.mask.image.height;x.drawImage(F.mask.image,0,0);
    const M=x.getImageData(0,0,cv.width,cv.height).data,g=F.hi?F.hi.paint:F.paint,P=g.attributes.position.array,U=g.attributes.uv.array,I=g.index.array,L=F.M.dims[0]/2;let A=0,K=0;
    for(let t=0;t<I.length;t+=3){const[a,b,c]=[I[t],I[t+1],I[t+2]],u=(U[a*2]+U[b*2]+U[c*2])/3,v=(U[a*2+1]+U[b*2+1]+U[c*2+1])/3;if(u>1.5)continue;
      const p=[0,1,2].map(k=>(P[a*3+k]+P[b*3+k]+P[c*3+k])/3);if(Math.abs(p[2])<L-.3)continue;
      const e1=[0,1,2].map(k=>P[b*3+k]-P[a*3+k]),e2=[0,1,2].map(k=>P[c*3+k]-P[a*3+k]),n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],nl=Math.hypot(...n)||1;
      if(Math.abs(n[2]/nl)<.5)continue;if(!F.M.lamps.some(l=>l[5]*p[2]>0&&Math.abs(p[0])>Math.min(Math.abs(l[0]),Math.abs(l[2]))-.02&&Math.abs(p[0])<Math.max(Math.abs(l[0]),Math.abs(l[2]))+.02&&p[1]>l[1]-.02&&p[1]<l[3]+.02))continue;
      const ar=nl/2;A+=ar;if(M[(Math.min(cv.height-1,Math.floor(v*cv.height))*cv.width+Math.min(cv.width-1,Math.floor(u*cv.width)))*4]>127)K+=ar;}
    rows[F.key]=A?+(K/A).toFixed(2):null;if(A&&K/A>(['audi80','primera','e46_roh'].includes(F.key)?.05:.6))bad.push(F.key);}
  return{ok:!bad.length,bad,paintedShare:rows};});

// A1: no door card vertex further out than the door's own skin at its z and y (5 mm), every model (the belt strip stood
// proud of the skin: a black bar along the outside of the front doors)
await check('cardsInsideDoorSkin',()=>{const T=__t,bad=[],rows={},c=.025,K=(a,b)=>Math.round(a/c)*8192+Math.round(b/c);
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const S=T.doorSplit(F.hi?F.hi.paint:F.paint,F.M),P=S.P;let worst=0,n=0;
    {const C=T.cabCards(S);for(const s of[1,-1]){const D=S.door[s],e=S.edgeAt[s],m=new Map();
      for(let t=0;t<e;t+=3){const a=D[t]*3,b=D[t+1]*3,d=D[t+2]*3,L=Math.max(Math.hypot(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]),Math.hypot(P[d]-P[a],P[d+1]-P[a+1],P[d+2]-P[a+2]),Math.hypot(P[d]-P[b],P[d+1]-P[b+1],P[d+2]-P[b+2])),N=Math.max(1,Math.ceil(L/.012));
        for(let i=0;i<=N;i++)for(let j=0;i+j<=N;j++){const f=k=>P[a+k]+(P[b+k]-P[a+k])*i/N+(P[d+k]-P[a+k])*j/N,q=K(f(2),f(1));m.set(q,Math.max(m.get(q)||0,Math.abs(f(0))));}}
      const A=C[s].attributes.position.array;for(let i=0;i<A.length;i+=3){let h=0;const z=A[i+2],y=A[i+1];for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)h=Math.max(h,m.get(K(z+u*c,y+v*c))||0);
        if(!h)continue;const o=Math.abs(A[i])-h;if(o>.005){n++;worst=Math.max(worst,o);}}}}
    rows[F.key]=[n,+(worst*100).toFixed(1)];if(n)bad.push(F.key);}
  return{ok:!bad.length,bad,outsideVerts_worstCm:rows};});

// A2: the cabin (and wheel and cards) in magenta, the body opaque (the far look), doors shut, from 12 views round the car: magenta
// blobs (a pixel whose 8 neighbours are magenta too; a line along a seam, a handle recess or a door gap is not one) per model, both
// sides (the E34's left lower panels face inwards and its left door skin sits 15 cm in: the cabin showed through)
await check('cabinHiddenByShell',()=>{const T=__t,TH=T.THREE,r=T.renderer,W=400,H=300,rt=new TH.WebGLRenderTarget(W,H),cam=new TH.PerspectiveCamera(50,W/H,.05,80),rows={},bad=[];
  const wc=new TH.Color(0x2a2b2d),mag=new TH.ShaderMaterial({side:2,uniforms:{wc:{value:new TH.Vector3(wc.r,wc.g,wc.b)}},vertexShader:'attribute vec3 color;varying vec3 vc;void main(){vc=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 wc;varying vec3 vc;void main(){gl_FragColor=length(vc-wc)<.0004?vec4(.3,.3,.3,1.):vec4(1.,0.,1.,1.);}'});
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const c=T.spawn(F.key),D=T.doorsFit(c);T.steps(2);c.g.updateMatrixWorld(true);const b=c.g.userData.body.children[0],B=D.box,[L,Wd,Hh]=F.M.dims,zs=Math.max(B.zB,B.zBt)+.4,f=Math.sin(c.h),g=Math.cos(c.h);
    const P=(a,h,l,abs)=>{const x=c.x+g*a+f*l,z=c.z-f*a+g*l;return new TH.Vector3(x,(abs?T.GY(x,z):c.g.position.y)+h,z);};
    const V=[[3,1.6,4],[-3,1.6,4],[3,1.6,-4],[-3,1.6,-4],[5.5,1,0],[-5.5,1,0],[0,Hh+.4,L/2+2.6],[0,Hh+.4,-L/2-2.6],[.6,Hh+1.2,L/2+1.2],[.01,Hh+4,0],[Wd/2+1.2,B.yb+.25,zs],[-Wd/2-1.2,B.yb+.25,zs]];
    const T2=[[0,.8,0],[0,.8,0],[0,.8,0],[0,.8,0],[0,.8,0],[0,.8,0],[0,Hh*.6,0],[0,Hh*.6,0],[0,B.yb,zs+.5],[0,0,0],[0,B.yb-.05,zs],[0,B.yb-.05,zs]];
    const parts=[D.cabin,D[1].card,D[-1].card,...(D.wheel?[D.wheel.m]:[])],ms=parts.map(m=>m.material),st=[D.on,b.layers.mask,D[1].d.layers.mask,D[-1].d.layers.mask],hid=[];
    D.on=false;b.layers.set(0);D[1].d.layers.set(0);D[-1].d.layers.set(0);parts.forEach(m=>m.material=mag);const vis=parts.slice(0,3).map(m=>m.visible);parts.slice(0,3).forEach(m=>m.visible=true);
    for(const q of T.world.cars)if(q!==c&&q.g.visible){q.g.visible=false;hid.push(q.g);}
    let blob=0;for(let v=0;v<V.length;v++){cam.position.copy(P(...V[v],true));cam.lookAt(P(...T2[v],true));cam.updateMatrixWorld();r.setRenderTarget(rt);r.render(T.scene,cam);const px=new Uint8Array(W*H*4);r.readRenderTargetPixels(rt,0,0,W,H,px);r.setRenderTarget(null);
      const M=i=>px[i]>200&&px[i+1]<70&&px[i+2]>200,b0=blob;for(let i=0;i<px.length;i+=4){if(!M(i))continue;let q=0;for(const d of[-4,4,-W*4-4,-W*4,-W*4+4,W*4-4,W*4,W*4+4]){const j=i+d;if(j>=0&&j<px.length&&M(j))q++;}if(q>=8)blob++;}
      if(blob-b0>5){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),im=x.createImageData(W,H);for(let y=0;y<H;y++)im.data.set(px.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);x.putImageData(im,0,0);window.__shots['cabinHidden_'+F.key+'_'+v]=cv.toDataURL('image/jpeg',.85);}}
    parts.forEach((m,i)=>m.material=ms[i]);parts.slice(0,3).forEach((m,i)=>m.visible=vis[i]);[D.on]=st;b.layers.mask=st[1];D[1].d.layers.mask=st[2];D[-1].d.layers.mask=st[3];for(const q of hid)q.visible=true;
    rows[F.key]=blob;if(blob>20)bad.push(F.key);T.drop(c);}
  rt.dispose();T.home();return{ok:!bad.length,bad,blobPx:rows};});

// A3: the side window of the driver's door, seen from the side near the car: the share of its outline (the door's window region, 6-7 cm
// in, 25 cm behind its slanted front edge: the mirror's sail) where the glass pass draws; the Sprinter's door region reaches past its
// window's rear edge (the pillar's trim takes the lower rear quarter of the outline), 70% there (A writes depth only, the cabin hidden); at least 90% on every model
if(SEE)await check('sideWindowIsGlass',()=>{const T=__t,TH=T.THREE,r=T.renderer,W=320,H=240,rt=new TH.WebGLRenderTarget(W,H),cam=new TH.PerspectiveCamera(50,W/H,.05,80),rows={},bad=[];
  const cc=new TH.Color(),ca=r.getClearAlpha();r.getClearColor(cc);
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const c=T.spawn(F.key),D=T.doorsFit(c);T.steps(2);const b=c.g.userData.body.children[0],B=D.box;
    const yb=B.yb+.07,yt=B.y1-.06,a=(B.zF-B.zT)/(B.y1-B.yb),p=(B.zBt-B.zB)/(B.y1-B.y0),fz=y=>B.zF-a*(y-B.yb)-.25,rz=y=>B.zB+p*(y-B.y0)+.06;
    c.g.updateMatrixWorld(true);const Q=[[B.wb,yb,fz(yb)],[B.wt,yt,fz(yt)],[B.wt,yt,rz(yt)],[B.wb,yb,rz(yb)]].map(q=>new TH.Vector3(...q).applyMatrix4(b.matrixWorld));
    const mid=new TH.Vector3((B.wb+B.wt)/2+1.6,(yb+yt)/2,(fz(yb)+rz(yb))/2).applyMatrix4(b.matrixWorld),tg=new TH.Vector3(0,(yb+yt)/2,(fz(yb)+rz(yb))/2).applyMatrix4(b.matrixWorld);
    cam.position.copy(mid);cam.lookAt(tg);cam.updateMatrixWorld();T.camera.position.copy(mid);T.doorStep(c,.016);
    if(!D.on){rows[F.key]='no glass';if(F.key!=='e34')bad.push(F.key);T.drop(c);continue;}
    const As=[],Bs=[];c.g.traverse(q=>{if(q.isMesh&&q.parent&&q.parent.isMesh&&q.geometry===q.parent.geometry)(q.renderOrder?Bs:As).push(q);});
    const cab=[D.cabin,D[1].card,D[-1].card],cv=cab.map(m=>m.visible);cab.forEach(m=>m.visible=false);const Am=As.map(q=>q.material);Am.forEach(m=>m.colorWrite=false);
    r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(c.g,cam);const px=new Uint8Array(W*H*4);r.readRenderTargetPixels(rt,0,0,W,H,px);r.setRenderTarget(null);
    Am.forEach(m=>m.colorWrite=true);cab.forEach((m,i)=>m.visible=cv[i]);
    const S=Q.map(v=>{const q=v.clone().project(cam);return[(q.x+1)/2*W,(q.y+1)/2*H];}),inq=(x,y)=>{let s=0;for(let i=0;i<4;i++){const[x1,y1]=S[i],[x2,y2]=S[(i+1)%4];const k=(x2-x1)*(y-y1)-(y2-y1)*(x-x1);if(k!==0){if(!s)s=Math.sign(k);else if(Math.sign(k)!==s)return false;}}return true;};
    let n=0,gl=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(inq(x+.5,y+.5)){n++;if(px[(y*W+x)*4+3]>8)gl++;}
    rows[F.key]=n?+(gl/n).toFixed(3):null;if(!n||gl/n<(F.key==='sprinter'?.7:.9))bad.push(F.key);
    {const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),im=x.createImageData(W,H);for(let y=0;y<H;y++)for(let i=0;i<W;i++){const s=((H-1-y)*W+i)*4,d=(y*W+i)*4,q=inq(i+.5,H-1-y+.5);im.data[d]=px[s+3]>8?0:q?255:60;im.data[d+1]=px[s+3]>8?200:q?60:60;im.data[d+2]=q?60:0;im.data[d+3]=255;}x.putImageData(im,0,0);window.__shots['sideWindow_'+F.key]=cv.toDataURL('image/jpeg',.85);}T.drop(c);}
  r.setClearColor(cc,ca);rt.dispose();T.home();return{ok:!bad.length,bad,glassShare:rows};});

// A4: the cut keeps the door's lower edge and the skin: no door vertex below it, no door triangle under the belt more than 10 cm inside
// the shell that does not face out or up (a model's inner trim hung off the open door and stood in the opening)
await check('doorRegionClean',()=>{const T=__t,bad=[],rows={};
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const S=T.doorSplit(F.hi?F.hi.paint:F.paint,F.M),P=S.P,B=S.box,Fd=S.field;let low=0,deep=0;
    for(const s of[1,-1]){const D=S.door[s];for(let t=0;t<S.edgeAt[s];t+=3){let cy=0,cx=0,cz=0;for(let k=0;k<3;k++){const v=D[t+k];if(P[v*3+1]<B.y0-.002)low++;cx+=Math.abs(P[v*3])/3;cy+=P[v*3+1]/3;cz+=P[v*3+2]/3;}
      const q=k=>D[t+k]*3,e=k=>[0,1,2].map(c=>P[q(k)+c]-P[q(0)+c]),[u,v]=[e(1),e(2)],nx=u[1]*v[2]-u[2]*v[1],nl=Math.hypot(nx,u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])||1;
      const ny=u[2]*v[0]-u[0]*v[2],h=Fd.hx(cz,cy,s);if(cy<B.yb&&h!==undefined&&cx<h-.1&&nx*s/nl<=.5&&ny/nl<=.5)deep++;}}
    rows[F.key]=[low,deep];if(low||deep)bad.push(F.key);}
  return{ok:!bad.length,bad,belowEdge_deepTris:rows};});

// A5: no visible switch to the plain body: at the switch-off (34 m) and switch-on (30 m) distances the near look and the plain body
// differ in under 1.5% of the car's pixels (same camera; a pair 0.6 m apart also moves every edge), and 12 frames from 40 m to 15 m (zoomed to keep the car's size) never change by 2% more from one to the next than
// the plain body does
if(SEE)await check('glassSwitchInvisible',()=>{const T=__t,bad=[],rows={},cam=T.camera,cv=document.createElement('canvas'),x2=cv.getContext('2d',{willReadFrequently:true}),f0=cam.fov;
  for(const k of['audi80','w210','primera']){const c=T.spawn(k),f=Math.sin(c.h+.8),g=Math.cos(c.h+.8),y0=T.GY(c.x,c.z);T.doorsFit(c);
    const at=d=>{cam.position.set(c.x+f*d,y0+1.6,c.z+g*d);cam.lookAt(c.x,y0+.8,c.z);cam.fov=8*30/d;cam.updateProjectionMatrix();cam.updateMatrixWorld();T.doorStep(c,.016);};
    const px=()=>{T.gfxRender();T.gfxRender();const e=T.renderer.domElement;cv.width=e.width>>1;cv.height=e.height>>1;x2.drawImage(e,0,0,cv.width,cv.height);return x2.getImageData(0,0,cv.width,cv.height).data;};
    const shot=()=>{const a=px();c.g.visible=false;const b=px();c.g.visible=true;const m=new Uint8Array(a.length/4);for(let i=0;i<m.length;i++)m[i]=Math.abs(a[i*4]-b[i*4])+Math.abs(a[i*4+1]-b[i*4+1])+Math.abs(a[i*4+2]-b[i*4+2])>30;return{a,m};};
    const diff=(p,q)=>{let n=0,d=0;for(let i=0;i<p.m.length;i++)if(p.m[i]||q.m[i]){n++;if(Math.abs(p.a[i*4]-q.a[i*4])+Math.abs(p.a[i*4+1]-q.a[i*4+1])+Math.abs(p.a[i*4+2]-q.a[i*4+2])>30)d++;}return n?100*d/n:0;};
    const D=T.D(c),b=c.g.userData.body.children[0],plain=()=>{const st=[D.on,b.layers.mask,D[1].d.layers.mask,D[-1].d.layers.mask,D.cabin.visible];D.on=false;b.layers.set(0);D[1].d.layers.set(0);D[-1].d.layers.set(0);D.cabin.visible=false;const s=shot();D.on=st[0];b.layers.mask=st[1];D[1].d.layers.mask=st[2];D[-1].d.layers.mask=st[3];D.cabin.visible=st[4];return s;};
    // (less the plain body's own change between the same frames: the view itself changes with the distance)
    // the switch itself: at the switch distances, the near look doorStep set against the plain body, same camera
    for(let d=20;d<=33.9;d+=.5)at(d);at(33.9);const off=D.on?diff(shot(),plain()):-1;at(29.9);const on=D.on?diff(shot(),plain()):-1;
    const fr=[],pl=[];for(let i=0;i<12;i++){at(40-i*25/11);fr.push(shot());pl.push(plain());}const ap=Math.max(...fr.slice(1).map((q,i)=>diff(fr[i],q)-diff(pl[i],pl[i+1])));
    rows[k]={at34:+off.toFixed(2),at30:+on.toFixed(2),approachMax:+ap.toFixed(2)};if(off<0||on<0||off>=1.5||on>=1.5||ap>=2)bad.push(k);T.drop(c);}
  cam.fov=f0;cam.updateProjectionMatrix();T.home();return{ok:!bad.length,bad,pct:rows};});

// A6: at night with the engine on, the dash glow lights the cabin faintly: the Sprinter's cabin alone from the front without lights
// (only the glow shows; raw linear output), pixels lit over 40/255 that are not the gauges' orange (the pale headliner glared in its
// windscreen) under 0.5% of the cabin's
await check('dashGlowFaint',async()=>{const T=__t,TH=T.THREE,P=T.player,r=T.renderer,W=320,H=240,rt=new TH.WebGLRenderTarget(W,H),cam=new TH.PerspectiveCamera(45,W/H,.05,80);
  const c=T.spawn('sprinter'),D=T.doorsFit(c);P.mode='car';P.car=c;T.CE.ph=null;T.tod=23;for(let i=0;i<90;i++)await new Promise(q=>requestAnimationFrame(q));T.steps(1);const b=c.g.userData.body.children[0],B=D.box;
  const bl=b.layers.mask;b.layers.set(30);const hid=[];b.traverse(q=>{if(q.isMesh&&q!==b&&q!==D.cabin&&!(D.wheel&&q===D.wheel.m)&&q.visible){q.visible=false;hid.push(q);}});D.cabin.visible=true;
  c.g.updateMatrixWorld(true);const p=new TH.Vector3(.4,B.yb+.3,B.zF+3.1).applyMatrix4(b.matrixWorld),t=new TH.Vector3(.4,B.yb+.15,Math.max(B.zB,B.zBt)+.4).applyMatrix4(b.matrixWorld);cam.position.copy(p);cam.lookAt(t);cam.updateMatrixWorld();
  const cc=new TH.Color(),ca=r.getClearAlpha();r.getClearColor(cc);r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(D.cabin,cam);const px=new Uint8Array(W*H*4);r.readRenderTargetPixels(rt,0,0,W,H,px);r.setRenderTarget(null);r.setClearColor(cc,ca);
  let n=0,hot=0;for(let i=0;i<px.length;i+=4){if(px[i+3]<8)continue;n++;if(px[i]*.3+px[i+1]*.59+px[i+2]*.11>40&&px[i+2]>.5*px[i])hot++;}
  {const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),im=x.createImageData(W,H);for(let y=0;y<H;y++)im.data.set(px.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);window.__shots['dashGlow_sprinter']=cv.toDataURL('image/jpeg',.85);}
  const dash=T.DOORS.cu.uDash.value;b.layers.mask=bl;for(const q of hid)q.visible=true;T.tod=13;P.car=window.MYCAR;T.home();T.drop(c);rt.dispose();
  return{ok:dash>.5&&n>0&&hot/n<.005,dash:+dash.toFixed(2),cabinPx:n,litPct:+(100*hot/Math.max(1,n)).toFixed(2)};});

// A7: the driver's numbers for every model (DOORS.geom), and the steering wheel: a mesh of its own inside the cabin that turns with the
// steering on the player's car only (-steer x DOORS.wheelTurn);
// the downloads whose wheel was found are listed; every wheel within the arms' reach of the seat
await check('driverNumbersAndWheel',()=>{const T=__t,P=T.player,bad=[],rows={};
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const c=T.spawn(F.key),D=T.doorsFit(c);T.steps(2);const G=T.DOORS.geom(c),fin=(...v)=>v.every(q=>typeof q==='number'&&isFinite(q));
    // reach: hands at ten to two, turned up to 1.1 rad, within 58 cm of the shoulders (seat.x +- .2, seat.y + .54, seat.z - .02)
    let far=0;if(G.wheel&&G.seat){const w=G.wheel,s2=G.seat;for(let a=-1.1;a<1.2;a+=.55)for(const[th,d]of[[Math.PI/6,.2],[5*Math.PI/6,-.2]]){const u=w.r*Math.cos(th+a),v=w.r*Math.sin(th+a);
      far=Math.max(far,Math.hypot(w.x+u-s2.x-d,w.y+v*Math.cos(w.tilt)-s2.y-.54,w.z+v*Math.sin(w.tilt)-s2.z+.02));}}
    const ok1=far<=.58+1e-6&&G.seat&&G.wheel&&fin(G.seat.x,G.seat.y,G.seat.z,G.floor,G.footZ,G.wheel.x,G.wheel.y,G.wheel.z,G.wheel.tilt,G.wheel.r)&&G.seat.y>G.floor+.02&&G.footZ>G.seat.z+.3&&G.wheel.z>G.seat.z+.1&&G.wheel.y>G.seat.y;
    let inCab=false;if(D.wheel)for(let q=D.wheel.m;q;q=q.parent)if(q===D.cabin)inCab=true;
    P.mode='car';P.car=c;T.CE.ph=null;c.steer=1;T.doorStep(c,.016);const wa=D.wa,rz=D.wheel&&D.wheel.m.rotation.z;P.car=window.MYCAR;T.doorStep(c,.016);const rest=D.wa;c.steer=0;
    const want=-T.DOORS.wheelTurn;
    rows[F.key]={reach:+far.toFixed(3),seat:G.seat&&[G.seat.x,G.seat.y,G.seat.z].map(v=>+v.toFixed(3)),floor:G.floor&&+G.floor.toFixed(3),footZ:G.footZ&&+G.footZ.toFixed(3),wheel:G.wheel&&[G.wheel.x,G.wheel.y,G.wheel.z,G.wheel.tilt,G.wheel.r].map(v=>+v.toFixed(3))};
    if(!(ok1&&inCab&&Math.abs(wa-want)<1e-6&&rz===wa&&rest===0))bad.push(F.key+(ok1?'':' nums')+(inCab?'':' mesh')+(Math.abs(wa-want)<1e-6?'':' wa'+wa));T.drop(c);}
  P.mode='foot';T.home();return{ok:!bad.length&&T.DOORS.wheelTurn===1.3,bad,rows};});

await check('frameCostMs',()=>{const T=__t,c=T.spawn('w210'),D=T.doorsFit(c);D[1].sw=true;D[1].w=5;const t0=performance.now();for(let i=0;i<1000;i++)T.updateTraffic(.016);const ms=(performance.now()-t0)/1000;
  D[1].sw=false;const t1=performance.now();for(let i=0;i<1000;i++)T.updateTraffic(.016);const base=(performance.now()-t1)/1000;T.drop(c);T.home();
  return{ok:true,msPerUpdateTrafficWithSwingingDoor:+ms.toFixed(4),without:+base.toFixed(4)};});

const shots=await p.evaluate(()=>window.__shots);
for(const k in shots)fs.writeFileSync(`${dir}${out}/${k}.jpg`,Buffer.from(shots[k].split(',')[1],'base64'));
await check('noPageErrors',e=>({ok:!e.length,errs:e.slice(0,3)}),errs);
await b.close();
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
