// ---------- terrain2: dams on tilted ponds, landmark models on their ground (research/reports/terrain2.md) ----------
// A pond whose shore spans more than T2_SPAN of the 60 m DEM stands at its median shore. Its low side gets an earth dam (1:2 faces,
// a T2_CW crown T2_FB over the water), its high side a 1:2 bank down to the water. Both go into GY before anything is draped
// (t2Dams runs right after the DEM sampler), so ground, grass, roads, buildings, water3's level and swim's depth all follow.
const T2_SPAN=1.5,T2_FB=.4,T2_CW=3,T2_S=.5;
const T2={G:null,list:[],grid:new Map(),byBB:new Map()};
const t2Seg=(x,z,s)=>{const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t);};
const t2In=(o,x,z)=>x>o.bb[0]&&x<o.bb[2]&&z>o.bb[1]&&z<o.bb[3]&&pip(x,z,o.p)&&!o.H.some(r=>pip(x,z,r));
function t2Dams(){
  const G=T2.G=GY,all=WATER3.b.map(rs=>{const o={p:w3Ring(rs[0]),H:rs.slice(1).map(w3Ring)};o.bb=w3Box(o.p);return o;});
  for(const o of all){
    // the same shore samples water3 takes its level from
    const ys=[];for(const r of[o.p,...o.H])for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],n=Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/6));for(let k=0;k<n;k++)ys.push(G(a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n));}
    ys.sort((u,v)=>u-v);const lo=ys[0],hi=ys[ys.length-1],med=ys[ys.length>>1];if(hi-lo<=T2_SPAN)continue;
    const Lt=med-lo>.2?med:lo,D=Object.assign(o,{Lt,Lc:Lt+T2_FB,dam:Lt>lo,lo,hi,med});
    D.di=(D.Lc-Lt-.05)/T2_S;D.reach=Math.max((hi-Lt)/T2_S,D.dam?D.di+T2_CW+(D.Lc-lo+3)/T2_S:0)+1;
    const m=D.reach;D.near=all.filter(q=>q!==o&&q.bb[0]<o.bb[2]+m&&q.bb[2]>o.bb[0]-m&&q.bb[1]<o.bb[3]+m&&q.bb[3]>o.bb[1]-m);
    T2.list.push(D);T2.byBB.set(D.bb.join(),D);
    // w: which side of the segment the water is on (the outline runs round the water, an island's ring the other way)
    for(const r of[o.p,...o.H]){let ar=0;for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length];ar+=a[0]*c[1]-c[0]*a[1];}const w=(ar>0)===(r===o.p)?1:-1;
     for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],s=[a[0],a[1],c[0],c[1],D,w];
      for(let x=Math.floor((Math.min(a[0],c[0])-m)/16);x<=Math.floor((Math.max(a[0],c[0])+m)/16);x++)for(let z=Math.floor((Math.min(a[1],c[1])-m)/16);z<=Math.floor((Math.max(a[1],c[1])+m)/16);z++){
        const k=x*100000+z;(T2.grid.get(k)||T2.grid.set(k,[]).get(k)).push(s);}}}
  }
  if(T2.list.length)GY=(x,z)=>t2Y(x,z,G(x,z));
}
// the nearest tilted shore within its reach: [body, distance, in the water (1, 0, or -1 when it takes a pip to tell)], or null
function t2Near(x,z){const l=T2.grid.get(Math.floor(x/16)*100000+Math.floor(z/16));if(!l)return null;let d=1e9,S=null;
  for(let i=0;i<l.length;i++){const s=l[i],e=t2Seg(x,z,s);if(e<d&&e<s[4].reach){d=e;S=s;}}if(!S)return null;
  const dx=S[2]-S[0],dz=S[3]-S[1],t=((x-S[0])*dx+(z-S[1])*dz)/(dx*dx+dz*dz||1);
  return[S[4],d,t>.001&&t<.999?(dx*(z-S[1])-dz*(x-S[0]))*S[5]>0?1:0:-1];}
// the bank (cut to 1:2 from the water) and the dam (inner face, crown, outer face) at distance d from the shore
function t2Prof(D,d){const hi=D.Lt+.05+T2_S*d;if(!D.dam)return[-1e9,hi];
  return[d<D.di?hi:d<D.di+T2_CW?D.Lc:D.Lc-T2_S*(d-D.di-T2_CW),hi];}
function t2Y(x,z,g){const n=t2Near(x,z);if(!n)return g;const[D,d,w]=n;
  if(d>.3&&(w<0?t2In(D,x,z):w)||D.near.length&&D.near.some(o=>t2In(o,x,z)))return g;
  const[lo,hi]=t2Prof(D,d);return Math.min(Math.max(g,lo),hi);}
// true on a dam: the ground there is raised more than 15 cm over the terrain
function t2DamAt(x,z){if(!T2.G)return false;const g=T2.G(x,z);return t2Y(x,z,g)>g+.15;}

// ---------- landmark models on their ground ----------
// Each model is placed at one height on a sloped lot and its base is not flat, so parts of its bottom edge stood up to 0.34 m over
// the ground. A model whose whole base floats is lowered to the lowest ground along its footprint; then a plinth in the colour
// of its lowest faces hangs from the model's own wall feet down into the ground, wherever the ground falls away. Small pieces a
// step stands on the ground at their origin (house5a's g_* nodes) sit on the lowest ground under them.
const T2_DROP=.6;
const t2Rec=id=>{const r=typeof FX!=='undefined'&&FX.recs.find(q=>q.id===id);return r?r.pts:null;};
const t2Sq=(c,r)=>[[c[0]-r,c[1]-r],[c[0]+r,c[1]-r],[c[0]+r,c[1]+r],[c[0]-r,c[1]+r]];
function t2Models(){
  const L=[],part=(G,n)=>G&&G.children.find(o=>o.name===n);
  if(typeof H5A!=='undefined'&&H5A.group)L.push({name:'house5a',asset:'house5a',get:()=>part(H5A.group,'house'),polys:[t2Rec(H5A.id)],
    nodes:()=>H5A.group.children.filter(o=>o.name.startsWith('g_'))});
  if(typeof VL3!=='undefined')for(const v of VL3)if(v.group)L.push({name:v.asset,asset:v.asset,get:()=>part(v.group,'building'),polys:[t2Rec(v.id)]});
  if(typeof LMX!=='undefined'&&LMX.group)L.push({name:'lmmaxx',asset:'lmmaxx',get:()=>part(LMX.group,'building'),polys:[t2Rec(LMX.id)]});
  if(typeof LSP!=='undefined'&&LSP.group)L.push({name:'lmsport',asset:LSP.asset,get:()=>part(LSP.group,'building'),polys:[LSP.poly]});
  // the station and the posts of its platform canopy
  if(typeof LMT!=='undefined'&&LMT.group)L.push({name:'lmstation',asset:'lmstation',get:()=>part(LMT.group,'building'),polys:[t2Rec('c5290'),...LMT.posts.map(q=>t2Sq(lmtAt(...q),.2))]});
  // the judges' tower buildStadium stands at the stadium's far side: its 3.6 x 3 m arch and the 1.2 m plate of the box beside it
  {const[cx,cz]=LL(STAD.lat,STAD.lon),br=STAD.brg*Math.PI/180,u=-42.2+12,v=-38.5-2.9,X=cx+u*Math.sin(br)-v*Math.cos(br),Z=cz-u*Math.cos(br)-v*Math.sin(br),
    T=worldGroup.children.find(o=>o.isGroup&&Math.abs(o.position.x-X)<.01&&Math.abs(o.position.z-Z)<.01);
    if(T){const c=Math.cos(T.rotation.y),s=Math.sin(T.rotation.y),w=(a,b)=>[X+a*c+b*s,Z-a*s+b*c];
      L.push({name:'stadium tower',get:()=>T,polys:[[[-1.8,-1.5],[1.8,-1.5],[1.8,1.5],[-1.8,1.5]].map(q=>w(...q)),[[5.8,.3],[7,.3],[7,1.5],[5.8,1.5]].map(q=>w(...q))]});}}
  for(const m of L)m.polys=m.polys.filter(Boolean);
  return L.filter(m=>m.polys.length);
}
// the average colour of a model's faces within 25 cm of its base (texture times material colour)
function t2BaseCol(o,y0){
  const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true}),seen=new Map(),v=new THREE.Vector3(),sum=[0,0,0];let n=0;
  o.traverse(m=>{if(!m.isMesh||!m.material||Array.isArray(m.material))return;const P=m.geometry.attributes.position,U=m.geometry.attributes.uv,mat=m.material,img=mat.map&&mat.map.image;
    let px=null;if(img&&U){if(!seen.has(img)){cv.width=img.width;cv.height=img.height;cx.drawImage(img,0,0);seen.set(img,cx.getImageData(0,0,img.width,img.height));}px=seen.get(img);}
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld);if(v.y>y0+.25)continue;let r=1,g=1,b=1;
      if(px){const u=((U.getX(i)%1)+1)%1,w=((U.getY(i)%1)+1)%1,k=(Math.min(px.height-1,Math.floor((mat.map.flipY?1-w:w)*px.height))*px.width+Math.min(px.width-1,Math.floor(u*px.width)))*4;r=px.data[k]/255;g=px.data[k+1]/255;b=px.data[k+2]/255;}
      sum[0]+=r*mat.color.r;sum[1]+=g*mat.color.g;sum[2]+=b*mat.color.b;n++;}});
  return n?sum.map(c=>c/n*.85):[.5,.5,.5];
}
function t2Seat(m){
  const o=m.get();if(!o||o.userData.t2)return;o.userData.t2=1;o.updateMatrixWorld(true);
  const y0=new THREE.Box3().setFromObject(o).min.y;let g=1e9;
  for(const r of m.polys)for(const q of densify([...r,r[0]],1))g=Math.min(g,GY(q[0],q[1]));
  const d=clamp(y0-g,0,T2_DROP);m.drop=d;
  if(d>.01){o.position.y-=d;o.updateMatrixWorld(true);}
  // the model's wall feet (the lowest geometry in their 0.5 m cell, under 1 m over the ground): a skirt from each down into the
  // ground where the ground under it is lower
  const C=.5,low=new Map(),K=(x,z)=>Math.floor(x/C)*100003+Math.floor(z/C),E=[],A=new THREE.Vector3(),B=new THREE.Vector3(),N=new THREE.Vector3(),M=new THREE.Vector3(),T=[0,1,2].map(()=>new THREE.Vector3()),seen=new Set();
  o.traverse(q=>{if(!q.isMesh||q.name==='t2plinth')return;const P=q.geometry.attributes.position,I=q.geometry.index,n=I?I.count:P.count,id=t=>I?I.getX(t):t;
    for(let t=0;t<n;t+=3){for(let e=0;e<3;e++)T[e].fromBufferAttribute(P,id(t+e)).applyMatrix4(q.matrixWorld);
      // only a wall's or kerb's foot: a face standing up, at least 12 cm tall, and a level edge along its bottom (not a stair stringer)
      const y0=Math.min(T[0].y,T[1].y,T[2].y),ny=Math.abs(N.subVectors(T[1],T[0]).cross(M.subVectors(T[2],T[0])).normalize().y),tall=ny<.3&&Math.max(T[0].y,T[1].y,T[2].y)-y0>.12;
      for(let e=0;e<3;e++){A.copy(T[e]);B.copy(T[(e+1)%3]);const wall=tall&&A.y<y0+.02&&B.y<y0+.02&&Math.abs(B.y-A.y)<.3*Math.hypot(B.x-A.x,B.z-A.z);
        const l=Math.hypot(B.x-A.x,B.z-A.z),m=Math.ceil(l/.25);
        for(let k=0;k<=m;k++){const f=m?k/m:0,x=A.x+(B.x-A.x)*f,z=A.z+(B.z-A.z)*f,y=A.y+(B.y-A.y)*f,c=K(x,z),h=low.get(c);if(h===undefined||y<h)low.set(c,y);}
        if(l<.05||!wall)continue;const r=v=>Math.round(v.x*50)+','+Math.round(v.y*50)+','+Math.round(v.z*50),k1=r(A),k2=r(B),key=k1<k2?k1+k2:k2+k1;
        if(!seen.has(key)){seen.add(key);E.push([A.x,A.y,A.z,B.x,B.y,B.z]);}}}});
  const pos=[];let n=0,worst=0;
  for(const[ax,ay,az,bx,by,bz]of E){const l=Math.hypot(bx-ax,bz-az),k=Math.ceil(l/.5);
    for(let j=0;j<k;j++){const f0=j/k,f1=(j+1)/k,p=[ax+(bx-ax)*f0,ay+(by-ay)*f0,az+(bz-az)*f0],q=[ax+(bx-ax)*f1,ay+(by-ay)*f1,az+(bz-az)*f1],
      mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,mz=(p[2]+q[2])/2;if(my>low.get(K(mx,mz))+.05)continue;
      const gp=GY(p[0],p[2]),gq=GY(q[0],q[2]);if(p[1]-gp>1||q[1]-gq>1||p[1]<gp+.03&&q[1]<gq+.03)continue;
      worst=Math.max(worst,p[1]-gp,q[1]-gq);n++;
      pos.push(p[0],p[1]+.01,p[2],q[0],q[1]+.01,q[2],q[0],Math.min(q[1],gq-.25),q[2],p[0],p[1]+.01,p[2],q[0],Math.min(q[1],gq-.25),q[2],p[0],Math.min(p[1],gp-.25),p[2]);}}
  m.gap=worst;m.quads=n;
  if(pos.length){const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g2.computeVertexNormals();
    // a child of the model, so it moves, hides and is measured with it
    g2.applyMatrix4(new THREE.Matrix4().copy(o.matrixWorld).invert());
    const pm=new THREE.Mesh(g2,new THREE.MeshLambertMaterial({color:new THREE.Color(...t2BaseCol(o,y0-d)),side:THREE.DoubleSide}));pm.name='t2plinth';pm.receiveShadow=true;o.add(pm);m.plinth=pm;}
  // pieces stood on the ground at their origin: on the lowest ground under them instead
  for(const q of m.nodes?m.nodes():[]){const b=new THREE.Box3().setFromObject(q);let gl=1e9;
    for(const x of[b.min.x,(b.min.x+b.max.x)/2,b.max.x])for(const z of[b.min.z,(b.min.z+b.max.z)/2,b.max.z])gl=Math.min(gl,GY(x,z));
    const e=clamp(b.min.y-gl+.02,0,T2_DROP);if(e>.01){q.position.y-=e;q.updateMatrixWorld(true);}}
}
{const be=buildExtra;buildExtra=function(){be();T2.models=t2Models();
  for(const m of T2.models)if(m.asset)ASSETS.load(m.asset).then(()=>t2Seat(m));else t2Seat(m);};}
