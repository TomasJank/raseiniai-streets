// ---------- trees5: ez-tree trees near the camera, their impostors re-baked from them (add_trees5.py; after trees4) ----------
// Within T5.R at the levels in T5.on, a tree of a kind in TREES5.models is a trunk, branches and twig cards grown by ez-tree
// (pipeline/trees5/build.mjs): one InstancedMesh pair per model. A model is stored in its crown's unit frame, so trees2's crown
// matrix places it (and drops it when the tree falls) over the crown trees2 measured; below the lowest branch the trunk
// stretches down to that tree's ground. Twig cards use trees3's leaf shader (fade band, wind, light through leaves, snow,
// thinning near the camera and the player) with the twig atlas sampled instead; over the band the branches shrink onto the
// trunk's axis while trees2's trunk cylinder grows back. Past it one impostor mesh as trees4's, baked from these models (their
// trunk and branches in bark colour) plus trees4's willow and cone looks, takes over. Willow, spruce and thuja stay on cards;
// phones and levels 3-5 keep trees3/trees4.
// R: the models' own range (not trees3's T3.R): past it these kinds are impostors, on their own band (uF5); willow, spruce
// and thuja keep trees3's cards to T3.R. A model and its impostor outline agree better the farther the hand-over (eye-level
// silhouette overlap .85 at 45 m, .87 at 55 m, .88 past 70 m: perspective and views from below the crown, which a hemisphere of
// flat views cannot hold). At 60 m with a 2048 atlas (85 texels a view) the impostor was drawn 3-4 times magnified at 1440p,
// blocky and flat against the lacy model; at 90 m with 4096 (170 texels) it is 0.9-1.4 times (work/v93/popin-trees-2026-12-03/):
// 14% more triangles and 0.35 ms in the densest stand, 84 MB more texture and 0.5 s more bake at load, so a weak GPU (perf3)
// keeps 2048. The twig cards cast shadows only to sh m, the impostor beyond (band uS5).
// Levels 1 and 2 keep the models to 20 m, their impostors past it (to 45 m those cost 0.9-1.0 ms of GPU at 1440p x .7 over
// cards and trees4's impostors, and level 1 saved only 9-14% of the frame; to 20 m 0.3-0.5 ms, and it saves 15-20% against
// 19-25% before). Levels 3-4 are for vertex-bound and software GPUs: a model is 3,000-3,700 triangles (141k within 15 m of the
// densest stand against 19k of cards to 35 m), so they keep cards (work/v93/leaftrees2-2026-12-05/cost/)
const T5={on:[1,1,1,0,0,0],R:[90,20,20,0,0,0],sh:40,cap:2048,atlas:4096,
  // twig turn in radians per unit of trees3's wind (its cards turn .55)
  wind:.2,
  // a model's impostor against the model, in brightness (1.06 at 2048 and 60 m; at 4096 and 90 m it is .94-1.09 of the model at
  // 1440p, 1.00-1.17 at 720p without)
  imp:1,
  // the impostor's four view weights raised to this and renormalised: a gap between twigs in the nearest view stays open
  // (twig gaps .77-.85 of the model's against .67-.82 blended plainly), with no step in an orbit
  K:3,
  // clear trunk under the crown (m above the tree's ground): street and forest kinds, apple. A crown reaching lower is squashed
  // in height about its top (its top and width stay trees2's) until its lowest limb is there; under smin the limbs are left out
  clear:[2.2,1.6],smin:.5};
let t5=null;
// a GLB mesh as float attributes in the crown frame (the file is quantized, its node transform undoes that)
function t5Geo(o){const q=o.geometry,g=new THREE.BufferGeometry();
  for(const [k,a] of Object.entries(q.attributes)){const n=a.itemSize,f=new Float32Array(a.count*n);for(let i=0;i<a.count;i++)for(let c=0;c<n;c++)f[i*n+c]=a.getComponent(i,c);
    g.setAttribute(k==='_ph'?'aPh':k,new THREE.BufferAttribute(f,n));}
  g.setIndex(q.index);return g.applyMatrix4(o.matrixWorld);}
// twig atlas laid out as trees3's leaf texture: R and G coverage, B and A shade; twig alpha .5 lands on trees3's .3 cut. Each
// mip level's coverage is scaled so as much passes the cut as at full size, as t3Tex does
function t5Atlas(im){
  const S=im.width,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
  const s=x.getImageData(0,0,S,S).data,d=new Uint8Array(S*S*4);
  for(let i=0;i<d.length;i+=4){const a=s[i+3]/255;d[i]=d[i+1]=255*(a<.5?a*.6:.3+(a-.5)*1.4);d[i+2]=d[i+3]=s[i];}
  const cov=(a,k)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]*k>=77)n++;return n/(a.length/4);},c0=cov(d,1),M=[{data:d,width:S,height:S}];
  for(let w=S/2,p=d;w>=1;w/=2){const q=new Float32Array(w*w*4),r=w*8;
    for(let y=0;y<w;y++)for(let x=0;x<w;x++)for(let c=0;c<4;c++){const i=y*2*r+x*8+c;q[(y*w+x)*4+c]=(p[i]+p[i+4]+p[i+r]+p[i+r+4])/4;}
    let lo=1,hi=8;for(let k=0;k<14;k++){const m=(lo+hi)/2;if(cov(q,m)<c0)lo=m;else hi=m;}
    const o=new Uint8Array(w*w*4);for(let i=0;i<q.length;i+=4){o[i]=o[i+1]=Math.min(255,q[i]*hi);o[i+2]=q[i+2];o[i+3]=q[i+3];}
    M.push({data:o,width:w,height:w});p=q;}
  const tx=new THREE.DataTexture(d,S,S);tx.mipmaps=M;tx.generateMipmaps=false;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.magFilter=THREE.LinearFilter;tx.anisotropy=4;tx.needsUpdate=true;return tx;}
// twig cards: trees3's leaf material and its depth material, the leaf lookup moved into the card's atlas tile. The wind turns
// the twig about its stem (the tile's v = 0 edge) instead of the card's centre, and less: a turning twig moves the crown's
// outline (a cluster card's texture turning about its centre does not) and the impostor's does not move
function t5LeafMats(tx,uF,uS){
  const {mat,depth}=t3Mat('leaf',true),u={value:tx},lift='transformed.y=1.+(transformed.y-1.)*abs(aS5.w);',tile='vec2 t5=floor(uv*2.);vT5=t5*.5;vec2 l5=(uv*2.-t5-.002)/.996;';
  const frag=sh=>{sh.uniforms.uLeaf5=u;sh.fragmentShader=sh.fragmentShader.replace('varying vec2 vU3;','varying vec2 vU3,vT5;uniform sampler2D uLeaf5;')
    .replace('texture2D(uLeaf,vU3)','texture2D(uLeaf5,vT5+(.002+.996*clamp(vU3,0.,1.))*.5)');};
  const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});m.defines={...mat.defines};
  m.onBeforeCompile=(sh,r)=>{mat.onBeforeCompile(sh,r);frag(sh);sh.uniforms.uF3=uF;sh.vertexShader=sh.vertexShader.replace('varying vec2 vU3;','varying vec2 vU3,vT5;attribute vec4 aS5;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+lift)
    .replace('vU3=mat2(',tile+'vU3=mat2(').replace('*(uv-.5)+.5;','*(l5-vec2(.5,0.))+vec2(.5,0.);').replace('*uWind3*.55;','*uWind3*'+T5.wind+';');};
  const dm=new THREE.MeshDepthMaterial();dm.defines={...depth.defines};
  dm.onBeforeCompile=(sh,r)=>{depth.onBeforeCompile(sh,r);frag(sh);sh.uniforms.uF3=uF;sh.uniforms.uS5=uS;sh.vertexShader=sh.vertexShader.replace('varying vec2 vU3;','varying vec2 vU3,vT5;uniform vec2 uS5;attribute vec4 aS5;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+lift).replace('vU3=uv;',tile+'vU3=l5;')
    .replace('vLp3=position;','transformed*=1.-smoothstep(.05+aPh*.55,.45+aPh*.55,smoothstep(uS5.x,uS5.y,distance(c3,uCam3)));vLp3=position;');};
  return[m,dm];}
// the trunk is ez-tree's first branch: rings of segments + 1 vertices (the last repeats the first) from the ground up
function t5Rings(g,[rings,per]){const p=g.attributes.position,a=new Float32Array(p.count*4);
  for(let j=0;j<rings;j++){let x=0,y=0,z=0;for(let i=0;i<per-1;i++){const v=j*per+i;x+=p.getX(v);y+=p.getY(v);z+=p.getZ(v);}
    for(let i=0;i<per;i++)a.set([x/(per-1),y/(per-1),z/(per-1),1],(j*per+i)*4);}
  return new THREE.BufferAttribute(a,4);}
// branches: bark, brought per instance to the brightness of the kind's trunk cylinder (its own hue kept). Above the lowest limb
// (aS5.x) the tree is squashed about its top by |aS5.w|, the trunk below stretches by aS5.y to the ground, and its rings (aTc:
// ring centre, 1 on the trunk) widen by aS5.z to trees2's cylinder; aS5.w < 0 leaves the limbs out. Limbs (not the trunk) near
// the camera and the line to the player are cut as trees3 thins leaves there; snow on top
function t5BarkMats(tx,uF){
  const U=t3Shared().U,v=sh=>{sh.uniforms.uCam3=U.uCam3;sh.uniforms.uF3=uF;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+T3GL.pars+'attribute vec4 aS5;attribute vec4 aTc;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nif(aTc.w>.5)transformed.xz=aTc.xz+(transformed.xz-aTc.xz)*aS5.z;\nfloat s5=abs(aS5.w);transformed.y=position.y<aS5.x?1.+(aS5.x-1.)*s5+(position.y-aS5.x)*aS5.y:1.+(position.y-1.)*s5;\nif(aS5.w<0.&&aTc.w<.5)transformed=vec3(0.);\n'+T3GL.fade+'transformed.xz*=1.-vF3;');};
  const m=new THREE.MeshLambertMaterial({map:tx});
  m.onBeforeCompile=sh=>{v(sh);T3GL.near(sh,U);sh.uniforms.uSnow=ENV.snow;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vTr5;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTr5=aTc.w;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSnow;varying float vTr5;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vTr5<.5&&t3Near()<.5)discard;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.92,.95),uSnow*.85*smoothstep(.2,.7,inverseTransformDirection(normal,viewMatrix).y));');};
  const dm=new THREE.MeshDepthMaterial();dm.onBeforeCompile=v;return[m,dm];}
function trees5Init(W){
  if(PHONE||!t4||!ASSETS.has('trees5'))return;
  const img=id=>{const i=new Image();i.src=ASSETS.src(id,'image/webp');return i.decode().then(()=>i);};
  const p=Promise.all([ASSETS.load('trees5'),img('asset_trees5_leaves'),img('asset_trees5_bark')]).then(([G,a,b])=>t5Build(W,G,a,b));
  // the boot screen waits for it, so its programs are built with the rest
  const fs=typeof FS!=='undefined'&&FS;if(fs&&fs.hold){fs.pending.add(p);const d=()=>fs.pending.delete(p);p.then(d,d);}
}
function t5Build(W,G,leafIm,barkIm){
  const T=THREE,MD=TREES5.models,U=t3Shared().U,geo={};G.scene.updateMatrixWorld(true);G.scene.traverse(o=>{if(o.isMesh)geo[o.name]=t5Geo(o);});
  const leaf=t5Atlas(leafIm),bark=new T.Texture(barkIm);bark.flipY=false;bark.colorSpace=T.SRGBColorSpace;bark.wrapS=T.RepeatWrapping;bark.anisotropy=4;bark.needsUpdate=true;
  const uF5={value:new T.Vector2(-2,-1)},uS5={value:new T.Vector2(-2,-1)},[lm,ld]=t5LeafMats(leaf,uF5,uS5),[bm,bd]=t5BarkMats(bark,uF5),n=T5.cap,c=new T.Color();
  const ms=MD.map(m=>{const L=new T.InstancedMesh(geo[m.id+'_l'],lm,n),B=new T.InstancedMesh(geo[m.id+'_b'],bm,n),s=new T.InstancedBufferAttribute(new Float32Array(n*4),4),b=TREES5.barkMean[m.bark];
    L.instanceMatrix.setUsage(T.DynamicDrawUsage);B.instanceMatrix=L.instanceMatrix;B.geometry.setAttribute('aS5',s);L.geometry.setAttribute('aS5',s);B.geometry.setAttribute('aTc',t5Rings(B.geometry,m.trunk));c.setHex(T2K[m.kind].tc);
    for(const X of[L,B]){X.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);X.instanceColor.setUsage(T.DynamicDrawUsage);
      X.count=0;X.visible=false;X.frustumCulled=false;X.castShadow=X.receiveShadow=true;worldGroup.add(X);}
    L.customDepthMaterial=ld;B.customDepthMaterial=bd;return{L,B,s,tint:Array(3).fill((.3*c.r+.59*c.g+.11*c.b)/(.3*b[0]+.59*b[1]+.11*b[2]))};});
  // each tree: its model (by position), the frame's lowest limb, the trunk stretch to its own ground, the trunk's widening to
  // trees2's cylinder (base radius w) and the squash that lifts its lowest limb to T5.clear
  const by={};MD.forEach((m,i)=>(by[m.kind]||(by[m.kind]=[])).push(i));
  for(const t of W.treeData){const l=by[t.k];if(!l)continue;const i=l[Math.min(l.length-1,Math.floor(hash(t[0]*2.3+t[1]*.7)*l.length))],m=MD[i],[r,cv,cc]=t2Shape(t.k,t[2],t[3]),sy=m.cone?2*cv:cv,g=-(t[2]-cc)/sy,w=(.12+t[2]*.012)*(t.k===1?.7:1),
      lo=g+T5.clear[t.k===2?1:0]/sy,sq=Math.max(T5.smin,lo>m.ys?(1-lo)/(1-m.ys):1),ys=1+(m.ys-1)*sq;
    t.t5=[i,m.ys,Math.max(.02,(g-ys)/(m.gm-m.ys)),clamp(w/(r*m.rb),.5,4),lo>1+(m.ys-1)*T5.smin?-sq:sq];}
  const g5=new Map(),g3=new Map();for(const [k,l] of t3.grid){const a=l.filter(t=>t.t5),b=l.filter(t=>!t.t5);if(a.length)g5.set(k,a);if(b.length)g3.set(k,b);}
  // trees2's trunk cylinders of these kinds give way to the models inside the band: per chunk the shared cylinder's attributes
  // plus a flag per instance
  const tk=new Map();
  for(const t of W.treeData){const [K,i]=t.tk;let a=tk.get(K);
    if(!a){const g0=K.geometry,g=new T.BufferGeometry();for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]);g.setIndex(g0.index);
      a=new Float32Array(K.count);g.setAttribute('aE5',new T.InstancedBufferAttribute(a,1));K.geometry=g;tk.set(K,a);}
    if(t.t5)a[i]=1;}
  const tm=W.treeData[0].tk[0].material,o0=tm.onBeforeCompile,tp=sh=>{sh.uniforms.uCam3=U.uCam3;sh.uniforms.uF5=uF5;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uCam3;uniform vec2 uF5;attribute float aE5;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz*=1.-aE5*(1.-smoothstep(uF5.x,uF5.y,distance((modelMatrix*instanceMatrix*vec4(0.,.5,0.,1.)).xyz,uCam3)));');};
  tm.onBeforeCompile=function(sh,r){o0.call(this,sh,r);tp(sh);};tm.needsUpdate=true;
  const td=new T.MeshDepthMaterial();td.onBeforeCompile=tp;for(const K of tk.keys())K.customDepthMaterial=td;
  // the impostors: trees4's three looks (their cards, trees3's leaf texture) and one slot per model: its twig cards and, above
  // the lowest branch, its trunk (widened by the model's median, as drawn near) and branches, baked at shade 1.3, which no leaf
  // reaches. Those texels make a bark mask, and the impostor colours them with the tree's bark. Baked apart into one 4 x 4
  // layout, merged
  const crown=t4.crown,core=new Map();for(const t of TREES)if(t.L&&t.L.material===crown)core.set(t.L,t.hi);
  const sl=[0,0,0];for(const t of W.treeData)sl[T2K[t.k].slot]||(sl[T2K[t.k].slot]=core.get(t.cr[0]));
  const A=P3.weak?2048:T5.atlas,Q=A/4,rect=i=>[(i%4)*Q,(i>>2)*Q,Q],D0=[[1,1,1],[1,1,1],[1,2.2,1]],D1=MD.map(m=>[1,m.cone?2*m.T:Math.min(m.T,1.5),1]);
  const wood=i=>{const g=ms[i].B.geometry,p=g.attributes.position,nn=g.attributes.normal,c=g.attributes.aTc,I=g.index.array,ys=MD[i].ys,P=[],N=[];
    const f=W.treeData.filter(t=>t.t5&&t.t5[0]===i).map(t=>t.t5[3]).sort((x,y)=>x-y),fm=f.length?f[f.length>>1]:1;
    for(let k=0;k<I.length;k+=3)if([0,1,2].every(j=>p.getY(I[k+j])>=ys))for(let j=0;j<3;j++){const q=I[k+j],w=c.getW(q)>.5?fm:1;
      P.push(c.getX(q)*(1-w)+p.getX(q)*w,p.getY(q),c.getZ(q)*(1-w)+p.getZ(q)*w);N.push(nn.getX(q),nn.getY(q),nn.getZ(q));}
    const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));return o;};
  const lv=U.uLeaf.value;let b0,b1;
  try{b0=t4Bake(['ball','weep','cone'].map((s,i)=>({g:t3Cloud(s),D:D0[i],look:i===2?1:0,core:sl[i]||null,rect:rect(i)})),A);U.uLeaf.value=leaf;
    b1=t4Bake(MD.map((m,i)=>({g:geo[m.id+'_l'],D:D1[i],look:0,core:wood(i),coreSh:1.3,rect:rect(3+i)})),A);}finally{U.uLeaf.value=lv;}
  for(let l=0;l<b0.tx.mipmaps.length;l++){const a=b0.tx.mipmaps[l].data,b=b1.tx.mipmaps[l].data;for(let i=0;i<a.length;i++)if(b[i]>a[i])a[i]=b[i];}
  b1.tx.dispose();
  // the mask's levels follow the atlas's: averaged, then scaled as t4Bake scaled that level's coverage
  const AM=b0.tx.mipmaps,bk=[];let sa=0;
  for(const [l,{data:d,width:w}] of AM.entries()){const o=new Uint8Array(w*w);let s=0;for(let i=0;i<w*w;i++)s+=d[i*4+3];
    if(!l)for(let i=0;i<w*w;i++)o[i]=d[i*4]>=250&&d[i*4+3]>=250?255:0;
    else{const p=bk[l-1],v=w*2,k=sa?s*4/sa:1;for(let y=0;y<w;y++)for(let x=0;x<w;x++){const i=y*2*v+x*2;o[y*w+x]=Math.min(d[(y*w+x)*4+3],(p[i]+p[i+1]+p[i+v]+p[i+v+1])/4*k);}}
    bk.push(o);sa=s;}
  const bkt=new T.DataTexture(bk[0],A,A,T.RedFormat);bkt.mipmaps=bk.map((d,l)=>({data:d,width:A>>l,height:A>>l}));bkt.generateMipmaps=false;bkt.unpackAlignment=1;
  bkt.minFilter=T.LinearMipmapLinearFilter;bkt.magFilter=T.LinearFilter;bkt.needsUpdate=true;
  const info=[...b0.info,...b1.info],D=[...D0,...D1],TD=W.treeData,M=t4Mesh(TD.length,{tx:b0.tx,info:info.slice(0,8)},D.slice(0,8)),aSl=M.geometry.attributes.aSl.array;
  const u16={uSl:{value:info.map(a=>new T.Vector4(...a))},uE:{value:info.map(a=>a[4])},uD:{value:D.map(a=>new T.Vector3(...a))}};
  for(const m of[M.material,M.customDepthMaterial]){const ob=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{ob(sh,r);Object.assign(sh.uniforms,u16);sh.uniforms.uF5=m===M.material?uF5:uS5;
    sh.vertexShader=sh.vertexShader.replace('attribute float aSl;','attribute float aSl;attribute float aLo5;').replace('transformed=pb/D*s4;','transformed=pb/D;transformed.y=1.+(transformed.y-1.)*aLo5;transformed*=s4;').replace('vW=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);','vW=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);vW=pow(vW,vec4('+T5.K.toFixed(2)+'));vW/=dot(vW,vec4(1.));').replace('uniform vec2 uF3;','uniform vec2 uF3,uF5;').replace('smoothstep(uF3.x,uF3.y,','smoothstep(si>2?uF5.x:uF3.x,si>2?uF5.y:uF3.y,').replace('uSl[8]','uSl['+info.length+']').replace('uD[8]','uD['+info.length+']').replace('uE[8]','uE['+info.length+']');
    if(m!==M.material)return;
    // bark: the mask read with the atlas's four views and weights; the leaf shade is what is left of the blended shade
    sh.uniforms.uBk5={value:bkt};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aBk5;varying vec3 vBk5;').replace('#include <project_vertex>','vBk5=aBk5;\n#include <project_vertex>');
    let f=sh.fragmentShader.replace('vec4 t4Get(){','uniform sampler2D uBk5;varying vec3 vBk5;float b5;vec4 t5S(float w,vec2 p,float l){b5+=w*textureLod(uBk5,p,l).r;return w*textureLod(uAtl,p,l);}\nvec4 t4Get(){b5=0.;');
    for(const c of'xyzw')f=f.replace('vW.'+c+'*textureLod(uAtl,','t5S(vW.'+c+',');
    sh.fragmentShader=f.replace('vec3 c4=s4.rgb/s4.a;','vec3 c4=s4.rgb/s4.a;float bf5=clamp(b5/s4.a,0.,1.);c4.r=bf5<.99?clamp((c4.r-bf5)/(1.-bf5),0.,1.):.5;')
      .replace('diffuseColor.rgb*=c4.r*1.3*','diffuseColor.rgb=mix(diffuseColor.rgb*c4.r*1.3,vBk5,bf5)*');};}
  M.instanceMatrix.array.set(t4.M.instanceMatrix.array);M.instanceColor.array.set(t4.M.instanceColor.array);const bkc=new Float32Array(TD.length*3),lo5=new Float32Array(TD.length).fill(1);
  TD.forEach((t,i)=>{aSl[i]=t.t5?3+t.t5[0]:T2K[t.k].slot;if(!t.t5)return;for(let j=i*3;j<i*3+3;j++)M.instanceColor.array[j]*=T5.imp;
    const m=t.t5[0],b=TREES5.barkMean[MD[m].bark],k=ms[m].tint[0];bkc.set([b[0]*k,b[1]*k,b[2]*k],i*3);lo5[i]=Math.abs(t.t5[4]);});
  M.geometry.setAttribute('aBk5',new T.InstancedBufferAttribute(bkc,3));M.geometry.setAttribute('aLo5',new T.InstancedBufferAttribute(lo5,1));M.visible=false;
  t3.ao.push(M,...ms.flatMap(q=>[q.L,q.B]));
  const b0s=new Set();for(const t of TD)if(T2K[t.k].slot===0)b0s.add(t.cr[0]);
  t5={ms,M,g5,g3,gAll:t3.grid,uF5,uS5,blob0:b0s,on:false,dirty:true,L:-1,x:1e9,y:0,z:0};
}
{const f=trees3Init;trees3Init=function(W){f(W);trees5Init(W);};}
function trees5Update(){
  const S=t5;if(!S)return;
  const L=PERF.level,R=T5.R[L],on=!!T5.on[L]&&R>0,cp=camera.position;
  if(on!==S.on){S.on=on;S.dirty=true;t3.grid=on?S.g3:S.gAll;t3.dirty=true;t4.M.visible=!on;S.M.visible=on;if(!on)for(const q of S.ms)q.L.visible=q.B.visible=false;}
  if(on){S.uF5.value.set(R-T3.band,R);S.uS5.value.set(T5.sh-T3.band,T5.sh);}else{S.uF5.value.set(-2,-1);S.uS5.value.set(-2,-1);}
  if(!on||!S.dirty&&S.L===L&&Math.hypot(cp.x-S.x,cp.y-S.y,cp.z-S.z)<T3.move)return;
  S.dirty=false;S.L=L;S.x=cp.x;S.y=cp.y;S.z=cp.z;
  for(const q of S.ms)q.L.count=q.B.count=0;
  const r=R+T3.move+2,i0=Math.floor((cp.x-r)/16),i1=Math.floor((cp.x+r)/16),j0=Math.floor((cp.z-r)/16),j1=Math.floor((cp.z+r)/16);
  // nearest first, so the depth test turns away the twig cards behind
  const near=[];for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=S.g5.get(i+','+j);if(!l)continue;
    for(const t of l){const a=t.cr[0].instanceMatrix.array,o=t.cr[1]*16,d=Math.hypot(a[o+12]-cp.x,a[o+13]-cp.y,a[o+14]-cp.z);if(d<=r)near.push([d,t]);}}
  near.sort((x,y)=>x[0]-y[0]);
  for(const [,t] of near){const [B,k]=t.cr,a=B.instanceMatrix.array,o=k*16,q=S.ms[t.t5[0]],n=q.L.count;if(n>=T5.cap)continue;
    q.L.instanceMatrix.array.set(a.subarray(o,o+16),n*16);q.L.instanceColor.array.set(B.instanceColor.array.subarray(k*3,k*3+3),n*3);q.B.instanceColor.array.set(q.tint,n*3);
    q.s.array.set([t.t5[1],t.t5[2],t.t5[3],t.t5[4]],n*4);q.L.count=q.B.count=n+1;}
  for(const q of S.ms){q.L.visible=q.B.visible=q.L.count>0;q.L.instanceMatrix.needsUpdate=q.L.instanceColor.needsUpdate=q.B.instanceColor.needsUpdate=q.s.needsUpdate=true;}
}
{const f=gfxRender;gfxRender=function(){trees5Update();f.apply(this,arguments);};}
// trees2's round crowns are all these kinds: their top-down core (trees3) is not drawn under the models, nor baked in their slots
{const f=perfTick;perfTick=function(dt){f(dt);if(t5&&t5.on&&perfT===.25)for(const m of t5.blob0)m.visible=false;};}
{const f=updateFalling;updateFalling=function(dt){f(dt);const S=t5;if(!S)return;const M=S.M;let n=0;
  for(const q of falling)if(!q.t5&&q.p.tree){if(q.done)q.t5=1;else S.dirty=true;const i=t4.idx.get(q.p.tree),[B,k]=q.p.tree.cr;if(i==null)continue;
    M.instanceMatrix.array.set(B.instanceMatrix.array.subarray(k*16,k*16+16),i*16);n++;}
  if(n)M.instanceMatrix.needsUpdate=true;};}
