// ---------- aivhouse: Aivaras's house, Gintaro g. 18 (c708), as a Blender model (add_aivhouse.py; model: research/assets/houses/gintaro_aivaras/) ----------
// Model frame: x along the street side from footprint corner 0 (left, seen from Gintaro g.) to corner 5, glTF -z into the building,
// y up from spec.y0. The code-built house is not drawn; the footprint keeps the collision walls, inBuilding and the minimap. The model
// brings the annex, carport and shed, the street fence, thujas, spruces, solar array, and the drive (node drive, draped onto the ground);
// add_aivhouse.py drops the club step's thuja cones and fence here.
// AIVH.door: the right gable's door, node door turning on its hinge; rotation.y=hingeOpen swings it in, 0 shuts it; x,z just outside,
// out points out of the house; stop is where a car waits on the drive. The door sits in the footprint's collision wall (frame x 16),
// so a walker gets to 0.35 m short of it.
const AIVH={id:'c708',asset:'aivhouse',at:[1265.86,548.55],h:9.5,door:null,
  // no generated trees or yard props: the front yard and the house with annex, carport and shed [x0,x1,y0,y1]
  plot:[[-6.8,23.2,-3.8,0],[-7,30,0,20]],
  // a big broadleaf behind the left spruce and one beside the drive [x,y,height]
  trees:[[-9,12,14],[27,-1,13]],
  // no grass blades: house, annex, carport and the paving round them, the drive, mulch under the thujas (frame polygons)
  bare:[[[-2.8,-.8],[22.4,-.8],[22.4,18.2],[-2.8,18.2]],[[16.7,-5.7],[21.5,-5.7],[21.5,-.8],[16.7,-.8]],[[-6.8,-3.8],[16.7,-3.52],[16.7,-2],[-6.8,-2.28]]],
  // frame wall segments: street fence either side of the drive, the thujas' back and ends, annex, porch post, carport posts, shed,
  // solar array, spruce trunks
  solid:[[[-6.8,-3.9],[16.8,-3.62]],[[21.4,-3.56],[23,-3.55]],
    [[-6.8,-3.9],[-6.8,-2.3]],[[-6.8,-2.3],[16.6,-2.02]],[[16.6,-2.02],[16.6,-3.62]],
    [[0,.4],[-2.6,.4]],[[-2.6,.4],[-2.6,4.2]],[[-2.6,4.2],[0,4.2]],[[.05,17.4],[.25,17.4]],
    [[16.52,8],[16.68,8]],[[22.12,8],[22.28,8]],[[16.52,9.8],[16.68,9.8]],[[22.12,9.8],[22.28,9.8]],
    [[16.53,11.5],[22.27,11.5]],[[22.27,11.5],[22.27,14.5]],[[22.27,14.5],[16.53,14.5]],[[16.53,14.5],[16.53,11.5]],
    [[22.85,15.9],[28.95,15.9]],[[28.95,15.9],[28.95,18]],[[28.95,18],[22.85,18]],[[22.85,18],[22.85,15.9]],
    [[-5.45,8],[-4.95,8]],[[-5.2,7.75],[-5.2,8.25]],[[24.75,5],[25.25,5]],[[25,4.75],[25,5.25]],[[-4.95,-.6],[-4.45,-.6]],[[-4.7,-.85],[-4.7,-.35]]]};
const aivHere=r=>!!r&&Math.hypot(r.pts[0][0]-AIVH.at[0],r.pts[0][1]-AIVH.at[1])<1;
function aivFrame(){
  const r=FX.recs.find(q=>q.id===AIVH.id);if(!aivHere(r)||!ASSETS.has(AIVH.asset))return null;
  const p=r.pts,o=p[0],l=Math.hypot(p[5][0]-o[0],p[5][1]-o[1]),R=[(p[5][0]-o[0])/l,(p[5][1]-o[1])/l],N=[R[1],-R[0]],y0=r.specs[0][1].y0;
  return{o,R,N,y0,at:(x,y)=>[o[0]+R[0]*x+N[0]*y,o[1]+R[1]*x+N[1]*y],loc:(x,z)=>{const dx=x-o[0],dz=z-o[1];return[dx*R[0]+dz*R[1],dx*N[0]+dz*N[1]];}};
}
const aivIn=(F,rects,x,z)=>{const[u,v]=F.loc(x,z);return rects.some(([a,b,c,d])=>u>a&&u<b&&v>c&&v<d);};
// the plot counts as built on while AIVH.tmp holds its frame; a switch, not a swap, since gvhouse wraps inBuilding for good meanwhile
function aivPlotOn(W,F){AIVH.tmp=F;if(W.aivIB)return;W.aivIB=true;const ib=W.inBuilding;W.inBuilding=(x,z)=>ib(x,z)||(AIVH.tmp&&aivIn(AIVH.tmp,AIVH.plot,x,z)?true:null);}
// c708 comes in two parts (LiDAR roof parts); neither starts at corner 0, so the guard against loaded maps is loose
{const ab=addBuilding;addBuilding=function(B,p,s){if(s&&s.rid===AIVH.id&&ASSETS.has(AIVH.asset)&&Math.hypot(p[0][0]-AIVH.at[0],p[0][1]-AIVH.at[1])<25)return(s.y0||0)+AIVH.h;return ab(B,p,s);};}
{const bf=buildFacadeDetails;buildFacadeDetails=function(W){const all=FX.recs;FX.recs=all.filter(r=>!(r.id===AIVH.id&&aivHere(r)));const v=bf(W);FX.recs=all;return v;};}
{const t2=trees2Build;trees2Build=function(trees,W,...a){const F=FX.W===W&&aivFrame();if(!F)return t2(trees,W,...a);
  for(let i=trees.length;i--;)if(aivIn(F,AIVH.plot,trees[i][0],trees[i][1]))trees.splice(i,1);
  for(const[u,v,h]of AIVH.trees)trees.push([...F.at(u,v),h,3.4,false]);
  const was=AIVH.tmp;aivPlotOn(W,F);try{return t2(trees,W,...a);}finally{AIVH.tmp=was;}};}
function aivMat(s,off){const t=s.map;t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;const m=new THREE.MeshLambertMaterial({map:t});
  if(off)Object.assign(m,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  if(s.name==='atlas_glow')m.onBeforeCompile=sh=>{sh.uniforms.uNight=ENV.night;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.78,.5)*.8*uNight;');};
  return m;}
// frame polygons in 1 m cells on layer 7, which only the grass map's camera sees: no blades through the drive, walls or thujas
function aivBare(F){
  const pos=[],P=(u,v)=>{const[x,z]=F.at(u,v);pos.push(x,GY(x,z)+.02,z);};
  for(const q of AIVH.bare)for(let k=1;k+1<q.length;k++){const[a,b,c]=[q[0],q[k],q[k+1]],n=Math.ceil(Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(c[0]-a[0],c[1]-a[1])));
    const L=(i,j)=>[a[0]+(b[0]-a[0])*i/n+(c[0]-b[0])*j/n,a[1]+(b[1]-a[1])*i/n+(c[1]-b[1])*j/n];
    for(let i=0;i<n;i++)for(let j=0;j<=i;j++){P(...L(i,j));P(...L(i+1,j));P(...L(i+1,j+1));if(j<i){P(...L(i,j));P(...L(i+1,j+1));P(...L(i,j+1));}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.name='aivhouse_bare';m.layers.set(7);m.frustumCulled=false;worldGroup.add(m);return m;
}
{const b=buildGrass;buildGrass=function(){b();grass.cam.layers.enable(7);};}
function aivBuild(){
  const b=AIVH,F=b.F=aivFrame();b.walls=[];b.door=null;if(!F)return;
  const{o,R,N,y0,at}=F;
  for(const[a,c]of b.solid){const A=at(...a),C=at(...c);addWall(A[0],A[1],C[0],C[1]);b.walls.push([A[0],A[1],C[0],C[1]]);}
  b.bare=aivBare(F);
  const G=new THREE.Group();G.name=b.asset;G.matrixAutoUpdate=false;G.matrix.set(R[0],0,-N[0],o[0],0,1,0,y0,R[1],0,-N[1],o[1],0,0,0,1);
  G.matrixWorldNeedsUpdate=true;worldGroup.add(G);b.group=G;
  const[dx,dz]=at(16.55,5.7),[sx,sz]=at(19.1,-.5);b.door={node:null,x:dx,z:dz,out:[R[0],R[1]],hingeOpen:-1.45,stop:{x:sx,z:sz}};
  ASSETS.load(b.asset).then(g=>{if(b.group!==G)return;const mats={},mat=(s,off)=>mats[s.name+off]||(mats[s.name+off]=aivMat(s,off));
    g.scene.updateMatrixWorld(true);
    for(const k of['building','door']){const m=g.scene.getObjectByName(k);m.traverse(q=>{if(!q.isMesh)return;q.material=mat(q.material,false);q.castShadow=q.receiveShadow=true;q.geometry.userData.keep=true;});G.add(m);}
    b.door.node=G.getObjectByName('door');
    let dm=null;g.scene.getObjectByName('drive').traverse(q=>{if(q.isMesh)dm=q;});
    const geo=dm.geometry.clone().applyMatrix4(dm.matrixWorld).applyMatrix4(G.matrix),p=geo.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,GY(p.getX(i),p.getZ(i))+.035);
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(p.count*3).map((_,i)=>i%3===1?1:0),3));
    const d=new THREE.Mesh(geo,mat(dm.material,true));d.name='aivhouse_drive';d.receiveShadow=true;d.geometry.userData.keep=true;worldGroup.add(d);b.drive=d;
    if(grass)grass.world=null;b.loaded=true;});
}
{const be=buildExtra;buildExtra=function(){const W=world,F=W&&aivFrame();
  const was=AIVH.tmp;if(F)aivPlotOn(W,F);try{be();}finally{AIVH.tmp=was;}aivBuild();};}
