// ---------- bldg2: Lithuanian wall clutter near the camera, weathering in the wall shader (add_bldg2.py) ----------
// Address plates (blue, white street name over the number; no OSM addresses exist, so numbers run along each street: odd one side, even the
// other), door canopies and lamps, meter cabinets, gas pipes, satellite dishes, air conditioners; flats get numbered entrances (canopy, door,
// intercom, lamp, a bicycle) and contents on the facades step's balconies (glazing, laundry, planters, dishes).
// Eight InstancedMeshes in all, each holding only what stands within B2.R of the camera (refilled from a 100 m grid when the camera has
// moved 6 m), shrinking to nothing between B2.F and B2.R. Off on PHONE (not built). Meshes drop at perf level >= B2.lvM (2: draw calls, the CPU step), the wall weathering at >= B2.lvW (1: pixel ALU, the fill-rate step).
// Weathering wraps the wall material's onBeforeCompile: a darker damp band along the plinth (north walls and rain more), dirt streaks under
// window sills, moss on north roofs, rust streaks on tin roofs, faded paint on plank walls.
const B2={on:!PHONE&&window.__B2!==false,R:100,F:78,C:100,lvM:2,lvW:1,grid:new Map(),m:[],at:null,lv:-1,n:{},mask:[],tex:null,share:{value:0}};
const B2U={b2Q:{get value(){return B2.on&&!(typeof PERF!=='undefined'&&PERF.level>=B2.lvW)?1:0;}},b2Wet:ENV.wet,b2Share:B2.share};
const B2_STR=22,B2_CAP=[1800,5000,1500,600,1200,1400,900,200];
const [B2_PLATE,B2_BOX,B2_CYL,B2_DISH,B2_CANOPY,B2_LAMP,B2_GLAZE,B2_RING]=[0,1,2,3,4,5,6,7];
const B2_WOOD=[[.40,.27,.17],[.55,.42,.28],[.32,.22,.15]],B2_TIN=[[.5,.52,.54],[.42,.44,.46]],B2_PAINT=[[.22,.36,.26],[.46,.22,.16],[.2,.3,.5],[.9,.9,.88]],B2_CONC=[[.62,.62,.6],[.55,.55,.53]];
const B2_DISHC=[[.88,.88,.86],[.55,.56,.58],[.72,.58,.42],[.3,.3,.32]],B2_CLOTH=[[.9,.9,.88],[.85,.45,.5],[.35,.5,.8],[.9,.75,.25],[.4,.65,.4],[.8,.3,.25]];
const b2H=(s,k)=>hash(s+k);
const b2Pick=(a,h)=>a[Math.floor(h*a.length)%a.length];

// local box/prism geometries (vertex colours, unit size, origin at the wall plane unless noted)
function b2Geo(k){
  const B=fdB();
  if(k===B2_BOX)fdBox(B,-.5,.5,-.5,.5,-.5,.5,[1,1,1]);
  else if(k===B2_CYL){const N=10,c=[1,1,1];for(let j=0;j<N;j++){const a0=j/N*Math.PI*2,a1=(j+1)/N*Math.PI*2,x0=Math.cos(a0)*.5,z0=Math.sin(a0)*.5,x1=Math.cos(a1)*.5,z1=Math.sin(a1)*.5;
      const q=[[x0,-.5,z0],[x1,-.5,z1],[x1,.5,z1],[x0,.5,z0]],n0=[Math.cos(a0),0,Math.sin(a0)],n1=[Math.cos(a1),0,Math.sin(a1)];
      for(const[i,n]of[[0,n0],[1,n1],[2,n1],[0,n0],[2,n1],[3,n0]]){B.pos.push(...q[i]);B.col.push(...c);B.nor.push(...n);}}}
  else if(k===B2_RING){const N=12,M=6,r=.5-.07,t=.07,P=(i,j)=>{const a=i/N*Math.PI*2,b=j/M*Math.PI*2,R=r+t*Math.cos(b);return[R*Math.cos(a),t*Math.sin(b),R*Math.sin(a),Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];};
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];
      for(const x of[0,1,2,0,2,3]){B.pos.push(q[x][0],q[x][1],q[x][2]);B.nor.push(q[x][3],q[x][4],q[x][5]);B.col.push(1,1,1);}}}
  else if(k===B2_CANOPY){const top=[[-.5,0,0],[.5,0,0],[.5,-.1,1],[-.5,-.1,1]],bot=top.map(p=>[p[0],p[1]-.1,p[2]]),c=[1,1,1];
    const quad=(a,b,d,e)=>{for(const p of[a,b,d,a,d,e]){B.pos.push(...p);B.col.push(...c);}};
    quad(top[0],top[3],top[2],top[1]);quad(bot[0],bot[1],bot[2],bot[3]);quad(top[3],bot[3],bot[2],top[2]);quad(top[0],bot[0],bot[3],top[3]);quad(top[1],top[2],bot[2],bot[1]);
    B.nor=null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(B.col,3));g.computeVertexNormals();return g;}
  else if(k===B2_LAMP){fdBox(B,-.07,.07,-.14,.14,0,.03,[.22,.22,.22]);fdBox(B,-.055,.055,-.1,.1,.03,.13,[1,.97,.88]);fdBox(B,-.065,.065,.1,.13,.03,.14,[.2,.2,.2]);fdBox(B,-.065,.065,-.13,-.1,.03,.14,[.2,.2,.2]);
    const g=fdGeo(B),n=B.pos.length/3,a=new Float32Array(n);for(let i=36;i<72;i++)a[i]=1;g.setAttribute('glow',new THREE.BufferAttribute(a,1));return g;}
  else if(k===B2_DISH){const N=14,R=.5,D=.14,P=(r,a)=>[Math.cos(a)*r*R,Math.sin(a)*r*R,D*r*r],c=[.92,.92,.92];
    for(let i=0;i<4;i++)for(let j=0;j<N;j++){const r0=i/4,r1=(i+1)/4,a0=j/N*Math.PI*2,a1=(j+1)/N*Math.PI*2,q=[P(r0,a0),P(r1,a0),P(r1,a1),P(r0,a1)];
      for(const x of[0,1,2,0,2,3]){B.pos.push(...q[x]);B.col.push(...c);}}
    const g0=new THREE.BufferGeometry();g0.setAttribute('position',new THREE.Float32BufferAttribute(B.pos,3));g0.setAttribute('color',new THREE.Float32BufferAttribute(B.col,3));g0.computeVertexNormals();
    const A=fdB();fdBox(A,-.015,.015,-.5,.0,.12,.15,[.3,.3,.3]);fdBox(A,-.04,.04,-.04,.04,.26,.32,[.3,.3,.3]);fdBox(A,-.012,.012,-.01,.01,.12,.28,[.3,.3,.3]);
    const g1=fdGeo(A),p=[...g0.attributes.position.array,...g1.attributes.position.array],co=[...g0.attributes.color.array,...g1.attributes.color.array];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(co,3));g.computeVertexNormals();return g;}
  else if(k===B2_GLAZE){const fr=[.9,.9,.88],gl=[.52,.64,.72],x=[-.5,-.167,.167,.5];
    fdBox(B,-.5,.5,.99,1.05,1.12,1.2,fr);fdBox(B,-.5,.5,2.44,2.5,1.12,1.2,fr);
    for(const xi of x)fdBox(B,xi-.015,xi+.015,1.0,2.5,1.12,1.2,fr);
    for(let i=0;i<3;i++)fdBox(B,x[i]+.015,x[i+1]-.015,1.05,2.44,1.15,1.17,gl);
    for(const s of[-.5,.5]){fdBox(B,s-.012,s+.012,1.0,2.5,0,1.2,fr);}
    return fdGeo(B);}
  return fdGeo(B);
}
function b2Part(){const g=new THREE.BufferGeometry(),pos=[],uv=[],part=[],nor=[];
  for(const[y0,y1,p]of[[.17,.5,0],[-.5,.17,1]])for(const[x,y,u,v]of[[-.5,y0,0,0],[.5,y0,1,0],[.5,y1,1,1],[-.5,y1,0,1]]){pos.push(x,y,0);nor.push(0,0,1);uv.push(u,v);part.push(p);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('part',new THREE.Float32BufferAttribute(part,1));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);return g;}

function b2Mat(k){
  const m=new THREE.MeshLambertMaterial(k===B2_PLATE?{map:B2.tex}:{vertexColors:true});
  if(k===B2_DISH)m.side=THREE.DoubleSide;
  m.customProgramCacheKey=()=>'bldg2_'+k;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,B2U);sh.uniforms.b2F={value:new THREE.Vector2(B2.F,B2.R)};sh.uniforms.uNight=ENV.night;
    const pl=k===B2_PLATE,lamp=k===B2_LAMP;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 b2F;attribute float aH;varying float vH;'+(pl?'attribute vec4 aN,aD;attribute float part;':'')+(lamp?'attribute float glow;varying float vG;':''))
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed*=1.-smoothstep(b2F.x,b2F.y,distance(instanceMatrix[3].xyz,cameraPosition));vH=aH;'+(lamp?'vG=glow;':''));
    if(pl)sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 r=part<.5?aN:aD;vMapUv=mix(r.xy,r.zw,uv);}');
    if(lamp)sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight,b2Share;varying float vH;varying float vG;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.82,.5)*.9*vG*uNight*step(vH,b2Share);');};
  return m;}

// ---- placement ----
const B2_V=new THREE.Vector3(),B2_Q=new THREE.Quaternion(),B2_E=new THREE.Euler(),B2_S=new THREE.Vector3(),B2_M=new THREE.Matrix4();
function b2Put(k,x,y,z,yaw,s,c,o){
  o=o||{};B2_E.set(o.p||0,yaw,o.r||0,'YXZ');B2_Q.setFromEuler(B2_E);B2_M.compose(B2_V.set(x,y,z),B2_Q,B2_S.set(s[0],s[1],s[2]));
  const r=new Float32Array(29);r.set(B2_M.elements);r.set(c||[1,1,1],16);r[19]=o.h!=null?o.h:hash(x.toFixed(2)+z.toFixed(2));if(o.n){r.set(o.n,20);r.set(o.d,24);}r[28]=k;
  const key=Math.floor(x/B2.C)*65536+Math.floor(z/B2.C);let l=B2.grid.get(key);if(!l)B2.grid.set(key,l=[]);l.push(r);B2.n[k]=(B2.n[k]||0)+1;}
const b2F=(x,z,nx,nz)=>({x,z,nx,nz,tx:nz,tz:-nx,yaw:Math.atan2(nx,nz)});
const b2At=(F,s,o)=>[F.x+F.tx*s+F.nx*o,F.z+F.tz*s+F.nz*o];
// a box on the wall: s along it, bottom h over the ground g, w x hh x d (d out of the wall)
function b2Box(F,s,g,h,w,hh,d,c){const[x,z]=b2At(F,s,d/2+.004);b2Put(B2_BOX,x,g+h+hh/2,z,F.yaw,[w,hh,d],c);}
function b2Mask(F,s,w,d){const[x,z]=b2At(F,s,d/2);B2.mask.push([x,z,w/2+.1,d/2+.1,Math.atan2(-F.tz,F.tx)]);}
const b2Free=(x,z)=>!world.inBuilding(x,z);

function b2Edges(p0){
  const p=polyArea(p0)>0?p0.slice().reverse():p0,n=p.length,E=[];
  for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<3)continue;
    const e={a,L,ux:dx/L,uz:dz/L,nx:-dz/L,nz:dx/L};const mx=a[0]+dx/2+e.nx*.6,mz=a[1]+dz/2+e.nz*.6;if(world.inBuilding(mx,mz))continue;E.push(e);}
  return E;}
const b2EF=(e,s)=>b2F(e.a[0]+e.ux*s,e.a[1]+e.uz*s,e.nx,e.nz);

function b2Canopy(F,s,w,dep,y,c){const[x,z]=b2At(F,s,.01);b2Put(B2_CANOPY,x,y,z,F.yaw,[w,1,dep],c);}
function b2Lamp(F,s,y,h){const[x,z]=b2At(F,s,.01);b2Put(B2_LAMP,x,y,z,F.yaw,[1,1,1],[1,1,1],{h});}
function b2Dish(F,s,y,h,c){const[x,z]=b2At(F,s,.3),d=Math.atan2(Math.sin(.357-F.yaw),Math.cos(.357-F.yaw)),yaw=F.yaw+Math.max(-.6,Math.min(.6,d));
  b2Put(B2_DISH,x,y,z,yaw,[.5+.4*h,.5+.4*h,.5+.4*h],c,{p:-.45});
  const[x2,z2]=b2At(F,s,.15);b2Put(B2_CYL,x2,y-.05,z2,F.yaw,[.04,.3,.04],[.4,.4,.4],{p:Math.PI/2});}
function b2Bike(F,s,g,c){
  for(const d of[-.42,.42]){const[x,z]=b2At(F,s+d,.35);b2Put(B2_RING,x,g+.34,z,F.yaw,[.68,.68,.68],[.12,.12,.12],{p:Math.PI/2});}
  const[x,z]=b2At(F,s,.35);
  b2Put(B2_BOX,x,g+.56,z,F.yaw,[.78,.03,.03],c);
  const[xs,zs]=b2At(F,s-.18,.35);b2Put(B2_BOX,xs,g+.76,zs,F.yaw,[.18,.04,.05],[.1,.1,.1]);
  const[xh,zh]=b2At(F,s+.38,.35);b2Put(B2_BOX,xh,g+.78,zh,F.yaw,[.04,.04,.4],[.12,.12,.12]);
  B2.mask.push([x,z,.55,.35,Math.atan2(-F.tz,F.tx)]);}

// number text per street: odd on the left, even on the right, in order along the street. 'sites' = {x,z,F,y,street}
function b2Number(sites){
  const by=new Map();for(const q of sites){if(!q.street)continue;let l=by.get(q.street);if(!l)by.set(q.street,l=[]);l.push(q);}
  for(const[,l]of by){let cx=0,cz=0;for(const q of l){cx+=q.x;cz+=q.z;}cx/=l.length;cz/=l.length;
    let sxx=0,szz=0,sxz=0;for(const q of l){const dx=q.x-cx,dz=q.z-cz;sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz;}
    const th=.5*Math.atan2(2*sxz,sxx-szz),ax=Math.cos(th),az=Math.sin(th);
    for(const q of l){q.ps=(q.x-cx)*ax+(q.z-cz)*az;q.side=(q.x-cx)*-az+(q.z-cz)*ax>0?0:1;}
    for(const side of[0,1]){const L=l.filter(q=>q.side===side).sort((a,b)=>a.ps-b.ps);let n=side?2:1;
      for(const q of L){const sk=b2H(q.street,Math.round(q.ps)+'k');q.num=n+(sk<.1?2:0);n=q.num+2;if(sk>.93)q.num+='A';}}}}

function b2Atlas(plates,extra){
  const names=[...new Set([...plates.map(q=>q.street),'Laiptinė'])],nums=[...new Set([...plates.map(q=>String(q.num)),...extra])];
  const W=1024,cw=256,dw=128,rN=Math.ceil(names.length/4),rD=Math.ceil(nums.length/8),hN=50,hD=51,H=rN*hN+rD*hD,c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';const cell=new Map(),blue='#0b3f95';
  const draw=(t,x,y,w,h,font,fit)=>{g.fillStyle=blue;g.fillRect(x,y,w,h);g.strokeStyle='#e8eef8';g.lineWidth=3;g.strokeRect(x+3,y+3,w-6,h-6);g.fillStyle='#fff';g.font=font(fit);
    const m=g.measureText(t).width;if(m>w-18)g.font=font(fit*(w-18)/m);g.fillText(t,x+w/2,y+h/2+1);};
  const rect=(x,y,w,h)=>[(x+1)/W,1-(y+h-1)/H,(x+w-1)/W,1-(y+1)/H];
  names.forEach((t,i)=>{const x=(i%4)*cw,y=Math.floor(i/4)*hN;draw(t,x,y,cw,hN,s=>`bold ${s}px Arial,Helvetica,sans-serif`,30);cell.set('n'+t,rect(x,y,cw,hN));});
  nums.forEach((t,i)=>{const x=(i%8)*dw,y=rN*hN+Math.floor(i/8)*hD;draw(t,x,y,dw,hD,s=>`bold ${s}px Arial,Helvetica,sans-serif`,42);cell.set('d'+t,rect(x,y,dw,hD));});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;B2.tex=t;return cell;}

function b2Build(W){
  B2.grid.clear();B2.n={};B2.mask=[];B2.plates=[];if(!W||!W.buildings||!FX.recs)return;
  const recs=new Map(FX.recs.map(r=>[r.pts,r])),dby=new Map();
  if(typeof YP!=='undefined')for(const d of YP.doors)if(d.kind==='house'&&d.b){let l=dby.get(d.b);if(!l)dby.set(d.b,l=[]);l.push(d);}
  const roadD=(x,z)=>{let d=1e9;for(const s of W.roadSegs(x,z)){if(s[4].cls>3)continue;const dx=s[2]-s[0],dz=s[3]-s[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/l2));d=Math.min(d,Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)-s[4].w/2);}return d;};
  const sites=[],ss=typeof SS!=='undefined'?SS.placed:[];
  for(const b of W.buildings){
    const r=recs.get(b.pts);if(!r)continue;const sp=r.specs[0][1];if(!sp||sp.roofOnly||sp.tops||sp.skel)continue;
    const kind=b.kind;if(kind!=='house'&&kind!=='apartments'&&kind!=='commercial')continue;
    if(typeof KIT!=='undefined'&&KIT[r.id]&&kind==='commercial')continue;
    const id=r.id,ty=typeof HT!=='undefined'?HT.get(id):null,eave=(sp.y0||0)+sp.h,E=b2Edges(b.pts);if(!E.length)continue;
    const door=(dby.get(b)||[])[0];
    // the front edge: the one with the door, else the one facing the nearest road
    let fe=null,sd=0;
    if(door){let bd=1e9;for(const e of E){const t=(door.x-e.a[0])*e.ux+(door.z-e.a[1])*e.uz,d=Math.hypot(door.x-e.a[0]-e.ux*t,door.z-e.a[1]-e.uz*t);if(d<bd&&t>0&&t<e.L){bd=d;fe=e;sd=t;}}if(bd>.6)fe=null;}
    if(!fe){let bc=1e9;for(const e of E){const c=roadD(e.a[0]+e.ux*e.L/2+e.nx*2,e.a[1]+e.uz*e.L/2+e.nz*2)-e.L*.05;if(c<bc){bc=c;fe=e;}}sd=fe.L/2;}
    const side=b2H(id,'side')<.5?-1:1;
    if(kind==='apartments'){
      if(sp.h<5)continue;
      const e=E.filter(q=>q.L>=9).sort((a,b)=>roadD(a.a[0]+a.ux*a.L/2+a.nx*2,a.a[1]+a.uz*a.L/2+a.nz*2)-roadD(b.a[0]+b.ux*b.L/2+b.nx*2,b.a[1]+b.uz*b.L/2+b.nz*2))[0];
      if(!e)continue;
      const n=Math.max(1,Math.min(7,Math.round(e.L/11))),pitch=e.L/n;
      for(let i=0;i<n;i++){const s=(i+.5)*pitch,F=b2EF(e,s),g=GY(F.x,F.z),base=g+.2,ci=Math.floor(b2H(id,'ec')*B2_CONC.length);
        b2Canopy(F,0,2.5,1.25,base+2.4,B2_CONC[ci]);
        b2Box(F,0,base,0,1.5,2.2,.04,[.82,.82,.8]);b2Box(F,0,base,0,1.3,2.1,.07,[.3,.32,.34]);
        b2Box(F,side*1.0,base,1.1,.14,.22,.05,[.55,.57,.6]);
        b2Lamp(F,-side*1.0,base+2.1,b2H(id,'el'+i));
        sites.push({x:F.x,z:F.z,F,s:side*-1.15,y:base+1.9,ent:i+1,street:null});
        if(b2H(id,'bk'+i)<.3){b2Bike(F,2.1*side,g,[.5,.15,.15]);}
      }
      const F=b2EF(e,.9);sites.push({x:F.x,z:F.z,F,s:0,y:GY(F.x,F.z)+2.3,street:null,addr:1});
      continue;
    }
    // houses and shops
    const house=kind==='house';
    if(sp.h<2.6)continue;
    const F0=b2EF(fe,sd),g0=GY(F0.x,F0.z),base=g0+(door?.3:0);
    // plate beside the door, else at the corner nearest the door-less front's end
    if(door&&sp.h+(sp.y0||0)-g0>3){
      const w=door.w;
      if(b2H(id,'cn')<(ty==='w'?.45:ty==='n'?.6:ty==='s'?.35:.3)&&eave-base>2.75){
        const c=ty==='n'?b2Pick(B2_PAINT.concat(B2_TIN),b2H(id,'cc')):ty==='w'?b2Pick(B2_WOOD,b2H(id,'cc')):b2Pick(B2_TIN.concat(B2_CONC,B2_WOOD),b2H(id,'cc'));
        b2Canopy(F0,0,w+.75,.85,base+2.3,c);}
      if(b2H(id,'dl')<.7&&eave-base>2.3)b2Lamp(F0,-side*(w/2+.38),base+1.9,b2H(id,'dh'));
      const sc=(sd<fe.L/2?fe.L-.62:.62)-sd;if(Math.abs(sc)>w/2+.9)sites.push({x:F0.x,z:F0.z,F:F0,s:sc,y:Math.min(g0+2.15,eave-.35),street:null});
      if(b2H(id,'mt')<.5&&sd>w/2+2.2){const Fm=F0,s=-side*(w/2+1.7),[mx,mz]=b2At(Fm,s,.15);if(b2Free(mx+Fm.nx*.5,mz+Fm.nz*.5)){
        b2Put(B2_BOX,mx,GY(mx,mz)+.55,mz,Fm.yaw,[.42,1.0,.24],[.62,.64,.64]);b2Mask(Fm,s,.42,.3);}}
    }else if(!door){
      const s=Math.min(.8,fe.L/2-.2),F=b2EF(fe,s);if(!ss.some(q=>Math.hypot(q.x-F.x,q.z-F.z)<3))sites.push({x:F.x,z:F.z,F,s:0,y:GY(F.x,F.z)+2.05,street:null});
    }
    // gas pipe up a corner of the front wall
    const gs=sd>fe.L/2?fe.L-.7:.7;
    if(house&&b2H(id,'gs')<.22&&fe.L>6&&Math.abs(gs-sd)>=1.8){const s=gs,F=b2EF(fe,s),g=GY(F.x,F.z),top=Math.min(eave-.4,g+2.6),[px,pz]=b2At(F,0,.06);
      b2Put(B2_CYL,px,(g+top)/2,pz,F.yaw,[.06,top-g,.06],[.9,.74,.1]);
      const dir=s<fe.L/2?1:-1,[hx,hz]=b2At(F,dir*.7,.06);b2Put(B2_CYL,hx,top,hz,F.yaw,[.06,1.4,.06],[.9,.74,.1],{r:Math.PI/2});
      b2Box(F,0,g,.15,.14,.2,.1,[.8,.62,.1]);B2.mask.push([px,pz,.12,.12,0]);}
    // dish on a south wall (normal toward +z)
    const dp=ty==='s'?.4:ty==='w'?.3:ty==='n'?.2:house?.3:.12;
    if(b2H(id,'ds')<dp){const S=E.filter(q=>q.nz>.5&&q.L>3.5).sort((a,b)=>b.L-a.L)[0];
      if(S){const s=b2H(id,'dsp')<.5?.6:S.L-.6,F=b2EF(S,s),y=Math.min(GY(F.x,F.z)+2.9,eave-.55);if(y>GY(F.x,F.z)+2)b2Dish(F,0,y,b2H(id,'dz'),b2Pick(B2_DISHC,b2H(id,'dc')));}}
    // air conditioner on shops and newer houses
    if((kind==='commercial'?.55:ty==='n'?.14:0)>b2H(id,'ac')){const F=b2EF(fe,Math.min(fe.L-1,Math.max(1,sd+(door?(side*3):0)))),g=GY(F.x,F.z);
      if(eave-g>3.2){b2Box(F,0,g,2.35,.78,.5,.26,[.92,.92,.9]);b2Box(F,0,g,2.45,.5,.3,.27,[.35,.37,.4]);}}
  }
  // numbers
  for(const q of sites)for(const d of[3.5,14,26]){const[ox,oz]=b2At(q.F,0,d);if(q.street=W.street(ox,oz))break;}
  const addr=sites.filter(q=>!q.ent&&q.street);b2Number(addr);
  B2.addr=addr.map(q=>[q.street,q.num,q.side]);
  const ents=sites.filter(q=>q.ent);
  const cell=b2Atlas(addr,['1','2','3','4','5','6','7']);
  for(const q of addr){const[x,z]=b2At(q.F,q.s,.015),n=cell.get('n'+q.street),d=cell.get('d'+String(q.num));
    b2Put(B2_PLATE,x,q.y,z,q.F.yaw,[.52,.3,1],[1,1,1],{n,d});}
  for(const q of ents){const[x,z]=b2At(q.F,q.s,.015);b2Put(B2_PLATE,x,q.y,z,q.F.yaw,[.34,.32,1],[1,1,1],{n:cell.get('nLaiptinė'),d:cell.get('d'+q.ent)});}
  // balcony contents on the facades step's balconies
  const fb=worldGroup.getObjectByName('fx_balc');
  if(fb){const A=fb.instanceMatrix.array,M=new THREE.Matrix4(),P=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3();
    for(let i=0;i<fb.count;i++){M.fromArray(A,i*16);M.decompose(P,Q,S);
      const nx=2*(Q.x*Q.z+Q.w*Q.y),nz=1-2*(Q.x*Q.x+Q.y*Q.y),F=b2F(P.x,P.z,nx,nz),h=hash(P.x.toFixed(1)+'b'+P.z.toFixed(1)+P.y.toFixed(1)),w=S.x;
      const at=(s,z)=>b2At(F,s*w,z);
      if(h<.2){b2Put(B2_GLAZE,P.x,P.y,P.z,F.yaw,[w,1,1],[1,1,1],{h});continue;}
      if(h<.36){const[x,z]=at(0,.55);b2Put(B2_BOX,x,P.y+1.58,z,F.yaw,[w*.8,.025,.025],[.5,.5,.5]);
        for(let k=0;k<3;k++){const[cx,cz]=at(-.3+.3*k,.55);b2Put(B2_BOX,cx,P.y+1.3+.03*(k%2),cz,F.yaw,[.34*Math.min(w,1.2),.5-.06*(k%2),.02],b2Pick(B2_CLOTH,hash(h+'c'+k)));}}
      else if(h<.6){for(let k=0;k<2+(h>.5);k++){const[x,z]=at(-.28+.28*k+.05*h,1.16);b2Put(B2_BOX,x,P.y+1.1,z,F.yaw,[.36,.16,.2],[.55,.36,.24]);
          b2Put(B2_CYL,x,P.y+1.36,z,F.yaw,[.34,.34,.2],hash(h+'p'+k)<.4?[.85,.25,.35]:[.28,.55,.22]);}}
      else if(h<.7&&F.nz>.5){b2Dish(F,.3,P.y+1.45,h,b2Pick(B2_DISHC,h*7%1));}
    }}
  GRASS_MASK.bldg2=B2.mask;if(typeof grass!=='undefined'&&grass)grass.cx=1e9;
}

function b2Meshes(){
  for(const m of B2.m)worldGroup.remove(m);B2.m=[];
  const geos=[b2Part(),...[B2_BOX,B2_CYL,B2_DISH,B2_CANOPY,B2_LAMP,B2_GLAZE,B2_RING].map(b2Geo)];
  const tot=B2.n;
  geos.forEach((g,k)=>{
    const cap=Math.max(1,Math.min(B2_CAP[k],tot[k]||0)),m=new THREE.InstancedMesh(g,b2Mat(k),cap);m.count=0;m.castShadow=false;m.receiveShadow=true;m.frustumCulled=false;m.name='b2_'+k;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,new THREE.Color(1,1,1));m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    const aH=new THREE.InstancedBufferAttribute(new Float32Array(cap),1);aH.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aH',aH);
    if(!k){g.setAttribute('aN',new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aD',new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage));}
    worldGroup.add(m);B2.m.push(m);});
  B2.at=null;B2.lv=-1;
}
function b2Tick(){
  if(!B2.m.length)return;const lv=typeof PERF!=='undefined'?PERF.level:0,off=lv>=B2.lvM,cp=camera.position;
  for(const m of B2.m)m.visible=!off;if(off){B2.lv=lv;return;}
  const h=(typeof tod!=='undefined'?tod:12)%24,T=[[0,.2],[3,.08],[6,.2],[7,0],[17,0],[18,.5],[21,.7],[23,.55],[24,.2]];let s=0;
  for(let i=1;i<T.length;i++)if(h<=T[i][0]){s=T[i-1][1]+(T[i][1]-T[i-1][1])*(h-T[i-1][0])/(T[i][0]-T[i-1][0]);break;}
  B2.share.value=s;
  if(B2.at&&lv===B2.lv&&Math.hypot(cp.x-B2.at[0],cp.z-B2.at[1])<6)return;B2.at=[cp.x,cp.z];B2.lv=lv;
  const C=B2.C,R=B2.R+8,n=new Array(8).fill(0);
  for(let i=Math.floor((cp.x-R)/C);i<=Math.floor((cp.x+R)/C);i++)for(let j=Math.floor((cp.z-R)/C);j<=Math.floor((cp.z+R)/C);j++)
    for(const o of B2.grid.get(i*65536+j)||[]){if(Math.hypot(o[12]-cp.x,o[14]-cp.z)>R)continue;const k=o[28],m=B2.m[k],q=n[k];if(q>=m.instanceMatrix.count)continue;
      m.instanceMatrix.array.set(o.subarray(0,16),q*16);m.instanceColor.array.set(o.subarray(16,19),q*3);m.geometry.attributes.aH.array[q]=o[19];
      if(!k){m.geometry.attributes.aN.array.set(o.subarray(20,24),q*4);m.geometry.attributes.aD.array.set(o.subarray(24,28),q*4);}n[k]++;}
  B2.m.forEach((m,k)=>{m.count=n[k];m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;const g=m.geometry.attributes;g.aH.needsUpdate=true;if(!k){g.aN.needsUpdate=g.aD.needsUpdate=true;}});
}

// ---- weathering ----
function b2Wall(sh){
  if(sh.fragmentShader.includes('b2Q')||!sh.fragmentShader.includes('hsPart'))return;
  Object.assign(sh.uniforms,B2U);
  // misc3 retunes this line's smoothstep, so match it with any thresholds
  const m=sh.fragmentShader.match(/diffuseColor\.rgb=mix\(diffuseColor\.rgb,vec3\(\.93,\.94,\.96\),uSnow\*smoothstep\([^)]*\)\*\.9\);/g);
  if(!m||m.length!==1)throw new Error('bldg2: shader anchor missing');
  const a=m[0];
  const wood=[STY.wood,STY.plank].map(v=>`abs(b2s-${v}.)<.5`).join('||');
  sh.fragmentShader=sh.fragmentShader.replace('uniform float uNight,uSnow;','uniform float uNight,uSnow;uniform float b2Q,b2Wet;').replace(a,`if(b2Q>.5){
      float hb=vHm.z,d2=length(vWP-cameraPosition),b2f=1.-smoothstep(60.,130.,d2),b2s=mod(vSty,32.)-16.*step(15.5,mod(vSty,32.)),nn=clamp(.5-.5*hsN.z,0.,1.);
      if(hsW>0.){
        float u=dot(vWP.xz,vec2(hsN.z,-hsN.x)),k=(1.-hsG)*hsW*b2f,band=1.-smoothstep(.1,.4,hsA+.12*fn(vec2(u*2.1,5.)));
        diffuseColor.rgb*=1.-k*band*(.06+.16*nn+.12*b2Wet)*vec3(1.,1.04,1.1);
        if(vSty>-.5&&vMapUv.y>=0.&&b2s<7.5&&d2<45.){vec2 sf=fract(vMapUv),sc2=vec2(.0625,.25);float yy=sf.y+.34;
          if(yy<.98){vec4 s2=textureGrad(map,vec2((b2s+sf.x)*sc2.x,((vMapUv.y<1.?2.:3.)+yy)*sc2.y),dFdx(vMapUv)*sc2,dFdy(vMapUv)*sc2);float g2=s2.a*smoothstep(.01,.08,s2.b-s2.r);
            float st=smoothstep(.45,.8,fn(vec2(u*9.,vWP.y*.35)));diffuseColor.rgb*=1.-.16*g2*st*(1.-hsG)*(1.-smoothstep(0.,.3,sf.y))*(.6+.5*hb+.5*b2Wet)*(1.-smoothstep(25.,45.,d2));}}
        if(${wood}){float age=smoothstep(.2,.9,hb),pt=smoothstep(.3,.7,fn(vWP.xz*vec2(.9,.9)+vWP.y*.8+hb*11.)),lu=dot(diffuseColor.rgb,vec3(.33));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lu*1.06+.03),.4*age*(.5+.5*pt)*k);}
      }else if(hsN.y>.2&&hsN.y<.95){
        float tv=max(vTx,0.)+.001,met=step(6.5,tv)*step(tv,7.5)+step(9.5,tv)*step(tv,10.5),u=dot(vWP.xz,vec2(hsN.z,-hsN.x)),nr=smoothstep(.05,.5,-hsN.z);
        float mo=smoothstep(.4,.7,fn(vWP.xz*1.1+hb*9.)*fn(vWP.xz*.23+3.)*1.8)*nr*(1.-met)*b2f;
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.74,.9,.6),mo*(.3+.2*b2Wet)*(.4+.6*hb));
        float rs=smoothstep(.55,.8,fn(vec2(u*2.2,vWP.y*.4+hb*5.)))*(.45+.55*(1.-smoothstep(0.,3.,hsA)))*met*b2f;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.26,.15)*(.8+.4*fn(vWP.xz*2.3)),rs*.32*(.4+.6*hb));
      }
    }
    `+a);
}
{const bw=buildWorld;buildWorld=function(ways,meta){const W=bw(ways,meta);
  worldGroup.traverse(o=>{const m=o.material,a=o.geometry&&o.geometry.attributes;
    if(!(o.isMesh&&a&&a.sty&&a.tex&&m)||m.userData.b2)return;m.userData.b2=1;const old=m.onBeforeCompile;m.onBeforeCompile=sh=>{old(sh);if(B2.on)b2Wall(sh);};
    const ck=m.customProgramCacheKey;m.customProgramCacheKey=function(){return ck.call(this)+'|b2';};m.needsUpdate=true;});
  if(B2.on){const t=performance.now();b2Build(W);b2Meshes();B2.ms=performance.now()-t;}return W;};}
{const pt=perfTick;perfTick=function(dt){const r=pt.apply(this,arguments);if(B2.on)b2Tick();return r;};}
