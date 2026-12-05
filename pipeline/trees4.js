// ---------- trees4: far crowns and plants are impostors baked from their own leaf cards (add_trees4.py; after trees3, bushes) ----------
// At load each card volume (round, weeping and spruce crowns, hedge and shrub looks) is rendered from T4.N x T4.N directions over
// the upper hemisphere (hemi-octahedral) into one atlas: shade, normal and leaf coverage, not colour. Past the card range every
// crown and plant is one quad that blends its four nearest views and is lit like the cards (same two-tone, light through
// leaves, sky through leaves, snow, fog, night), so near and far are one look. It casts a leaf-shaped shadow facing the sun.
// The cards shrink into the crown over trees3's band while the quad grows, as the blob did; the faceted blobs are no longer drawn.
const T4={N:6,pad:.04,lodMax:4,
  // direct sun on an impostor: a card crown shades itself more deeply than the leaf-depth estimate below can (matched by crowns-only renders)
  sun:.9,
  // the bushes' baked core against their near core, which sits deeper in the cards' shade than the bake sees (matched by test_trees4's hedge sweep)
  core:.6};
T3.imp=!PHONE;
let t4=null;
const T4GL={
  pars:`uniform vec3 uCam3;uniform vec2 uF3;uniform vec3 uL3;uniform vec4 uSl[8];uniform vec3 uD[8];uniform float uE[8];attribute float aSl;
varying vec4 vQa,vQb,vB,vW;varying vec3 vX4;
vec2 t4Oct(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);return vec2(d.x+d.z,d.z-d.x);}
vec3 t4Dec(vec2 e){vec3 d=vec3(e.x-e.y,0.,e.x+e.y)*.5;d.y=1.-abs(d.x)-abs(d.z);return normalize(d);}
void t4Basis(vec3 d,out vec3 r,out vec3 u){r=abs(d.y)>.999?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),d));u=cross(d,r);}
`,
  // the quad in the volume's bake space, perpendicular to the view, and where its corners fall in the four nearest views
  vert:V=>`vec3 transformed=vec3(0.);
int si=int(aSl+.5);vec4 sl=uSl[si];vec3 D=uD[si];vec2 ex=vec2(sl.w,uE[si]);mat3 im4=mat3(instanceMatrix);
vec3 c3=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
float s4=smoothstep(0.,.25,smoothstep(uF3.x,uF3.y,distance(c3,uCam3))),r4=length(im4[0]);
vX4=vec3(sl.z,0.,D.y>1.5?1.:0.);
if(s4>0.){
  vec3 d=normalize(D*(inverse(im4)*(${V}))),r,u;t4Basis(d,r,u);
  vec3 pb=position.x*ex.x*r+position.y*ex.y*u;transformed=pb/D*s4;
  vec2 g=(t4Oct(normalize(vec3(d.x,max(d.y,0.),d.z)))*.5+.5)*${T4.N-1}.,i0=min(floor(g),vec2(${T4.N-2}.)),f=g-i0;
  vW=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);vB=vec4(sl.xy,i0);
  vec2 q[4];for(int k=0;k<4;k++){vec3 rf,uf;t4Basis(t4Dec((i0+vec2(k%2,k/2))/${T4.N-1}.*2.-1.),rf,uf);q[k]=vec2(dot(pb,rf),dot(pb,uf))/ex*.5+.5;}
  vQa=vec4(q[0],q[1]);vQb=vec4(q[2],q[3]);
  vX4.y=smoothstep(.3,.6,(uCam3.y-c3.y)/max(distance(c3,uCam3),1.));
}`,
  // premultiplied shade, normal and coverage from the four views, alpha tested
  frag:`uniform sampler2D uAtl;varying vec4 vQa,vQb,vB,vW;varying vec3 vX4;
vec4 t4Get(){vec2 fs=vec2(vX4.x/${T4.N}.),gq=vQa.xy*vX4.x*float(textureSize(uAtl,0).x)/${T4.N}.;
  float lod=clamp(.5*log2(max(dot(dFdx(gq),dFdx(gq)),dot(dFdy(gq),dFdy(gq)))),0.,${T4.lodMax}.);
  vec4 s=vW.x*textureLod(uAtl,vB.xy+(vB.zw+clamp(vQa.xy,0.,1.))*fs,lod)+vW.y*textureLod(uAtl,vB.xy+(vB.zw+vec2(1.,0.)+clamp(vQa.zw,0.,1.))*fs,lod)
    +vW.z*textureLod(uAtl,vB.xy+(vB.zw+vec2(0.,1.)+clamp(vQb.xy,0.,1.))*fs,lod)+vW.w*textureLod(uAtl,vB.xy+(vB.zw+vec2(1.,1.)+clamp(vQb.zw,0.,1.))*fs,lod);
  if(s.a<.5)discard;return s;}
`};
// bake slots into an A x A atlas: {g: card geometry in its unit volume, D: bake-space scale (the volume's usual proportions), look:
// 0 leaf, 1 needle, core: geometry inside, drawn at T3.core when seen from above (trees3's core blob) or, with coreSh (its shade),
// always (bushes' dark core), rect: [x, y, size] in atlas pixels}
function t4Bake(slots,A){
  const T=THREE,N=T4.N,rt=new T.WebGLRenderTarget(A,A),sc=new T.Scene(),cam=new T.Camera(),U=t3Shared().U;
  const u={uLeaf:U.uLeaf,uDir:{value:new T.Vector3()},uR:{value:new T.Vector3()},uU:{value:new T.Vector3()},uRb:{value:new T.Vector2()},uD:{value:new T.Vector3()},uS:{value:1},uK:{value:0},uC:{value:1}};
  const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
    vertexShader:`uniform vec3 uDir,uR,uU,uD;uniform vec2 uRb;uniform float uS;attribute float aPh;varying vec3 vP,vN;varying vec2 vUv;varying float vPh3;
void main(){vPh3=aPh;vP=position;vN=normal;vUv=uv;vec3 b=position*uS*uD;gl_Position=vec4(dot(b,uR)/uRb.x,dot(b,uU)/uRb.y,-dot(b,uDir)/uRb.y*.5,1.);}`,
    fragmentShader:`uniform sampler2D uLeaf;uniform float uK,uC;varying vec3 vP,vN;varying vec2 vUv;varying float vPh3;
${T3GL.rf}vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);}
void main(){float sh;
  if(uK>2.5)sh=uC;else if(uK>1.5)sh=(.55+.45*smoothstep(-1.,.9,vP.y))*${T3.coreSh}*(.82+.3*fract(sin(dot(floor(vP*34.),vec3(12.9,78.2,37.7)))*43758.5));
  else{vec2 vU3=vUv;vec4 l=texture2D(uLeaf,uK>.5?${T3GL.uvN}:vUv);float a=uK>.5?l.g:l.r,s=uK>.5?l.a:l.b;if(a<.3)discard;
    sh=(.68+.32*smoothstep(-1.,.9,vP.y))*mix(.8,1.,smoothstep(.1,.85,length(vP)))*(.72+.42*s)*(.86+.2*smoothstep(.3,1.,a));if(uK>.5)sh*=mix(${T3.depth[0].toFixed(3)},${T3.depth[1].toFixed(3)},smoothstep(.2,.95,t3Rf(vP)))*(.88+.24*fract(vPh3*3.7));}
  gl_FragColor=vec4(min(sh/1.3,1.),oct(normalize(vN))*.5+.5,1.);}`});
  const mesh=new T.Mesh(undefined,mat);mesh.frustumCulled=false;sc.add(mesh);
  const ac=renderer.autoClear,cc=renderer.getClearColor(new T.Color()),ca=renderer.getClearAlpha(),prt=renderer.getRenderTarget();
  renderer.autoClear=false;renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();
  const dec=(i,j)=>{const e=[i/(N-1)*2-1,j/(N-1)*2-1],d=new T.Vector3((e[0]-e[1])/2,0,(e[0]+e[1])/2);d.y=1-Math.abs(d.x)-Math.abs(d.z);return d.normalize();};
  const info=[];
  // frame extents: across (always level) the widest level radius, up the widest radius; leaves fill only the middle 60% of a card
  for(const s of slots){const F=Math.floor(s.rect[2]/N),e=[0,0],D=s.D,ext=(x,y,z)=>{x*=D[0];y*=D[1];z*=D[2];e[0]=Math.max(e[0],Math.hypot(x,z));e[1]=Math.max(e[1],Math.hypot(x,y,z));};
    const p=s.g.attributes.position.array;for(let i=0;i<p.length;i+=12)for(let k=0;k<4;k++){const c=j=>(p[i+j]+p[i+3+j]+p[i+6+j]+p[i+9+j])/4;ext(...[0,1,2].map(j=>c(j)+(p[i+k*3+j]-c(j))*.6));}
    if(s.core){const q=s.core.attributes.position;for(let i=0;i<q.count;i++)ext(q.getX(i),q.getY(i),q.getZ(i));}
    u.uRb.value.set(e[0],e[1]).divideScalar(1-2*T4.pad);u.uD.value.fromArray(D);info.push([s.rect[0]/A,s.rect[1]/A,F*N/A,u.uRb.value.x,u.uRb.value.y]);
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){const d=dec(i,j),r=Math.abs(d.y)>.999?new T.Vector3(1,0,0):new T.Vector3(0,1,0).cross(d).normalize();
      u.uDir.value.copy(d);u.uR.value.copy(r);u.uU.value.crossVectors(d,r);rt.viewport.set(s.rect[0]+i*F,s.rect[1]+j*F,F,F);renderer.setRenderTarget(rt);
      mesh.geometry=s.g;u.uS.value=1;u.uK.value=s.look;renderer.render(sc,cam);
      const top=s.coreSh!=null?1:T.MathUtils.smoothstep(d.y,.3,.6)*T3.core;
      if(s.core&&top>0){mesh.geometry=s.core;u.uS.value=top;u.uK.value=s.coreSh!=null?3:2;u.uC.value=s.coreSh;renderer.render(sc,cam);}}}
  const d=new Uint8Array(A*A*4);renderer.readRenderTargetPixels(rt,0,0,A,A,d);
  renderer.setRenderTarget(prt);renderer.autoClear=ac;renderer.setClearColor(cc,ca);rt.dispose();mat.dispose();
  // premultiplied by coverage; each mip level's coverage is scaled so as much passes the .5 test as at full size (Castano)
  for(let i=0;i<d.length;i+=4)if(!d[i+3])d[i]=d[i+1]=d[i+2]=0;
  let c0=0;for(let i=3;i<d.length;i+=4)if(d[i]>127)c0++;c0/=A*A;
  const M=[{data:d,width:A,height:A}];
  for(let s=A/2,p=d;s>=1;s/=2){const q=new Float32Array(s*s*4),w=s*8;
    for(let y=0;y<s;y++)for(let x=0;x<s;x++)for(let c=0;c<4;c++){const i=(y*2*w+x*2*4)+c;q[(y*s+x)*4+c]=(p[i]+p[i+4]+p[i+w]+p[i+w+4])/4;}
    const cov=k=>{let n=0;for(let i=3;i<q.length;i+=4)if(q[i]*k>127)n++;return n/(s*s);};
    let lo=1,hi=8;for(let k=0;k<14;k++){const m=(lo+hi)/2;if(cov(m)<c0)lo=m;else hi=m;}
    const o=new Uint8Array(s*s*4);for(let i=0;i<q.length;i+=4){const a=q[i+3],b=Math.min(255,a*hi),f=a>0?b/a:0;o[i]=q[i]*f;o[i+1]=q[i+1]*f;o[i+2]=q[i+2]*f;o[i+3]=b;}
    M.push({data:o,width:s,height:s});p=q;}
  const tx=new T.DataTexture(d,A,A);tx.mipmaps=M;tx.generateMipmaps=false;tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter;tx.needsUpdate=true;
  return{tx,info};}
// one InstancedMesh for every far crown and plant: instance matrix and colour as the cards', aSl the bake slot
function t4Mesh(n,bake,D){
  const T=THREE,S=t3Shared(),U=S.U,C=x=>`vec3(${x.map(v=>v.toFixed(3))})`;
  const u={uAtl:{value:bake.tx},uSl:{value:bake.info.map(a=>new T.Vector4(...a)).concat(Array(8-bake.info.length).fill(0).map(()=>new T.Vector4()))},uE:{value:bake.info.map(a=>a[4]).concat(Array(8-bake.info.length).fill(1))},
    uD:{value:D.map(a=>new T.Vector3(...a)).concat(Array(8-D.length).fill(0).map(()=>new T.Vector3(1,1,1)))}};
  u.uSM4={value:sun.shadow.matrix};
  const add=sh=>{Object.assign(sh.uniforms,u);for(const k of['uCam3','uF3','uL3','uTr3','uSnow','uSn3'])sh.uniforms[k]=U[k];};
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide});
  mat.onBeforeCompile=sh=>{add(sh);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+T4GL.pars+'varying vec3 vN0,vN1,vN2,vS4,vOff4;')
      .replace('#include <begin_vertex>',T4GL.vert('cameraPosition-c3')+'\nmat3 nm4=normalMatrix*im4;vS4=vec3(dot(im4[0],im4[0]),dot(im4[1],im4[1]),dot(im4[2],im4[2]));vN0=nm4[0]/vS4.x;vN1=nm4[1]/vS4.y;vN2=nm4[2]/vS4.z;vOff4=-(mat3(modelMatrix)*(im4*transformed));');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+T4GL.frag+'uniform float uSnow,uTr3;uniform vec3 uL3,uSn3;uniform mat4 uSM4;varying vec3 vN0,vN1,vN2,vS4,vOff4;')
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nvec4 s4=t4Get();vec3 c4=s4.rgb/s4.a;vec2 e4=c4.gb*2.-1.;vec3 u4=vec3(e4,1.-abs(e4.x)-abs(e4.y));float t4=max(-u4.z,0.);u4.xy+=vec2(u4.x>=0.?-t4:t4,u4.y>=0.?-t4:t4);u4=normalize(u4);\n'+
        'vec3 n4=normalize(vN0*u4.x+vN1*u4.y+vN2*u4.z);float ny4=inverseTransformDirection(n4,viewMatrix).y;\n'+
        // shadows are looked up where the leaf would be, not on the flat quad: out from the crown centre along the baked normal (round
        // crowns), or out from the quad along its level part (spruce, whose normals point up); then 2 m toward the sun as for the cards
        'mat3 V4=mat3(viewMatrix);vec3 w0=(vN0*V4)*vS4.x,w1=(vN1*V4)*vS4.y,w2=(vN2*V4)*vS4.z;\n'+
        'vec3 sh4=uL3*2.+(vX4.z>.5?(w0*u4.x+w2*u4.z)*(.8/max(length(u4.xz),.2)):vOff4+(w0*u4.x+w1*u4.y+w2*u4.z)*.8);')
      .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ] )','vDirectionalShadowCoord[ i ]+uSM4*vec4(sh4,0.) )*'+T4.sun))
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=c4.r*1.3*(1.+'+T3.top+'*vX4.y);\ndiffuseColor.rgb=mix(diffuseColor.rgb,'+C(T3.snow)+',uSnow*.9*mix(1.,uSn3.z,vX4.z)*smoothstep(-.3,.45,ny4));')
      .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=n4;vec3 nonPerturbedNormal=normal;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n#if NUM_DIR_LIGHTS>0\ndiffuseColor.rgb*=mix('+C(T3.shade)+','+C(T3.sun)+',smoothstep(0.,1.,dot(normal,directionalLights[0].direction)));\n#endif')
      .replace('#include <lights_lambert_pars_fragment>',T3GL.lambert);};
  const dm=new T.MeshDepthMaterial();
  dm.onBeforeCompile=sh=>{add(sh);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+T4GL.pars).replace('#include <begin_vertex>',T4GL.vert('uL3'));
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+T4GL.frag).replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nt4Get();');};
  const g=new T.PlaneGeometry(2,2),M=new T.InstancedMesh(g,mat,n);g.setAttribute('aSl',new T.InstancedBufferAttribute(new Float32Array(n),1));
  M.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);
  M.frustumCulled=false;M.castShadow=M.receiveShadow=true;M.customDepthMaterial=dm;worldGroup.add(M);return M;}
function trees4Init(W){
  if(!t3)return;
  const crown=W.treeData[0].cr[0].material,core=new Map();for(const t of TREES)if(t.L&&t.L.material===crown)core.set(t.L,t.hi);
  const sl=[0,0,0];for(const t of W.treeData)sl[T2K[t.k].slot]||(sl[T2K[t.k].slot]=core.get(t.cr[0]));
  const D=[[1,1,1],[1,1,1],[1,2.2,1]],A=1024;
  const bake=t4Bake(['ball','weep','cone'].map((s,i)=>({g:t3Cloud(s),D:D[i],look:i===2?1:0,core:sl[i]||null,rect:[(i%2)*A,(i>>1)*A,A]})),A*2);
  const T=W.treeData,M=t4Mesh(T.length,bake,D),idx=new Map(),a=M.geometry.attributes.aSl.array;
  T.forEach((t,i)=>{const[B,k]=t.cr;M.instanceMatrix.array.set(B.instanceMatrix.array.subarray(k*16,k*16+16),i*16);M.instanceColor.array.set(B.instanceColor.array.subarray(k*3,k*3+3),i*3);a[i]=T2K[t.k].slot;idx.set(t,i);});
  t3.ao.push(M);t4={M,idx,bake,crown};
}
{const f=trees3Init;trees3Init=function(W){f(W);trees4Init(W);};}
// the faceted crowns only show as the top-down core inside card range now, and never cast
{const f=perfTick;perfTick=function(dt){f(dt);if(!t4||perfT!==.25)return;const R=T3.R[PERF.level],cp=camera.position;
  for(const t of TREES)if(t.L&&t.L.material===t4.crown){t.L.castShadow=false;t.L.visible=Math.hypot(t.s.center.x-cp.x,t.s.center.z-cp.z)-t.s.radius<R+8;}};}
{const f=updateFalling;updateFalling=function(dt){f(dt);if(!t4)return;const M=t4.M;let n=0;
  for(const q of falling)if(!q.t4&&q.p.tree){const i=t4.idx.get(q.p.tree),[B,k]=q.p.tree.cr;if(q.done)q.t4=1;if(i==null)continue;M.instanceMatrix.array.set(B.instanceMatrix.array.subarray(k*16,k*16+16),i*16);n++;}
  if(n)M.instanceMatrix.needsUpdate=true;};}
// far plants: hedge and thuja rows, loose hedges and one ball for shrubs and house thujas, with the dark core the near cards have
const T4B={thuja:0,clipped:1,loose:2,round:3,mound:3,upright:3,tall:3};
function t4Bushes(){
  if(!bs||!T3.imp)return;
  const T=THREE,keys=['thuja','clipped','loose','round'],src={},A=512;
  for(const m of bs.src){const k=m.userData.props2.slice(6,-1);if(!src[k])src[k]=m;}
  const slots=keys.map((k,i)=>{const L=BS.look[k],box=L.sh==='box',[kx,ky]=L.f,m=src[k];let core=null,coreSh=.6;
    if(m){const tm=box?new T.Matrix4().makeTranslation(0,ky/2,0).multiply(new T.Matrix4().makeScale(kx/1.6,ky,ky)):new T.Matrix4().makeTranslation(0,.5,0).multiply(new T.Matrix4().makeScale(.5*kx,.5*ky,.5*kx));
      core=m.geometry.clone().applyMatrix4(new T.Matrix4().makeScale(.84,.97,.84)).applyMatrix4(tm.invert());
      // the core is the old mesh at 62% (bushes' bsFade), its colour against the cards' (look colour x BS.dim)
      const c=m.geometry.attributes.color.array,lum=(r,g,b)=>.3*r+.59*g+.11*b;let l=0;for(let j=0;j<c.length;j+=3)l+=lum(c[j],c[j+1],c[j+2]);
      coreSh=T4.core*.62*l/(c.length/3)/lum(...L.c)/BS.dim;}
    return{g:bsGeo(L,L.s),D:L.s,look:0,core,coreSh,rect:[(i%2)*A,(i>>1)*A,A]};});
  const bake=t4Bake(slots,A*2);let c=0;for(const l of bs.grid.values())c+=l.length;
  const M=t4Mesh(c+512,bake,keys.map(k=>BS.look[k].s)),a=M.geometry.attributes.aSl.array;M.count=0;
  for(const l of bs.grid.values())for(const q of l){M.instanceMatrix.array.set(q.m,M.count*16);M.instanceColor.array.set(q.c,M.count*3);a[M.count]=T4B[q.k];M.count++;}
  bs.ao.push(M);bs.imp=M;
}
{const f=bushesInit;bushesInit=function(){f();t4Bushes();};}
// house hedges and thujas join as their houses load: a hedge's cards are built at its own length, the slot's at 1.6 m
{const f=bsHouseBuild;bsHouseBuild=function(H){const n=bs.hm.length;f(H);const M=bs.imp;if(!M)return;const a=M.geometry.attributes.aSl.array,m=new THREE.Matrix4(),c=new THREE.Color();
  for(const I of bs.hm.slice(n)){const{k,len}=I.userData.bs;for(let i=0;i<I.count&&M.count<M.instanceMatrix.count;i++){I.getMatrixAt(i,m);if(len)m.multiply(new THREE.Matrix4().makeScale(len/1.6,1,1));I.getColorAt(i,c);
    M.setMatrixAt(M.count,m);M.setColorAt(M.count,c);a[M.count]=T4B[k];M.count++;}}
  M.instanceMatrix.needsUpdate=M.instanceColor.needsUpdate=M.geometry.attributes.aSl.needsUpdate=true;};}
