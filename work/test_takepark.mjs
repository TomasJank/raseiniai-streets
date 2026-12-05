// takepark: node test_takepark.mjs page.html   (Metal; exits 1 on a failed check; writes _takepark.html and takepark_*.png beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const dir=new URL('.',import.meta.url).pathname,o='function drawMini(){';
const h=fs.readFileSync(process.argv[2],'utf8');if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_takepark.html',h.replace(o,'window.__e=s=>eval(s);'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+dir+'_takepark.html',{timeout:300000});
await p.waitForFunction(()=>window.__e&&__e('typeof CARS4!=="undefined"&&CARS4.hi&&PARKED.cars.length>0'),null,{timeout:300000,polling:500});await p.waitForTimeout(1500);
let fails=0;const check=(name,ok,info)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));if(!ok)fails++;};
const E=s=>p.evaluate(s=>__e(s),s);
// a parked car with no real car within 12 m; the player stands 2.5 m to its side, on foot
const pick=await E(`(()=>{tod=13;if(player.mode==='car')enterExit();
  const o=PARKED.cars.find(q=>!world.cars.some(c=>Math.hypot(c.x-q.x,c.z-q.z)<12)&&!world.inBuilding(q.x+Math.cos(q.h)*2.5,q.z-Math.sin(q.h)*2.5));
  player.x=o.x+Math.cos(o.h)*2.5;player.z=o.z-Math.sin(o.h)*2.5;player.h=o.h;window.__o=o;
  return{x:o.x,z:o.z,h:o.h,c:o.c,key:LOT_GEOS[o.k].cars4,parked:PARKED.cars.length,cars:world.cars.length,mode:player.mode};})()`);
await p.waitForTimeout(800);await p.screenshot({path:dir+'takepark_before.png'});
// (carentry walks him round and in: about 2.2 s since phase 2)
await p.keyboard.press('KeyE');await p.waitForFunction(()=>__e("player.mode==='car'&&!CE.ph"),null,{timeout:6000,polling:100}).catch(()=>{});await p.screenshot({path:dir+'takepark_after.png'});
const got=await E(`(()=>{const c=player.car,F=c&&c.g.userData.car2;return{mode:player.mode,parked:PARKED.cars.length,cars:world.cars.length,gone:!PARKED.cars.includes(__o),
  dx:c?Math.hypot(c.x-__o.x,c.z-__o.z):null,dh:c?Math.abs(c.h-__o.h):null,key:F&&F.key,near:parkedNear(__o.x,__o.z).includes(__o),
  col:c?(m=>m.userData.cars4c!=null?m.userData.cars4c:null)(c.g.userData.body.children[0].material):null,same:c&&F?(m=>F.mask?!!m.userData.paint&&m.userData.paint.getHex()===cars4Own(F,__o.c):m.map===F.tex)(c.g.userData.body.children[0].material):null};})()`);
check('E by a parked car puts the player in a car of that model and colour in its place',got.mode==='car'&&got.dx<1&&got.dh<.05&&got.key===pick.key&&got.same===true,{pick,got});
check('the parked one is gone from the list and from collision',got.gone&&!got.near&&got.parked===pick.parked-1&&got.cars===pick.cars+1,{parked:[pick.parked,got.parked],cars:[pick.cars,got.cars]});
const box=await E(`(()=>{const hit=(x,z)=>{const r=collideCar(x,z,1.05,{speed:0});return Math.hypot(r.x-x,r.z-z)>.02&&Array.isArray(r.hit&&r.hit.prop);};
  const q=PARKED.cars.find(q=>Math.hypot(q.x-__o.x,q.z-__o.z)>30);return{taken:hit(__o.x,__o.z),other:hit(q.x,q.z)};})()`);
check('its wall box is gone, another parked car keeps its own',!box.taken&&box.other,box);
// forwards, or backwards out of a bay that faces a tree or a wall
const drive=async k=>{await p.keyboard.down(k);await p.waitForTimeout(2500);await p.keyboard.up(k);return E(`(()=>{const c=player.car;return{moved:Math.hypot(c.x-__o.x,c.z-__o.z),speed:c.speed};})()`);};
// 2 m is clear of the old box; this bay has a tree in front and a row of cars behind
let mv=await drive('KeyW');if(mv.moved<2)mv=await drive('KeyS');
check('the taken car drives',mv.moved>2,mv);
// on foot with nothing near: E does nothing and no parked car is lost
const none=await E(`(()=>{player.car.speed=0;enterExit();const n=PARKED.cars.length,w=world.cars.length;
  let x=player.x,z=player.z;for(let k=0;k<400;k++){x+=7;if(!world.inBuilding(x,z)&&!world.cars.some(c=>Math.hypot(c.x-x,c.z-z)<8)&&!parkedNear(x,z).some(q=>Math.hypot(q.x-x,q.z-z)<8))break;}
  player.x=x;player.z=z;enterExit();return{mode:player.mode,same:PARKED.cars.length===n&&world.cars.length===w};})()`);
check('E away from any car changes nothing',none.mode==='foot'&&none.same,none);
// every 9th parked car (about 120, 1.5 min), each alone: E from 2.5 m to its side (or 3.4 m off its front or back, where it is the
// parked car E takes), then W 3 s and S 3 s on stepped frames; it must get 3 m one way or the other. Everything is put back after
// (the parked list, the real cars, the walls round it). On v93-cars a taken yard car kept its 4.3 m box and could not move.
const sweep=await E(`(()=>{window.requestAnimationFrame=()=>0;const P=player,gr=gfxRender;gfxRender=()=>{};let vt=performance.now();
  const step=(n,keys,stop)=>{for(const k in KEY)KEY[k]=false;for(const k of keys)KEY[k]=true;for(let i=0;i<n;i++){vt+=1000/60;frame(vt);if(stop&&stop())break;}for(const k in KEY)KEY[k]=false;};
  const foot=()=>{CE.ph=null;CE.c=null;CE.coast=null;if(P.mode==='car'){P.car.speed=0;P.mode='foot';P.car=null;personMesh.visible=true;}};
  foot();const L=PARKED.cars.filter((o,i)=>i%9===0),bad=[];let n=0;
  for(const o of L){const keys=[];for(let i=Math.floor(o.x/8)-1;i<=Math.floor(o.x/8)+1;i++)for(let j=Math.floor(o.z/8)-1;j<=Math.floor(o.z/8)+1;j++)keys.push(i+','+j);
    const saved=keys.map(k=>[k,(walls.get(k)||[]).slice()]),PC=PARKED.cars.slice(),WC=world.cars.slice(),fx=Math.sin(o.h),fz=Math.cos(o.h);
    const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[o.x+fz*2.5*a+fx*3.4*b,o.z-fx*2.5*a+fz*3.4*b]).find(([x,z])=>!world.inBuilding(x,z)&&!collideCar0(x,z,.42,null).hit&&
      !parkedNear(x,z).some(q=>q!==o&&Math.hypot(q.x-x,q.z-z)<Math.hypot(o.x-x,o.z-z))&&!world.cars.some(c=>Math.hypot(c.x-x,c.z-z)<4.2));
    if(!at)continue;P.x=at[0];P.z=at[1];P.h=Math.atan2(o.x-P.x,o.z-P.z);P.speed=0;step(5,[]);press('KeyE');step(600,[],()=>P.mode==='car'&&!CE.ph);
    const c=P.mode==='car'&&Math.hypot(P.car.x-o.x,P.car.z-o.z)<1?P.car:null;
    if(c){n++;const x0=c.x,z0=c.z,al=()=>(c.x-x0)*fx+(c.z-z0)*fz;let fw=0,bw=0;
      step(180,['KeyW'],()=>{fw=Math.max(fw,al());});const a1=al();step(180,['KeyS'],()=>{bw=Math.max(bw,a1-al());});
      if(fw<3&&bw<3)bad.push([Math.round(o.x),Math.round(o.z),+fw.toFixed(2),+bw.toFixed(2)]);}
    foot();for(const q of world.cars.slice())if(!WC.includes(q)){worldGroup.remove(q.g);world.cars.splice(world.cars.indexOf(q),1);}
    PARKED.cars.length=0;PARKED.cars.push(...PC);for(const [k,l] of saved)walls.set(k,l);}
  gfxRender=gr;return{tried:L.length,driven:n,stuck:bad.length,first:bad.slice(0,6)};})()`);
check('every taken parked car drives 3 m forwards or backwards',sweep.stuck===0&&sweep.driven>=sweep.tried*.8,sweep);
check('no page errors',!errs.length,errs.slice(0,3));
await b.close();process.exit(fails?1:0);
