// ---------- gvhouse: Gvidas's house, Jurbarko g. 26 (c1853), facing Žvyryno g., as a Blender model (add_gvhouse.py; model: research/assets/houses/zvyryno2/) ----------
// Model frame: x along the street front from footprint corner 5 (left, seen from the road) towards corner 4, glTF -z into the
// building, y up from spec.y0. The code-built house is not drawn; the footprint keeps the collision walls (except across the
// doorway), inBuilding and the minimap. The model brings the fence and gate, the street hedge (the street file's hedge on that line
// is dropped), thujas, bollard, boulder and white side fence; the car park is drawn here, off the car-park loop road.
// GVHOUSE.door for the story steps: the door leaf node (hinged at its bottom hinge corner), a ground point just outside the doorway,
// the unit vector out of the house, the rotation.y to add to swing it open inward, the gate in the fence in front of it and where
// a car waits in front of the gate. The doorway, its vestibule and the open gate are walkable.
const GVHOUSE={door:null};
const GVH={id:'c1853',asset:'gvhouse',at:[54.33,572.54],h:9.2,doorway:[10.9,12,2.9,5.4],
  // no generated trees or yard props here [x0,x1,y0,y1]
  plot:[[-1.4,32,-16.5,-1.4],[-1.4,31,-1.6,3.7]],
  // tall broadleaves to the left of the main block [x,y,height]
  trees:[[-4.6,3.5,17],[-5.2,9.5,16],[-4.6,15,17.5]],
  // car park: fence to hedge, in front of the wing up to its fence (frame quads; cells on the loop road are left to the road)
  park:[[[-1.2,-12.09],[20,-13.99],[20,-1.75],[-1.2,-1.75]],[[20,-13.99],[30.6,-14.94],[30.6,2.05],[20,2.05]]],
  // no grass blades: house, car park and hedge, thujas, white fence (frame quads)
  bare:[[[-.8,-1.9],[30.4,-1.9],[30.4,18.4],[-.8,18.4]],[[20.1,17],[30.5,17],[30.5,25.9],[20.1,25.9]],[[-.4,16],[13.3,16],[13.3,37.1],[-.4,37.1]],
    [[11.7,27.5],[18.9,27.5],[18.9,37.1],[11.7,37.1]],[[-6.5,-12.91],[31,-16.27],[31,-1.6],[-6.5,-1.6]],[[30.3,-16.6],[32.1,-16.6],[32.1,3.6],[30.3,3.6]],
    [[-2,-1.8],[-.4,-1.8],[-.4,17.8],[-2,17.8]]],
  // model-frame wall segments: fence, open gate leaf, doorway jambs and vestibule back, street hedge (two pieces), thujas, white fence,
  // bollard, boulder
  solid:[[[-1.4,-1.6],[10.99,-1.6]],[[12.81,-1.6],[20,-1.6]],[[20,-1.6],[20,2.2]],[[20,2.2],[30.6,2.2]],[[11.02,-1.6],[11.17,.15]],
    [[10.89,3.65],[10.89,5.25]],[[12,3.65],[12,5.25]],[[10.89,5.25],[12,5.25]],
    [[-6,-12.46],[-1.15,-12.89]],[[-1.15,-12.89],[-1.15,-12.09]],[[-1.15,-12.09],[-6,-11.66]],[[-6,-11.66],[-6,-12.46]],
    [[2.95,-13.26],[25.38,-15.27]],[[25.38,-15.27],[25.38,-14.47]],[[25.38,-14.47],[2.95,-12.46]],[[2.95,-12.46],[2.95,-13.26]],
    [[30.65,-16.1],[31.75,-16.1]],[[31.75,-16.1],[31.75,3.1]],[[31.75,3.1],[30.65,3.1]],[[30.65,3.1],[30.65,-16.1]],[[-1.2,-1.6],[-1.2,17.1]],
    [[25.05,-14.15],[25.25,-14.15]],[[22.8,-14.18],[23.8,-14.18]],[[23.8,-14.18],[23.8,-13.18]],[[23.8,-13.18],[22.8,-13.18]],[[22.8,-13.18],[22.8,-14.18]]]};
{const S=STREETS.find(s=>s.slug==='zvyryno'),i=S?S.fences.findIndex(f=>f.style==='hedge'&&f.ll[0][0]===55.3724749&&f.ll[0][1]===23.1205814):-1;if(i>=0)S.fences.splice(i,1);}
const gvhHere=r=>!!r&&r.pts.length===22&&Math.hypot(r.pts[5][0]-GVH.at[0],r.pts[5][1]-GVH.at[1])<1;
function gvhFrame(){
  const r=FX.recs.find(q=>q.id===GVH.id);if(!gvhHere(r)||!ASSETS.has(GVH.asset))return null;
  const p=r.pts,o=p[5],l=Math.hypot(p[4][0]-o[0],p[4][1]-o[1]),R=[(p[4][0]-o[0])/l,(p[4][1]-o[1])/l],N=[R[1],-R[0]],y0=r.specs[0][1].y0;
  return{o,R,N,y0,at:(x,y)=>[o[0]+R[0]*x+N[0]*y,o[1]+R[1]*x+N[1]*y],loc:(x,z)=>{const dx=x-o[0],dz=z-o[1];return[dx*R[0]+dz*R[1],dx*N[0]+dz*N[1]];}};
}
const gvhIn=(F,rects,x,z)=>{const[u,v]=F.loc(x,z);return rects.some(([a,b,c,d])=>u>a&&u<b&&v>c&&v<d);};
{const ab=addBuilding;addBuilding=function(B,p,s){if(s&&s.rid===GVH.id&&ASSETS.has(GVH.asset)&&p.length===22&&Math.hypot(p[5][0]-GVH.at[0],p[5][1]-GVH.at[1])<1)return(s.y0||0)+GVH.h;return ab(B,p,s);};}
{const bf=buildFacadeDetails;buildFacadeDetails=function(W){const all=FX.recs;FX.recs=all.filter(r=>!(r.id===GVH.id&&gvhHere(r)));const v=bf(W);FX.recs=all;return v;};}
// trees2 skips spots inBuilding says yes to
{const t2=trees2Build;trees2Build=function(trees,W,...a){const F=FX.W===W&&gvhFrame();if(!F)return t2(trees,W,...a);
  const inZ=(x,z)=>gvhIn(F,GVH.plot,x,z);
  for(let i=trees.length;i--;)if(inZ(trees[i][0],trees[i][1]))trees.splice(i,1);
  for(const[u,v,h]of GVH.trees)trees.push([...F.at(u,v),h,3.4,false]);
  const ib=W.inBuilding;W.inBuilding=(x,z)=>ib(x,z)||(inZ(x,z)?true:null);
  try{return t2(trees,W,...a);}finally{W.inBuilding=ib;}};}
function gvhMat(s){const t=s.map;t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;const m=new THREE.MeshLambertMaterial({map:t});
  if(s.name==='atlas_glow')m.onBeforeCompile=sh=>{sh.uniforms.uNight=ENV.night;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.78,.5)*.8*uNight;');};
  return m;}
// frame quads in cells of about `step` metres, dy over the ground, the cells keep() refuses left out
function gvhCells(F,quads,step,dy,keep){
  const pos=[],L=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  for(const[a,b,c,d]of quads){const n=Math.ceil(Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(c[0]-d[0],c[1]-d[1]))/step),m=Math.ceil(Math.max(Math.hypot(d[0]-a[0],d[1]-a[1]),Math.hypot(c[0]-b[0],c[1]-b[1]))/step);
    const Q=(i,j)=>F.at(...L(L(a,b,i/n),L(d,c,i/n),j/m));
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){if(!keep(...Q(i+.5,j+.5)))continue;
      for(const[p,q]of[[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){const[x,z]=Q(p,q);pos.push(x,GY(x,z)+dy,z);}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_,i)=>i%3===1?1:0),3));return g;
}
// the grass map's camera alone sees the bare mesh (layer 7): a non-grass mesh there keeps blades away, so none stand in or lift up
// the walls, hedges or car park
{const b=buildGrass;buildGrass=function(){b();grass.cam.layers.enable(7);};}
function gvhBuild(){
  const b=GVH,F=b.F=gvhFrame();b.walls=[];if(!F)return;
  const{o,R,N,y0,at}=F,W=world;
  for(const[a,c]of b.solid){const A=at(...a),C=at(...c);addWall(A[0],A[1],C[0],C[1]);b.walls.push([A[0],A[1],C[0],C[1]]);}
  // the footprint's own walls are left out in the doorway, where the jambs and the vestibule's back wall stand instead
  if(!W.gvhIB){const co=W.collide;W.collide=(x,z,r)=>gvhIn(F,[b.doorway],x,z)?{x,z,hit:null}:co(x,z,r);W.gvhIB=true;}
  // gate: the gap in the fence in front of the door; stop: where a car waits on the car-park loop, in front of the gate
  const[dx,dz]=at(11.45,2.7),[gx,gz]=at(11.9,-1.6),[sx,sz]=at(11.9,-4);
  GVHOUSE.door={node:null,x:dx,z:dz,out:[-N[0],-N[1]],hingeOpen:1.45,gate:{x:gx,z:gz},stop:{x:sx,z:sz}};
  const bare=new THREE.Mesh(gvhCells(F,b.bare,1,.02,()=>true),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  bare.name='gvhouse_bare';bare.layers.set(7);bare.frustumCulled=false;worldGroup.add(bare);b.bare=bare;
  const road=(x,z)=>W.roadSegs(x,z).some(s=>{const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)<s[4].w/2+.15;});
  const park=new THREE.Mesh(gvhCells(F,b.park,.5,.035,(x,z)=>!road(x,z)&&!W.inBuilding(x,z)),
    new THREE.MeshLambertMaterial({color:0x404245,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  park.name='gvhouse_park';park.receiveShadow=true;park.geometry.userData.keep=true;worldGroup.add(park);b.park=park;
  const G=new THREE.Group();G.name=b.asset;G.matrixAutoUpdate=false;G.matrix.set(R[0],0,-N[0],o[0],0,1,0,y0,R[1],0,-N[1],o[1],0,0,0,1);
  G.matrixWorldNeedsUpdate=true;worldGroup.add(G);b.group=G;
  ASSETS.load(b.asset).then(g=>{if(b.group!==G)return;const mats={},mat=s=>mats[s.name]||(mats[s.name]=gvhMat(s));
    for(const n of['building','door'])g.scene.getObjectByName(n).traverse(q=>{if(!q.isMesh)return;q.material=mat(q.material);q.castShadow=q.receiveShadow=true;q.geometry.userData.keep=true;});
    G.add(g.scene.getObjectByName('building'));const dn=g.scene.getObjectByName('door');G.add(dn);GVHOUSE.door.node=dn;
    if(grass)grass.world=null;b.loaded=true;});
}
// the plot counts as built on while the extra step places its yard props
{const be=buildExtra;buildExtra=function(){const W=world,F=W&&gvhFrame(),ib=W&&W.inBuilding;
  if(F)W.inBuilding=(x,z)=>ib(x,z)||(gvhIn(F,GVH.plot,x,z)?true:null);
  try{be();}finally{if(F)W.inBuilding=ib;}gvhBuild();};}
