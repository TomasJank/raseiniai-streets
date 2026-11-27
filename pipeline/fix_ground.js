// Ground layers are draped at different resolutions (ground 24 m, green 8 m, roads 8 m ribbons), so on curved terrain the chords cross:
// green came up through roads and water, the ground mesh through green and the stadium field, and the blade map then saw grass on the pitch.
// Order is ground < landuse < forest < the rest of the green < everything else: overlapping green polygons all sat at y=.02 and fought each other (park vs forest vs residential landuse),
// then green vertices drop below any surface that sits under them, then the ground sinks under green and the field.
const GREEN_LOW=[[[.38,.52,.30],-.012],[[.24,.36,.20],-.006]];
function fixGround(){
  const W=world,grs=[],flat=[],cover=[];
  for(const m of W.gFine||[]){worldGroup.remove(m);m.geometry.dispose();}W.gFine=[];
  worldGroup.children.forEach(o=>{
    const g=o.geometry;if(!o.isMesh||o.isInstancedMesh||!g||!g.attributes.position||g.parameters||g.attributes.sty)return;
    const P=g.attributes.position,I=g.index,n=(I?I.count:P.count)/3,a=new Float32Array(n*9);
    for(let t=0;t<n;t++)for(let q=0;q<3;q++){const i=I?I.getX(t*3+q):t*3+q;a[t*9+q*3]=P.getX(i);a[t*9+q*3+1]=P.getY(i);a[t*9+q*3+2]=P.getZ(i);}
    if(o.userData.grass){
      const c=g.attributes.color;
      for(let i=0;i<a.length/3;i++)for(const [k,d] of GREEN_LOW)if(Math.abs(c.getX(i)-k[0])+Math.abs(c.getY(i)-k[1])+Math.abs(c.getZ(i)-k[2])<.01){a[i*3+1]+=d;break;}
      grs.push({o,a});}else{flat.push(a);if(o.layers.mask===1&&o.material!==waterMat&&!(W.swChan&&o===W.swChan.banks))cover.push(a);}
    if(o.material.polygonOffsetUnits===-4&&o.material.map)W.sinkGround({pos:a});
  });
  const C=24,key=(i,j)=>i*100000+j,grid=new Map(),tri=[];
  grs.forEach((G,gi)=>{const a=G.a;for(let t=0;t<a.length/9;t++){
    const r=tri.push([gi,t])-1;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
    for(let q=0;q<3;q++){x0=Math.min(x0,a[t*9+q*3]);x1=Math.max(x1,a[t*9+q*3]);z0=Math.min(z0,a[t*9+q*3+2]);z1=Math.max(z1,a[t*9+q*3+2]);}
    for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=key(i,j);(grid.get(k)||grid.set(k,[]).get(k)).push(r);}}});
  const welded=new Map(),wk=(x,z)=>Math.round(x*50)*1e6+Math.round(z*50);
  grs.forEach((G,gi)=>{for(let v=0;v<G.a.length/3;v++){const k=wk(G.a[v*3],G.a[v*3+2]);(welded.get(k)||welded.set(k,[]).get(k)).push([gi,v]);}});
  const drop=new Map();
  const probe=(x,z,y)=>{
    const l=grid.get(key(Math.floor(x/C),Math.floor(z/C)));if(!l)return;
    for(const r of l){const [gi,t]=tri[r],a=grs[gi].a,b=t*9,x0=a[b],y0=a[b+1],z0=a[b+2],x1=a[b+3],y1=a[b+4],z1=a[b+5],x2=a[b+6],y2=a[b+7],z2=a[b+8];
      const d=(z1-z2)*(x0-x2)+(x2-x1)*(z0-z2);if(Math.abs(d)<1e-9)continue;
      const l0=((z1-z2)*(x-x2)+(x2-x1)*(z-z2))/d,l1=((z2-z0)*(x-x2)+(x0-x2)*(z-z2))/d,l2=1-l0-l1;
      if(l0<0||l1<0||l2<0)continue;
      const over=l0*y0+l1*y1+l2*y2-y+.02;
      if(over>0&&over<.5)for(let q=0;q<3;q++){const k=wk(a[b+q*3],a[b+q*3+2]);drop.set(k,Math.max(drop.get(k)||0,over));}}
  };
  for(const a of flat)for(let t=0;t<a.length;t+=9){
    if((a[t+5]-a[t+2])*(a[t+6]-a[t])-(a[t+3]-a[t])*(a[t+8]-a[t+2])<=0)continue;
    for(let q=0;q<3;q++)probe(a[t+q*3],a[t+q*3+2],a[t+q*3+1]);
    probe((a[t]+a[t+3]+a[t+6])/3,(a[t+2]+a[t+5]+a[t+8])/3,(a[t+1]+a[t+4]+a[t+7])/3);}
  for(const [k,d] of drop)for(const [gi,v] of welded.get(k))grs[gi].a[v*3+1]-=d;
  for(const G of grs){const p=G.o.geometry.attributes.position;for(let i=0;i<G.a.length/3;i++)p.setY(i,G.a[i*3+1]);p.needsUpdate=true;G.o.geometry.computeBoundingSphere();}
  for(const G of grs)W.sinkGround({pos:G.a});
  worldGroup.children.forEach(o=>{if(o.userData.grass&&o.geometry.parameters)o.geometry.attributes.position.needsUpdate=true;});
  groundRefine(cover);
}
// sinking drops whole 24 m cells, so a road on a crest, a pond or its bank left a hollow up to 24 m wide beside it, under paths
// and houses. Those cells are cut out and redrawn as a finer mesh on the terrain, under whatever lies on it.
function groundRefine(cover){
  // the first call comes from spawnCars inside buildWorld, before swim carves its channels into GY
  const W=world,pl=worldGroup.children.find(o=>o.isMesh&&o.userData.grass&&o.geometry.parameters);if(!pl)return;if(!W.gy0)W.gy0=GY;
  const g=pl.geometry,pr=g.parameters,P=g.attributes.position,nx=pr.widthSegments,nz=pr.heightSegments,row=nx+1,sx=pr.width/nx,sz=pr.height/nz,
    x0=-pr.width/2,z0=-pr.height/2,G=W.gy0,n=PHONE?2:4,N=nx*n+1,Z=(i,j)=>P.getZ(j*row+i);
  // cells wholly under a pond stay coarse: no shore runs through them and their middle is water
  const shore=new Uint8Array(nx*nz);
  for(const b of w3Bodies)if(b.L!=null)for(const r of[b.p,...b.H])for(let k=0;k<r.length;k++){const a=r[k],c=r[(k+1)%r.length],m=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/2);
    for(let t=0;t<=m;t++){const i=Math.floor((a[0]+(c[0]-a[0])*t/m-x0)/sx),j=Math.floor((a[1]+(c[1]-a[1])*t/m-z0)/sz);if(i>=0&&j>=0&&i<nx&&j<nz)shore[j*nx+i]=1;}}
  const wet=(i,j)=>!shore[j*nx+i]&&water3At(x0+(i+.5)*sx,z0+(j+.5)*sz);
  // sinking left the coarse mesh metres under the big ponds; brought up to the bed, the finer cells along the shore meet it there
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+i*sx,z=z0+j*sz;if(water3At(x,z))P.setZ(j*row+i,Math.max(Z(i,j),w3Floor(x,z,Infinity)));}
  P.needsUpdate=true;
  const cut=new Uint8Array(nx*nz),mark=(i,j)=>{if(i>=0&&j>=0&&i<nx&&j<nz&&!cut[j*nx+i]&&!wet(i,j))cut[j*nx+i]=1;};
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+i*sx,z=z0+j*sz,y=Z(i,j);
    if(G(x,z)-y>.1||w3Floor(x,z,y)<y-.01){mark(i,j);mark(i-1,j);mark(i,j-1);mark(i-1,j-1);}}
  // and where the terrain bulges between the corners, so whatever stands on it would hang over the coarse cell
  const chord=(i,j,a,c)=>a+c<=1?Z(i,j)+(Z(i+1,j)-Z(i,j))*a+(Z(i,j+1)-Z(i,j))*c:Z(i+1,j+1)+(Z(i,j+1)-Z(i+1,j+1))*(1-a)+(Z(i+1,j)-Z(i+1,j+1))*(1-c);
  const B=W.box,S=[[.5,0],[0,.5],[.5,.5],[.25,.25],[.75,.75]];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+(i+.5)*sx,z=z0+(j+.5)*sz;if(x<B.minX-200||x>B.maxX+200||z<B.minZ-200||z>B.maxZ+200)continue;
    if(w3Floor(x,z,G(x,z))<G(x,z)-.1||S.some(([a,c])=>Math.abs(G(x0+(i+a)*sx,z0+(j+c)*sz)-chord(i,j,a,c))>.15))mark(i,j);}
  const cutAt=(i,j)=>i>=0&&j>=0&&i<nx&&j<nz&&cut[j*nx+i]===1,ia=g.index.array;
  for(let q=0;q<nx*nz;q++)if(cut[q])ia.fill(0,q*6,q*6+6);
  g.index.needsUpdate=true;g.computeVertexNormals();
  const tl=new Map();
  for(const a of cover)for(let t=0;t<a.length;t+=9){
    const ax=Math.min(a[t],a[t+3],a[t+6]),bx=Math.max(a[t],a[t+3],a[t+6]),az=Math.min(a[t+2],a[t+5],a[t+8]),bz=Math.max(a[t+2],a[t+5],a[t+8]);
    for(let i=Math.floor((ax-.01-x0)/sx);i<=Math.floor((bx+.01-x0)/sx);i++)for(let j=Math.floor((az-.01-z0)/sz);j<=Math.floor((bz+.01-z0)/sz);j++)
      if(cutAt(i,j)){const k=j*nx+i;(tl.get(k)||tl.set(k,[]).get(k)).push(a,t);}}
  const ground=(x,z,q)=>{const l=tl.get(q)||[];let y=G(x,z)-.03;
    for(let k=0;k<l.length;k+=2){const a=l[k],t=l[k+1],ax=a[t],az=a[t+2],bx=a[t+3],bz=a[t+5],cx=a[t+6],cz=a[t+8],d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)continue;
      const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d;if(u<-1e-4||v<-1e-4||u+v>1+1e-4)continue;
      const cy=u*a[t+1]+v*a[t+4]+(1-u-v)*a[t+7];if(cy-.03<y&&y-cy<.5)y=cy-.03;}
    return w3Floor(x,z,y);};
  const PN=g.attributes.normal,H=new Map(),pn=(i,j,w)=>{const o=(j*row+i)*3;return[PN.array[o]*w,PN.array[o+2]*w,-PN.array[o+1]*w];};
  const vtx=(I,J)=>{const k=J*N+I;if(H.has(k))return;
    const i=Math.floor(I/n),j=Math.floor(J/n),u=I-i*n,w=J-j*n;let y=null,e=null;
    if(!u&&!w){if(!cutAt(i-1,j-1)||!cutAt(i,j-1)||!cutAt(i-1,j)||!cutAt(i,j)){y=Z(i,j);e=[i,j,i,j,0];}}
    else if(!u){if(!cutAt(i-1,j)||!cutAt(i,j))e=[i,j,i,j+1,w/n];}
    else if(!w){if(!cutAt(i,j-1)||!cutAt(i,j))e=[i,j,i+1,j,u/n];}
    // cells kept on the coarse mesh meet these along its straight edges, so no gap opens between the two
    if(e&&y==null)y=Z(e[0],e[1])+(Z(e[2],e[3])-Z(e[0],e[1]))*e[4];
    if(y==null)y=ground(x0+I*sx/n,z0+J*sz/n,Math.min(j,nz-1)*nx+Math.min(i,nx-1));
    H.set(k,{y,e});};
  for(let q=0;q<nx*nz;q++)if(cut[q]){const i=q%nx,j=(q/nx)|0;for(let u=0;u<=n;u++)for(let w=0;w<=n;w++)vtx(i*n+u,j*n+w);}
  // drawn in 16-cell tiles so the frustum culls them; normals come from the whole lattice, so the tiles shade as one
  const hx=sx/n,hz=sz/n,yAt=(I,J,d)=>{const v=H.get(J*N+I);return v?v.y:d;},T=16,tiles=new Map();
  for(let q=0;q<nx*nz;q++){if(!cut[q])continue;const i=q%nx,j=(q/nx)|0,tk=Math.floor(i/T)*1000+Math.floor(j/T);
    let t=tiles.get(tk);if(!t)tiles.set(tk,t={pos:[],nor:[],idx:[],at:new Map()});
    const v=(I,J)=>{const k=J*N+I;let r=t.at.get(k);if(r!=null)return r;const h=H.get(k);r=t.pos.length/3;t.at.set(k,r);t.pos.push(x0+I*hx,h.y,z0+J*hz);
      let nn;if(h.e){const a=pn(h.e[0],h.e[1],1-h.e[4]),b=pn(h.e[2],h.e[3],h.e[4]);nn=[a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
      else nn=[(yAt(I-1,J,h.y)-yAt(I+1,J,h.y))/(2*hx),1,(yAt(I,J-1,h.y)-yAt(I,J+1,h.y))/(2*hz)];
      const l=Math.hypot(...nn);t.nor.push(nn[0]/l,nn[1]/l,nn[2]/l);return r;};
    for(let u=0;u<n;u++)for(let w=0;w<n;w++){const I=i*n+u,J=j*n+w,a=v(I,J),b=v(I,J+1),c=v(I+1,J+1),d=v(I+1,J);t.idx.push(a,b,d,b,c,d);}}
  for(const t of tiles.values()){const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(t.pos,3));fg.setAttribute('normal',new THREE.Float32BufferAttribute(t.nor,3));fg.setIndex(t.idx);
    const m=new THREE.Mesh(fg,pl.material);m.name='groundFine';m.userData.grass=true;m.receiveShadow=true;worldGroup.add(m);W.gFine.push(m);}
}
