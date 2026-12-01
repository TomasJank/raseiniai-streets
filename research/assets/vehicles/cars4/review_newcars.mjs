// One review sheet per car: node review_newcars.mjs /abs/page.html /abs/outdir headers.json   (headers.json = {key: "text line"}, from review_heads.py; absolute paths)
// Close-up (the game's own switch, camera within 40 m) front 3/4, side, rear 3/4, above; distant version from 60 m through a long
// lens (the game's switch) and its geometry forced close; three palette colours; front wheel steered; night lamps, brake; next to e46_roh.
// Last row: a car of the model in traffic, walked into by E (its doors, cabin and seated driver): door open, seated, steering, after getting out.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');const {chromium}=require('playwright');
const [file,out,hj]=process.argv.slice(2),heads=JSON.parse(fs.readFileSync(hj,'utf8'));fs.mkdirSync(out,{recursive:true});
const o='function drawMini(){';let h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__s={get world(){return world},get player(){return player},get CARS4(){return CARS4},get CARS4_PALETTE(){return CARS4_PALETTE},set paused(v){mapOpen=v},set tod(v){tod=v},get makeCarMesh(){return makeCarMesh},syncCar,resetToRoad,worldGroup,renderer,scene,camera,lampsSet,get GY(){return GY},
  get newCar(){return newCar},get enterExit(){return enterExit},get ceAt(){return ceAt},get CE(){return CE},get walk(){return walk},get driveCar(){return driveCar},get updateTraffic(){return updateTraffic},get updatePeople(){return updatePeople},get personMesh(){return personMesh}};`;
const tmp=out+'/_review.html';fs.writeFileSync(tmp,h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:800,height:500}});p.on('pageerror',e=>console.log('page error',e.message));
await p.goto('file://'+tmp,{timeout:180000});
await p.waitForFunction(ks=>window.__s&&__s.world&&__s.world.cars.length&&ks.every(k=>__s.CARS4.models[k]&&__s.CARS4.models[k].hi),Object.keys(heads),{timeout:180000});await p.waitForTimeout(9000);
// place the car under review (and an E46 beside it) where the player's car is
const place=key=>p.evaluate(key=>{const T=__s,c=T.player.car;T.paused=true;T.resetToRoad();c.speed=0;T.syncCar(c);c.g.scale.setScalar(1e-4);
  for(const g of window.__mine||[])T.worldGroup.remove(g.g);if(window.__e46)T.worldGroup.remove(__e46.g);
  const mk=(k,off)=>{const F=T.CARS4.models[k],g=T.makeCarMesh(0x8a9099,F),s=Math.sin(c.h),co=Math.cos(c.h),q={g,x:c.x+co*off,z:c.z-s*off,h:c.h,speed:0,steer:0,wx:0,wz:0,spin:0};q.wx=q.x;q.wz=q.z;T.worldGroup.add(g);T.syncCar(q);return q;};
  window.__mine=[mk(key,0)];window.__e46=null;return T.CARS4.models[key].key;},key);
const shots=(key,list)=>p.evaluate(([key,list])=>{try{return shots0(key,list)}catch(e){return "ERR "+e.stack.slice(0,600)}function shots0(key,list){const T=__s,q=__mine[0],c=T.player.car,y=T.GY(q.x,q.z),s=Math.sin(q.h),k=Math.cos(q.h),F=T.CARS4.models[key],L=(F.M&&F.M.dims?F.M.dims[0]:F.len)||4.5;
  const P=(a,b,u)=>[q.x+s*a+k*b,y+u,q.z+k*a-s*b],cam=T.camera,fov=cam.fov,res=[],body=q.g.userData.body.children[0],Mat=body.material.constructor,mat0=body.material;
  for(const it of list){const [kind,col,from,to,opt]=it;body.material=new Mat({color:col==null?0xffffff:col});
    q.steer=opt&&opt.steer||0;T.syncCar(q);
    if(window.__e46){T.worldGroup.remove(__e46.g);__e46=null;}
    if(opt&&opt.e46){const G=T.CARS4.models.e46_roh,g=T.makeCarMesh(0x9b2420,G),off=-(L/2+2.4+.8);__e46={g,x:q.x+s*off,z:q.z+k*off,h:q.h,speed:0,steer:0,spin:0};__e46.wx=__e46.x;__e46.wz=__e46.z;T.worldGroup.add(g);T.syncCar(__e46);}
    body.geometry=kind==='near'?F.hi.paint:F.paint;body.userData.base=body.geometry;
    if(opt&&opt.night)T.lampsSet(q,1,!!opt.brake);
    const far=kind==='far'||opt&&opt.alone,hid=far?T.worldGroup.children.filter(o=>o!==q.g&&!(window.__e46&&o===__e46.g)&&o.visible):[];for(const o of hid)o.visible=false;
    cam.fov=opt&&opt.fov||36;cam.updateProjectionMatrix();cam.position.set(...P(...from));cam.lookAt(...P(...to));if(opt&&opt.up)cam.up.set(s,0,k);cam.updateMatrixWorld();
    const f=T.scene.fog;T.scene.fog=null;T.renderer.render(T.scene,cam);T.scene.fog=f;res.push(T.renderer.domElement.toDataURL('image/jpeg',.9));
    cam.up.set(0,1,0);for(const o of hid)o.visible=true;delete body.userData.base;body.material=mat0;}
  cam.fov=fov;cam.updateProjectionMatrix();return res;}},[key,list]).then(r=>{if(typeof r==="string")throw new Error(r);return r;});
// get in by E and out again in a car of the model (the review copies hidden), frames stepped by hand; shots in the car frame (lat to the driver's side, up, forward)
const inout=key=>p.evaluate(key=>{const T=__s,P=T.player,m=P.car,res=[],K=(t,c)=>dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true}));T.paused=true;
  const step=(n,f)=>{for(let i=0;i<n;i++){if(P.mode==='car')T.driveCar(P.car,.016);else T.walk(.016);T.updateTraffic(.016);T.updatePeople(.016);if(f&&f())return;}};
  for(const g of window.__mine||[])g.g.visible=false;T.enterExit();const x0=m.x,z0=m.z,h=m.h;m.x-=Math.sin(h)*30;m.z-=Math.cos(h)*30;T.syncCar(m);
  const c=T.newCar(x0,z0,h,0x8a9099,T.CARS4.models[key]),L=c.g.userData.car2.M.dims[0],H=c.g.userData.car2.M.dims[2];
  const shot=(from,to,fov=40)=>{const f=Math.sin(c.h),k=Math.cos(c.h),y=c.g.position.y,W=(a,b,l)=>[c.x+k*a+f*l,y+b,c.z-f*a+k*l],cam=T.camera,f0=cam.fov;
    cam.fov=fov;cam.updateProjectionMatrix();cam.position.set(...W(...from));cam.lookAt(...W(...to));cam.updateMatrixWorld();T.renderer.render(T.scene,cam);T.renderer.render(T.scene,cam);
    res.push(T.renderer.domElement.toDataURL('image/jpeg',.9));cam.fov=f0;cam.updateProjectionMatrix();};
  [P.x,P.z]=T.ceAt(c,2.6,2.8);P.h=c.h;step(2);K('keydown','KeyE');K('keyup','KeyE');
  const D=()=>c.g.userData.body.children[0].userData.doors;step(400,()=>T.CE.ph==='in'&&D()&&D()[T.CE.side].a>1);shot([3.2,1.6,1.8],[0,.9,0]);
  step(400,()=>P.mode==='car'&&!T.CE.ph);step(30);shot([2.6,1.9,L/2+1.6],[.35,1.1,.2]);
  K('keydown','KeyW');step(40);K('keydown','KeyA');step(30);shot([1.2,.9,L/2+3],[0,.4,L/2-.5]);K('keyup','KeyA');K('keyup','KeyW');
  c.speed=0;step(30);K('keydown','KeyE');K('keyup','KeyE');step(300,()=>P.mode==='foot'&&!T.CE.ph);[P.x,P.z]=T.ceAt(c,3.8,-.5);step(60);
  shot([3.4,1.5,L/2+2.6],[0,.6,.3]);
  const i=T.world.cars.indexOf(c);if(i>=0)T.world.cars.splice(i,1);T.worldGroup.remove(c.g);m.x=x0;m.z=z0;T.syncCar(m);P.mode='car';P.car=m;T.personMesh.visible=false;
  for(const g of window.__mine||[])g.g.visible=true;return res;},key);
for(const key of Object.keys(heads)){
  await p.evaluate(()=>{__s.tod=12;__s.paused=false;});await p.waitForTimeout(1500);await place(key);const L=await p.evaluate(k=>{const F=__s.CARS4.models[k];return(F.M&&F.M.dims?F.M.dims[0]:F.len)||4.5;},key);
  const day=await shots(key,[
    ['near',null,[4.2,3.3,1.5],[.1,0,.6]],['near',null,[0,6.5,1.1],[0,0,.65]],['near',null,[-4.2,3.3,1.5],[-.1,0,.6]],['near',null,[0,0,8.5],[0,0,0],{up:1}],
    ['far',null,[60*.7,60*.7,9],[0,0,.65],{fov:36*5.2/60}],['far',null,[-60*.7,60*.7,9],[0,0,.65],{fov:36*5.2/60}],['farclose',null,[4.2,3.3,1.5],[.1,0,.6]],['farclose',null,[0,6.5,1.1],[0,0,.65]],
    ['near',0x9b2420,[4.2,3.3,1.5],[.1,0,.6]],['near',0xe6e6e1,[4.2,3.3,1.5],[.1,0,.6]],['near',0x1e2d4f,[-4.2,3.3,1.5],[-.1,0,.6]],['near',null,[3.3,2.4,.7],[1.2,.6,.35],{steer:.6}],
    ['near',null,[-(L/2+1.6),24,3.0],[-(L/2+1.6),0,.7],{e46:1,fov:14,alone:1}]]);
  await p.evaluate(()=>{__s.tod=23;__s.paused=false;});await p.waitForTimeout(3000);await place(key);
  const night=await shots(key,[['near',null,[5.5,2.2,1.3],[0,0,.6],{night:1}],['near',null,[-5.5,2.2,1.3],[0,0,.6],{night:1}],['near',null,[-5.5,2.2,1.3],[0,0,.6],{night:1,brake:1}]]);
  await p.evaluate(()=>{__s.tod=12;__s.paused=false;});await p.waitForTimeout(3000);const io=await inout(key);
  const labels=['close-up front 3/4','close-up side','close-up rear 3/4','close-up above','distant version, 60 m long lens','distant version, 60 m, rear','distant body forced close (wheels: close-up)','distant body forced close, side',
    'paint #9b2420','paint #e6e6e1','paint #1e2d4f (rear)','front wheels steered .6','behind it: e46_roh (4.47 m long, 1.40 m tall)','night, lamps on','night, rear','night, brake on',
    'got in by E: driver\'s door open','seated at the wheel (head, hands)','driving, wheel turned (hands)','after getting out (glass, shell)'];
  const order=[0,1,2,3, 4,5,6,7, 8,9,10,11, 13,14,15,12, 16,17,18,19];
  const sheet=await p.evaluate(async([head,rows,labels,order])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s;}),W=480,H=300,c=document.createElement('canvas');
    c.width=W*4;c.height=H*5+34;const x=c.getContext('2d');x.fillStyle='#222';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.font='18px sans-serif';x.fillText(head,8,23);
    const I=await Promise.all(rows.map(ld));order.forEach((j,i)=>{const X=(i%4)*W,Y=34+Math.floor(i/4)*H;x.drawImage(I[j],X,Y,W,H);x.fillStyle='rgba(0,0,0,.65)';x.fillRect(X,Y,W,22);x.fillStyle='#fff';x.font='15px sans-serif';x.fillText((i+1)+'. '+labels[j],X+6,Y+16);});
    return c.toDataURL('image/jpeg',.9);},[heads[key],[...day,...night,...io],labels,order]);
  fs.writeFileSync(out+'/review_'+key+'.jpg',Buffer.from(sheet.split(',')[1],'base64'));console.log('sheet',key);}
fs.unlinkSync(tmp);await b.close();
