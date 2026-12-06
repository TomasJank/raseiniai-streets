// ---------- climb: Space at a ledge, car, wall or low roof climbs onto it, at a fence vaults it; walking about up there (add_climb.py) ----------
// One local height field, baked on demand (a jump, a climb, standing up high): worldGroup drawn top-down over 12.8 m at 0.1 m into
// a float target, each cell the highest surface below CLB.cap (4 m over the feet at bake time) and its normal. Anything taller is
// cut off, so a tree canopy over a shed roof is open air; buildings taller than the cap block from their outline. Cars are left
// out: each stands by its model's top profile instead (they move, parked ones are InstancedMesh2). Thin fences hardly show from above: their
// height comes from a front view rendered when a climb is tried at one.
// CLB.e is how high the player stands over the ground (GY + world.surf); the jump's own JUMP.y is measured from there, so jumping,
// landing and walking off an edge reuse jump.js and steps.js.
const CLB={N:128,C:.1,H:null,Ny:null,i0:0,j0:0,cap:-1e9,w:null,e:0,ce:0,car:null,cx:0,cz:0,ch:0,lx:0,lz:0,mv:null,cf:0,cr:0,fa:0,land:0,drop:0,clips:null,v:new THREE.Vector3(),up:new THREE.Vector3(),q:new THREE.Quaternion()};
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
  const m=CLB.mat||(CLB.mat=clMat()),sv=[],cars=[...CARS2.live].filter(g=>g.visible);m.uniforms.uCap.value=cap;
  // cars move: they stand by clCarTop, not where they were when the field was drawn
  for(const g of cars)g.visible=false;
  worldGroup.traverse(q=>{if(!q.isMesh&&!q.isPoints&&!q.isLine&&!q.isSprite)return;sv.push([q,q.material,q.visible]);
    if(!q.isMesh||q.isSkinnedMesh||q.type==='InstancedMesh2')q.visible=false;else q.material=m;});
  const was=renderer.getRenderTarget(),cc=new THREE.Color(),ca=renderer.getClearAlpha(),sa=renderer.shadowMap.autoUpdate;
  renderer.getClearColor(cc);renderer.setClearColor(0,0);renderer.shadowMap.autoUpdate=false;
  try{renderer.setRenderTarget(o.rt);renderer.clear();renderer.render(worldGroup,cam);renderer.readRenderTargetPixels(o.rt,0,0,w,h,o.b);}
  finally{renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);renderer.shadowMap.autoUpdate=sa;for(const[q,mt,v]of sv){q.material=mt;q.visible=v;}for(const g of cars)g.visible=true;}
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
// a fleet model's drawn body seen from above, every 5 cm across and along (p: the top of each cell, 0 where there is none), the
// police light bar over it, and ow: the half width of its sides at 0.3-0.9 m (bumpers, doors) every 5 cm along, from the side view
function clProf(F){
  const g=F.hi?F.hi.paint:F.paint;if(F.cp&&F.cp.g===g)return F.cp;
  const P=g.attributes.position.array,I=g.index.array;if(!g.boundingBox)g.computeBoundingBox();
  const bb=g.boundingBox,hw=bb.max.x,zb=bb.min.z,nx=Math.ceil(2*hw/.05),nz=Math.ceil((bb.max.z-zb)/.05),p=new Float32Array(nx*nz),ow=new Float32Array(nz);
  // c at the point (x,y) of the triangle's projection on axes i,j (0 x, 1 y, 2 z): its k, or null
  const tri=(a,b,c,i,j,k,x,y)=>{const d=(P[b+j]-P[c+j])*(P[a+i]-P[c+i])+(P[c+i]-P[b+i])*(P[a+j]-P[c+j]);if(!d)return null;
    const l=((P[b+j]-P[c+j])*(x-P[c+i])+(P[c+i]-P[b+i])*(y-P[c+j]))/d,m=((P[c+j]-P[a+j])*(x-P[c+i])+(P[a+i]-P[c+i])*(y-P[c+j]))/d;
    return l>=-1e-6&&m>=-1e-6&&l+m<=1+1e-6?l*P[a+k]+m*P[b+k]+(1-l-m)*P[c+k]:null;};
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,mn=q=>Math.min(P[a+q],P[b+q],P[c+q]),mx=q=>Math.max(P[a+q],P[b+q],P[c+q]);
    const cy=(P[c+2]-P[a+2])*(P[b]-P[a])-(P[b+2]-P[a+2])*(P[c]-P[a]);
    if(cy)for(let i=Math.max(0,Math.ceil((mn(0)+hw)/.05-.5));i<nx&&(i+.5)*.05-hw<=mx(0);i++)
      for(let j=Math.max(0,Math.ceil((mn(2)-zb)/.05-.5));j<nz&&(j+.5)*.05+zb<=mx(2);j++){const y=tri(a,b,c,0,2,1,(i+.5)*.05-hw,(j+.5)*.05+zb);if(y!==null&&y>p[i*nz+j])p[i*nz+j]=y;}
    if(mx(1)>=.3&&mn(1)<=.9)for(let j=Math.max(0,Math.ceil((mn(2)-zb)/.05-.5));j<nz&&(j+.5)*.05+zb<=mx(2);j++)for(let y=.3;y<=.9+1e-6;y+=.1){
      const x=tri(a,b,c,2,1,0,(j+.5)*.05+zb,y);if(x!==null&&Math.abs(x)>ow[j])ow[j]=Math.abs(x);}}
  // a cell over all four of its neighbours by 10 cm (an aerial's spike) comes down to the highest of them; one no face covers between
  // covered ones of about its height (a seam) takes their mean
  const q=p.slice(),at=(i,j)=>i<0||j<0||i>=nx||j>=nz?0:q[i*nz+j],near=(i,j,di,dj)=>{for(let k=1;k<=3;k++){const v=at(i+di*k,j+dj*k);if(v)return v;}return 0;};
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const v=q[i*nz+j],n=Math.max(at(i-1,j),at(i+1,j),at(i,j-1),at(i,j+1));
    if(v&&n&&v>n+.1)p[i*nz+j]=n;
    else if(!v){const l=near(i,j,-1,0),r=near(i,j,1,0),f=near(i,j,0,1),b=near(i,j,0,-1);
      if(l&&r&&Math.abs(l-r)<.1)p[i*nz+j]=(l+r)/2;else if(f&&b&&Math.abs(f-b)<.1)p[i*nz+j]=(f+b)/2;}}
  if(F.police)for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)if(Math.abs((i+.5)*.05-hw)<=.28&&Math.abs((j+.5)*.05+zb-F.roofZ)<=.13)p[i*nz+j]=Math.max(p[i*nz+j],F.roof+.12);
  return F.cp={g,p,ow,nx,nz,hw,zf:bb.max.z,zb};
}
// the top at local x (across), z (along): between the 4 nearest cells, the nearest alone at an edge; null off the body
function clCell(d,x,z){
  const fi=(x+d.hw)/.05-.5,fj=(z-d.zb)/.05-.5,i=clamp(Math.floor(fi),0,d.nx-2),j=clamp(Math.floor(fj),0,d.nz-2),a=clamp(fi-i,0,1),b=clamp(fj-j,0,1),p=d.p,n=d.nz;
  const q=[p[i*n+j],p[(i+1)*n+j],p[i*n+j+1],p[(i+1)*n+j+1]];
  if(q.every(v=>v>0))return(q[0]*(1-a)+q[1]*a)*(1-b)+(q[2]*(1-a)+q[3]*a)*b;
  const v=q[(a>.5?1:0)+(b>.5?2:0)];return v>0?v:null;
}
// the half width of a fleet car's sides at local z, 0 past its ends
function clSide(d,z){const j=Math.floor((z-d.zb)/.05);return j<0||j>=d.nz?0:d.ow[j];}
const clFleet=o=>{const F=o.g?o.g.userData.car2:CARS4.on&&CARS4.models[(LOT_GEOS[o.k]||0).cars4];return F&&F.cars4?F:null;};
// top of a car's body at x,z (absolute), or null outside it
function clCarTop(o,x,z){
  const F=clFleet(o);
  // a fleet model: where the vertical through x,z meets its top in the car's own tilted frame (o.q: a parked car's)
  if(F){const d=clProf(F),q=CLB.q.copy(o.g?o.g.quaternion:o.q).invert(),v=CLB.v.set(x-o.x,0,z-o.z).applyQuaternion(q),n=CLB.up.set(0,1,0).applyQuaternion(q);
    let t=0;for(let i=0;i<3;i++){const u=v.z+n.z*t,w=v.x+n.x*t;if(Math.abs(w)>d.hw||u>d.zf||u<d.zb)return null;
      const y=clCell(d,w,u);if(y===null)return null;t=(y-v.y)/n.y;}
    return(o.g?o.g.position.y:o.y)+t;}
  const d=o.g?susOf(o):CLB_CAR,s=Math.sin(o.h),c=Math.cos(o.h),dx=x-o.x,dz=z-o.z,u=dx*s+dz*c,w=Math.abs(dx*c-dz*s);
  if(w>d.hw||u>d.zf||u<d.zb)return null;
  let k;
  if(d.H>1.75)k=u>d.zf*.7?.62:1;
  else k=u>d.zf*.45?.68:u>d.zf*.12?.68+.32*(d.zf*.45-u)/(d.zf*.33):u>=d.zb*.5?1:u>=d.zb*.75?1-.28*(u-d.zb*.5)/(d.zb*.25):.72;
  if(w>d.hw*.8&&k>.7)k=.7;
  return(o.g?o.g.position.y:o.y)+d.H*k;
}
// on the ground, she stays r outside a fleet car's sides and ends (the walk's 1.3 m capsule lets her into the corners of most and
// into both ends of a long one); one already in (landed there from its roof) is eased out at 4 m/s, as jump.js does
function clOut(x,z,r,x0,z0,dt){
  for(const L of[world.cars,CLB.pn(x,z)])for(const o of L){if((o.x-x)**2+(o.z-z)**2>16)continue;const F=clFleet(o);if(!F)continue;
    const d=clProf(F),s=Math.sin(o.h),c=Math.cos(o.h),in_=(x,z)=>{const dx=x-o.x,dz=z-o.z,u=dx*s+dz*c,w=dx*c-dz*s;
      if(u>=d.zf+r||u<=d.zb-r)return null;const side=clSide(d,clamp(u,d.zb,d.zf-.01))+r-Math.abs(w);if(side<=0)return null;
      const end=u>0?d.zf+r-u:u-d.zb+r;return side<end?[side,c*Math.sign(w||1),-s*Math.sign(w||1)]:[end,s*Math.sign(u||1),c*Math.sign(u||1)];};
    const q=in_(x,z);if(!q)continue;const q0=in_(x0,z0),k=q0?Math.min(q[0],Math.max(0,q[0]-q0[0])+4*dt):q[0];x+=q[1]*k;z+=q[2]*k;}
  return[x,z];
}
function clCarAt(x,z){
  let r=null,y=-1e9;
  for(const L of[world.cars,CLB.pn(x,z)])for(const o of L){if((o.x-x)**2+(o.z-z)**2>9)continue;const t=clCarTop(o,x,z);if(t!==null&&t>y){y=t;r=o;}}
  return r&&{o:r,y};
}
// a car's top at x,z, else (a fleet car's top ends inside its outline) at the first point of it 2 cm at a time in toward its middle,
// 0.4 m at most; null where there is none
function clEdge(o,x,z){
  const n=Math.hypot(o.x-x,o.z-z)||1,sx=(o.x-x)/n*.02,sz=(o.z-z)/n*.02;let t=null;
  for(let k=0;k<20&&t===null;k++,x+=sx,z+=sz)t=clCarTop(o,x,z);return t;
}
// a car whose body is all below the feet: the capsule push lets him stand on it
function clUnder(o){
  const P=player,F=clFleet(o),d=F?clProf(F):o.g?susOf(o):CLB_CAR,s=Math.sin(o.h),c=Math.cos(o.h),dx=P.x-o.x,dz=P.z-o.z;
  const u=clamp(dx*s+dz*c,d.zb,d.zf),w=clamp(dx*c-dz*s,-d.hw,d.hw),t=clEdge(o,o.x+s*u+c*w,o.z+c*u-s*w);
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
  // (a parked car's wall box stands a little outside its body: there the top of the body's edge)
  for(const L of[world.cars,CLB.pn(qx,qz)])for(const o of L)if((o.x-qx)**2+(o.z-qz)**2<9){const t=clEdge(o,qx,qz);if(t!==null)m=Math.max(m,t);}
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
// a top she can stand on at x,z: level under her feet (15 cm each way within 5 cm: not a roof's slope or ridge, a post's cap, a
// fence's top) and not one the walk pushes her off (a prop or wall whose collision top is higher: a well's roof is under its 1.9 m)
function clStand(x,z,t){
  for(let k=0;k<8;k++){const u=x+Math.sin(k*Math.PI/4)*.15,v=z+Math.cos(k*Math.PI/4)*.15;if(Math.abs(clTop(u,v,cbG(u,v))-t)>.05)return false;}
  const a=CLB.fa;CLB.fa=t;const o=clCollide(x,z,.42);CLB.fa=a;return clSup(o.x,o.z,t+.05)>t-.15;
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
      if(t>te-.35&&t<te+.45&&flat&&clStand(x,z,t)&&!clBlocked(x,z,t+CLB_UP)){const[cx,cz,ct]=at(d),c=clCarAt(cx,cz);return{k:'up',d,x,z,y:t,y0:y,car:!!c&&c.y>=ct-.01};}}
  }else if(!air){const w=clWallHit(P.x,P.z,fx,fz,1.15);if(w){d=w[0];te=y+clFence(w[1],w[2],fx,fz,y);}}
  if(air||!d||te-y<.45||te-y>CLB_OVER)return null;
  // the vault ends .5 m past the edge with the feet .3 under the top (clStart): not inside what it crosses (a well's roof, a car)
  {const[x,z]=at(d+.5);if(clBlocked(x,z,te-.3))return null;}
  for(let s=d+.5;s<=d+1.3+1e-6;s+=.1){const[x,z,t]=at(s);if(t<te-.5&&!world.inBuilding(x,z)&&!clBlocked(x,z,te))return{k:'over',d,x,z,y:te,y0:y};}
  return null;
}
// the scripted move: 'up' onto something higher than CLB_STEP: hands on the edge, pull up, a knee onto the top, stand; lower, a step up;
// 'over' (hands on the top, legs tucked over, then the jump's fall on the far side). m.K: [time, distance along the heading, feet height]
const CLB_STEP=.6;
function clStart(p){
  const P=player,J=JUMP,fx=Math.sin(P.h),fz=Math.cos(P.h),dy=p.y-p.y0;
  J.air=false;J.pre=J.land=J.y=J.vy=J.feet=0;CLB.land=0;P.speed=P.gait=0;
  if(typeof CE!=='undefined')CE.v=CE.vv=CE.w=CE.wv=0;
  const up=p.k==='up',s1=Math.hypot(p.x-P.x,p.z-P.z),Y=p.y,d=p.d;
  const K=!up?null:dy<CLB_STEP?[[0,0,p.y0],[.5,s1,Y]]:p.car?clCarK(p,dy,s1)
    :(()=>{const tp=.2+.2*Math.min(2,dy),g=p.y0+Math.max(0,dy-1.7);return[[0,0,p.y0],[.25,Math.max(0,d-.25),g],[.25+tp,Math.max(0,d-.18),Math.max(g,Y-.95)],[.45+tp,d+.15,Math.max(g,Y-.72)],[.8+tp,s1,Y]];})();
  const ta=up?(K.length>2?K[1][0]:0):0,tb=up?K[K.length-1][0]-ta:.32+.16*Math.max(0,dy-.9);
  CLB.mv=Object.assign(p,{t:0,ta,tb,K,fx,fz,x0:P.x,z0:P.z,
    x1:up?p.x:P.x+fx*(p.d+.5),z1:up?p.z:P.z+fz*(p.d+.5),y1:up?p.y:p.y-.3});
  jumpSnd(1);
}
// onto a car: hands on its edge, she rises 0.35 m outside it until her hips are over the edge (feet 0.78 m under its top), then her
// feet go in over it and on to the landing along lines that stay 3 cm over every top under them: nothing goes through the nose, a
// door or the boot lid
function clCarK(p,dy,s1){
  const P=player,fx=Math.sin(P.h),fz=Math.cos(P.h),top=s=>{const x=P.x+fx*s,z=P.z+fz*s;return clTop(x,z,cbG(x,z))+.03;},d=p.d,tp=.2+.2*Math.min(2,dy);
  const a=Math.max(0,d-.35),b=d+.15;let te=-1e9,yb=top(b);for(let s=d;s<=d+.3+1e-6;s+=.05)te=Math.max(te,top(s));
  for(let s=b+.05;s<s1;s+=.05){const f=(s-b)/(s1-b);if(f<.95)yb=Math.max(yb,(top(s)-p.y*f)/(1-f));}
  let ya=Math.max(p.y0,te-.78);for(let s=d-.05;s<b;s+=.05){const f=(s-a)/(b-a);if(f>0&&f<.95)ya=Math.max(ya,(top(s)-yb*f)/(1-f));}
  return[[0,0,p.y0],[.25,a,p.y0],[.25+tp,a,Math.min(ya,yb)],[.45+tp,b,yb],[.8+tp,s1,p.y]];
}
function clStep(dt){
  const P=player,J=JUMP,m=CLB.mv;m.t+=dt;
  let x,z,y;
  if(m.K){const K=m.K;let i=1;while(i<K.length-1&&m.t>K[i][0])i++;const a=K[i-1],b=K[i],k=clamp((m.t-a[0])/(b[0]-a[0]),0,1),e=i===1||i===K.length-1?smooth(0,1,k):k;
    const s=a[1]+(b[1]-a[1])*e,dd=K.length>2?e:smooth(.2,.7,k);x=m.x0+m.fx*s;z=m.z0+m.fz*s;y=a[2]+(b[2]-a[2])*dd;}
  else{const k=Math.min(1,m.t/m.tb);x=m.x0+(m.x1-m.x0)*k;z=m.z0+(m.z1-m.z0)*k;y=m.y0+(m.y1-m.y0)*Math.min(1,k/.7);}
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
  if(!up&&!J.air){CLB.e=0;CLB.car=null;if(typeof CE==='undefined'||!CE.ph)[P.x,P.z]=clOut(P.x,P.z,.3,x0,z0,dt);personMesh.position.x=P.x;personMesh.position.z=P.z;return;}
  const lim=s0+(J.air?J.feet+.1:CLB_UP);
  if((P.x!==x0||P.z!==z0)&&clBlocked(P.x,P.z,lim,up)&&!clBlocked(x0,z0,lim,up)){
    const x1=P.x,z1=P.z;
    if(!clBlocked(x1,z0,lim,up))P.z=z0;else if(!clBlocked(x0,z1,lim,up))P.x=x0;else{P.x=x0;P.z=z0;}
    if(J.air)J.sp*=.5;else P.speed*=.5;}
  const g1=cbG(P.x,P.z),s1=clSup(P.x,P.z,lim),e1=s1-g1<.05?0:s1-g1;CLB.car=CLB.sc;clCarMark();
  if(J.air){J.y-=e1-e0;
    if(J.y<=0){const h=(CLB.drop||s0+J.y)-s1;J.y=J.vy=0;J.air=false;J.land=.16;jumpSnd(0);if(h>1.2){CLB.land=.45;shake=Math.max(shake,Math.min(.5,h*.12));}CLB.drop=0;}
    else{J.feet=J.y+.39*jumpTuck(J.y);if(!CLB.drop&&J.vy<0)CLB.drop=s1+J.y;
      const p=J.vy<4&&J.sp>-.5?clPlan(true):null;if(p&&p.k==='up'&&p.y-p.y0>=CLB_STEP){CLB.e=e1;clStart(p);return;}}}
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
  // climbing up the clip layer only holds a standing frame (her posture off) for clPose to work on
  if(m)return m.k==='over'?m.t/m.tb<.45?['climb',.3*m.t/m.tb/.45,.97]:['tuck',.3,.95]:['jump_land',1.2,.97];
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
// climbing up, posed on the body over that standing frame: hands on the edge from the grab until the hips are over it, the body leaning
// over the edge, the right knee onto the top and both feet up under him as he stands; a low step: the right foot onto the top, then the left
const _cv=()=>new THREE.Vector3();
// two-bone reach of a's chain to put c at T, blended by moving the target from where c is, so the bend never swings through
function clLimb(a,b,c,T,pole,w){
  if(!a||!b||!c||w<.01)return;const P=q=>q.getWorldPosition(_cv());T=P(c).lerp(T,w);const H=P(a),la=P(b).distanceTo(H),lb=P(c).distanceTo(P(b)),D=T.clone().sub(H),
    d=Math.min(D.length(),la+lb-1e-4),u=D.normalize(),n=pole.clone().addScaledVector(u,-u.dot(pole)).normalize(),k=clamp((la*la+d*d-lb*lb)/(2*la*d),-1,1);
  mhAim(a,b,u.multiplyScalar(k).addScaledVector(n,Math.sqrt(1-k*k)),1);mhAim(b,c,T.clone().sub(P(b)).normalize(),1);
}
function clPose(e,m){
  const B=e.bone,t=m.t,K=m.K,T=K[K.length-1][0],f=new THREE.Vector3(m.fx,0,m.fz),L=new THREE.Vector3(m.fz,0,-m.fx),up=new THREE.Vector3(0,1,0),
    at=(s,l,y)=>new THREE.Vector3(m.x0+m.fx*s+L.x*l,y,m.z0+m.fz*s+L.z*l),P=q=>q.getWorldPosition(_cv()),Y=m.y,an=.08;
  const leg=(n,T,pole,w)=>clLimb(B['thigh_'+n],B['calf_'+n],B['foot_'+n],T,pole,w),arm=(n,T,w)=>clLimb(B['upperarm_'+n],B['lowerarm_'+n],B['hand_'+n],T,f.clone().multiplyScalar(-.6).addScaledVector(L,n==='l'?.8:-.8),w);
  const lean=a=>{const q=k=>new THREE.Quaternion().setFromAxisAngle(L,a*k);if(B.pelvis)mhTurn(B.pelvis,q(.4),1);
    for(const n of['spine_01','spine_02','spine_03'])if(B[n])mhTurn(B[n],q(.2),1);if(B.Head)mhTurn(B.Head,q(-.5),1);};
  if(K.length===2){const k=t/T,s1=K[1][1],w0=smooth(0,.15,k)*(1-smooth(.85,1,k));lean(.2*Math.sin(Math.PI*k));
    const g=at(0,-.1,m.y0+an),top=at(m.d+.18,-.1,Y+an);
    leg('r',g.lerp(top,smooth(0,.35,k)).addScaledVector(up,.12*Math.sin(Math.PI*clamp(k/.35,0,1))),f,w0);
    const g2=at(0,.1,m.y0+an),e2=at(s1,.1,Y+an);leg('l',g2.lerp(e2,smooth(.5,.9,k)).addScaledVector(up,.15*Math.sin(Math.PI*clamp((k-.5)/.4,0,1))),f,w0);
    return;}
  const[,g1,p1,k1]=K.map(q=>q[0]),s1=K[4][1],hip=P(B.pelvis),past=hip.clone().sub(at(m.d,0,0)).dot(f);
  // the hands let go once the hips are over the edge
  // (onto a car, once they are over its top: she does not hang from a bonnet)
  if(m.rel==null&&t>g1&&(past>.05||m.car&&m.hp&&hip.y>Math.max(m.hp[0].y,m.hp[1].y)+.1))m.rel=t;
  const wa=smooth(0,g1,t)*(m.rel==null?1:1-smooth(m.rel,m.rel+.15,t));
  // (onto a car she leans in to it at once: its edge is out in front of her, not over her head)
  const l0=m.car?.9:.15;lean(t<g1?l0*t/g1:t<p1?l0+(.9-l0)*smooth(g1,p1,t):t<k1?.9+.25*smooth(p1,k1,t):1.15*(1-smooth(k1,T,t)));
  // each hand on the highest point of the top within 0.25 m of the face and not over the top he lands on (a car's roof edge, not
  // the shoulder under it; not a branch over a wall)
  // (onto a car: the point of its top round the edge nearest where her shoulder is as the hands take hold, on it)
  const sh=at(K[1][1]+.3,0,K[1][2]+1.3);
  m.hp=m.hp||[.22,-.22].map(l=>{let b=null;for(let s=m.d+(m.car?-.05:.05);s<=m.d+(m.car?.2:.25)+1e-6;s+=.05){const h=at(s,l,0);h.y=clTop(h.x,h.z,cbG(h.x,h.z))+(m.car?.05:.03);
    if(h.y<=Y+.15&&(!m.car||clCarAt(h.x,h.z))&&(!b||(m.car?h.distanceTo(sh)<b.distanceTo(sh):h.y>b.y+.02)))b=h;}return b||at(m.d+.1,l,Y+.03);});
  m.hw=wa;m.ht=m.hp.map(h=>h.toArray());
  for(let k=0;k<(m.car?5:2);k++){m.hp.forEach((h,i)=>arm(i?'r':'l',h,wa));
    // out of reach, the body hangs from the hands: it moves by what they miss
    const miss=m.hp.reduce((v,h,i)=>v.add(h.clone().sub(P(B[i?'hand_r':'hand_l']))),_cv()).multiplyScalar(wa/2);
    // (onto a car only down: in would be into its body)
    if(m.car)miss.x=miss.z=0;if(miss.lengthSq()<1e-6)break;e.o.position.add(miss);e.o.updateMatrixWorld(true);}
  // pulling up the feet walk up the face under him, knees bent
  const wf=smooth(g1,g1+.15,t)*(1-smooth(p1,k1,t)),hy=P(B.pelvis).y;
  for(const[n,l]of[['l',.12],['r',-.12]])leg(n,at(m.d-.1,l,Math.max(cbG(m.x0,m.z0)+an,hy-.75)),f,wf);
  // the right knee comes up onto the top in the knee phase, the foot stays on it while he stands, then under him
  const wk=smooth(p1-.05,p1+.1,t)*(1-smooth(T-.1,T,t)),kn=at(m.d+.25,-.12,0),st=at(s1,-.1,Y+an);
  kn.y=clTop(kn.x,kn.z,cbG(kn.x,kn.z))+.1;
  // onto a car the foot goes up outside its edge first, to over the highest top it crosses, then in (not through the nose)
  if(m.car){let h=kn.y;for(let s=m.d-.05;s<=m.d+.25;s+=.05){const q=at(s,-.12,0);h=Math.max(h,clTop(q.x,q.z,cbG(q.x,q.z))+.1);}
    kn.y=h;kn.copy(at(m.d-.12,-.12,h).lerp(kn,smooth(p1+.05,k1,t)));}
  leg('r',kn.lerp(st,smooth(k1,T-.05,t)),f.clone().addScaledVector(up,.5),wk);
  const wl=smooth(k1,k1+.12,t)*(1-smooth(T-.1,T,t)),fl=P(B.foot_l||B.pelvis);
  leg('l',fl.lerp(at(s1,.1,Y+an),smooth(k1+.05,T-.05,t)),f,wl);
}
{const t0=charTick;charTick=function(){t0();const m=CLB.mv,e=MH.on&&MH.on[PLAYER_I];
  if(m&&m.K&&e&&e.st===CHAR.list[PLAYER_I]&&player.mode==='foot')clPose(e,m);};}
