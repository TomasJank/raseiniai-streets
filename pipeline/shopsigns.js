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
  const pos=[],nor=[],uv=[],gl=[],idx=[];
  for(const [name,sx,sz] of shops){
    const own=W.inBuilding(sx,sz),cand=own?[own]:[...near(sx,sz,25)];
    let best=null;
    for(const b of cand){if(skip.has(b))continue;
      for(let i=0;i<b.pts.length;i++){const p=b.pts[i],q=b.pts[(i+1)%b.pts.length],dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz);if(L<3)continue;
        const t=Math.max(0,Math.min(1,((sx-p[0])*dx+(sz-p[1])*dz)/(L*L))),d=Math.hypot(sx-p[0]-dx*t,sz-p[1]-dz*t);if(d>=25)continue;
        let nx=dz/L,nz=-dx/L;const mx=p[0]+dx*.5,mz=p[1]+dz*.5;
        if(W.inBuilding(mx+nx*.5,mz+nz*.5)){nx=-nx;nz=-nz;if(W.inBuilding(mx+nx*.5,mz+nz*.5))continue;}
        const cost=roadD(mx+nx*2,mz+nz*2)+d*.5;
        if(!best||cost<best.cost)best={cost,b,p,dx,dz,L,nx,nz,t};}}
    if(!best)continue;
    const {b,p,dx,dz,L,nx,nz}=best;
    const glo=Math.min(...b.pts.map(q=>GY(q[0],q[1]))),eave=b.top<7?b.top*.6:b.top,lo=2.5,hi=b.top<7?eave-.1:b.kind==='house'||b.kind==='shed'?2.85:3.3;
    let w=Math.max(.96,Math.min(6.6,L-.8,(1.6+.32*name.length)*1.2));
    if(w*SS.ch/SS.cw>hi-lo)w=(hi-lo)*SS.cw/SS.ch;
    if(w<2)continue;
    const h=w*SS.ch/SS.cw,half=w/2/L,t=Math.max(half,Math.min(1-half,best.t));
    const cx=p[0]+dx*t+nx*.06,cz=p[1]+dz*t+nz*.06;
    if(W.inBuilding(cx+nx*1.5,cz+nz*1.5)||SS.placed.some(q=>Math.hypot(q.x-cx,q.z-cz)<2.5))continue;
    const y=Math.max(glo,GY(cx,cz)-.4)+(lo+hi)/2;
    const tx=nz,tz=-nx,c=cell.get(name),u0=(c%SS.cols)/SS.cols,u1=u0+1/SS.cols,v1=1-Math.floor(c/SS.cols)/rows,v0=v1-1/rows,i0=pos.length/3,g=ssStyle(name).glow;
    for(const [s,u] of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(cx+tx*s*w/2,y+u*h/2,cz+tz*s*w/2);nor.push(nx,0,nz);gl.push(g);}
    uv.push(u0,v0,u1,v0,u1,v1,u0,v1);idx.push(i0,i0+1,i0+2,i0,i0+2,i0+3);
    SS.placed.push({name,x:cx,z:cz,y,w,h,nx,nz,b});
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
{const bc=buildClub;buildClub=function(){bc();ssBuild();};}
