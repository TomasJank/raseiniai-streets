// evaluated inside the game's closure through the __x.e hook (lib.mjs); everything the runner needs hangs off window.QA
(async()=>{window.QA=await(async()=>{
const T=THREE,TS=256,TN=1024,REGION=2200;
const C0=CENTRE,inRegion=(x,z)=>Math.hypot(x-C0[0],z-C0[1])<REGION;
let vt=performance.now();
window.requestAnimationFrame=()=>0;
// steps bakes model platforms a few per frame; the loop above stops before it is done, so finish it here. Its tiles are read
// back asynchronously (cf2ca83): a tile in flight only lands once the loop yields
if(typeof STP!=='undefined'&&typeof stpTick==='function')while(STP.job||worldGroup.children.some(o=>o.isGroup&&o.name&&!STP.baked.has(o))){STP.t=14;stpTick();if(STP.job&&STP.job.wait)await new Promise(r=>setTimeout(r));}
document.querySelectorAll('#tl,#tr,#bl,#br,#prompt,#toast,#credit,#touch').forEach(e=>e.style.visibility='hidden');

// ---------- scene sets ----------
const waterSet=new Set(),treeSet=new Set();
worldGroup.traverse(o=>{if(o.isMesh&&(o.material===waterMat||w4Ponds.includes(o)||world.swChan&&o===world.swChan.water))waterSet.add(o);});
for(const t of TREES)for(const k of ['L','C','Tk'])if(t[k])treeSet.add(t[k]);
if(typeof t3!=='undefined'&&t3)for(const m of t3.ao)treeSet.add(m);
const RD=worldGroup.children.find(o=>o.isMesh&&!o.isInstancedMesh&&!o.name&&!o.userData.grass&&o.material.vertexColors&&o.material.onBeforeCompile&&!o.geometry.attributes.sty&&!waterSet.has(o));
const BLD=worldGroup.children.filter(o=>o.isMesh&&o.name==='bld');
const isGnd=o=>o.userData.grass||world.swChan&&o===world.swChan.banks;
const solidMat=m=>m&&!Array.isArray(m)&&!m.transparent&&!(m.alphaTest>0)&&!m.isMeshBasicMaterial&&!m.isShaderMaterial&&!m.isSpriteMaterial;
const SEL={
  gnd:o=>isGnd(o),
  rd:o=>o===RD,
  sup:o=>!o.isInstancedMesh&&!o.isInstancedMesh2&&!waterSet.has(o)&&!treeSet.has(o)&&o.name!=='bld'&&(isGnd(o)||solidMat(o.material)),
};

// ---------- top-down height maps: world y of the highest surface of a mesh set, 25 cm pixels, 256 m tiles ----------
const hmRT=new T.WebGLRenderTarget(TN,TN,{type:T.FloatType,format:T.RGBAFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
const hmMat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`varying float vY;void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 w=modelMatrix*p;vY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:'varying float vY;void main(){gl_FragColor=vec4(vY,1.,0.,1.);}'});
const hmCam=new T.OrthographicCamera(-TS/2,TS/2,TS/2,-TS/2,1,6000);hmCam.up.set(0,0,-1);
const hmBuf=new Float32Array(TN*TN*4);
function hmap(kind,cx,cz){
  const sel=SEL[kind],saved=[];
  worldGroup.traverse(o=>{if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return;saved.push([o,o.material,o.visible]);
    if(o.visible&&o.isMesh&&sel(o))o.material=hmMat;else o.visible=false;});
  hmCam.position.set(cx,3000,cz);hmCam.lookAt(cx,0,cz);hmCam.updateMatrixWorld();
  const cc=new T.Color(),ca=renderer.getClearAlpha(),was=renderer.getRenderTarget();renderer.getClearColor(cc);
  renderer.setRenderTarget(hmRT);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(worldGroup,hmCam);
  renderer.readRenderTargetPixels(hmRT,0,0,TN,TN,hmBuf);renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);
  for(const [o,m,v] of saved){o.material=m;o.visible=v;}
  const out=new Float32Array(TN*TN);for(let i=0;i<TN*TN;i++)out[i]=hmBuf[i*4+3]>0?hmBuf[i*4]:NaN;return out;
}
const hmAt=(b,cx,cz,x,z)=>{const i=Math.floor((x-cx+TS/2)/TS*TN),j=Math.floor((cz+TS/2-z)/TS*TN);return i<0||j<0||i>=TN||j>=TN?NaN:b[j*TN+i];};
// reqs: [{kind,x:[],z:[]}] -> fills r.out (NaN where nothing of that kind is drawn); one render per tile and kind
function sample(reqs){
  const tiles=new Map();let renders=0;
  for(const r of reqs){r.out=new Float32Array(r.x.length).fill(NaN);
    for(let i=0;i<r.x.length;i++){const tx=Math.floor(r.x[i]/TS),tz=Math.floor(r.z[i]/TS),k=tx*100000+tz;let t=tiles.get(k);if(!t)tiles.set(k,t={tx,tz,m:new Map()});let l=t.m.get(r);if(!l)t.m.set(r,l=[]);l.push(i);}}
  for(const t of tiles.values()){const cx=(t.tx+.5)*TS,cz=(t.tz+.5)*TS,kinds=new Set([...t.m.keys()].map(r=>r.kind));
    for(const kind of kinds){const b=hmap(kind,cx,cz);renders++;for(const [r,l] of t.m)if(r.kind===kind)for(const i of l)r.out[i]=hmAt(b,cx,cz,r.x[i],r.z[i]);}}
  return renders;
}
const req=(kind,pts)=>({kind,x:pts.map(p=>p[0]),z:pts.map(p=>p[1])});

// ---------- helpers ----------
const top=(list,n=20,key='v')=>list.sort((a,b)=>Math.abs(b[key])-Math.abs(a[key])).slice(0,n);
const r2=v=>Math.round(v*100)/100;
function cells(hits,c=15){const s=new Set();for(const h of hits)s.add(Math.floor(h.x/c)+','+Math.floor(h.z/c));return s.size;}
function boundary(mesh){
  // edges used by one triangle, with the outward normal (away from the triangle's third vertex)
  const g=mesh.geometry,P=g.attributes.position,I=g.index,n=(I?I.count:P.count)/3;mesh.updateMatrixWorld();const M=mesh.matrixWorld,v=new T.Vector3();
  const W=i=>{v.fromBufferAttribute(P,i).applyMatrix4(M);return[v.x,v.y,v.z];};
  const key=p=>Math.round(p[0]*50)*1e7+Math.round(p[2]*50),E=new Map();
  for(let t=0;t<n;t++){const ids=[0,1,2].map(q=>I?I.getX(t*3+q):t*3+q),V=ids.map(W),K=V.map(key);
    if(K[0]===K[1]||K[1]===K[2]||K[0]===K[2])continue;
    for(let e=0;e<3;e++){const a=e,b=(e+1)%3,c=(e+2)%3,k=K[a]<K[b]?K[a]+'_'+K[b]:K[b]+'_'+K[a],o=E.get(k);if(o)o.n++;else E.set(k,{n:1,a:V[a],b:V[b],c:V[c]});}}
  const out=[];for(const e of E.values()){if(e.n!==1)continue;const {a,b,c}=e,dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);if(l<.05)continue;
    let nx=dz/l,nz=-dx/l;const mx=(a[0]+b[0])/2,mz=(a[2]+b[2])/2;if((c[0]-mx)*nx+(c[2]-mz)*nz>0){nx=-nx;nz=-nz;}
    out.push({x:mx,z:mz,y:(a[1]+b[1])/2,nx,nz,l});}
  return out;
}
const distSeg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/L));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);};
const wallDist=(b,x,z)=>{let d=1e9;for(let i=0;i<b.pts.length;i++)d=Math.min(d,distSeg(x,z,b.pts[i],b.pts[(i+1)%b.pts.length]));return d;};
const half=(()=>{const t=new Float32Array(65536);for(let i=0;i<65536;i++)t[i]=T.DataUtils.fromHalfFloat(i);return t;})();

// ---------- detectors ----------
const D={};
// ---------- the game's own blade and flower vertex shaders, replayed on point lattices ----------
// The live materials' onBeforeCompile (with every patch the build put on them) runs on a stub shader; the result is drawn as points,
// one row of a float target per item, one pixel per lattice point, so base height and blade height are whatever the build computes.
const RW=2048,RH=512,rpRT=new T.WebGLRenderTarget(RW,RH,{type:T.FloatType,format:T.RGBAFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});
const rpBuf=new Float32Array(RW*RH*4),rpScene=new T.Scene(),PROBE={};
function probe(key,mat,out,attrs){
  if(PROBE[key])return PROBE[key];
  const sh={uniforms:{},vertexShader:'#include <common>\nvoid main() {\n#include <beginnormal_vertex>\n#include <begin_vertex>\n//QA\n}',fragmentShader:''};
  mat.onBeforeCompile(sh,renderer);
  if(!/transformed/.test(sh.vertexShader))throw new Error('probe '+key+': shader not patched');
  const m=new T.ShaderMaterial({uniforms:Object.assign({uOff:{value:0},uRow:{value:0}},sh.uniforms),
    vertexShader:'varying vec4 vOut;uniform float uOff,uRow;\n'+sh.vertexShader.replace(/#include <common>/g,'').replace('//QA',`vOut=${out};gl_Position=vec4((float(gl_VertexID)-uOff+.5)/${RW}.*2.-1.,(uRow+.5)/${RH}.*2.-1.,0.,1.);gl_PointSize=1.;`),
    fragmentShader:'varying vec4 vOut;void main(){gl_FragColor=vOut;}',depthTest:false,depthWrite:false});
  return PROBE[key]={m,attrs,cam:sh.uniforms.uCam.value};
}
const probeBlade=()=>probe('blade',grass.mesh.material,'vec4(hm.r,hm.g,h,length(rel))',{bs:[1,[0]],br:[1,[.5]]});
const probeFlower=()=>NAT&&NAT.fl?probe('flower',NAT.fl.material,'vec4(hm.r,hm.g,sc,length(rel))',{fa:[4,[1,1,0,0]]}):null;
// items: [{cx,cz,pts:[x,z,...]}], at most RH of them, RW points each; the lattice must lie within 44 m of (cx,cz). Returns the buffer: item i, point k at (i*RW+k)*4 = [base y, grass, blade h | flower scale, distance]
function replay(P,items){
  const n=items.reduce((a,i)=>a+i.pts.length/2,0),pos=new Float32Array(n*3);let o=0;
  for(const it of items){it.off=o;for(let k=0;k<it.pts.length;k+=2){pos[o*3]=it.pts[k];pos[o*3+2]=it.pts[k+1];o++;}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
  for(const [name,[sz,val]] of Object.entries(P.attrs)){const a=new Float32Array(n*sz);for(let i=0;i<n;i++)for(let c=0;c<sz;c++)a[i*sz+c]=val[c];g.setAttribute(name,new T.BufferAttribute(a,sz));}
  const pts=new T.Points(g,P.m);pts.frustumCulled=false;rpScene.add(pts);
  const sv=P.cam.clone(),was=renderer.getRenderTarget(),ac=renderer.autoClear,cc=new T.Color(),ca=renderer.getClearAlpha();renderer.getClearColor(cc);
  renderer.setRenderTarget(rpRT);renderer.setClearColor(0,0);renderer.clear();renderer.autoClear=false;
  items.forEach((it,i)=>{P.cam.set(it.cx,it.cz);P.m.uniforms.uOff.value=it.off;P.m.uniforms.uRow.value=i;g.setDrawRange(it.off,it.pts.length/2);renderer.render(rpScene,camera);});
  renderer.readRenderTargetPixels(rpRT,0,0,RW,items.length,rpBuf);
  renderer.autoClear=ac;renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);P.cam.copy(sv);rpScene.remove(pts);g.dispose();
  return rpBuf;
}
const GRS=70,GRV=56;
function lat(x0,x1,z0,z1,s){while((Math.floor((x1-x0)/s)+1)*(Math.floor((z1-z0)/s)+1)>RW)s*=1.03;const p=[];for(let x=x0;x<=x1;x+=s)for(let z=z0;z<=z1;z+=s)p.push(x,z);return p;}
// buildings (and model groups, as boxes) by the 126 m grass-map cell their centre is in
function occTiles(){
  const m=new Map(),put=b=>{const k=Math.floor((b.mnx+b.mxx)/2/GRS)+','+Math.floor((b.mnz+b.mxz)/2/GRS);(m.get(k)||m.set(k,[]).get(k)).push(b);};
  for(const b of world.buildings)if(inRegion(b.mnx,b.mnz))put(b);
  const skip=new Set([...world.cars.map(c=>c.g),personMesh]);
  for(const g of worldGroup.children){if(g.isMesh||!g.children.length||skip.has(g)||!g.visible||!g.name)continue;const bb=new T.Box3().setFromObject(g);if(bb.isEmpty()||!inRegion(bb.min.x,bb.min.z))continue;
    put({mnx:bb.min.x,mxx:bb.max.x,mnz:bb.min.z,mxz:bb.max.z,kind:'model',name:g.name,pts:null});}
  return m;
}
const tileC=k=>{const [i,j]=k.split(',').map(Number);return[(i+.5)*GRS,(j+.5)*GRS];};

// grass: a blade stands where the build's shader puts one; its base is compared with the rendered ground under it
D.grass=()=>{
  const P=probeBlade(),tiles=occTiles(),props=P2.sites.filter(q=>/doghouse|logs|bale|kiosk|shelter|well|dumpster/.test(q.r.kind)&&inRegion(q.x,q.z)),pm=new Map();
  for(const q of props){const k=Math.floor(q.x/GRS)+','+Math.floor(q.z/GRS);(pm.get(k)||pm.set(k,[]).get(k)).push(q);if(!tiles.has(k))tiles.set(k,[]);}
  const cand=[],insB=new Set(),insP=[];let pts=0,nb=0;
  for(const [k,L] of tiles){const [cx,cz]=tileC(k);grassMap(cx,cz);
    const all=[...L.map(b=>{const bx=(b.mnx+b.mxx)/2,bz=(b.mnz+b.mxz)/2,hx=Math.min(40,(b.mxx-b.mnx)/2+2.5),hz=Math.min(40,(b.mxz-b.mnz)/2+2.5),
        x0=Math.max(bx-hx,cx-GRV),x1=Math.min(bx+hx,cx+GRV),z0=Math.max(bz-hz,cz-GRV),z1=Math.min(bz+hz,cz+GRV),s=.5;
      return{b,cx:bx,cz:bz,pts:lat(x0,x1,z0,z1,s)};}),
      ...(pm.get(k)||[]).map(q=>({q,cx:q.x,cz:q.z,pts:lat(q.x-.6,q.x+.6,q.z-.6,q.z+.6,.3)}))];
    for(let a=0;a<all.length;a+=RH){const items=all.slice(a,a+RH),buf=replay(P,items);
      items.forEach((it,i)=>{let w=null,ins=false;nb++;
        for(let q=0;q<it.pts.length/2;q++){const o=(i*RW+q)*4;if(buf[o+1]<.5||buf[o+2]<.02)continue;pts++;const x=it.pts[q*2],z=it.pts[q*2+1];
          if(it.q){ins=true;continue;}
          if(it.b.pts&&pip(x,z,it.b.pts)){if(wallDist(it.b,x,z)>.4)ins=true;continue;}
          const d=buf[o]-GY(x,z);if(!w||Math.abs(d)>Math.abs(w.d))w={x,z,r:buf[o],d};}
        if(ins&&it.q)insP.push({x:r2(it.q.x),z:r2(it.q.z),v:1,by:it.q.r.kind});else if(ins)insB.add(it.b);
        if(w&&Math.abs(w.d)>.15)cand.push({b:it.b,x:w.x,z:w.z,r:w.r});});}}
  const g=req('gnd',cand.map(c=>[c.x,c.z])),renders=sample([g]),hits=[];
  cand.forEach((c,i)=>{const d=c.r-g.out[i];if(Math.abs(d)>.1)hits.push({x:r2(c.x),z:r2(c.z),y:r2(g.out[i]),v:r2(d),by:c.b.kind,name:c.b.name||undefined});});
  const byKind=hits.reduce((a,h)=>(a[h.by]=(a[h.by]||0)+1,a),{});
  return{what:'grass blades starting > 10 cm off the rendered ground (the build\'s own blade shader replayed on a 0.5 m lattice around every building and model), or growing inside a building or yard prop',
    items:nb,points:pts,tiles:tiles.size,renders,buildings:hits.length,buildingsByKind:byKind,liftOver:Object.fromEntries([.25,.5,1,2].map(t=>[t,hits.filter(h=>Math.abs(h.v)>t).length])),
    insideBuildings:insB.size,insideProps:insP.length,count:hits.length+insB.size+insP.length,
    worst:[...top(hits.slice(),14),...[...insB].slice(0,3).map(b=>({x:r2((b.mnx+b.mxx)/2),z:r2((b.mnz+b.mxz)/2),v:1,by:'inside '+b.kind})),...insP.slice(0,3)]};
};

// water edges: the bank just outside every edge of every water surface (ponds, lakes, rivers, stream channels)
D.water=()=>{
  const E=[];for(const m of waterSet){const pond=w4Ponds.includes(m);for(const e of boundary(m))if(pond||inRegion(e.x,e.z))E.push(Object.assign(e,{pond:pond?w4Ponds.indexOf(m):-1,ch:world.swChan&&m===world.swChan.water}));}
  const a=req('gnd',E.map(e=>[e.x+e.nx*.4,e.z+e.nz*.4])),b=req('gnd',E.map(e=>[e.x+e.nx*3,e.z+e.nz*3])),s=req('sup',E.map(e=>[e.x+e.nx*.4,e.z+e.nz*.4]));
  const renders=sample([a,b,s]);const lip=[],spill=[];
  E.forEach((e,i)=>{let g1=a.out[i],g3=b.out[i];const s1=s.out[i];if(isNaN(g1))return;if(s1>g1+.03)g1=s1;
    const d=e.y-g1;if(d<=.05)return;const h={x:r2(e.x),z:r2(e.z),y:r2(e.y),v:r2(d),bank3m:r2(g3-e.y),kind:e.pond>=0?'pond'+e.pond:e.ch?'stream':'river/lake'};
    (g3<e.y-.05?spill:lip).push(h);});
  const byKind=l=>l.reduce((o,h)=>(o[h.kind]=(o[h.kind]||0)+1,o),{});
  return{what:'water surface edge > 5 cm above the bank 0.4 m outside it: "hollow" = bank rises again by 3 m (a dug ring, water floats over it), "spill" = still lower at 3 m (water above the lowest bank)',
    edges:E.length,renders,hollow:lip.length,spill:spill.length,places:cells([...lip,...spill]),hollowBy:byKind(lip),spillBy:byKind(spill),count:lip.length+spill.length,worst:top([...lip,...spill])};
};

// road, path and paving ribbons (the merged road mesh): edge height against the ground 0.4 m outside, where nothing else is laid
D.roads=()=>{
  const E=boundary(RD).filter(e=>inRegion(e.x,e.z)),pts=E.map(e=>[e.x+e.nx*.4,e.z+e.nz*.4]);
  const g=req('gnd',pts),r=req('rd',pts),s=req('sup',pts),renders=sample([g,r,s]),up=[],dn=[];
  E.forEach((e,i)=>{if(!isNaN(r.out[i])||isNaN(g.out[i])||s.out[i]>g.out[i]+.03)return;if(world.inBuilding(pts[i][0],pts[i][1]))return;
    const d=e.y-g.out[i];if(d>.05)up.push({x:r2(e.x),z:r2(e.z),y:r2(e.y),v:r2(d),stream:!isNaN(swCarve(pts[i][0],pts[i][1]))||undefined});else if(d<-.03)dn.push({x:r2(e.x),z:r2(e.z),y:r2(e.y),v:r2(d)});});
  const hist=[.05,.1,.2,.4].map(t=>[t,up.filter(h=>h.v>t).length]);
  return{what:'road/path ribbon edge > 5 cm above the ground beside it (step edge) or > 3 cm below it (ground covers the edge)',edges:E.length,renders,
    raised:up.length,raisedOverStream:up.filter(h=>h.stream).length,raisedOver:Object.fromEntries(hist),raisedPlaces:cells(up.filter(h=>h.v>.1)),buried:dn.length,buriedPlaces:cells(dn),count:up.filter(h=>h.v>.1).length+dn.length,
    worst:[...top(up.filter(h=>!h.stream),12),...top(up.filter(h=>h.stream),4),...top(dn.slice(),4)]};
};

// generated buildings: lowest wall vertex at each footprint corner against the ground just outside it; model buildings (GLB groups): base hull
D.buildings=()=>{
  const col=new Map();
  for(const m of BLD){const P=m.geometry.attributes.position;m.updateMatrixWorld();const e=m.matrixWorld.elements,id=e[0]===1&&e[5]===1&&e[10]===1&&!e[12]&&!e[13]&&!e[14];if(!id)continue;
    for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=Math.round(x*20)*1e6+Math.round(z*20),o=col.get(k);if(o===undefined||y<o)col.set(k,y);}}
  const C=[];
  for(const b of world.buildings){if(!inRegion(b.mnx,b.mnz))continue;const p=b.pts,n=p.length;
    for(let i=0;i<n;i++){const q=p[i],a=p[(i+n-1)%n],c=p[(i+1)%n];let y;
      for(let di=-1;di<=1&&y===undefined;di++)for(let dj=-1;dj<=1&&y===undefined;dj++)y=col.get((Math.round(q[0]*20)+di)*1e6+Math.round(q[1]*20)+dj);
      if(y===undefined)continue;let ux=q[0]-a[0],uz=q[1]-a[1],vx=q[0]-c[0],vz=q[1]-c[1];const lu=Math.hypot(ux,uz)||1,lv=Math.hypot(vx,vz)||1;
      let bx=ux/lu+vx/lv,bz=uz/lu+vz/lv;const bl=Math.hypot(bx,bz);if(bl<1e-3){bx=-uz/lu;bz=ux/lu;}else{bx/=bl;bz/=bl;}
      const ox=q[0]+bx*.3,oz=q[1]+bz*.3;if(world.inBuilding(ox,oz))continue;C.push({b,x:q[0],z:q[1],y,ox,oz});}}
  // model groups: their lowest vertices on the outline
  const G=[];
  const skip=new Set([...world.cars.map(c=>c.g),personMesh]);
  for(const g of []){const V=[],name='';
    if(V.length<50)continue;const cx=V.reduce((a,q)=>a+q[0],0)/V.length,cz=V.reduce((a,q)=>a+q[2],0)/V.length;if(!inRegion(cx,cz))continue;
    let mny=1e9;for(const q of V)mny=Math.min(mny,q[1]);
    // per direction, the farthest low vertex: the model's footprint outline near its base
    for(let k=0;k<32;k++){const a=k/32*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);let best=null,bd=-1e9;
      for(const q of V){if(q[1]>mny+1.2)continue;const d=(q[0]-cx)*dx+(q[2]-cz)*dz;if(d>bd){bd=d;best=q;}}
      if(best)G.push({g,name:name||g.name||'model',x:best[0],z:best[2],y:best[1],ox:best[0]+dx*.3,oz:best[2]+dz*.3});}}
  const r=req('gnd',[...C,...G].map(c=>[c.ox,c.oz])),renders=sample([r]),fl=[],flm=new Map(),lo=new Map();
  C.forEach((c,i)=>{const d=c.y-r.out[i];(lo.get(c.b)||lo.set(c.b,[]).get(c.b)).push(d);});for(const [b,l] of lo){l.sort((x,y)=>x-y);lo.set(b,l[Math.floor(l.length/2)]);}
  C.forEach((c,i)=>{const d=c.y-r.out[i];if(d>.1&&lo.get(c.b)<2)fl.push({x:r2(c.x),z:r2(c.z),y:r2(c.y),v:r2(d),kind:c.b.kind,name:c.b.name||undefined});});
  G.forEach((c,j)=>{const d=c.y-r.out[C.length+j];if(!(d>.1))return;const o=flm.get(c.g);if(!o||d>o.v)flm.set(c.g,{x:r2(c.x),z:r2(c.z),y:r2(c.y),v:r2(d),kind:'model',name:c.name});});
  const fb=new Set(fl.map(h=>h.x+','+h.z));
  return{what:'generated building wall base > 10 cm above the ground at a footprint corner (model buildings: see models)',
    corners:C.length,renders,floatingCorners:fl.length,floatingBuildings:new Set(C.filter((c,i)=>c.y-r.out[i]>.1&&lo.get(c.b)<2).map(c=>c.b)).size,
    byKind:fl.reduce((a,h)=>(a[h.kind]=(a[h.kind]||0)+1,a),{}),models:[...flm.values()].length,count:fl.length+flm.size,worst:[...top(fl.slice(),14),...top([...flm.values()],6)]};
};

// yard and street props (every tagged instanced mesh): floating, sunk, in a wall
const PLANT=/plant|shrub|bush|treeS|hedge/,WALLMOUNT=/^(dish|ac_a|ac_b)$/;
function propList(){
  const P=new Map(),m4=new T.Matrix4(),v=new T.Vector3(),sc=new T.Vector3(),q=new T.Quaternion(),tp=new T.Vector3();
  worldGroup.traverse(o=>{if(!o.isInstancedMesh||!o.visible)return;const tag=o.userData.props2||o.userData.objects||o.userData.street||(o.userData.bk!=null?'breakable':null);if(!tag||typeof tag!=='string')return;
    const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const bb=g.boundingBox;o.updateMatrixWorld();
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);m4.premultiply(o.matrixWorld);m4.decompose(tp,q,sc);if(sc.x*sc.y*sc.z<1e-6)continue;
      const k=tag+'|'+Math.round(tp.x*10)+'|'+Math.round(tp.z*10),c=[];let y0=1e9,y1=-1e9;
      for(const X of[bb.min.x,bb.max.x])for(const Y of[bb.min.y,bb.max.y])for(const Z of[bb.min.z,bb.max.z]){v.set(X,Y,Z).applyMatrix4(m4);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);if(Y===bb.min.y)c.push([v.x,v.z]);}
      const vol=(bb.max.x-bb.min.x)*(bb.max.y-bb.min.y)*(bb.max.z-bb.min.z)*sc.x*sc.y*sc.z,e=P.get(k);
      if(!e)P.set(k,{tag,x:tp.x,z:tp.z,y0,y1,c,vol});else{e.y0=Math.min(e.y0,y0);e.y1=Math.max(e.y1,y1);if(vol>e.vol){e.c=c;e.vol=vol;}}}});
  return[...P.values()].filter(p=>inRegion(p.x,p.z)).map(p=>{const cx=p.c.reduce((a,q)=>a+q[0],0)/4,cz=p.c.reduce((a,q)=>a+q[1],0)/4;
    return Object.assign(p,{cx,cz,in:[[cx,cz],...p.c.map(q=>[cx+(q[0]-cx)*.8,cz+(q[1]-cz)*.8])]});});
}
let PROPS=null;
D.props=()=>{
  const L=PROPS=propList(),pts=[];for(const p of L)pts.push(...p.in);
  const s=req('sup',pts),renders=sample([s]),fl=[],sk=[],wall=[];
  L.forEach((p,i)=>{const h=[...s.out.slice(i*5,i*5+5)].filter(v=>!isNaN(v));if(!h.length)return;const hi=Math.max(...h),lo=Math.min(...h);p.gy=hi;
    const near=world.inBuilding(p.cx,p.cz)||[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>world.inBuilding(p.cx+a*.9,p.cz+b*.9)).find(Boolean);
    const mounted=WALLMOUNT.test(p.tag)||p.y0>hi+.3&&near&&wallDist(near,p.cx,p.cz)<.9;if(mounted)return;
    const H={x:r2(p.cx),z:r2(p.cz),y:r2(p.y0),tag:p.tag};
    if(p.y0-hi>.05)fl.push(Object.assign({v:r2(p.y0-hi)},H));
    else if(!PLANT.test(p.tag)&&lo-p.y0>.2)sk.push(Object.assign({v:r2(p.y0-lo)},H));
    if(PLANT.test(p.tag)||p.y1-p.y0<.25)return;
    let d=0,b0=null;for(const q of p.in.slice(1)){const b=world.inBuilding(q[0],q[1]);if(b){const w=wallDist(b,q[0],q[1]);if(w>d){d=w;b0=b;}}}
    if(d>.05&&!(/^fp/.test(p.tag)&&d<.3))wall.push(Object.assign({v:r2(d),into:b0.kind},H));});
  const by=l=>l.reduce((a,h)=>{const k=h.tag.replace(/_\d+[a-z]?$/,'');a[k]=(a[k]||0)+1;return a;},{});
  return{what:'yard/street props: floating > 5 cm over what is under them, sunk > 20 cm, or reaching > 5 cm into a building (plants only checked for floating)',
    props:L.length,renders,floating:fl.length,floatingBy:by(fl),sunk:sk.length,sunkBy:by(sk),inWall:wall.length,inWallBy:by(wall),count:fl.length+sk.length+wall.length,
    worst:[...top(wall.slice(),8),...top(fl.slice(),8),...top(sk.slice(),4)]};
};

// the player's feet against low solid things by house walls (stoops, porch floors, steps): stand there, let walk() push him, compare
let LNW=null;
function lowNearWalls(){
  if(LNW)return LNW;
  const pts=[];for(const b of world.buildings){if(!inRegion(b.mnx,b.mnz)||!/house|apartments|civic|commercial|church/.test(b.kind))continue;const p=b.pts,n=p.length;
    let cx=0,cz=0;for(const q of p){cx+=q[0]/n;cz+=q[1]/n;}
    for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1)continue;let nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l;if(((a[0]+c[0])/2-cx)*nx+((a[1]+c[1])/2-cz)*nz<0){nx=-nx;nz=-nz;}
      for(let t=.5;t<l;t+=1)for(const o of[.45,.9])pts.push([a[0]+(c[0]-a[0])*t/l+nx*o,a[1]+(c[1]-a[1])*t/l+nz*o]);}}
  const s=req('sup',pts),g=req('gnd',pts),r=req('rd',pts),renders=sample([s,g,r]);
  const cand=[],seen=new Set();
  pts.forEach((q,i)=>{const d=s.out[i]-g.out[i];if(!(d>.15&&d<.9)||!isNaN(r.out[i]))return;const k=Math.floor(q[0]/1.5)+','+Math.floor(q[1]/1.5);if(seen.has(k))return;seen.add(k);
    if(world.inBuilding(q[0],q[1]))return;cand.push({x:q[0],z:q[1],top:s.out[i],h:d});});
  return LNW={cand,renders,checked:pts.length};
}
const rayDown=new T.Raycaster();
function whatAt(x,y,z){
  rayDown.set(new T.Vector3(x,y+3,z),new T.Vector3(0,-1,0));rayDown.far=6;rayDown.camera=camera;
  const L=worldGroup.children.filter(o=>!o.isInstancedMesh&&!o.isSprite&&o.visible&&!waterSet.has(o)&&!treeSet.has(o)&&!isGnd(o)),h=rayDown.intersectObjects(L,true).filter(q=>q.object.isMesh&&!q.object.isInstancedMesh&&solidMat(q.object.material))[0];
  if(!h)return'?';let o=h.object,n=o.name;while(o.parent&&o.parent!==worldGroup){o=o.parent;n=n||o.name;}return(o.name||n||'unnamed')+(h.object.geometry.attributes.sty?'(facade)':'')+' '+r2(h.point.y);
}
D.feet=()=>{
  const {cand,renders:r0,checked}=lowNearWalls();let renders=r0;
  const P=player,sv={x:P.x,z:P.z,h:P.h,mode:P.mode,car:P.car},res=[];
  try{if(P.mode==='car'){P.mode='foot';P.car=null;}
    for(const c of cand){P.x=c.x;P.z=c.z;P.speed=0;for(let k=0;k<4;k++)walk(1/60);res.push({c,x:P.x,z:P.z,feet:GY(P.x,P.z)+world.surf(P.x,P.z),moved:Math.hypot(P.x-c.x,P.z-c.z)});}}
  finally{Object.assign(P,sv);}
  const st=res.filter(o=>o.moved<.3),s2=req('sup',st.map(o=>[o.x,o.z]));renders+=sample([s2]);const hits=[];
  st.forEach((o,i)=>{const d=s2.out[i]-o.feet;if(d>.12)hits.push({x:r2(o.x),z:r2(o.z),y:r2(o.feet),v:r2(d)});});
  const W=top(hits.slice());for(const h of W)h.on=whatAt(h.x,h.y+h.v,h.z);
  return{what:'player feet (GY + world.surf, what the game stands people on) > 12 cm below a low solid top he can stand on (stoops, porch floors, steps within 1 m of a wall)',checked,candidates:cand.length,
    pushedOut:res.length-st.length,renders,count:hits.length,places:cells(hits,3),over30cm:hits.filter(h=>h.v>.3).length,worst:W};
};
// model buildings (GLB groups: landmarks, house5a, ...): the base outline against the rendered ground under each outline point
D.models=()=>{
  const skip=new Set([...world.cars.map(c=>c.g),personMesh]),M=[];
  for(const g of worldGroup.children){if(g.isMesh||!g.children.length||skip.has(g)||!g.visible)continue;const V=[];g.updateMatrixWorld(true);const v=new T.Vector3();let name=g.name;
    g.traverse(o=>{if(!name&&o!==g&&o.name&&!/^mesh_/.test(o.name))name=o.name;if(!o.isMesh||o.isInstancedMesh||!solidMat(o.material)||!o.visible)return;const P=o.geometry.attributes.position,st=Math.max(1,Math.floor(P.count/30000));
      for(let i=0;i<P.count;i+=st){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);V.push([v.x,v.y,v.z]);}});
    if(V.length<50)continue;const cx=V.reduce((a,q)=>a+q[0],0)/V.length,cz=V.reduce((a,q)=>a+q[2],0)/V.length;if(!inRegion(cx,cz))continue;
    let mny=1e9,lo=null;for(const q of V)if(q[1]<mny){mny=q[1];lo=q;}
    const P=[lo];for(let k=0;k<24;k++){const a=k/24*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);let best=null,bd=-1e9;
      for(const q of V){if(q[1]>mny+.6)continue;const d=(q[0]-cx)*dx+(q[2]-cz)*dz;if(d>bd){bd=d;best=q;}}if(best)P.push(best);}
    M.push({name:name||g.name||'model',P});}
  const r=req('gnd',M.flatMap(m=>m.P.map(q=>[q[0],q[2]]))),renders=sample([r]),hits=[];let o=0;
  for(const m of M){let fl=null,sk=null;for(const q of m.P){const d=q[1]-r.out[o++];if(isNaN(d))continue;if(!fl||d>fl.v)fl={x:r2(q[0]),z:r2(q[2]),y:r2(q[1]),v:r2(d)};if(!sk||-d>sk.v)sk={x:r2(q[0]),z:r2(q[2]),y:r2(q[1]),v:r2(-d)};}
    if(fl&&fl.v>.1)hits.push(Object.assign(fl,{kind:'float',name:m.name}));if(sk&&sk.v>.3)hits.push(Object.assign(sk,{kind:'sink',name:m.name}));}
  return{what:'model building whose base outline floats > 10 cm over, or sinks > 30 cm under, the rendered ground at the outline point',models:M.length,renders,floating:hits.filter(h=>h.kind==='float').length,sinking:hits.filter(h=>h.kind==='sink').length,count:hits.length,worst:top(hits.slice())};
};

// ground-floor windows: the lowest wall edge of every window wall on the first storey (uv.y 0..1), sill at .22 of the storey (the atlas windows' sill),
// against the rendered ground 15 cm outside the wall
D.windows=()=>{
  const C=[];let quads=0;
  for(const m of worldGroup.children){if(!m.isMesh||m.isInstancedMesh||!(m.name==='bld'||m.name==='kit')||!m.geometry.attributes.sty||!m.geometry.attributes.uv)continue;
    m.updateMatrixWorld();const e=m.matrixWorld.elements;if(!(e[0]===1&&e[5]===1&&e[10]===1&&!e[12]&&!e[13]&&!e[14]))continue;
    const g=m.geometry,P=g.attributes.position,U=g.attributes.uv,N=g.attributes.normal,S=g.attributes.sty,I=g.index,n=(I?I.count:P.count)/3,seen=new Set();
    for(let t=0;t<n;t++){const ids=[0,1,2].map(q=>I?I.getX(t*3+q):t*3+q);if(S.getX(ids[0])<-.5||Math.abs(N.getY(ids[0]))>.3)continue;
      const lo=ids.filter(i=>Math.abs(U.getY(i))<.01);if(lo.length!==2)continue;const hi=ids.find(i=>!lo.includes(i)),uy=U.getY(hi);if(uy<.5)continue;
      const A=lo[0],B=lo[1],ya=P.getY(A),yb=P.getY(B),st=(P.getY(hi)-(ya+yb)/2)/uy;if(st<2||st>5)continue;
      const k=Math.round(P.getX(A)*10)+','+Math.round(P.getZ(A)*10)+','+Math.round(P.getX(B)*10)+','+Math.round(P.getZ(B)*10);if(seen.has(k))continue;seen.add(k);quads++;
      let nx=N.getX(A),nz=N.getZ(A);const nl=Math.hypot(nx,nz)||1;nx/=nl;nz/=nl;
      const S3=[0,.5,1].map(f=>({x:P.getX(A)+(P.getX(B)-P.getX(A))*f+nx*.15,z:P.getZ(A)+(P.getZ(B)-P.getZ(A))*f+nz*.15,wb:ya+(yb-ya)*f+.22*st,nx,nz}));
      if(S3.some(q=>GY(q.x,q.z)-q.wb>-.35))C.push(S3);}}
  const pts=C.flat(),r=req('gnd',pts.map(q=>[q.x,q.z])),renders=sample([r]),hits=[];
  C.forEach((S3,i)=>{let w=null;S3.forEach((q,j)=>{const d=r.out[i*3+j]-q.wb;if(!isNaN(d)&&(!w||d>w.v))w={x:r2(q.x),z:r2(q.z),y:r2(q.wb),v:r2(d)};});
    if(w&&w.v>-.05){const q=S3[1],b=world.inBuilding(q.x-q.nx*.5,q.z-q.nz*.5)||world.inBuilding(q.x-q.nx*1.2,q.z-q.nz*1.2);w.b=b;w.kind=b?b.kind:'?';hits.push(w);}});
  const per=new Map();let loose=0;for(const h of hits){if(!h.b){loose++;continue;}const o=per.get(h.b);if(!o||h.v>o.v)per.set(h.b,h);}
  const B=[...per.values()].map(h=>({x:h.x,z:h.z,y:h.y,v:h.v,kind:h.kind,windows:hits.filter(q=>q.b===h.b).length}));
  return{what:'buildings with a ground-floor window (wall edge at uv.y 0) whose estimated bottom (wall base + .22 storey) is at or below the rendered ground 15 cm outside the wall; v = ground minus window bottom at the worst window (> 0 = sunk)',
    walls:quads,candidates:C.length,renders,windowsAtGround:hits.length,sunkWindows:hits.filter(h=>h.v>0).length,buildings:B.length,sunkBuildings:B.filter(h=>h.v>0).length,over30cm:B.filter(h=>h.v>.3).length,over100cm:B.filter(h=>h.v>1).length,byKind:B.reduce((a,h)=>(a[h.kind]=(a[h.kind]||0)+1,a),{}),count:B.length,worst:top(B.slice())};
};

// stream channel: edges of the bank mesh and of the ground sheets near a channel that jump more than 25 cm over less than a third of that run
D.banks=()=>{
  const ch=world.swChan,hits=[];let edges=0;
  if(!ch||!ch.banks)return{what:'stream bank vertical edges',count:0,worst:[]};
  const ms=[ch.banks,...worldGroup.children.filter(o=>o.isMesh&&o.userData.grass)];
  ms.forEach((m,mi)=>{m.updateMatrixWorld();const el=m.matrixWorld.elements,id=el[0]===1&&el[5]===1&&el[10]===1&&!el[12]&&!el[13]&&!el[14],P=m.geometry.attributes.position,Cc=m.geometry.attributes.color,I=m.geometry.index,n=(I?I.count:P.count)/3,seen=new Set(),v=new T.Vector3();
    const W=i=>{v.fromBufferAttribute(P,i);if(!id)v.applyMatrix4(m.matrixWorld);return[v.x,v.y,v.z];};
    for(let t=0;t<n;t++){const ids=[0,1,2].map(q=>I?I.getX(t*3+q):t*3+q);
      for(let q=0;q<3;q++){const a=ids[q],b=ids[(q+1)%3],ya=id?P.getY(a):W(a)[1],yb=id?P.getY(b):W(b)[1];if(Math.abs(ya-yb)<.25)continue;
        const k=a<b?a*4e6+b:b*4e6+a;if(seen.has(k))continue;seen.add(k);const A=W(a),B=W(b),dh=Math.hypot(B[0]-A[0],B[2]-A[2]),dy=Math.abs(A[1]-B[1]);
        if(dy<.25||dy<3*dh)continue;const mx=(A[0]+B[0])/2,mz=(A[2]+B[2])/2;if(isNaN(swCarve(mx,mz)))continue;
        if(mi===0&&Cc){const r=Cc.getX(a),g=Cc.getY(a);if(r>.5&&g>.5||r<.08)continue;}
        edges++;hits.push({x:r2(mx),z:r2(mz),y:r2(Math.max(A[1],B[1])),v:r2(dy),run:r2(dh),mesh:mi===0?'banks':'ground'});}}});
  return{what:'edges of the stream bank mesh and of the ground sheets next to a channel with a height jump > 25 cm over a horizontal run < 1/3 of it (culvert mouths excluded)',
    count:hits.length,banks:hits.filter(h=>h.mesh==='banks').length,ground:hits.filter(h=>h.mesh==='ground').length,places:cells(hits,10),worst:top(hits.slice())};
};
// snow: everything below runs with W2.cover = 1 and the snow weather on (env), then puts the clear day back
const BARE=.5;
function snowEnv(f){env(13,'snow');ENVK='';try{return f();}finally{env(13,'clear');ENVK='';}}
D.snowgrass=()=>snowEnv(()=>{
  const Pb=probeBlade(),Pf=probeFlower(),T8=[...occTiles().keys()].sort().filter((_,i)=>i%12===0),w=[];let n=0,bl=0,fl=0,hs=0,hmax=0;
  for(const k of T8){const [cx,cz]=tileC(k);grassMap(cx,cz);const items=[];
    for(const dx of[-32,0,32])for(const dz of[-32,0,32])items.push({cx:cx+dx,cz:cz+dz,pts:lat(cx+dx-16,cx+dx+16,cz+dz-16,cz+dz+16,2)});
    let first=true;
    for(const [P,isB] of[[Pb,1],[Pf,0]]){if(!P)continue;const buf=replay(P,items);
      items.forEach((it,a)=>{for(let q=0;q<it.pts.length/2;q++){const o=(a*RW+q)*4,x=it.pts[q*2],z=it.pts[q*2+1];if(buf[o+1]<.5||buf[o+3]>22||world.inBuilding(x,z))continue;
        if(isB){n++;if(buf[o+2]>=.02){bl++;hs+=buf[o+2];hmax=Math.max(hmax,buf[o+2]);if(first){first=false;w.push({x:r2(x),z:r2(z),y:r2(buf[o]),v:r2(buf[o+2]*100),kind:'blade cm'});}}}
        else if(buf[o+2]>=.05)fl++;}});}}
  return{what:'blades and flowers the grass shaders still draw with snow lying (snow uniform at the weather\'s full value), on a 2 m lattice in every 12th built-up map cell; v = blade height in cm',
    snowUniform:r2(ENV.snow.value),roofUniform:r2(ENV.roof.value),grassPoints:n,bladePoints:bl,bladeShare:r2(bl/Math.max(1,n)),bladeMeanCm:r2(hs/Math.max(1,bl)*100),bladeMaxCm:r2(hmax*100),flowerPoints:fl,count:bl+fl,worst:w.slice(0,20)};
});
const shRT=new T.WebGLRenderTarget(TN,TN,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
const shBuf=new Uint8Array(TN*TN*4);
function shade(cx,cz){
  const saved=[];scene.traverse(o=>{if(o.isInstancedMesh||o.isInstancedMesh2||o.isSprite||o.isPoints||o.isLine||o.isSkinnedMesh||treeSet.has(o)||o===grass.mesh||(o.isMesh&&waterSet.has(o))){if(o.visible){saved.push(o);o.visible=false;}}});
  for(const c of world.cars)if(c.g&&c.g.visible){saved.push(c.g);c.g.visible=false;}
  hmCam.position.set(cx,3000,cz);hmCam.lookAt(cx,0,cz);hmCam.updateMatrixWorld();
  const bg=scene.background,fog=scene.fog,cc=new T.Color(),ca=renderer.getClearAlpha(),was=renderer.getRenderTarget(),au=renderer.shadowMap.autoUpdate;renderer.getClearColor(cc);
  scene.background=null;scene.fog=null;renderer.shadowMap.autoUpdate=false;
  try{renderer.setRenderTarget(shRT);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,hmCam);renderer.readRenderTargetPixels(shRT,0,0,TN,TN,shBuf);}
  finally{renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);scene.background=bg;scene.fog=fog;renderer.shadowMap.autoUpdate=au;for(const o of saved)o.visible=true;}
}
// luminance of the top of every roof against the open snow-covered ground beside it (median of up to 4 points 3 m outside the bounding box)
function roofLum(){
  const by=new Map();for(const b of world.buildings){if(!inRegion(b.mnx,b.mnz)||b.b2)continue;const k=Math.floor((b.mnx+b.mxx)/2/TS)+','+Math.floor((b.mnz+b.mxz)/2/TS);(by.get(k)||by.set(k,[]).get(k)).push(b);}
  const R=[];
  for(const [k,L] of by){const [ti,tj]=k.split(',').map(Number),cx=(ti+.5)*TS,cz=(tj+.5)*TS;shade(cx,cz);
    const lum=(x,z)=>{const i=Math.floor((x-cx+TS/2)/TS*TN),j=Math.floor((cz+TS/2-z)/TS*TN);if(i<0||j<0||i>=TN||j>=TN)return NaN;const o=(j*TN+i)*4;return shBuf[o+3]<250?NaN:(shBuf[o]*.2126+shBuf[o+1]*.7152+shBuf[o+2]*.0722)/255;};
    for(const b of L){const p=b.pts,n=p.length;let ax=0,az=0;for(const q of p){ax+=q[0]/n;az+=q[1]/n;}
      const sx=(b.mxx-b.mnx)*.25,sz=(b.mxz-b.mnz)*.25,rf=[],gd=[];
      for(const [dx,dz] of[[0,0],[sx,0],[-sx,0],[0,sz],[0,-sz]]){const x=ax+dx,z=az+dz;if(!pip(x,z,p)||wallDist(b,x,z)<.8)continue;const l=lum(x,z);if(!isNaN(l))rf.push(l);}
      for(const [x,z] of[[b.mnx-3,az],[b.mxx+3,az],[ax,b.mnz-3],[ax,b.mxz+3]]){if(world.inBuilding(x,z)||wet(x,z)||world.roadSegs(x,z).some(s=>s[4].cls<9&&Math.hypot(x-(s[0]+s[2])/2,z-(s[1]+s[3])/2)<s[4].w))continue;const l=lum(x,z);if(!isNaN(l))gd.push(l);}
      if(rf.length&&gd.length){gd.sort((u,v)=>u-v);R.push({x:r2(ax),z:r2(az),roof:rf.reduce((u,v)=>u+v)/rf.length,ground:gd[gd.length>>1],kind:b.kind,name:b.name||undefined});}}}
  return R;
}
// gain = how much brighter a roof gets from the clear day to the snow day, relative to the same gain of the open ground beside it
D.snowroof=()=>{
  env(13,'clear');ENVK='';const C=new Map(roofLum().map(r=>[r.x+','+r.z,r]));
  return snowEnv(()=>{const R=[];
    for(const s of roofLum()){const c=C.get(s.x+','+s.z);if(c)R.push({x:s.x,z:s.z,kind:s.kind,name:s.name,roofC:c.roof,roofS:s.roof,gain:(s.roof/Math.max(.01,c.roof))/(s.ground/Math.max(.01,c.ground))});}
    const bare=R.filter(r=>r.gain<BARE).map(r=>({x:r.x,z:r.z,v:r2(r.gain),clear:r2(r.roofC),snow:r2(r.roofS),kind:r.kind,name:r.name}));
    const q=l=>{const s=R.map(r=>r.gain).sort((a,b)=>a-b);return r2(s[Math.floor(s.length*l)]||0);};
    return{what:'roofs seen from above, clear day against snow day: bare = brightening from clear to snow under '+BARE+' x the brightening of the open ground beside the building (mean of up to 5 points inside the footprint; trees and instanced props hidden); v = that relative gain, lower = barer',
      roofUniform:r2(ENV.roof.value),roofs:R.length,gainQuantiles:{p05:q(.05),p25:q(.25),p50:q(.5),p75:q(.75),p95:q(.95)},bareByKind:bare.reduce((a,h)=>(a[h.kind]=(a[h.kind]||0)+1,a),{}),checkedByKind:R.reduce((a,r)=>(a[r.kind]=(a[r.kind]||0)+1,a),{}),
      count:bare.length,worst:bare.sort((a,b)=>a.v-b.v).slice(0,20)};});
};

// cars: rays from under the body straight up; a hole is no face at all or the first face high in the cabin (roof seen from below)
D.cars=()=>{
  const rc=new T.Raycaster(),seen=new Map();rc.camera=camera;rc.layers.enableAll();const out=[],o=new T.Vector3(),up=new T.Vector3(0,1,0);
  const test=(obj,label)=>{const sv=[obj.position.clone(),obj.rotation.clone(),obj.visible];obj.position.set(0,500,0);obj.rotation.set(0,0,0);obj.visible=true;obj.updateMatrixWorld(true);
    const bb=new T.Box3().setFromObject(obj),H=bb.max.y-bb.min.y;let holes=0,n=0;const W=[];
    for(let i=0;i<13;i++)for(let j=0;j<5;j++){const x=bb.min.x+(bb.max.x-bb.min.x)*(.12+.76*j/4),z=bb.min.z+(bb.max.z-bb.min.z)*(.08+.84*i/12);
      o.set(x,bb.min.y-1,z);rc.set(o,up);const h=rc.intersectObject(obj,true).filter(q=>q.object.isMesh&&!q.object.material.transparent)[0];n++;
      if(!h||h.point.y-bb.min.y>H*.55){holes++;W.push([r2(x),r2(z)]);}}
    obj.position.copy(sv[0]);obj.rotation.copy(sv[1]);obj.visible=sv[2];obj.updateMatrixWorld(true);return{label,holes,rays:n,frac:r2(holes/n),len:r2(bb.max.z-bb.min.z),at:W.slice(0,6)};};
  for(const c of world.cars){const b=c.g.userData.body,m=b&&b.children[0];if(!m||!m.geometry)continue;const k=m.geometry.uuid;if(seen.has(k))continue;seen.set(k,1);
    out.push(Object.assign(test(c.g,'traffic body '+m.geometry.attributes.position.count+'v'),{x:r2(c.x),z:r2(c.z)}));}
  // parked fleet: InstancedMesh2 parts grouped by the position of their first instance
  const PM=(PARKED.meshes||[]).filter(m=>m.geometry&&(m.instancesCount||m.count)),grp=new Map(),m4=new T.Matrix4(),v=new T.Vector3();
  for(const m of PM){try{m.getMatrixAt(0,m4);}catch(e){continue;}v.setFromMatrixPosition(m4);const k=Math.round(v.x)+','+Math.round(v.z);(grp.get(k)||grp.set(k,[]).get(k)).push(m);}
  for(const [k,ms] of grp){const g=new T.Group();for(const m of ms){const q=new T.Mesh(m.geometry,m.material);g.add(q);}out.push(Object.assign(test(g,'parked '+ms.length+' parts @'+k),{}));}
  const bad=out.filter(r=>r.frac>.1);
  return{what:'car underbody: share of 65 upward rays under the body that meet no face or first meet the cabin roof (see-through from below)',models:out.length,count:bad.length,
    worst:top(bad.slice(),20,'frac').map(r=>Object.assign({v:r.frac},r)),all:out.map(r=>r.label+' '+r.frac)};
};

// parked cars (4.3 x 1.75 m boxes, oriented) against each other, props (their footprint boxes) and buildings, with separating-axis tests
const rect=(x,z,h,hl,hw)=>{const fx=Math.sin(h),fz=Math.cos(h),rx=fz,rz=-fx;return[[x+fx*hl+rx*hw,z+fz*hl+rz*hw],[x+fx*hl-rx*hw,z+fz*hl-rz*hw],[x-fx*hl-rx*hw,z-fz*hl-rz*hw],[x-fx*hl+rx*hw,z-fz*hl+rz*hw]];};
// penetration depth of two convex polygons (0 when they do not touch)
function sat(A,B){let m=1e9;for(const poly of[A,B])for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];let nx=q[1]-p[1],nz=p[0]-q[0];const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
  let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const c of A){const d=c[0]*nx+c[1]*nz;a0=Math.min(a0,d);a1=Math.max(a1,d);}for(const c of B){const d=c[0]*nx+c[1]*nz;b0=Math.min(b0,d);b1=Math.max(b1,d);}
  const o=Math.min(a1,b1)-Math.max(a0,b0);if(o<=0)return 0;m=Math.min(m,o);}return m;}
D.parked=()=>{
  const L=PROPS||propList(),grid=new Map();for(const p of L){if(PLANT.test(p.tag)||p.y1-p.y0<.3)continue;const k=Math.floor(p.cx/8)+','+Math.floor(p.cz/8);(grid.get(k)||grid.set(k,[]).get(k)).push(p);}
  const cars=PARKED.cars.filter(c=>inRegion(c.x,c.z)),hits=[],box=cars.map(c=>rect(c.x,c.z,c.h,2.15,.875));
  cars.forEach((c,ci)=>{const H=(v,what,more)=>hits.push(Object.assign({x:r2(c.x),z:r2(c.z),y:r2(c.y),v:r2(v),with:what},more));
    let wd=0,wk='';for(let a=-2.1;a<=2.11;a+=.7)for(const b of[-.85,-.4,0,.4,.85]){const fx=Math.sin(c.h),fz=Math.cos(c.h),x=c.x+fx*a+fz*b,z=c.z+fz*a-fx*b,bd=world.inBuilding(x,z);if(bd){const d=wallDist(bd,x,z);if(d>wd){wd=d;wk=bd.kind;}}}
    if(wd>.05)H(wd,'building '+wk);
    const k0=Math.floor(c.x/8),k1=Math.floor(c.z/8);let pw=null;
    for(let i=k0-1;i<=k0+1;i++)for(let j=k1-1;j<=k1+1;j++)for(const p of grid.get(i+','+j)||[]){if(p.y0>c.y+1.5||p.y1<c.y+.15)continue;const d=sat(box[ci],[p.c[0],p.c[1],p.c[3],p.c[2]]);if(d>.05&&(!pw||d>pw.v))pw={v:d,tag:p.tag};}
    if(pw)H(pw.v,'prop '+pw.tag);
    for(let k=ci+1;k<cars.length;k++){const o=cars[k];if(Math.hypot(o.x-c.x,o.z-c.z)>6)continue;const d=sat(box[ci],box[k]);if(d>.05)H(d,'parked car',{other:[r2(o.x),r2(o.z)]});}});
  const by=hits.reduce((a,h)=>{const k=h.with.split(' ')[0];a[k]=(a[k]||0)+1;return a;},{});
  return{what:'parked cars (oriented 4.3 x 1.75 m boxes, separating-axis tests) overlapping another parked car or a prop footprint by > 5 cm, or reaching > 5 cm into a building',cars:cars.length,count:hits.length,by,worst:top(hits.slice())};
};

// geometry within 1 m of the default chase camera, on foot along streets and paths and driving along streets (both directions)
const nearRT=new T.WebGLRenderTarget(160,90),nearPx=new Uint8Array(160*90*4);
const FENCE=/fence|^fp|pick|rail|gate|barrier|pale|wall|grid/i;
const isFence=o=>o.isInstancedMesh&&(o.userData.bk!=null||FENCE.test(o.userData.props2||o.userData.street||o.userData.objects||''));
const isWall=o=>o.name==='bld'||o.name==='kit'||!!o.geometry&&!!o.geometry.attributes&&!!o.geometry.attributes.sty;
function foliage(o){const m=o.material;return m&&!Array.isArray(m)&&(m.alphaTest>0||treeSet.has(o)||PLANT.test(o.userData.props2||o.userData.street||'')||o.userData.bs!=null);}
function nearCover(cheap){
  const n=camera.near,f=camera.far,bg=scene.background,fog=scene.fog,pv=personMesh.visible,sk=[];
  scene.traverse(o=>{if(o.isSkinnedMesh&&o.visible){sk.push(o);o.visible=false;}});personMesh.visible=false;
  camera.near=.05;camera.far=1;camera.updateProjectionMatrix();scene.background=null;scene.fog=null;
  const cc=new T.Color(),ca=renderer.getClearAlpha(),was=renderer.getRenderTarget();renderer.getClearColor(cc);
  const count=()=>{renderer.setRenderTarget(nearRT);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(nearRT,0,0,160,90,nearPx);let c=0;for(let i=3;i<nearPx.length;i+=4)if(nearPx[i]>0)c++;return c/(160*90);};
  let all=0,leaf=0,wall=0,fence=0;const only=f=>{const hid=[];scene.traverse(o=>{if((o.isMesh||o.isSprite||o.isPoints)&&o.visible&&!f(o)){hid.push(o);o.visible=false;}});const c=count();for(const o of hid)o.visible=true;return c;};
  try{all=count();if(all>0&&!cheap){leaf=only(foliage);wall=only(isWall);fence=only(isFence);}}
  finally{renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);camera.near=n;camera.far=f;camera.updateProjectionMatrix();scene.background=bg;scene.fog=fog;personMesh.visible=pv;for(const o of sk)o.visible=true;}
  return{all,leaf,wall,fence,other:Math.max(0,all-leaf-wall-fence)};
}
function chaseCam(){camH=player.h;desiredCam(camPos);camera.position.copy(camPos);const fx=Math.sin(player.h),fz=Math.cos(player.h),gp=GY(player.x,player.z);
  look.set(player.x+fx*2,gp+1.3,player.z+fz*2);camera.fov=60;camera.updateProjectionMatrix();camera.lookAt(look);camera.updateMatrixWorld();}
function foot(){if(player.mode==='car'){const c=player.car;player.mode='foot';player.car=null;personMesh.visible=true;if(c&&c.g)c.g.visible=false;}camMode=0;}
function camPoints(max,drive){
  const S=[];
  for(const e of world.edges){if(drive&&e.cls>3)continue;const a=world.graph.get(e.a),b=world.graph.get(e.b);if(!a||!b)continue;const L=Math.hypot(b.x-a.x,b.z-a.z);if(L<1)continue;
    const ux=(b.x-a.x)/L,uz=(b.z-a.z)/L;for(let t=12;t<L;t+=36){const x=a.x+ux*t,z=a.z+uz*t;if(!inRegion(x,z)||Math.hypot(x-C0[0],z-C0[1])>1600)continue;
      const off=drive?[e.w*.2,-e.w*.2]:e.cls>=4?[0]:[e.w/2+1.2,-(e.w/2+1.2)];for(const o of off)S.push({x:x+uz*o,z:z-ux*o,h:Math.atan2(ux,uz)+(S.length%2?Math.PI:0),cls:e.cls,drive});}}
  const st=Math.max(1,S.length/max),pick=[];for(let i=0;i<S.length;i+=st)pick.push(S[Math.floor(i)]);return pick;
}
D.camera=(max=1800)=>{
  foot();const P=player,sv={x:P.x,z:P.z,h:P.h,mode:P.mode,car:P.car},hits=[],pick=[...camPoints(max,false),...camPoints(Math.round(max/4),true)];
  try{for(const s of pick){if(world.inBuilding(s.x,s.z))continue;P.x=s.x;P.z=s.z;P.h=s.h;
    if(s.drive){P.mode='car';P.car={speed:12};}else{P.mode='foot';P.car=null;}
    chaseCam();trees3Update();if(typeof bushesUpdate==='function')bushesUpdate();
    const r=nearCover();if(r.all>.02){const k=['leaf','wall','fence','other'].reduce((a,c)=>r[c]>r[a]?c:a,'other');
      hits.push({x:r2(s.x),z:r2(s.z),h:r2(s.h),v:r2(r.all),leaf:r2(r.leaf),wall:r2(r.wall),fence:r2(r.fence),other:r2(r.other),kind:k,drive:s.drive||undefined,cam:[r2(camera.position.x),r2(camera.position.y),r2(camera.position.z)]});}}}
  finally{Object.assign(P,sv);foot();}
  const c=k=>hits.filter(h=>h.kind===k).length,dv=hits.filter(h=>h.drive);
  return{what:'geometry within 1 m of the default chase camera (share of the screen) with the player on foot along streets and paths, and driving along streets; kind = the largest part: wall (building or kit facade), fence (fence and barrier props), leaf, other',
    samples:pick.length,driveSamples:pick.filter(s=>s.drive).length,count:hits.length,wallHits:c('wall'),fenceHits:c('fence'),leafHits:c('leaf'),otherHits:c('other'),driveHits:dv.length,driveWall:dv.filter(h=>h.kind==='wall').length,driveFence:dv.filter(h=>h.kind==='fence').length,
    worst:[...top(hits.filter(h=>h.kind==='fence'),6),...top(hits.filter(h=>h.kind==='wall'&&!h.drive),6),...top(dv.filter(h=>h.kind!=='fence'),4),...top(hits.filter(h=>h.kind==='leaf'||h.kind==='other'),4)]};
};

// ---------- spots ----------
function nearestRoad(x,z){let best=null;for(const s of world.roadSegs(x,z)){const dx=s[2]-s[0],dz=s[3]-s[1],L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/L)),px=s[0]+dx*t,pz=s[1]+dz*t,d=Math.hypot(x-px,z-pz);
  if(!best||d<best.d)best={d,x:px,z:pz,cls:s[4].cls,w:s[4].w};}return best;}
const wet=(x,z)=>typeof swDepth==='function'&&swDepth(x,z)>.05||waterSet.size&&typeof inWater==='function'&&inWater(x,z);
function clearLine(x0,z0,x1,z1,own){const L=Math.hypot(x1-x0,z1-z0);for(let t=.5;t<L-1.2;t+=.5){const b=world.inBuilding(x0+(x1-x0)*t/L,z0+(z1-z0)*t/L);if(b&&b!==own)return false;}return true;}
// stand d metres from the subject, preferring direction a0; the chase camera's spot behind must be outside buildings too
function stand(tx,tz,a0,own,ds=[6,5,7,4.5,8],clr=0){
  const free=(x,z)=>!clr||[0,1,2,3,4,5,6,7].every(k=>!world.inBuilding(x+Math.sin(k*Math.PI/4)*clr,z+Math.cos(k*Math.PI/4)*clr));
  for(const d of ds)for(let k=0;k<12;k++){const a=a0+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/6,x=tx+Math.sin(a)*d,z=tz+Math.cos(a)*d;
    if(!free(x,z)||world.inBuilding(x,z)||wet(x,z)||!clearLine(x,z,tx,tz,own))continue;const cx=x+Math.sin(a)*3,cz=z+Math.cos(a)*3;if(world.inBuilding(cx,cz))continue;
    return{px:r2(x),pz:r2(z),ph:r2(Math.atan2(tx-x,tz-z))};}
  return null;
}
function fps(list,n,key=q=>[q.x,q.z]){
  // farthest-point sampling, starting from the one nearest the square: spread over the town, the same picks every run
  if(!list.length)return[];const P=list.map(key),out=[];let i0=0,bd=1e18;P.forEach((p,i)=>{const d=Math.hypot(p[0]-C0[0],p[1]-C0[1]);if(d<bd){bd=d;i0=i;}});
  const md=new Float64Array(P.length).fill(1e18),add=i=>{out.push(list[i]);P.forEach((p,j)=>{md[j]=Math.min(md[j],Math.hypot(p[0]-P[i][0],p[1]-P[i][1]));});};add(i0);
  while(out.length<Math.min(n,list.length)){let bi=-1,bv=-1;md.forEach((v,j)=>{if(v>bv){bv=v;bi=j;}});if(bv<=0)break;add(bi);}
  return out;
}
function bSpot(b,cat,lift=1.4){
  const p=b.pts,n=p.length;let cx=0,cz=0;for(const q of p){cx+=q[0]/n;cz+=q[1]/n;}
  const R=nearestRoad(cx,cz),rx=R?R.x:cx+10,rz=R?R.z:cz;let bi=0,bd=1e9;
  for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n];if(Math.hypot(c[0]-a[0],c[1]-a[1])<2.5)continue;const d=Math.hypot((a[0]+c[0])/2-rx,(a[1]+c[1])/2-rz);if(d<bd){bd=d;bi=i;}}
  const a=p[bi],c=p[(bi+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);let nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l;const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
  const s=stand(mx,mz,Math.atan2(nx,nz),b,b.top>12?[8,7,6]:undefined);if(!s)return null;
  return Object.assign({cat,label:(b.name||b.kind)+' '+Math.round(l)+'m wall',tx:r2(mx),ty:r2(GY(mx,mz)+Math.min(lift,b.top*.4)),tz:r2(mz)},s);
}
function pSpot(x,z,cat,label,lift=.5,a0){const R=nearestRoad(x,z),a=a0??(R?Math.atan2(R.x-x,R.z-z):0),s=stand(x,z,a,world.inBuilding(x,z));
  return s?Object.assign({cat,label,tx:r2(x),ty:r2(GY(x,z)+lift),tz:r2(z)},s):null;}
function genSpots(){
  const S=[],add=(l,max)=>{let n=0;for(const s of l){if(n>=max)break;if(s&&!S.some(q=>Math.hypot(q.tx-s.tx,q.tz-s.tz)<15)){S.push(s);n++;}}};
  const B=world.buildings.filter(b=>inRegion(b.mnx,b.mnz)&&!b.b2);
  const kinds=[['house','house',10],['apartments','flats',6],['shed','shed',6],['commercial','shop',6],['industrial','industrial',3],['civic','civic',4]];
  for(const [k,cat,n] of kinds)add(fps(B.filter(b=>b.kind===k&&b.top>2),n*3,b=>[(b.mnx+b.mxx)/2,(b.mnz+b.mxz)/2]).map(b=>bSpot(b,cat)),n);
  const lab=re=>world.labels.find(l=>re.test(l.text)),lb=l=>l&&(world.inBuilding(l.x,l.z)||world.buildings.find(b=>b.name===l.text));
  for(const l of world.labels.filter(l=>l.kind==='church'))add([lb(l)&&bSpot(lb(l),'church',3)],1);
  for(const re of[/autobusų stotis/,/Maxima XX/,/savivaldybė/,/kultūros centras/,/policijos/])add([lb(lab(re))&&bSpot(lb(lab(re)),'landmark',2)],1);
  add([pSpot(C0[0],C0[1],'square','Žemaičio aikštė centre',1,0),pSpot(C0[0]+22,C0[1]-18,'square','Žemaičio aikštė east',1,Math.PI/2)],2);
  add([pSpot(1311,1082,'hillfort','piliakalnis',2),pSpot(1290,1060,'hillfort','piliakalnis foot',1)],2);
  // water: the pond edge point nearest a road; stream channel segments
  for(const [i,m] of w4Ponds.entries()){const E=boundary(m);let best=null;for(const e of E.filter((_,j)=>j%7===0)){const R=nearestRoad(e.x,e.z),d=R?R.d:1e9;if(!best||d<best.d)best={e,d};}
    if(best){const e=best.e,s=stand(e.x,e.z,Math.atan2(e.nx,e.nz),null,[5,6,7,4.5]);if(s)add([Object.assign({cat:'pond',label:'pond '+i+' L '+r2(m.userData.L),tx:r2(e.x),ty:r2(e.y),tz:r2(e.z)},s)],1);}}
  if(world.swChan){const W=boundary(world.swChan.water).filter((e,j)=>j%25===0&&inRegion(e.x,e.z));
    add(fps(W,12).map(e=>{const s=stand(e.x,e.z,Math.atan2(e.nx,e.nz),null,[5,6,4.5]);return s&&Object.assign({cat:'stream',label:'stream channel',tx:r2(e.x),ty:r2(e.y),tz:r2(e.z)},s);}),5);}
  // stoops: low solid tops 0.3-0.6 m up by house walls (the feet detector's candidates)
  {const c=lowNearWalls().cand.filter(q=>q.h>.3&&q.h<.6);
    add(fps(c,30).map(q=>{const b=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,d])=>world.inBuilding(q.x+a*1.5,q.z+d*1.5)).find(Boolean);let a0=0;if(b){let bx=0,bz=0;for(const p of b.pts){bx+=p[0]/b.pts.length;bz+=p[1]/b.pts.length;}a0=Math.atan2(q.x-bx,q.z-bz);}
      const s=stand(q.x,q.z,a0,b,[5,4.5,6]);return s&&Object.assign({cat:'stoop',label:'low step '+r2(q.h)+' m',tx:r2(q.x),ty:r2(q.top+.3),tz:r2(q.z)},s);}),8);}
  // yards: props2 yard kinds and objects
  for(const [re,n] of[[/^logs$/,2],[/^doghouse$/,2],[/^bale$/,1],[/^well$/,1],[/^mailbox$/,1],[/^play$/,1]])add(fps(P2.sites.filter(q=>re.test(q.r.kind)&&inRegion(q.x,q.z)),n*4).map(q=>pSpot(q.x,q.z,'yard',q.r.kind+' '+q.r.key,.5)),n);
  add(fps(OBJ.sites.filter(q=>/table|hoop|barrel|gas/.test(q.r.key)&&inRegion(q.x,q.z)),8).map(q=>pSpot(q.x,q.z,'yard',q.r.key,.6)),2);
  // parks and tree lines: park labels, the densest tree cells, long hedge runs
  for(const l of world.labels.filter(l=>l.kind==='park'&&!/aikštė/.test(l.text)))add([pSpot(l.x,l.z,'park',l.text,1.5)],1);
  {const g=new Map();for(const t of world.treeData){if(!inRegion(t[0],t[1]))continue;const k=Math.floor(t[0]/50)+','+Math.floor(t[1]/50);g.set(k,(g.get(k)||0)+1);}
    const hi=[...g.entries()].filter(e=>e[1]>=25).map(([k])=>{const [i,j]=k.split(',').map(Number);return{x:i*50+25,z:j*50+25};});
    add(fps(hi,12).map(q=>{const R=nearestRoad(q.x,q.z);return R&&pSpot(R.x,R.z,'park','tree cell edge',2.5,Math.atan2(q.x-R.x,q.z-R.z)+Math.PI);}),2);
    const hs=world.hedgeSegs.filter(s=>inRegion(s[0],s[1])&&Math.hypot(s[2]-s[0],s[3]-s[1])>4);add(fps(hs,10).map(s=>pSpot((s[0]+s[2])/2,(s[1]+s[3])/2,'park','hedge line',1)),2);}
  // streets
  const ed=world.edges.map(e=>{const a=world.graph.get(e.a),b=world.graph.get(e.b);if(!a||!b)return null;const L=Math.hypot(b.x-a.x,b.z-a.z);return L>20&&inRegion(a.x,a.z)?{e,x:(a.x+b.x)/2,z:(a.z+b.z)/2,ux:(b.x-a.x)/L,uz:(b.z-a.z)/L}:null;}).filter(Boolean);
  const street=(q,cat)=>{const o=q.e.w/2+1.2,x=q.x-q.ux*6+q.uz*o,z=q.z-q.uz*6-q.ux*o;if(world.inBuilding(x,z))return null;return{cat,label:'cls '+q.e.cls+' w '+r2(q.e.w),tx:r2(q.x),ty:r2(GY(q.x,q.z)+.3),tz:r2(q.z),px:r2(x),pz:r2(z),ph:r2(Math.atan2(q.x-x,q.z-z))};};
  add(fps(ed.filter(q=>q.e.cls===0),18).map(q=>street(q,'main street')),6);
  add(fps(ed.filter(q=>q.e.cls>=1&&q.e.cls<=3),18).map(q=>street(q,'side street')),6);
  {const X=[];for(const p of world.paths)for(const q of p.pts){if(!inRegion(q[0],q[1]))continue;const R=nearestRoad(q[0],q[1]);if(R&&R.cls<=2&&R.d<R.w/2+1)X.push({x:q[0],z:q[1]});}
    add(fps(X,12).map(q=>pSpot(q.x,q.z,'path crossing','path meets road',.3)),4);}
  add(fps(world.lots.filter(R=>{const c=R.at(0,0);return inRegion(c[0],c[1]);}),12,R=>R.at(0,0)).map(R=>{const c=R.at(0,0);return pSpot(c[0],c[1],'car park','lot '+Math.round(R.L)+'x'+Math.round(R.W),.4);}),4);
  add(fps(PARKED.cars.filter(c=>inRegion(c.x,c.z)),24).map(c=>{const s=stand(c.x,c.z,c.h+Math.PI/2,null,[5,4.5,6]);return s&&Object.assign({cat:'parked car',label:'model '+c.k,tx:r2(c.x),ty:r2(c.y+.5),tz:r2(c.z)},s);}),6);
  add(SJ.sites.filter(s=>inRegion(s.x,s.z)).map(s=>{const x=s.x-s.ux*11,z=s.z-s.uz*11;return{cat:'ramp',label:'stunt ramp '+s.id,tx:r2(s.x),ty:r2(GY(s.x,s.z)+.5),tz:r2(s.z),px:r2(x),pz:r2(z),ph:r2(Math.atan2(s.ux,s.uz))};}),4);
  S.forEach((s,i)=>{s.id=s.cat.replace(/ /g,'')+'-'+String(i).padStart(3,'0');s.snow=i%4===0;});
  return S;
}

// ---------- rotating spots: seeded by the build, spread by category, preferring 50 m cells no run has visited ----------
const ROT=[['house',4],['flats',2],['shed',2],['shop',2],['industrial',1],['civic',1],['pond',2],['stream',2],['stoop',3],['yard',4],['park',3],['main street',3],['side street',4],['path crossing',2],['car park',1],['parked car',3]];
function rotSpots(seed,seen,n,fixed){
  let s=seed>>>0;const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const cell=(x,z)=>Math.floor(x/50)+','+Math.floor(z/50),B=world.buildings.filter(b=>inRegion(b.mnx,b.mnz)&&!b.b2),bc=b=>[(b.mnx+b.mxx)/2,(b.mnz+b.mxz)/2];
  const ed=()=>world.edges.map(e=>{const a=world.graph.get(e.a),b=world.graph.get(e.b);if(!a||!b)return null;const L=Math.hypot(b.x-a.x,b.z-a.z);return L>20&&inRegion(a.x,a.z)?{e,x:(a.x+b.x)/2,z:(a.z+b.z)/2,ux:(b.x-a.x)/L,uz:(b.z-a.z)/L}:null;}).filter(Boolean);
  const street=(q,cat)=>{const o=q.e.w/2+1.2,x=q.x-q.ux*6+q.uz*o,z=q.z-q.uz*6-q.ux*o;if(world.inBuilding(x,z))return null;return{cat,label:'cls '+q.e.cls+' w '+r2(q.e.w),tx:r2(q.x),ty:r2(GY(q.x,q.z)+.3),tz:r2(q.z),px:r2(x),pz:r2(z),ph:r2(Math.atan2(q.x-x,q.z-z))};};
  const kind=(k,cat)=>B.filter(b=>b.kind===k&&b.top>2).map(b=>({x:bc(b)[0],z:bc(b)[1],mk:()=>bSpot(b,cat)}));
  const C={
    house:()=>kind('house','house'),flats:()=>kind('apartments','flats'),shed:()=>kind('shed','shed'),shop:()=>kind('commercial','shop'),industrial:()=>kind('industrial','industrial'),civic:()=>kind('civic','civic'),
    pond:()=>w4Ponds.flatMap((m,i)=>boundary(m).filter((_,j)=>j%5===0).map(e=>({x:e.x,z:e.z,mk:()=>{const s=stand(e.x,e.z,Math.atan2(e.nx,e.nz),null,[5,6,7,4.5]);return s&&Object.assign({cat:'pond',label:'pond '+i,tx:r2(e.x),ty:r2(e.y),tz:r2(e.z)},s);}}))),
    stream:()=>world.swChan?boundary(world.swChan.water).filter((e,j)=>j%25===0&&inRegion(e.x,e.z)).map(e=>({x:e.x,z:e.z,mk:()=>{const s=stand(e.x,e.z,Math.atan2(e.nx,e.nz),null,[5,6,4.5]);return s&&Object.assign({cat:'stream',label:'stream channel',tx:r2(e.x),ty:r2(e.y),tz:r2(e.z)},s);}})):[],
    stoop:()=>lowNearWalls().cand.filter(q=>q.h>.3&&q.h<.6).map(q=>({x:q.x,z:q.z,mk:()=>{const b=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,d])=>world.inBuilding(q.x+a*1.5,q.z+d*1.5)).find(Boolean);let a0=0;if(b){const c=bc(b);a0=Math.atan2(q.x-c[0],q.z-c[1]);}
      const s=stand(q.x,q.z,a0,b,[5,4.5,6]);return s&&Object.assign({cat:'stoop',label:'low step '+r2(q.h)+' m',tx:r2(q.x),ty:r2(q.top+.3),tz:r2(q.z)},s);}})),
    yard:()=>[...P2.sites.filter(q=>/^(logs|doghouse|bale|well|mailbox|play)$/.test(q.r.kind)&&inRegion(q.x,q.z)).map(q=>({x:q.x,z:q.z,mk:()=>pSpot(q.x,q.z,'yard',q.r.kind+' '+q.r.key,.5)})),
      ...OBJ.sites.filter(q=>/table|hoop|barrel|gas/.test(q.r.key)&&inRegion(q.x,q.z)).map(q=>({x:q.x,z:q.z,mk:()=>pSpot(q.x,q.z,'yard',q.r.key,.6)}))],
    park:()=>{const g=new Map();for(const t of world.treeData){if(!inRegion(t[0],t[1]))continue;const k=Math.floor(t[0]/50)+','+Math.floor(t[1]/50);g.set(k,(g.get(k)||0)+1);}
      return[...[...g.entries()].filter(e=>e[1]>=15).map(([k])=>{const [i,j]=k.split(',').map(Number),x=i*50+25,z=j*50+25;return{x,z,mk:()=>{const R=nearestRoad(x,z);return R&&pSpot(R.x,R.z,'park','tree cell edge',2.5,Math.atan2(x-R.x,z-R.z)+Math.PI);}};}),
        ...world.hedgeSegs.filter(s=>inRegion(s[0],s[1])&&Math.hypot(s[2]-s[0],s[3]-s[1])>4).map(s=>({x:s[0],z:s[1],mk:()=>pSpot((s[0]+s[2])/2,(s[1]+s[3])/2,'park','hedge line',1)}))];},
    'main street':()=>ed().filter(q=>q.e.cls===0).map(q=>({x:q.x,z:q.z,mk:()=>street(q,'main street')})),
    'side street':()=>ed().filter(q=>q.e.cls>=1&&q.e.cls<=3).map(q=>({x:q.x,z:q.z,mk:()=>street(q,'side street')})),
    'path crossing':()=>{const X=[];for(const p of world.paths)for(const q of p.pts){if(!inRegion(q[0],q[1]))continue;const R=nearestRoad(q[0],q[1]);if(R&&R.cls<=2&&R.d<R.w/2+1)X.push({x:q[0],z:q[1],mk:()=>pSpot(q[0],q[1],'path crossing','path meets road',.3)});}return X;},
    'car park':()=>world.lots.filter(R=>{const c=R.at(0,0);return inRegion(c[0],c[1]);}).map(R=>{const c=R.at(0,0);return{x:c[0],z:c[1],mk:()=>pSpot(c[0],c[1],'car park','lot '+Math.round(R.L)+'x'+Math.round(R.W),.4)};}),
    'parked car':()=>PARKED.cars.filter(c=>inRegion(c.x,c.z)).map(c=>({x:c.x,z:c.z,mk:()=>{const s=stand(c.x,c.z,c.h+Math.PI/2,null,[5,4.5,6]);return s&&Object.assign({cat:'parked car',label:'model '+c.k,tx:r2(c.x),ty:r2(c.y+.5),tz:r2(c.z)},s);}})),
  };
  const slots=ROT.flatMap(([c,k])=>Array(k).fill(c));for(let i=slots.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]];}
  const want=slots.slice(0,n),lists={},used=fixed.map(f=>[f.tx,f.tz]),out=[];
  for(const cat of new Set(want)){const L=(lists[cat]=C[cat]());L.forEach(c=>c.key=(seen[cell(c.x,c.z)]?1:0)+rnd());L.sort((a,b)=>a.key-b.key);}
  const pos={};
  for(const cat of want){const L=lists[cat];let sp=null,p;while(!sp&&(p=pos[cat]||0)<L.length){pos[cat]=p+1;const c=L[p],s=c.mk();
    if(s&&!used.some(u=>Math.hypot(u[0]-s.tx,u[1]-s.tz)<20))sp=Object.assign(s,{fresh:!seen[cell(s.tx,s.tz)]});}
    if(sp){used.push([sp.tx,sp.tz]);out.push(sp);}}
  out.forEach((s,i)=>{s.src=s.cat;s.cat='rot';s.label=s.src+': '+s.label;s.id='rot-'+String(i).padStart(2,'0')+'-'+s.src.replace(/ /g,'');s.snow=i%4===0;});
  return out;
}

// ---------- shots ----------
function step(n){for(let i=0;i<n;i++){vt+=1000/60;frame(vt);}}
function env(td,wx){tod=td;weather.kind=wx;weather.amt=weather.want=wx==='clear'?0:1;weather.force=1e9;if(typeof W2!=='undefined')W2.cover=wx==='snow'?1:0;
  for(let i=0;i<40;i++){updateEnv(.05);tod=td;}if(wx==='snow')weather.temp=-5;updateEnv(0);}
let ENVK='';
// traffic, people and animals out of the picture (they move between runs); the player's own rig stays for the chase view. Returns the undo.
function hideDyn(showPlayer){
  const R=[],set=(o,v)=>{R.push([o,o.visible]);o.visible=v;},p=new T.Vector3(),mine=new Set();
  for(const c of world.cars)if(c.g)set(c.g,false);
  scene.traverse(o=>{if(!o.isSkinnedMesh||!o.visible)return;o.getWorldPosition(p);if(Math.hypot(p.x-player.x,p.z-player.z)<1.5)mine.add(o);});
  scene.traverse(o=>{if(o.isSkinnedMesh&&(!mine.has(o)||!showPlayer))set(o,false);});set(personMesh,showPlayer);
  return()=>{for(let i=R.length-1;i>=0;i--)R[i][0].visible=R[i][1];};
}
const thc=document.createElement('canvas');thc.width=400;thc.height=225;
function grab(){if(grass)grass.U.uCam.value.set(camera.position.x,camera.position.z);ENV.t.value=500;perfT=0;perfTick(.016);for(let i=0;i<3;i++)gfxRender();const el=renderer.domElement;thc.getContext('2d').drawImage(el,0,0,400,225);return[el.toDataURL('image/png'),thc.toDataURL('image/jpeg',.82)];}
// one spot: settle the world around the player, then the views asked for; returns {name: dataURL}
function shoot(s,o){
  foot();if(ENVK!==o.tod+o.wx){env(o.tod,o.wx);ENVK=o.tod+o.wx;}
  player.x=s.px;player.z=s.pz;player.h=s.ph;player.speed=0;camH=s.ph;chaseCam();
  step(o.settle??6);tod=o.tod;const img={},meta={};
  const at=(p,t)=>{camera.fov=60;camera.updateProjectionMatrix();camera.position.set(...p);camera.lookAt(...t);camera.updateMatrixWorld();};
  const occ=v=>{(meta.occ||(meta.occ={}))[v]=nearCover(true);};
  if(o.chase){const u=hideDyn(true);chaseCam();if(o.near)meta.near=nearCover();img.chase=grab();occ('chase');u();}
  if(o.ped){const u=hideDyn(false);at([s.px,GY(s.px,s.pz)+1.6,s.pz],[s.tx,s.ty,s.tz]);img.ped=grab();occ('ped');u();}
  if(o.low){const u=hideDyn(false);const x=s.tx-Math.sin(s.ph)*4,z=s.tz-Math.cos(s.ph)*4;at([x,GY(x,z)+.3,z],[s.tx,s.ty-.2,s.tz]);img.low=grab();occ('low');u();}
  return{img,meta};
}
// a spot for a detector hit: eye 1.6 m up, 5 m away, outside buildings and water, looking at the hit
function hitSpot(h,det){
  const own=world.inBuilding(h.x,h.z),far=det==='water'||det==='buildings',R=nearestRoad(h.x,h.z),a0=R?Math.atan2(R.x-h.x,R.z-h.z):Math.PI*.25;
  const s=stand(h.x,h.z,a0,own,far?[9,8,10,7]:[5,6,4,7],1.2)||stand(h.x,h.z,a0,own,[5,6,4,7])||{px:h.x+4,pz:h.z+3,ph:Math.atan2(-4,-3)};
  const y=h.y??GY(h.x,h.z),ty=det==='buildings'?Math.min(y,GY(h.x,h.z)+1)+.2:y+.2;
  return Object.assign({cat:'det-'+det,label:det+' '+h.v+(h.tag?' '+h.tag:'')+(h.kind?' '+h.kind:'')+(h.by?' '+h.by:'')+(h.with?' '+h.with:'')+(h.on?' on '+h.on:''),tx:h.x,ty:r2(ty),tz:h.z},s);
}
return{D,shade,shBuf,env,probeBlade,replay,nearCover,chaseCam,genSpots,rotSpots,shoot,hitSpot,env,foot,step,nearCover,chaseCam,sample,req,boundary,sel:SEL,info:()=>({RD:!!RD,RDv:RD&&RD.geometry.attributes.position.count,BLD:BLD.length,water:waterSet.size,trees:treeSet.size})};
})();})();
