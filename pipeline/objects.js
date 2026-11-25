// ---------- objects: satellite dishes, AC units, yard basketball hoops, garden tables, rain barrels, gas bottles (add_objects.py; models in pipeline/objects/) ----------
// OBJECTS is pipeline/objects/objects.json: key -> {kind, s:[w,h,d] m, far (draw distance m), ...}. Models are unit boxes like props2's
// (x, z centred, y 0..1, front +z). Places are worked out once per world after props2 (so its sites, the yards' driveways and the
// collision grids are all known) and never move. Each model is ONE InstancedMesh for the whole town (8 draw calls); every few metres
// the camera moves, the instances within `far` of it are copied to the front of the buffer and the rest are not drawn.
// Wall things (dishes, AC units up the wall) have no collision; things on the ground are solid like props2's (p2Solid: jump top = height).
const OBJ={kinds:{},drawn:new WeakSet(),sites:[],meshes:[],w:null,cx:1e9,cz:1e9,mat:{}};
for(const k in OBJECTS){const r=OBJECTS[k];r.key=k;(OBJ.kinds[r.kind]||(OBJ.kinds[r.kind]=[])).push(r);}
// a building part counts only if addBuilding drew it: landmark and kit steps skip theirs and stand a model in its place
{const ab=addBuilding;addBuilding=function(B,p,s){const n=B.pos.length,v=ab(B,p,s);if(s&&B.pos.length>n)OBJ.drawn.add(s);return v;};}
// dishes look at the geostationary arc: due south (+z), 27 degrees up
const OBJ_EL=27*Math.PI/180,OBJ_AIM=25*Math.PI/180,objWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const objV=(kind,x,z)=>{const V=OBJ.kinds[kind];return V[Math.floor(hash(x*.53+z*.19)*V.length)];};
function objEdges(p){
  const q=polyArea(p)>0?p.slice().reverse():p,n=q.length,E=[];
  for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L>.5)E.push({a,b,L,ux:dx/L,uz:dz/L,nx:-dz/L,nz:dx/L});}
  return E;
}
// a wall point of building b that is a real outside wall: just inside is b, just outside is open
const objOut=(b,x,z,nx,nz)=>world.inBuilding(x-nx*.3,z-nz*.3)===b&&world.inBuilding(x-nx*.1,z-nz*.1)===b&&!world.inBuilding(x+nx*.8,z+nz*.8);
// grid of things already standing (props2 places, this step's places, driveways and vegetable beds) for the clearance test
const objGrid=new Map(),objAdd=(x,z,o)=>{const k=Math.floor(x/8)+','+Math.floor(z/8);(objGrid.get(k)||objGrid.set(k,[]).get(k)).push(o);};
function objNear(x,z,r,f){const i0=Math.floor((x-r)/8),i1=Math.floor((x+r)/8),j0=Math.floor((z-r)/8),j1=Math.floor((z+r)/8);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){for(const o of objGrid.get(i+','+j)||[])if(f(o))return true;}return false;}
const objSegD=(x,z,a,b,c,d)=>{const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a-dx*t,z-b-dz*t);};
// free ground for a w x d footprint at x,z facing h: no corner in a building, off carriageway, pavement and paths, clear of walls,
// fences, props, trees, props2 places, driveways, beds and this step's places. host: the wall a thing stands against is not in its way.
function objClear(x,z,h,w,d,host,drive=true){
  const c=Math.cos(h),s=Math.sin(h),r=Math.hypot(w,d)/2,pts=[[0,0]];
  for(const a of[-1,1])for(const b of[-1,1])pts.push([a*(w/2-.02),b*(d/2-.02)]);
  for(const[a,b]of pts){const px=x+a*c+b*s,pz=z-a*s+b*c;
    if(world.inBuilding(px,pz)||objLot(px,pz)||p2Road(px,pz).d<2.4||p2Road(px,pz,true).d<.3||(typeof water3At==='function'&&water3At(px,pz)))return false;}
  // into the footprint's frame: inside the box grown by m
  const inn=(px,pz,m)=>{const dx=px-x,dz=pz-z;return Math.abs(dx*c-dz*s)<w/2+m&&Math.abs(dx*s+dz*c)<d/2+m;};
  const hostSeg=q=>host&&objSegD(q[0],q[1],...host)<.3&&objSegD(q[2],q[3],...host)<.3;
  const i0=Math.floor((x-r-1)/8),i1=Math.floor((x+r+1)/8),j0=Math.floor((z-r-1)/8),j1=Math.floor((z+r+1)/8);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=i+','+j;
    for(const q of walls.get(k)||[]){if(hostSeg(q))continue;const L=Math.hypot(q[2]-q[0],q[3]-q[1]),n=Math.max(1,Math.ceil(L/.2));
      for(let t=0;t<=n;t++)if(inn(q[0]+(q[2]-q[0])*t/n,q[1]+(q[3]-q[1])*t/n,.12))return false;}
    for(const p of props.get(k)||[])if(Math.hypot(p.x-x,p.z-z)<r+p.r+.1&&(inn(p.x,p.z,p.r+.1)))return false;}
  return!objNear(x,z,r+8,o=>o.seg?drive&&objSegD(x,z,...o.seg)<o.rad+r:o.y===undefined&&Math.hypot(o.x-x,o.z-z)<o.rad+r+.15&&inn(o.x,o.z,o.rad+.15));
}
// parking lots (the mapped ones and the square's): nothing stands where cars park
function objLot(x,z){
  if(!OBJ.lots){OBJ.lots=world.lots||[];OBJ.lotP=world.lotPoly||[];}
  for(const L of OBJ.lots){const dx=x-L.cx,dz=z-L.cz;if(Math.abs(dx*L.ux+dz*L.uz)<L.L/2+1&&Math.abs(dx*L.vx+dz*L.vz)<L.W/2+1)return true;}
  return OBJ.lotP.length>2&&pip(x,z,OBJ.lotP);
}
// tall trees by crown, for the hoop's board
function objCrown(x,z){
  if(!OBJ.trees){OBJ.trees=new Map();for(const t of world.treeData||[]){const k=Math.floor(t[0]/16)+','+Math.floor(t[1]/16);(OBJ.trees.get(k)||OBJ.trees.set(k,[]).get(k)).push(t);}}
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const t of OBJ.trees.get((Math.floor(x/16)+i)+','+(Math.floor(z/16)+j))||[])if(t[2]>3&&Math.hypot(t[0]-x,t[1]-z)<Math.min(t[3],8)+.8)return true;
  return false;
}
// house yards as the town code lays them out: the first gate of each house, the way in (u), how far the driveway runs, the bed behind
function objYards(){
  const Y=new Map(),near=(x,z,only)=>{let best=null;for(const s of world.roadSegs(x,z)){if(s[4].cls>2||(only&&s[4]!==only))continue;
    const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1),px=s[0]+dx*t,pz=s[1]+dz*t,d=Math.hypot(x-px,z-pz);
    if(!best||d<best[0])best=[d,px,pz,s[4]];}return best;};
  const yard=(b,gx,gz,ns)=>{if(!ns||Y.has(b)||b.look)return;const ux=(gx-ns[1])/(ns[0]||1),uz=(gz-ns[2])/(ns[0]||1);
    let run=0;while(run<14&&!world.inBuilding(gx+ux*(run+1.2),gz+uz*(run+1.2)))run+=.5;
    const y={b,gx,gz,ux,uz,run,hs:hash(b.mnx*.37+b.mnz*1.3)};Y.set(b,y);
    // the driveway (or path) and, behind the house, where the town code may lay a vegetable bed: kept clear
    if(run>=1)for(let t=0;t<run;t+=4){const e=Math.min(run,t+4);objAdd(gx+ux*t,gz+uz*t,{seg:[gx+ux*t,gz+uz*t,gx+ux*e,gz+uz*e],rad:1.9});}
    if(hash(y.hs*3.7)<=.5){let back=0;for(const q of b.pts)back=Math.max(back,(q[0]-gx)*ux+(q[1]-gz)*uz);
      const gl=6+hash(y.hs*2.1)*6,gw=4+hash(y.hs*4.3)*4,m=back+2.5+gl/2,cx=gx+ux*m,cz=gz+uz*m;
      objAdd(cx,cz,{seg:[cx-ux*gl/2,cz-uz*gl/2,cx+ux*gl/2,cz+uz*gl/2],rad:gw/2+.6});}};
  for(const[gx,gz,b,r]of world.gaps||[])yard(b,gx,gz,near(gx,gz,r));
  for(const b of world.buildings){if(b.kind!=='house'||Y.has(b))continue;let x=0,z=0;for(const q of b.pts){x+=q[0]/b.pts.length;z+=q[1]/b.pts.length;}
    const ns=near(x,z);if(!ns||ns[0]>28)continue;const ux=(x-ns[1])/ns[0],uz=(z-ns[2])/ns[0],o=ns[3].w/2+1.6;yard(b,ns[1]+ux*o,ns[2]+uz*o,[o,ns[1],ns[2],ns[3]]);}
  return Y;
}
// one place: m is the instance matrix; ground places get a collider and go in the grid
const OBJ_M=new THREE.Matrix4(),OBJ_Q=new THREE.Quaternion(),OBJ_V=new THREE.Vector3(),OBJ_S=new THREE.Vector3();
function objPut(r,x,y,z,q,o){
  OBJ_M.compose(OBJ_V.set(x,y,z),q,OBJ_S.set(...r.s));
  const st={r,x,y,z,h:o.h,s:r.s,m:Float32Array.from(OBJ_M.elements),...o};OBJ.sites.push(st);objAdd(x,z,{x,z,rad:o.rad||Math.max(r.s[0],r.s[2])/2});return st;
}
const objYaw=h=>new THREE.Quaternion().setFromAxisAngle(Y_AXIS,h);
// a thing on the ground with its back to a wall (edge e of building b) at t metres along it; false if there is no room
function objOnWall(kind,b,e,t,gap,h){
  const r=objV(kind,e.a[0]+e.ux*t,e.a[1]+e.uz*t),o=gap+r.s[2]/2,x=e.a[0]+e.ux*t+e.nx*o,z=e.a[1]+e.uz*t+e.nz*o,hw=Math.atan2(e.nx,e.nz);h=h==null?hw:h;
  if(!objOut(b,e.a[0]+e.ux*t,e.a[1]+e.uz*t,e.nx,e.nz)||!objClear(x,z,hw,r.s[0],r.s[2],[e.a[0],e.a[1],e.b[0],e.b[1]]))return false;
  objPut(r,x,GY(x,z),z,objYaw(h),{h,solid:true,b});return true;
}
// satellite dish: its arm's wall end on wall point (x,y,z) with outward normal (nx,nz). The dish swings up to 35 degrees off the
// wall's normal to look south; a wall that cannot get within OBJ_AIM of south gets none.
function objDish(b,x,y,z,nx,nz,j){
  const V=OBJ.kinds.dish;if(!V)return false;const r=V[0],a=Math.atan2(r.aim[0],r.aim[2]),nh=Math.atan2(nx,nz);
  let d=objWrap(-a+(j-.5)*.25-nh);d=clamp(d,-.61,.61);const yaw=nh+d;if(Math.abs(objWrap(yaw+a))>OBJ_AIM)return false;
  if(objNear(x,z,2,o=>o.dish&&Math.hypot(o.x-x,o.z-z)<1.3&&Math.abs(o.y-y)<1.3))return false;
  const q=objYaw(yaw).multiply(OBJ.tilt),[w,hh,dd]=r.s,p=new THREE.Vector3(r.sup[0]*w,r.sup[1]*hh,-.5*dd).applyQuaternion(q);
  const ox=x+nx*.02-p.x,oy=y-p.y,oz=z+nz*.02-p.z;
  // the dish clear of the wall it hangs on (and of any other building)
  if(y-GY(x,z)<2.3)return false;
  for(const f of[0,.5]){const c=new THREE.Vector3(0,hh/2,f*dd).applyQuaternion(q);if(world.inBuilding(ox+c.x,oz+c.z))return false;}
  objPut(r,ox,oy,oz,q,{h:yaw,wall:true,b});objAdd(ox,oz,{x:ox,y,z:oz,rad:0,dish:true});return true;
}
// AC unit fixed flat to a wall at height y (ground units stand on the ground and are solid)
function objAC(b,e,t,y,ground){
  const x0=e.a[0]+e.ux*t,z0=e.a[1]+e.uz*t,r=objV('ac',x0,z0),o=r.s[2]/2+(ground?.06:.03),x=x0+e.nx*o,z=z0+e.nz*o,h=Math.atan2(e.nx,e.nz);
  if(!objOut(b,x0,z0,e.nx,e.nz))return false;
  if(ground){if(!objClear(x,z,h,r.s[0],r.s[2],[e.a[0],e.a[1],e.b[0],e.b[1]]))return false;y=GY(x,z);}
  else if([[-1,-1],[1,-1],[1,1],[-1,1],[0,0]].some(([a,c])=>world.inBuilding(x+a*(r.s[0]/2-.02)*Math.cos(h)+c*(r.s[2]/2-.02)*Math.sin(h),z-a*(r.s[0]/2-.02)*Math.sin(h)+c*(r.s[2]/2-.02)*Math.cos(h)))||OBJ.balc.some(q=>Math.hypot(q.x-x0,q.z-z0)<q.w/2+.7&&Math.abs(q.y-y)<1.7)||objNear(x,z,2,o=>o.wallAC&&Math.hypot(o.x-x,o.z-z)<1.2&&Math.abs(o.y-y)<1))return false;
  objPut(r,x,y,z,objYaw(h),{h,solid:ground,wall:!ground,b});if(!ground)objAdd(x,z,{x,y,z,rad:0,wallAC:true});return true;
}
function objPlace(){
  const Y=objYards(),rec=new Map(FX.recs.map(q=>[q.pts,q])),parts=b=>{const R=rec.get(b.pts);return R?R.specs.filter(([p,s])=>OBJ.drawn.has(s)&&!s.tops&&!s.skel&&!s.roofOnly&&s.h>2):[];};
  for(const q of P2.sites)objAdd(q.x,q.z,{x:q.x,z:q.z,rad:Math.min(q.s[0],q.s[2])/2});
  // dish tilt: about the horizontal axis across its aim, so the aim drops (or rises) to OBJ_EL
  {const r=(OBJ.kinds.dish||[])[0];if(r){const v=new THREE.Vector3(...r.aim).normalize(),a=Math.atan2(v.x,v.z),ax=new THREE.Vector3(Math.cos(a),0,-Math.sin(a)),th=Math.asin(v.y)-OBJ_EL;
    OBJ.tilt=new THREE.Quaternion().setFromAxisAngle(ax,th);if(Math.abs(v.clone().applyQuaternion(OBJ.tilt).y-Math.sin(OBJ_EL))>.01)OBJ.tilt.setFromAxisAngle(ax,-th);}}
  // balconies from the facades step's instances: wall-face origin, +z outward, slab top at y, width = x scale
  OBJ.balc=[];worldGroup.traverse(m=>{if(m.name!=='fx_balc')return;for(let i=0;i<m.count;i++){m.getMatrixAt(i,OBJ_M);const e=OBJ_M.elements,w=Math.hypot(e[0],e[1],e[2]),l=Math.hypot(e[8],e[10]);
    const nx=e[8]/l,nz=e[10]/l;OBJ.balc.push({x:e[12],y:e[13],z:e[14],nx,nz,ux:e[0]/w,uz:e[2]/w,w,b:world.inBuilding(e[12]-nx*.4,e[14]-nz*.4)});}});
  const H=(b,k)=>hash(b.mnx*k+b.mnz*(1.7-k));
  for(const b of world.buildings){if(b.look)continue;const K=b.kind,P=parts(b);if(!P.length)continue;
    const flats=K==='apartments',house=K==='house',y=house&&Y.get(b);
    // dishes: blocks of flats 1-3 (hung on balcony fronts when it has them, else on the wall between floors), one house in ten under the eaves
    if(flats||(house&&H(b,.71)<.1)){let n=flats?1+Math.floor(H(b,.29)*3):1;
      if(flats)for(const q of OBJ.balc){if(n<=0)break;if(q.b!==b||H(b,q.y*.1+q.x*.01)<.4)continue;const s=hash(q.x*.7+q.y)<.5?-1:1,o=q.w/2-.45;
        if(objDish(b,q.x+q.nx*1.2+q.ux*o*s,q.y+.55,q.z+q.nz*1.2+q.uz*o*s,q.nx,q.nz,hash(q.z+q.y))){n--;OBJ.sites[OBJ.sites.length-1].balc=true;}}
      for(const[p,s]of P){if(n<=0)break;const eave=s.y0+s.h,yb=s.yb??s.y0,fl=Math.max(1,Math.round((eave-yb)/3)),fh=(eave-yb)/fl;
        for(const e of objEdges(p)){if(n<=0)break;if(e.L<2.5)continue;const t=e.L*(.2+.6*hash(e.a[0]*.3+e.a[1])),x=e.a[0]+e.ux*t,z=e.a[1]+e.uz*t;
          if(!objOut(b,x,z,e.nx,e.nz))continue;const k=flats?1+Math.floor(hash(x+z)*(fl-1||1)):0;
          if(objDish(b,x,flats&&fl>1?yb+k*fh+1.8:eave-.55,z,e.nx,e.nz,hash(x*.1+z)))n--;}}}
    // AC units: shops, offices and public buildings one or two, one block of flats in three, a few industrial buildings;
    // half on the ground against a side or back wall, the rest on the first or second floor
    if(K==='commercial'||K==='civic'||(flats&&H(b,.43)<.35)||(K==='industrial'&&H(b,.61)<.12)){let n=K==='commercial'||K==='civic'?1+(H(b,.17)<.5):1;
      for(const[p,s]of P){const eave=s.y0+s.h,yb=s.yb??s.y0,fl=Math.max(1,Math.round((eave-yb)/3)),fh=(eave-yb)/fl;
        const E=objEdges(p).filter(e=>e.L>=3).map(e=>({e,rd:p2Road(e.a[0]+e.ux*e.L/2+e.nx*3,e.a[1]+e.uz*e.L/2+e.nz*3).d})).sort((a,c)=>c.rd-a.rd);
        for(const{e}of E){if(n<=0)break;const j=hash(e.a[0]*.21+e.a[1]*.9),t=e.L*(.15+.7*j),up=fl>1&&j<.5,k=1+Math.floor(hash(e.L)*Math.min(2,fl-1));
          if(objAC(b,e,t,up?yb+k*fh+.1:0,!up)||(up&&objAC(b,e,t,0,true)))n--;}}}
    if(!house&&K!=='shed')continue;
    const u=y?[y.ux,y.uz]:[0,0],out=e=>e.nx*u[0]+e.nz*u[1];
    // rain barrel under a corner of one house in eight (back corners first) and one shed in twelve
    if(H(b,.37)<(house?.125:.083)){const E=objEdges(b.pts).sort((a,c)=>out(c)-out(a));
      for(const e of E){const t=Math.max(.3,e.L-.45);if(e.L>1.5&&objOnWall('rainbarrel',b,e,t,.04,hash(e.a[0]+e.a[1])*TAU))break;}}
    if(!house)continue;
    // gas bottles against a side or back wall of one house in fifteen
    if(H(b,.83)<.067)for(const e of objEdges(b.pts).filter(e=>e.L>=3&&out(e)>-.3)){if(objOnWall('gasbottle',b,e,e.L*(.25+.5*hash(e.a[1])),.03))break;}
    // garden table beside or behind one house in ten, two metres or so out from the wall, long side along it
    if(H(b,.11)<.1)for(const e of objEdges(b.pts).filter(e=>e.L>=3.5&&out(e)>-.3)){const j=hash(e.a[0]*.13+e.a[1]*.71);
      if(objOnWall('gtable',b,e,e.L*(.3+.4*j),1.2+.8*j,Math.atan2(e.nx,e.nz)+(j-.5)*.3))break;}
    // basketball hoop beside one driveway in fifteen, near the house end, the board out over the driveway
    if(y&&(y.run>=9||y.run>=5&&!(y.run>6&&hash(y.hs*9.1)<.4))&&H(b,.57)<.067&&OBJ.kinds.hoop){const r=OBJ.kinds.hoop[0],vx=-y.uz,vz=y.ux,[w,,d]=r.s;
      for(const sd of hash(y.hs*7.7)<.5?[1,-1]:[-1,1]){const px=y.gx+y.ux*(y.run-1.6)+vx*sd*1.9,pz=y.gz+y.uz*(y.run-1.6)+vz*sd*1.9,h=Math.atan2(-vx*sd,-vz*sd),pl=r.post[1]*d;
        const ox=px-Math.sin(h)*pl,oz=pz-Math.cos(h)*pl,c=Math.cos(h),s=Math.sin(h);if(objCrown(ox,oz))continue;
        if([[-1,-1],[1,-1],[1,1],[-1,1]].some(([a,q])=>world.inBuilding(ox+a*w/2*c+q*d/2*s,oz-a*w/2*s+q*d/2*c))||!objClear(px,pz,h,.5,.5,null,false))continue;
        objPut(r,ox,GY(px,pz),oz,objYaw(h),{h,solid:true,post:[px,pz],rad:.3,b});break;}}
  }
}
// colliders for the ground places (made again on every buildExtra, which starts the grids afresh)
function objSolid(){
  for(const q of OBJ.sites){if(!q.solid)continue;
    if(q.post){const o={x:q.post[0],z:q.post[1],r:.09,h:q.r.s[1]};addProp(o);q.col=[o];continue;}
    p2Solid(q);}
}
const objMat=r=>{if(OBJ.mat[r.key])return OBJ.mat[r.key];const m=OBJ.mat[r.key]=new THREE.MeshLambertMaterial();m.userData.keep=true;
  // the gas bottles are dark steel in the model; Lithuanian propane bottles are painted red: keep the shading, take the colour
  if(r.red)m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=vec3(.42,.07,.06)*(.6+1.8*l);}');};
  // dishes: most are light grey or off-white, about one in seven keeps the rusty texture. Per instance (instanceColor): r brightness,
  // g warmth, b 1 = rusty. The grey ones keep the texture's light and dark (grime), not its colour
  if(r.kind==='dish')m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)\nif(vColor.b<.5){float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)),g=vColor.r*(.5+1.05*l);diffuseColor.rgb=g*vec3(1.+.05*vColor.g,1.+.03*vColor.g,1.-.04*vColor.g);}\n#endif');};
  return m;};
function objMeshes(){
  for(const k in OBJECTS){const r=OBJECTS[k],list=OBJ.sites.filter(q=>q.r===r);if(!list.length)continue;
    const g=new THREE.BufferGeometry();g.userData.keep=true;
    const mesh=new THREE.InstancedMesh(g,objMat(r),list.length);mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.visible=false;
    mesh.userData.objects=k;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if(r.kind==='dish'){mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(list.length*3),3);mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      for(const q of list){const j=hash(q.x*.31+q.z*.67);q.c=j<.15?[1,1,1]:[.8+.16*hash(q.x*.17+q.z*.23),hash(q.z*.41+q.x*.07),0];}}worldGroup.add(mesh);OBJ.meshes.push({r,mesh,list});
    ASSETS.load('objects_'+k).then(G=>{const o=G.scene.getObjectByProperty('isMesh',true),m=objMat(r),t=o.material.map;
      t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;m.map=t;m.alphaTest=o.material.alphaTest;m.side=o.material.side;m.needsUpdate=true;
      o.geometry.userData.keep=true;mesh.geometry=o.geometry;mesh.visible=true;OBJ.cx=1e9;});}
}
// the near instances to the front of each buffer; the draw distance shrinks with props2/perf2's small-thing cull level
function objCull(force){
  const c=camera.position;if(!force&&Math.hypot(c.x-OBJ.cx,c.z-OBJ.cz)<4)return;OBJ.cx=c.x;OBJ.cz=c.z;
  const k=typeof PERF==='undefined'?1:4/PERF.px,sh=typeof PERF==='undefined'||PERF.level<3;
  for(const e of OBJ.meshes){const R2=(e.r.far*k)**2,a=e.mesh.instanceMatrix.array;let n=0;
    const ic=e.mesh.instanceColor;
    for(const q of e.list){const dx=q.x-c.x,dz=q.z-c.z;if(dx*dx+dz*dz<R2){if(ic)ic.array.set(q.c,3*n);a.set(q.m,16*n++);}}
    if(ic){ic.clearUpdateRanges();ic.addUpdateRange(0,3*n);ic.needsUpdate=true;}
    e.mesh.count=n;e.mesh.castShadow=sh;e.mesh.instanceMatrix.clearUpdateRanges();e.mesh.instanceMatrix.addUpdateRange(0,16*n);e.mesh.instanceMatrix.needsUpdate=true;}
}
{const be=buildExtra;buildExtra=function(){be();
  if(OBJ.w!==world){OBJ.w=world;OBJ.sites=[];OBJ.lots=OBJ.trees=null;objGrid.clear();for(const e of OBJ.meshes)worldGroup.remove(e.mesh);OBJ.meshes=[];objPlace();objMeshes();OBJ.cx=1e9;}
  objSolid();JUMP.w=null;};}
(function objLoop(){requestAnimationFrame(objLoop);if(OBJ.meshes.length&&OBJ.w===world)objCull();})();
