// tyre bottoms of every car against the drawn ground under them (needs qa/page.js loaded first); driven by wheels.mjs
// window.WH.measure(states) -> rows: one per car, four wheels each: tyre bottom y (lowest drawn wheel vertex), the drawn
// surface there (QA height map 'sup' with cars, people and animals hidden; 'rd' = the road/lot mesh alone), GY, and the
// height the car code aims for (GY + the surface layer cars read, world.surf without the steps layer)
window.WH=(()=>{
const T=THREE,_m=new T.Matrix4(),_v=new T.Vector3();
const surfCar=world.surf.stpBase||world.surf;
const lowest=(geo,M)=>{const P=geo.attributes.position.array;let b=null;
  for(let i=0;i<P.length;i+=3){_v.set(P[i],P[i+1],P[i+2]).applyMatrix4(M);if(!b||_v.y<b[1])b=[_v.x,_v.y,_v.z];}return b;};
// the lot (parked) geometry of a model: per wheel (sx, axle) the lowest vertex near that wheel, in the car's frame
const lotW=new Map();
function lotWheels(geo,F){if(lotW.has(geo))return lotW.get(geo);const P=geo.attributes.position.array,out=[];
  for(const z of F.axles)for(const sx of[-1,1]){let b=null;
    for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],zz=P[i+2];if(Math.abs(x-sx*F.track)>.25||Math.abs(zz-z)>F.r+.05||y>F.r)continue;if(!b||y<b[1])b=[x,y,zz];}
    out.push(b);}
  lotW.set(geo,out);return out;}
function inLot(x,z){for(const R of world.lots||[]){const s=(x-R.cx)*R.ux+(z-R.cz)*R.uz,t=(x-R.cx)*R.vx+(z-R.cz)*R.vz;if(Math.abs(s)<=R.L/2&&Math.abs(t)<=R.W/2)return true;}return false;}
function placeOf(x,z){
  if(inLot(x,z))return'lot';
  let best=null;for(const s of world.roadSegs(x,z)){const dx=s[2]-s[0],dz=s[3]-s[1],L2=dx*dx+dz*dz||1,t=clamp(((x-s[0])*dx+(z-s[1])*dz)/L2,0,1),d=Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)-s[4].w/2;
    if(!best||d<best.d)best={d,cls:s[4].cls,br:s[4].t&&(s[4].t.bridge||s[4].t.tunnel)?1:0};}
  if(best&&best.d<.2)return(best.br?'bridge':'road')+best.cls;
  if(best&&best.d<2.2)return'kerbside';
  return'off-road';}
const slope=(x,z)=>Math.hypot(GY(x+1,z)-GY(x-1,z),GY(x,z+1)-GY(x,z-1))/2;
// GY here minus the mean of GY 4 m around (positive = a crest, negative = a dip)
const bend=(x,z)=>GY(x,z)-(GY(x+4,z)+GY(x-4,z)+GY(x,z+4)+GY(x,z-4))/4;
function hideCars(){const R=[],set=o=>{R.push([o,o.visible]);o.visible=false;};
  for(const c of world.cars)if(c.g)set(c.g);if(typeof bus!=='undefined'&&bus&&bus.mesh)set(bus.mesh);
  worldGroup.traverse(o=>{if(!o.isMesh||!o.visible)return;const m=o.material,k=m&&!Array.isArray(m)&&m.customProgramCacheKey&&m.customProgramCacheKey();
    if(o.isSkinnedMesh||typeof k==='string'&&k.startsWith('cars4'))set(o);});
  scene.traverse(o=>{if(o.isSkinnedMesh&&o.visible)set(o);});
  return()=>{for(let i=R.length-1;i>=0;i--)R[i][0].visible=R[i][1];};}
function cars(states){const rows=[];
  if(states.includes('parked'))PARKED.cars.forEach((c,i)=>{const G=LOT_GEOS[c.k],F=G&&CARS4.models[G.cars4];if(!F)return;
    const near=Math.hypot(c.x-camera.position.x,c.z-camera.position.z)<40&&F.hi,q=c.q||new T.Quaternion().setFromAxisAngle(Y_AXIS,c.h);
    const W=lotWheels(near?F.hi.lot:G.paint,F).map(b=>b&&_v.set(b[0],b[1],b[2]).applyQuaternion(q).add(new T.Vector3(c.x,c.y,c.z)).toArray());
    rows.push({state:'parked',id:'p'+i,model:F.key,x:c.x,z:c.z,h:c.h,wheels:W});});
  for(const c of world.cars){const F=c.g&&c.g.userData.car2;if(!F||!F.cars4)continue;
    const st=c===player.car?'player':c.cop?'cop':c.ai?'traffic':'left';if(!states.includes(st)&&!states.includes('moving'))continue;
    c.g.updateMatrixWorld(true);
    const W=c.g.userData.wheels.map(w=>{_m.copy(w.matrix);_m.elements[13]+=F.r-WHEEL_R;_m.premultiply(c.g.matrixWorld);return lowest(F.wheel,_m);});
    rows.push({state:st,id:'c'+world.cars.indexOf(c),model:F.key,x:c.x,z:c.z,h:c.h,speed:c.speed,ride:!!c.ride,wheels:W});}
  if(states.includes('bus')&&typeof bus!=='undefined'&&bus&&bus.mesh&&bus.mesh.userData.wheels){bus.mesh.updateMatrixWorld(true);
    rows.push({state:'bus',id:'bus',model:CARS4.bus&&CARS4.bus.key,x:bus.mesh.position.x,z:bus.mesh.position.z,wheels:bus.mesh.userData.wheels.map(w=>lowest(w.geometry,w.matrixWorld))});}
  return rows;}
function measure(states=['parked','moving','bus']){
  const rows=cars(states),pts=[];
  for(const r of rows)for(const w of r.wheels)if(w)for(const[dx,dz]of[[0,0],[.08,0],[-.08,0],[0,.08],[0,-.08]])pts.push([w[0]+dx,w[2]+dz]);
  // the player's car is read by a ray down at each tyre: within a 25 cm pixel of a surface edge the map can give the far side (a kerb
  // spot, 2026-12-05: an apron's edge 4 cm from the tyre read as the grass 4.5 cm below it)
  const ex=new Map(),rc=new T.Raycaster();
  const undo=hideCars();let sup,rd;try{sup=QA.req('sup',pts);rd=QA.req('rd',pts);QA.sample([sup,rd]);
    const S=[];if(rows.some(r=>r.state==='player'))worldGroup.traverseVisible(o=>{if(o.isMesh&&QA.sel.sup(o))S.push(o);});
    for(const r of rows)if(r.state==='player')for(const w of r.wheels)if(w){rc.set(_v.set(w[0],w[1]+1,w[2]),new T.Vector3(0,-1,0));const h=rc.intersectObjects(S,false)[0];ex.set(w,h?h.point.y:NaN);}
  }finally{undo();}
  const med=(a,o)=>{const v=[...a.slice(o,o+5)].filter(x=>!isNaN(x)).sort((p,q)=>p-q);return v.length?v[v.length>>1]:NaN;};
  let o=0;const r3=v=>isNaN(v)?null:Math.round(v*1000)/1000;
  for(const r of rows){r.place=placeOf(r.x,r.z);r.slope=r3(slope(r.x,r.z));r.bend=r3(bend(r.x,r.z));r.lot=inLot(r.x,r.z);
    r.W=r.wheels.map(w=>{if(!w)return null;const g=ex.has(w)?ex.get(w):med(sup.out,o),d=med(rd.out,o);o+=5;const gy=GY(w[0],w[2]),aim=gy+surfCar(w[0],w[2]);
      return{x:r3(w[0]),z:r3(w[2]),tyre:r3(w[1]),drawn:r3(g),rd:r3(d),GY:r3(gy),aim:r3(aim),d:r3(w[1]-g),place:placeOf(w[0],w[2])};});
    delete r.wheels;}
  return rows;}
// drawn tyre of one moving car straight from its wheel InstancedMesh (what the GPU got last frame), to check measure()'s replica
function fromInst(c){const F=c.g.userData.car2,I=F.inst,out=[];const p=c.g.position;
  for(const J of[I,F.instHi].filter(Boolean))for(let i=0;i<J.count;i++){J.getMatrixAt(i,_m);const e=_m.elements;if(Math.hypot(e[12]-p.x,e[14]-p.z)<3.5)out.push(lowest(J.geometry,_m)[1]);}
  return out.sort((a,b)=>a-b);}
return{measure,fromInst,placeOf,lotWheels,hideCars};
})();
