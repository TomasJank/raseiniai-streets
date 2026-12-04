// ---------- carentry: walk round to a front door, open it, sit in, swing the legs in; get out the same way; brake and get out; bail out at speed; walking springs and lean; gear-change torque cut ----------
// Only E/F through press (keys, the phone button) runs the sequences: enterExit() called directly (missions, tests) stays instant.
// ph: walk (round the car to the door), in (pull the door open, step into the opening, sit, swing the legs in, across from the
// passenger seat), stop (braking in the car), out (the same backwards, then push the door shut), bail (rolling on the road)
const CE={ph:null,c:null,t:0,side:1,v:0,vv:0,w:0,wv:0,roll:0,coast:null,one:null,oneT:.4,k:null,fig:null,arm:0,dc:null,ds:1,dopen:false,dh:null};
// in: reach (longer when he starts away from the door), pull the door to CE_PULL with his hand on its rear edge and let it swing on,
// step into the opening, sit (the only sit clip sits backwards, so he sits facing out), swing the legs in; X: across to the wheel;
// out: swing, stand, step out round the door's edge, push it from open to CE_PUSH and let it swing shut. With no room beside the
// door (a car, a wall) the door opens and shuts by itself and he steps straight in and out
const CE_IN=[.3,.3,.3,.78,.28],CE_X=.35,CE_OUT=[.22,.6,.5,.22],CE_PULL=.3,CE_PUSH=1;
// sitting down and standing up he faces this far past straight out, towards the rear: the clips lean the head out over the knees,
// which put it through the open door's window frame
const CE_BACK=.3;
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
// seat, floor, footZ and wheel in the car frame (doors.js cabNums): its numbers when it gives them, else its built cabin's
function ceSeat(c,G){const D=c.g.userData.body.children[0].userData.doors,xs=clamp(.2*G.w,.36,.5),zh=G.zB+.32,fl=G.floor??(D?D.box.y0:G.yb-.6)-.02;
  return{seat:G.seat||{x:xs,y:Math.min(fl+.26,G.yb-.33),z:zh+.14},floor:fl,footZ:G.footZ??G.zF+.37,wheel:G.wheel||{x:xs,y:G.yb-.04,z:zh+.5,tilt:.45,r:.19}};}
// Q: where he walks to, behind the door's rear edge and clear of its swing (hq: facing T from there); T, ty: where his hand goes on
// the shut door, on its skin 6 cm ahead of the rear edge, 30 cm over the belt or 10 cm under the frame's top; O: in the opening; S: the seat on that side; D: the
// driver's seat; E: where he steps out to with no room to shut the door, behind the open door 35 cm past the reach of its edge.
// With a cut door (doors.js) and room beside it, P: where he pulls it from, 34 cm beyond the reach of its edge (at 14 cm a foot or a
// calf went through the shut door and the edge swept through the front leg), half the pull round, turned 26 degrees out from facing
// the hinge (the idle stance turns the right shoulder back: facing the hinge, his right hand fell 4-12 cm short of the edge); U:
// where he pushes it shut from, the same stance about the door at the end of the push; C: the way round its edge, 80 cm past it
function ceSpots(c,s){const G=ceGeom(c),Z=ceSeat(c,G),zs=Z.seat.z,st=Z.seat.x,ex=Math.max(1.42,G.hx+.55);
  // O no further forward than halfway between the B-pillar and the open door 60 cm out (his chest and the arm on the door's side)
  const D=c.g.userData.body.children[0].userData.doors,zw=G.zB+.06,ty=D?Math.min(D.box.y1-.1,G.yb+.3):G.yb+.15,T=[s*(((D&&D.S.field.hx(zw,ty,s))??G.hx)+.015),zw],
    Q=[s*Math.max(1.35,G.hx+.5),G.zB-.3],K={s,G,Z,Q,T,ty,hq:Math.atan2(T[0]-Q[0],T[1]-Q[1]),O:[s*(G.hx+.22),Math.min(zs,(G.zB+G.zF-.3)/2)],S:[s*st,zs],D:[st,zs],
    E:[s*ex,G.zF-Math.sqrt(Math.max(0,(G.zF-G.zB+.35)**2-(ex-G.hx)**2))],lift:clamp(G.H*.32-.45,0,.45)};
  if(D){const at=(n,u,a)=>ceRot(K,[s*(G.hx+n),G.zF-D.L-u],a);Object.assign(K,{P:{p:at(-.03,.34,CE_PULL/2),h:s*.45},U:{p:at(-.03,.34,CE_PUSH+CE_PULL/2),h:s*(.45-CE_PUSH)},C:at(-.35,.8,DOOR_OPEN)});}
  return K;}
function ceHit(c,p){const[x,z]=ceAt(c,...p);
  return!!(world.inBuilding(x,z)||[...world.cars,...parkedNear(x,z)].some(o=>{if(o===c)return false;const[a,b]=ceLoc(o,x,z);return Math.hypot(a,b-clamp(b,-1.35,1.35))<1.1;}));}
function ceBlocked(c,s){return ceHit(c,ceSpots(c,s).Q)||world.inBuilding(...ceAt(c,s*2.2,0));}
// p (car frame) turned with side K.s's door opened a, about its hinge
function ceRot(K,p,a){const s=K.s,x=s*p[0]-K.G.hx,z=p[1]-K.G.zF,c=Math.cos(a),n=Math.sin(a);return[s*(K.G.hx+x*c-z*n),K.G.zF+x*n+z*c];}
function ceRoom(c,K){K.hand=!!K.P&&![K.P.p,K.U.p,K.C].some(p=>ceHit(c,p));return K;}
// the walk to the door: straight, or round one or two of the car's corners, whichever is shortest and misses the body
function ceRoute(c,K){const P=ceLoc(c,player.x,player.z),a=K.G.w/2+.2,b=K.G.L/2+.2,A=a+.4,B=b+.4,C=[[A,B],[A,-B],[-A,-B],[-A,B]];
  const hit=(p,q)=>{for(let i=1;i<24;i++){const u=i/24;if(Math.abs(p[0]+(q[0]-p[0])*u)<a&&Math.abs(p[1]+(q[1]-p[1])*u)<b)return true;}return false;};
  let best=[K.Q],bl=1e9;
  for(const o of[[K.Q],...C.flatMap((k,i)=>[[k,K.Q],[k,C[(i+1)%4],K.Q],[k,C[(i+3)%4],K.Q]])]){let p=P,l=0;
    for(const q of o){if(hit(p,q)){l=1e9;break;}l+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q;}if(l<bl){bl=l;best=o;}}
  return best.slice();}
// the roof over a point of the car's frame, from the body triangles above 1 m (cached per model, per 5 cm cell); beside the car its
// edge's, none outside the cabin (a metre behind the door's rear edge to its front edge)
const CE_ROOF=new WeakMap();
function ceCeil(c,a,b,G){const wt=G.wt;
  const F=c.g.userData.car2;if(!F)return 9;
  let R=CE_ROOF.get(F);
  if(!R){const g=F.hi?F.hi.paint:F.paint,V=g.attributes.position.array,I=g.index.array,tr=[],H=F.M.dims[2];
    for(let t=0;t<I.length;t+=3){const p=[I[t]*3,I[t+1]*3,I[t+2]*3],y=p.map(i=>V[i+1]);if(Math.max(...y)<1)continue;
      tr.push(p.flatMap((i,k)=>[V[i],V[i+2],y[k]]));
}
    R={tr,H,m:new Map()};CE_ROOF.set(F,R);}
  if(b<G.zB-1||b>G.zF+.1)return 9;
  const x=Math.sign(a)*Math.min(Math.abs(a),wt-.05),i=Math.floor(x*20),j=Math.floor(b*20),u=x*20-i,v=b*20-j,at=(i,j)=>{const key=i*1000+j;let y=R.m.get(key);
    if(y===undefined){y=R.H;let m=-1;const x=i/20,b=j/20;
      for(const q of R.tr){const d=(q[4]-q[7])*(q[0]-q[6])+(q[6]-q[3])*(q[1]-q[7]);if(Math.abs(d)<1e-9)continue;
        const l1=((q[4]-q[7])*(x-q[6])+(q[6]-q[3])*(b-q[7]))/d,l2=((q[7]-q[1])*(x-q[6])+(q[0]-q[6])*(b-q[7]))/d,l3=1-l1-l2;
        if(l1>=0&&l2>=0&&l3>=0)m=Math.max(m,l1*q[2]+l2*q[5]+l3*q[8]);}
      if(m>0)y=m;R.m.set(key,y);}
    return y;};
  // (between the cells' corners: read in steps, a slope under the head moved it by the step)
  return(at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
}
function ceSit(c){
  CE.ph=null;CE.fig=null;CE.dopen=false;CE.dh=null;if(CE.coast===c)CE.coast=null;
  player.x=c.x;player.z=c.z;player.h=c.h;enterExit();
}
function ceInStart(){const P=player,c=CE.c,K=CE.k,a=ceLoc(c,P.x,P.z),d=Math.hypot(a[0]-K.Q[0],a[1]-K.Q[1]),r=CE_IN[0]+(d>.35&&d<1.5?.3*d:0);
  // stuck far from the door (a hedge, a car parked tight): he is put at it
  Object.assign(CE,{ph:'in',t:0,hold:0,r,a0:d<1.5?a:K.Q,h0:wrapA(P.h-c.h),cam:[P.x,P.z,P.h],oneT:CE_IN[3],fig:null,
    tot:r+(K.hand?CE_IN[1]:0)+CE_IN[2]+CE_IN[3]+CE_IN[4]+(K.s<0?CE_X:0),dc:c,ds:K.s});ceStep(0);
}
// the chain picks the car (takepark makes one from a parked car, a driver runs off) with its sounds held back; then back on foot.
// He goes to the door on his side of the car (the passenger door, then across, when he stands on the right), the other one if his is blocked
function ceEnter(){
  const ok=CS.ok;CS.ok=false;try{enterExit();}finally{CS.ok=ok;}
  if(player.mode!=='car')return;
  const c=player.car;player.mode='foot';player.car=null;personMesh.visible=true;
  if(Math.abs(c.speed)>.5)CE.coast=c;
  let s=ceLoc(c,player.x,player.z)[0]>=0?1:-1;if(ceBlocked(c,s)&&!ceBlocked(c,-s))s=-s;
  Object.assign(CE,{c,side:s,k:ceRoom(c,ceSpots(c,s)),t:0,bt:0,best:1e9,dopen:false,dh:null});CE.path=ceRoute(c,CE.k);
  const[qx,qz]=ceAt(c,...CE.k.Q);if(Math.hypot(qx-player.x,qz-player.z)<1.5&&CE.path.length<2)ceInStart();else CE.ph='walk';
}
// out by the driver's door, the passenger's if a building or a car is in the way; carsound's door sounds are left to the door itself
function ceOut(c){
  c.speed=0;const ok=CS.ok;CS.ok=false;try{enterExit();}finally{CS.ok=ok;}if(player.mode!=='foot')return;
  if(CS.ok&&snd)csShot('stop_p',snd.master,.5);
  const s=ceBlocked(c,1)&&!ceBlocked(c,-1)?-1:1;
  const K=ceRoom(c,ceSpots(c,s));
  Object.assign(CE,{ph:'out',c,side:s,k:K,t:0,hold:0,stood:0,oneT:CE_OUT[1],dc:c,ds:s,dopen:false,dh:null,fig:null,tot:(s<0?CE_X:0)+CE_OUT[0]+CE_OUT[1]+CE_OUT[2]+(K.hand?CE_OUT[3]:0)});
  player.x=c.x;player.z=c.z;player.h=c.h;player.speed=0;ceStep(0);
}
// one frame of a sequence: the figure's place (car frame), facing (relative to the car), lift, gait, seated (2: already sitting); null at the end
// (turning his back to the seat the short way, through facing the open door)
function ceInAt(t){const K=CE.k,s=K.s,r=CE.r,[,pl,st,si,sw]=CE_IN,T0=r+(K.hand?pl:0),T1=T0+st,T2=T1+si,T3=T2+sw,out=s*(Math.PI/2+CE_BACK),
    P=K.hand?K.P:{p:K.Q,h:K.hq},turn=t=>P.h+wrapA(out-P.h)*ceE((t-T0)/(st+.4*si));
  CE.dopen=(K.hand?t>=r:t>.08)&&t<CE.tot;CE.dh=K.hand&&t>=r&&t<T0?CE_PULL*ceE((t-r)/pl):null;CE.arm=K.hand?t<r?ceE(t/r):1-ceE((t-T0)/.15):0;
  if(t<r)return{p:ceL(CE.a0,P.p,ceE(t/r)),h:lerpAngle(CE.h0,P.h,ceE(t/r*1.3)),g:r>.3?.4:0};
  if(t<T0)return{p:P.p,h:P.h};
  if(t<T1)return{p:ceL(P.p,K.O,ceE((t-T0)/st)),h:turn(t),g:.45};
  if(t<T2){const u=ceE((t-T1)/si);return{p:ceL(K.O,K.S,u),h:turn(t),sit:1,lift:K.lift*u,tuck:u};}
  if(t<T3)return{p:K.S,h:lerpAngle(out,0,ceE((t-T2)/sw)),sit:1,lift:K.lift,tuck:1};
  if(t<CE.tot)return{p:ceL(K.S,K.D,ceE((t-T3)/CE_X)),h:0,sit:1,lift:K.lift,tuck:1};
  return null;}
function ceOutAt(t){const K=CE.k,s=K.s,x=s<0?CE_X:0,[sw,sd,st,pu]=CE_OUT,T1=x+sw,T2=T1+sd,T3=T2+st,T4=T3+(K.hand?pu:0),out=s*(Math.PI/2+CE_BACK),
    D=CE.c.g.userData.body.children[0].userData.doors,U=K.hand?K.U:{p:K.E,h:Math.atan2(K.E[0]-K.O[0],K.E[1]-K.O[1])};
  CE.dopen=t>=x&&t<T3;CE.dh=K.hand&&t>=T3&&t<T4?DOOR_OPEN-(DOOR_OPEN-CE_PUSH)*ceE((t-T3)/pu):null;CE.arm=K.hand?t<T4?ceE((t-T3+.15)/.15):1-ceE((t-T4)/.15):0;
  if(t<x)return{p:ceL(K.D,K.S,ceE(t/x)),h:0,sit:2,lift:K.lift,tuck:1};
  if(t<T1)return{p:K.S,h:lerpAngle(0,out,ceE((t-x)/sw)),sit:2,lift:K.lift,tuck:1};
  if(t<T2){const u=ceE((t-T1)/sd);if(!CE.stood){CE.stood=1;CE.one='sit_out';}return{p:ceL(K.S,K.O,u),h:out,lift:K.lift*(1-u),tuck:1-u};}
  // (round the door's edge: turning out of facing the seat through facing the car's front)
  if(t<T3){const u=ceE((t-T2)/st),v=1-u,C=K.hand?K.C:ceL(K.O,U.p,.5);
    return{p:[v*v*K.O[0]+2*u*v*C[0]+u*u*U.p[0],v*v*K.O[1]+2*u*v*C[1]+u*u*U.p[1]],h:out+(U.h-out)*Math.min(1,u*(K.hand?1:2)),g:.4};}
  // (pushing, then standing until the door has (nearly) shut, half a second at most)
  if(t<T4||K.hand&&t<T4+.5&&D&&D[s].a>.12)return{p:U.p,h:U.h};
  return null;}
// the figure follows the sequence; player.x/z/h (what the camera follows) glide from where he was to the car (in) or the car to
// where he ends (out), so the camera swings round once and smoothly instead of with every turn of the body
function ceStep(dt){
  const P=player,c=CE.c,inn=CE.ph==='in',Dd=c.g.userData.body.children[0].userData.doors;
  // he steps into the opening once the door is 85% open (opening by itself), or swings his legs out once it is half open
  const t0=inn?CE.k.hand?-1:CE.r:CE.k.s<0?CE_X:0,w=Dd&&CE.t>=t0&&CE.t<t0+.05&&(CE.hold+=dt)<.5&&Dd[CE.k.s].a<(inn?.85:.5)*DOOR_OPEN,T=CE.t+=w?0:dt,f=inn?ceInAt(T):ceOutAt(T);
  if(!f){if(inn)return ceSit(c);const F=CE.fig;CE.ph=null;CE.fig=null;CE.dopen=false;CE.dh=null;
    // (standing, with the gait he stepped out with dying away: walk0_)
    if(F){P.x=F.x;P.z=F.z;P.h=F.h;P.walk=F.ph;}P.speed=0;P.gait=CE.gt=F?F.g:0;return;}
  // with no room for his hand on the door, kept 30 cm clear of an open door's panel (doors.js doorOut)
  let[x,z]=ceAt(c,...f.p);if(!f.sit&&!CE.k.hand&&typeof doorOut==='function')[x,z]=doorOut(x,z,.3);
  const h=c.h+f.h,F=CE.fig,u=ceE(T/CE.tot),v=F&&dt>0?Math.hypot(x-F.x,z-F.z)/dt:0;
  // the gait as on foot for the speed he moves at: no stride frozen as he slows to a stop, none walking in place; the stride runs
  // backwards when he steps back
  CE.fig={x,z,h,a:f.h,p:f.p,lift:f.lift||0,g:Math.min(f.g||0,F?.5*v/3.3:P.gait||0),sit:f.sit||0,tuck:f.tuck||0,ph:F?F.ph+Math.hypot(x-F.x,z-F.z)*2.2*((x-F.x)*Math.sin(h)+(z-F.z)*Math.cos(h)<0?-1:1):P.walk};
  const K=CE.k,[ex,ez]=inn?[c.x,c.z]:ceAt(c,...K.hand?K.U.p:K.E),eh=inn?c.h:c.h+(K.hand?K.U.h:Math.atan2(K.E[0]-K.O[0],K.E[1]-K.O[1])),
    [sx,sz,sh]=inn?CE.cam:[c.x,c.z,c.h];
  P.x=sx+(ex-sx)*u;P.z=sz+(ez-sz)*u;P.h=lerpAngle(sh,eh,u);
  // (the walk's bob and lean die away)
  CE.bob=(CE.bob||0)*Math.exp(-10*dt);
  P.speed=P.gait=CE.v=CE.vv=CE.w=CE.wv=0;personMesh.position.set(x,GY(x,z)+CE.fig.lift+CE.bob,z);personMesh.rotation.y=h;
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
    const P=player,r0=CE.roll;CE.roll=0;
    if(CE.ph==='stop'||CE.ph&&CE.ph!=='bail'&&(P.mode!=='foot'||!world.cars.includes(CE.c)||fight.pDown>0||fight.pStag>0)){CE.ph=null;CE.fig=null;CE.dopen=false;CE.dh=null;}
    if(CE.ph==='bail'){
      if(fight.pDown>0){w0(dt);const k=Math.exp(-2.5*dt);if(!nudge(P,CE.vx*dt,CE.vz*dt))CE.vx=CE.vz=0;CE.vx*=k;CE.vz*=k;ceCollide();return;}
      P.hp=CE.hp;fight.hurtT=pedClock;CE.ph=null;}
    // (the lean into the turn the walk to the door ended with dies away)
    if(CE.ph==='in'||CE.ph==='out'){CE.roll=Math.abs(r0)>.002?r0*Math.exp(-10*dt):0;return ceStep(dt);}
    const x0=P.x,z0=P.z,h0=P.h,k0=P.walk;
    // the take-off push reaches the held speed: jump.js reads player.speed when the crouch ends
    if(JUMP.pre>0&&CE.ph!=='walk'){const s=ceKeys()[0];if(Math.abs(s)>Math.abs(P.speed))P.speed=s;}
    w0(dt);
    if(P.mode!=='foot'||fight.pDown>0||JUMP.air){CE.v=P.speed;CE.vv=CE.w=CE.wv=0;return;}
    let ts,tw;
    if(CE.ph==='walk'){
      const c=CE.c,last=CE.path.length<2,[dx,dz]=ceAt(c,...CE.path[0]),ex=dx-x0,ez=dz-z0,d=Math.hypot(ex,ez),err=wrapA(Math.atan2(ex,ez)-h0);
      CE.t+=dt;if(d<CE.best-.1){CE.best=d;CE.bt=CE.t;}
      if(last&&d<.3){P.x=x0;P.z=z0;P.h=h0;CE.roll=r0;ceInStart();return;}
      if(!last&&d<.5){CE.path.shift();CE.best=1e9;CE.bt=CE.t;}
      if(CE.t-CE.bt>.8||CE.t>8){P.x=x0;P.z=z0;P.h=h0;CE.roll=r0;ceInStart();return;}
      ts=(down('ShiftLeft','ShiftRight')?6:4)*(last?clamp(d/.8,.3,1):1)*(Math.abs(err)<1?1:Math.abs(err)<1.6?.3:0);tw=clamp(err*8,-8,8);
    }else{
      [ts,tw]=ceKeys();
    }
    const surge=ts>3.4&&CE.v<ts;
    ceSpr('v',ts,surge?9:10.2,surge?.3:1,dt);ceSpr('w',tw,11,1,dt);
    P.h=h0+CE.w*dt;P.speed=CE.v;P.x=x0+Math.sin(P.h)*CE.v*dt;P.z=z0+Math.cos(P.h)*CE.v*dt;ceCollide();
    const a=Math.abs(CE.v);P.walk=k0+a*dt*2.2;P.gait=a<.05?0:a<=3.3?.5*a/3.3:Math.min(1,.5+.4*(a-3.3)/3.7);
    if(CE.gt){P.gait=Math.max(P.gait,CE.gt);CE.gt=CE.gt>.005?CE.gt*Math.exp(-8*dt):0;}
    CE.bob=Math.abs(Math.sin(P.walk))*.05*(a>.3?1:0);personMesh.position.set(P.x,GY(P.x,P.z)+CE.bob,P.z);personMesh.rotation.y=P.h;
    CE.roll=clamp(-.01*CE.w*CE.v,-.3,.3);
  };}
// the figure the sequences pose, or the player at the wheel while he drives
const ceGeom0=ceGeom;
const ceFig=()=>(CE.ph==='in'||CE.ph==='out')&&CE.fig||CE.drv;
// at the wheel: the cabin shows through the glass, so he sits in the driver's seat (the seat the walk-in ends on), seated clip with
// the legs in the footwell, carried by the body's sway, ducked under the roof as on the way in; not in the top-down view.
// The seat from the door cut's numbers (doors.js, without cutting this car: a dent of an uncut car copies its body and fixCar puts
// the shared one back), else carentry's own; worked out once per car and cut
// the car body's world matrix as the car stands now: a partial update (three r187 with perf2) leaves a child of a moved group a frame
// behind (at 50 km/h he sat 22 cm back); flagged so the scene update still carries the body's children along
function ceBodyM(c){const b=c.g.userData.body.children[0];c.g.updateWorldMatrix(true,false);
  for(let o=b.parent;;o=b){if(o!==c.g){o.updateMatrix();o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix);o.matrixWorldNeedsUpdate=true;}if(o===b)break;}
  return b;}
{const h0=hidePed,_p=new THREE.Vector3();hidePed=function(i){const c=player.car,F=c&&c.g&&c.g.userData.car2;
  if(i!==PLAYER_I||player.mode!=='car'||!F||!F.cars4||CE.ph&&CE.ph!=='stop'||camMode===1||!CHAR.ready){if(i===PLAYER_I)CE.drv=null;return h0(i);}
  const b=ceBodyM(c),dd=b.userData.doors;let R=CE.dr;
  if(!R||R.c!==c||R.dd!==dd){const G=typeof DOORS!=='undefined'&&DOORS.geom?DOORS.geom(c):ceGeom0(c),Z=ceSeat(c,G),W=Z.wheel;
    R=CE.dr={c,b,dd,G,Z,p:[Z.seat.x,Z.seat.z],a:0,x:0,z:0,h:0,lift:clamp(G.H*.32-.45,0,.45),g:0,sit:2,tuck:1,ph:0,
      W0:new THREE.Matrix4().compose(new THREE.Vector3(W.x,W.y,W.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(W.tilt,0,0)),new THREE.Vector3(1,1,1))};}
  const p=_p.set(R.Z.seat.x,R.lift,R.Z.seat.z).applyMatrix4(b.matrixWorld);R.x=p.x;R.z=p.z;R.h=c.h;CE.drv=R;
  if(pedMesh[1].visible)CHAR.use[PLAYER_I]=1;poseAt(PLAYER_I,PLAYER_LOOK,p.x,p.z,c.h,0,p.y-GY(p.x,p.z),0,0,false,0,null);};}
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
// lean about the feet; seated: hips on the cushion, feet on the footwell floor, hands round the wheel's rim; the near hand on the
// door's rear edge. The MakeHuman body when it has the player, else the mannequin itself
{const t0=charTick,V=()=>new THREE.Vector3(),_ca=V(),_cb=V(),_cc=V(),_cd=V(),_ce=V(),_cf=V(),_cg=V(),_ch=V(),_ci=V(),_cj=V(),_ck=V(),_cl=V(),
  _hp=[V(),V()],_hr=[V(),V()],_ha=[V(),V()],_tq=new THREE.Quaternion(),_tq2=new THREE.Quaternion(),_tq3=new THREE.Quaternion(),_ci0=new THREE.Matrix4(),_cw=new THREE.Matrix4(),
  CE_FING=['index','middle','ring','pinky'],CE_FB5=['index','middle','ring','pinky','thumb'],CE_SIDE=[['_l',1,0],['_r',-1,1]],CE_CURL=[['01',1],['02',1.1],['03',.7]],CE_THUMB=[['01',.2],['02',.5],['03',.5]],
  CE_DUCK=[['spine_01',.3],['spine_02',.3],['spine_03',.25],['neck_01',.15]],CE_FB=[1,2,3].flatMap(j=>[...CE_FING,'thumb'].flatMap(n=>[n+'_0'+j+'_l',n+'_0'+j+'_r'])),
  // two bones reaching: c's origin (wrist, ankle) to T, the middle joint (elbow, knee) bent towards pole
  ik=(a,b,c,T,pole,w)=>{const A=_ca.setFromMatrixPosition(a.matrixWorld),l1=A.distanceTo(_cb.setFromMatrixPosition(b.matrixWorld)),l2=_cb.distanceTo(_cc.setFromMatrixPosition(c.matrixWorld)),
      u=_cd.copy(T).sub(A),d=clamp(u.length(),Math.abs(l1-l2)+1e-3,l1+l2-1e-4);u.normalize();
      const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),E=_cf.copy(A).addScaledVector(u,x).addScaledVector(_ce.copy(pole).addScaledVector(u,-pole.dot(u)).normalize(),h);
      mhAim(a,b,_cg.copy(E).sub(A).normalize(),w);mhAim(b,c,_cg.copy(T).sub(_cb.setFromMatrixPosition(b.matrixWorld)).normalize(),w);},
  // the palm's side of a hand (the knuckles' line crossed with the hand's length; mirrored on the left)
  palm=(B,r,a,o)=>o.setFromMatrixPosition(B['index_01'+r].matrixWorld).sub(_cl.setFromMatrixPosition(B['pinky_01'+r].matrixWorld)).cross(a).multiplyScalar(r==='_r'?1:-1).normalize(),
  // once per body and car: hip joints over the lowest hip vertex, ankles over the lowest sole vertex, head top over its bone; and the
  // cushion under the hips when over 2 cm below the seat number (a download's the cut could not read), no deeper than 15 cm (the floor
  // through a gap)
  _rc=new THREE.Raycaster(),
  solve=(o,B,b,key,one)=>{const I=_ci0.copy(b.matrixWorld).invert(),v=V(),S=key.Z.seat,cab=key.dd&&key.dd.cabin;
    if(cab){let cy=-9;cab.updateMatrixWorld();for(const[dx,dz]of[[0,0],[.04,0],[-.04,0],[0,.04],[0,-.04]]){_rc.set(v.set(S.x+dx,S.y+.3,S.z+dz).applyMatrix4(b.matrixWorld),_cd.set(0,-1,0).transformDirection(b.matrixWorld));
        _rc.far=.45;const h=_rc.intersectObject(cab,false)[0];if(h)cy=Math.max(cy,h.point.applyMatrix4(I).y);}
      key.cy=cy>-9&&cy<S.y-.02?cy:null;key.cg=cab.geometry;}
    if(!o.userData.ceV){const L=[];o.traverse(m=>{if(!m.isSkinnedMesh||(one?m!==one:!m.visible))return;const si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,bs=m.skeleton.bones;
        for(let i=0;i<si.count;i++){let k=0;for(let j=1;j<4;j++)if(sw.getComponent(i,j)>sw.getComponent(i,k))k=j;const n=bs[si.getComponent(i,k)].name;
          const g=/^(pelvis|thigh_[lr])$/.test(n)?0:/^(foot|ball)_l$/.test(n)?1:/^(foot|ball)_r$/.test(n)?2:/^head$/i.test(n)?3:-1;if(g>=0)L.push([m,i,g]);}});o.userData.ceV=L;}
    const H=_ca.setFromMatrixPosition(B.thigh_l.matrixWorld).add(_cb.setFromMatrixPosition(B.thigh_r.matrixWorld)).multiplyScalar(.5).applyMatrix4(I),lo=[9,9,9,-9];
    for(const[m,i,g]of o.userData.ceV){m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).applyMatrix4(I);if(g===3)lo[3]=Math.max(lo[3],v.y);else if(g||Math.hypot(v.x-H.x,v.z-H.z)<.15)lo[g]=Math.min(lo[g],v.y);}
    const fy=n=>_cc.setFromMatrixPosition(B[n].matrixWorld).applyMatrix4(I).y;
    if(lo[0]<9)o.userData.ceHp=H.y-lo[0];if(lo[1]<9&&lo[2]<9)o.userData.ceSole=(fy('foot_l')-lo[1]+fy('foot_r')-lo[2])/2;
    const hd=B.Head||B.head;if(hd&&lo[3]>-9)o.userData.ceHt=lo[3]-_cc.setFromMatrixPosition(hd.matrixWorld).applyMatrix4(I).y;o.userData.ceK=key;};
  charTick=function(){
    t0();const st=CHAR.ready&&CHAR.list[PLAYER_I];if(!st||!st.o.visible)return;
    const e=MH.on&&MH.on[PLAYER_I],m=e&&e.st===st,o=m?e.o:st.o,B=m?e.bone:st.bone,U=o.userData;
    // fingers: no clip moves them, so they go back to their rest every frame before the grip
    if(U.ceF0&&U.ceCurl){for(const[b,q]of U.ceF0)b.quaternion.copy(q);U.ceCurl=false;}
    if(CE.roll){o.rotation.z=CE.roll;o.updateMatrixWorld(true);}
    const F=ceFig();
    if(!F){U.ceDk=U.ceGw=null;return;}
    const c=F.c||CE.c,K=F===CE.drv?F:CE.k,Z=K.Z,b=F===CE.drv?F.b:ceBodyM(c),M=b.matrixWorld,w=F===CE.drv?1:F.tuck,R=CE.dr&&CE.dr.c===c?CE.dr:null,
      dt=clamp(pedClock-(U.ceClk??pedClock),0,.1);U.ceClk=pedClock;
    // hips over the seat point (the figure's place on the way in and out), the lowest hip vertex on the cushion
    if(w>0&&B.thigh_l&&B.thigh_r){
      const H=_ca.setFromMatrixPosition(B.thigh_l.matrixWorld).add(_cb.setFromMatrixPosition(B.thigh_r.matrixWorld)).multiplyScalar(.5);
      // turned with the body about the figure's origin (worked out, so the skeleton is updated once)
      if(F===CE.drv){b.getWorldQuaternion(_tq);H.sub(o.position).applyQuaternion(_tq2.copy(o.quaternion).invert().premultiply(_tq)).add(o.position);o.quaternion.copy(_tq);}
      o.position.addScaledVector(_cc.set(F.p[0],(R&&R.cy||Z.seat.y)+(U.ceHp??.1),F.p[1]).applyMatrix4(M).sub(H),w);o.updateMatrixWorld(true);}
    // in the seat with the legs in (at the wheel, and swinging in or out) the trunk leans back 17 degrees from upright (the seated
    // clip leans forward), the neck brings the face back level: rw, in as the legs swing in and out as they swing out
    const rw=F.sit?clamp(1-Math.abs(F.a)/(Math.PI/2+CE_BACK),0,1)*F.tuck:0;
    if(rw>0&&B.spine_01&&B.neck_01){const v=_ca.setFromMatrixPosition(B.neck_01.matrixWorld).sub(_cb.setFromMatrixPosition(B.spine_01.matrixWorld)),
        d=-.3-Math.atan2(v.x*Math.sin(F.h)+v.z*Math.cos(F.h),v.y),ax=_cc.set(Math.cos(F.h),0,-Math.sin(F.h));
      mhTurn(B.spine_01,_tq.setFromAxisAngle(ax,d),rw);mhTurn(B.neck_01,_tq.setFromAxisAngle(ax,-d*.6),rw);}
    if(B.Head||B.head){
      // duck under the roof while the head is over it (from 15 cm outside its edge, in full from 5 cm): in the seat sit lower first (2.5 cm
      // at most), then bend the spine and neck until the top of the head clears it; in the seat 3 cm under the headliner (its
      // underside is 5 cm under the shell's top). He bends towards the car's side, out from under the roof, whichever way he faces, and
      // less as his legs swing in, not at all at the wheel: bent forward as he turned to the front, his head went under the lower roof
      // towards the windscreen, the bend reached its limit and the hips sank up to 13 cm into the seat in the leg swing (and 4 cm more at
      // the wheel than with no bend). Kept on the body and eased (slower out of the duck than into it), so no change of phase or zone
      // snaps the head
      let dy=0;const G=F.G||CE.k.G,wt=G.wt,hd=B.Head||B.head,ax=_ca.set(Math.sin(c.h),0,Math.cos(c.h)).multiplyScalar(F.p[0]<0?1:-1),over=()=>{
        hd.getWorldPosition(_cb);_cb.y-=dy;const dx=_cb.x-c.x,dz=_cb.z-c.z,sh=Math.sin(c.h),ch=Math.cos(c.h),a=dx*ch-dz*sh,bb=dx*sh+dz*ch;
        return(_cb.y+(U.ceHt??.18)-c.g.position.y-ceCeil(c,a,bb,G)+.05+.04*rw)*clamp((wt+.15-Math.abs(a))/.1,0,1);};
      let ex=over(),tot=0;
      if(ex>0&&rw>0){dy=Math.min(ex,.025*rw);ex=over();}
      // the bend that just clears the roof, to 1 mm: stepped on until past it, then false position between too little and too much.
      // The steps alone overshot by up to 5 cm and took one more or one fewer from frame to frame, so sitting facing out the bend
      // jumped up to 9 degrees a frame and the head shook. Steps of .25 rad at most, so the first root is the one found
      const mx=1.6*(1-rw),bend=th=>{for(const[n,f]of CE_DUCK)if(B[n])mhTurn(B[n],_tq.setFromAxisAngle(ax,(th-tot)*f),1);tot=th;ex=over();};
      let lo=0,el=ex,hi=-1,eh=0,sd=0;
      for(let k=0;k<16&&(ex>.001||hi>=0&&ex<-.001);k++){
        if(hi<0){if(tot>=mx)break;lo=tot;el=ex;bend(Math.min(tot+Math.acos(clamp(1-ex/.85,-1,1)),tot+.25,mx));if(ex<0){hi=tot;eh=ex;}continue;}
        bend(lo+(hi-lo)*el/(el-eh));
        if(ex>0){lo=tot;el=ex;if(sd>0)eh/=2;sd=1;}else{hi=tot;eh=ex;if(sd<0)el/=2;sd=-1;}}
      // in the seat, what the roof still lacks he sinks into the cushion (a built seat too high for him; bent further he lay on the wheel)
      F.sink=ex>0&&F.sit?ex:0;dy+=F.sink;
      // (a new car or a figure that was not there: at once)
      let D=U.ceDk;if(!D||D.c!==c)D=U.ceDk={c,b:tot,y:dy};
      D.b+=clamp(tot-D.b,-4*dt,12*dt);D.y+=clamp(dy-D.y,-.6*dt,2*dt);
      if(D.b!==tot)for(const[n,f]of CE_DUCK)if(B[n])mhTurn(B[n],_tq.setFromAxisAngle(ax,(D.b-tot)*f),1);
      if(D.y){o.position.y-=D.y;o.updateMatrixWorld(true);}
    }
    // legs: each foot on the floor ahead of its hip (the right one 5 cm further, on the throttle; drawn in while he faces sideways, so
    // they swing through the opening and not the door), knee up and forward, toes a little up
    if(F.tuck>0&&B.thigh_l&&B.calf_l&&B.foot_l){const I=_ci0.copy(M).invert(),fs=Math.sin(F.a),fc=Math.cos(F.a),dd=b.userData.doors,
        H=_ch.setFromMatrixPosition(B.thigh_l.matrixWorld).add(_ci.setFromMatrixPosition(B.thigh_r.matrixWorld)).multiplyScalar(.5).applyMatrix4(I),
        R=.88*(B.thigh_l.getWorldPosition(_ca).distanceTo(B.calf_l.getWorldPosition(_cb))+_cb.distanceTo(B.foot_l.getWorldPosition(_cc))),
        pole=_cj.set(fs,1,fc).transformDirection(M),sole=_ck.set(fs*.94,-.34,fc*.94).transformDirection(M);
      for(const[r,sx]of CE_SIDE){const t=B['thigh'+r],k=B['calf'+r],f=B['foot'+r],g=B['ball'+r];if(!t||!k||!f)continue;
        const d=(R+(sx<0?.05:0))*fc*fc+.3*fs*fs,T=_cl.set(H.x+fs*d+fc*sx*.11,Z.floor+(U.ceSole??.08),Math.min(H.z+fc*d-fs*sx*.11,Z.footZ));
        // and 15 cm behind the door, open or shut, along its length (the toes further when they point at it), less over the last 15 cm
        // at its free end; at the hinge end the push fades as the foot comes 30 cm inboard of the hinge, so it does not switch off as
        // the foot swings round it into the footwell
        if(dd){const ds=F===CE.drv?1:CE.k.s,a=dd[ds].a,ux=Math.sin(a),uz=-Math.cos(a),qx=ds*T.x-dd.hx,qz=T.z-dd.box.zF,q=qx*ux+qz*uz,
            e=(.15+.25*Math.max(0,ds*fs*Math.cos(a)+fc*ux)+qx*Math.cos(a)+qz*ux)*clamp((qx+.3)/.3,0,1)*clamp((dd.L+.1-q)/.15,0,1);
          if(e>0){T.x-=ds*e*Math.cos(a);T.z-=e*ux;}
          // and 10 cm inside the shell's side at the heel and the toes (the wheel arch narrows the footwell)
          // (from 30 cm outside the side, so the foot is drawn in over the sill and not snapped 10 cm in the frame it crosses it)
          const fh=dd.S.field.hx,w=Math.min(fh(T.z,T.y)??9,fh(T.z+fc*.15,T.y)??9),p=Math.abs(T.x)-w+.1;if(w<9&&p>0&&p<.4)T.x-=Math.sign(T.x)*Math.min(p,.4-p);}
        ik(t,k,f,T.applyMatrix4(M),pole,F.tuck);if(g)mhAim(f,g,sole,F.tuck);}}
    // at the wheel: palms on the rim at ten to two, turning with it (the hands stop following at 1.1 rad rather than cross the
    // forearms), elbows down and out, fingers round the rim; the head turns a little with the steering. Taken up over .2 s once he
    // sits, let go over .2 s from E on the way out (while the door opens) and before he has turned 70 degrees from the wheel
    const gl=U.ceGw=F===CE.drv?Math.min(1,U.ceGw==null?1:U.ceGw+dt/.2):CE.ph==='out'?Math.max(0,(U.ceGw??0)-dt/.2):0,
      gw=Math.min(ceE(gl),CE.ph==='out'?1-ceE(Math.abs(F.a)/1.2):1);
    if(gw>0&&R){const W=R.Z.wheel,Mw=_cw.multiplyMatrices(M,R.W0),dd=b.userData.doors,
        wa=dd&&dd.wa!=null?dd.wa:-clamp(c.steer||0,-1,1)*(typeof DOORS!=='undefined'&&DOORS.wheelTurn||1.3),th=clamp(wa,-1.1,1.1);
      if(B.index_01_l&&!U.ceF0)U.ceF0=CE_FB.filter(n=>B[n]).map(n=>[B[n],B[n].quaternion.clone()]);
      // the wrist targets first: a rim beyond his reach (a far wheel, a hand at full lock) brings the shoulders forward
      // (again until in reach: the shoulder does not move straight at a hand up at full lock)
      let tot=0;for(let k=0,lean;k<4;k++){lean=0;
      for(const[r,sx,i]of CE_SIDE){const u=B['upperarm'+r],l=B['lowerarm'+r],hd=B['hand'+r],mi=B['middle_01'+r];if(!u||!l||!hd)continue;
        const al=Math.PI/2-sx*Math.PI/3+th,rad=_hr[i].set(Math.cos(al),Math.sin(al),0),P=_hp[i].copy(rad).multiplyScalar(W.r).applyMatrix4(Mw);rad.transformDirection(Mw);
        const a=_ha[i].set(0,0,1).transformDirection(Mw).addScaledVector(rad,.2).normalize(),hl=mi?hd.getWorldPosition(_ca).distanceTo(mi.getWorldPosition(_cb)):.08;
        P.addScaledVector(rad,.029).addScaledVector(a,-.6*hl);
        lean=Math.max(lean,_ca.setFromMatrixPosition(u.matrixWorld).distanceTo(P)-_cb.setFromMatrixPosition(l.matrixWorld).distanceTo(_ca)-_cb.distanceTo(_cc.setFromMatrixPosition(hd.matrixWorld))+.01);}
      if(!(lean>0&&B.spine_02&&tot<.5))break;const d=Math.min(.5-tot,lean/.4);tot+=d;mhTurn(B.spine_02,_tq.setFromAxisAngle(_cc.set(1,0,0).transformDirection(M),d),1);}
      if(tot&&gw<1)mhTurn(B.spine_02,_tq.setFromAxisAngle(_cc.set(1,0,0).transformDirection(M),(gw-1)*tot),1);
      for(const[r,sx,i]of CE_SIDE){const u=B['upperarm'+r],l=B['lowerarm'+r],hd=B['hand'+r],mi=B['middle_01'+r];if(!u||!l||!hd)continue;
        const rad=_hr[i],a=_ha[i];
        ik(u,l,hd,_hp[i],_cl.set(sx*.3,-1,-.4).transformDirection(M),gw);
        // the mannequin has no fingers to aim the hand by: its palm is 4.8 cm on along the forearm
        if(!mi){_ca.copy(_hp[i]).addScaledVector(a,.048).sub(_cb.setFromMatrixPosition(hd.matrixWorld).sub(_cc.setFromMatrixPosition(l.matrixWorld)).normalize().multiplyScalar(.048));
          ik(u,l,hd,_ck.copy(_ca),_cl.set(sx*.3,-1,-.4).transformDirection(M),gw);continue;}
        mhAim(hd,mi,a,gw);
        a.setFromMatrixPosition(mi.matrixWorld).sub(_ca.setFromMatrixPosition(hd.matrixWorld)).normalize();
        if(!B['index_01'+r]||!B['pinky_01'+r])continue;
        palm(B,r,a,_cd).addScaledVector(a,-_cd.dot(a)).normalize();rad.negate().addScaledVector(a,-rad.dot(a)).normalize();mhTurn(hd,_tq.setFromUnitVectors(_cd,rad),gw);
        a.setFromMatrixPosition(mi.matrixWorld).sub(_ca.setFromMatrixPosition(hd.matrixWorld)).normalize();const p=palm(B,r,a,_cd);
        // (each joint turned in its parent's frame along the chain, the hand updated once)
        hd.getWorldQuaternion(_tq3);
        for(const f of CE_FB5){const k1=B[f+'_01'+r];if(!k1)continue;_ce.setFromMatrixColumn(k1.matrixWorld,1).cross(p).normalize();_tq2.copy(_tq3);
          for(const[j,g]of f==='thumb'?CE_THUMB:CE_CURL){const J=B[f+'_'+j+r];if(!J)break;
            J.quaternion.premultiply(_tq.setFromAxisAngle(_cf.copy(_ce).applyQuaternion(_tq2.invert()),g*gw));_tq2.invert().multiply(J.quaternion);}}
        hd.updateMatrixWorld(true);
        U.ceCurl=!!U.ceF0;}
      const hd=B.Head||B.head;if(hd)mhTurn(hd,_tq.setFromAxisAngle(_ca.set(0,1,0),clamp(c.steer||0,-1,1)*.3),gw);}
    if(F===CE.drv){
      // (the mannequin by its body mesh alone: its outfit parts are hidden once a MakeHuman body has had him)
      // (again when the download's interior replaces the built cabin)
      if((U.ceK!==F||F.dd&&F.cg!==F.dd.cabin.geometry)&&B.thigh_l)solve(o,B,b,F,m?null:o.getObjectByProperty('isSkinnedMesh',true));
      return;}
    // the near hand on the door's rear edge where the door stands now (K.T turned with it), the elbow bent; out of reach, the trunk
    // leans towards it, 6 degrees at most
    if(!(CE.arm>0&&(CE.ph==='in'||CE.ph==='out')))return;
    const r=K.s>0?'_r':'_l',u=B['upperarm'+r],l=B['lowerarm'+r],hd=B['hand'+r],mi=B['middle_01'+r];if(!u||!l||!hd)return;
    const q=ceRot(K,K.T,b.userData.doors[K.s].a),T=_cl.set(q[0],K.ty,q[1]).applyMatrix4(M),hl=mi?hd.getWorldPosition(_ca).distanceTo(mi.getWorldPosition(_cb)):.08,
      ln=_ci.setFromMatrixPosition(l.matrixWorld).distanceTo(_ca.setFromMatrixPosition(u.matrixWorld))+_ci.distanceTo(_cb.setFromMatrixPosition(hd.matrixWorld)),
      d=_ch.copy(T).sub(_ca.setFromMatrixPosition(u.matrixWorld)),far=d.length()-hl-.03-ln+.03;
    if(far>0&&B.spine_01)mhTurn(B.spine_01,_tq.setFromAxisAngle(_ci.set(d.z,0,-d.x).normalize(),Math.min(.1,far/.45)*CE.arm),1);
    T.addScaledVector(_ch.copy(T).sub(_ca.setFromMatrixPosition(u.matrixWorld)).normalize(),-hl-.03);
    ik(u,l,hd,T,_cj.set(0,-1,0),CE.arm);if(mi)mhAim(hd,mi,_ch,CE.arm);
  };}
