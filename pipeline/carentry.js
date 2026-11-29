// ---------- carentry: walk round to a front door, open it, sit in, swing the legs in; get out the same way; brake and get out; bail out at speed; walking springs and lean; gear-change torque cut ----------
// Only E/F through press (keys, the phone button) runs the sequences: enterExit() called directly (missions, tests) stays instant.
// ph: walk (round the car to the door), in (reach for the handle, step into the opening, sit, swing the legs in, across from the
// passenger seat), stop (braking in the car), out (the same backwards), bail (rolling on the road)
const CE={ph:null,c:null,t:0,side:1,v:0,vv:0,w:0,wv:0,roll:0,coast:null,one:null,oneT:.4,k:null,fig:null,arm:0,dc:null,ds:1,dopen:false,dhold:false};
// in: reach (longer when he starts away from the door), step, sit (the only sit clip sits backwards, so he sits facing out), swing the legs in; X: across to the wheel; out: swing, stand, step
const CE_IN=[.2,.26,.38,.18],CE_X=.28,CE_OUT=[.18,.36,.24];
const CE_MOVE=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
// lat to the car's left (the driver's side), lon forward of its centre
function ceAt(c,lat,lon=-.15){const f=Math.sin(c.h),g=Math.cos(c.h);return[c.x+g*lat+f*lon,c.z-f*lat+g*lon];}
function ceLoc(c,x,z){const dx=x-c.x,dz=z-c.z,f=Math.sin(c.h),g=Math.cos(c.h);return[dx*g-dz*f,dx*f+dz*g];}
const ceE=u=>.5-.5*Math.cos(Math.PI*clamp(u,0,1)),ceL=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
// drive.js susStep's integrator on one CE value
function ceSpr(k,t,w,z,dt){const n=Math.max(1,Math.ceil(dt/.016)),h=dt/n,kv=k+'v';
  for(let i=0;i<n;i++){CE[kv]+=(w*w*(t-CE[k])-2*z*w*CE[kv])*h;CE[k]+=CE[kv]*h;}}
// the front door opening in the car's frame: rear edge zB, front edge (hinge) zF, hinge lat hx, belt yb; doors.js puts in the cut's numbers
function ceGeom(c){const M=c.g.userData.car2&&c.g.userData.car2.M,w=M?M.dims[1]:1.9,H=M?M.dims[2]:1.45,zF=M?M.axles[0]-M.r-.1:.85;
  return{zB:zF-1.05,zF,zT:zF-.6,hx:w/2-.1,yb:H*.62,wt:w/2-.25,w,L:M?M.dims[0]:4.4,H};}
// Q: where he stands to open the door, behind its rear edge and clear of its swing; H: the handle; O: in the opening; S: the seat
// on that side; D: the driver's seat; E: where he steps out to
function ceSpots(c,s){const G=ceGeom(c),zs=G.zB+.4,st=clamp(.2*G.w,.36,.5);
  return{s,G,Q:[s*Math.max(1.35,G.hx+.5),G.zB-.3],H:[s*G.hx,G.zB+.12],O:[s*(G.hx+.22),zs],S:[s*st,zs],D:[st,zs],E:[s*Math.max(1.42,G.hx+.55),zs+.05],
    lift:clamp(G.H*.32-.45,0,.45)};}
function ceBlocked(c,s){const[x,z]=ceAt(c,...ceSpots(c,s).Q);
  return!!(world.inBuilding(x,z)||world.inBuilding(...ceAt(c,s*2.2,0))||[...world.cars,...parkedNear(x,z)].some(o=>{if(o===c)return false;const[a,b]=ceLoc(o,x,z);return Math.hypot(a,b-clamp(b,-1.35,1.35))<1.1;}));}
// the walk to the door: straight, or round one or two of the car's corners, whichever is shortest and misses the body
function ceRoute(c,K){const P=ceLoc(c,player.x,player.z),a=K.G.w/2+.2,b=K.G.L/2+.2,A=a+.4,B=b+.4,C=[[A,B],[A,-B],[-A,-B],[-A,B]];
  const hit=(p,q)=>{for(let i=1;i<24;i++){const u=i/24;if(Math.abs(p[0]+(q[0]-p[0])*u)<a&&Math.abs(p[1]+(q[1]-p[1])*u)<b)return true;}return false;};
  let best=[K.Q],bl=1e9;
  for(const o of[[K.Q],...C.flatMap((k,i)=>[[k,K.Q],[k,C[(i+1)%4],K.Q],[k,C[(i+3)%4],K.Q]])]){let p=P,l=0;
    for(const q of o){if(hit(p,q)){l=1e9;break;}l+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q;}if(l<bl){bl=l;best=o;}}
  return best.slice();}
// the roof over a point of the car's frame, from the body triangles above 1 m (cached per model, per 5 cm cell); a head beside the
// car meets the roof edge only under the door's header (between its rear edge and the front of the window), none outside the cabin (a metre behind the door's rear edge to its front edge)
const CE_ROOF=new WeakMap();
function ceCeil(c,a,b,G){const wt=G.wt;
  const F=c.g.userData.car2;if(!F)return 9;
  let R=CE_ROOF.get(F);
  if(!R){const g=F.hi?F.hi.paint:F.paint,V=g.attributes.position.array,I=g.index.array,tr=[],H=F.M.dims[2];
    for(let t=0;t<I.length;t+=3){const p=[I[t]*3,I[t+1]*3,I[t+2]*3],y=p.map(i=>V[i+1]);if(Math.max(...y)<1)continue;
      tr.push(p.flatMap((i,k)=>[V[i],V[i+2],y[k]]));
}
    R={tr,H,m:new Map()};CE_ROOF.set(F,R);}
  if(b<G.zB-1||b>G.zF+.1||Math.abs(a)>wt-.05&&(b>G.zT+.1||b<G.zB-.1))return 9;
  const x=Math.sign(a)*Math.min(Math.abs(a),wt-.05),key=Math.round(x*20)*1000+Math.round(b*20);let y=R.m.get(key);
  if(y===undefined){y=R.H;let m=-1;
    for(const q of R.tr){const d=(q[4]-q[7])*(q[0]-q[6])+(q[6]-q[3])*(q[1]-q[7]);if(Math.abs(d)<1e-9)continue;
      const l1=((q[4]-q[7])*(x-q[6])+(q[6]-q[3])*(b-q[7]))/d,l2=((q[7]-q[1])*(x-q[6])+(q[0]-q[6])*(b-q[7]))/d,l3=1-l1-l2;
      if(l1>=0&&l2>=0&&l3>=0)m=Math.max(m,l1*q[2]+l2*q[5]+l3*q[8]);}
    if(m>0)y=m;R.m.set(key,y);}
  return y;
}
function ceSit(c){
  CE.ph=null;CE.fig=null;CE.dopen=false;if(CE.coast===c)CE.coast=null;
  player.x=c.x;player.z=c.z;player.h=c.h;enterExit();
}
function ceInStart(){const P=player,c=CE.c,K=CE.k,a=ceLoc(c,P.x,P.z),d=Math.hypot(a[0]-K.Q[0],a[1]-K.Q[1]),r=CE_IN[0]+(d>.35&&d<1.5?.3*d:0);
  // stuck far from the door (a hedge, a car parked tight): he is put at it
  Object.assign(CE,{ph:'in',t:0,r,a0:d<1.5?a:K.Q,h0:wrapA(P.h-c.h),cam:[P.x,P.z,P.h],oneT:CE_IN[2],fig:null,
    tot:r+CE_IN[1]+CE_IN[2]+CE_IN[3]+(K.s<0?CE_X:0),dc:c,ds:K.s});ceStep(0);
}
// the chain picks the car (takepark makes one from a parked car, a driver runs off) with its sounds held back; then back on foot.
// He goes to the door on his side of the car (the passenger door, then across, when he stands on the right), the other one if his is blocked
function ceEnter(){
  const ok=CS.ok;CS.ok=false;try{enterExit();}finally{CS.ok=ok;}
  if(player.mode!=='car')return;
  const c=player.car;player.mode='foot';player.car=null;personMesh.visible=true;
  if(Math.abs(c.speed)>.5)CE.coast=c;
  let s=ceLoc(c,player.x,player.z)[0]>=0?1:-1;if(ceBlocked(c,s)&&!ceBlocked(c,-s))s=-s;
  Object.assign(CE,{c,side:s,k:ceSpots(c,s),t:0,bt:0,best:1e9,dopen:false,dhold:false});CE.path=ceRoute(c,CE.k);
  const[qx,qz]=ceAt(c,...CE.k.Q);if(Math.hypot(qx-player.x,qz-player.z)<1.5&&CE.path.length<2)ceInStart();else CE.ph='walk';
}
// out by the driver's door, the passenger's if a building or a car is in the way; carsound's door sounds are left to the door itself
function ceOut(c){
  c.speed=0;const ok=CS.ok;CS.ok=false;try{enterExit();}finally{CS.ok=ok;}if(player.mode!=='foot')return;
  if(CS.ok&&snd)csShot('stop_p',snd.master,.5);
  const s=ceBlocked(c,1)&&!ceBlocked(c,-1)?-1:1;
  Object.assign(CE,{ph:'out',c,side:s,k:ceSpots(c,s),t:0,stood:0,oneT:CE_OUT[1],dc:c,ds:s,dopen:false,dhold:false,fig:null,tot:(s<0?CE_X:0)+CE_OUT[0]+CE_OUT[1]+CE_OUT[2]});
  player.x=c.x;player.z=c.z;player.h=c.h;player.speed=0;ceStep(0);
}
// one frame of a sequence: the figure's place (car frame), facing (relative to the car), lift, gait, seated (2: already sitting); null at the end
function ceInAt(t){const K=CE.k,s=K.s,r=CE.r,[,st,si,sw]=CE_IN,T1=r+st,T2=T1+si,T3=T2+sw,out=s*Math.PI/2,hh=Math.atan2(K.H[0]-K.Q[0],K.H[1]-K.Q[1]);
  CE.dopen=t>.08&&t<CE.tot-.15;CE.arm=t<r?ceE(t/r):t<T1?1-ceE((t-r)/st*1.6):0;
  if(t<r)return{p:ceL(CE.a0,K.Q,ceE(t/r)),h:lerpAngle(CE.h0,hh,ceE(t/r*1.3)),g:r>.3?.4:0};
  if(t<T1){const u=ceE((t-r)/st),v=1-u,cx=K.Q[0],cz=K.O[1];return{p:[v*v*K.Q[0]+2*u*v*cx+u*u*K.O[0],v*v*K.Q[1]+2*u*v*cz+u*u*K.O[1]],h:lerpAngle(hh,out,u),g:.45};}
  if(t<T2){const u=ceE((t-T1)/si);return{p:ceL(K.O,K.S,u),h:out,sit:1,lift:K.lift*u,tuck:u};}
  if(t<T3)return{p:K.S,h:lerpAngle(out,0,ceE((t-T2)/sw)),sit:1,lift:K.lift,tuck:1};
  if(t<CE.tot)return{p:ceL(K.S,K.D,ceE((t-T3)/CE_X)),h:0,sit:1,lift:K.lift,tuck:1};
  return null;}
function ceOutAt(t){const K=CE.k,s=K.s,x=s<0?CE_X:0,[sw,sd,st]=CE_OUT,T1=x+sw,T2=T1+sd,out=s*Math.PI/2;
  CE.dopen=t>x;CE.arm=0;
  if(t<x)return{p:ceL(K.D,K.S,ceE(t/x)),h:0,sit:2,lift:K.lift,tuck:1};
  if(t<T1)return{p:K.S,h:lerpAngle(0,out,ceE((t-x)/sw)),sit:2,lift:K.lift,tuck:1};
  if(t<T2){const u=ceE((t-T1)/sd);if(!CE.stood){CE.stood=1;CE.one='sit_out';}return{p:ceL(K.S,K.O,u),h:out,lift:K.lift*(1-u),tuck:1-u};}
  if(t<CE.tot){const u=ceE((t-T2)/st);return{p:ceL(K.O,K.E,u),h:lerpAngle(out,s*Math.PI/4,u),g:.4};}
  return null;}
// the figure follows the sequence; player.x/z/h (what the camera follows) glide from where he was to the car (in) or the car to
// where he ends (out), so the camera swings round once and smoothly instead of with every turn of the body
function ceStep(dt){
  const P=player,c=CE.c,inn=CE.ph==='in',T=CE.t+=dt,f=inn?ceInAt(T):ceOutAt(T);
  if(!f){if(inn)return ceSit(c);const F=CE.fig;CE.ph=null;CE.fig=null;CE.dopen=false;CE.dhold=true;
    if(F){P.x=F.x;P.z=F.z;P.h=F.h;}P.speed=P.gait=0;return;}
  const[x,z]=ceAt(c,...f.p),h=c.h+f.h,F=CE.fig,u=ceE(T/CE.tot);
  CE.fig={x,z,h,lift:f.lift||0,g:f.g||0,sit:f.sit||0,tuck:f.tuck||0,ph:F?F.ph+Math.hypot(x-F.x,z-F.z)*2.2:P.walk};
  const[ex,ez]=inn?[c.x,c.z]:ceAt(c,...CE.k.E),eh=inn?c.h:c.h+CE.k.s*Math.PI/4,[sx,sz,sh]=inn?CE.cam:[c.x,c.z,c.h];
  P.x=sx+(ex-sx)*u;P.z=sz+(ez-sz)*u;P.h=lerpAngle(sh,eh,u);
  P.speed=P.gait=CE.v=CE.vv=CE.w=CE.wv=0;personMesh.position.set(x,GY(x,z)+CE.fig.lift,z);personMesh.rotation.y=h;
}
function ceBail(c){
  const v=c.speed;c.speed=0;enterExit();c.speed=v;if(player.mode!=='foot')return;
  const side=(player.x-c.x)*Math.cos(c.h)-(player.z-c.z)*Math.sin(c.h)>0?1:-1;
  [player.x,player.z]=ceAt(c,side*1.35,0);
  CE.vx=Math.sin(c.h)*v*.6+Math.cos(c.h)*side*2.5;CE.vz=Math.cos(c.h)*v*.6-Math.sin(c.h)*side*2.5;
  CE.hp=Math.max(1,player.hp-(Math.abs(v)>20?2:1));Object.assign(CE,{ph:'bail',c,coast:c});
  fight.pDown=1.3;fight.pStag=0;player.speed=player.gait=0;shake=Math.max(shake,.5);jumpSnd(0);
  toast('Iššokai lekiant','−'+(player.hp-CE.hp)+' HP');
}
// a car left rolling (bail-out, or a moving car whose driver ran off) slows to a stop on its own
function ceCoast(dt){
  const c=CE.coast;if(!c)return;
  if(c===player.car||!world.cars.includes(c)){CE.coast=null;return;}
  c.speed-=Math.sign(c.speed)*Math.min(Math.abs(c.speed),4*dt);
  if(!nudge(c,Math.sin(c.h)*c.speed*dt,Math.cos(c.h)*c.speed*dt))c.speed=0;
  syncCar(c);if(!c.speed)CE.coast=null;
}
{const ut0=updateTraffic;updateTraffic=function(dt){ut0(dt);if(dt>0)ceCoast(dt);};}
{const p0=press0;
  press0=function(code){
    if(code!=='KeyE'&&code!=='KeyF'){if(CE.ph==='walk'&&CE_MOVE.includes(code))CE.ph=null;return p0(code);}
    if(!world||CE.ph)return;
    if(player.mode==='car'){const c=player.car,s=Math.abs(c.speed);if(s<=1)return ceOut(c);
      Object.assign(CE,{ph:'stop',c,t:0,v0:s,latch:!down('KeyE','KeyF')});return;}
    if(fight.pDown>0)return p0(code);
    ceEnter();
  };}
// stop: E held brakes through the game's own brake keys; a tap (or the phone button) keeps braking until W; a tap above 10 m/s bails out
{const d0=driveCar;
  driveCar=function(c,dt){
    if(c===player.car){CE.v=CE.vv=CE.w=CE.wv=CE.roll=0;if(CE.ph&&(CE.ph!=='stop'||CE.c!==c))CE.ph=null;}
    if(CE.ph!=='stop'||!(dt>0))return d0(c,dt);
    CE.t+=dt;
    if(CE.latch?down('KeyW','ArrowUp'):!down('KeyE','KeyF')){
      if(CE.latch||CE.t>=.25){CE.ph=null;return d0(c,dt);}
      if(CE.v0>10)return ceBail(c);
      CE.latch=true;}
    if(Math.abs(c.speed)<.6)return ceOut(c);
    const k=[KEY.KeyW,KEY.ArrowUp,KEY.KeyS,KEY.ArrowDown];KEY.KeyW=c.speed<0;KEY.ArrowUp=KEY.ArrowDown=false;KEY.KeyS=c.speed>0;
    try{d0(c,dt);}finally{[KEY.KeyW,KEY.ArrowUp,KEY.KeyS,KEY.ArrowDown]=k;}
  };}
// gear change: drive.js's shiftT window drives at .3 of the pull, and the sprung body nods with it
{const d0=driveCar0;driveCar0=function(c,dt){const s0=c.speed;d0(c,dt);if(c===player.car&&drv.shiftT>0&&s0>0&&c.speed>s0)c.speed=s0+(c.speed-s0)*.3;};}
function ceKeys(){
  const run=down('ShiftLeft','ShiftRight'),mv=(down('KeyW','ArrowUp')?1:0)-(down('KeyS','ArrowDown')?.55:0);
  return[mv*(run?7:3.3),((down('KeyA','ArrowLeft')?1:0)-(down('KeyD','ArrowRight')?1:0))*2.8];
}
function ceCollide(){
  const P=player,r=collideCar(P.x,P.z,.42,null);P.x=r.x;P.z=r.z;
  for(const o of[...world.cars,...parkedNear(P.x,P.z)]){const fx=Math.sin(o.h),fz=Math.cos(o.h),dx=P.x-o.x,dz=P.z-o.z,t=clamp(dx*fx+dz*fz,-1.35,1.35),qx=dx-fx*t,qz=dz-fz*t,d=Math.hypot(qx,qz);
    if(d<1.3&&d>.01){P.x+=qx/d*(1.3-d);P.z+=qz/d*(1.3-d);}}
  const B=world.box;P.x=clamp(P.x,B.minX,B.maxX);P.z=clamp(P.z,B.minZ,B.maxZ);
}
// on foot: speed and turn rate follow the keys through springs (walk 90% in ~.38 s, a sprint start overshoots), the body leans into turns
{const w0=walk0_;
  walk0_=function(dt){
    const P=player;CE.roll=0;
    if(CE.ph==='stop'||CE.ph&&CE.ph!=='bail'&&(P.mode!=='foot'||!world.cars.includes(CE.c)||fight.pDown>0||fight.pStag>0)){CE.ph=null;CE.fig=null;CE.dopen=false;}
    if(CE.ph==='bail'){
      if(fight.pDown>0){w0(dt);const k=Math.exp(-2.5*dt);if(!nudge(P,CE.vx*dt,CE.vz*dt))CE.vx=CE.vz=0;CE.vx*=k;CE.vz*=k;ceCollide();return;}
      P.hp=CE.hp;fight.hurtT=pedClock;CE.ph=null;}
    if(CE.ph==='in'||CE.ph==='out')return ceStep(dt);
    const x0=P.x,z0=P.z,h0=P.h,k0=P.walk;
    // the take-off push reaches the held speed: jump.js reads player.speed when the crouch ends
    if(JUMP.pre>0&&CE.ph!=='walk'){const s=ceKeys()[0];if(Math.abs(s)>Math.abs(P.speed))P.speed=s;}
    w0(dt);
    if(P.mode!=='foot'||fight.pDown>0||JUMP.air){CE.v=P.speed;CE.vv=CE.w=CE.wv=0;return;}
    let ts,tw;
    if(CE.ph==='walk'){
      const c=CE.c,last=CE.path.length<2,[dx,dz]=ceAt(c,...CE.path[0]),ex=dx-x0,ez=dz-z0,d=Math.hypot(ex,ez),err=wrapA(Math.atan2(ex,ez)-h0);
      CE.t+=dt;if(d<CE.best-.1){CE.best=d;CE.bt=CE.t;}
      if(last&&d<.3){P.x=x0;P.z=z0;P.h=h0;ceInStart();return;}
      if(!last&&d<.5){CE.path.shift();CE.best=1e9;CE.bt=CE.t;}
      if(CE.t-CE.bt>.8||CE.t>8){P.x=x0;P.z=z0;P.h=h0;ceInStart();return;}
      ts=(down('ShiftLeft','ShiftRight')?6:4)*(last?clamp(d/.8,.3,1):1)*(Math.abs(err)<1?1:Math.abs(err)<1.6?.3:0);tw=clamp(err*8,-8,8);
    }else{
      [ts,tw]=ceKeys();
    }
    const surge=ts>3.4&&CE.v<ts;
    ceSpr('v',ts,surge?9:10.2,surge?.3:1,dt);ceSpr('w',tw,11,1,dt);
    P.h=h0+CE.w*dt;P.speed=CE.v;P.x=x0+Math.sin(P.h)*CE.v*dt;P.z=z0+Math.cos(P.h)*CE.v*dt;ceCollide();
    const a=Math.abs(CE.v);P.walk=k0+a*dt*2.2;P.gait=a<.05?0:a<=3.3?.5*a/3.3:Math.min(1,.5+.4*(a-3.3)/3.7);
    personMesh.position.set(P.x,GY(P.x,P.z)+Math.abs(Math.sin(P.walk))*.05*(a>.3?1:0),P.z);personMesh.rotation.y=P.h;
    CE.roll=clamp(-.01*CE.w*CE.v,-.3,.3);
  };}
// the figure the sequences pose, or the player at the wheel while he drives
const ceGeom0=ceGeom;
const ceFig=()=>(CE.ph==='in'||CE.ph==='out')&&CE.fig||CE.drv;
// at the wheel: the cabin shows through the glass, so he sits in the driver's seat (the seat the walk-in ends on), seated clip with
// the legs tucked, carried by the body's sway, ducked under the roof as on the way in; not in the top-down view
{const h0=hidePed;hidePed=function(i){const c=player.car,F=c&&c.g&&c.g.userData.car2;
  if(i!==PLAYER_I||player.mode!=='car'||!F||!F.cars4||CE.ph||camMode===1||!CHAR.ready){if(i===PLAYER_I)CE.drv=null;return h0(i);}
  // the seat from the door cut's numbers (doors.js, without cutting this car: a dent of an uncut car copies its body and fixCar puts
  // the shared one back), else carentry's own
  const b=c.g.userData.body.children[0],G=typeof DOORS!=='undefined'&&DOORS.geom?DOORS.geom(c):ceGeom0(c),x0=clamp(.2*G.w,.36,.5),lift=clamp(G.H*.32-.45,0,.45),M=b.matrixWorld,p=new THREE.Vector3(x0,0,G.zB+.4).applyMatrix4(M);
  CE.drv={x:p.x,z:p.z,h:c.h,lift:lift+p.y-GY(p.x,p.z),g:0,sit:2,tuck:1,ph:0,c,G,b,x0,yw:G.yb-.04,zw:G.zB+.82};
  if(pedMesh[1].visible)CHAR.use[PLAYER_I]=1;poseAt(PLAYER_I,PLAYER_LOOK,p.x,p.z,c.h,0,CE.drv.lift,0,0,false,0,null);};}
// the player's mannequin: sits down facing out, stands up out of the seat (both clips squeezed into their part of the sequence)
{const a0=charAnim;
  charAnim=function(st,dt){
    if(st!==CHAR.list[PLAYER_I])return a0(st,dt);
    const f=ceFig();
    if(f&&f.sit){st.mode='sit';st.talk=false;if(f.sit===2){st.prev='sit';st.one=null;}}
    if(CE.one){charOne(st,CE.one);st.snap=true;CE.one=null;}
    if(f&&(st.one==='sit_in'||st.one==='sit_out'))st.oneT+=dt*(CHAR.clips[st.one].duration/CE.oneT-1);
    // thrown out, he hits the road at once: the fall clip at 2.5x
    if(CE.ph==='bail'&&st.mode==='down')st.t+=dt*1.5;
    return a0(st,dt);
  };}
// charTick picks the player's mannequin for the next frame, so the frame he lands on foot (getting out, a tow, a respawn) drew
// the far instanced figure: he gets it as he is posed
{const p0=posePlayer;posePlayer=function(){if(CHAR.ready&&pedMesh[1].visible)CHAR.use[PLAYER_I]=1;
  CE.drv=null;const f=ceFig();if(!f)return p0();poseAt(PLAYER_I,PLAYER_LOOK,f.x,f.z,f.h,0,f.lift,f.ph,f.g,false,0,null);};}
// lean about the feet: the MakeHuman body when it has the player, else the mannequin itself; the near hand reaches for the door handle
{const t0=charTick,_ca=new THREE.Vector3(),_cb=new THREE.Vector3(),_tq=new THREE.Quaternion();
  charTick=function(){
    t0();const st=CHAR.ready&&CHAR.list[PLAYER_I];if(!st||!st.o.visible)return;
    const e=MH.on&&MH.on[PLAYER_I],o=e&&e.st===st?e.o:st.o;
    if(CE.roll){o.rotation.z=CE.roll;o.updateMatrixWorld(true);}
    const F=ceFig();
    if(F&&F.tuck>0){
      const m=e&&e.st===st,ax=_ca.set(Math.cos(F.h),0,-Math.sin(F.h));
      for(const[n,a]of[['thigh_l',-.6],['thigh_r',-.6],['calf_l',1.1],['calf_r',1.1]]){
        if(m){if(e.bone[n])mhTurn(e.bone[n],_tq.setFromAxisAngle(ax,a*F.tuck),1);}else rotB(st,n,1,0,0,a*F.tuck);}
    }
    if(F&&e&&e.st===st){
      // duck under the roof: sit lower on the seat, then bend the spine and neck forward until the top of the head clears it
      // (from the moment he is within 45 cm of the roof edge, fading out over the 30 cm before)
      const c=F.c||CE.c,G=F.G||CE.k.G,wt=G.wt,hd=e.bone.Head||e.bone.head,ax=_ca.set(Math.cos(F.h),0,-Math.sin(F.h)),over=()=>{
        hd.getWorldPosition(_cb);const[a,b]=ceLoc(c,_cb.x,_cb.z);
        return(_cb.y+.18-c.g.position.y-ceCeil(c,a,b,G)+.03)*clamp((wt+.75-Math.abs(a))/.3,0,1);};
      let ex=hd?over():0,tot=0;
      if(ex>.005&&F.sit){const d=Math.min(ex,.2);e.o.position.y-=d;e.o.updateMatrixWorld(true);ex=over();}
      else if(ex>.005){
        // standing: bend the knees (thigh forward t, shin back 2t keeps the foot where it is and lowers the hips by .84(1-cos t))
        const d=Math.min(ex,.4),t=Math.acos(1-d/.84);e.o.position.y-=d;e.o.updateMatrixWorld(true);
        for(const[n,a]of[['thigh_l',-t],['thigh_r',-t],['calf_l',2*t],['calf_r',2*t]])if(e.bone[n])mhTurn(e.bone[n],_tq.setFromAxisAngle(ax,a),1);
        ex=over();}
      for(let k=0;k<12&&ex>.005&&tot<1.6;k++){
        const th=Math.min(Math.acos(clamp(1-ex/.85,-1,1)),(1.6-tot));tot+=th;
        for(const[n,f]of[['spine_01',.3],['spine_02',.3],['spine_03',.25],['neck_01',.15]])if(e.bone[n])mhTurn(e.bone[n],_tq.setFromAxisAngle(ax,th*f),1);
        ex=over();}
    }
    // at the wheel: elbows down and out, hands on the rim at ten to two; the head turns a little with the steering
    if(CE.drv&&e&&e.st===st){const D=CE.drv,B=e.bone,M=D.b.matrixWorld;
      for(const[r,sx]of[['_l',1],['_r',-1]]){const u=B['upperarm'+r],l=B['lowerarm'+r],hd=B['hand'+r];if(!u||!l||!hd)continue;
        const g=_cb.set(D.x0+sx*.16,D.yw+.05,D.zw-.02).applyMatrix4(M),sp=u.getWorldPosition(new THREE.Vector3()),el=sp.clone().lerp(g,.5);el.y-=.1;
        el.add(_ca.set(sx*.08,0,0).applyQuaternion(D.b.getWorldQuaternion(_tq)));mhAim(u,l,_ca.copy(el).sub(sp).normalize(),1);mhAim(l,hd,_ca.copy(g).sub(l.getWorldPosition(sp)).normalize(),1);}
      const hd=B.Head||B.head;if(hd)mhTurn(hd,_tq.setFromAxisAngle(_ca.set(0,1,0),clamp(D.c.steer||0,-1,1)*.3),1);
      return;}
    if(!(CE.arm>0&&CE.ph==='in'&&e&&e.st===st))return;
    const r=CE.k.s>0?'_r':'_l',B=e.bone,u=B['upperarm'+r],l=B['lowerarm'+r],hd=B['hand'+r];if(!u||!l||!hd)return;
    const[hx,hz]=ceAt(CE.c,...CE.k.H);_ca.set(hx,GY(CE.c.x,CE.c.z)+CE.k.G.yb-.06,hz).sub(u.getWorldPosition(_cb)).normalize();
    mhAim(u,l,_ca,CE.arm);mhAim(l,hd,_ca,CE.arm);
  };}
