// ---------- bushes: leaf-card hedges, thujas and shrubs near the camera (add_bushes.py; needs trees3's t3Cloud/t3Mat) ----------
// props2's faceted plant meshes (hedge rows, thuja rows, shrubs) get leaf cards on their surface within T3.R of the camera, the old mesh
// shrinking under them to a darker solid core (whole again past the band), so a hedge is closed with a leafy outline instead of a box's.
const BS={cap:6000,move:4,dim:.8,
  // plant key -> volume shape, leaf look, cards on the shell at full density (gen: cards made before the shell is kept, shell: the
  // smallest relative radius kept), the old mesh's colour, volume shrink, the instance scale the volume typically gets and the card
  // size in metres cs (cards are built unstretched for it). The old mesh stays under the cards as a darker core (core: its scale).
  look:{thuja:{sh:'box',k:'leaf',n:100,gen:6.5,shell:.8,c:[.17,.34,.21],f:[.86,.9],s:[.9,1.3,.65],cs:.4},clipped:{sh:'box',k:'leaf',n:100,gen:6.5,shell:.8,c:[.28,.46,.2],f:[.9,.92],s:[.9,1.3,.65],cs:.4,flat:1},
    loose:{sh:'box',k:'leaf',n:90,gen:2.2,shell:.55,c:[.34,.5,.22],f:[.94,.96],s:[.9,1.4,.7],cs:.45},round:{sh:'ball',k:'leaf',n:56,gen:1.6,shell:.5,c:[.3,.48,.2],f:[.95,.95],s:[.6,.55,.6],cs:.35},
    mound:{sh:'ball',k:'leaf',n:56,gen:1.6,shell:.5,c:[.34,.5,.23],f:[.95,.95],s:[.55,.5,.55],cs:.35},upright:{sh:'ball',k:'leaf',n:90,gen:2,shell:.7,c:[.2,.38,.19],f:[.95,.95],s:[.6,1.1,.6],cs:.35},
    tall:{sh:'ball',k:'leaf',n:320,gen:2.4,shell:.8,c:[.17,.34,.21],f:[1.15,1],s:[.6,2.2,.6],cs:.4}}};
let bs=null;
const bsFadeC='vec3 c3=(modelMatrix*vec4(aC,1.)).xyz;vF3=smoothstep(uF3.x,uF3.y,distance(c3,uCam3));';
// the old mesh under the cards: near the camera it shrinks (xz about its own origin or aC) to a darker core, past the band it is whole
function bsFade(sh,own,depth){const U=t3Shared().U;sh.uniforms.uCam3=U.uCam3;sh.uniforms.uF3=U.uF3;
  // with trees4's impostors the far plant is the impostor: the core stays through the band and goes when the impostor is whole
  const k=T3.imp?'vec3(.84,.97,.84)*step(vF3,.5)':'vec3(mix(.84,1.,vF3),mix(.97,1.,vF3),mix(.84,1.,vF3))',mid=own?'vec3 o3=aC;transformed=o3+(transformed-o3)*'+k+';':'transformed*='+k+';';
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+T3GL.pars+'varying float vF3;'+(own?'attribute vec3 aC;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(own?bsFadeC:T3GL.fade)+mid);
  if(!depth)sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vF3;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*='+(T3.imp?'.62':'mix(.62,1.,vF3)')+';');
  if(!depth)T3GL.near(sh,U,true);}
const bsGeos=new Map();
// the card volume for a look at instance scale sc (and box length len): cards keep their metre size cs however the instance stretches the volume
function bsGeo(L,sc,len){
  const q=v=>Math.round(v*4)/4,key=[L.sh,L.k,L.n,L.gen,L.shell,L.flat,len&&q(len),...sc.map(q)].join();let g=bsGeos.get(key);if(g)return g;
  g=t3Cloud(L.sh==='box'?{box:len||1.6}:'ball',L.n*L.gen*(len?len/1.6:1)|0);
  const p=g.attributes.position.array,ix=g.index.array,keep=[];
  // only cards whose centre is on the shell stay: the surface is leafy, the inside is the old mesh
  for(let t=0;t<ix.length;t+=6){const c=Math.floor(ix[t]/4)*12,m=[0,1,2].map(a=>(p[c+a]+p[c+3+a]+p[c+6+a]+p[c+9+a])/4);
    const r=L.sh==='box'?(m[1]>0?Math.hypot(m[1],m[2]):Math.abs(m[2]))*2:Math.hypot(...m);if(r>=L.shell)keep.push(...ix.slice(t,t+6));}
  g.setIndex(keep);g.userData.cards=keep.length/6;
  if(L.flat){for(let i=1;i<p.length;i+=3)if(p[i]>0)p[i]*=.35;for(let i=1;i<p.length;i+=3)p[i]=(p[i]+.5)/.675-.5;}
  for(let c=0;c<p.length;c+=12){const m=[0,1,2].map(a=>(p[c+a]+p[c+3+a]+p[c+6+a]+p[c+9+a])/4);
    for(let k=0;k<12;k++)p[c+k]=m[k%3]+(p[c+k]-m[k%3])*L.cs/sc[k%3];}
  g.attributes.position.needsUpdate=true;bsGeos.set(key,g);return g;}
function bushesInit(){
  if(PHONE||bs)return;
  const T=THREE,src=[];worldGroup.traverse(m=>{if(m.isInstancedMesh&&m.userData.props2&&m.userData.props2.startsWith('plant_'))src.push(m);});
  if(!src.length)return;
  const vm=src[0].material,ob=vm.onBeforeCompile,depthOld=new T.MeshDepthMaterial();
  vm.onBeforeCompile=sh=>{ob.call(vm,sh);bsFade(sh);};vm.needsUpdate=true;depthOld.onBeforeCompile=sh=>bsFade(sh,false,true);
  const meshes={},grid=new Map(),M=new T.Matrix4(),A=new T.Matrix4(),S=new T.Matrix4(),C=new T.Color(),ao=[];
  for(const k in BS.look){const L=BS.look[k];if(k==='tall')continue;const{mat,depth}=t3Mat(L.k,true),g=bsGeo(L,L.s),I=new T.InstancedMesh(g,mat,BS.cap);
    I.instanceMatrix.setUsage(T.DynamicDrawUsage);I.count=0;I.visible=false;I.instanceColor=new T.InstancedBufferAttribute(new Float32Array(BS.cap*3),3);I.instanceColor.setUsage(T.DynamicDrawUsage);
    I.frustumCulled=false;I.castShadow=I.receiveShadow=true;I.customDepthMaterial=depth;worldGroup.add(I);meshes[k]=I;ao.push(I);}
  for(const m of src){m.customDepthMaterial=depthOld;ao.push(m);
    const key=m.userData.props2.slice(6,-1),L=BS.look[key];if(!L)continue;const[kx,ky]=L.f,box=L.sh==='box';
    for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const e=M.elements,h=hash(e[12]*.71+e[14]*.43);
      if(box)A.makeTranslation(0,ky/2,0).multiply(S.makeScale((h<.5?-1:1)*kx/1.6,ky,(h<.25||h>.75?-1:1)*ky));
      else A.makeTranslation(0,.5,0).multiply(S.makeScale(.5*kx,.5*ky,.5*kx));
      A.premultiply(M);if(m.instanceColor)m.getColorAt(i,C);else C.setRGB(1,1,1);
      const k=Math.floor(e[12]/16)+','+Math.floor(e[14]/16);let l=grid.get(k);if(!l)grid.set(k,l=[]);
      l.push({k:key,m:A.elements.slice(),c:[C.r*L.c[0]*BS.dim,C.g*L.c[1]*BS.dim,C.b*L.c[2]*BS.dim],x:e[12],z:e[14],src:m,i});}}
  bs={meshes,grid,ao,src,x:1e9,z:0,L:-1,hm:[],todo:BS_H.slice()};
}
// houses whose models carry their own hedges and thujas as boxes and lumps in the building mesh: those triangles are cut out into a
// mesh of their own (the far LOD, dithered out by comp centre) and replaced near the camera by cards of the same oriented box.
// pick(triangle count, box) chooses the pieces of a building mesh; cone/ball: shape of a piece
const BS_H=[
  {B:()=>GVH,pick:(t,b)=>t===76&&b.x>30.5&&b.x<31.9||(t===20||t===56)&&b.z>11.5&&b.y0<1,box:'clipped'},
  {B:()=>AIVH,pick:(t,b)=>t===196&&b.z>1.5&&b.z<4.2&&b.l<1.6&&b.y1-b.y0>3.4,box:'clipped'},
  {B:()=>H5A,whole:['g_hedge','g_jun1','g_jun2','g_jun3'],box:'clipped',ball:'round'}];
function bsComps(g){
  const P=g.attributes.position,I=g.index.array,key=new Map(),ids=new Int32Array(P.count);
  for(let i=0;i<P.count;i++){const k=P.getX(i).toFixed(3)+','+P.getY(i).toFixed(3)+','+P.getZ(i).toFixed(3);if(!key.has(k))key.set(k,key.size);ids[i]=key.get(k);}
  const par=Int32Array.from({length:key.size},(_,i)=>i),f=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
  for(let t=0;t<I.length;t+=3){const a=f(ids[I[t]]);par[f(ids[I[t+1]])]=a;par[f(ids[I[t+2]])]=a;}
  const C=new Map();for(let t=0;t<I.length;t+=3){const r=f(ids[I[t]]);if(!C.has(r))C.set(r,[]);C.get(r).push(t);}
  return[...C.values()];
}
// oriented box of the vertices of the triangles ts: centre (x,z), long axis angle a, extents along it and across, y range
function bsBox(g,ts){
  const P=g.attributes.position,I=g.index.array,vs=new Set();for(const t of ts)for(let k=0;k<3;k++)vs.add(I[t+k]);
  let mx=0,mz=0,y0=1e9,y1=-1e9;for(const v of vs){mx+=P.getX(v);mz+=P.getZ(v);y0=Math.min(y0,P.getY(v));y1=Math.max(y1,P.getY(v));}mx/=vs.size;mz/=vs.size;
  let sxx=0,szz=0,sxz=0;for(const v of vs){const dx=P.getX(v)-mx,dz=P.getZ(v)-mz;sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz;}
  const a=.5*Math.atan2(2*sxz,sxx-szz),c=Math.cos(a),s=Math.sin(a);let u0=1e9,u1=-1e9,w0=1e9,w1=-1e9;
  for(const v of vs){const dx=P.getX(v)-mx,dz=P.getZ(v)-mz,u=dx*c+dz*s,w=-dx*s+dz*c;u0=Math.min(u0,u);u1=Math.max(u1,u);w0=Math.min(w0,w);w1=Math.max(w1,w);}
  return{x:mx+((u0+u1)/2)*c-((w0+w1)/2)*s,z:mz+((u0+u1)/2)*s+((w0+w1)/2)*c,a,l:u1-u0,d:w1-w0,y0,y1};
}
function bsSplit(mesh,pieces){
  const g=mesh.geometry,I=g.index.array,P=g.attributes.position,drop=new Set(pieces.flat());
  const keep=[];for(let t=0;t<I.length;t+=3)if(!drop.has(t))keep.push(I[t],I[t+1],I[t+2]);
  const pos=[],nor=[],uv=[],aC=[],N=g.attributes.normal,U=g.attributes.uv;
  for(const ts of pieces){const b=bsBox(g,ts),c=[b.x,(b.y0+b.y1)/2,b.z];
    for(const t of ts)for(let k=0;k<3;k++){const v=I[t+k];pos.push(P.getX(v),P.getY(v),P.getZ(v));nor.push(N.getX(v),N.getY(v),N.getZ(v));uv.push(U.getX(v),U.getY(v));aC.push(...c);}}
  g.setIndex(keep);
  const v=new THREE.BufferGeometry();v.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));v.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  v.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));v.setAttribute('aC',new THREE.Float32BufferAttribute(aC,3));v.userData.keep=true;
  return v;
}
function bsOwnMat(src){const m=src.clone(),ob=src.onBeforeCompile;m.onBeforeCompile=sh=>{ob.call(m,sh);bsFade(sh,true);};m.customProgramCacheKey=()=>'bsC';return m;}
function bsHouseBuild(H){
  const G=H.B().group,pieces=[],cards=[],M4=THREE.Matrix4;
  G.updateWorldMatrix(true,true);
  // a piece: a thuja (tall, about square), a juniper (g_jun), else a hedge box
  const add=(mesh,b,jun)=>{const hgt=b.y1-b.y0,kind=jun?'ball':b.l<1.9*b.d&&hgt>2.2?'tall':'box',L=BS.look[kind==='box'?H.box:kind==='ball'?H.ball:'tall'],[kx,ky]=L.f,mx=new M4();
    if(kind==='box')mx.makeTranslation(b.x,b.y0+hgt*ky/2,b.z).multiply(new M4().makeRotationY(-b.a)).multiply(new M4().makeScale(1,hgt*ky,b.d*ky));
    else mx.makeTranslation(b.x,(b.y0+b.y1)/2,b.z).multiply(new M4().makeRotationY(-b.a)).multiply(new M4().makeScale(b.l/2*kx,hgt/2*ky,b.d/2*kx));
    mesh.updateWorldMatrix(true,false);mx.premultiply(mesh.matrixWorld);
    cards.push({L,m:mx,sc:kind==='box'?[1,hgt*ky,b.d*ky]:[b.l/2*kx,hgt/2*ky,b.d/2*kx],len:kind==='box'&&b.l*kx});};
  const meshes=[];G.traverse(q=>{if(q.isMesh&&!q.userData.bsDone)meshes.push(q);});
  for(const mesh of meshes){const g=mesh.geometry;
    if(H.whole){if(!H.whole.includes(mesh.name))continue;
      if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);
      const b=bsBox(g,[...Array(g.index.count/3).keys()].map(i=>i*3)),c=[b.x,(b.y0+b.y1)/2,b.z];
      if(!g.attributes.aC)g.setAttribute('aC',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).map((_,i)=>c[i%3]),3));
      mesh.material=bsOwnMat(mesh.material);mesh.customDepthMaterial=bsDepthOwn();add(mesh,b,mesh.name.startsWith('g_jun'));pieces.push(mesh);continue;}
    if(!g.index||g.attributes.position.count>1e5)continue;
    const sel=bsComps(g).filter(ts=>H.pick(ts.length,bsBox(g,ts))),boxes=sel.map(ts=>bsBox(g,ts));
    if(!sel.length)continue;
    const veg=new THREE.Mesh(bsSplit(mesh,sel),bsOwnMat(mesh.material));veg.castShadow=veg.receiveShadow=true;veg.customDepthMaterial=bsDepthOwn();veg.frustumCulled=false;
    mesh.parent.add(veg);veg.userData.bsDone=mesh.userData.bsDone=true;pieces.push(veg);
    for(const b of boxes)add(mesh,b);}
  // pieces sharing a volume shape and about one scale go in one InstancedMesh
  const grp=new Map();for(const c of cards){const k=[c.L.k,c.L.n,c.L.sh,c.L.flat,c.len?c.len.toFixed(1):'',...c.sc.map(v=>(Math.round(v*4)/4))].join();if(!grp.has(k))grp.set(k,[]);grp.get(k).push(c);}
  const I=[];
  for(const l of grp.values()){const L=l[0].L,{mat,depth}=t3Mat(L.k,true),m=new THREE.InstancedMesh(bsGeo(L,l[0].sc,l[0].len),mat,l.length),col=new THREE.Color(...L.c).multiplyScalar(BS.dim);
    l.forEach((c,i)=>{m.setMatrixAt(i,c.m);m.setColorAt(i,col);});
    m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.customDepthMaterial=depth;m.visible=false;m.userData.bs={k:Object.keys(BS.look).find(k=>BS.look[k]===L),len:l[0].len};
    worldGroup.add(m);I.push(m);bs.hm.push(m);bs.ao.push(m);}
  bs.ao.push(...pieces);
  const c=new THREE.Vector3().setFromMatrixPosition(G.matrixWorld);(bs.hh||(bs.hh=[])).push({x:c.x,z:c.z,I,id:H.B().id,n:cards.length});
}
const bsDepthOwn=()=>{const d=new THREE.MeshDepthMaterial();d.onBeforeCompile=sh=>bsFade(sh,true,true);return d;};
function bushesUpdate(){
  const S=bs;if(!S)return;const L=PERF.level,R=T3.R[L],cp=camera.position;
  for(let i=S.todo.length;i--;){const B=S.todo[i].B();if(B.loaded&&B.group){const H=S.todo.splice(i,1)[0];bsHouseBuild(H);S.L=-1;}}
  for(const h of S.hh||[]){const v=R>0&&Math.hypot(h.x-cp.x,h.z-cp.z)<R+60;for(const I of h.I)I.visible=v;}
  if(S.L===L&&Math.hypot(cp.x-S.x,cp.z-S.z)<BS.move)return;
  S.L=L;S.x=cp.x;S.z=cp.z;
  for(const I of S.hm)I.geometry.setDrawRange(0,Math.round(I.geometry.userData.cards*T3.n[L])*6);
  for(const k in S.meshes){const M=S.meshes[k];M.count=0;M.geometry.setDrawRange(0,Math.round(M.geometry.userData.cards*T3.n[L])*6);}
  if(R>0){const r=R+BS.move+2,i0=Math.floor((cp.x-r)/16),i1=Math.floor((cp.x+r)/16),j0=Math.floor((cp.z-r)/16),j1=Math.floor((cp.z+r)/16);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=S.grid.get(i+','+j);if(!l)continue;
      for(const q of l){if(Math.hypot(q.x-cp.x,q.z-cp.z)>r)continue;const M=S.meshes[q.k];if(M.count>=BS.cap)continue;
        M.instanceMatrix.array.set(q.m,M.count*16);M.instanceColor.array.set(q.c,M.count*3);M.count++;}}}
  for(const k in S.meshes){const M=S.meshes[k];M.visible=M.count>0;M.instanceMatrix.needsUpdate=M.instanceColor.needsUpdate=true;}
  // past the band the impostors draw the plants: the old meshes' cells are not drawn at all
  if(S.imp)for(const m of S.src){const b=m.boundingSphere||m.computeBoundingSphere()||m.boundingSphere;m.visible=b.center.distanceTo(cp)-b.radius<R+8;}
}
{const be=buildExtra;buildExtra=function(){const r=be.apply(this,arguments);bushesInit();return r;};}
const _gfxRenderB=gfxRender;
gfxRender=function(){bushesUpdate();_gfxRenderB();};
const _perfAOVisB=perfAOVis;
perfAOVis=function(){_perfAOVisB.call(this);if(bs)for(const M of bs.ao)if(M.visible){M.visible=false;this._visibilityCache.push(M);}};
