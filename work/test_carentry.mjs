// carentry checks: node test_carentry.mjs page.html [shotsDir]   (Metal; writes _carentry.html beside itself, frames into carentry/shots)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out='carentry/shots']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;fs.mkdirSync(dir+out,{recursive:true});
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get fight(){return fight},get CHAR(){return CHAR},THREE,GY,get CARS4(){return CARS4},get doorsFit(){return doorsFit},newCar,syncCar,worldGroup,get MH(){return MH},get CE(){return CE},get drv(){return drv},
get KEY(){return KEY},get PLAYER_LOOK(){return PLAYER_LOOK},get DOORS(){return typeof DOORS!=='undefined'?DOORS:null},set tod(v){tod=v},PLAYER_I,updatePeople,get pedMesh(){return pedMesh},enterExit,resetToRoad,renderer,scene,camera,susOf,ceAt,ceLoc,walk,
// the figure in the car's frame and whether it is inside the body's footprint (the car's own box, 5 cm in)
fig(c){const f=(CE.ph==='in'||CE.ph==='out')&&CE.fig||player,[a,b]=ceLoc(c,f.x,f.z),M=c.g.userData.car2.M;return[a,b,Math.abs(a)<M.dims[1]/2-.05&&Math.abs(b)<M.dims[0]/2-.05];},
steps(n,dt=.016,each){for(let i=0;i<n;i++){if(player.mode==='car')driveCar(player.car,dt);else walk(dt);updateTraffic(dt);updatePeople(dt);if(each&&each(i))return i+1;}return n;},
hideAll(){for(const q of peds){q.mode='hide';q.lead=null;}},
key(type,code){dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));},
tap(code){this.key('keydown',code);this.key('keyup',code);},
clip(){const st=CHAR.list[PLAYER_I];return st&&st.o.visible?st.clip:null;},
upAll(){for(const k of['KeyW','KeyA','KeyS','KeyD','KeyE','ShiftLeft','Space'])this.key('keyup',k);},
// back in the start car, stopped on a road, the player's state clean
home(){this.upAll();CE.ph=null;CE.coast=null;fight.pDown=fight.pStag=0;player.hp=5;
  if(player.mode!=='car'){player.mode='car';player.car=window.MYCAR;personMesh.visible=false;}
  const c=player.car;c.speed=0;resetToRoad();c.speed=0;this.steps(2);return c;},
// on foot at lat/lon (m) from the car's centre, facing the car's way
foot(lat,lon){const c=this.home();c.speed=0;enterExit();const[x,z]=ceAt(c,lat,lon);player.x=x;player.z=z;player.h=c.h;this.steps(2);return c;},
shot(name,from,to){camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();renderer.render(scene,camera);window.__shots[name]=renderer.domElement.toDataURL('image/jpeg',.85);},
// the player's posed body vertices in car c's frame with their dominant bone
skin(c){const st=CHAR.list[PLAYER_I],e=MH.on&&MH.on[PLAYER_I],o=e&&e.st===st?e.o:st.o,b=c.g.userData.body.children[0];b.updateMatrixWorld(true);
  const I=new THREE.Matrix4().copy(b.matrixWorld).invert(),out=[],v=new THREE.Vector3();o.updateMatrixWorld(true);
  const b0=o===st.o?o.getObjectByProperty('isSkinnedMesh',true):null;o.traverse(m=>{if(!m.isSkinnedMesh||!m.visible&&!b0||b0&&m!==b0)return;const p=m.geometry.attributes.position,si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,B=m.skeleton.bones;
    for(let i=0;i<p.count;i++){m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).applyMatrix4(I);let k=0;for(let j=1;j<4;j++)if(sw.getComponent(i,j)>sw.getComponent(i,k))k=j;out.push([v.x,v.y,v.z,B[si.getComponent(i,k)].name.toLowerCase()]);}});return out;},
loc(c,o){const b=c.g.userData.body.children[0];return o.getWorldPosition(new THREE.Vector3()).applyMatrix4(new THREE.Matrix4().copy(b.matrixWorld).invert());},
// a cut car of model F parked where the start car was (the start car 25 m back), the player at its wheel
seatIn(F){const c=this.home(),x=c.x,z=c.z,h=c.h;c.x-=Math.sin(h)*25;c.z-=Math.cos(h)*25;syncCar(c);const n=newCar(x,z,h,0x8d9196,F);n.speed=0;doorsFit(n);player.car=n;this.steps(4);return n;},
drop(n){player.car=window.MYCAR;if(player.mode!=='car')player.mode='car';const i=world.cars.indexOf(n);if(i>=0)world.cars.splice(i,1);worldGroup.remove(n.g);},
side(c,k=1){const f=Math.sin(c.h),g=Math.cos(c.h),y=GY(c.x,c.z);return[[c.x+g*7*k-f*2,y+2.2,c.z-f*7*k-g*2],[c.x+g*.8*k,y+.9,c.z-f*.8*k]];}};
window.__shots={};`;
fs.writeFileSync(dir+'_carentry.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:960,height:560}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_carentry.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.CHAR.ready&&__t.MH.ready&&document.querySelector('#loader').hidden,null,{timeout:300000,polling:500});
await p.waitForTimeout(1500);
// the page keeps running between checks; the map open pauses its frames so only the checks' own steps move anything
await p.evaluate(()=>{window.MYCAR=__t.player.car;__t.tod=13;__t.hideAll();});
await p.keyboard.press('KeyM');await p.waitForTimeout(300);
const fails=[];
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};

await check('clips',()=>{const C=__t.CHAR.clips;return{ok:!!(C.sit_in&&C.sit_out&&C.death&&C.getup),sit_in:C.sit_in.duration,sit_out:C.sit_out.duration,death:C.death.duration};});

// E 3.8 m off the front wing: walk to the door (shut on the way, the figure never in the body), reach, pull it open, step in, sit facing out,
// swing the legs in; the camera's anchor glides from the door point on (no step over 6 cm or 4 degrees in a 16 ms frame, none at the switch)
await check('walkUpSitSlide',()=>{const T=__t,P=T.player,c=T.foot(2.6,2.8),seen=[],clips=new Set();let t=0,inT=null,sh=0,inside=0,jump=0,turn=0,px=P.x,pz=P.z,ph=P.h;
  T.tap('KeyE');
  const n=T.steps(400,.016,i=>{t+=.016;const ph_=T.CE.ph;if(seen[seen.length-1]!==ph_)seen.push(ph_);if(ph_==='in'&&inT==null)inT=t;
    const k=T.clip();if(k)clips.add(k);if(ph_==='walk'&&T.fig(c)[2])inside++;
    const cx=P.mode==='car'?c.x:P.x,cz=P.mode==='car'?c.z:P.z,chh=P.mode==='car'?c.h:P.h;if(ph_!=='walk'&&inT!=null){jump=Math.max(jump,Math.hypot(cx-px,cz-pz));turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(chh-ph),Math.cos(chh-ph))));}px=cx;pz=cz;ph=chh;
    if(ph_==='walk'&&i%12===0||ph_==='in'&&i%5===0)T.shot('enter_'+String(sh++).padStart(2,'0'),...T.side(c));return P.mode==='car';});
  const ok=P.mode==='car'&&P.car===c&&seen.filter(Boolean).join()==='walk,in'&&inT>.4&&inT<1.5&&t-inT>1.9&&t-inT<2.4&&clips.has('sit_in')&&!inside&&jump<.06&&turn<.07;
  return{ok,seen,walk:+(inT||0).toFixed(2),seq:+(t-inT).toFixed(2),total:+t.toFixed(2),inside,camStep:+jump.toFixed(3),camTurn:+turn.toFixed(3),clips:[...clips]};});

await check('exitSlidesOut',()=>{const T=__t,P=T.player,c=P.car,clips=new Set();c.speed=0;let sh=0,t=0,inside=0;T.tap('KeyE');
  const mid=P.mode;
  T.steps(150,.016,i=>{t+=.016;const k=T.clip();if(k)clips.add(k);if(i%5===0&&i<100)T.shot('exit_'+String(sh++).padStart(2,'0'),...T.side(c));return!T.CE.ph;});
  const lat=T.ceLoc(c,P.x,P.z)[0];
  return{ok:mid==='foot'&&Math.abs(lat)>1.3&&!T.CE.ph&&clips.has('sit_out')&&t>1.4&&t<2,lat:+lat.toFixed(2),t:+t.toFixed(2),clips:[...clips]};});

// seated, the feet come off the road (thighs and shins tucked into the footwell) and are back down once he stands
await check('legsTuckedWhileSeated',()=>{const T=__t,P=T.player,c=T.foot(2.6,.3),e=T.MH.on&&T.MH.on[T.PLAYER_I];if(!e)return{ok:false,err:'no MakeHuman body'};
  const fy=()=>{const e=T.MH.on[T.PLAYER_I];if(!e)return NaN;return Math.min(e.bone.foot_l.getWorldPosition(new T.THREE.Vector3()).y,e.bone.foot_r.getWorldPosition(new T.THREE.Vector3()).y)-e.o.position.y;};
  let tucked=1e9,exitTucked=1e9;T.tap('KeyE');T.steps(400,.016,i=>{if(T.CE.ph==='in'&&T.CE.fig&&T.CE.fig.tuck>.99)tucked=Math.min(tucked,fy()||1e9);return P.mode==='car';});
  T.tap('KeyE');let end=null;T.steps(200,.016,i=>{if(T.CE.ph==='out'&&T.CE.fig&&T.CE.fig.tuck>.99)exitTucked=Math.min(exitTucked,fy()||1e9);if(!T.CE.ph){T.steps(30);end=fy();return true;}});
  return{ok:tucked>.3&&exitTucked>.3&&end<.15,tucked:+tucked.toFixed(3),exitTucked:+exitTucked.toFixed(3),end:+(end||0).toFixed(3)};});

// on the car's right: the passenger door, then across to the wheel; never through the body
await check('passengerSideEntry',()=>{const T=__t,P=T.player,c=T.foot(-2.6,.3);let side=null,inside=0,last=null,t=0;T.tap('KeyE');
  T.steps(400,.016,()=>{t+=.016;if(T.CE.ph==='in'){side=T.CE.side;last=T.fig(c);}if(T.CE.ph==='walk'&&T.fig(c)[2])inside++;return P.mode==='car';});
  return{ok:P.mode==='car'&&P.car===c&&side===-1&&!inside&&last&&last[0]>.3&&t<3.6,side,inside,seatLat:last&&+last[0].toFixed(2),t:+t.toFixed(2)};});

// in front of the bonnet: round the front corner to the driver's door
await check('walkRoundTheFront',()=>{const T=__t,P=T.player,c=T.foot(.2,3.4);let inside=0,wp=0,t=0;T.tap('KeyE');wp=T.CE.path&&T.CE.path.length;
  T.steps(500,.016,()=>{t+=.016;if(T.CE.ph==='walk'&&T.fig(c)[2])inside++;return P.mode==='car';});
  return{ok:P.mode==='car'&&wp>=2&&!inside,waypoints:wp,inside,t:+t.toFixed(2)};});

// standing at the door: E to driving in about two seconds
await check('fromTheDoor',()=>{const T=__t,P=T.player,c=T.foot(1.4,-.75);let t=0;T.tap('KeyE');const ph=T.CE.ph;T.steps(200,.016,()=>{t+=.016;return P.mode==='car';});
  return{ok:ph==='in'&&P.mode==='car'&&t>1.8&&t<2.3,t:+t.toFixed(2)};});

await check('moveKeyCancels',()=>{const T=__t,P=T.player;T.foot(2.6,2.8);T.tap('KeyE');T.steps(10);const was=T.CE.ph;
  T.key('keydown','KeyA');T.steps(20);T.key('keyup','KeyA');T.steps(5);return{ok:was==='walk'&&!T.CE.ph&&P.mode==='foot',was};});

// boxed in: after .8 s with no progress he goes through the door sequence from where he stands
await check('blockedStillOpensTheDoor',()=>{const T=__t,P=T.player,c=T.foot(2.6,2.8),B=T.world.box,b0={...B};
  Object.assign(B,{minX:P.x,maxX:P.x,minZ:P.z,maxZ:P.z});let t=0;
  let seen=null;try{T.tap('KeyE');T.steps(300,.016,()=>{t+=.016;if(T.CE.ph==='in')seen='in';return P.mode==='car';});}finally{Object.assign(B,b0);}
  return{ok:P.mode==='car'&&P.car===c&&seen==='in'&&t>2.6&&t<3.4,t:+t.toFixed(2)};});

await check('directCallStaysInstant',()=>{const T=__t,P=T.player,c=T.foot(1.6,0);T.enterExit();const a=P.mode;c.speed=0;T.enterExit();return{ok:a==='car'&&P.mode==='foot'&&!T.CE.ph};});

await check('holdEBrakesThenExits',()=>{const T=__t,P=T.player,c=T.home();c.speed=8;const x0=c.x,z0=c.z;T.key('keydown','KeyE');let t=0,toast='';
  T.steps(300,.016,()=>{t+=.016;return P.mode==='foot';});T.key('keyup','KeyE');toast=document.querySelector('#toast').textContent;
  return{ok:P.mode==='foot'&&c.speed===0&&T.CE.ph==='out'&&!/Slow down/.test(toast),t:+t.toFixed(2),dist:+Math.hypot(c.x-x0,c.z-z0).toFixed(1)};});

await check('tapLatchesStop',()=>{const T=__t,P=T.player,c=T.home();c.speed=8;T.tap('KeyE');let t=0;T.steps(300,.016,()=>{t+=.016;return P.mode==='foot';});
  return{ok:P.mode==='foot'&&c.speed===0,t:+t.toFixed(2)};});

await check('throttleCancelsLatch',()=>{const T=__t,P=T.player,c=T.home();c.speed=8;T.tap('KeyE');T.steps(5);T.key('keydown','KeyW');T.steps(30);T.key('keyup','KeyW');
  return{ok:P.mode==='car'&&!T.CE.ph&&c.speed>5,speed:+c.speed.toFixed(1)};});

await check('holdAtSpeedStillStops',()=>{const T=__t,P=T.player,c=T.home();c.speed=15;T.key('keydown','KeyE');T.steps(300,.016,()=>P.mode==='foot');T.key('keyup','KeyE');
  return{ok:P.mode==='foot'&&!(T.fight.pDown>0)&&P.hp===5};});

await check('tapAtSpeedBailsOut',()=>{const T=__t,P=T.player,c=T.home();c.speed=15;let sh=0;T.key('keydown','KeyE');T.steps(3);T.key('keyup','KeyE');T.steps(1);
  const mode=P.mode,down=T.fight.pDown,ph=T.CE.ph,x0=P.x,z0=P.z,cs=c.speed,clips=new Set();let t=0;
  T.steps(200,.016,i=>{t+=.016;const k=T.clip();if(k)clips.add(k);if(i%6===0&&i<90)T.shot('bail_'+String(sh++).padStart(2,'0'),...T.side({x:P.x,z:P.z,h:c.h}));return!T.CE.ph;});
  return{ok:mode==='foot'&&down>0&&ph==='bail'&&cs>10&&P.hp===4&&!T.CE.ph&&clips.has('death')&&Math.hypot(P.x-x0,P.z-z0)>1.5,
    slid:+Math.hypot(P.x-x0,P.z-z0).toFixed(1),hp:P.hp,downFor:+t.toFixed(2),carSpeed:+c.speed.toFixed(1),coast:!!T.CE.coast,clips:[...clips]};});

await check('carCoastsToStop',()=>{const T=__t;T.steps(300,.016,()=>!T.CE.coast);const c=window.MYCAR;return{ok:!T.CE.coast&&c.speed===0};});

await check('walkSpring',()=>{const T=__t,P=T.player;T.foot(6,0);const v=[];T.key('keydown','KeyW');T.steps(60,.016,()=>{v.push(P.speed);});T.key('keyup','KeyW');T.steps(60);
  const t90=v.findIndex(s=>s>=.9*3.3)*.016+.016,over=Math.max(...v)/3.3;return{ok:t90>.3&&t90<.46&&over<1.02,t90:+t90.toFixed(3),peak:+over.toFixed(3)};});

await check('sprintSurge',()=>{const T=__t,P=T.player;T.foot(6,0);const v=[];T.key('keydown','ShiftLeft');T.key('keydown','KeyW');T.steps(90,.016,()=>{v.push(P.speed);});
  T.key('keyup','KeyW');const st=[];T.steps(60,.016,()=>{st.push(P.speed);});T.key('keyup','ShiftLeft');
  const pk=Math.max(...v)/7,t90=v.findIndex(s=>s>=6.3)*.016+.016;return{ok:pk>1.1&&pk<1.3&&Math.min(...st)>-.05,peak:+pk.toFixed(3),t90:+t90.toFixed(3),stopUndershoot:+Math.min(...st).toFixed(3)};});

await check('turnSpringAndLean',()=>{const T=__t,P=T.player;T.foot(6,0);const w=[],r=[];T.key('keydown','KeyW');T.steps(40);T.key('keydown','KeyA');
  T.steps(40,.016,()=>{w.push(T.CE.w);});const walkRoll=T.CE.roll;T.key('keydown','ShiftLeft');T.steps(60);const runRoll=T.CE.roll;
  const st=T.CHAR.list[T.PLAYER_I],e=T.MH.on[T.PLAYER_I],bodyRoll=e?e.o.rotation.z:st.o.rotation.z;
  T.upAll();T.steps(60);const t90=w.findIndex(s=>s>=.9*2.8)*.016+.016,deg=x=>+(x*180/Math.PI).toFixed(1);
  return{ok:t90>.25&&t90<.45&&-walkRoll>0.07&&-walkRoll<.11&&-runRoll>.16&&-runRoll<.24&&Math.abs(bodyRoll-runRoll)<1e-6&&Math.abs(T.CE.roll)<1e-3,t90:+t90.toFixed(3),walkDeg:deg(walkRoll),runDeg:deg(runRoll)};});

await check('torqueCut',()=>{const T=__t,P=T.player,c=T.home(),d=T.drv;const acc=cut=>{c.speed=10;d.shiftT=cut?.2:0;T.steps(1);const a=(c.speed-10)/.016;d.shiftT=0;return a;};
  T.key('keydown','KeyW');const a0=acc(false),a1=acc(true);
  // body pitch through a .26 s shift window from 6 m/s, against the same run with no cut
  const run=cut=>{c.speed=6;d.shiftT=0;T.steps(30);const s=T.susOf(c),bp=[];d.shiftT=cut?.26:0;
    T.steps(40,.016,()=>{bp.push(s.bp);d.shiftT=Math.max(0,d.shiftT-.016);});return bp;};
  const A=run(false),B=run(true);T.key('keyup','KeyW');c.speed=0;
  const nod=Math.max(...A.map((v,i)=>Math.abs(v-B[i])));
  return{ok:a0>0&&Math.abs(a1/a0-.3)<.02&&nod>.002,accel:+a0.toFixed(2),cutAccel:+a1.toFixed(2),nodDeg:+(nod*180/Math.PI).toFixed(2)};});

await check('walkCostMs',()=>{const T=__t;T.foot(6,0);T.key('keydown','KeyW');const t0=performance.now();for(let i=0;i<2000;i++)T.walk(.016);const ms=(performance.now()-t0)/2000;T.upAll();return{ok:true,msPerWalk:+ms.toFixed(4)};});

const shots=await p.evaluate(()=>window.__shots);
for(const k in shots)fs.writeFileSync(`${dir}${out}/${k}.jpg`,Buffer.from(shots[k].split(',')[1],'base64'));
// the first frame on foot (here a direct switch, as a tow or a respawn does it) is the mannequin, not the far instanced figure
await check('firstFrameOnFootIsTheMannequin',()=>{const T=__t;T.home();T.enterExit();T.steps(1);const e=T.pedMesh[1].instanceMatrix.array,o=T.PLAYER_I*16;
  return{ok:T.player.mode==='foot'&&T.CHAR.use[T.PLAYER_I]===1&&(Math.abs(e[o])+Math.abs(e[o+5])<1e-3||e[o+13]<-100),use:T.CHAR.use[T.PLAYER_I],y:e[o+13]};});
// the head stays under the roof surface the whole way in and out, on every model, from both sides
// driving: the player sits at the wheel (seated clip, hip joints inside the car near the driver's seat, head under the roof, hands by the rim)
await check('seatedAtTheWheel',()=>{const T=__t,P=T.player,rows={},bad=[];
  for(const k of['audi80','passat_b3','w124','punto1','a4_b55']){const c=T.home(),F=T.CARS4.models[k],x=c.x,z=c.z,h=c.h;c.x-=Math.sin(h)*25;c.z-=Math.cos(h)*25;T.syncCar(c);
    const n=T.newCar(x,z,h,0x8d9196,F);P.car=n;T.steps(4);const st=T.CHAR.list[T.PLAYER_I],e=T.MH.on&&T.MH.on[T.PLAYER_I],V=new T.THREE.Vector3();
    const Bn=e?e.bone:st.bone,hip=Bn.thigh_l.getWorldPosition(new T.THREE.Vector3()).add(Bn.thigh_r.getWorldPosition(V)).multiplyScalar(.5),[a,b]=T.ceLoc(n,hip.x,hip.z),hd=e&&(e.bone.Head||e.bone.head),hy=hd?hd.getWorldPosition(V).y+.15-n.g.position.y:0;
    const hand=e&&e.bone.hand_l?e.bone.hand_l.getWorldPosition(V).clone():null,[ha,hb]=hand?T.ceLoc(n,hand.x,hand.z):[0,0],G=T.doorsFit(n).box;
    const r={vis:st.o.visible,clip:st.clip,seat:[+a.toFixed(2),+b.toFixed(2)],head:+hy.toFixed(2),roof:F.M.dims[2],hand:[+ha.toFixed(2),+hb.toFixed(2)]};rows[k]=r;
    if(!r.vis||a<.2||a>.6||Math.abs(b-(Math.max(G.zB,G.zBt)+.4))>.25||hy>F.M.dims[2]+.02||(hand&&Math.abs(hb-(Math.max(G.zB,G.zBt)+.82))>.35))bad.push(k);
    P.car=window.MYCAR;const i=T.world.cars.indexOf(n);if(i>=0)T.world.cars.splice(i,1);T.worldGroup.remove(n.g);}
  T.home();return{ok:!bad.length,bad,rows};});

// the head top 1 cm under the roof whenever the head is over it (to 5 cm outside its edge; there beside the door's header only), the
// whole way in and out, every model, from both sides, with both bodies
await check('headUnderRoof',()=>{const T=__t,P=T.player,rows={},bad=[],mh0=T.MH.player,look=T.PLAYER_LOOK.male;
  const roofer=F=>{const g=F.hi?F.hi.paint:F.paint,V=g.attributes.position.array,I=g.index.array,tr=[];
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,m=Math.max(V[a+1],V[b+1],V[c+1]);if(m>1)tr.push([V[a],V[a+2],V[a+1],V[b],V[b+2],V[b+1],V[c],V[c+2],V[c+1]]);}
    return(x,z)=>{let y=-1;for(const q of tr){const d=(q[4]-q[7])*(q[0]-q[6])+(q[6]-q[3])*(q[1]-q[7]);if(Math.abs(d)<1e-9)continue;
      const l1=((q[4]-q[7])*(x-q[6])+(q[6]-q[3])*(z-q[7]))/d,l2=((q[7]-q[1])*(x-q[6])+(q[0]-q[6])*(z-q[7]))/d,l3=1-l1-l2;
      if(l1>=0&&l2>=0&&l3>=0)y=Math.max(y,l1*q[2]+l2*q[5]+l3*q[8]);}return y;};};
  const head=new T.THREE.Vector3();
  try{for(const i of[0,1]){if(!T.MH.pl||!T.MH.pl[i])continue;T.MH.player=T.MH.pl[i];T.PLAYER_LOOK.male=T.MH.player.meta.sex!=='f';const sex=T.MH.player.meta.sex;T.home();T.steps(10);
  for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const roof=roofer(F);let worst=-9,at='';
    for(const side of[1,-1]){
      T.home();T.enterExit();const m0=window.MYCAR;const c=T.newCar(m0.x,m0.z,m0.h,0x8d9196,F);c.speed=0;T.syncCar(c);m0.x-=Math.sin(m0.h)*30;m0.z-=Math.cos(m0.h)*30;T.syncCar(m0);
      const[x,z]=T.ceAt(c,side*2.6,.3);P.x=x;P.z=z;P.h=c.h;T.steps(3);
      const probe=tag=>{const e=T.MH.on[T.PLAYER_I],f=T.CE.fig;if(e&&f&&(T.CE.ph==='in'||T.CE.ph==='out')){const b=e.bone.Head||e.bone.head;b.getWorldPosition(head);
        const bx=T.doorsFit(c).box,wt=bx.wt,[a,bb]=T.ceLoc(c,head.x,head.z),r=Math.abs(a)<wt+.05&&(Math.abs(a)<wt-.05||bb<bx.zT+.1&&bb>Math.min(bx.zB,bx.zBt)-.1)?roof(Math.sign(a)*Math.min(Math.abs(a),wt-.05),bb):-1;if(r>0){const o=head.y+.15-(c.g.position.y+r);if(o>worst){worst=o;at=side+tag+':'+T.CE.t.toFixed(2)+' a'+a.toFixed(2)+' b'+bb.toFixed(2)+' r'+r.toFixed(2)+' wt'+wt.toFixed(2)+' zT'+bx.zT.toFixed(2)+' zB'+bx.zB.toFixed(2);}}}};
      T.tap('KeyE');T.steps(300,.016,()=>{probe('in');return P.mode==='car';});
      T.steps(10);c.speed=0;T.tap('KeyE');T.steps(300,.016,()=>{probe('out');return!T.CE.ph;});
      T.steps(10);T.enterExit();m0.x+=Math.sin(m0.h)*30;m0.z+=Math.cos(m0.h)*30;T.syncCar(m0);const k=T.world.cars.indexOf(c);if(k>=0)T.world.cars.splice(k,1);T.worldGroup.remove(c.g);}
    rows[sex+' '+F.key]=[+worst.toFixed(3),at];if(!(worst<-.01&&worst>-9))bad.push(sex+' '+F.key);}}}
  finally{T.MH.player=mh0;T.PLAYER_LOOK.male=look;}T.home();T.steps(10);return{ok:!bad.length,bad,rows};});

// B1-B3: at the wheel of every model, with each body the player can have: hips on the cushion (lowest hip vertex within 3 cm of the
// cabin under the hip joints), no foot vertex over 2 cm under the footwell's floor, palm centres within 1.5 cm of the rim's surface at
// steer -1, -.5, 0, .5, 1, no finger joint bent backwards, forearms apart; the head turn stays
const poseAll=body=>{const T=__t,P=T.player,TH=T.THREE,V=TH.Vector3,rows={},bad=[],into={},lowered={},mh0=T.MH.player;if(body==='ual')T.MH.player=null;
  try{for(const F of[...Object.values(T.CARS4.models),T.CARS4.police]){const n=T.seatIn(F),b=n.g.userData.body.children[0],D=b.userData.doors,G=T.CE.drv&&T.CE.drv.Z;
    if(!G){bad.push(F.key);rows[F.key]='not seated';T.drop(n);continue;}
    const st=T.CHAR.list[T.PLAYER_I],e=T.MH.on&&T.MH.on[T.PLAYER_I],B=e&&e.st===st?e.bone:st.bone,bp=k=>B[k]?T.loc(n,B[k]):null;
    // the posed frame again (the skin reads bone matrices)
    T.steps(2);let S=T.skin(n);
    const tl=bp('thigh_l'),tr=bp('thigh_r'),H=tl.clone().add(tr).multiplyScalar(.5);let lo=9;for(const[x,y,z,k]of S)if(/pelvis|thigh|spine_01/.test(k)&&Math.hypot(x-H.x,z-H.z)<.15)lo=Math.min(lo,y);
    // the cabin's cushion under the hips: the highest hit in a 4 cm patch round the seat point, none deeper than 15 cm under seat.y
    const Sp=G.seat,Iw=new TH.Matrix4().copy(b.matrixWorld).invert();let cy=null;
    for(const[dx,dz]of[[0,0],[.04,0],[-.04,0],[0,.04],[0,-.04]]){const h=new TH.Raycaster(new V(Sp.x+dx,Sp.y+.3,Sp.z+dz).applyMatrix4(b.matrixWorld),new V(0,-1,0).transformDirection(b.matrixWorld),0,.45),hh=h.intersectObject(D.cabin,false)[0];
      if(hh){const y=hh.point.clone().applyMatrix4(Iw).y;cy=cy==null?y:Math.max(cy,y);}}
    const hips=cy==null?null:lo-cy;
    let ft=9;for(const[x,y,z,k]of S)if(/foot|ball/.test(k))ft=Math.min(ft,y-G.floor);
    const W=G.wheel,C=new V(W.x,W.y,W.z),nn=new V(0,-Math.sin(W.tilt),Math.cos(W.tilt)),rim=p=>{const q=p.clone().sub(C),h=q.dot(nn);return Math.hypot(h,q.addScaledVector(nn,-h).length()-W.r)-.017;};
    let palm=0,back=9,fa=9;const hq=()=>(B.head||B.Head).getWorldQuaternion(new TH.Quaternion());let q0=null,turn=0;
    // a wheel that does not turn (doors.js found none in the download) is held at rest only
    const fixed=!!(D.wheel&&D.wheel.fixed);
    for(const s of fixed?[-1,0,1]:[-1,-.5,0,.5,1]){n.steer=s;T.updatePeople(.016);if(s===-1)q0=hq();if(s===1)turn=hq().angleTo(q0);if(fixed&&s)continue;
      for(const r of['_l','_r']){const h=bp('hand'+r),m=bp('middle_01'+r);if(!h)continue;palm=Math.max(palm,rim(m?h.clone().lerp(m,.6):h.clone().addScaledVector(h.clone().sub(bp('lowerarm'+r)).normalize(),.048)));
        if(B['index_01'+r]){const a=m.clone().sub(h).normalize(),pn=bp('index_01'+r).sub(bp('pinky_01'+r)).cross(a).multiplyScalar(r==='_r'?1:-1).normalize(),ax=a.clone().cross(pn);
          for(const f of['index','middle','ring','pinky']){const Q=[h,bp(f+'_01'+r),bp(f+'_02'+r),bp(f+'_03'+r)];if(Q.some(q=>!q))continue;
            for(let k=1;k<3;k++)back=Math.min(back,Q[k].clone().sub(Q[k-1]).normalize().cross(Q[k+1].clone().sub(Q[k]).normalize()).dot(ax));}}}
      const la=bp('lowerarm_l'),lh=bp('hand_l'),ra=bp('lowerarm_r'),rh=bp('hand_r');for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)fa=Math.min(fa,la.clone().lerp(lh,i/8).distanceTo(ra.clone().lerp(rh,j/8)));}
    n.steer=0;
    // hips on the seat number (or on the cushion under it the pose lowered him to), less the headroom sink it reports; never more
    // than 2 cm above the cabin's cushion; into a download's own cushion (the roof's seat number under it) up to 13.5 cm (the Quaternius body sits 3-4 cm taller than the 8 cm was set for), listed
    const R=T.CE.drv,sk=R.sink||0,sy=R.cy||G.seat.y,hy=lo-sy;if(R.cy)lowered[F.key]=+((G.seat.y-R.cy)*100).toFixed(1);
    const dip=hips==null?0:-hips;if(D.src&&dip>.03)into[F.key]=+(dip*100).toFixed(1);
    const r=rows[F.key]={src:!!D.src,fixed,sink:+(sk*100).toFixed(1),vsSeat:+(hy*100).toFixed(1),vsCushion:hips==null?null:+(hips*100).toFixed(1),foot:+(ft*100).toFixed(1),palm:+(palm*100).toFixed(1),fingerBack:+back.toFixed(2),forearms:+(fa*100).toFixed(1),headTurnRad:+turn.toFixed(2)};
    if(Math.abs(hy+sk)>.03||hips!=null&&(hips>.02||D.src&&dip>.135)||ft<-.02||palm>.015||e&&(back<-.05||fa<.06||turn<.3))bad.push(F.key);T.drop(n);}}
  // the mannequin is reported, not held to it: it is the player only until the MakeHuman bodies load, and once one has had him its
  // outfit is hidden and split, so its hip and head heights read here are not the ones it had
  finally{T.MH.player=mh0;}T.home();return{ok:body==='ual'||!bad.length,bad,intoCushion_cm:into,loweredOntoCushion_cm:lowered,rows};};
await check('driverPoseEveryModelMH',poseAll,'mh');
await check('driverPoseMannequinReport',poseAll,'ual');

// B4: in and out on both sides (the passenger door when the driver's side is blocked): never more than 20 body vertices (the hands
// apart, and the arm while its hand is on the door) within 3.5 cm of the door's line between its bottom and top, never a head vertex
await check('doorNeverThroughBody',()=>{const T=__t,P=T.player,rows={},bad=[];
  const slab=(c,s,S,arm)=>{const D=c.g.userData.body.children[0].userData.doors,o=D[s],B=D.box,hx=s*D.hx,ux=s*Math.sin(o.a),uz=-Math.cos(o.a);let n=0,h=0;
    for(const[x,y,z,k]of S){if(y<B.y0||y>B.y1||/hand|index|middle|ring|pinky|thumb/.test(k)||arm&&k.endsWith(arm)&&/arm/.test(k))continue;const t=Math.min(D.L,Math.max(0,(x-hx)*ux+(z-B.zF)*uz));if(Math.hypot(x-hx-ux*t,z-B.zF-uz*t)<.035){n++;if(/head|neck/.test(k))h++;}}return[n,h];};
  for(const k of['audi80','sprinter','octavia2_pol','p406','zafira_a','accord7','w124','ibiza2']){const F=k==='octavia2_pol'?T.CARS4.police:T.CARS4.models[k],r=rows[k]={};
    for(const s of[1,-1]){const n=T.seatIn(F),W=T.world,ib=W.inBuilding;T.enterExit();const[x,z]=T.ceAt(n,s*2.6,.3);P.x=x;P.z=z;P.h=n.h;T.steps(2);
      let m=[0,0];const run=()=>T.steps(260,.016,i=>{if(i%2===0&&T.CE.ph){const q=slab(n,s,T.skin(n),T.CE.arm>0&&T.CE.k?(T.CE.k.s>0?'_r':'_l'):null);m=[Math.max(m[0],q[0]),Math.max(m[1],q[1])];}return i>20&&!T.CE.ph;});
      T.tap('KeyE');run();const seated=P.mode==='car';r[(s>0?'drv':'pas')+'In']=m;m=[0,0];
      if(s<0)W.inBuilding=(x,z)=>T.ceLoc(n,x,z)[0]>.5&&Math.hypot(x-n.x,z-n.z)<5||ib(x,z);
      try{n.speed=0;T.tap('KeyE');run();}finally{W.inBuilding=ib;}r[(s>0?'drv':'pas')+'Out']=m;
      if(!seated||P.mode!=='foot')bad.push(k+s);T.drop(n);}
    if(Object.values(r).some(q=>q[0]>20||q[1]>0))bad.push(k);}
  T.home();return{ok:!bad.length,bad,rows};});

// in and out stepped frame by frame on a spread of models with both bodies (the driver's door, the passenger's on the Audi): no
// one-frame move in the car's frame of the hips, head, a hand or a foot over its limit (the step's spin and the leg swing are the
// fastest real moves); while his hand moves the door, its fingers within 5 cm of the door's rear edge at window height (the shell's
// side 6 cm ahead of the edge, 30 cm over the belt or 10 cm under the frame's top, turned with the door about its hinge); and E at
// speed: the driver stays drawn while the car brakes
const CE_JUMP={hips:.16,head:.15,hand:.27,foot:.37,onEdge:.05};
await check('noJumpInOut',lim=>{const T=__t,P=T.player,rows={},bad=[],mh0=T.MH.player,look=T.PLAYER_LOOK.male;
  const pts=()=>{const st=T.CHAR.list[T.PLAYER_I],e=T.MH.on&&T.MH.on[T.PLAYER_I],B=e&&e.st===st?e.bone:st.bone;return B;};
  try{for(const i of[0,1]){if(!T.MH.pl||!T.MH.pl[i])continue;T.MH.player=T.MH.pl[i];T.PLAYER_LOOK.male=T.MH.player.meta.sex!=='f';const sex=T.MH.player.meta.sex;T.home();T.steps(10);
    for(const[k,side]of[['audi80',1],['audi80',-1],['w124',1],['sprinter',1],['punto1',1],['zafira_a',1],['sedan79',1],['v70',1]]){
      const n=T.seatIn(T.CARS4.models[k]);T.enterExit();const[x,z]=T.ceAt(n,side*1.6,-.9);P.x=x;P.z=z;P.h=Math.atan2(n.x-x,n.z-z);T.steps(3);
      const m={hips:0,head:0,hand:0,foot:0},at={},D=n.g.userData.body.children[0].userData.doors;let last=null,hold=0,onE=0;
      const edge=s=>{const B=D.box,z=Math.max(B.zB,B.zBt)+.06,y=Math.min(B.y1-.1,B.yb+.3),o=(D.S.field.hx(z,y,s)??D.hx)-D.hx,l=B.zF-z,a=D[s].a;
        return new T.THREE.Vector3(s*(D.hx+o*Math.cos(a)+l*Math.sin(a)),y,B.zF+o*Math.sin(a)-l*Math.cos(a));};
      const rec=tag=>{const B=pts(),g=b=>T.loc(n,b),cur={hips:g(B.thigh_l).add(g(B.thigh_r)).multiplyScalar(.5),head:g(B.Head||B.head),hand:[g(B.hand_l),g(B.hand_r)],foot:[g(B.foot_l),g(B.foot_r)]};
        if(last)for(const q in m){const d=Array.isArray(cur[q])?Math.max(cur[q][0].distanceTo(last[q][0]),cur[q][1].distanceTo(last[q][1])):cur[q].distanceTo(last[q]);if(d>m[q]){m[q]=d;at[q]=tag+(T.CE.ph||P.mode)+':'+(T.CE.t||0).toFixed(2);}}
        last=cur;
        if(T.CE.dh!=null&&(T.CE.ph==='in'||T.CE.ph==='out')){const s=T.CE.k.s,r=s>0?'_r':'_l';hold++;const d=g(B['middle_02'+r]||B['hand'+r]).distanceTo(edge(s));if(d>onE){onE=d;at.onEdge=tag+T.CE.ph+':'+T.CE.t.toFixed(2);}}};
      T.tap('KeyE');T.steps(300,.016,()=>{rec('in ');return P.mode==='car'&&!T.CE.ph;});T.steps(15,.016,()=>{rec('in ');});
      n.speed=0;T.tap('KeyE');T.steps(300,.016,()=>{rec('out ');return!T.CE.ph;});T.steps(15,.016,()=>{rec('out ');});
      m.onEdge=onE;const r=rows[sex+' '+k+(side<0?' pass':'')]={held:hold};if(hold<10)bad.push(sex+' '+k+side+' hand never on the door');for(const q in m){r[q]=+(m[q]*100).toFixed(1);if(m[q]>lim[q]){r[q]+=' '+at[q];bad.push(sex+' '+k+side+' '+q);}}
      T.drop(n);}
    // E while rolling: braking, then out
    const n=T.seatIn(T.CARS4.models.audi80);n.speed=8;T.tap('KeyE');let stop=0,hid=0;
    T.steps(200,.016,()=>{if(T.CE.ph==='stop'){stop++;const st=T.CHAR.list[T.PLAYER_I],e=T.MH.on&&T.MH.on[T.PLAYER_I];if(!(e&&e.st===st&&e.o.visible&&e.o.parent))hid++;}return P.mode==='foot';});
    rows[sex+' stop']={frames:stop,hidden:hid};if(!stop||hid)bad.push(sex+' stop');T.drop(n);}}
  finally{T.MH.player=mh0;T.PLAYER_LOOK.male=look;}T.home();T.steps(10);return{ok:!bad.length,bad,rows};},CE_JUMP);

await check('noPageErrors',e=>({ok:!e.length,errs:e.slice(0,3)}),errs);
await b.close();
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
