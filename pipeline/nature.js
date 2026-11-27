// ---------- nature: clumpy lawns, wildflowers (May-Aug), fireflies and dawn mist (Jun-Aug nights, cool mornings), autumn leaves (Sep-Nov) (add_nature.py) ----------
// flowers and leaves reuse the grass map: a flower only stands where the top-down render says "grass"; leaves only where world.ground() says paved
const NAT={m:null,ff:null,fl:null,lf:null,mist:new Map(),t:0};
const natMonth=()=>NAT.m??new Date().getMonth();
const natLo=()=>PHONE||PERF.level>=4;
const NAT_GLSL=`float nh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nh(i),nh(i+vec2(1.,0.)),f.x),mix(nh(i+vec2(0.,1.)),nh(i+vec2(1.,1.)),f.x),f.y);}
float natCl(vec2 p){return .65*nv(p*.03)+.35*nv(p*.11+9.);}`;
{const b=buildGrass;buildGrass=function(){b();
  const m=grass.mesh.material,o=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{o(sh);
    sh.vertexShader=sh.vertexShader.replace('varying float vTip;','varying float vTip;varying float vCl;\n'+NAT_GLSL)
      .replace('float h=(.15+.25*br)','float cl=natCl(wp);vCl=cl;float h=(.15+.25*br)*(cl+.5)');
    sh.fragmentShader=sh.fragmentShader.replace('varying float vTip;','varying float vTip;varying float vCl;')
      .replace('diffuseColor.rgb*=mix(.8,1.03,vTip);','diffuseColor.rgb*=mix(.8,1.03,vTip)*mix(vec3(.84,.9,.8),vec3(1.1,1.08,.92),vCl);');};
  m.customProgramCacheKey=()=>'natgrass';m.needsUpdate=true;};}

const natDisc=(n,draw)=>{const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');draw(g,n);const t=new THREE.CanvasTexture(c);return t;};

function natBuildFlowers(){
  const N=PHONE?2500:10000,R=32,pos=new Float32Array(N*8*3),fa=new Float32Array(N*8*4),idx=[];
  for(let i=0;i<N;i++){const x=(Math.random()*2-1)*R,z=(Math.random()*2-1)*R,r=Math.random();
    for(let c=0;c<2;c++)for(let k=0;k<4;k++){const v=i*8+c*4+k,cx=k&1?1:-1,cy=k>>1;
      pos[v*3]=x;pos[v*3+2]=z;fa.set([cx,cy,r,c],v*4);}
    for(let c=0;c<2;c++){const v=i*8+c*4;idx.push(v,v+1,v+2,v+1,v+3,v+2);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('fa',new THREE.BufferAttribute(fa,4));g.setIndex(idx);
  const U={uHM:grass.U.uHM,uC:grass.U.uC,uCam:grass.U.uCam,uT:ENV.t,uSnow:ENV.snow,uWind:grass.U.uWind,uDens:{value:0},uMix:{value:new THREE.Vector3()}};
  const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});m.userData.keep=true;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 fa;uniform sampler2D uHM;uniform vec2 uC,uCam;uniform float uT,uSnow,uWind,uDens;uniform vec3 uMix;varying vec2 vUv;varying vec2 vK;
${NAT_GLSL}`)
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
    .replace('#include <begin_vertex>',`vec2 rel=mod(position.xz-uCam+${R}.,${2*R}.)-${R}.;vec2 wp=uCam+rel;
vec2 hu=vec2(wp.x-uC.x,uC.y-wp.y)/${GR_S}.+.5;vec4 hm=texture2D(uHM,hu);
float ok=step(.5,hm.g)*step(0.,hu.x)*step(hu.x,1.)*step(0.,hu.y)*step(hu.y,1.);
float ed=0.;for(int i=0;i<4;i++){vec2 o=vec2(i==0?2.5:i==1?-2.5:0.,i==2?2.5:i==3?-2.5:0.);ed+=1.-step(.5,texture2D(uHM,vec2(wp.x+o.x-uC.x,uC.y-wp.y-o.y)/${GR_S}.+.5).g);}
ed=min(ed,1.);
float r=fa.z,dens=max(smoothstep(.4,.5,nv(wp*.13+vec2(31.,17.))),ed*.9*smoothstep(.2,.4,nv(wp*.35+vec2(7.,3.))));
float len=length(rel),sc=ok*step(r,dens*uDens)*(1.-smoothstep(${(R*.3).toFixed(1)},${(R*.7).toFixed(1)},len))*(1.-smoothstep(.1,.5,uSnow));
float s=(.3+.16*fract(r*53.1))*sc*(.75+.25*smoothstep(2.,8.,len)),a=r*6.2832+fa.w*1.5708;
vec2 d=vec2(cos(a),sin(a))*s*.5*fa.x;
vec2 sw=vec2(sin(uT*1.9+wp.x*.4+r*6.),cos(uT*1.5+wp.y*.35))*uWind*.06*fa.y;
vUv=vec2(fa.x*.5+.5,fa.y);float k=fract(r*91.7);
vK=vec2(k<uMix.x?0.:k<uMix.y?1.:k<uMix.z?2.:(ed>.5?3.:0.),k);
vec3 transformed=vec3(wp.x+d.x+sw.x,hm.r+s*fa.y,wp.y+d.y+sw.y);
if(sc<.05)transformed.y-=60.;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vUv;varying vec2 vK;')
      .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;')
      .replace('#include <color_fragment>',`vec2 p=vUv-vec2(.5,.74);float l=length(p),an=atan(p.y,p.x);vec3 c;float kd=vK.x;
if(kd<.5){if(l>.24*(.5+.5*sqrt(abs(cos(an*6.)))))c=vec3(-1.);else c=l<.07?vec3(.95,.75,.1):vec3(.97,.97,.94);}
else if(kd<1.5){if(l>.17)c=vec3(-1.);else c=vec3(.96,.78,.06)*(1.-.3*l/.17);}
else if(kd<2.5){if(l>.22*(.55+.45*abs(cos(an*2.5))))c=vec3(-1.);else c=l<.05?vec3(.2,.12,.45):vec3(.28,.38,.88);}
else{if(l>.2)c=vec3(-1.);else c=l<.05?vec3(.08,.03,.03):vec3(.86,.1,.07);}
if(c.r<0.){if(abs(vUv.x-.5)<.04&&vUv.y<.72)c=vec3(.22,.42,.15);else discard;}
diffuseColor.rgb=c;`);};
  m.customProgramCacheKey=()=>'natflower';
  const me=NAT.fl=new THREE.Mesh(g,m);me.frustumCulled=false;me.receiveShadow=true;me.userData.U=U;scene.add(me);
}

function natBuildFireflies(){
  const N=PHONE?14:44,g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(N*3),3));
  const tex=natDisc(32,(c,n)=>{const q=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);q.addColorStop(0,'#fff');q.addColorStop(.25,'rgba(255,255,255,.6)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,n,n);});
  const p=NAT.ff=new THREE.Points(g,new THREE.PointsMaterial({map:tex,size:.75,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,vertexColors:true,fog:false}));
  p.frustumCulled=false;p.userData={N,home:[],key:'',ph:Array.from({length:N},()=>Math.random()*100)};scene.add(p);
}
function natFireflies(dt,on){
  if(!NAT.ff)natBuildFireflies();
  const p=NAT.ff,U=p.userData,cx=camera.position.x,cz=camera.position.z;
  const near=on?w4Ponds.filter(q=>{const s=q.geometry.boundingSphere;return Math.hypot(s.center.x-cx,s.center.z-cz)-s.radius<150;}).slice(0,6):[];
  p.visible=near.length>0;if(!p.visible)return;
  const key=near.map(q=>w4Ponds.indexOf(q)).join();
  if(key!==U.key){U.key=key;U.home=Array.from({length:U.N},(_,i)=>{const s=near[i%near.length].geometry.boundingSphere,a=Math.random()*6.283,d=s.radius*(.5+Math.random()*.9)+4;
    return[s.center.x+Math.cos(a)*d,s.center.z+Math.sin(a)*d,near[i%near.length].userData.L];});}
  const P=p.geometry.attributes.position,C=p.geometry.attributes.color,t=NAT.t;
  for(let i=0;i<U.N;i++){const h=U.home[i],ph=U.ph[i],x=h[0]+Math.sin(t*.3+ph)*4+Math.sin(t*.9+ph*2)*.8,z=h[1]+Math.cos(t*.27+ph*1.3)*4+Math.cos(t*.8+ph)*.8,
      y=Math.max(GY(x,z),h[2])+.7+.5*Math.sin(t*.5+ph*3),b=Math.pow(Math.max(0,Math.sin(t*.8+ph*5)),3)*on;
    P.setXYZ(i,x,y,z);C.setXYZ(i,.75*b,.95*b,.3*b);}
  P.needsUpdate=C.needsUpdate=true;
}

function natMist(f){
  const cx=camera.position.x,cz=camera.position.z;
  for(const q of w4Ponds){const s=q.geometry.boundingSphere;let a=NAT.mist.get(q);
    const near=f>.01&&!natLo()&&Math.hypot(s.center.x-cx,s.center.z-cz)-s.radius<260;
    if(!a){if(!near)continue;
      const tex=NAT.mistTex||(NAT.mistTex=natDisc(64,(c,n)=>{const g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,n,n);}));
      const r=Math.min(s.radius,90)*2.6;
      a=Array.from({length:3},(_,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(r,r),new THREE.MeshBasicMaterial({map:tex,color:0xd5e0ea,transparent:true,opacity:0,depthWrite:false}));
        m.rotation.x=-Math.PI/2;m.position.set(s.center.x+(i-1)*r*.12,q.userData.L+.35+i*.3,s.center.z+(1-i)*r*.1);m.userData.ph=i*2.1;m.renderOrder=2;scene.add(m);return m;});
      NAT.mist.set(q,a);}
    for(const m of a){m.visible=near;if(near){m.material.opacity=f*(.2+.06*Math.sin(NAT.t*.15+m.userData.ph));m.rotation.z=NAT.t*.01+m.userData.ph;}}}
}

function natBuildLeaves(){
  const N=PHONE?1000:4500,tex=natDisc(64,(c,n)=>{c.fillStyle='#fff';c.beginPath();c.moveTo(4,n/2);c.quadraticCurveTo(n/2,6,n-4,n/2);c.quadraticCurveTo(n/2,n-6,4,n/2);c.fill();
    c.strokeStyle='#bbb';c.lineWidth=2;c.beginPath();c.moveTo(4,n/2);c.lineTo(n-4,n/2);c.stroke();});
  const geo=new THREE.PlaneGeometry(.16,.11).rotateX(-Math.PI/2);
  const im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide}),N);
  const pal=[0x8a5a2a,0x7a4a22,0x9a6a28,0xb0842a,0x9c4a1e,0x6e4a26,0x8a5a2a,0xc8962c,0xc86a1a].map(c=>new THREE.Color(c).multiplyScalar(.75));
  for(let i=0;i<N;i++)im.setColorAt(i,pal[i%pal.length]);
  im.frustumCulled=false;im.receiveShadow=true;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const S=new Float32Array(N*11);for(let i=0;i<N;i++)S[i*11]=1e9;
  NAT.lf={im,N,S,first:true};scene.add(im);
  const m=new THREE.Matrix4();for(let i=0;i<N;i++)im.setMatrixAt(i,m.makeScale(0,0,0));
}
const _nE=new THREE.Euler(),_nQ=new THREE.Quaternion(),_nP=new THREE.Vector3(),_nS=new THREE.Vector3(1,1,1),_nM=new THREE.Matrix4();
function natLeaves(dt,on){
  if(!NAT.lf)natBuildLeaves();
  const L=NAT.lf,im=L.im,S=L.S;im.visible=on>0;if(!on)return;
  const n=natLo()?L.N>>1:L.N;im.count=n;
  const cx=camera.position.x,cz=camera.position.z,R=26,cars=[];
  for(const c of world.cars)if(Math.abs(c.x-cx)<R+4&&Math.abs(c.z-cz)<R+4&&Math.abs(c.speed)>1.2)cars.push(c);
  const first=L.first||Math.hypot(cx-L.cx,cz-L.cz)>R;L.cx=cx;L.cz=cz;if(first||(L.tt=(L.tt||0)-dt)<0){L.tt=1;L.trees=[];for(const t of world.treeData)if(Math.abs(t[0]-cx)<R&&Math.abs(t[1]-cz)<R)L.trees.push({x:t[0],z:t[1],r:Math.min(5,(t[3]||3)*1.2)});}
  const trees=L.trees;
  let tries=first?n*8:40,dirty=false;L.first=false;
  // now and then (every 20-60 s, sooner in rain wind) a small flurry drops from one crown near the camera
  const wind=weather.kind==='rain'?weather.amt:0,near=trees.filter(t=>Math.hypot(t.x-cx,t.z-cz)<R*.8);
  if((L.fl=(L.fl??20+Math.random()*40)-dt*(1+2*wind))<0&&near.length){L.fl=20+Math.random()*40;const tr=near[Math.random()*near.length|0];
    for(let k=0,m=6+Math.random()*9,j=Math.random()*n|0;k<m;k++,j=(j+97)%n){const o=j*11,a=Math.random()*6.283,d=tr.r*Math.random();
      S[o]=tr.x+Math.cos(a)*d+.5;S[o+2]=tr.z+Math.sin(a)*d+.2;S[o+1]=GY(S[o],S[o+2])+2+Math.random()*3;S[o+3]=.3;S[o+4]=-.2;S[o+5]=.1;S[o+10]=.9+Math.random()*.7;}}
  const k1=Math.exp(-1.8*dt),k2=Math.exp(-1.2*dt);
  for(let i=0;i<n;i++){const o=i*11;let x=S[o],z=S[o+2],moved=false;
    if(Math.hypot(x-cx,z-cz)>R){
      if(tries<=0)continue;tries--;
      const tr=trees.length&&Math.random()<.3?trees[Math.random()*trees.length|0]:null;let a=Math.random()*6.283,d;
      if(tr){d=tr.r*(.3+Math.random()*.9);x=tr.x+Math.cos(a)*d+1.5;z=tr.z+Math.sin(a)*d+.6;}
      else{let ok=false;for(let k=0;k<5&&!ok;k++){d=R*(first?1:.45+.55*Math.random())*Math.sqrt(Math.random());a=Math.random()*6.283;x=cx+Math.cos(a)*d;z=cz+Math.sin(a)*d;
        ok=world.ground(x,z)===2&&(Math.random()>.5||![[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]].every(q=>world.ground(x+q[0],z+q[1])===2));}
        if(!ok){S[o]=1e9;im.setMatrixAt(i,_nM.makeScale(0,0,0));dirty=true;continue;}}
      if(Math.hypot(x-cx,z-cz)>R){S[o]=1e9;continue;}
      S[o]=x;S[o+2]=z;S[o+1]=GY(x,z)+world.surf(x,z)+.015;S[o+3]=S[o+4]=S[o+5]=0;S[o+6]=Math.random()*6.283;S[o+7]=0;S[o+8]=S[o+9]=0;S[o+10]=.9+Math.random()*.7;
      moved=true;
    }
    for(const c of cars){const dx=x-c.x,dz=z-c.z,d2=dx*dx+dz*dz;
      if(d2<6.25){const d=Math.sqrt(d2)+.05,sp=c.speed,f=Math.min(1,Math.abs(sp)/12);
        S[o+3]+=(Math.sin(c.h)*sp*.35+dx/d*Math.abs(sp)*.2)*f*(.5+Math.random());S[o+5]+=(Math.cos(c.h)*sp*.35+dz/d*Math.abs(sp)*.2)*f*(.5+Math.random());
        S[o+4]=Math.max(S[o+4],(1+Math.random()*2)*f);S[o+7]+=(Math.random()-.5)*20*f;moved=true;}}
    const air=S[o+4]!==0||S[o+3]*S[o+3]+S[o+5]*S[o+5]>4e-4||S[o+8]!==0||S[o+9]!==0;
    if(air){
      S[o+4]=Math.max(-1.5,(S[o+4]-4.5*dt)*Math.exp(-.8*dt));S[o+3]*=k1;S[o+5]*=k1;S[o+7]*=k2;
      S[o]+=S[o+3]*dt;S[o+2]+=S[o+5]*dt;S[o+1]+=S[o+4]*dt;S[o+6]+=S[o+7]*dt;
      const g=GY(S[o],S[o+2])+world.surf(S[o],S[o+2])+.015;
      if(S[o+1]<=g){S[o+1]=g;S[o+4]=0;S[o+3]*=.3;S[o+5]*=.3;if(S[o+3]*S[o+3]+S[o+5]*S[o+5]<4e-4)S[o+3]=S[o+5]=0;}
      S[o+8]=S[o+4]!==0?Math.sin(NAT.t*7+i)*.9:S[o+8]*.7;S[o+9]=S[o+4]!==0?Math.cos(NAT.t*6+i*2)*.9:S[o+9]*.7;if(Math.abs(S[o+8])<.01&&S[o+4]===0)S[o+8]=S[o+9]=0;
      moved=true;}
    if(moved){_nE.set(S[o+8],S[o+6],S[o+9]);_nQ.setFromEuler(_nE);_nP.set(S[o],S[o+1],S[o+2]);_nS.setScalar(S[o+10]);im.setMatrixAt(i,_nM.compose(_nP,_nQ,_nS));dirty=true;}
  }
  if(dirty)im.instanceMatrix.needsUpdate=true;
}

{const b=updateGrass;updateGrass=function(dt){b(dt);
  if(!world||!grass)return;
  NAT.t+=dt;const mo=natMonth(),sn=ENV.snow.value,night=ENV.night.value,wet=weather.kind==='rain'?weather.amt:0;
  if(!NAT.fl)natBuildFlowers();
  const u=NAT.fl.userData.U,fm=NAT.fl;
  fm.visible=grass.mesh.visible&&!natLo()&&mo>=4&&mo<=7&&grass.world===world;
  u.uDens.value=mo===4?.8:mo===7?.5:1;u.uMix.value.set(...(mo===4?[.1,.9,.95]:mo===7?[.5,.7,.95]:[.5,.62,.9]));
  natFireflies(dt,mo>=5&&mo<=7&&(tod>=22||tod<3)&&sn<.3&&wet<.5?smooth(0,.5,Math.min(Math.abs(tod-22),Math.abs(tod-3)))*1:0);
  natMist((1-smooth(10,14,weather.temp))*smooth(4.3,5.2,tod)*(1-smooth(6.2,7.2,tod))*(1-wet)*.9);
  natLeaves(dt,mo>=8&&mo<=10&&sn<.3&&camMode!==1?1:0);
};}
