// ---------- perf3: weak GPUs, slow CPUs and phones (add_perf3.py) ----------
// perf2's auto quality, reworked from a cost table taken on weak-machine proxies (research/reports/perf3.md):
// - a slow 2 s window is GPU-bound when the JS inside the frame is under .6 of the frame interval (Helsinki-rides
//   frame-pacing.ts). GPU-bound windows lower the resolution scale first (to a floor), then the level; CPU-bound ones
//   take the CPU tier (animation cadence, smaller crowd, far traffic not driven) with level 2, then levels 3-5
// - level 1 now drops bloom, interiors and far leaf cards (GPU time, little to see); 2 AO (the largest cost on every
//   proxy); 3 shadow detail; 4 draw distance, grass and ground tiles; 5 sun shadows
// - the drawing buffer is held under 2560x1440 (1280x720 on phones); phones present at 30 fps, the game still advancing
//   by the full elapsed time
// - weak GPUs (renderer string), and machines with 4 cores or 4 GB or less, start lower
// perf2's rules stay: two slow windows step down, a run of fast ones steps back up and twice as many after a relapse,
// a step that does not shorten frames by 10% is undone and held for a minute (a CPU-bound step is judged on the JS time:
// the frame interval moves in whole vsyncs).
const P3={sc:1,floor:PHONE?.6:.7,maxPx:PHONE?1280*720:2560*1440,cpu:0,st:[],bad:{},js:0,J:[],pace:PHONE?30:0,next:NaN,prev:NaN,
  bloom:LK.bloom,max:CHAR.max,near:CHAR.near,R:[60,45,45,35,25,0],U:{gq:{value:1}},gpu:'',weak:0,start:0};
// 2 software, 1 integrated or older mobile GPU (Apple GPU only on touch: desktop Safari says it too) or <= 4 cores / 4 GB
const p3Weak=(g,n)=>/swiftshader|llvmpipe|softpipe|software|basic render/i.test(g)?2
  :/intel|mali|powervr|adreno\D*[1-5]\d\d\b/i.test(g)&&!/arc.{0,6}(a[357]\d\d|b[57]\d\d|pro)/i.test(g)||/apple gpu/i.test(g)&&n.maxTouchPoints>0
  ||n.hardwareConcurrency<=4||n.deviceMemory<=4?1:0;
{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');
  P3.gpu=String(gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'');P3.weak=p3Weak(P3.gpu,navigator);P3.start=[0,2,4][P3.weak];}
// ground tiles behind a uniform, so a level can switch them off without a recompile
{const g=grainShader;grainShader=function(sh){g(sh);sh.uniforms.uGQ=P3.U.gq;
  sh.fragmentShader=sh.fragmentShader.replace('uniform mediump sampler2DArray uGRT;','uniform mediump sampler2DArray uGRT;uniform float uGQ;').replace('if(k<.01)return vec3(1.);','k*=uGQ;if(k<.01)return vec3(1.);');};}
Object.defineProperty(IN_U.inQ,'value',{get(){return PERF.level>=1?0:1;}});
T3.R=P3.R;
const p3Opts=L=>{const o=perfOpts(L),B=PERF.base,f=(window.__GFX||{}).level!=null;
  o.pr=Math.min(B.pr,Math.sqrt(P3.maxPx/(innerWidth*innerHeight)))*(f?1:P3.sc);if(L>=5)o.pr=Math.min(o.pr,.75);
  o.bloom=P3.bloom&&L<1;o.inQ=IN_ON&&L<1;o.leaf=PHONE?0:P3.R[L];o.gq=L<4;return o;};
{const pl=perfLevel;perfLevel=function(L){if((window.__GFX||{}).level!=null){P3.sc=1;P3.cpu=0;P3.st.length=0;}
  pl(L);L=PERF.level;const o=p3Opts(L);
  // phones: small things cast sun shadows only within 35 m at every level (perf2's level 3 rule)
  if(PHONE)PERF.smallSh=Math.min(PERF.smallSh,35);
  // and static things under 8 px leave the passes at every level (perf2's level 4 rule; 4 px before)
  if(PHONE)PERF.px=Math.max(PERF.px,8);
  if(renderer.getPixelRatio()!==o.pr){renderer.setPixelRatio(o.pr);renderer.setSize(innerWidth,innerHeight,false);}
  LK.bloom=o.bloom;P3.U.gq.value=o.gq?1:0;
  CHAR.max=P3.cpu?Math.min(P3.max,12):P3.max;CHAR.near=P3.cpu?Math.min(P3.near,45):P3.near;};}
addEventListener('resize',()=>perfLevel(PERF.level));
PERF.up=-1e9;
const p3Same=(a,b)=>JSON.stringify(p3Opts(a))===JSON.stringify(p3Opts(b));
const p3Key=s=>s.sc+'|'+s.L+'|'+s.cpu;
function p3Go(s){P3.sc=s.sc;P3.cpu=s.cpu;perfLevel(s.L);}
// the next state down: GPU-bound lowers the resolution scale and then the level; CPU-bound skips level 1 (it only saves GPU
// time), and its first step also takes the CPU tier: on its own the tier saves too little where nobody is about, and
// level 2's AO pass is a second submission of the whole scene (1.5-2.4 ms of JS a frame at full speed)
function p3Down(gpu){const s={sc:P3.sc,L:PERF.level,cpu:P3.cpu};
  if(gpu&&s.sc>P3.floor)return{...s,sc:Math.max(P3.floor,Math.round((s.sc-.15)*100)/100)};
  let L=s.L;do L++;while(L<5&&(p3Same(L,L-1)||!gpu&&L===1));
  L=L<=5&&!p3Same(L,s.L)?L:s.L;
  return!gpu&&!s.cpu?{...s,L,cpu:1}:L!==s.L?{...s,L}:null;}
// the next state up: back along the way down, or a level up from where the device started
function p3Up(){if(P3.st.length)return P3.st[P3.st.length-1];let L=PERF.level;if(!L)return null;do L--;while(L>0&&p3Same(L,L-1));return{sc:P3.sc,L,cpu:P3.cpu};}
perfAuto=function(){
  const now=performance.now(),F=PERF.f,J=P3.J;F.push(now-PERF.last);PERF.last=now;J.push(P3.js);if(now-PERF.t0<2000)return;
  const el=now-PERF.t0,md=a=>a.sort((x,y)=>x-y)[a.length>>1],med=md(F),js=md(J);PERF.t0=now;F.length=J.length=0;
  if(!$('#loader').hidden)PERF.wait=3;
  // fixshader keeps AO and sun shadows as they were until the new programs are linked (seconds on a slow machine): a
  // window from before that cannot judge the step
  const o=p3Opts(PERF.level),pend=GFX.ao!==o.ao||sun.castShadow!==o.cast;
  if(el>5000||document.hidden||PERF.wait>0||pend){if(!pend)PERF.wait--;PERF.slow=PERF.fast=0;return;}
  const c=PERF.chk;PERF.chk=null;if(c&&(c.gpu?med>c.med*.9:js>c.js*.9)){p3Go(P3.st.pop());PERF.hold=now+60000;PERF.slow=PERF.fast=0;PERF.wait=1;return;}
  const T=1000/(P3.pace||60),cur={sc:P3.sc,L:PERF.level,cpu:P3.cpu},k=p3Key(cur);
  // paced at 30 fps a frame over 36.7 ms is a dropped one; 41.6 ms (target + 8.3) left a phone at 37-42 ms on level 0
  PERF.slow=med>(P3.pace?T*1.1:T+8.3)?PERF.slow+1:0;PERF.fast=med<T*1.07?PERF.fast+1:0;
  let s;
  if(PERF.slow>=2&&now>PERF.hold&&(s=p3Down(js<med*.6))){PERF.chk={med,js,gpu:js<med*.6};if(now-PERF.up<12000)P3.bad[k]=Math.min(30,(P3.bad[k]||3)*2);P3.st.push(cur);}
  else if((s=p3Up())&&PERF.fast>=(P3.bad[p3Key(s)]||3)){if(P3.st.length)P3.st.pop();PERF.up=now;}
  else return;
  p3Go(s);PERF.slow=PERF.fast=0;PERF.wait=1;
};
// presentation pacing (Helsinki-rides FramePacer) and the JS time of each frame for the GPU/CPU split
{const f0=frame;frame=function(now){
  if(P3.pace){const iv=1000/P3.pace;
    if(!(now>=P3.prev&&now-P3.prev<=250&&P3.next===P3.next))P3.next=now+iv;
    else if(now+.5<P3.next){P3.prev=now;requestAnimationFrame(frame);return;}
    else P3.next+=Math.max(1,Math.floor((now-P3.next+.5)/iv)+1)*iv;
    P3.prev=now;}
  const a=performance.now();f0(now);P3.js=performance.now()-a;};}
// animation cadence: skinned people and GLB animals beyond 30 m pose at 15 Hz, beyond 65 m at 10 Hz (phones, CPU tier);
// their clocks get the whole elapsed time, and a change of mode poses at once
const p3Iv=o=>!(PHONE||P3.cpu)?0:(o=o.position.distanceTo(camera.position))<30?0:o<65?1/15:1/10;
{const a0=charAnim;charAnim=function(st,dt){
  st.p3a=(st.p3a||0)+dt;
  if(st!==CHAR.list[PLAYER_I]&&!st.snap&&st.mode===st.p3m&&st.p3a<p3Iv(st.o)){st.p3s=1;return;}
  st.p3m=st.mode;st.p3s=0;const t=st.p3a;st.p3a=0;a0(st,t);};}
{const m0=mhPose;mhPose=function(e){const so=e.st.o,o=e.o;
  if(e.st.p3s&&e.p3y!=null){o.position.set(so.position.x,so.position.y+e.p3y,so.position.z);o.rotation.y=so.rotation.y;return;}
  m0(e);e.p3y=o.position.y-so.position.y;};}
{const u0=updateAnimals;updateAnimals=function(dt){
  if(AG)for(const r of AG.rigs)if(!r.mx.p3){const m=r.mx,f=m.update;let a=0,c=null;m.p3=1;
    m.update=function(d){a+=d;if(r.a&&r.cur===c&&a<p3Iv(r.holder))return m;c=r.cur;d=a;a=0;return f.call(m,d);};}
  u0(dt);};}
// CPU tier: traffic past 400 m of the camera, which perfTick already hides, is not driven until it is nearer
{const t0=updateTraffic;updateTraffic=function(dt){
  if(!P3.cpu)return t0(dt);const all=world.cars,cp=camera.position;
  const sub=all.filter(c=>!c.ai||c.cop||c===player.car||(c.x-cp.x)**2+(c.z-cp.z)**2<16e4),was=new Set(sub);world.cars=sub;
  // cars removed or added inside (sunk cars, police2's new units) carry over to the whole list
  try{t0(dt);}finally{const now=new Set(world.cars);world.cars=all;
    for(let i=all.length;i--;)if(was.has(all[i])&&!now.has(all[i]))all.splice(i,1);for(const c of now)if(!was.has(c))all.push(c);}};}
// far townsfolk: the 27 mannequin part meshes drew all PED_ALL slots in every pass, the hidden (zero scale) and the near
// skinned ones (parked 10 km down) too: 54-81 draw calls and 0.6 M triangles. One mesh of all the parts draws them instead,
// one instance per person with a part within 6 m of the view (a shadow's reach), its part matrices and colours read from a
// texture. The part meshes stay the record everyone writes; they leave layer 0 for the render (pedMesh[1]'s children, the
// skinned people, draw as before). On phones they cast no sun shadow (they stand 45-60 m and more away)
{const K=pedMesh.length,C=K*5,T=new THREE.DataTexture(new Float32Array(C*PED_ALL*4),C,PED_ALL,THREE.RGBAFormat,THREE.FloatType),
  F=new THREE.Frustum(),M=new THREE.Matrix4(),S=new THREE.Sphere(new THREE.Vector3(),6),U={value:T},
  vs=s=>s.replace('void main() {','uniform highp sampler2D uPedT;\nattribute float aPart;\nvoid main() {\n  int pr=gl_InstanceID,pc=int(aPart+.5)*5;\n'+
      '  mat4 pedM=mat4(texelFetch(uPedT,ivec2(pc,pr),0),texelFetch(uPedT,ivec2(pc+1,pr),0),texelFetch(uPedT,ivec2(pc+2,pr),0),texelFetch(uPedT,ivec2(pc+3,pr),0));')
    .replace(/#include <(project_vertex|defaultnormal_vertex|worldpos_vertex)>/g,(a,k)=>THREE.ShaderChunk[k].replace(/instanceMatrix/g,'pedM'))
    .replace('#include <color_vertex>',THREE.ShaderChunk.color_vertex.replace('instanceColor.rgb','texelFetch(uPedT,ivec2(pc+4,pr),0).rgb')),
  patch=m=>{m.onBeforeCompile=function(sh){sh.uniforms.uPedT=U;sh.vertexShader=vs(sh.vertexShader);};return m;},
  mat=patch(pedMats.clone()),dm=patch(new THREE.MeshDepthMaterial());
  let one=null,geos=[];
  // clothes and gear swap part geometries after load: the merged one follows
  const build=()=>{geos=pedMesh.map(m=>m.geometry);let nv=0,ni=0;for(const g of geos){const c=g.attributes.position.count;nv+=c;ni+=g.index?g.index.count:c;}
    const P=new Float32Array(nv*3),N=new Float32Array(nv*3),A=new Float32Array(nv),I=new Uint32Array(ni);let v=0,x=0;
    geos.forEach((g,k)=>{const p=g.attributes.position,n=g.attributes.normal,c=p.count;
      for(let j=0;j<c;j++){const o=(v+j)*3;P[o]=p.getX(j);P[o+1]=p.getY(j);P[o+2]=p.getZ(j);if(n){N[o]=n.getX(j);N[o+1]=n.getY(j);N[o+2]=n.getZ(j);}A[v+j]=k;}
      if(g.index)for(let j=0;j<g.index.count;j++)I[x++]=g.index.getX(j)+v;else for(let j=0;j<c;j++)I[x++]=v+j;v+=c;});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));
    g.setAttribute('aPart',new THREE.BufferAttribute(A,1));g.setIndex(new THREE.BufferAttribute(I,1));
    if(one){scene.remove(one);one.geometry.dispose();}
    one=new THREE.InstancedMesh(g,mat,PED_ALL);one.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(PED_ALL*3).fill(1),3);
    one.frustumCulled=false;one.castShadow=pedMesh[0].castShadow&&!PHONE;one.receiveShadow=pedMesh[0].receiveShadow;one.customDepthMaterial=dm;one.name='pedOne';scene.add(one);};
  build();
  const g0=gfxRender;gfxRender=function(){
    if(geos.some((g,k)=>g!==pedMesh[k].geometry))build();
    camera.updateMatrixWorld();F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const d=T.image.data,L=pedMesh.map(m=>m.layers.mask);let n=0;
    for(let i=0;i<PED_ALL;i++){let live=false;const r=n*C*4;
      for(let k=0;k<K;k++){const m=pedMesh[k],e=m.instanceMatrix.array,q=i*16,o=r+k*20;
        S.center.set(e[q+12],e[q+13],e[q+14]);
        if(!m.visible||e[q]===0&&e[q+1]===0&&e[q+2]===0||e[q+13]<-5e3||!F.intersectsSphere(S)){d.fill(0,o,o+16);continue;}
        d.set(e.subarray(q,q+16),o);const c=m.instanceColor?m.instanceColor.array:null;d[o+16]=c?c[i*3]:1;d[o+17]=c?c[i*3+1]:1;d[o+18]=c?c[i*3+2]:1;d[o+19]=1;live=true;}
      if(live)n++;}
    one.count=n;one.visible=n>0;T.needsUpdate=n>0;for(const m of pedMesh)m.layers.disable(0);
    try{return g0.apply(this,arguments);}finally{pedMesh.forEach((m,k)=>m.layers.mask=L[k]);}};}
// sun shadows: one depth material served every caster, and three.js rebuilt its program parameters whenever the next caster
// was of another kind (plain, instanced with or without colours, skinned), some 35 times a frame on the phone: instanced and
// skinned casters get a copy per kind. Alpha-tested and multi-material casters, and InstancedMesh2 (its own hook), as before
{const V=new Map();THREE.Object3D.prototype.onBeforeShadow=function(r,o,c,sc,g,dm){
  const m=o.material;if(o.customDepthMaterial||Array.isArray(m)||m.alphaTest>0||m.alphaMap||m.displacementMap||m.alphaToCoverage||m.clipShadows)return;
  const k=o.isSkinnedMesh?'s':o.isInstancedMesh?(o.instanceColor?'ic':'i'):'';if(!k)return;
  let d=V.get(k);if(!d)V.set(k,d=dm.clone());o.customDepthMaterial=d;};}
{const G=window.__GFX||{};if(G.level!=null)perfLevel(+G.level);else if(G.auto!==false)perfLevel(P3.start);else perfLevel(0);}
