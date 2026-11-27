// ---------- crashsnd: recorded crashes by impact speed, surface and mass (research/reports/crashsnd.md) ----------
// clips come from add_crashsnd.py as {name:base64 opus} in rasCrash. Volume, rate and gaps follow folio-2019's Sounds.js:
// volume = clamp((speed - vMin) * mult, volMin, volMax)^2. Everything plays into snd.master, so V and the hidden-tab suspend apply.
const CX={buf:{},n:{},ok:false,ready:null,t:{},o:new Map(),any:0,last:{}};
const CX_T={
  car:{vMin:3,mult:1/12,volMin:.3,volMax:1.1,rate:[.9,1.15],gap:.12,g:1.3},
  wall:{vMin:2.5,mult:1/12,volMin:.3,volMax:1.1,rate:[.9,1.15],gap:.12,g:1},
  pole:{vMin:2.5,mult:1/16,volMin:.5,volMax:1,rate:[.95,1.25],gap:.12,g:.7},
  thud:{vMin:6,mult:1/16,volMin:.3,volMax:1.1,rate:[.85,1.1],gap:.15,g:.9},
  body:{vMin:2.5,mult:1/10,volMin:.4,volMax:1,rate:[.9,1.1],gap:.1,g:.8},
  glass:{vMin:12,mult:1/13,volMin:.3,volMax:1,rate:[.9,1.2],gap:.25,g:.6}};
const CX_RANGE=140;
function cxInit(){
  if(CX.ready||!AC)return;const el=document.getElementById('rasCrash');if(!el)return;
  const D=JSON.parse(el.textContent);
  CX.ready=Promise.all(Object.entries(D).map(([k,v])=>{const s=atob(v),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
    return AC.decodeAudioData(a.buffer).then(b=>{CX.buf[k]=b;const t=k.replace(/\d+$/,'');CX.n[t]=Math.max(CX.n[t]||0,+k.slice(t.length)+1);},()=>{});})).then(()=>{CX.ok=Object.keys(CX.buf).length===Object.keys(D).length;});
}
function cxShot(type,v,x,z,mass,pan,att,delay){
  const T=CX_T[type],n=CX.n[type];if(!n)return 0;
  const i=n>1?((CX.last[type]??-1)+1+Math.floor(Math.random()*(n-1)))%n:0;CX.last[type]=i;
  const m=clamp(Math.pow(mass/1300,.4),.8,1.8),vol=Math.pow(clamp((v-T.vMin)*T.mult,T.volMin,T.volMax),2)*T.g*m*att;
  const s=AC.createBufferSource(),p=AC.createStereoPanner(),g=AC.createGain();
  s.buffer=CX.buf[type+i];s.playbackRate.value=(T.rate[0]+Math.random()*(T.rate[1]-T.rate[0]))/Math.pow(m,.8);p.pan.value=pan;g.gain.value=vol;
  s.connect(g);g.connect(p);p.connect(snd.master);s.start(AC.currentTime+delay);return vol;
}
// key: the thing that was hit, so one contact sounds once; returns the gain of the main layer
function cxPlay(type,v,x,z,mass,key){
  if(!CX.ok||!snd||muted)return 0;
  const T=CX_T[type],now=AC.currentTime;
  if(v<T.vMin||now<(CX.t[type]||0))return 0;
  if(key!=null){if(CX.o.size>80)for(const [k,e] of CX.o)if(e<now)CX.o.delete(k);if((CX.o.get(key)||0)>now)return 0;CX.o.set(key,now+.5);}
  const dx=x-camera.position.x,dz=z-camera.position.z,d=Math.hypot(dx,dz);if(d>CX_RANGE)return 0;
  camera.getWorldDirection(_vf);const fl=Math.hypot(_vf.x,_vf.z)||1,pan=clamp((dx*-_vf.z+dz*_vf.x)/(fl*(d||1)),-1,1)*.8;
  const att=(1-d/CX_RANGE)/(1+Math.max(0,d-10)/14);
  CX.t[type]=now+T.gap;CX.any=now;
  const vol=cxShot(type,v,x,z,mass,pan,att,0);
  if((type==='car'||type==='wall')&&v>CX_T.glass.vMin&&now>=(CX.t.glass||0)){CX.t.glass=now+CX_T.glass.gap;cxShot('glass',v,x,z,mass,pan,att,.02);}
  return vol;
}
const cxMass=c=>c&&c.g?d3P(c).mass:1300;
function cxPos(c,o){return[o?(c.x+o.x)/2:c.x,o?(c.z+o.z)/2:c.z];}
// what a static hit was: a parked car or the bus, a pole/sign/bench/short wall piece, or a wall
function cxStatic(c,n,v){
  let type='wall',key='w'+Math.floor(c.x/8)+','+Math.floor(c.z/8),o=null;
  const p=n.prop;
  if(p){key=p;type=Array.isArray(p)?(Math.hypot(p[2]-p[0],p[3]-p[1])<2.5?'pole':'wall'):'pole';}
  else{
    for(const q of parkedNear(c.x,c.z))if((q.x-c.x)**2+(q.z-c.z)**2<12){o=q;break;}
    if(!o&&typeof bus!=='undefined'&&bus&&(bus.x-c.x)**2+(bus.z-c.z)**2<49)o=bus;
    if(o){type='car';key=o;}
  }
  cxPlay(type,v,c.x,c.z,cxMass(c)*(o?1.5:1),key);
}
{const f=carImpact;carImpact=function(c,n,closing){const r=f(c,n,closing);
  if(c!==player.car)return r;
  if(n&&n.nx!=null)cxStatic(c,n,closing);
  else if(closing>6&&AC&&AC.currentTime-CX.any>.3)cxPlay('thud',closing,c.x,c.z,cxMass(c));
  return r;};}
{const f=crashFX;crashFX=function(c,n,sp){const r=f(c,n,sp);cxStatic(c,n,sp);return r;};}
{const f=carHitCar;carHitCar=function(c,o,nx,nz,sp){const h0=o.hitT,r=f(c,o,nx,nz,sp);
  if(o.hitT!==h0){const [x,z]=cxPos(c,o);cxPlay('car',sp,x,z,(cxMass(c)+cxMass(o))/2,o);}return r;};}
{const f=copRam;copRam=function(c,dt){const t0=c.ramT||0,r=f(c,dt);
  if(c.ramT>t0)cxPlay('car',Math.max(10,Math.abs(c.speed)+6),c.x,c.z,(cxMass(c)+cxMass(player.car))/2,c);return r;};}
{const f=runOver;runOver=function(p){const was=p.mode,sp=player.mode==='car'?Math.abs(player.car.speed):0,r=f(p);
  if(was!=='down'&&p.mode==='down')cxPlay('body',sp,p.x,p.z,80,p);return r;};}
{const f=carBumpSound;carBumpSound=function(k){const r=f(k);if(k>.3&&player.car)cxPlay('thud',k*25,player.car.x,player.car.z,cxMass(player.car));return r;};window.carBumpSound=carBumpSound;}
{const f=csShot;csShot=function(name){return CX.ok&&(name==='crash_big'||name==='crash_small')?0:f.apply(this,arguments);};}
{const f=updateAudio;updateAudio=function(){f.apply(this,arguments);cxInit();};}
// debris: lit shards that tumble and settle flat on the road; the base drew them as 9 cm unlit point squares, which read as
// broken pixels hanging in the air. Count 0 when idle rather than hidden, so fixshader's warm-up links its program
const CXD={N:160,i:0,s:[],M:new THREE.Matrix4(),q:new THREE.Quaternion(),p:new THREE.Vector3(),k:new THREE.Vector3(),c:new THREE.Color()};
{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.3,.5,0,-.45,.1,0,.5],3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
  CXD.m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),CXD.N);CXD.m.frustumCulled=false;CXD.m.count=0;
  for(let i=0;i<CXD.N;i++){CXD.m.setMatrixAt(i,ZERO_M);CXD.m.setColorAt(i,CXD.c);}scene.add(CXD.m);debris.visible=false;}
emitDebris=function(x,z,vx,vz,sp,c){
  const paint=c&&c.g.userData.body.children[0].material.color,y=GY(x,z)+.6,n=Math.min(30,Math.round(sp*1.2));
  for(let k=0;k<n;k++){const i=CXD.i=(CXD.i+1)%CXD.N,r=Math.random(),R=()=>(Math.random()-.5)*sp*.35;
    CXD.s[i]={x,y,z,vx:vx*.25+R(),vy:1.5+Math.random()*sp*.18,vz:vz*.25+R(),e:new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6),
      w:[R()*2,R()*2,R()*2],k:(r<.4?.07:.1)*(.6+Math.random()*.8),l:4+Math.random()*2,rest:false};
    CXD.m.setColorAt(i,r<.4?CXD.c.setRGB(.7,.8,.86):r<.7&&paint?CXD.c.copy(paint):CXD.c.setRGB(.06,.06,.07));}
  CXD.m.instanceColor.needsUpdate=true;CXD.m.count=CXD.N;
};
updateDebris=function(dt){
  if(!CXD.m.count)return;let any=false;const{M,q,p,k}=CXD;
  CXD.s.forEach((d,i)=>{if(!d)return;
    if((d.l-=dt)<=0){CXD.s[i]=null;CXD.m.setMatrixAt(i,ZERO_M);return;}any=true;
    if(!d.rest){d.vy-=9.8*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.e.x+=d.w[0]*dt;d.e.y+=d.w[1]*dt;d.e.z+=d.w[2]*dt;
      const g=GY(d.x,d.z)+world.surf(d.x,d.z)+.012;
      if(d.y<g){d.y=g;if(d.vy>-1.5){d.rest=true;d.e.set(0,d.e.y,0);}else{d.vy*=-.25;d.vx*=.5;d.vz*=.5;d.w=d.w.map(v=>v*.5);}}}
    M.compose(p.set(d.x,d.y,d.z),q.setFromEuler(d.e),k.setScalar(d.k*Math.min(1,d.l/.5)));CXD.m.setMatrixAt(i,M);});
  CXD.m.instanceMatrix.needsUpdate=true;if(!any)CXD.m.count=0;
};
