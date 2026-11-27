// ---------- ambient: birds, owl, rooster, crickets, stream, distant dogs, storm gusts; blob shadows under cars (research/reports/ambient.md) ----------
// clips come from add_ambient.py as {name:base64 opus} in rasAmbient, decoded once after the first gesture; everything plays into snd.master
// (so V and the tab-hidden suspend work). Birds, owl and rooster are placed around the camera with a StereoPannerNode.
const AMB={buf:null,ready:null,tb:1,to:45,td:25,tg:4,td0:null,last:-1,dens:1,densT:0,n:{bird:0,owl:0,rooster:0,dog:0},
  tree:null,cs:null,cg:null,cv:0,ss:null,sg:null,sp:null,sv:0,sd:1e9,sT:0,wp:null,wb:null,wn:null,gs:null,gg:null,gf:null,month:null,temp:null};
const AMB_G={bird:.7,rooster:.18,crickets:.22,stream:.24};
const AMB_SEASON=[.2,.2,.5,.9,1,1,1,1,1,.9,.5,.2];
const _amv=new THREE.Vector3();
function ambInit(){
  if(AMB.ready||!AC)return;
  const el=document.getElementById('rasAmbient');if(!el)return;
  const D=JSON.parse(el.textContent);AMB.buf={};
  AMB.ready=Promise.all(Object.entries(D).map(([k,v])=>{const s=atob(v),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
    return AC.decodeAudioData(a.buffer).then(b=>{AMB.buf[k]=b;},()=>{});}));
}
function ambPan(x,z){
  const dx=x-camera.position.x,dz=z-camera.position.z,d=Math.hypot(dx,dz)||1;camera.getWorldDirection(_amv);const fl=Math.hypot(_amv.x,_amv.z)||1;
  return clamp((dx*-_amv.z+dz*_amv.x)/(fl*d),-1,1)*.85;
}
function ambPlay(b,x,z,vol,rate,lp){
  if(!b)return false;
  const s=AC.createBufferSource(),p=AC.createStereoPanner(),g=AC.createGain();
  s.buffer=b;s.playbackRate.value=rate;p.pan.value=ambPan(x,z);g.gain.value=vol;
  if(lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;s.connect(f);f.connect(g);}else s.connect(g);
  g.connect(p);p.connect(snd.master);s.start();return true;
}
const ambAround=(r=30)=>[camera.position.x+(Math.random()<.5?r:-r),camera.position.z+(Math.random()<.5?r:-r)];
// more birds where trees are close, more again inside a park or wood
function ambDensity(){
  const W=world;
  if(!AMB.tree||AMB.tree.w!==W){const m=new Map();for(const t of W.trees||[]){const k=Math.floor(t[0]/32)*100000+Math.floor(t[1]/32);m.set(k,(m.get(k)||0)+1);}AMB.tree={w:W,m};}
  const cx=Math.floor(camera.position.x/32),cz=Math.floor(camera.position.z/32);let n=0;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)n+=AMB.tree.m.get((cx+i)*100000+cz+j)||0;
  const park=(W.green||[]).some(g=>pip(camera.position.x,camera.position.z,g[0]));
  return clamp(.4+n/40,.4,1.6)*(park?1.4:1);
}
// the nearest water as sample points along every pond outline and stream line
function ambWater(){
  if(!w3Bodies.length||AMB.wb===w3Bodies)return;
  AMB.wb=w3Bodies;const P=[],add=(r,line)=>{for(let i=0;i<r.length-(line?1:0);i++){const a=r[i],b=r[(i+1)%r.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12));
    for(let k=0;k<n;k++)P.push(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n);}};
  for(const b of w3Bodies)add(b.p);
  for(const r of world.waterLines||[])add(r.pts,true);
  AMB.wp=Float32Array.from(P);
}
function ambLoop(name){
  const s=AC.createBufferSource(),g=AC.createGain();s.buffer=AMB.buf[name];s.loop=true;g.gain.value=0;s.connect(g);return{s,g};
}
function ambUpdate(dt){
  if(!snd||!AC||!world||dt<=0)return;
  ambInit();if(!AMB.buf)return;
  const A=AMB,t=AC.currentTime,night=ENV.night.value,w=weather.kind==='clear'?0:weather.amt,rain=weather.kind==='rain'?w:0,snowy=weather.kind==='snow'?w:0;
  const mo=A.month??new Date().getMonth(),temp=A.temp??weather.temp,cx=camera.position.x,cz=camera.position.z;
  if((A.densT-=dt)<=0){A.densT=2;A.dens=ambDensity();}
  const fast=player.mode==='car'&&Math.abs(player.car.speed)>14;

  if((A.tb-=dt)<=0){A.tb=.5+Math.random()*5;
    const p=.5*A.dens*AMB_SEASON[mo]*(night<.4?1:0)*(1-smooth(.2,.55,rain))*(1-.5*snowy)*(fast?.4:1);
    if(Math.random()<p){const n=6;A.last=(A.last+1+Math.floor(Math.random()*(n-2)))%n;const[x,z]=ambAround();
      if(ambPlay(A.buf['bird'+A.last],x,z,(.2+Math.random()*.3)*AMB_G.bird,1+Math.random()*.7))A.n.bird++;}}

  if((A.to-=dt)<=0){A.to=30+Math.random()*60;
    if(night>.8&&Math.random()<.5&&rain<.5){sndAnimInit();const[x,z]=ambAround();if(ambPlay(SND_ANIM.buf.hoot,x,z,.25+Math.random()*.25,1+Math.random()*.3))A.n.owl++;}}

  if(A.td0!==null&&A.td0<5.4&&tod>=5.4&&rain<.5){
    let bx=0,bz=0,bd=-1;for(let i=0;i<12;i++){const a=Math.random()*TAU,r=90+Math.random()*60,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r,d=Math.hypot(x-world.center[0],z-world.center[1]);if(d>bd){bd=d;bx=x;bz=z;}}
    if(ambPlay(A.buf.rooster,bx,bz,AMB_G.rooster,1,2800))A.n.rooster++;}
  A.td0=tod;

  const dogsOk=rain<.5&&!fast;
  if((A.td-=dt)<=0){A.td=20+Math.random()*40;
    if(dogsOk&&Math.random()<.6){let hit=null,n=0;
      for(let i=0;i<12;i++){const a=Math.random()*TAU,r=22+Math.random()*33,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;if(world.inBuilding(x,z)){n++;hit=hit||[x,z];}}
      if(n>=2&&sfxAnimal('bark',hit[0],hit[1],{sp:'dog_yard',vol:2.2}))A.n.dog++;}}

  const cr=night>.7&&rain<.3&&(A.month!=null||mo>=4&&mo<=8)&&temp>8;
  if(cr&&!A.cs){const l=ambLoop('crickets');A.cs=l.s;A.cg=l.g;l.g.connect(snd.master);l.s.start();}
  if(A.cs){A.cv+=((cr?AMB_G.crickets:0)-A.cv)*(1-Math.exp(-dt/5));A.cg.gain.value=A.cv;if(!cr&&A.cv<.004){A.cs.stop();A.cs=A.cg=null;A.cv=0;}}

  ambWater();
  if(A.wp&&(A.sT-=dt)<=0){A.sT=.4;let bd=1e12,bx=0,bz=0;const P=A.wp;
    for(let i=0;i<P.length;i+=2){const d=(P[i]-cx)**2+(P[i+1]-cz)**2;if(d<bd){bd=d;bx=P[i];bz=P[i+1];}}
    A.sd=Math.sqrt(bd);
    const g=(1-smooth(0,75,A.sd))*AMB_G.stream;
    if(g>.004&&!A.ss){const l=ambLoop('stream');A.ss=l.s;A.sg=l.g;A.sp=AC.createStereoPanner();l.g.connect(A.sp);A.sp.connect(snd.master);l.s.start();}
    if(A.ss){A.sg.gain.setTargetAtTime(g,t,.4);A.sp.pan.setTargetAtTime(ambPan(bx,bz)*Math.min(1,A.sd/15),t,.4);if(g<=.004&&A.sg.gain.value<.004){A.ss.stop();A.ss=A.sg=A.sp=null;}}}

  if((A.tg-=dt)<=0){A.tg=3+Math.random()*6;
    const storm=Math.max(rain,snowy);
    if(!A.gs){const f=AC.createBiquadFilter(),g=AC.createGain();f.type='bandpass';f.frequency.value=450;f.Q.value=.6;g.gain.value=0;A.gs=AC.createBufferSource();A.gs.buffer=snd.buf;A.gs.loop=true;A.gs.connect(f);f.connect(g);g.connect(snd.master);A.gs.start();A.gg=g;A.gf=f;}
    A.gg.gain.setTargetAtTime(storm>.6?(.03+Math.random()*.09)*storm:0,t,1.2);A.gf.frequency.setTargetAtTime(300+Math.random()*500,t,1.5);}
}

// ---- blob shadows: one InstancedMesh of soft rounded rectangles under cars that have no shadow-map shadow ----
const AMBS={cap:1400,R:PHONE?140:230,box:90,mesh:null,list:[],t:0,n:0,pn:0};
{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');
  for(let i=0;i<10;i++){const k=i*1.3+.5;g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.roundRect(k,k*1.3,64-2*k,128-2.6*k,Math.max(3,18-k*1.2));g.fill();}
  const tex=new THREE.CanvasTexture(c);
  AMBS.mat=new THREE.MeshBasicMaterial({map:tex,color:0,transparent:true,depthWrite:false,opacity:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  AMBS.mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),AMBS.mat,AMBS.cap);AMBS.mesh.frustumCulled=false;AMBS.mesh.count=0;AMBS.mesh.renderOrder=1;scene.add(AMBS.mesh);}
const _bm=new THREE.Matrix4(),_bq=new THREE.Quaternion(),_bp=new THREE.Vector3(),_bs=new THREE.Vector3(),_Y=new THREE.Vector3(0,1,0);
function bsPut(i,x,y,z,h,ox,oz){_bq.setFromAxisAngle(_Y,h);_bm.compose(_bp.set(x+ox,y+.02,z+oz),_bq,_bs.set(3,1,5.9));AMBS.mesh.setMatrixAt(i,_bm);}
function ambShadow(dt){
  if(!world)return;
  const m=AMBS.mesh,cx=player.x,cz=player.z,far=AMBS.box*AMBS.box,R2=AMBS.R*AMBS.R;
  _bp.copy(sun.position).sub(sun.target.position);const sy=_bp.y/(_bp.length()||1),el=Math.asin(clamp(sy,.2,1)),off=Math.min(.55/Math.tan(el),2.2),hl=Math.hypot(_bp.x,_bp.z)||1,ox=-_bp.x/hl*off,oz=-_bp.z/hl*off;
  const night=ENV.night.value,w=weather.kind==='clear'?0:weather.amt;
  AMBS.mat.opacity=(.14+(1-night)*(.1+.36*sy))*(1-.55*w);
  if((AMBS.t-=dt)<=0){AMBS.t=.5;let n=0;
    for(const c of PARKED.cars){const d=(c.x-cx)**2+(c.z-cz)**2;if(d>R2||!PHONE&&d<far)continue;if(n>=AMBS.cap-120)break;bsPut(n++,c.x,c.y,c.z,c.h,ox,oz);}
    AMBS.pn=n;}
  let n=AMBS.pn;
  for(const c of world.cars){if(!c.g.visible)continue;const d=(c.x-cx)**2+(c.z-cz)**2;if(d>R2||d<far)continue;if(n>=AMBS.cap)break;bsPut(n++,c.x,c.g.position.y,c.z,c.h,ox,oz);}
  m.count=AMBS.n=n;m.instanceMatrix.needsUpdate=true;
}
{const f=updateEnv;updateEnv=function(dt){f(dt);ambUpdate(dt);ambShadow(dt);};}
