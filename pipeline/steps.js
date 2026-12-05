// ---------- steps: people stand on stoops, porches, steps and platforms; no grass in them or up the walls (add_steps.py) ----------
// One height layer of 0.2 m cells, each the height of what stands there above the ground (GY + the old world.surf): the kit's
// described steps, the default door steps (kit DEF), the kit's extensions and closed porches, and every model group (landmarks,
// house5a, gvhouse, aivhouse, ...) baked top-down below 1.4 m once it is in the scene. world.surf adds it, so everyone posed on
// GY + world.surf (player, townsfolk, Gvidas, animals, bubbles, leaves) stands on top; cars read the old surface.
// A cell up to STP.up above its neighbour is stepped onto, ramped over STP.R outside its edge; a higher edge is a wall that
// a jump can clear (the player) or that people walk round (pedbush's grid). House parts are Infinity: they
// only block. The cells go as high as anything stood on (lmcivic's outside stairs, 3.7 m).
const STP={C:.2,T:new Map(),up:.53,R:.3,boxes:[],pend:[],baked:new WeakSet(),w:null,car:0,t:0,n:{kit:0,def:0,part:0,model:0}};
const stpK=(ti,tj)=>ti*65536+tj;
function stpCell(i,j){const a=STP.T.get(stpK(i>>5,j>>5));return a?a[(i&31)*32+(j&31)]:0;}
function stpPut(i,j,r){const k=stpK(i>>5,j>>5);let a=STP.T.get(k);if(!a)STP.T.set(k,a=new Float32Array(1024));const o=(i&31)*32+(j&31);if(r>a[o])a[o]=r;}
const stpG=(x,z)=>GY(x,z)+(world.surf.stpBase||world.surf)(x,z);
// height above GY + old surf at x,z: the cell under it, raised toward any cell within STP.R that is at most STP.up higher
function stpAt(x,z){
  const C=STP.C,ci=Math.floor(x/C),cj=Math.floor(z/C);
  if(!STP.T.has(stpK((ci-2)>>5,(cj-2)>>5))&&!STP.T.has(stpK((ci+2)>>5,(cj-2)>>5))&&!STP.T.has(stpK((ci-2)>>5,(cj+2)>>5))&&!STP.T.has(stpK((ci+2)>>5,(cj+2)>>5)))return 0;
  const b=stpCell(ci,cj),h0=b===Infinity?0:b,up=h0+STP.up;let h=h0;
  for(let i=ci-2;i<=ci+2;i++)for(let j=cj-2;j<=cj+2;j++){const r=stpCell(i,j);if(!r||r<=h0||r>up)continue;
    const d=Math.max(Math.abs((i+.5)*C-x),Math.abs((j+.5)*C-z))-C/2;if(d<STP.R){const v=h0+(r-h0)*(1-d/STP.R);if(v>h)h=v;}}
  return h;
}
// a body of radius rad at x,z touches a cell higher than lim
function stpBlocked(x,z,lim,rad=.22){
  const C=STP.C;
  for(let i=Math.floor((x-rad)/C);i<=Math.floor((x+rad)/C);i++)for(let j=Math.floor((z-rad)/C);j<=Math.floor((z+rad)/C);j++){const r=stpCell(i,j);if(r<=lim)continue;
    const dx=Math.max(0,Math.abs((i+.5)*C-x)-C/2),dz=Math.max(0,Math.abs((j+.5)*C-z)-C/2);if(dx*dx+dz*dz<rad*rad)return true;}
  return false;
}
// a footprint (corner list, a box's 4 corners when box) with its top at absolute height y; kind counts it; box = also masks grass
function stpAdd(pts,y,kind,box){STP.pend.push([pts,y]);STP.n[kind]++;if(box)STP.boxes.push([pts,y]);}
function stpRaster(pts,y){
  const C=STP.C;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of pts){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}
  for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const x=(i+.5)*C,z=(j+.5)*C;
    if(!pip(x,z,pts))continue;const r=y-stpG(x,z);if(r>.06)stpPut(i,j,r);}
}
// pedbush's people-only grid gets a small circle on every cell that stands more than STP.up over a neighbour
function stpEdges(i0,i1,j0,j1){
  if(typeof PB==='undefined'||!PB.g)return;const C=STP.C;
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const r=stpCell(i,j);if(r<=STP.up)continue;
    if(!(r-stpCell(i+1,j)>STP.up||r-stpCell(i-1,j)>STP.up||r-stpCell(i,j+1)>STP.up||r-stpCell(i,j-1)>STP.up))continue;
    const x=(i+.5)*C,z=(j+.5)*C,f={x0:x,z0:z,x1:x,z1:z,r:.12,stp:1},k=Math.floor(x/8)+','+Math.floor(z/8);(PB.g.get(k)||PB.g.set(k,[]).get(k)).push(f);}
}
function stpEdgesAll(){if(typeof PB==='undefined'||!PB.g)return;
  for(const k of STP.T.keys()){const ti=Math.round(k/65536),tj=k-ti*65536;stpEdges(ti*32,ti*32+31,tj*32,tj*32+31);}}
// the step boxes as GRASS_MASK rectangles [x, z, half width, half depth, yaw] (the shared list yardprops set up)
function stpMask(){
  GRASS_MASK.steps=STP.boxes.map(([p])=>{const ux=p[1][0]-p[0][0],uz=p[1][1]-p[0][1],L=Math.hypot(ux,uz);
    return[(p[0][0]+p[2][0])/2,(p[0][1]+p[2][1])/2,L/2+.05,Math.hypot(p[3][0]-p[0][0],p[3][1]-p[0][1])/2+.05,Math.atan2(-uz,ux)];});
  if(grass)grass.cx=1e9;
}
function stpBuild(){
  STP.T=new Map();STP.w=world;
  for(const [p,y] of STP.pend)stpRaster(p,y);
  stpMask();stpEdgesAll();
}
// a model group: its surfaces under 1.4 m, seen from above in 12.8 m tiles, kept where they face up, out of every building outline,
// .06-1.5 m over the ground and not a lone sill or rail (3 of the 8 neighbours at about the same height). One tile per call
// (a read-back each), so a big model is spread over frames; returns true when the group is done.
function stpBake(G){
  let J=STP.job;
  if(!J||J.G!==G){const b=new THREE.Box3().setFromObject(G),C=STP.C;STP.baked.add(G);if(b.isEmpty())return true;
    J=STP.job={G,got:new Map(),t:[],wait:0,i0:Math.floor((b.min.x-1)/C),j0:Math.floor((b.min.z-1)/C),i1:Math.ceil((b.max.x+1)/C),j1:Math.ceil((b.max.z+1)/C)};
    for(let ti=J.i0;ti<=J.i1;ti+=64)for(let tj=J.j0;tj<=J.j1;tj+=64)J.t.push([ti,tj]);}
  if(J.t.length&&J.wait<4){const C=STP.C,N=64,S=N*C,rt=STP.rt||(STP.rt=new THREE.WebGLRenderTarget(N,N,{type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true}));
  const hm=STP.hm||(STP.hm=new THREE.ShaderMaterial({side:THREE.DoubleSide,
    vertexShader:'varying float vY,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vY=w.y;vN=normalize(mat3(modelMatrix)*normal).y;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying float vY,vN;void main(){gl_FragColor=vec4(vY,vN,1.,1.);}'}));
  const cam=STP.cam||(STP.cam=new THREE.OrthographicCamera(-S/2,S/2,S/2,-S/2,0,400));cam.up.set(0,0,-1);
  const [ti,tj]=J.t.pop(),cx=(ti+N/2)*C,cz=(tj+N/2)*C,reads=[];
  // on a slope a camera 1.4 m over the tile's lowest ground clips landings higher up it: a second view from 1.4 m over its highest
  // ground goes first, and the low view fills what that one sees too high (overhangs)
  let gl=1e9,gh=-1e9;for(let a=0;a<=4;a++)for(let c=0;c<=4;c++){const y=GY(cx-S/2+a*S/4,cz-S/2+c*S/4);gl=Math.min(gl,y);gh=Math.max(gh,y);}
  const sv=[],gv=G.visible;G.visible=true;G.traverse(o=>{if(!o.isMesh&&!o.isPoints&&!o.isLine&&!o.isSprite)return;sv.push([o,o.material,o.visible]);if(o.isInstancedMesh||!o.isMesh||o.isSkinnedMesh)o.visible=false;else o.material=hm;});
  const was=renderer.getRenderTarget(),cc=new THREE.Color(),ca=renderer.getClearAlpha();renderer.getClearColor(cc);renderer.setClearColor(0,0);
  // read back without waiting: a blocking readPixels stalled the frame on the GPU (2.2 ms a frame at CPU x6), up to 4 tiles in flight
  for(const g of gh-gl>.3?[gh,gl]:[gl]){
    cam.position.set(cx,g+1.4,cz);cam.lookAt(cx,g,cz);cam.updateMatrixWorld();
    renderer.setRenderTarget(rt);renderer.clear();renderer.render(G,cam);reads.push(renderer.readRenderTargetPixelsAsync(rt,0,0,N,N,new Float32Array(N*N*4)));}
  renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);
  for(const [o,m,vis] of sv){o.material=m;o.visible=vis;}G.visible=gv;
  J.wait++;Promise.all(reads).then(bufs=>{for(const buf of bufs)
    for(let u=0;u<N;u++)for(let v=0;v<N;v++){const o=(v*N+u)*4;if(buf[o+2]<.5||buf[o+1]<.8)continue;
      const i=ti+u,j=tj+N-1-v,k=i*65536+j;if(J.got.has(k))continue;const x=(i+.5)*C,z=(j+.5)*C,r=buf[o]-stpG(x,z);if(r>.06&&r<1.5&&!world.inBuilding(x,z))J.got.set(k,r);}},
    e=>console.warn('steps: tile read failed',e)).then(()=>J.wait--);}
  if(J.t.length||J.wait)return false;
  let n=0;
  for(const [k,r] of J.got){const i=Math.round(k/65536),j=k-i*65536;let m=0;
    for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){if(!a&&!c)continue;const q=J.got.get((i+a)*65536+j+c);if(q!==undefined&&Math.abs(q-r)<.25)m++;}
    if(m>=3){stpPut(i,j,r);n++;}}
  STP.n.model+=n;stpEdges(J.i0-1,J.i1+1,J.j0-1,J.j1+1);STP.job=null;return true;
}
// sources: the kit's described steps, closed porches and extensions, and the default door steps
{const kb=kitBox;kitBox=function(A,F,s0,s1,o0,o1,y0,y1,col,tx,faces){
  if(A===KIT_S&&faces==='flrt'&&col&&col[0]===.6&&col[1]===.6&&col[2]===.58)stpAdd([F.P(s0,o0,0),F.P(s1,o0,0),F.P(s1,o1,0),F.P(s0,o1,0)].map(q=>[q[0],q[2]]),y1,'kit',true);
  return kb.apply(this,arguments);};}
{const kh=kitHouse;kitHouse=function(B,P,s,K,prev,...r){
  return kh(B,P,s,K,function(B2,p,sp){const v=prev.apply(this,arguments);if(sp&&sp.h>0&&p.length>=3)stpAdd(p,Infinity,'part');return v;},...r);};}
{const dd=defDoor;defDoor=function(W,w,sm,dw,dh,col,frame,step,lift){
  const ok=dd.apply(this,arguments);if(!ok||!step)return ok;
  const x=w.a[0]+w.u[0]*sm,z=w.a[1]+w.u[1]*sm,g=GY(x,z),yd=Math.max(w.yb+.02,g+lift);if(yd-g<=.12)return ok;
  const sw=dw+.6,at=(s,o)=>[w.a[0]+w.u[0]*s+w.n[0]*o,w.a[1]+w.u[1]*s+w.n[1]*o];
  stpAdd([at(sm-sw/2,0),at(sm+sw/2,0),at(sm+sw/2,.85),at(sm-sw/2,.85)],yd,'def',true);return ok;};}
{const sw=startWorld;startWorld=function(...a){STP.pend=[];STP.boxes=[];for(const k in STP.n)STP.n[k]=0;STP.job=null;const r=sw.apply(this,a);stpBuild();stpInstall(world);return r;};}
function stpInstall(W){if(!W||W.surf.stp)return;const s0=W.surf;W.surf=Object.assign((x,z)=>STP.car?s0(x,z):s0(x,z)+stpAt(x,z),s0,{stp:1,stpBase:s0});}
// cars keep the old ground
{const car=f=>function(){STP.car++;try{return f.apply(this,arguments);}finally{STP.car--;}};
  syncCar=car(syncCar);ride=car(ride);rideState=car(rideState);placeBus=car(placeBus);}
{const pb=pbBuild;pbBuild=function(){const r=pb.apply(this,arguments);if(STP.w===world)stpEdgesAll();return r;};}
// the player: no stepping up more than STP.up, a jump clears an edge once his feet are over it and lands on top, and walking
// off a high edge is a fall (the jump's own air phase)
{const w0=walk0_;walk0_=function(dt){
  const x0=player.x,z0=player.z,b0=player.mode==='foot'?stpAt(x0,z0):0;
  w0(dt);
  if(player.mode!=='foot'||!STP.T.size||w3Foot||fight.pDown>0||typeof SW!=='undefined'&&SW.swim)return;
  const J=JUMP,lim=b0+(J.air?J.feet+.1:STP.up);
  if((player.x!==x0||player.z!==z0)&&stpBlocked(player.x,player.z,lim)&&!stpBlocked(x0,z0,lim)){
    const x1=player.x,z1=player.z;
    if(!stpBlocked(x1,z0,lim))player.z=z0;else if(!stpBlocked(x0,z1,lim))player.x=x0;else{player.x=x0;player.z=z0;}
    if(!J.air)player.speed*=.5;}
  const b1=stpAt(player.x,player.z);
  if(J.air&&b1!==b0){J.y-=b1-b0;if(J.y<=0){J.y=J.vy=0;J.air=false;J.land=.16;jumpSnd(0);}J.feet=J.y+.39*jumpTuck(Math.max(0,J.y));}
  else if(!J.air&&!J.pre&&b0-b1>STP.up){J.air=true;J.y=b0-b1;J.vy=0;J.sp=player.speed;J.feet=J.y+.39*jumpTuck(J.y);}
};}
// Gvidas's own porch lift (gvidas.js) is measured from GY: only what it adds over the layer counts
{const pa=poseAt;poseAt=function(i,look,x,z,h,fall,lift,...r){
  if(typeof GV!=='undefined'&&look===GV.look&&lift>0)lift=Math.max(0,lift-stpAt(x,z));
  return pa.call(this,i,look,x,z,h,fall,lift,...r);};}
// model groups are baked as they arrive (assets load after the world)
function stpTick(){
  if(!world||STP.w!==world)return;if(!world.surf.stp)stpInstall(world);
  // up to 3 ms of tiles a frame, so the layer is whole a few seconds after the models arrive
  if(!STP.job&&(STP.t+=1)%15)return;
  for(const t0=performance.now();performance.now()-t0<3;){
    const J=STP.job;if(J){if(!J.G.parent){STP.job=null;continue;}if(J.wait>=4||!J.t.length&&J.wait)break;stpBake(J.G);continue;}
    const G=worldGroup.children.find(o=>o.isGroup&&o.name&&!STP.baked.has(o));if(!G)break;stpBake(G);}
}
// grass and flowers take their height only from grass texels of the map (a linear read mixed in the roof or stoop height at
// every outline and stood blades up the walls)
const STP_HM=`vec4 stpHM(vec2 hu){ivec2 S=textureSize(uHM,0),m=S-1;vec2 t=hu*vec2(S)-.5,f=fract(t);ivec2 i=ivec2(floor(t));
  vec4 a=texelFetch(uHM,clamp(i,ivec2(0),m),0),b=texelFetch(uHM,clamp(i+ivec2(1,0),ivec2(0),m),0),c=texelFetch(uHM,clamp(i+ivec2(0,1),ivec2(0),m),0),d=texelFetch(uHM,clamp(i+ivec2(1,1),ivec2(0),m),0);
  vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y),g=vec4(a.g,b.g,c.g,d.g),k=w*step(.5,g);float s=k.x+k.y+k.z+k.w;
  return vec4(s>0.?dot(k,vec4(a.r,b.r,c.r,d.r))/s:a.r,dot(w,g),0.,1.);}
void main() {`;
function stpHMPatch(m,key){const o=m.onBeforeCompile;m.onBeforeCompile=sh=>{o(sh);
  sh.vertexShader=sh.vertexShader.replace('void main() {',STP_HM).replace('vec4 hm=texture2D(uHM,hu);','vec4 hm=stpHM(hu);');};
  m.customProgramCacheKey=()=>key;m.needsUpdate=true;}
{const b=buildGrass;buildGrass=function(){b();stpHMPatch(grass.mesh.material,'stpgrass');};}
{const b=natBuildFlowers;natBuildFlowers=function(){b();stpHMPatch(NAT.fl.material,'stpflower');};}
// GRASS_MASK.<owner> = [[x, z, half width, half depth, yaw], ...]: no blades or flowers inside (yardprops' shared list and drawing;
// whoever loads first installs the drawing)
if(!window.GRASS_MASK){window.GRASS_MASK={};
  const mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying float vY;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying float vY;void main(){gl_FragColor=vec4(vY,0.,0.,1.);}'});
  const geo=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),sc=new THREE.Scene(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3();
  let mesh=null;
  const gm=grassMap;grassMap=function(cx,cz){gm(cx,cz);
    const L=[],R=GR_S*.75;for(const k in GRASS_MASK)for(const q of GRASS_MASK[k])if(Math.abs(q[0]-cx)<R&&Math.abs(q[1]-cz)<R)L.push(q);if(!L.length)return;
    if(!mesh||mesh.instanceMatrix.count<L.length){if(mesh)sc.remove(mesh);mesh=new THREE.InstancedMesh(geo,mat,Math.max(256,L.length*2));mesh.frustumCulled=false;sc.add(mesh);}
    L.forEach((q,i)=>mesh.setMatrixAt(i,M.compose(V.set(q[0],GY(q[0],q[1])+.5,q[1]),Q.setFromAxisAngle(Y_AXIS,q[4]||0),S.set(q[2],1,q[3]))));
    mesh.count=L.length;mesh.instanceMatrix.needsUpdate=true;
    const was=renderer.getRenderTarget(),ac=renderer.autoClear;renderer.setRenderTarget(grass.rt);renderer.autoClear=false;
    try{renderer.render(sc,grass.cam);}finally{renderer.autoClear=ac;renderer.setRenderTarget(was);}};}
{const u=updateGrass;updateGrass=function(dt){stpTick();u(dt);};}
