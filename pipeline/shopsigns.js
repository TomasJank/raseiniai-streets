// ---------- shopsigns: fascia signs with the names of OSM shops, one atlas, one mesh (add_shopsigns.py; data: pipeline/shopsigns/shops.json) ----------
const SS={mesh:null,placed:[],cols:8,cw:256,ch:40};
const SS_BRANDS=[[/^maxima/i,'#ffffff','#e30613',1],[/^iki\b/i,'#e4002b','#ffffff',1],[/^norfa/i,'#00843d','#ffffff',1],[/^rimi/i,'#e30613','#ffffff',1],
  [/^lidl/i,'#0050aa','#fff000',1],[/^aib/i,'#e2001a','#ffffff',1],[/^circle ?k/i,'#e8501c','#ffffff',1],[/^viada/i,'#0a8a3c','#ffffff',1],
  [/^swedbank/i,'#ff6a13','#ffffff',1],[/^seb\b/i,'#60a31b','#ffffff',1],[/^luminor/i,'#1d1d2b','#ffffff',1],[/^euro ?vaist/i,'#0a7d5a','#ffffff',1],
  [/^camelia/i,'#7a2a8c','#ffffff',1],[/^gintarin/i,'#f2b705','#1b1b1b',1],[/^benu/i,'#00a14b','#ffffff',1],[/^senukai/i,'#f58220','#ffffff',1],
  [/^topo/i,'#e30613','#ffffff',1],[/pa[sš]tas/i,'#ffd100','#0b2a6b',0],[/^dnb/i,'#007272','#ffffff',1],[/^bit[eė]$/i,'#ffd400','#111111',1],[/^milda/i,'#e30613','#ffffff',0]];
const SS_MUTED=[['#1c2b3a','#f2e8cf'],['#2d3a2e','#f4f1de'],['#3b2a2a','#f6e8d0'],['#26323f','#ffffff'],['#4a3b2a','#fff3d6'],['#222222','#e8e8e8'],['#33262e','#ffe9ef'],['#1f3d3d','#e5fffa']];
const ssHash=s=>{let h=7;for(let i=0;i<s.length;i++)h=(Math.imul(h,31)+s.charCodeAt(i))|0;return Math.abs(h);};
const ssStyle=n=>{const b=SS_BRANDS.find(q=>q[0].test(n));if(b)return{bg:b[1],fg:b[2],glow:b[3]?.4:.25};const m=SS_MUTED[ssHash(n)%SS_MUTED.length];return{bg:m[0],fg:m[1],glow:.22};};
const SS_FONT=px=>`bold ${px}px Arial,Helvetica,sans-serif`;

function ssAtlas(list){
  const rows=Math.ceil(list.length/SS.cols),c=document.createElement('canvas');c.width=SS.cols*SS.cw;c.height=rows*SS.ch;
  const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';
  list.forEach((n,i)=>{const s=ssStyle(n),x0=(i%SS.cols)*SS.cw,y0=Math.floor(i/SS.cols)*SS.ch;
    g.fillStyle=s.bg;g.fillRect(x0,y0,SS.cw,SS.ch);g.fillStyle=s.fg;g.font=SS_FONT(26);
    const w=g.measureText(n).width;if(w>SS.cw-16)g.font=SS_FONT(Math.max(10,Math.floor(26*(SS.cw-16)/w)));
    g.fillText(n,x0+SS.cw/2,y0+SS.ch/2+1);});
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return{tex:t,rows};
}

const SS_OFF=.08;
const ssStill=o=>{const I=ssStill.I||(ssStill.I=new THREE.Matrix4());for(;o&&o!==worldGroup;o=o.parent){
  if(o.matrixAutoUpdate?o.position.lengthSq()||o.quaternion.w!==1||o.scale.x!==1||o.scale.y!==1||o.scale.z!==1:!o.matrix.equals(I))return false;}return !!o;};

// the wall spec of the part of the building that contains the point just inside the wall at (x, z)
const ssSpec=(rec,x,z,nx,nz)=>(rec.specs.find(c=>pip(x-nx*.4,z-nz*.4,c[0]))||rec.specs.reduce((a,c)=>Math.min(...c[0].map(v=>Math.hypot(v[0]-x,v[1]-z)))<Math.min(...a[0].map(v=>Math.hypot(v[0]-x,v[1]-z)))?c:a))[1];
// what stands more than 10 cm proud of each wall (balconies, porches, awnings, fascias, poles): rects [s0,s1,y0,y1,out,isFascia]
// in wall coordinates, from one pass over the town's merged meshes and the instanced shop details
function ssScan(walls){
  const cell=new Map(),C=64;
  for(const w of walls)for(let i=Math.floor(w.x0/C);i<=Math.floor(w.x1/C);i++)for(let j=Math.floor(w.z0/C);j<=Math.floor(w.z1/C);j++){const k=i*100003+j;let l=cell.get(k);if(!l)cell.set(k,l=[]);l.push(w);}
  const put=(w,sa,oa,ya,f)=>{let s0=1e9,s1=-1e9,o0=1e9,o1=-1e9,y0=1e9,y1=-1e9;
    for(let q=0;q<sa.length;q++){if(sa[q]<s0)s0=sa[q];if(sa[q]>s1)s1=sa[q];if(oa[q]<o0)o0=oa[q];if(oa[q]>o1)o1=oa[q];if(ya[q]<y0)y0=ya[q];if(ya[q]>y1)y1=ya[q];}
    if(o1>.1&&o0<1.8&&s1>-.3&&s0<w.L+.3&&y1>w.yb+1)w.rects.push([s0,s1,y0,y1,o1,f]);};
  const sa=[0,0,0],oa=[0,0,0],ya=[0,0,0],M=new THREE.Matrix4(),v=new THREE.Vector3();
  worldGroup.traverse(o=>{
    const fx=/^fx_(balc|shop|fascia|dorm)/.test(o.name);
    if(!o.isMesh||!o.geometry||o.name==='shopsigns'||o.isSkinnedMesh||!fx&&!ssStill(o))return;
    const g=o.geometry,P=g.attributes.position;if(!P||P.itemSize<3)return;
    if(fx){o.updateWorldMatrix(true,false);
      if(!g.boundingBox)g.computeBoundingBox();const bb=g.boundingBox;
      for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){if(o.isInstancedMesh){o.getMatrixAt(i,M);M.premultiply(o.matrixWorld);}else M.copy(o.matrixWorld);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const pts=[];
        for(let k=0;k<8;k++){v.set(k&1?bb.max.x:bb.min.x,k&2?bb.max.y:bb.min.y,k&4?bb.max.z:bb.min.z).applyMatrix4(M);pts.push([v.x,v.y,v.z]);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);z0=Math.min(z0,v.z);z1=Math.max(z1,v.z);}
        for(let j=Math.floor((x0-2)/C);j<=Math.floor((x1+2)/C);j++)for(let k=Math.floor((z0-2)/C);k<=Math.floor((z1+2)/C);k++)for(const w of cell.get(j*100003+k)||[])
          put(w,pts.map(q=>(q[0]-w.ax)*w.tx+(q[2]-w.az)*w.tz),pts.map(q=>(q[0]-w.ax)*w.nx+(q[2]-w.az)*w.nz),pts.map(q=>q[1]),/fascia/.test(o.name)?1:0);}
      return;}
    const I=g.index,n=(I?I.count:P.count)/3,A=P.array,st=P.itemSize;
    for(let t=0;t<n;t++){
      const a=(I?I.getX(t*3):t*3)*st,b=(I?I.getX(t*3+1):t*3+1)*st,c=(I?I.getX(t*3+2):t*3+2)*st;
      const l=cell.get(Math.floor((A[a]+A[b]+A[c])/3/C)*100003+Math.floor((A[a+2]+A[b+2]+A[c+2])/3/C));if(!l)continue;
      const ux=A[b]-A[a],uy=A[b+1]-A[a+1],uz=A[b+2]-A[a+2],vx=A[c]-A[a],vy=A[c+1]-A[a+1],vz=A[c+2]-A[a+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,m=Math.hypot(nx,ny,nz);if(!m||Math.abs(ny)/m>.85)continue;
      const flat=Math.abs(ny)/m<.2;
      const I3=[a,b,c];
      for(const w of l){let hit=false;
        for(let q=0;q<3;q++){const dx=A[I3[q]]-w.ax,dz=A[I3[q]+2]-w.az;sa[q]=dx*w.tx+dz*w.tz;oa[q]=dx*w.nx+dz*w.nz;ya[q]=A[I3[q]+1];if(oa[q]>.1&&oa[q]<1.8&&sa[q]>-.3&&sa[q]<w.L+.3)hit=true;}
        if(hit)put(w,sa,oa,ya,0);
        else if(flat&&(nx*w.nx+nz*w.nz)/m>.95&&Math.max(oa[0],oa[1],oa[2])<=.1&&Math.min(oa[0],oa[1],oa[2])>-1&&Math.max(sa[0],sa[1],sa[2])>0&&Math.min(sa[0],sa[1],sa[2])<w.L)
          {const lo=sa[0]<sa[1]?(sa[0]<sa[2]?0:2):(sa[1]<sa[2]?1:2),hi=sa[0]>sa[1]?(sa[0]>sa[2]?0:2):(sa[1]>sa[2]?1:2);
            w.faces.push([sa[lo],sa[hi],Math.min(ya[0],ya[1],ya[2]),Math.max(ya[0],ya[1],ya[2]),oa[lo],oa[hi]]);}}}});
}

function ssBuild(){
  const W=world;if(SS.mesh){worldGroup.remove(SS.mesh);SS.mesh.geometry.dispose();SS.mesh=null;}
  SS.placed=[];if(!W||!W.buildings)return;
  const grid=new Map(),CELL=32,key=(i,j)=>i*100003+j;
  for(const b of W.buildings)for(let i=Math.floor(b.mnx/CELL);i<=Math.floor(b.mxx/CELL);i++)for(let j=Math.floor(b.mnz/CELL);j<=Math.floor(b.mxz/CELL);j++){
    const k=key(i,j);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(b);}
  const near=(x,z,R)=>{const s=new Set();for(let i=Math.floor((x-R)/CELL);i<=Math.floor((x+R)/CELL);i++)for(let j=Math.floor((z-R)/CELL);j<=Math.floor((z+R)/CELL);j++)for(const b of grid.get(key(i,j))||[])s.add(b);return s;};
  const roadD=(x,z)=>{let d=1e9;for(const s of W.roadSegs(x,z)){if(s[4].cls>3)continue;const dx=s[2]-s[0],dz=s[3]-s[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/l2));d=Math.min(d,Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)-s[4].w/2);}return d;};
  const wallD=(b,x,z)=>{let d=1e9;for(let i=0;i<b.pts.length;i++){const p=b.pts[i],q=b.pts[(i+1)%b.pts.length],dx=q[0]-p[0],dz=q[1]-p[1],L2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/L2));d=Math.min(d,Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t));}return d;};
  // landmark models, the club's painted signs and the Baltic Petroleum front carry their own lettering
  const skip=new Set(),LM=new Set(['c2181','c8100','c2134','c3293','c5688','c5290','c7167','c2683','c2940','c2222','c92','c219','c171','c2159','c2158','c170','c19']);
  for(const r of FX.recs)if(LM.has(r.id))for(const b of near(r.pts[0][0],r.pts[0][1],8))if(b.pts===r.pts)skip.add(b);
  for(const q of[[55.3797531,23.1172891],[55.3798855,23.1179713],[55.3791313,23.1185534],[55.3726278,23.1208895],[55.3706917,23.1327616]]){
    const [x,z]=LL(q[0],q[1]),ib=W.inBuilding(x,z);if(ib)skip.add(ib);for(const b of near(x,z,12))if(wallD(b,x,z)<8)skip.add(b);}
  const shops=SHOPSIGNS_DATA.filter(s=>!/^baltic petroleum/i.test(s[0]));
  const count=new Map();for(const s of shops)count.set(s[0],(count.get(s[0])||0)+1);
  const names=[...count.keys()].sort((a,b)=>count.get(b)-count.get(a)).slice(0,800),cell=new Map(names.map((n,i)=>[n,i]));
  const {tex,rows}=ssAtlas(names);

  // the building the shop belongs to (the one its point is in, else the nearest outline) and its two walls that face the road best
  const jobs=[],walls=[];
  for(const [name,sx,sz] of shops){
    let b=W.inBuilding(sx,sz),bd=0;
    if(!b){bd=25;for(const c of near(sx,sz,25)){const d=wallD(c,sx,sz);if(d<bd){bd=d;b=c;}}}
    if(!b||skip.has(b))continue;
    const rec=FX.recs.find(r=>r.pts===b.pts);if(!rec||!rec.specs||!rec.specs.length)continue;
    const ws=[];
    for(let i=0;i<b.pts.length;i++){const p=b.pts[i],q=b.pts[(i+1)%b.pts.length],dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz);if(L<3)continue;
      let nx=dz/L,nz=-dx/L;const mx=p[0]+dx/2,mz=p[1]+dz/2;
      if(W.inBuilding(mx+nx*.5,mz+nz*.5)){nx=-nx;nz=-nz;if(W.inBuilding(mx+nx*.5,mz+nz*.5))continue;}
      if(W.inBuilding(mx+nx*1.5,mz+nz*1.5))continue;
      const sp=ssSpec(rec,mx,mz,nx,nz),tx=nz,tz=-nx,ccw=dx*tx+dz*tz>0,A=ccw?p:q;
      ws.push({b,rec,i,p,q,L,nx,nz,tx,tz,ax:A[0],az:A[1],sp,yb:sp.yb||0,rev:!ccw,cost:roadD(mx+nx*2,mz+nz*2)+wallD({pts:[p,q]},sx,sz)*.05-L*.02,rects:[],faces:[],
        x0:Math.min(p[0],q[0])-2,x1:Math.max(p[0],q[0])+2,z0:Math.min(p[1],q[1])-2,z1:Math.max(p[1],q[1])+2});}
    ws.sort((a,c)=>a.cost-c.cost);const pick=ws.slice(0,2);if(!pick.length)continue;
    for(const w of pick)walls.push(w);jobs.push({name,sx,sz,pick});}
  ssScan(walls);

  const pos=[],nor=[],uv=[],gl=[],idx=[],K=typeof KIT!=='undefined'?KIT:{};
  const solid=(w,s0,s1,y0,y1)=>{let n=0;for(let i=0;i<5;i++)for(let j=0;j<3;j++){const ps=s0+(s1-s0)*i/4,py=y0+(y1-y0)*j/2;if(w.faces.some(f=>f[0]<=ps&&f[1]>=ps&&f[2]<=py&&f[3]>=py))n++;}return n>=13;};
  const free=(w,s0,s1,y0,y1)=>solid(w,s0,s1,y0,y1)&&!w.rects.some(r=>r[1]>s0-.12&&r[0]<s1+.12&&r[3]>y0-.08&&r[2]<y1+.08);
  for(const {name,sx,sz,pick} of jobs){
    let done=null;
    for(const w of pick){
      const L=w.L;
      let pref=(sx-w.ax)*w.tx+(sz-w.az)*w.tz;
      const Kd=((K[w.rec.id]||{}).door||[]).filter(d=>d.e===w.i);
      if(Kd.length){const at=[].concat(Kd[0].at==null?.5:Kd[0].at)[0],f=w.rev?1-at:at;pref=(w.p[0]+(w.q[0]-w.p[0])*f-w.ax)*w.tx+(w.p[1]+(w.q[1]-w.p[1])*f-w.az)*w.tz;}
      const gAt=s=>GY(w.ax+w.tx*s+w.nx*.5,w.az+w.tz*s+w.nz*.5);
      for(const D of Kd)for(const a of[].concat(D.at==null?.5:D.at)){const f=w.rev?1-a:a,ds=(w.p[0]+(w.q[0]-w.p[0])*f-w.ax)*w.tx+(w.p[1]+(w.q[1]-w.p[1])*f-w.az)*w.tz;w.rects.push([ds-1,ds+1,yb,gAt(ds)+2.4,.05,0]);}
      const pc=Math.max(1,Math.min(L-1,pref)),sp=ssSpec(w.rec,w.ax+w.tx*pc+w.nx*.4,w.az+w.tz*pc+w.nz*.4,w.nx,w.nz),yb=sp.yb||0,top=(sp.y0||0)+sp.h,v1=Math.max(1,Math.round((top-yb)/3)),fh=(top-yb)/v1;
      const wide=Math.min(6.6,L-.6,(1.6+.32*name.length)*1.2),tries=[];
      for(const f of w.rects)if(f[5]&&f[1]-f[0]>2.6&&f[1]-f[0]<L+.8)if(Math.min(f[3]-.08,top-.05)-f[2]-.08>.45)tries.push({fas:f,y0:f[2]+.08,y1:Math.min(f[3]-.08,top-.05),off:f[4]+.04});
      for(let k=1;k<v1;k++)tries.push({y0:yb+k*fh-.2*fh+.06,y1:yb+k*fh+.2*fh-.06,off:SS_OFF});
      tries.push({y0:top-.2*fh+.06,y1:top-.08,off:SS_OFF});
      for(const T of tries){
        let wd=wide;
        for(let pass=0;pass<5&&!done;pass++){
          const hh0=Math.min(wd*SS.ch/SS.cw,T.y1-T.y0),ww=T.fas?Math.min(wd,hh0*6.4,T.fas[1]-T.fas[0]-.6):hh0*6.4;if(ww<2)break;
          if(T.y0>Math.max(gAt(pref),yb)+4.2)break;
          const hh=ww*SS.ch/SS.cw,yc=(T.y0+T.y1)/2,s0=(T.fas?T.fas[0]:0)+ww/2+.3,s1=(T.fas?T.fas[1]:L)-ww/2-.3;if(s1<s0)break;
          const base=Math.max(s0,Math.min(s1,pref));let best=null;
          for(let d=0;d<=s1-s0+.01&&best==null;d+=.25)for(const sg of d?[-1,1]:[1]){const s=base+sg*d;if(s<s0||s>s1)continue;
            if(T.fas||free(w,s-ww/2,s+ww/2,yc-hh/2,yc+hh/2)){best=s;break;}}
          if(best!=null){let off=T.off;if(!T.fas){const q=[];for(const du of[-.4,0,.4])for(const dv of[-.4,0,.4]){const ps=best+du*ww,py=yc+dv*hh;let o=-9;for(const f of w.faces)if(f[0]<=ps&&f[1]>=ps&&f[2]<=py&&f[3]>=py){const e=f[4]+(f[5]-f[4])*(f[1]>f[0]?(ps-f[0])/(f[1]-f[0]):0);if(e>o)o=e;}if(o>-9)q.push(o);}
              if(q.length>4)off=q.sort((a,b)=>a-b)[q.length>>1]+.06;}
            const cx=w.ax+w.tx*best+w.nx*off,cz=w.az+w.tz*best+w.nz*off;
            if(!SS.placed.some(q=>Math.hypot(q.x-cx,q.z-cz)<2.5&&Math.abs(q.y-yc)<2))done={w,cx,cz,yc,ww,hh};
            break;}
          wd*=.85;}
        if(done)break;}
      if(done)break;}
    if(!done)continue;
    const {w,cx,cz,yc,ww,hh}=done,c=cell.get(name),tx=w.tx,tz=w.tz,nx=w.nx,nz=w.nz,u0=(c%SS.cols)/SS.cols,u1=u0+1/SS.cols,v1=1-Math.floor(c/SS.cols)/rows,v0=v1-1/rows,i0=pos.length/3,g=ssStyle(name).glow;
    for(const [s,u] of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(cx+tx*s*ww/2,yc+u*hh/2,cz+tz*s*ww/2);nor.push(nx,0,nz);gl.push(g);}
    uv.push(u0,v0,u1,v0,u1,v1,u0,v1);idx.push(i0,i0+1,i0+2,i0,i0+2,i0+3);
    SS.placed.push({name,x:cx,z:cz,y:yc,w:ww,h:hh,nx,nz,b:w.b,id:w.rec.id,wall:w.i,yb:w.yb});
  }
  if(!pos.length)return;
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('glow',new THREE.Float32BufferAttribute(gl,1));geo.setIndex(idx);geo.computeBoundingSphere();
  const m=new THREE.MeshLambertMaterial({map:tex});
  m.customProgramCacheKey=()=>'shopsigns';
  m.onBeforeCompile=sh=>{sh.uniforms.uNight=ENV.night;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float glow;varying float vGl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGl=glow;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;varying float vGl;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uNight*vGl;');};
  SS.mesh=new THREE.Mesh(geo,m);SS.mesh.name='shopsigns';SS.mesh.frustumCulled=false;worldGroup.add(SS.mesh);
}
{const l2=landmarks2;landmarks2=function(){l2();ssBuild();};}
