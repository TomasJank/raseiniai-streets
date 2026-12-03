// ---------- parked2: parked cars through InstancedMesh2 (per-instance frustum culling, distance LOD) ----------
// addParkedCars still fills PARKED.cars (collision, parkedNear); its own meshes are swapped for these. Per fleet model one
// paint and one trim mesh (full body < 120 m), one shared silhouette mesh past 120 m (3D distance), nothing past 400 m on the ground plane (perfTick's car cull).
// Without the library (offline, blocked CDN) the cars2 path stays as it was.
let PARKED2=[],IM2=null;
import('@three.ez/instanced-mesh').then(m=>{IM2=m.InstancedMesh2;if(PARKED.cars.length&&CARS2.on)parked2Build();},e=>console.warn('parked2: library not loaded, keeping instanced path',e));
function parked2Build(){
  clearInterval(PARKED.t);for(const m of PARKED.meshes)worldGroup.remove(m);
  const cp=camera.position,mk=(geo,mat,list,lo,hi,tint)=>{
    const X=Float32Array.from(list,c=>c.x),Y=Float32Array.from(list,c=>c.y),Z=Float32Array.from(list,c=>c.z),m=new IM2(geo.clone(),mat,{capacity:list.length,renderer});
    m.addInstances(list.length,(o,i)=>{const c=list[i];o.position.set(c.x,c.y,c.z);o.quaternion.copy(c.q);if(tint)o.color=c.c;});
    m.computeBVH();
    m.onFrustumEnter=i=>{const h=(X[i]-cp.x)**2+(Z[i]-cp.z)**2,d=h+(Y[i]-cp.y)**2;return h<160000&&d>=lo&&d<hi;};
    m.castShadow=tint&&!PHONE;m.frustumCulled=false;worldGroup.add(m);return m;};
  const out=[];
  LOT_GEOS.forEach((G,k)=>{const l=PARKED.cars.filter(c=>c.k===k);if(!l.length)return;
    out.push(mk(G.paint,new THREE.MeshPhongMaterial({color:0xffffff,specular:0x383838,shininess:60,vertexColors:true}),l,0,14400,true),mk(G.trim,trimM.clone(),l,0,14400,false));});
  out.push(mk(parkedFar,new THREE.MeshLambertMaterial({vertexColors:true}),PARKED.cars,14400,1e12,true));
  PARKED.meshes=PARKED2=out;
}
function addParkedCars(list){
  const old=PARKED2;addParkedCars1(list);
  for(const m of old)m.dispose();
  if(IM2&&CARS2.on)parked2Build();
}
// the library culled each of the ~50 meshes in every pass (BVH, frustum, then the band), 1.6 ms of JS a frame at CPU x6 for
// 1-20 draw calls. The bands are distance only: each mesh's list of cars in its band is redone when the camera has moved 2 m,
// and only those are tested against the view at the start of each render of the scene (its camera), 8 m wider than the view so
// a car just off screen still casts its shadow into it; the shadow pass draws what the view does
{let lx=1e9,ly=0,lz=0,was=null,B=[];const F=new THREE.Frustum(),M=new THREE.Matrix4(),S=new THREE.Sphere(new THREE.Vector3(),11),b0=scene.onBeforeRender;
  scene.onBeforeRender=function(r,s,cam){b0.apply(this,arguments);const cp=camera.position;
    if(PARKED2!==was||(cp.x-lx)**2+(cp.y-ly)**2+(cp.z-lz)**2>4){was=PARKED2;lx=cp.x;ly=cp.y;lz=cp.z;
      B=PARKED2.map(m=>{if(m.perObjectFrustumCulled)m.perObjectFrustumCulled=false;const f=m.onFrustumEnter||(()=>true),l=[];
        for(let i=0;i<m._instancesArrayCount;i++)if(f(i))l.push(i);else if(m.getVisibilityAt(i))m.setVisibilityAt(i,false);return l;});}
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    PARKED2.forEach((m,k)=>{const e=m.matricesTexture._data;let any=false;
      for(const i of B[k]){S.center.set(e[i*16+12],e[i*16+13],e[i*16+14]);const v=F.intersectsSphere(S);if(m.getVisibilityAt(i)!==v)m.setVisibilityAt(i,v);any=any||v;}
      // a hidden mesh drops its stale draw list, and lists again when shown; only a mesh this hid is shown again, so what others
      // hide (a pass, a test drawing one thing alone) stays hidden
      if(!any){if(m.visible){m.visible=false;m.count=0;m.p2off=true;}}else if(m.p2off){m.visible=true;m.p2off=false;m._indexArrayNeedsUpdate=true;}});};}
