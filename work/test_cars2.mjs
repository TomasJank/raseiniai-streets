// GLB fleet checks: node test_cars2.mjs page.html [shotdir]   (page = build.sh + add_cars2.py)
// The fleet models decode, a traffic car is at most 3 meshes, wheels spin and steer, brake lights, dent/smoke/tip still act on
// the body. Checks that read internals cars4 replaced are gone: test_cars4 covers them.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,shotArg]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,out=shotArg||dir+'shots_cars2/';fs.mkdirSync(out,{recursive:true});
const o='function drawMini(){';
let h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={enterExit,camera,get GY(){return GY},get heat(){return heat},set heat(v){heat=v},set paused(v){mapOpen=v},set sinkS(v){sinkS=v},get world(){return world},get player(){return player},get CARS2(){return CARS2},get PARKED(){return PARKED},get LOT_GEOS(){return LOT_GEOS},get smoke(){return smoke},
get cops(){return cops},get drv(){return drv},get ENV(){return ENV},KEY,driveCar,syncCar,resetToRoad,makeCarMesh,makeCop,get dent(){return dent},get fixCar(){return fixCar},breakLamps,kick,fumes,inWater,worldGroup,renderer,scene,camera,get GY(){return GY},
step(n,dt=.033,each){for(let i=0;i<n&&player.car;i++){driveCar(player.car,dt);if(each)each(i);}},
render(){renderer.render(scene,camera);},
shot(from,to){camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();const f=scene.fog;scene.fog=null;renderer.render(scene,camera);scene.fog=f;return renderer.domElement.toDataURL('image/png');}};`;
fs.writeFileSync(dir+'_cars2.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:560}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_cars2.html');
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:120000});await p.waitForTimeout(1500);
// the page's own frame loop would keep driving the player's car between checks (into the river, once); hold it
await p.evaluate(()=>{__t.paused=true;});
const fails=[];
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};

await check('assetsDecode',()=>{const C=__t.CARS2,M=C.models,k=Object.keys(M);
  return{ok:C.on&&k.length>=10&&k.every(q=>M[q].paint.index.count>0&&M[q].wheel.index.count>0),models:k.length,
    tris:Object.fromEntries(k.map(q=>[q,(M[q].paint.index.count+M[q].trim.index.count+M[q].lamps.index.count+4*M[q].wheel.index.count)/3]))};});

await check('drawCallsPerCar',()=>{const T=__t,c=T.world.cars.find(q=>q.ai),meshes=[];c.g.traverse(o=>{if(o.isMesh)meshes.push(o.name||o.geometry.type);});
  return{ok:meshes.length<=3,meshes:meshes.length};});

await check('wheelsSpinAndSteer',()=>{const T=__t,c=T.player.car;T.resetToRoad();c.speed=0;c.steer=0;T.syncCar(c);const W=c.g.userData.wheels,x0=W.map(w=>w.rotation.x);
  c.x+=Math.sin(c.h);c.z+=Math.cos(c.h);T.syncCar(c);const d=W.map((w,i)=>+(w.rotation.x-x0[i]).toFixed(3));
  const y0=W.map(w=>w.rotation.y);c.steer=1;T.syncCar(c);const st=W.map((w,i)=>+(w.rotation.y-y0[i]).toFixed(3));c.steer=0;T.syncCar(c);
  const front=W.map(w=>w.position.z>0),left=W.map(w=>w.position.x<0);
  return{ok:d.every((v,i)=>Math.abs(Math.abs(v)-1/.3)<.01&&Math.sign(v)===(left[i]?-1:1))&&st.every((v,i)=>front[i]?Math.abs(v-.28)<1e-3:v===0)&&front.filter(Boolean).length===2&&left.filter(Boolean).length===2,
    spinPerMetre:d,steer:st};});

await check('stealGlbCar',()=>{const T=__t,c=T.world.cars.find(q=>q.ai&&q.g.userData.car2);T.player.car.speed=0;T.enterExit();T.player.x=c.x+1.2;T.player.z=c.z+1.2;T.heat=0;T.enterExit();T.heat=0;return{ok:T.player.car===c&&T.player.mode==='car',key:c.g.userData.car2.key};});
await check('brakeLights',()=>{const T=__t,c=T.player.car;T.resetToRoad();c.speed=14;c.hp=1;for(const k in T.KEY)T.KEY[k]=false;T.step(10,.033,()=>{c.speed=14;});
  const m=c.lamps.tm,idle=m.color.r;
  T.KEY.KeyS=true;T.step(4);const on=m.color.r;T.KEY.KeyS=false;T.step(3);const off=m.color.r;
  return{ok:c.g.userData.body.children[3].material===m&&on>1.5&&idle<1&&off<1,tail:[idle,on,off].map(x=>+x.toFixed(2))};});

await check('dentAndRepair',()=>{const T=__t,c=T.world.cars.find(q=>q.ai),m=c.g.userData.body.children[0],g0=m.geometry;
  T.dent(c,Math.sin(c.h),Math.cos(c.h),.18);const a=m.geometry.attributes.position.array,b=g0.attributes.position.array;let moved=0;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-4)moved++;
  const own=m.geometry!==g0;T.fixCar(c);return{ok:own&&moved>0&&m.geometry===g0,movedCoords:moved};});

await check('smokeWhenHurt',()=>{const T=__t,c=T.player.car;c.hp=.3;for(let i=0;i<10;i++)T.fumes(.2);const n=T.smoke.filter(s=>s.visible).length;c.hp=1;return{ok:n>0,visibleSmoke:n};});

await check('tipsOver',()=>{const T=__t,c=T.player.car;T.resetToRoad();c.speed=0;c.ride=null;T.syncCar(c);T.kick(c,2,0,9);let mx=0;T.step(60,.033,()=>{mx=Math.max(mx,Math.abs(c.g.rotation.z));});
  T.resetToRoad();c.ride=null;T.syncCar(c);T.sinkS=null;return{ok:mx>.6,maxRollRad:+mx.toFixed(2)};});

// close-ups of every fleet model with the car close-up camera from playtest.mjs
const shots=await p.evaluate(()=>{const T=__t,r={};T.resetToRoad();const c=T.player.car;c.speed=0;c.ride=null;T.syncCar(c);c.g.visible=false;
  const s=Math.sin(c.h),k=Math.cos(c.h),rx=k,rz=-s,y=T.GY(c.x,c.z),P=(a,b,u)=>[c.x+s*a+rx*b,y+u,c.z+k*a+rz*b];
  for(const key in T.CARS2.models){const g=T.makeCarMesh(0x8f1f22,T.CARS2.models[key]);g.position.copy(c.g.position);g.rotation.copy(c.g.rotation);T.worldGroup.add(g);
    r[key]=T.shot(P(4.3,3.6,.95),P(.1,0,.62));r[key+'_side']=T.shot(P(.1,-5.8,.9),P(.1,0,.65));r[key+'_rear']=T.shot(P(-4.6,3,1.2),P(-.4,0,.7));T.worldGroup.remove(g);}
  c.g.visible=true;return r;});
for(const k in shots)fs.writeFileSync(out+k+'.png',Buffer.from(shots[k].split(',')[1],'base64'));
console.log('shots',Object.keys(shots).length,'in',out);
console.log('errors',JSON.stringify(errs.slice(0,6)));if(errs.length)fails.push('page errors');
await b.close();
if(fails.length){console.log('FAIL\n  '+fails.join('\n  '));process.exit(1);}
console.log('PASS');
