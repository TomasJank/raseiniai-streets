// ---------- climb: Space at a ledge, car, wall or low roof climbs onto it, at a fence vaults it; walking about up there (add_climb.py) ----------
// One local height field, baked on demand (a jump, a climb, standing up high): worldGroup drawn top-down over 12.8 m at 0.1 m into
// a float target, each cell the highest surface below CLB.cap (4 m over the feet at bake time) and its normal. Anything taller is
// cut off, so a tree canopy over a shed roof is open air; buildings taller than the cap block from their outline. Cars are boxes
// with a bonnet/roof/boot profile instead (they move, parked ones are InstancedMesh2). Thin fences hardly show from above: their
// height comes from a front view rendered when a climb is tried at one.
// CLB.e is how high the player stands over the ground (GY + world.surf); the jump's own JUMP.y is measured from there, so jumping,
// landing and walking off an edge reuse jump.js and steps.js.
const CLB={N:128,C:.1,H:null,Ny:null,i0:0,j0:0,cap:-1e9,w:null,e:0,ce:0,car:null,cx:0,cz:0,ch:0,lx:0,lz:0,mv:null,cf:0,cr:0,fa:0,land:0,drop:0,clips:null};
const CLB_UP=.55,CLB_REACH=2.2,CLB_OVER=2,CLB_CAR={hw:.92,zf:2.17,zb:-2.17,H:1.45};
const cbG=(x,z)=>GY(x,z)+world.surf(x,z);
function clMat(){return new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uCap:{value:0}},
  vertexShader:`#include <common>
#include <batching_pars_vertex>
varying float vY,vN;
void main(){
#include <batching_vertex>
vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_BATCHING
p=batchingMatrix*p;n=mat3(batchingMatrix)*n;
#endif
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 w=modelMatrix*p;n=mat3(modelMatrix)*n;vY=w.y;vN=dot(n,n)>0.?normalize(n).y:1.;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:'uniform float uCap;varying float vY,vN;void main(){if(vY>uCap)discard;gl_FragColor=vec4(vY,vN,1.,1.);}'});}
// worldGroup through cam into a w x h float target: rgba = world y, normal y, covered, 1
function clDraw(cam,w,h,cap){
  const R=CLB.rts||(CLB.rts={}),k=w+'x'+h;
  const o=R[k]||(R[k]={rt:new THREE.WebGLRenderTarget(w,h,{type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true}),b:new Float32Array(w*h*4)});
  const m=CLB.mat||(CLB.mat=clMat()),sv=[];m.uniforms.uCap.value=cap;
  worldGroup.traverse(q=>{if(!q.isMesh&&!q.isPoints&&!q.isLine&&!q.isSprite)return;sv.push([q,q.material,q.visible]);
    if(!q.isMesh||q.isSkinnedMesh||q.type==='InstancedMesh2')q.visible=false;else q.material=m;});
  const was=renderer.getRenderTarget(),cc=new THREE.Color(),ca=renderer.getClearAlpha(),sa=renderer.shadowMap.autoUpdate;
  renderer.getClearColor(cc);renderer.setClearColor(0,0);renderer.shadowMap.autoUpdate=false;
  try{renderer.setRenderTarget(o.rt);renderer.clear();renderer.render(worldGroup,cam);renderer.readRenderTargetPixels(o.rt,0,0,w,h,o.b);}
  finally{renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);renderer.shadowMap.autoUpdate=sa;for(const[q,mt,v]of sv){q.material=mt;q.visible=v;}}
  return o.b;
}
function clBake(x,z,y){
  const N=CLB.N,C=CLB.C,S=N*C;CLB.i0=Math.floor(x/C)-N/2;CLB.j0=Math.floor(z/C)-N/2;CLB.cap=y+4;
  const cam=CLB.cam||(CLB.cam=new THREE.OrthographicCamera(-S/2,S/2,S/2,-S/2,.5,60)),cx=(CLB.i0+N/2)*C,cz=(CLB.j0+N/2)*C;
  cam.up.set(0,0,-1);cam.position.set(cx,CLB.cap+1,cz);cam.lookAt(cx,CLB.cap,cz);cam.updateMatrixWorld();
  const b=clDraw(cam,N,N,CLB.cap),H=CLB.H||(CLB.H=new Float32Array(N*N)),Ny=CLB.Ny||(CLB.Ny=new Float32Array(N*N));
  for(let u=0;u<N;u++)for(let v=0;v<N;v++){const o=(v*N+u)*4,k=u*N+N-1-v;H[k]=b[o+2]>.5?b[o]:-1e9;Ny[k]=b[o+1];}
  CLB.w=world;CLB.n=(CLB.n||0)+1;
}
const cbK=(x,z)=>{const i=Math.floor(x/CLB.C)-CLB.i0,j=Math.floor(z/CLB.C)-CLB.j0;return i<0||j<0||i>=CLB.N||j>=CLB.N?-1:i*CLB.N+j;};
const clIn=(x,z,m)=>CLB.w===world&&!!CLB.H&&cbK(x-m,z-m)>=0&&cbK(x+m,z+m)>=0;
const clF=(x,z)=>{const k=CLB.w===world&&CLB.H?cbK(x,z):-1;return k<0?-1e9:CLB.H[k];};
function clEnsure(x,z,y){if(!clIn(x,z,3.5)||y+3>CLB.cap||y+6<CLB.cap)clBake(x,z,y);}
// top of a car's body at x,z (absolute), or null outside it
function clCarTop(o,x,z){
  const d=o.g?susOf(o):CLB_CAR,s=Math.sin(o.h),c=Math.cos(o.h),dx=x-o.x,dz=z-o.z,u=dx*s+dz*c,w=Math.abs(dx*c-dz*s);
  if(w>d.hw||u>d.zf||u<d.zb)return null;
  let k;
  if(d.H>1.75)k=u>d.zf*.7?.62:1;
  else k=u>d.zf*.45?.68:u>d.zf*.12?.68+.32*(d.zf*.45-u)/(d.zf*.33):u>=d.zb*.5?1:u>=d.zb*.75?1-.28*(u-d.zb*.5)/(d.zb*.25):.72;
  if(w>d.hw*.8&&k>.7)k=.7;
  return(o.g?o.g.position.y:o.y)+d.H*k;
}
function clCarAt(x,z){
  let r=null,y=-1e9;
  for(const L of[world.cars,CLB.pn(x,z)])for(const o of L){if((o.x-x)**2+(o.z-z)**2>9)continue;const t=clCarTop(o,x,z);if(t!==null&&t>y){y=t;r=o;}}
  return r&&{o:r,y};
}
// a car whose body is all below the feet: the capsule push lets him stand on it
function clUnder(o){
  const P=player,d=o.g?susOf(o):CLB_CAR,s=Math.sin(o.h),c=Math.cos(o.h),dx=P.x-o.x,dz=P.z-o.z;
  const u=clamp(dx*s+dz*c,d.zb,d.zf),w=clamp(dx*c-dz*s,-d.hw,d.hw),t=clCarTop(o,o.x+s*u+c*w,o.z+c*u-s*w);
  return t!==null&&t<CLB.fa+.05;
}
// what stands at x,z: the field where it is over the ground, a car, else the ground g
function clTop(x,z,g){let t=clF(x,z);if(t<g+.2)t=g;const c=clCarAt(x,z);return c&&c.y>t?c.y:t;}
// the surface he stands on at x,z: the highest no higher than lim; CLB.sc gets the car when it is one
function clSup(x,z,lim){
  const g=cbG(x,z),f=clF(x,z);let s=g;CLB.sc=null;
  if(f>g+.2&&f<=lim)s=f;
  const c=clCarAt(x,z);if(c&&c.y<=lim&&c.y>s){s=c.y;CLB.sc=c.o;}
  return s;
}
// a body of radius r at x,z touches something higher than lim: a car, or (fld) a field cell up to head height (higher ones are
// overhead: canopies, shelter roofs, balconies), or a building outline with no roof at or under lim there
function clBlocked(x,z,lim,fld=true,r=.22){
  const C=CLB.C,N=CLB.N,g=cbG(x,z);
  if(fld&&CLB.H&&CLB.w===world)for(let i=Math.floor((x-r)/C);i<=Math.floor((x+r)/C);i++)for(let j=Math.floor((z-r)/C);j<=Math.floor((z+r)/C);j++){
    const a=i-CLB.i0,b=j-CLB.j0;if(a<0||b<0||a>=N||b>=N)continue;const h=CLB.H[a*N+b];if(h<=lim||h<g+.2||h>lim+1.45)continue;
    const dx=Math.max(0,Math.abs((i+.5)*C-x)-C/2),dz=Math.max(0,Math.abs((j+.5)*C-z)-C/2);if(dx*dx+dz*dz<r*r)return true;}
  for(const[a,b]of[[0,0],[r,0],[-r,0],[0,r],[0,-r]]){if(fld&&world.inBuilding(x+a,z+b)){const f=clF(x+a,z+b);if(f>lim||f<g+.2)return true;}
    const c=clCarAt(x+a,z+b);if(c&&c.y>lim)return true;}
  return false;
}
// absolute top of a street prop or wall segment (at its point nearest px,pz): its known height, else the field or a car's body
// (parked cars are walled in), else Infinity
// (a thin wall the field can't see counts CLB_OVER high when wall is set)
function clObjTop(o,px,pz,wall){
  const a=Array.isArray(o);let qx=o.x,qz=o.z;
  if(a){const dx=o[2]-o[0],dz=o[3]-o[1],t=clamp(((px-o[0])*dx+(pz-o[1])*dz)/(dx*dx+dz*dz||1),0,1);qx=o[0]+dx*t;qz=o[1]+dz*t;}
  const g=cbG(qx,qz),t=CLB.jt(o);if(t<Infinity)return g+t;if(!a&&o.tree)return Infinity;
  const R=a?.15:Math.max(.15,o.r||0);let m=-1e9;
  if(clIn(qx,qz,R))for(let x=qx-R;x<=qx+R+1e-6;x+=CLB.C)for(let z=qz-R;z<=qz+R+1e-6;z+=CLB.C)m=Math.max(m,clF(x,z));
  const c=clCarAt(qx,qz);if(c)m=Math.max(m,c.y);
  return m>g+.2?m:a&&wall?g+CLB_OVER:Infinity;
}
// collideCar0 up high: props and walls whose top is under his feet (CLB.fa) are walked over; buildings and cars are clBlocked's
function clCollide(x,z,r){
  const f=CLB.fa+.05,ci=Math.floor(x/8),cj=Math.floor(z/8);
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
    for(const p of props.get(i+','+j)||[]){if(p.down)continue;const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),m=r+p.r;if(d>=m||d<1e-5||clObjTop(p,x,z)<f)continue;x=p.x+dx/d*m;z=p.z+dz/d*m;}
    for(const s of walls.get(i+','+j)||[]){const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1),ex=x-s[0]-dx*t,ez=z-s[1]-dz*t,d=Math.hypot(ex,ez);
      if(d<r&&d>1e-5&&clObjTop(s,x,z,true)>=f){x+=ex/d*(r-d);z+=ez/d*(r-d);}}}
  return{x,z,hit:null};
}
// how high a thin fence stands over y where the ray from the player meets it at qx,qz: a front view of a 0.5 m slab across it,
// the tallest column that is solid from near the feet up
function clFence(qx,qz,fx,fz,y){
  const cam=CLB.fc||(CLB.fc=new THREE.OrthographicCamera(-.25,.25,2.6,0,.05,.5)),W=12,R=64;
  cam.up.set(0,1,0);cam.position.set(qx-fx*.25,y,qz-fz*.25);cam.lookAt(qx,y,qz);cam.updateMatrixWorld();
  const b=clDraw(cam,W,R,1e9);let top=0;
  for(let u=0;u<W;u++){let v=0;while(v<12&&b[(v*W+u)*4+2]<.5)v++;if(v>=12)continue;while(v<R&&b[(v*W+u)*4+2]>.5)v++;top=Math.max(top,v*2.6/R);}
  return top;
}
// the nearest wall segment the ray from x,z along fx,fz crosses between .3 and lim m: [distance, x, z] or null
function clWallHit(x,z,fx,fz,lim){
  let best=null;const ci=Math.floor(x/8),cj=Math.floor(z/8);
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++)for(const s of walls.get(i+','+j)||[]){
    const ex=s[2]-s[0],ez=s[3]-s[1],den=fx*ez-fz*ex;if(Math.abs(den)<1e-6)continue;
    const t=((s[0]-x)*ez-(s[1]-z)*ex)/den,u=((s[0]-x)*fz-(s[1]-z)*fx)/den;
    if(t>=.3&&t<=lim&&u>=0&&u<=1&&(!best||t<best[0]))best=[t,x+fx*t,z+fz*t];}
  return best;
}
// what Space (or a jump meeting a ledge, air) can do here: {k:'up'|'over', ...} or null
function clPlan(air){
  const P=player,J=JUMP,fx=Math.sin(P.h),fz=Math.cos(P.h),g=cbG(P.x,P.z),base=g+CLB.e,y=base+(air?J.y:0),feet=air?base+J.feet:y;
  clEnsure(P.x,P.z,y);
  const at=s=>{const x=P.x+fx*s,z=P.z+fz*s;return[x,z,clTop(x,z,cbG(x,z))];};
  let d=0,te=-1e9;
  for(let s=.3;s<=(air?.75:1.15)+1e-6;s+=.05){const t=at(s)[2];if(t>feet+(air?.15:.45)){d=s;break;}}
  if(d){for(let s=d;s<=d+.3+1e-6;s+=.05)te=Math.max(te,at(s)[2]);
    if(te-y>(air?CLB_REACH-.2:CLB_REACH))return null;
    for(let s=d+.3;s<=d+.65+1e-6;s+=.05){const[x,z,t]=at(s),k=cbK(x,z),flat=t!==clF(x,z)||k>=0&&CLB.Ny[k]>.6;
      if(t>te-.35&&t<te+.45&&flat&&!clBlocked(x,z,t+CLB_UP))return{k:'up',d,x,z,y:t,y0:y};}
  }else if(!air){const w=clWallHit(P.x,P.z,fx,fz,1.15);if(w){d=w[0];te=y+clFence(w[1],w[2],fx,fz,y);}}
  if(air||!d||te-y<.45||te-y>CLB_OVER)return null;
  for(let s=d+.5;s<=d+1.3+1e-6;s+=.1){const[x,z,t]=at(s);if(t<te-.5&&!world.inBuilding(x,z)&&!clBlocked(x,z,te))return{k:'over',d,x,z,y:te,y0:y};}
  return null;
}
// the scripted move: 'up' (hang first when the ledge is high, then the climb clip pulls him over the edge onto the top) or
// 'over' (hands on the top, legs tucked over, then the jump's fall on the far side)
function clStart(p){
  const P=player,J=JUMP,fx=Math.sin(P.h),fz=Math.cos(P.h),dy=p.y-p.y0,ex=P.x+fx*Math.max(0,p.d-.35),ez=P.z+fz*Math.max(0,p.d-.35);
  J.air=false;J.pre=J.land=J.y=J.vy=J.feet=0;CLB.land=0;P.speed=P.gait=0;
  if(typeof CE!=='undefined')CE.v=CE.vv=CE.w=CE.wv=0;
  const up=p.k==='up',ta=up&&dy>1.15?.14+.2*(dy-1.15):0,tb=up?.3+.32*Math.min(1,dy):.32+.16*Math.max(0,dy-.9);
  CLB.mv=Object.assign(p,{t:0,ta,tb,x0:P.x,z0:P.z,ex,ez,ya:up&&ta?p.y-1.05:p.y0,
    x1:up?p.x:P.x+fx*(p.d+.5),z1:up?p.z:P.z+fz*(p.d+.5),y1:up?p.y:p.y-.3});
  jumpSnd(1);
}
function clStep(dt){
  const P=player,J=JUMP,m=CLB.mv;m.t+=dt;
  let x,z,y;
  if(m.t<m.ta){const k=m.t/m.ta,e=k*(2-k);x=m.x0+(m.ex-m.x0)*e;z=m.z0+(m.ez-m.z0)*e;y=m.y0+(m.ya-m.y0)*e;}
  else{const k=Math.min(1,(m.t-m.ta)/m.tb),sx=m.ta?m.ex:m.x0,sz=m.ta?m.ez:m.z0;x=sx+(m.x1-sx)*k;z=sz+(m.z1-sz)*k;
    y=m.k==='up'?m.ya+(m.y1-m.ya)*k:m.ya+(m.y1-m.ya)*Math.min(1,k/.7);}
  P.x=x;P.z=z;P.speed=P.gait=0;CLB.e=y-cbG(x,z);
  personMesh.position.set(x,GY(x,z),z);personMesh.rotation.y=P.h;
  if(m.t<m.ta+m.tb)return;
  CLB.mv=null;
  if(m.k==='up'){CLB.e=Math.max(0,m.y1-cbG(x,z));clSup(x,z,m.y1+.05);CLB.car=CLB.sc;clCarMark();burst('lowpass',500,.8,.08,.07);return;}
  const s=clSup(x,z,y);CLB.e=s-cbG(x,z);CLB.car=CLB.sc;clCarMark();
  Object.assign(J,{air:true,off:true,y:y-s,vy:.6,sp:2.4});J.feet=J.y+.39*jumpTuck(J.y);CLB.drop=y;
}
function clCarMark(){const c=CLB.car;if(c){CLB.cx=c.x;CLB.cz=c.z;CLB.ch=c.h;}}
// standing on a car: carried with it (traffic moves after the player's walk, so this is last frame's move)
function clRide(){
  const c=CLB.car,P=player;if(!c)return;
  if(!world.cars.includes(c)&&!CLB.pn(P.x,P.z).includes(c)){CLB.car=null;return;}
  const dh=c.h-CLB.ch,dx=P.x-CLB.cx,dz=P.z-CLB.cz,s=Math.sin(dh),k=Math.cos(dh);
  if(dh||c.x!==CLB.cx||c.z!==CLB.cz){P.x=c.x+dx*k+dz*s;P.z=c.z-dx*s+dz*k;P.h+=dh;}
  clCarMark();
}
function clReset(){CLB.mv=null;CLB.e=0;CLB.car=null;CLB.land=0;}
{const pr0=press;press=function(code){
  if(code==='Space'&&world&&player.mode==='foot'&&!CLB.mv&&jumpOk()){const p=clPlan(false);if(p){clStart(p);return;}}
  pr0(code);};}
{const jo=jumpOk;jumpOk=function(){return!CLB.mv&&jo();};}
{const jt=jumpTop;CLB.jt=jt;jumpTop=function(o){
  const t=jt(o);if(t<Infinity||!CLB.H||CLB.w!==world)return t;
  const a=Array.isArray(o),x=a?player.x:o.x,z=a?player.z:o.z,v=clObjTop(o,x,z,false);return v<Infinity?v-cbG(x,z):t;};}
{const cc=collideCar;collideCar=function(x,z,r,c){return CLB.cf&&!c?clCollide(x,z,r):cc(x,z,r,c);};}
{const jc=jumpCollide;jumpCollide=function(x,z,r,y){return CLB.cf?clCollide(x,z,r):jc(x,z,r,y);};}
{const pn=parkedNear;CLB.pn=pn;parkedNear=function(x,z){const l=pn(x,z);return CLB.cr?l.filter(o=>!clUnder(o)):l;};}
{const w0=walk0_;walk0_=function(dt){
  const P=player,J=JUMP;
  if(P.mode!=='foot'||fight.pDown>0||w3Foot||typeof SW!=='undefined'&&SW.swim||(P.x-CLB.lx)**2+(P.z-CLB.lz)**2>9){clReset();w0(dt);CLB.lx=P.x;CLB.lz=P.z;return;}
  if(CLB.mv){clStep(dt);CLB.lx=P.x;CLB.lz=P.z;return;}
  clRide();
  const x0=P.x,z0=P.z,g0=cbG(x0,z0),e0=CLB.e,s0=g0+e0,up=e0>.05;
  if(up||J.air||J.pre)clEnsure(x0,z0,s0);
  CLB.fa=s0+(J.air?J.feet:0);CLB.cf=up;CLB.cr=up||J.air;
  const wc=world.cars;if(CLB.cr)world.cars=wc.filter(o=>!clUnder(o));
  try{w0(dt);}finally{world.cars=wc;CLB.cf=CLB.cr=0;}
  CLB.lx=P.x;CLB.lz=P.z;CLB.land=Math.max(0,CLB.land-dt);
  if(P.mode!=='foot'||fight.pDown>0)return clReset();
  if(!up&&!J.air){CLB.e=0;CLB.car=null;return;}
  const lim=s0+(J.air?J.feet+.1:CLB_UP);
  if((P.x!==x0||P.z!==z0)&&clBlocked(P.x,P.z,lim,up)&&!clBlocked(x0,z0,lim,up)){
    const x1=P.x,z1=P.z;
    if(!clBlocked(x1,z0,lim,up))P.z=z0;else if(!clBlocked(x0,z1,lim,up))P.x=x0;else{P.x=x0;P.z=z0;}
    if(J.air)J.sp*=.5;else P.speed*=.5;}
  const g1=cbG(P.x,P.z),s1=clSup(P.x,P.z,lim),e1=s1-g1<.05?0:s1-g1;CLB.car=CLB.sc;clCarMark();
  if(J.air){J.y-=e1-e0;
    if(J.y<=0){const h=(CLB.drop||s0+J.y)-s1;J.y=J.vy=0;J.air=false;J.land=.16;jumpSnd(0);if(h>1.2){CLB.land=.45;shake=Math.max(shake,Math.min(.5,h*.12));}CLB.drop=0;}
    else{J.feet=J.y+.39*jumpTuck(J.y);if(!CLB.drop&&J.vy<0)CLB.drop=s1+J.y;
      const p=J.vy<4&&J.sp>-.5?clPlan(true):null;if(p&&p.k==='up'){CLB.e=e1;clStart(p);return;}}}
  else if(e0-e1>.15){J.air=J.off=true;J.y=e0-e1;J.vy=0;J.sp=P.speed;J.feet=J.y+.39*jumpTuck(J.y);CLB.drop=s0;}
  CLB.e=e1;
  personMesh.position.set(P.x,GY(P.x,P.z),P.z);
};}
// a hard landing (a drop over 1.2 m): a short stagger at walking pace
{const w0=walk0_;walk0_=function(dt){const x=player.x,z=player.z;w0(dt);if(CLB.land>0&&!CLB.mv&&!JUMP.air){const k=.45;player.x=x+(player.x-x)*k;player.z=z+(player.z-z)*k;}};}
// drawn CLB.e higher; the mannequin is raised here too (charPose only lifts townsfolk)
{const pa0=poseAt;poseAt=function(i,look,x,z,h,fall,lift,...r){
  if(i!==PLAYER_I||!CLB.e)return pa0(i,look,x,z,h,fall,lift,...r);
  pa0(i,look,x,z,h,fall,lift+CLB.e,...r);
  const st=CHAR.list[i];if(CHAR.use[i]&&st&&st.o.visible){st.o.position.y+=CLB.e;st.o.updateMatrixWorld(true);}};}
// the camera follows him up (smoothed; the jump's own hop is still left out)
// (up high the chase camera's pull-in at buildings counts only those taller than where he stands, else it hugs him on every roof)
{const dc=desiredCam;desiredCam=function(out){
  const P=player;if(P.mode!=='foot'||camMode===1||CLB.ce<.3){dc(out);if(P.mode==='foot')out.y+=CLB.ce;return;}
  const top=GY(P.x,P.z)+CLB.ce,dist=4.6,hgt=2.2;let k=1;
  for(let i=1;i<=6;i++){const t=i/6,x=P.x-Math.sin(camH)*dist*t,z=P.z-Math.cos(camH)*dist*t,b=world.inBuilding(x,z);if(b&&GY(x,z)+b.top>top+hgt*.6){k=Math.max(.28,(i-1)/6);break;}}
  const cx=P.x-Math.sin(camH)*dist*k,cz=P.z-Math.cos(camH)*dist*k;out.set(cx,Math.max(top,GY(cx,cz))+hgt*(k<1?.8:1),cz);};}
{const cf=camFeel;camFeel=function(dt){
  CLB.ce+=((player.mode==='foot'?CLB.e:0)-CLB.ce)*(1-Math.exp(-dt*5));
  if(CLB.ce>.01&&player.mode==='foot'){look.y+=CLB.ce;camera.lookAt(look);}
  cf(dt);};}
// clips (clips_move.glb, Quaternius UAL1/UAL2 on the mannequin skeleton): the climb, the vault's tuck, take-off, air and landing;
// jump.js's tuck still bends the legs on top in the air
async function cbLoad(){
  const b=await ASSETS.bytes('agz_move_clips');
  const u=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  let t='';for(let i=0;i<u.length;i+=8192)t+=String.fromCharCode.apply(null,u.subarray(i,i+8192));
  const d=document.createElement('script');d.type='application/octet-stream';d.id='asset_move_clips';d.textContent=btoa(t);document.body.appendChild(d);
  return(await ASSETS.load('move_clips')).animations;
}
{const ci=charInit;charInit=async function(){
  const[,A]=await Promise.all([ci(),cbLoad().catch(e=>{console.warn('no move clips:',e.message);})]);
  if(A)CLB.clips=Object.fromEntries(A.map(c=>[c.name,c]));
  // the first bake compiles a program per mesh kind (~0.3 s): done here, under the loading screen
  if(world&&player)clBake(player.x,player.z,GY(player.x,player.z));};}
// [clip, time, weight] for the player now, or null
function clClip(){
  const J=JUMP,m=CLB.mv;
  if(m){if(m.k==='over'){const k=m.t/m.tb;return k<.45?['climb',.3*k/.45,.97]:['tuck',.3,.95];}
    return['climb',m.t<m.ta?.12:.12+.5*Math.min(1,(m.t-m.ta)/m.tb),.97];}
  if(J.pre)return['jump_start',.07-J.pre,.7];
  if(J.air)return['jump_loop',pedClock%2.5,.7];
  if(CLB.land>0)return['jump_land',.1+.35*(1-CLB.land/.45),.9];
  if(J.land)return['jump_land',.04+(.16-J.land),.5];
  return null;
}
// each clip's share eases to its weight over .12 s as it starts and back to 0 when it stops, a clip let go holding its last frame
{const an0=charAnim;charAnim=function(st,dt){
  if(!CLB.clips||st!==CHAR.list[PLAYER_I])return an0(st,dt);
  const q=clClip(),A=st.cla||(st.cla={}),W=st.clw||(st.clw={}),r=dt/.12;let tot=0;
  if(q&&!W[q[0]])W[q[0]]=0;
  for(const n in W){const w=W[n]=n===(q&&q[0])?W[n]+clamp(q[2]-W[n],-r,r):Math.max(0,W[n]-r);if(w>0)tot+=w;else delete W[n];}
  if(!tot)return an0(st,dt);
  const k=1/(1.001-Math.min(1,tot));
  for(const n in W){const a=A[n]||(A[n]=st.mx.clipAction(CLB.clips[n]));a.play();a.setEffectiveTimeScale(0);if(q&&n===q[0])a.time=q[1];a.setEffectiveWeight(W[n]*k);}
  try{an0(st,dt);}finally{for(const n in W)A[n].setEffectiveWeight(0);}
};}
