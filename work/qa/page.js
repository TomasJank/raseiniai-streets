// evaluated inside the game's closure through the __x.e hook (lib.mjs); everything the runner needs hangs off window.QA
window.QA=(()=>{
const T=THREE,TS=256,TN=1024,REGION=2200;
const C0=CENTRE,inRegion=(x,z)=>Math.hypot(x-C0[0],z-C0[1])<REGION;
let vt=performance.now();
window.requestAnimationFrame=()=>0;
document.querySelectorAll('#tl,#tr,#bl,#br,#prompt,#toast,#credit,#touch').forEach(e=>e.style.visibility='hidden');

// ---------- scene sets ----------
const waterSet=new Set(),treeSet=new Set();
worldGroup.traverse(o=>{if(o.isMesh&&(o.material===waterMat||w4Ponds.includes(o)||world.swChan&&o===world.swChan.water))waterSet.add(o);});
for(const t of TREES)for(const k of ['L','C','Tk'])if(t[k])treeSet.add(t[k]);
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
// blades and flowers stand where the game's own top-down grass map says grass, at the filtered height of that map: at a wall the filter
// mixes ground and roof heights, so a blade can start up the wall; a building or yard prop the map misses grows blades inside it
D.grass=()=>{
  const G=grass,N=GR_PX,S=GR_S,u16=new Uint16Array(N*N*4),hits=[],inside=[];let tiles=0;
  const occ=new Set();for(const b of world.buildings)if(inRegion(b.mnx,b.mnz))occ.add(Math.floor((b.mnx+b.mxx)/2/(S*.9))+','+Math.floor((b.mnz+b.mxz)/2/(S*.9)));
  const things=[...P2.sites.filter(q=>/doghouse|logs|bale|kiosk|shelter|well|dumpster|play/.test(q.r.kind)).map(q=>({x:q.x,z:q.z,what:q.r.kind})),
    ...world.buildings.filter(b=>inRegion(b.mnx,b.mnz)).map(b=>{const c=b.pts.reduce((a,q)=>[a[0]+q[0]/b.pts.length,a[1]+q[1]/b.pts.length],[0,0]);return{b,x:c[0],z:c[1],what:b.kind};})];
  for(const k of occ){const [i,j]=k.split(',').map(Number),cx=(i+.5)*S*.9,cz=(j+.5)*S*.9;grassMap(cx,cz);tiles++;
    renderer.readRenderTargetPixels(G.rt,0,0,N,N,u16);
    const R=q=>half[u16[q*4]],Gg=q=>half[u16[q*4+1]],at=(x,z)=>{const u=(x-cx)/S+.5,v=(cz-z)/S+.5;return[u*N-.5,v*N-.5];};
    const bil=(fu,fv)=>{const i0=Math.max(0,Math.min(N-2,Math.floor(fu))),j0=Math.max(0,Math.min(N-2,Math.floor(fv))),a=fu-i0,b=fv-j0,q=j0*N+i0;
      const w=[(1-a)*(1-b),a*(1-b),(1-a)*b,a*b],Q=[q,q+1,q+N,q+N+1];let r=0,g=0;for(let t=0;t<4;t++){r+=w[t]*R(Q[t]);g+=w[t]*Gg(Q[t]);}return[r,g];};
    for(let jj=2;jj<N-2;jj++)for(let ii=2;ii<N-2;ii++){const q=jj*N+ii;if(Gg(q)<.5)continue;
      if(Gg(q+1)>=.5&&Gg(q-1)>=.5&&Gg(q+N)>=.5&&Gg(q-N)>=.5)continue;
      const g0=R(q);let worst=0,wu=0,wv=0;
      for(const da of[-.5,-.25,0,.25,.5])for(const db of[-.5,-.25,0,.25,.5]){const [r,g]=bil(ii+da,jj+db);if(g<.5)continue;const lift=r-g0;if(Math.abs(lift)>Math.abs(worst)){worst=lift;wu=ii+da;wv=jj+db;}}
      if(Math.abs(worst)>.1){const x=cx+((wu+.5)/N-.5)*S,z=cz-((wv+.5)/N-.5)*S;if(Math.abs(x-cx)>S*.45||Math.abs(z-cz)>S*.45)continue;
        let b=null;for(const [a,c] of[[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]])b=b||world.inBuilding(x+a,z+c);
        hits.push({x:r2(x),z:r2(z),y:r2(g0),v:r2(worst),by:b?b.kind:'other',b});}}
    for(const t of things){if(Math.abs(t.x-cx)>S*.45||Math.abs(t.z-cz)>S*.45)continue;if(t.b&&!pip(t.x,t.z,t.b.pts))continue;const [fu,fv]=at(t.x,t.z),[r,g]=bil(fu,fv);
      if(g>=.5){t.done=1;inside.push({x:r2(t.x),z:r2(t.z),y:r2(r),v:1,by:t.what});}}
  }
  const dd=new Map();for(const h of inside)dd.set(h.x+','+h.z,h);const ins=[...dd.values()].filter(h=>h.by!=='play');
  const up=hits.filter(h=>h.v>0),bs=new Set(up.map(h=>h.b).filter(Boolean)),per=new Map();for(const h of up)if(h.b&&(!per.has(h.b)||h.v>per.get(h.b).v))per.set(h.b,h);
  const W=[...per.values(),...up.filter(h=>!h.b)].map(h=>{const o=Object.assign({},h);delete o.b;return o;});
  return{what:'grass blades or flowers starting > 10 cm above the ground beside them (the filtered grass map mixes ground and roof heights at walls), or growing inside a building or yard prop',
    texels:up.length,count:bs.size+ins.length,buildings:bs.size,buildingsByKind:[...bs].reduce((a,b)=>(a[b.kind]=(a[b.kind]||0)+1,a),{}),otherTexels:up.filter(h=>!h.b).length,
    liftOver:Object.fromEntries([.5,1,2,4].map(t=>[t,up.filter(h=>h.v>t).length])),tiles,inside:ins.length,insideBy:ins.reduce((a,h)=>(a[h.by]=(a[h.by]||0)+1,a),{}),
    worst:[...top(W,14),...ins.slice(0,6)]};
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
  for(const g of worldGroup.children){if(g.isMesh||!g.children.length||skip.has(g)||!g.visible)continue;const V=[];g.updateMatrixWorld(true);const v=new T.Vector3();let name=g.name;
    g.traverse(o=>{if(!name&&o!==g&&o.name&&!/^mesh_/.test(o.name))name=o.name;if(!o.isMesh||o.isInstancedMesh||!solidMat(o.material)||!o.visible)return;const P=o.geometry.attributes.position,st=Math.max(1,Math.floor(P.count/30000));
      for(let i=0;i<P.count;i+=st){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);V.push([v.x,v.y,v.z]);}});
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
  return{what:'building wall base > 10 cm above the ground at a footprint corner (generated buildings) or a model building/forecourt edge > 10 cm above the ground',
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
function lowNearWalls(){
  const pts=[];for(const b of world.buildings){if(!inRegion(b.mnx,b.mnz)||!/house|apartments|civic|commercial|church/.test(b.kind))continue;const p=b.pts,n=p.length;
    let cx=0,cz=0;for(const q of p){cx+=q[0]/n;cz+=q[1]/n;}
    for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1)continue;let nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l;if(((a[0]+c[0])/2-cx)*nx+((a[1]+c[1])/2-cz)*nz<0){nx=-nx;nz=-nz;}
      for(let t=.5;t<l;t+=1)for(const o of[.45,.9])pts.push([a[0]+(c[0]-a[0])*t/l+nx*o,a[1]+(c[1]-a[1])*t/l+nz*o]);}}
  const s=req('sup',pts),g=req('gnd',pts),r=req('rd',pts),renders=sample([s,g,r]);
  const cand=[],seen=new Set();
  pts.forEach((q,i)=>{const d=s.out[i]-g.out[i];if(!(d>.15&&d<.9)||!isNaN(r.out[i]))return;const k=Math.floor(q[0]/1.5)+','+Math.floor(q[1]/1.5);if(seen.has(k))return;seen.add(k);
    if(world.inBuilding(q[0],q[1]))return;cand.push({x:q[0],z:q[1],top:s.out[i],h:d});});
  return{cand,renders,checked:pts.length};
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
    for(const c of cand){P.x=c.x;P.z=c.z;P.speed=0;for(let k=0;k<4;k++)walk(1/60);res.push({c,x:P.x,z:P.z,feet:personMesh.position.y,moved:Math.hypot(P.x-c.x,P.z-c.z)});}}
  finally{Object.assign(P,sv);}
  const st=res.filter(o=>o.moved<.3),s2=req('sup',st.map(o=>[o.x,o.z]));renders+=sample([s2]);const hits=[];
  st.forEach((o,i)=>{const d=s2.out[i]-o.feet;if(d>.12)hits.push({x:r2(o.x),z:r2(o.z),y:r2(o.feet),v:r2(d)});});
  const W=top(hits.slice());for(const h of W)h.on=whatAt(h.x,h.y+h.v,h.z);
  return{what:'player feet > 12 cm below a low walkable surface he can stand in (stoops, porch floors, steps within 1 m of a wall)',checked,candidates:cand.length,
    pushedOut:res.length-st.length,renders,count:hits.length,places:cells(hits,3),over30cm:hits.filter(h=>h.v>.3).length,worst:W};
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

// parked cars against walls, props and each other
D.parked=()=>{
  const L=PROPS||propList(),grid=new Map();for(const p of L){const k=Math.floor(p.cx/8)+','+Math.floor(p.cz/8);(grid.get(k)||grid.set(k,[]).get(k)).push(p);}
  const cars=PARKED.cars.filter(c=>inRegion(c.x,c.z)),hits=[];
  cars.forEach((c,ci)=>{const fx=Math.sin(c.h),fz=Math.cos(c.h),rx=fz,rz=-fx,pt=(a,b)=>[c.x+fx*a+rx*b,c.z+fz*a+rz*b];
    const per=[];for(const a of[-2.05,-1,0,1,2.05])for(const b of[-.82,.82])per.push(pt(a,b));per.push(pt(2.15,0),pt(-2.15,0));
    let wd=0,wk='';for(const q of per){const b=world.inBuilding(q[0],q[1]);if(b){const d=wallDist(b,q[0],q[1]);if(d>wd){wd=d;wk=b.kind;}}}
    if(wd>.1)hits.push({x:r2(c.x),z:r2(c.z),y:r2(c.y),v:r2(wd),with:'building '+wk});
    const k0=Math.floor(c.x/8),k1=Math.floor(c.z/8);let pw=null;
    for(let i=k0-1;i<=k0+1;i++)for(let j=k1-1;j<=k1+1;j++)for(const p of grid.get(i+','+j)||[]){if(p.y1-p.y0<.3)continue;const dx=p.cx-c.x,dz=p.cz-c.z,a=dx*fx+dz*fz,b=dx*rx+dz*rz;
      if(Math.abs(a)<2.1&&Math.abs(b)<.85){const d=Math.min(2.1-Math.abs(a),.85-Math.abs(b));if(!pw||d>pw.v)pw={v:r2(d),tag:p.tag};}}
    if(pw)hits.push({x:r2(c.x),z:r2(c.z),y:r2(c.y),v:pw.v,with:'prop '+pw.tag});
    for(let k=ci+1;k<cars.length;k++){const o=cars[k],d=Math.hypot(o.x-c.x,o.z-c.z);if(d<1.7)hits.push({x:r2(c.x),z:r2(c.z),y:r2(c.y),v:r2(1.7-d),with:'parked car'});}});
  const by=hits.reduce((a,h)=>{const k=h.with.split(' ')[0];a[k]=(a[k]||0)+1;return a;},{});
  return{what:'parked cars (4.3 x 1.75 m box) reaching > 10 cm into a building, over a prop centre, or within 1.7 m of another parked car',cars:cars.length,count:hits.length,by,worst:top(hits.slice())};
};

// geometry within 1 m of the default chase camera, along streets and paths (both directions)
const nearRT=new T.WebGLRenderTarget(160,90),nearPx=new Uint8Array(160*90*4);
function foliage(o){const m=o.material;return m&&!Array.isArray(m)&&(m.alphaTest>0||treeSet.has(o)||PLANT.test(o.userData.props2||o.userData.street||'')||o.userData.bs!=null);}
function nearCover(){
  const n=camera.near,f=camera.far,bg=scene.background,fog=scene.fog,pv=personMesh.visible,sk=[];
  scene.traverse(o=>{if(o.isSkinnedMesh&&o.visible){sk.push(o);o.visible=false;}});personMesh.visible=false;
  camera.near=.05;camera.far=1;camera.updateProjectionMatrix();scene.background=null;scene.fog=null;
  const cc=new T.Color(),ca=renderer.getClearAlpha(),was=renderer.getRenderTarget();renderer.getClearColor(cc);
  const count=()=>{renderer.setRenderTarget(nearRT);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(nearRT,0,0,160,90,nearPx);let c=0;for(let i=3;i<nearPx.length;i+=4)if(nearPx[i]>0)c++;return c/(160*90);};
  let all=0,leaf=0,wall=0;const only=f=>{const hid=[];scene.traverse(o=>{if((o.isMesh||o.isSprite||o.isPoints)&&o.visible&&!f(o)){hid.push(o);o.visible=false;}});const c=count();for(const o of hid)o.visible=true;return c;};
  try{all=count();if(all>0){leaf=only(foliage);wall=only(o=>o.name==='bld'||o.name==='kit'||!!o.geometry&&!!o.geometry.attributes&&!!o.geometry.attributes.sty);}}
  finally{renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);camera.near=n;camera.far=f;camera.updateProjectionMatrix();scene.background=bg;scene.fog=fog;personMesh.visible=pv;for(const o of sk)o.visible=true;}
  return{all,leaf,wall,ground:all-leaf-wall};
}
function chaseCam(){camH=player.h;desiredCam(camPos);camera.position.copy(camPos);const fx=Math.sin(player.h),fz=Math.cos(player.h),gp=GY(player.x,player.z);
  look.set(player.x+fx*2,gp+1.3,player.z+fz*2);camera.fov=60;camera.updateProjectionMatrix();camera.lookAt(look);camera.updateMatrixWorld();}
function foot(){if(player.mode==='car'){const c=player.car;player.mode='foot';player.car=null;personMesh.visible=true;if(c&&c.g)c.g.visible=false;}camMode=0;}
D.camera=(max=1800)=>{
  foot();const S=[],P=player,sv={x:P.x,z:P.z,h:P.h};
  for(const e of world.edges){const a=world.graph.get(e.a),b=world.graph.get(e.b);if(!a||!b)continue;const L=Math.hypot(b.x-a.x,b.z-a.z);if(L<1)continue;
    const ux=(b.x-a.x)/L,uz=(b.z-a.z)/L;for(let t=12;t<L;t+=36){const x=a.x+ux*t,z=a.z+uz*t;if(!inRegion(x,z)||Math.hypot(x-C0[0],z-C0[1])>1600)continue;
      const off=e.cls>=4?[0]:[e.w/2+1.2,-(e.w/2+1.2)];for(const o of off)S.push({x:x+uz*o,z:z-ux*o,h:Math.atan2(ux,uz)+(S.length%2?Math.PI:0),cls:e.cls});}}
  const st=Math.max(1,S.length/max),pick=[];for(let i=0;i<S.length;i+=st)pick.push(S[Math.floor(i)]);
  const hits=[];
  try{for(const s of pick){if(world.inBuilding(s.x,s.z))continue;P.x=s.x;P.z=s.z;P.h=s.h;chaseCam();trees3Update();if(typeof bushesUpdate==='function')bushesUpdate();
    const r=nearCover();if(r.all>.02)hits.push({x:r2(s.x),z:r2(s.z),h:r2(s.h),v:r2(r.all),leaf:r2(r.leaf),wall:r2(r.wall),cam:[r2(camera.position.x),r2(camera.position.y),r2(camera.position.z)]});}}
  finally{Object.assign(P,sv);}
  return{what:'geometry within 1 m of the default chase camera (share of the screen; leaf = foliage only) with the player on streets and paths',samples:pick.length,
    count:hits.length,leafOver2pc:hits.filter(h=>h.leaf>.02).length,wallOver2pc:hits.filter(h=>h.wall>.02).length,worst:top(hits.slice())};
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
  if(o.chase){const u=hideDyn(true);chaseCam();if(o.near)meta.near=nearCover();img.chase=grab();u();}
  if(o.ped){const u=hideDyn(false);at([s.px,GY(s.px,s.pz)+1.6,s.pz],[s.tx,s.ty,s.tz]);img.ped=grab();u();}
  if(o.low){const u=hideDyn(false);const x=s.tx-Math.sin(s.ph)*4,z=s.tz-Math.cos(s.ph)*4;at([x,GY(x,z)+.3,z],[s.tx,s.ty-.2,s.tz]);img.low=grab();u();}
  return{img,meta};
}
// a spot for a detector hit: eye 1.6 m up, 5 m away, outside buildings and water, looking at the hit
function hitSpot(h,det){
  const own=world.inBuilding(h.x,h.z),far=det==='water'||det==='buildings',R=nearestRoad(h.x,h.z),a0=R?Math.atan2(R.x-h.x,R.z-h.z):Math.PI*.25;
  const s=stand(h.x,h.z,a0,own,far?[9,8,10,7]:[5,6,4,7],1.2)||stand(h.x,h.z,a0,own,[5,6,4,7])||{px:h.x+4,pz:h.z+3,ph:Math.atan2(-4,-3)};
  const y=h.y??GY(h.x,h.z),ty=det==='buildings'?Math.min(y,GY(h.x,h.z)+1)+.2:y+.2;
  return Object.assign({cat:'det-'+det,label:det+' '+h.v+(h.tag?' '+h.tag:'')+(h.kind?' '+h.kind:'')+(h.by?' '+h.by:'')+(h.with?' '+h.with:'')+(h.on?' on '+h.on:''),tx:h.x,ty:r2(ty),tz:h.z},s);
}
return{D,genSpots,shoot,hitSpot,env,foot,step,nearCover,chaseCam,sample,req,boundary,info:()=>({RD:!!RD,RDv:RD&&RD.geometry.attributes.position.count,BLD:BLD.length,water:waterSet.size,trees:treeSet.size})};
})();
