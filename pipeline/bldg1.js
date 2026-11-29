// ---------- bldg1: gutters, downpipes, chimney caps near the camera; windows set into the wall (add_bldg1.py) ----------
// Roof edges: half-round gutters under the eaves of every pitched four-corner roof, a downpipe at a corner of each eave (both ends on
// long eaves) with a sloped piece back from the gutter, and a cap on the LiDAR chimneys (the facades chimneys already have one).
// Two instanced meshes, no shadows; each holds only what stands within B1.R metres of the camera (refilled from a 100 m grid when
// the camera has moved 6 m) and thins to nothing between B1.F and B1.R. The roofs' overhang, fascia and barge boards are the
// defaults step's (kit.js defRoof).
// Windows: within 70 m the glass and frame sit B1.D m behind the wall (parallax from the same derivative frame interiors uses), the
// reveal shows on the side away from the camera, the sill throws a short shadow, and frames are white PVC or painted wood by
// building (old, wood and plank walls mostly painted wood). Off on PHONE (not built) and at perf level >= 2 (uniform, meshes hidden).
const B1={on:!PHONE&&window.__B1!==false,R:130,F:100,D:.14,cell:100,grid:new Map(),recs:[],at:null,lv:-1,m:[],n:{gutter:0,pipe:0,cap:0}};
const B1U={b1Q:{get value(){return B1.on&&!(typeof PERF!=='undefined'&&PERF.level>=2)?1:0;}}};
// gutter colour by kind and wall style: galvanised grey, white, brown
const B1_COL=[[.62,.64,.65],[.9,.9,.88],[.36,.25,.17],[.27,.28,.29]];
function b1Col(s){const h=hash((s.rid||'')+'gu');if(s.kind!=='house')return B1_COL[h<.8?0:3];return B1_COL[h<.45?0:h<.7?1:h<.92?2:3];}
// one instance: unit tube along x from a to b (radius r) or box (sx, sy, sz) at a with yaw
function b1Tube(L,a,b,r,c){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);if(l<.05)return;L.push(0,a,[dx/l,dy/l,dz/l],l,r,c);}
function b1Rec(B,p,s){
  if(B.pos.length===0||!s)return;
  if(s.chim&&s.chim.length&&s.pitched&&p.length===4){const P=polyArea(p)>0?p.slice().reverse():p,[a,b]=s.front?[P[0],P[1]]:pitchOrder(P,s),run=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
    for(const [x,z,t] of s.chim)B1.recs.push(1,[x,(s.y0||0)+t,z],yaw,[.72,.08,.72],0,[.56,.56,.54]);B1.n.cap+=s.chim.length;}
  if(!s.pitched||p.length!==4||s.tops||s.front||s.h<1.5)return;
  const P=polyArea(p)>0?p.slice().reverse():p,[a,b,c,d]=pitchOrder(P,s),h=(s.y0||0)+s.h,shortL=Math.hypot(c[0]-b[0],c[1]-b[1]),run=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const rh=s.rh!=null?Math.min(s.rh,shortL*.7):Math.min(shortL*.42,s.kind==='church'?8:4),cx=(a[0]+b[0]+c[0]+d[0])/4,cz=(a[1]+b[1]+c[1]+d[1])/4,ux=(b[0]-a[0])/run,uz=(b[1]-a[1])/run;
  const e=s.noEave?0:s.kind==='shed'?.25:.5,ye=h-e*rh/(shortL/2);
  const grow=(q,o)=>{const rx=q[0]-cx,rz=q[1]-cz,su=Math.sign(rx*ux+rz*uz),sv=Math.sign(rz*ux-rx*uz);return[q[0]+o*(su*ux-sv*uz),q[1]+o*(su*uz+sv*ux)];};
  const col=b1Col(s),gy=ye-.09,L=B1.recs;
  // eaves: the two long sides (all four on a hip roof); the gutter hangs .07 m outside the eave edge
  for(const [q0,q1] of s.hip?[[a,b],[b,c],[c,d],[d,a]]:[[a,b],[c,d]]){
    const len=Math.hypot(q1[0]-q0[0],q1[1]-q0[1]),mx=(q0[0]+q1[0])/2-cx,mz=(q0[1]+q1[1])/2-cz;let nx=-(q1[1]-q0[1])/len,nz=(q1[0]-q0[0])/len;if(mx*nx+mz*nz<0){nx=-nx;nz=-nz;}
    const ex=e+.07,g0=grow(q0,ex),g1=grow(q1,ex);
    // a hip roof's eave runs to the grown corner on both axes; a gable's only along the ridge
    const A=s.hip?g0:[q0[0]+nx*ex-(q1[0]-q0[0])/len*e,q0[1]+nz*ex-(q1[1]-q0[1])/len*e],Bq=s.hip?g1:[q1[0]+nx*ex+(q1[0]-q0[0])/len*e,q1[1]+nz*ex+(q1[1]-q0[1])/len*e];
    b1Tube(L,[A[0],gy,A[1]],[Bq[0],gy,Bq[1]],.065,col);B1.n.gutter++;
    const ends=len>10?[0,1]:[hash(s.rid+'dp'+len.toFixed(1))<.5?0:1];
    for(const k of ends){const q=k?q1:q0,G=k?Bq:A,tx=(k?-1:1)*(q1[0]-q0[0])/len,tz=(k?-1:1)*(q1[1]-q0[1])/len,
      px=q[0]+nx*.1+tx*.18,pz=q[1]+nz*.1+tz*.18,top=gy-.45,g=GY(px,pz);if(top-g<1.2)continue;
      b1Tube(L,[G[0]+tx*.25,gy-.05,G[1]+tz*.25],[px,top,pz],.04,col);b1Tube(L,[px,top+.02,pz],[px,g-.05,pz],.045,col);
      b1Tube(L,[px,g+.25,pz],[px+nx*.25,g+.05,pz+nz*.25],.045,col);B1.n.pipe++;}
  }
}
{const ab=addBuilding;addBuilding=function(B,p,s){const n0=B.pos.length,r=ab.apply(this,arguments);
  if(B1.on&&B.pos.length>n0&&B.uv&&B.sty&&!B.strips)b1Rec(B,p,s);return r;};}
// unit tube along +x (8 sides) and unit box, both with their thickness thinned by distance in the vertex shader
function b1Mat(){const m=new THREE.MeshLambertMaterial();
  m.onBeforeCompile=sh=>{sh.uniforms.b1F={value:new THREE.Vector2(B1.F,B1.R)};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 b1F;').replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.yz*=1.-smoothstep(b1F.x,b1F.y,distance(instanceMatrix[3].xyz,cameraPosition));');};
  return m;}
function b1Build(){
  if(!B1.on)return;const L=B1.recs,grid=B1.grid,C=B1.cell;grid.clear();
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),X=new THREE.Vector3(1,0,0),V=new THREE.Vector3(),S=new THREE.Vector3(),T=new THREE.Vector3(),E=new THREE.Euler();
  for(let i=0;i<L.length;i+=6){const kind=L[i],a=L[i+1],o=new Float32Array(20);
    if(kind===0){V.set(...L[i+2]);Q.setFromUnitVectors(X,V);S.set(L[i+3],L[i+4],L[i+4]);T.set(a[0],a[1],a[2]);M.compose(T,Q,S);}
    else{E.set(0,L[i+2],0);Q.setFromEuler(E);S.set(...L[i+3]);T.set(a[0],a[1]+S.y/2,a[2]);M.compose(T,Q,S);}
    o.set(M.elements);o.set(L[i+5],16);o[19]=kind;
    const k=Math.floor(a[0]/C)*65536+Math.floor(a[2]/C);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(o);}
  const tube=new THREE.BufferGeometry(),tp=[],tn=[],ti=[],N=8;
  for(let j=0;j<=N;j++){const t=j/N*Math.PI*2,y=Math.cos(t),z=Math.sin(t);tp.push(0,y,z,1,y,z);tn.push(0,y,z,0,y,z);if(j<N){const q=j*2;ti.push(q,q+2,q+1,q+1,q+2,q+3);}}
  tube.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));tube.setAttribute('normal',new THREE.Float32BufferAttribute(tn,3));tube.setIndex(ti);
  const box=new THREE.BoxGeometry(1,1,1);
  const cap=Math.min(4000,L.length/6);
  B1.m=[tube,box].map((g,i)=>{const m=new THREE.InstancedMesh(g,b1Mat(),cap||1);m.count=0;m.castShadow=false;m.receiveShadow=true;m.frustumCulled=false;m.name=i?'b1_caps':'b1_tubes';
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,new THREE.Color(1,1,1));worldGroup.add(m);return m;});
  B1.at=null;B1.lv=-1;
}
// refill the near instances when the camera has moved 6 m or the quality level changed
function b1Tick(){
  if(!B1.m.length)return;const lv=typeof PERF!=='undefined'?PERF.level:0,off=!B1.on||lv>=2,cp=camera.position;
  for(const m of B1.m)m.visible=!off;if(off){B1.lv=lv;return;}
  if(B1.at&&lv===B1.lv&&Math.hypot(cp.x-B1.at[0],cp.z-B1.at[1])<6)return;B1.at=[cp.x,cp.z];B1.lv=lv;
  const C=B1.cell,R=B1.R+8,n=[0,0];
  for(let i=Math.floor((cp.x-R)/C);i<=Math.floor((cp.x+R)/C);i++)for(let j=Math.floor((cp.z-R)/C);j<=Math.floor((cp.z+R)/C);j++)
    for(const o of B1.grid.get(i*65536+j)||[]){if(Math.hypot(o[12]-cp.x,o[14]-cp.z)>R)continue;const m=B1.m[o[19]],k=n[o[19]];if(k>=m.instanceMatrix.count)continue;
      m.instanceMatrix.array.set(o.subarray(0,16),k*16);m.instanceColor.array.set(o.subarray(16,19),k*3);n[o[19]]++;}
  B1.m.forEach((m,i)=>{m.count=n[i];m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;});
}
{const bw=buildWorld;buildWorld=function(ways,meta){B1.recs=[];B1.n={gutter:0,pipe:0,cap:0};const W=bw(ways,meta);b1Build();B1.recs=[];return W;};}
{const pt=perfTick;perfTick=function(dt){const r=pt.apply(this,arguments);b1Tick();return r;};}

// window depth: GLSL inserted before the facade atlas read. Per style: the opening (outer frame) and the sill in tile units, v up
const B1_WIN=(()=>{const T=128,o=(x,y,w,h)=>[(x-5)/T,(x+w+5)/T,1-(y+h+5)/T,1-(y-5)/T,(x-8)/T,(x+w+8)/T,1-(y+h+11)/T,1-(y+h+5)/T];
  const W={0:o(38,32,52,56),1:o(40,24,48,70),2:o(40,24,48,70),3:o(26,34,76,54),4:o(38,32,52,56),5:o(40,30,46,58),11:o(38,32,52,56),12:o(34,30,60,56),13:o(40,30,46,58)};
  const n=v=>v.toFixed(4),q=a=>`vec4(${a.map(n).join(',')})`;let s='';
  for(const k in W)s+=`if(abs(ws-${k}.)<.5){b1O=${q(W[k].slice(0,4))};b1L=${q(W[k].slice(4))};}`;
  const G=o(10,34,108,84);s+=`if(abs(ws-2.)<.5&&vMapUv.y<1.){b1O=${q(G.slice(0,4))};b1L=vec4(0.);}`;return s;})();
const B1_GLSL=`float b1S=1.;
    if(b1Q>.5&&bl<.5&&vMapUv.y>=0.&&hsPart<.5){vec4 b1O=vec4(0.),b1L=vec4(0.);${B1_WIN}
      vec3 b1x=dFdx(vViewPosition),b1y=dFdy(vViewPosition);vec2 b1u=dFdx(vMapUv),b1v=dFdy(vMapUv);float b1d=b1u.x*b1v.y-b1u.y*b1v.x,b1D=${B1.D}*(1.-smoothstep(45.,70.,length(vViewPosition)));
      if(b1O.y>0.&&b1D>.001&&abs(b1d)>1e-14){
        vec3 Pu=(b1y*b1u.y-b1x*b1v.y)/b1d,Pv=(b1x*b1v.x-b1y*b1u.x)/b1d;float W=length(Pu),H=length(Pv);vec3 N=normalize(cross(Pu,Pv));if(dot(N,vViewPosition)<0.)N=-N;
        vec3 d=normalize(-vViewPosition);vec2 k=sc/vec2(.0625,.25),t=vec2(fract(auv.x*16.),fract(auv.y*4.));
        vec2 sh=vec2(dot(d,Pu)/W,dot(d,Pv)/H)*b1D/max(-dot(d,N),.2)/vec2(W,H)*k;
        if(W<9.&&H<9.&&t.x>b1O.x&&t.x<b1O.y&&t.y>b1O.z&&t.y<b1O.w){vec2 t2=t+sh;
          if(t2.x>b1O.x&&t2.x<b1O.y&&t2.y>b1O.z&&t2.y<b1O.w)auv+=sh*vec2(.0625,.25);
          else{b1S=t2.y>=b1O.w?.5:t2.y<=b1O.z?.86:.68;auv=vec2((ws+.06)*.0625,(floor(auv.y*4.)+.5)*.25);}}
        else if(t.x>b1L.x&&t.x<b1L.y){if(t.y<b1L.z&&t.y>b1L.z-.035)b1S=mix(.7,1.,(b1L.z-t.y)/.035);else if(t.y>b1L.w-.012&&t.y<b1L.w)b1S=1.15;}}}
`;
// frame colour per building (houseshade's per-building hash): white PVC or painted wood; old, wood and plank walls mostly painted
const B1_FRAME=`if(b1Q>.5&&hsPart<.5&&tx.a>.5){float h=vHm.z,p=(abs(ws-1.)<.5||abs(ws-5.)<.5||abs(ws-13.)<.5)?.85:abs(ws-2.)<.5?0.:.3,h2=fract(h*7.13);
        if(fract(h*3.71)<p){vec3 c=h2<.3?vec3(.92,.9,.84):h2<.45?vec3(.96,.9,.74):h2<.7?vec3(.46,.33,.22):h2<.8?vec3(.32,.22,.15):h2<.9?vec3(.52,.64,.5):vec3(.56,.67,.8);
          tx.rgb=mix(tx.rgb,tx.rgb*c,smoothstep(.86,.93,min(tx.r,tx.b)));}}
`;
if(B1.on){const hs=hsShader;hsShader=function(sh){hs(sh);if(sh.fragmentShader.includes('b1Q')||!sh.fragmentShader.includes('hsPart'))return;Object.assign(sh.uniforms,B1U);
  const a='vec4 tx=textureGrad(map,auv,dFdx(vMapUv)*sc,dFdy(vMapUv)*sc);';if(sh.fragmentShader.split(a).length!==2)throw new Error('bldg1: shader anchor missing');
  const c='smoothstep(0.,.6,vMapUv.y)):1.);';if(sh.fragmentShader.split(c).length!==2)throw new Error('bldg1: shader anchor missing');
  sh.fragmentShader=sh.fragmentShader.replace('uniform float hsQ,','uniform float b1Q;uniform float hsQ,').replace(a,B1_GLSL+a+'\n      '+B1_FRAME).replace(c,c+'diffuseColor.rgb*=b1S;');};}
