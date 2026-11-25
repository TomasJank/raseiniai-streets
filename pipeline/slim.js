// ---------- slim: building memory without a visible change (add_slim.py) ----------
// The merged building mesh (one non-indexed geometry, 4.7 km across, so never culled) is cut into SLIM.tile metre tiles drawn
// by BatchedMesh: one draw call a pass, and three.js culls each tile against the camera and the shadow camera. All tiles share
// the one building material. Each tile is indexed (corners shared where every attribute is equal) and packed: colour u8
// (rounded so floor(c*16) and floor(c*31), which seed the night windows and houseshade's weathering, never move), normal Int16,
// tone only in tiles with two-tone walls (the others read GL's default (0,0,0,1), which the shader takes as "no tone");
// position, uv, sty, tex and any attribute a later step adds stay float32. A building's triangles stay together and in their
// original order. kit's def_quads (doors, attic windows, garage doors: one InstancedMesh, never culled) are baked into tiles
// the same way. The packed arrays stay in JS: three.js uploads them again after a lost WebGL context.
// window.__SLIM=false before boot keeps everything as it was (tests that index the merged arrays by addBuilding ranges need that).
const SLIM={tile:300,chunks:[],segs:new WeakMap(),stats:null,closed:new Map()};
{const ab=addBuilding;let depth=0;
  // every outermost addBuilding call opens a segment: [first vertex, building id, footprint centre x, z]
  addBuilding=function(B,p,s){
    if(!depth){let L=SLIM.segs.get(B.pos);if(!L){SLIM.segs.set(B.pos,L=[]);L.B=B;}let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}
      L.push(B.pos.length/3,s&&s.rid||null,x/p.length,z/p.length);}
    depth++;const r=ab.apply(this,arguments);depth--;return r;};
  const mg=mkGeo;mkGeo=function(pos,col,nor,uv,sty,tr){const g=mg.apply(this,arguments),L=SLIM.segs.get(pos);if(L&&sty)g.userData.slimSegs=L;return g;};
  const bw=buildWorld;buildWorld=function(ways,meta){
    const W=bw(ways,meta);SLIM.chunks=[];if(window.__SLIM===false)return W;
    const i=worldGroup.children.findIndex(o=>o.isMesh&&o.geometry.userData.slimSegs&&o.geometry.attributes.tone);if(i<0)return W;
    const B=worldGroup.children[i].geometry.userData.slimSegs.B;slimSplit(worldGroup.children[i],i);
    // the build arrays (plain JS arrays, numbers boxed: about 80 MB of heap) stay reachable after the build through buildWorld's
    // scope (kept by GY), tex's TEX.B and kit's KIT_B, all of which read them only while buildWorld runs
    for(const k in B)if(Array.isArray(B[k]))B[k]=[];
    if(typeof TEX!=='undefined')TEX.B=null;if(typeof KIT_B!=='undefined')KIT_B=null;
    const q=worldGroup.children.findIndex(o=>o.isInstancedMesh&&o.name==='def_quads');if(q>=0)slimQuads(worldGroup.children[q],q);
    return W;};}
const slimKeyXZ=(x,z)=>(Math.floor(x/SLIM.tile)+500)*1000+Math.floor(z/SLIM.tile)+500;
// colour byte for c: nearest to c*255 with floor(c*16) and floor(c*31) unchanged
function slimQ8(c){const r=Math.round(c*255),f16=Math.floor(c*16),f31=Math.floor(c*31);
  for(const d of[0,-1,1,-2,2,-3,3]){const b=r+d;if(b>=0&&b<=255&&Math.floor(b/255*16)===f16&&Math.floor(b/255*31)===f31)return b;}return r;}
const slimQ16=v=>Math.round(Math.max(-1,Math.min(1,v))*32767);
// tile geometries into one BatchedMesh in place of `m` (same slot in worldGroup); bounds are computed now, while arrays exist
function slimBatch(list,m,mat,name){
  let nv=0,ni=0;for(const c of list){nv+=c.attributes.position.count;ni+=c.index.count;}
  const b=new THREE.BatchedMesh(list.length,nv,ni,mat);for(const c of list)b.addInstance(b.addGeometry(c));
  for(let i=0;i<list.length;i++){b.getBoundingBoxAt(i,new THREE.Box3());b.getBoundingSphereAt(i,new THREE.Sphere());}
  b.computeBoundingBox();b.computeBoundingSphere();b.geometry.computeBoundingBox();b.geometry.computeBoundingSphere();
  b.name=name;b.castShadow=m.castShadow;b.receiveShadow=m.receiveShadow;b.userData.slim=list.length;
  b.userData.bytes=[...Object.values(b.geometry.attributes),b.geometry.index].reduce((s,a)=>s+a.array.byteLength,0);return b;}
function slimPlace(m,at,out){worldGroup.remove(m);m.geometry.dispose();for(const b of out)worldGroup.add(b);
  const wc=worldGroup.children;wc.splice(wc.length-out.length,out.length);wc.splice(at,0,...out);}
function slimSplit(m,at){
  const g=m.geometry,A=g.attributes,n=A.position.count,nt=n/3,L=g.userData.slimSegs;
  for(const k in A)if(!(A[k].array instanceof Float32Array)||A[k].isInterleavedBufferAttribute)return;
  // tile of each triangle: its building's (first part's footprint centre), else its own centroid
  const P=A.position.array,tk=new Int32Array(nt),key=slimKeyXZ,ridKey=new Map();
  for(let t=0;t<nt;t++)tk[t]=key((P[t*9]+P[t*9+3]+P[t*9+6])/3,(P[t*9+2]+P[t*9+5]+P[t*9+8])/3);
  for(let s=0;s<L.length;s+=4){const v0=L[s],v1=s+4<L.length?L[s+4]:n,rid=L[s+1];let k=rid&&ridKey.get(rid);
    if(k==null){k=key(L[s+2],L[s+3]);if(rid)ridKey.set(rid,k);}for(let t=v0/3;t<v1/3;t++)tk[t]=k;}
  const groups=new Map();for(let t=0;t<nt;t++){let a=groups.get(tk[t]);if(!a)groups.set(tk[t],a=[]);a.push(t);}
  const F=k=>new Uint32Array(A[k].array.buffer,A[k].array.byteOffset,A[k].array.length);
  const fl=Object.keys(A).filter(k=>!['color','normal','tone'].includes(k)),FV=fl.map(F),TW=F('tone'),C=A.color.array,N=A.normal.array,TN=A.tone.array;
  const fw=fl.reduce((s,a)=>s+A[a].itemSize,0);
  const q8=slimQ8,q16=slimQ16;
  const tiles=[[],[]];
  for(const tris of groups.values()){
    const nv=tris.length*3;let toned=0;for(const t of tris)if(TN[t*12+3]!==1){toned=1;break;}
    // packed record of each corner, the dedupe key: float attributes as raw bits, colour word, normal words, tone bits
    const RW=fw+3+(toned?4:0),R=new Uint32Array(nv*RW),nb=new Int16Array(4),nbW=new Uint32Array(nb.buffer);
    for(let j=0;j<nv;j++){const v=tris[j/3|0]*3+j%3;let o=j*RW;
      for(let a=0;a<fl.length;a++){const s=A[fl[a]].itemSize,w=FV[a];for(let c=0;c<s;c++)R[o++]=w[v*s+c];}
      R[o++]=q8(C[v*3])|q8(C[v*3+1])<<8|q8(C[v*3+2])<<16;
      nb[0]=q16(N[v*3]);nb[1]=q16(N[v*3+1]);nb[2]=q16(N[v*3+2]);R[o++]=nbW[0];R[o++]=nbW[1];
      if(toned)for(let c=0;c<4;c++)R[o++]=TW[v*4+c];}
    // open-addressing hash of the records: the first corner with a record keeps its slot, equal ones reuse it
    let hs=1;while(hs<nv*2)hs<<=1;const tab=new Int32Array(hs).fill(-1),idx=new Uint32Array(nv),rep=new Int32Array(nv);let u=0;
    for(let j=0;j<nv;j++){let h=2166136261;const o=j*RW;for(let c=0;c<RW;c++)h=Math.imul(h^R[o+c],16777619);h&=hs-1;
      for(;;){const e=tab[h];if(e<0){tab[h]=u;rep[u]=j;idx[j]=u++;break;}
        const p=rep[e]*RW;let eq=true;for(let c=0;c<RW;c++)if(R[p+c]!==R[o+c]){eq=false;break;}if(eq){idx[j]=e;break;}h=(h+1)&(hs-1);}}
    const cg=new THREE.BufferGeometry();let o=0;
    for(const a of fl){const s=A[a].itemSize,arr=new Float32Array(u*s),w=new Uint32Array(arr.buffer);
      for(let e=0;e<u;e++)for(let c=0;c<s;c++)w[e*s+c]=R[rep[e]*RW+o+c];o+=s;cg.setAttribute(a,new THREE.BufferAttribute(arr,s));}
    const cb=new Uint8Array(u*3),nw=new Uint32Array(u*2);
    for(let e=0;e<u;e++){const p=rep[e]*RW+o,w=R[p];cb[e*3]=w&255;cb[e*3+1]=w>>8&255;cb[e*3+2]=w>>16&255;nw[e*2]=R[p+1];nw[e*2+1]=R[p+2];}
    cg.setAttribute('color',new THREE.BufferAttribute(cb,3,true));
    // four components so every vertex stream keeps a 4-byte stride (Metal and D3D would otherwise convert it); the shader reads xyz
    cg.setAttribute('normal',new THREE.BufferAttribute(new Int16Array(nw.buffer),4,true));
    if(toned){const ta=new Float32Array(u*4),w=new Uint32Array(ta.buffer);for(let e=0;e<u;e++)for(let c=0;c<4;c++)w[e*4+c]=R[rep[e]*RW+o+3+c];
      cg.setAttribute('tone',new THREE.BufferAttribute(ta,4));}
    cg.setIndex(new THREE.BufferAttribute(idx,1));tiles[toned].push(cg);}
  // one BatchedMesh for the tiles without two-tone walls, one for those with
  const out=tiles.filter(l=>l.length).map(l=>slimBatch(l,m,m.material,'bld'));
  m.material.defaultAttributeValues=Object.assign({},m.material.defaultAttributeValues,{tone:[0,0,0,1]});
  slimPlace(m,at,out);if(typeof TEX!=='undefined'&&TEX.mesh===m)TEX.mesh=out[0];
  SLIM.chunks=out;SLIM.stats={tiles:groups.size,toned:tiles[1].length,verts:n,unique:out.reduce((s,b)=>s+b.geometry.attributes.position.count,0),
    bytes:out.reduce((s,b)=>s+b.userData.bytes,0),was:Object.values(A).reduce((s,a)=>s+a.array.byteLength,0)};
}
// def_quads: each instance is a unit quad sheared by its matrix. Its four corners go into the tile of its centre with the
// instance colour as a vertex colour and the normal three.js derives from the matrix (mat3(M)*(0,0,1)/|z column|^2; only its
// direction matters, the shader normalises it).
function slimQuads(q,at){
  const n=q.count,E=q.instanceMatrix.array,IC=q.instanceColor.array,groups=new Map();
  for(let i=0;i<n;i++){const o=i*16,k=slimKeyXZ(E[o+12]+(E[o]+E[o+4])/2,E[o+14]+(E[o+2]+E[o+6])/2);let a=groups.get(k);if(!a)groups.set(k,a=[]);a.push(i);}
  const list=[];
  for(const ids of groups.values()){const k=ids.length,P=new Float32Array(k*12),Nn=new Int16Array(k*16),Cc=new Uint8Array(k*12),I=new Uint32Array(k*6);
    ids.forEach((i,j)=>{const o=i*16,x=[E[o],E[o+1],E[o+2]],y=[E[o+4],E[o+5],E[o+6]],z=[E[o+8],E[o+9],E[o+10]],t=[E[o+12],E[o+13],E[o+14]],zl=Math.hypot(...z)||1;
      [[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],c)=>{for(let d=0;d<3;d++){P[(j*4+c)*3+d]=t[d]+x[d]*u+y[d]*v;Nn[(j*4+c)*4+d]=slimQ16(z[d]/zl);Cc[(j*4+c)*3+d]=slimQ8(IC[i*3+d]);}});
      I.set([0,1,2,0,2,3].map(c=>j*4+c),j*6);});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,4,true));
    g.setAttribute('color',new THREE.BufferAttribute(Cc,3,true));g.setIndex(new THREE.BufferAttribute(I,1));list.push(g);}
  const mat=q.material.clone();mat.vertexColors=true;
  const b=slimBatch(list,q,mat,'def_quads');b.matrixAutoUpdate=false;slimPlace(q,at,[b]);
  SLIM.quads={instances:n,tiles:list.length,bytes:b.userData.bytes,was:q.instanceMatrix.array.byteLength+q.instanceColor.array.byteLength};
}
// Blender building models: three.js keeps each decoded atlas (an ImageBitmap, 4 MB for 1024 px) in memory after the upload. A
// texture whose settings match one already on the GPU shares that upload; one with other settings would upload again from the
// bitmap. So after each upload the bitmap is closed once every texture in the scene on that image has settings already uploaded.
// No step clones these maps or flags them for update later, and the GPU copy is untouched, so the picture stays as it was.
// When the WebGL context is lost, the GLB is parsed again from its <script> block, with the same loader, for the image.
const SLIM_MODELS=/^(house5a|maxima|zemaitis|lmstation|lmmaxx|lmvil|lmchurch|savivaldybe|kultura|pastas|lshlidl|lshiki|policija|sportas)/;
{const ld=ASSETS.load,done=new Map();
  ASSETS.load=function(name){if(window.__SLIM===false||!SLIM_MODELS.test(name))return ld.call(this,name);
    if(!done.has(name))done.set(name,ld.call(this,name).then(g=>{slimBitmaps(g.scene,name);return g;}));return done.get(name);};}
const slimKey=t=>[t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.anisotropy,t.internalFormat,t.format,t.type,t.generateMipmaps,t.premultiplyAlpha,t.flipY,t.unpackAlignment,t.colorSpace].join();
function slimBitmaps(root,name){
  const srcs=new Set();
  root.traverse(m=>{if(m.isMesh)for(const mt of[].concat(m.material))for(const k in mt){const t=mt[k];if(t&&t.isTexture&&t.image&&t.image.close)srcs.add(t.source);}});
  for(const src of srcs){const up=new Set();
    const on=t=>{up.add(slimKey(t));let all=true;
      scene.traverse(m=>{if(all&&m.isMesh)for(const mt of[].concat(m.material))for(const k in mt){const q=mt[k];if(q&&q.isTexture&&q.source===src&&!up.has(slimKey(q)))all=false;}});
      if(all&&src.data&&src.data.close){src.data.close();SLIM.closed.set(src,name);}};
    root.traverse(m=>{if(m.isMesh)for(const mt of[].concat(m.material))for(const k in mt){const t=mt[k];if(t&&t.isTexture&&t.source===src)t.onUpdate=on;}});}
}
// decoded again as soon as the context is lost, onto a new Source (three.js already sized the old one's storage from the closed bitmap)
renderer.domElement.addEventListener('webglcontextlost',async()=>{if(!SLIM.closed.size)return;
  const[G,M]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js')]);
  const L=new G.GLTFLoader();L.setMeshoptDecoder(M.MeshoptDecoder);
  for(const[src,name]of SLIM.closed){const g=await L.parseAsync((await ASSETS.bytes('asset_'+name)).buffer,'');let im=null;
    g.scene.traverse(m=>{if(!im&&m.isMesh&&m.material.map)im=m.material.map.image;});if(!im)continue;
    // every texture on the old image, including copies a step made after the bitmap was closed
    const ns=new THREE.TextureSource(im);scene.traverse(m=>{if(m.isMesh)for(const mt of[].concat(m.material))for(const k in mt){const t=mt[k];if(t&&t.isTexture&&t.source===src){t.source=ns;t.needsUpdate=true;}}});
    SLIM.closed.delete(src);}});
