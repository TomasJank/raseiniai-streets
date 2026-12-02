// ---------- swim: swimming and wading, cars that float and sink, streams in carved channels (research/reports/swim.md) ----------
// water3 measures the distance to the bank; here that becomes a depth (a 1:2.2 slope from the bank, capped by the pond's size).
// Deeper than SW_IN the player swims at the surface instead of drowning; drowning is left only for a swimmer out of strength.
const SW_IN=1.1,SW_OUT=.95,SW_V=1.3,SW_RUN=2,SW_PITCH=1.45,SW_STAM=240,SW_CAR_H=1.4;
const SW={swim:false,blend:0,tread:1,ph:0,v:0,st:1,warned:0,ex:0,lv:0,bob:0,d:0,wy:0,drown:false,dry:null,from:null,body:null,wk:0,high:0,cross:0};
const w3D0=water3Depth;
// water3's own drowning fires past W3_BAND; it now only runs when a tired swimmer goes under (SW.drown)
water3Depth=(x,z)=>SW.drown?w3D0(x,z):Math.min(W3_BAND,w3D0(x,z));
const swArea=b=>b.ar||(b.ar=(b.bb[2]-b.bb[0])*(b.bb[3]-b.bb[1]));
function swLevel(x,z){const b=w3Body(x,z);return b&&b.L!=null?b.L:GY(x,z)+.03;}
function swDepth(x,z){const d=w3D0(x,z);if(!d)return 0;const b=w3Body(x,z);return Math.min(b?clamp(Math.sqrt(swArea(b))/16,1.6,3.6):1.6,.12+d*.45);}

// ---------- surface effects: ripple rings, spray and bubbles that break the surface ----------
const SW_RG=new THREE.RingGeometry(.86,1,40);SW_RG.rotateX(-Math.PI/2);
const swRings=[];
function swRing(x,y,z,r0,r1,dur,op){
  let o=swRings.find(q=>!q.m.visible);
  if(!o){if(swRings.length>=(PHONE?24:56))return;const m=new THREE.Mesh(SW_RG,new THREE.MeshBasicMaterial({color:0xe2ecee,transparent:true,depthWrite:false,opacity:0}));
    m.frustumCulled=false;m.renderOrder=2;scene.add(m);o={m};swRings.push(o);}
  o.m.visible=true;o.m.position.set(x,y+.025,z);Object.assign(o,{t:0,r0,r1,dur,op});
}
function swPts(n,size,op){
  const g=new THREE.BufferGeometry(),p=new Float32Array(n*3).fill(-1e4);g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const o=new THREE.Points(g,new THREE.PointsMaterial({color:0xeef3f4,size,map:glowTex,transparent:true,opacity:op,depthWrite:false}));
  o.frustumCulled=false;scene.add(o);return{o,p,v:new Float32Array(n*3),l:new Float32Array(n),top:new Float32Array(n),n,i:0,on:0};
}
const swSpray=swPts(PHONE?120:360,.22,.9),swBub=swPts(PHONE?60:200,.12,.75);
function swEmit(P,x,y,z,vx,vy,vz,life,top){const i=P.i=(P.i+1)%P.n,k=i*3;P.p[k]=x;P.p[k+1]=y;P.p[k+2]=z;P.v[k]=vx;P.v[k+1]=vy;P.v[k+2]=vz;P.l[i]=life;P.top[i]=top;P.on=1;}
function swPtsTick(P,dt,g){
  if(!P.on)return;let any=0;
  for(let i=0;i<P.n;i++){if(P.l[i]<=0)continue;const k=i*3;P.l[i]-=dt;
    P.v[k+1]-=g*dt;P.p[k]+=P.v[k]*dt;P.p[k+1]+=P.v[k+1]*dt;P.p[k+2]+=P.v[k+2]*dt;
    // spray ends where it falls back into the water, a bubble where its little dome tops out
    if(g>0?P.p[k+1]<P.top[i]&&P.v[k+1]<0:P.p[k+1]>P.top[i])P.l[i]=0;
    if(P.l[i]<=0){if(g>0&&Math.random()<.12)swRing(P.p[k],P.top[i],P.p[k+2],.1,.6,.8,.3);P.p[k+1]=-1e4;}else any=1;}
  P.on=any;P.o.geometry.attributes.position.needsUpdate=true;
}
function swFx(dt){
  // foam is unlit: dimmed at night by hand
  const L=1-.75*ENV.night.value;swSpray.o.material.color.setScalar(.95*L);swBub.o.material.color.setScalar(.95*L);
  for(const o of swRings){if(!o.m.visible)continue;const k=(o.t+=dt)/o.dur;if(k>=1){o.m.visible=false;continue;}
    o.m.scale.setScalar(o.r0+(o.r1-o.r0)*(1-(1-k)*(1-k)));o.m.material.opacity=o.op*(1-k)*(1-k);o.m.material.color.setRGB(.89*L,.93*L,.94*L);}
  swPtsTick(swSpray,dt,9.8);swPtsTick(swBub,dt,-1.5);
}
const swVol=(x,z,r)=>clamp(1-Math.hypot(x-camera.position.x,z-camera.position.z)/r,0,1);
function swSplash(x,y,z,imp,h,n){
  const v=swVol(x,z,140);
  swRing(x,y,z,1,3+imp*.25,1.5,.5);swRing(x,y,z,.6,2+imp*.15,1.1,.35);
  const fx=Math.sin(h),fz=Math.cos(h);
  for(let i=0,m=Math.min(swSpray.n>>1,(n||20)+imp*10|0);i<m;i++){const a=Math.random()*6.283,s=Math.random(),r=.5+Math.random()*1.2;
    swEmit(swSpray,x+fx*1.6+Math.cos(a)*r,y+.1,z+fz*1.6+Math.sin(a)*r,Math.cos(a)*(1+imp*.22)*s+fx*imp*.3,1.5+Math.random()*(1.5+imp*.4),Math.sin(a)*(1+imp*.22)*s+fz*imp*.3,3,y);}
  burst('lowpass',380+imp*35,.5,clamp(.1+imp*.03,0,.5)*v,.8+imp*.04);burst('bandpass',1500,.7,clamp(.04+imp*.014,0,.3)*v,.45,.04);
}

// ---------- on foot: wading and swimming ----------
const swBar=document.createElement('div');swBar.className='hud';swBar.id='swbar';swBar.hidden=true;swBar.innerHTML='<i></i>';
document.head.append(Object.assign(document.createElement('style'),{textContent:'#swbar{left:50%;bottom:calc(86px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(160px,40vw);height:6px;background:rgba(0,0,0,.45);border-radius:3px;overflow:hidden}#swbar i{display:block;height:100%;background:#8fd0e6;transition:background .3s}#swbar.low i{background:#ff6a5c}'}));
document.body.append(swBar);
$('#help').insertAdjacentHTML('beforeend','<kbd>Vanduo</kbd><span>Giliau nei metras plauki: W pirmyn, Shift greičiau (greičiau pavargsti). Iš skęstančios mašinos lipk su E</span>');
function swEnter(){
  const P=player;SW.swim=true;SW.v=Math.min(SW_V,Math.abs(P.speed||0)*.4);SW.tread=SW.v>.3?0:1;SW.ex=0;SW.drown=false;
  SW.lv=swLevel(P.x,P.z);const b=w3Body(P.x,P.z);SW.body=b;SW.from=SW.dry?[SW.dry[0],SW.dry[1]]:[P.x,P.z];
  swRing(P.x,SW.lv,P.z,.3,1.8,1.2,.55);burst('lowpass',650,.6,.12*swVol(P.x,P.z,60),.6);
  if(typeof CE!=='undefined'&&CE.ph==='walk')CE.ph=null;
}
function swLeave(){
  const P=player,b=SW.body;SW.swim=false;swBar.hidden=true;
  // across the big pond: in on one side, out on the far side
  if(b&&SW.from&&swArea(b)>2e4&&w3Body(P.x,P.z)===b){const d=Math.hypot(P.x-SW.from[0],P.z-SW.from[1]),diag=Math.hypot(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1]);
    if(d>Math.max(120,diag*.4)){SW.cross++;if(typeof aAdd==='function')aAdd('swim',1);toast('Perplaukei tvenkinį',Math.round(d)+' m');}}
  SW.body=null;
}
function swimStep(dt){
  const P=player,pm=PADN.my,px=PADN.mx;
  const fw=pm!=null?Math.max(0,pm):down('KeyW','ArrowUp')?1:0,bk=pm!=null?Math.max(0,-pm):down('KeyS','ArrowDown')?1:0;
  const turn=px!=null?-px:(down('KeyA','ArrowLeft')?1:0)-(down('KeyD','ArrowRight')?1:0);
  const tired=SW.st<=0,run=(down('ShiftLeft','ShiftRight')||pm>.9)&&!tired&&fw>0;
  const want=fw?fw*(run?SW_RUN:tired?.6:SW_V):-bk*.5;
  SW.v+=(want-SW.v)*Math.min(1,dt*(Math.abs(want)>Math.abs(SW.v)?1.6:1.1));
  P.h+=turn*(1.5+.5*(1-Math.min(1,Math.abs(SW.v))))*dt;
  // into the tread slowly: the legs drop and the body comes upright over about a second
  const tw=Math.abs(SW.v)<.3&&!fw?1:0;SW.tread+=(tw-SW.tread)*Math.min(1,dt*(tw>SW.tread?1.2:2.5));
  // front crawl: an arm enters the water ahead every half cycle, the stroke pulls steadily
  const p0=SW.ph%1,rate=SW.tread>.5?.7:(.42+.3*Math.min(1.6,Math.abs(SW.v)/SW_V));SW.ph+=dt*rate;const p=SW.ph%1;
  let nx=P.x+Math.sin(P.h)*SW.v*dt,nz=P.z+Math.cos(P.h)*SW.v*dt;
  const r=collideCar(nx,nz,.42,null);nx=r.x;nz=r.z;
  // a bank more than a metre over the water is a wall: swim along it to a low spot
  if(world.inBuilding(nx,nz)||!inWater(nx,nz)&&GY(nx,nz)+world.surf(nx,nz)-SW.lv>1){nx=P.x;nz=P.z;SW.v*=.3;
    if((SW.high+=dt)>1.2){SW.high=-8;toast('Per aukštas krantas','Plauk ten, kur krantas žemesnis.');}}
  const B=world.box;P.x=clamp(nx,B.minX,B.maxX);P.z=clamp(nz,B.minZ,B.maxZ);P.speed=SW.v;P.gait=0;
  SW.lv=swLevel(P.x,P.z);
  if(p<p0||p0<.5&&p>=.5){const s=p<p0?1:-1,fx=Math.sin(P.h),fz=Math.cos(P.h),lx=Math.cos(P.h),lz=-Math.sin(P.h),v=swVol(P.x,P.z,50);
    if(SW.tread<.5){swRing(P.x+fx*.75+lx*s*.2,SW.lv,P.z+fz*.75+lz*s*.2,.1,.8,1.1,.3);
      burst('lowpass',700+Math.random()*300,.7,(run?.05:.035)*v,.25);burst('bandpass',2100+Math.random()*600,1.4,.014*v,.15,.06);}
    else if(s>0){swRing(P.x,SW.lv,P.z,.25,1,1.4,.25);burst('lowpass',600,.7,.02*v,.3);}}
  if(Math.abs(SW.v)>.4&&(SW.wk-=dt)<=0){SW.wk=.5;swRing(P.x-Math.sin(P.h)*.9,SW.lv,P.z-Math.cos(P.h)*.9,.2,.9+SW.v*.4,1.6,.12);}
  SW.bob=.03*Math.sin(ENV.t.value*2.1)+(SW.tread<.5?.015*Math.sin(p*4*Math.PI):.02*Math.sin(p*4*Math.PI));
  // strength: about 300 m of swimming, a third of that flat out; cold water costs more
  const cold=weather.temp!=null&&weather.temp<4?1.6:1;
  SW.st=Math.max(0,SW.st-dt*cold*(run?3:fw?1:.25)/SW_STAM);
  if(SW.st<.25&&SW.warned<1){SW.warned=1;toast('Pavargai','Plauk į krantą, kol dar turi jėgų.');}
  if(SW.st<=0){if(SW.warned<2){SW.warned=2;toast('Nebeturi jėgų','Tik lėtai. Dar kiek ir nueisi dugnan.');}
    SW.ex+=dt;if(SW.ex>25&&w3D0(P.x,P.z)>6)swGoUnder();}
  swBar.hidden=false;swBar.firstChild.style.width=(SW.st*100).toFixed(1)+'%';swBar.classList.toggle('low',SW.st<.25);
  personMesh.position.set(P.x,SW.lv-.4,P.z);personMesh.rotation.y=P.h;
}
// out of strength far from the bank: water3's sequence (flail, sink, fade, wake on the bank)
function swGoUnder(){
  const P=player;swLeave();SW.drown=true;SW.blend=0;
  w3Foot={t:0,y:SW.lv};fight.pDown=W3_SINK+.5;P.speed=P.gait=0;w3Splash(P.x,SW.lv,P.z);hit(.6);shake=Math.max(shake,.3);notes([[330,.14],[262,.14],[196,.4]],'triangle',.1);
}
{const walkS0=walk;
  walk=function(dt){
    const P=player;
    if(SW.drown&&!w3Foot){SW.drown=false;SW.st=1;SW.warned=0;SW.ex=0;}
    const busy=P.mode!=='foot'||w3Foot||typeof CE!=='undefined'&&(CE.ph==='in'||CE.ph==='out');
    if(busy){if(SW.swim)swLeave();SW.blend=Math.max(0,SW.blend-dt*4);SW.wy=0;return walkS0(dt);}
    const D=swDepth(P.x,P.z);
    // thrown out of a car into deep water: no lying on the surface, he comes up swimming
    if(typeof CE!=='undefined'&&CE.ph==='bail'&&D>SW_IN){CE.ph=null;fight.pDown=0;P.hp=CE.hp;}
    if(SW.swim&&D<SW_OUT)swLeave();
    else if(!SW.swim&&D>SW_IN&&!(fight.pDown>0)&&!JUMP.air)swEnter();
    if(SW.swim){waterTick(dt);swimStep(dt);SW.blend=Math.min(1,SW.blend+dt*3);SW.d=D;return;}
    SW.blend=Math.max(0,SW.blend-dt*2.5);
    const x0=P.x,z0=P.z,w0=P.walk,wet=inWater(x0,z0);
    walkS0(dt);
    if(P.mode!=='foot'||w3Foot)return;
    // in a stream the carved ground already puts the feet on the bed: only the slowdown, rings and steps
    let D1=swDepth(P.x,P.z),ch=false;if(!D1&&(swCarve(P.x,P.z),SWG.w>0)){D1=SWG.w;ch=true;}
    const k=1-.5*clamp((Math.max(D,D1)-.25)/.8,0,1);
    if(k<1){P.x=x0+(P.x-x0)*k;P.z=z0+(P.z-z0)*k;P.walk=w0+(P.walk-w0)*k;P.speed*=k;}
    // out of the water only where the bank is low
    if(wet&&!inWater(P.x,P.z)&&GY(P.x,P.z)+world.surf(P.x,P.z)-swLevel(x0,z0)>.9){P.x=x0;P.z=z0;P.speed*=.5;}
    if(ch||inWater(P.x,P.z)){SW.lv=ch?SWG.L:swLevel(P.x,P.z);SW.d=D1;
      SW.wy+=((ch?0:Math.min(0,SW.lv-D1-(GY(P.x,P.z)+world.surf(P.x,P.z))))-SW.wy)*Math.min(1,dt*8);
      if(D1>.15&&Math.floor(P.walk/Math.PI)!==Math.floor(w0/Math.PI)){const v=swVol(P.x,P.z,40);
        swRing(P.x,SW.lv,P.z,.2,.8+D1*.4,1.1,.35);burst('bandpass',900+Math.random()*700,.8,clamp(D1,.2,1)*.05*v,.2);}}
    else{SW.wy*=Math.max(0,1-dt*8);SW.d=0;SW.dry=[P.x,P.z];SW.st=Math.min(1,SW.st+dt/20);if(SW.st>.5)SW.warned=0;SW.ex=0;}
    personMesh.position.y+=SW.wy;
  };}
// the swimmer's body: the front crawl near flat at the surface, back, shoulders and heels at the water line, head up; still, he treads
// water upright, elbows bent and hands sculling near the surface, legs working under him; the legs drop before the body comes upright
const _sa=new THREE.Vector3(),_sb=new THREE.Vector3(),_sS=new THREE.Vector3(),_sB=new THREE.Vector3(),_sL=new THREE.Vector3(),_sH=new THREE.Vector3(),
  _sU=new THREE.Vector3(),_sD=new THREE.Vector3(),_sq=new THREE.Quaternion(),_sup=new THREE.Vector3(0,1,0);
const SW_TREAD=.25;
const swS=(a,b,t)=>t<=a?0:t>=b?1:((t-a)/(b-a))**2*(3-2*(t-a)/(b-a));
// out = s along the spine (to the head) + c to the body's left + b out of the chest (down while swimming)
const swDir=(o,s,c,b,side)=>o.copy(_sS).multiplyScalar(s).addScaledVector(_sL,c*side).addScaledVector(_sB,b);
function swPose(o,B,w){
  // getting out he comes upright and drops the reach before he is up the bank
  const P=player,tr=SW.tread,tb=swS(.2,1,tr),tl=Math.min(1,tr*1.7),th=SW_PITCH*(1-tb)+SW_TREAD*tb,h=P.h,v=SW.swim?w:w*w;
  const p=SW.ph%1,T=2*Math.PI,roll=.3*Math.sin(p*T)*(1-tb)*v;
  o.rotation.order='YXZ';o.rotation.x=th*v;o.rotation.z=0;o.quaternion.multiply(_sq.setFromAxisAngle(_sup,roll));o.updateMatrixWorld(true);
  _sH.set(Math.sin(h),0,Math.cos(h));_sL.set(Math.cos(h),0,-Math.sin(h));
  const ct=Math.cos(th),st=Math.sin(th);_sS.set(0,ct,0).addScaledVector(_sH,st);_sB.set(0,-st,0).addScaledVector(_sH,ct);
  // the head looks ahead, level, not at the bottom, and does not roll with the body
  const hb=B.Head||B.head;if(hb){mhTurn(hb,_sq.setFromAxisAngle(_sL,-th*.8),w);mhTurn(hb,_sq.setFromAxisAngle(_sS,-roll),w);}
  const ch=B.spine_03||B.spine_02,nk=B.neck_01||hb;
  if(ch&&nk){ch.getWorldPosition(_sa);nk.getWorldPosition(_sb);
    o.position.x+=(P.x-_sa.x)*w;o.position.z+=(P.z-_sa.z)*w;o.position.y+=(SW.lv+SW.bob+.07+.04*(1-tb)-_sb.y)*w;o.updateMatrixWorld(true);}
  for(const s of[1,-1]){const n=s>0?'_l':'_r',ua=B['upperarm'+n],la=B['lowerarm'+n],hd=B['hand'+n],th1=B['thigh'+n],ca=B['calf'+n],ft=B['foot'+n],bl=B['ball'+n];
    // crawl: the arm pulls from ahead of the head down and back to the hip under water, then comes forward over the water, elbow up
    const q=(p+(s>0?0:.5))%1,sc=Math.sin(p*T*2+(s>0?0:Math.PI));
    if(ua&&la){
      if(q<.55){const k=swS(0,.55,q),a=Math.PI*k;swDir(_sU,Math.cos(a),.12,Math.sin(a),s);swDir(_sD,Math.cos(a+.6*Math.sin(Math.PI*k)),.05,Math.sin(a+.6*Math.sin(Math.PI*k)),s);}
      else{const k=(q-.55)/.45,u=Math.sin(Math.PI*k),c=-Math.cos(Math.PI*k);swDir(_sU,c,.6*u+.1,-.6*u,s);swDir(_sD,c+.5*u,.2*u,.25*u,s);}
      // tread: upper arms down and out, forearms forward near the surface, sculling in and out
      _sa.copy(_sup).multiplyScalar(-.7).addScaledVector(_sL,.55*s).addScaledVector(_sH,.25);_sU.normalize().lerp(_sa.normalize(),tb).normalize();
      mhAim(ua,la,_sU,v);
      if(hd){_sa.copy(_sH).multiplyScalar(.6).addScaledVector(_sL,s*(.05+.5*sc)).addScaledVector(_sup,.15);_sD.normalize().lerp(_sa.normalize(),tb).normalize();mhAim(la,hd,_sD,v);}}
    // flutter kick near the surface, toes pointed; treading, the thighs forward and down and the shins circling under him
    if(th1&&ca){const f=Math.sin(p*T*3+(s>0?0:Math.PI)),e=p*T+(s>0?0:Math.PI);
      swDir(_sU,-1,.06,.13+.1*f,s).normalize();_sa.copy(_sup).multiplyScalar(-1).addScaledVector(_sH,.75+.25*Math.sin(e)).addScaledVector(_sL,.25*s);
      _sU.lerp(_sa.normalize(),tl).normalize();mhAim(th1,ca,_sU,w);
      swDir(_sD,-1,.04,.2+.1*Math.sin(p*T*3+.8+(s>0?0:Math.PI)),s).normalize();
      _sa.copy(_sup).multiplyScalar(-1).addScaledVector(_sH,-.55+.4*Math.cos(e)).addScaledVector(_sL,.3*s*Math.sin(e));
      _sD.lerp(_sa.normalize(),tl).normalize();if(ft)mhAim(ca,ft,_sD,w);
      if(ft&&bl){swDir(_sa,-.9,0,.3,s);_sa.normalize().lerp(_sb.copy(_sH).addScaledVector(_sup,-.4).normalize(),tl).normalize();mhAim(ft,bl,_sa,w);}}
  }
}
{const t0=charTick;
  charTick=function(){
    t0();const st=CHAR.ready&&CHAR.list[PLAYER_I];if(!st||!st.o.visible||player.mode!=='foot')return;
    const e=MH.on&&MH.on[PLAYER_I],m=e&&e.st===st,o=m?e.o:st.o,B=m?e.bone:st.bone;
    if(SW.blend>.001)swPose(o,B,SW.blend);
    if(SW.wy<0&&SW.blend<1){o.position.y+=SW.wy*(1-SW.blend);o.updateMatrixWorld(true);}
  };}
{const p0=posePlayer;posePlayer=function(){if(!SW.swim)return p0();const P=player;poseAt(PLAYER_I,PLAYER_LOOK,P.x,P.z,P.h,SW_PITCH*SW.blend,SW.lv-1.1-GY(P.x,P.z),P.walk,0,false,0,null);};}
// the camera follows the swimmer's water line and never dips under any water
{const d0=desiredCam;desiredCam=function(out){d0(out);if(player.mode==='foot'&&SW.blend>0)out.y+=SW.blend*(SW.lv-.45-GY(player.x,player.z));};}
{const f0=camFeel;camFeel=function(dt){f0(dt);swHole();
  const c=camera.position;let moved=false;
  if(player.mode==='foot'&&SW.blend>0){look.y+=SW.blend*(SW.lv-.45-GY(player.x,player.z));moved=true;}
  if(inWater(c.x,c.z)){const y=swLevel(c.x,c.z)+.4;if(c.y<y){c.y=y;moved=true;}}
  if(moved)camera.lookAt(look);};}
// no fighting in deep water: foes wait, the player cannot swing or dodge; foes wait on the bank while he wades a pond too
{const f0=fightStep;fightStep=function(p,dt){if((SW.swim||inWater(player.x,player.z))&&p.mode==='fight'){p.mv=null;p.h=lerpAngle(p.h,Math.atan2(player.x-p.x,player.z-p.z),Math.min(1,dt*4));return[0,0];}return f0(p,dt);};}
{const a0=attack;attack=function(k){if(SW.swim)return;return a0(k);};}
{const d0=startDodge;startDodge=function(s){if(SW.swim)return;return d0(s);};}
// police do not drive in after a swimmer and cannot arrest one
{const d0=driveCop;driveCop=function(c,dt){const x=c.x,z=c.z;d0(c,dt);if(!c.sw&&inWater(c.x,c.z)&&!inWater(x,z)){c.x=x;c.z=z;c.speed=Math.min(c.speed,0);syncCar(c);}};}
{const u0=updatePolice;updatePolice=function(dt){u0(dt);if(SW.swim&&bustT>0){bustT=0;$('#bust').parentNode.hidden=true;}};}
// a sinking car cannot be got back into
{const n0=nearestCar;nearestCar=function(r){const c=n0(r);return c&&c.sw?null:c;};}
// saves: never in the water; a sunk car is not kept
if(typeof stSnap==='function'){const s0=stSnap;stSnap=function(){s0();const S=save.st;if(!S)return;
  if(S.car&&(world.cars.find(c=>c.sw&&Math.abs(c.x-S.car.x)<.1&&Math.abs(c.z-S.car.z)<.1)))S.car=null;
  if(inWater(S.x,S.z)||!S.foot&&!S.car){const q=SW.dry&&!inWater(SW.dry[0],SW.dry[1])?SW.dry:w3Home();S.x=r2(q[0]);S.z=r2(q[1]);S.foot=true;}};}
if(typeof stRestore==='function'){const r0=stRestore;stRestore=function(){r0();if(player.mode==='foot'&&inWater(player.x,player.z)){[player.x,player.z]=w3Home();snapCamera();}};}
// goals: drowning is no longer an achievement; swimming across the big pond is
if(typeof ACH!=='undefined'){const a=ACH.find(q=>q[0]==='drown');if(a){a[0]='swim';a[1]='Perplaukė';a[2]='Perplauk didįjį tvenkinį';}GN.swim=GN.drown;}

// ---------- cars: float nose-down, settle over a few seconds and come to rest on the bottom ----------
// any car in water (the player's, traffic, police, abandoned). c.sunk holds a dummy whose clock never reaches water3's timeline, so
// water3 and the other c.sunk checks leave the car alone while this moves it (the clock is wound back every frame).
const swHold=()=>({t:-100,v:0,y:0,rx:0});
const _sgM=new THREE.MeshBasicMaterial({map:glowTex,color:0xfff0c8,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
const _sgG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
function swCarStart(c){
  const sp=Math.abs(c.speed)||0,vy=c.ride?Math.min(0,c.ride.vy||0):0,imp=Math.hypot(sp,vy),lv=swLevel(c.x,c.z);
  c.sw={t:0,v:c.speed,y:Math.min(c.g.position.y,lv+.2),vy,lv,p:c.g.rotation.x||0,pv:0,r:c.g.rotation.z||0,rest:0,rt:0,lt:0,gt:0,bt:0,rp:0,under:false,gl:null,imp,seed:Math.random()*6.28,pl:c===player.car&&player.mode==='car'};
  c.sunk=swHold();c.stun=1e3;c.speed=0;c.dead=true;
  if(c.cop){const i=cops.indexOf(c);if(i>=0)cops.splice(i,1);if(c.bar)c.bar[0].material=c.bar[1].material=copOff;}
  swSplash(c.x,lv,c.z,imp,c.h,30);
  if(c.sw.pl){shake=Math.max(shake,Math.min(.8,.2+imp/25));hit(Math.min(1,.3+imp/30));toast('Skęsti','Spausk E ir lipk lauk, kol mašina plūduriuoja.');if(typeof dlgEvent==='function')dlgEvent('sunk');}
}
function swCarTick(c,dt){
  const s=c.sw,t=s.t+=dt,lv=s.lv;c.sunk.t=-100;
  if(!s.rest){const v=s.v*Math.exp(-1.3*t),nx=c.x+Math.sin(c.h)*v*dt,nz=c.z+Math.cos(c.h)*v*dt;if(inWater(nx,nz)){c.x=nx;c.z=nz;}}
  const bot=lv-swDepth(c.x,c.z),sub=clamp((lv-s.y)/SW_CAR_H,0,1),fill=clamp(t/5.5,0,1);
  // buoyant at first (floats 40% under), the cabin fills and it goes; water drag damps the bob
  s.vy+=(9.8*(sub*(2.6-1.9*fill)-1)-2.6*s.vy)*dt;s.y+=s.vy*dt;
  if(s.y<=bot){if(s.vy<-.6&&!s.rest){s.bt=1;swRing(c.x,lv,c.z,1.5,4,2,.3);}s.y=bot;s.vy=0;s.rest+=dt;}
  // front heavy: the nose goes down while afloat and levels on the bottom
  const tp=s.rest>0?.05+.04*Math.sin(s.seed):(.1+.32*fill)*Math.min(1,sub*3);
  s.pv+=((tp-s.p)*5-s.pv*3)*dt;s.p+=s.pv*dt;
  s.r+=((s.rest>0?.04*Math.sin(s.seed*3):.06*Math.sin(t*1.2+s.seed)*(1-fill))-s.r)*Math.min(1,dt*2);
  c.g.rotation.order='YXZ';c.g.rotation.set(s.p,c.h,s.r);c.g.position.set(c.x,s.y,c.z);
  const top=s.y+SW_CAR_H-.1,under=top<lv;
  if(under&&!s.under){s.under=true;for(let i=0;i<24;i++)swEmit(swBub,c.x+(Math.random()-.5)*1.6,lv,c.z+(Math.random()-.5)*3,(Math.random()-.5)*.4,.5+Math.random()*.6,(Math.random()-.5)*.4,.6,lv+.16);
    swRing(c.x,lv,c.z,1,3.5,1.8,.45);}
  const near=swVol(c.x,c.z,60);
  // bubbles breaking the surface over the car: many while it fills, fewer once it lies still
  const rate=s.rest>0?Math.max(0,8-s.rt*.6):sub>.2?6+16*fill:0;
  if(near>0&&Math.random()<rate*dt*(PHONE?.5:1)){const a=Math.random()*6.28,r=Math.random();
    const bx=c.x+Math.sin(c.h)*(Math.random()-.4)*2.4+Math.cos(a)*r*.7,bz=c.z+Math.cos(c.h)*(Math.random()-.4)*2.4+Math.sin(a)*r*.7;
    swEmit(swBub,bx,lv,bz,0,.35+Math.random()*.4,0,.5,lv+.1+Math.random()*.1);if(Math.random()<.35)swRing(bx,lv,bz,.1,.5+Math.random()*.4,1,.35);}
  if(!s.rest&&(s.rp-=dt)<=0){s.rp=.9;swRing(c.x,lv,c.z,1.6,4.5,2.4,.16);}
  // the engine dies with a gurgle
  if(near>0&&(s.gt-=dt)<=0&&s.rt<4){s.gt=.07+Math.random()*.3*(1+fill);const v=near*(1-.5*fill)*(s.pl?1.4:1);
    tone(140+Math.random()*220,70+Math.random()*40,.05*v,.1+Math.random()*.12);if(Math.random()<.5)burst('lowpass',250+Math.random()*450,1.4,.05*v,.3);}
  // at night the headlights glow through the water over the car's nose, then fail
  const night=ENV.night.value,fz=Math.sin(c.h),fx=Math.cos(c.h);
  if(under)s.lt+=dt;
  const lamp=night>.15?night*Math.exp(-s.lt/7)*(s.lt>3?.75+.25*Math.sin(t*31+Math.sin(t*7)*3):1):0;
  // fixfreeze shares one lamp pair across the fleet: only while it still hangs on this car
  if(c.lamps&&c.lamps.sl.length&&c.lamps.sl[0].parent===c.g.userData.body)for(const l of c.lamps.sl)l.intensity=260*lamp*(under?.45:1);
  if(lamp>.01&&lv-(s.y+.7)>0){if(!s.gl){s.gl=new THREE.Mesh(_sgG,_sgM.clone());s.gl.frustumCulled=false;s.gl.renderOrder=3;scene.add(s.gl);}
    const dep=lv-(s.y+.7);s.gl.visible=true;s.gl.position.set(c.x+fz*(2.4+dep*.8),lv+.03,c.z+fx*(2.4+dep*.8));s.gl.scale.setScalar(2.2+dep*1.6);s.gl.rotation.y=c.h;
    s.gl.material.opacity=lamp*clamp(dep*3,0,1)*.55/(1+dep*.6);}
  else if(s.gl)s.gl.visible=false;
  // whoever stays in is pushed out once the roof is under (or after 8 s on the bottom of a shallow pond)
  if(c===player.car&&player.mode==='car'&&(under||t>8))swPushOut(c);
  if(s.rest>0){s.rt+=dt;const cx=c.x-camera.position.x,cz=c.z-camera.position.z,d=Math.hypot(cx,cz);
    camera.getWorldDirection(_sa);const seen=d<70||(cx*_sa.x+cz*_sa.z)/d>.5&&d<400;
    if(s.rt>40&&!seen||s.rt>240)swCarDone(c);}
}
function swPushOut(c){
  enterExit();if(player.mode!=='foot')return;
  const s=c.sw;player.x=c.x+Math.cos(c.h)*.9;player.z=c.z-Math.sin(c.h)*.9;player.h=c.h;personMesh.visible=true;
  SW.dry=null;swEnter();SW.v=0;SW.tread=1;SW.blend=1;
  swRing(player.x,s.lv,player.z,.3,2.2,1.4,.6);for(let i=0;i<14;i++)swEmit(swBub,player.x+(Math.random()-.5),s.lv,player.z+(Math.random()-.5),0,.6,0,.4,s.lv+.15);
  burst('lowpass',500,.6,.15,.7);toast('Išnėrei','Mašina liko dugne. Plauk į krantą.');
}
function swCarDone(c){
  const s=c.sw;if(s.gl){scene.remove(s.gl);s.gl.material.dispose();}
  if(c.ai&&!c.cop&&w3Place(c)){c.sw=null;c.sunk=null;c.hp=1;c.dead=false;c.stun=0;c.steer=0;c.g.rotation.x=c.g.rotation.z=0;fixCar(c);syncCar(c);return;}
  // the headlamp pair stays in the scene (a light leaving it relinks every lit material)
  if(c.lamps)for(const l of c.lamps.sl){l.intensity=0;worldGroup.add(l,l.target);}
  c.sw=null;worldGroup.remove(c.g);const i=world.cars.indexOf(c);if(i>=0)world.cars.splice(i,1);
  if(player.car===c)player.car=null;if(drv.last===c)drv.last=null;if(drv.cur===c)drv.cur=null;
}
// the player's own car: drives on through water under half a metre deep, deeper it starts the sequence above
sinkStep=function(c,dt){
  waterTick(dt);
  if(!c.sw){if(!inWater(c.x,c.z)||c.ride&&c.ride.air>.05)return false;
    if(swDepth(c.x,c.z)<.45){const sp=Math.abs(c.speed);c.speed*=Math.exp(-1.4*dt);
      if(sp>2&&Math.random()<dt*sp*1.5){const lv=swLevel(c.x,c.z);for(const k of[-1,1])swEmit(swSpray,c.x+Math.cos(c.h)*k*.9,lv+.1,c.z-Math.sin(c.h)*k*.9,Math.cos(c.h)*k*1.5,1+sp*.15,-Math.sin(c.h)*k*1.5,1.5,lv);}
      return false;}
    swCarStart(c);}
  player.x=c.x;player.z=c.z;return true;
};
{const u0=updateTraffic;
  updateTraffic=function(dt){
    if(dt>0&&world)for(const c of world.cars)if(!c.sw&&!c.sunk&&!(c===player.car&&player.mode==='car')&&inWater(c.x,c.z))swCarStart(c);
    u0(dt);
    if(dt>0&&world){for(const c of world.cars.slice())if(c.sw)swCarTick(c,dt);swFx(dt);
      // the player's car in the shallows sits on the bottom with the water round its wheels
      const c=player.car;if(c&&!c.sw&&player.mode==='car'&&inWater(c.x,c.z)){const y=swLevel(c.x,c.z)-swDepth(c.x,c.z);if(y<c.g.position.y)c.g.position.y=y;}}
  };}

// ---------- streams: a channel cut into the ground instead of a flat ribbon on the grass ----------
// OSM streams and ditches and the cadastre's narrower streams (rivers of 8 m and up keep their sheet) come here from buildWorld.
// The water sits dep below the banks on a 1:2 slope and GY is lowered to match, so people and cars step down into it. The
// terrain meshes (every grainShader material) discard their fragments over the channel through a top-down mask of the channel
// footprints, 1 km across around the camera, so the real banks show through. Under roads, paths and buildings, and where the cadastre
// has the stream in a pipe, there is no channel and a concrete culvert mouth stands at each end. Phones keep the flat ribbons.
let swChan=[];
const SW_PIPE=/*SW_PIPE*/[];
const SWG={st:null,ix:null,S:null,nx:0,nz:0,x0:0,z0:0,L:0,w:0};
const SWH={S:1024,rt:null,cam:null,scene:new THREE.Scene(),c:new THREE.Vector2(1e9,1e9),U:{uSwH:{value:null},uSwC:{value:new THREE.Vector2(1e9,1e9)}}};
{const gs=grainShader;grainShader=function(sh){gs(sh);if(PHONE)return;Object.assign(sh.uniforms,SWH.U);
  sh.fragmentShader=sh.fragmentShader.replace('varying vec2 vWXZ;','varying vec2 vWXZ;\nuniform sampler2D uSwH;uniform vec2 uSwC;float swH1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float swVN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(swH1(i),swH1(i+vec2(1,0)),f.x),mix(swH1(i+vec2(0,1)),swH1(i+vec2(1,1)),f.x),f.y);}')
    .replace('void main() {',`void main() {
    #ifndef SW_BANK
    {vec2 hu=vec2(vWXZ.x-uSwC.x,uSwC.y-vWXZ.y)/${SWH.S}.+.5;if(hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.){float r=texture2D(uSwH,hu).r;if(r>.95||r>.05&&r>clamp(.5+1.3*(.6*swVN(vWXZ*2.5)+.4*swVN(vWXZ*7.)-.5),.05,.95))discard;}}
    #endif`);};}
// the mask (half-metre texels) follows the camera in 200 m steps
function swHole(){
  if(!SWH.scene.children.length)return;const c=camera.position;if(Math.hypot(c.x-SWH.c.x,c.z-SWH.c.y)<200)return;
  if(!SWH.rt){SWH.rt=new THREE.WebGLRenderTarget(2048,2048,{format:THREE.RedFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});
    const h=SWH.S/2;SWH.cam=new THREE.OrthographicCamera(-h,h,h,-h,1,3000);SWH.cam.up.set(0,0,-1);}
  SWH.c.set(Math.round(c.x),Math.round(c.z));SWH.cam.position.set(SWH.c.x,1500,SWH.c.y);SWH.cam.lookAt(SWH.c.x,0,SWH.c.y);SWH.cam.updateMatrixWorld();
  const was=renderer.getRenderTarget(),cc=new THREE.Color(),ca=renderer.getClearAlpha();renderer.getClearColor(cc);
  renderer.setRenderTarget(SWH.rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(SWH.scene,SWH.cam);renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);
  SWH.U.uSwH.value=SWH.rt.texture;SWH.U.uSwC.value.copy(SWH.c);
}
// the lawn's own shader (map colour, photo tiles, grain, wet, snow) without the channel hole; the grass rows take it, the mud keeps
// its plain vertex colour (grainShader's surface classes would read the mud as snow-catching ground). The map is read at the bank's
// outer edge (aSwL): nearer the channel it holds the photo's dark water.
const swBankMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});swBankMat.userData.keep=true;
swBankMat.onBeforeCompile=sh=>{sh.fragmentShader='#define SW_BANK\n'+sh.fragmentShader;
  worldGroup.children.find(o=>o.isMesh&&o.userData.grass&&o.geometry.parameters).material.onBeforeCompile(sh);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aSwL;varying vec2 vSwL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSwL=aSwL;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSwL;').replace('gmap(vWXZ)','gmap(vSwL)').replace('#include <alphamap_fragment>','diffuseColor.rgb=mix(vColor.rgb,diffuseColor.rgb,smoothstep(0.,.05,vColor.g-vColor.r));\n#include <alphamap_fragment>');};
const SW_REED=(()=>{const g=new THREE.BufferGeometry(),p=[],c=[];
  for(let i=0;i<7;i++){const a=i*2.4,r=.04+.1*((i*37)%7)/7,h=.9+.5*((i*53)%9)/9,x=Math.cos(a)*r,z=Math.sin(a)*r,tx=Math.cos(a+1.3)*.035,tz=Math.sin(a+1.3)*.035,lx=x*1.8,lz=z*1.8;
    p.push(x-tx,0,z-tz,x+tx,0,z+tz,lx,h,lz);const k=(i%3)*.04;c.push(.20+k,.26+k,.10,.20+k,.26+k,.10,.42+k,.40+k,.20);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;})();
// half width, water depth and bank height by kind
const SW_CUT=.6;
function swKind(k,w){return k==='ditch'||k==='drain'?{hw:w/2,wd:.22,dep:.38}:w>=3.5?{hw:w/2,wd:.7,dep:.6}:{hw:w/2,wd:.4,dep:.48};}
function swChanBuild(W,G0){
  const lines=swChan;swChan=[];SWH.scene.clear();SWH.c.set(1e9,1e9);if(!lines.length)return;
  const pipe=(x,z)=>SW_PIPE.some(l=>{for(let i=0;i<l.length-2;i+=2){const ax=l[i],az=l[i+1],dx=l[i+2]-ax,dz=l[i+3]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(x-ax-dx*t,z-az-dz*t)<3)return true;}return false;});
  // a stream leaving a dammed pond runs through the dam in a pipe (terrain2)
  const under=(x,z,hw)=>W.inBuilding(x,z)||water3At(x,z)||typeof t2DamAt==='function'&&t2DamAt(x,z)||W.roadSegs(x,z).some(s=>{const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)<s[4].w/2+hw+.8;});
  const bp=[],bc=[],bl=[],bi=[],wp=[],wc=[],wn=[],wf=[],hp=[],fp=[],fc=[],segs=[],reeds=[],top=swTop(lines);
  const vert=(a,c,l=a)=>{bp.push(...a);bc.push(...c);bl.push(l[0],l[2]);return bp.length/3-1;};
  const tri=(a,b,d,ca,cb,cd)=>bi.push(vert(a,ca),vert(b,cb),vert(d,cd));
  // both windings, so no face of the culvert is lit from behind
  const quad=(a,b,c,d,ca,cb,cc,cd,two)=>{tri(a,b,c,ca,cb,cc);tri(a,c,d,ca,cc,cd);if(two){tri(a,c,b,ca,cc,cb);tri(a,d,c,ca,cd,cc);}};
  // wet mud at the water, bare earth up the slope, grass over the top
  const mud=(x,z,o)=>{const n=.85+.3*Math.abs(Math.sin(x*1.7+z*2.3)*Math.cos(x*.9-z*1.3));return o<.3?[.2*n,.17*n,.12*n]:o<1?[.34*n,.29*n,.2*n]:[.24*n,.31*n,.14*n];};
  // a concrete headwall across the channel end with a dark pipe in it, facing the open water along f
  const mouth=(x,z,fx,fz,K,L)=>{const lx=-fz,lz=fx,hw=K.hw+.4,y0=L-K.wd-.1,y1=Math.max(L+.3,G0(x,z)+.12),c=[.55,.55,.52],d=[.05,.05,.05];
    const P=(u,v,y)=>[x+lx*u+fx*v,y,z+lz*u+fz*v],box=[[-hw,-.12],[hw,-.12],[hw,.12],[-hw,.12]];
    for(let i=0;i<4;i++){const a=box[i],b=box[(i+1)%4];quad(P(a[0],a[1],y0),P(b[0],b[1],y0),P(b[0],b[1],y1),P(a[0],a[1],y1),c,c,c,c,true);}
    quad(P(-hw,-.12,y1),P(hw,-.12,y1),P(hw,.12,y1),P(-hw,.12,y1),c,c,c,c,true);
    const r=Math.min(.4,K.hw*.75),cy=L+r*.25,o=P(0,.13,cy);
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2,b=(i+1)/10*Math.PI*2;tri(o,P(Math.cos(a)*r,.13,cy+Math.sin(a)*r),P(Math.cos(b)*r,.13,cy+Math.sin(b)*r),d,d,d);tri(o,P(Math.cos(b)*r,.13,cy+Math.sin(b)*r),P(Math.cos(a)*r,.13,cy+Math.sin(a)*r),d,d,d);}};
  for(const ln of lines){
    const K=swKind(ln.k,ln.w),P=densify(ln.pts,2.5);if(P.length<2)continue;
    // the outer grass reaches over the cadastre channel's full width, which the ground photo map paints pale
    // from the mask's edge (hw+1.9, frayed over the next 0.8 m) the bank runs just under the ground as drawn, so the two meet without a step
    const wide=ln.k==='grpk'&&1.11*ln.w-K.hw+1>3.1,OFF=[-.3,0,K.dep*1.2,K.dep*2+.15,1.9,wide?1.11*ln.w-K.hw+1:3.1];
    // downstream from the higher end
    if(G0(P[0][0],P[0][1])<G0(P[P.length-1][0],P[P.length-1][1]))P.reverse();
    const n=P.length,L=new Float32Array(n),hid=new Uint8Array(n),N=[];
    for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;N.push([-dz/l,dx/l,dx/l,dz/l]);
      // where the 60 m DEM bulges over the stream's line the water would sink metres into the ground between walls: it is never cut
      // more than SW_CUT under the banks, and climbs with the ground there instead
      L[i]=Math.max(Math.min(i?L[i-1]:1e9,G0(P[i][0],P[i][1])-K.dep),G0(P[i][0],P[i][1])-K.dep-SW_CUT);hid[i]=under(P[i][0],P[i][1],K.hw)||pipe(P[i][0],P[i][1])?1:0;}
    // banks: a ring of vertices across each point, shared by the strips on both sides of it; each side runs from under the water
    // up the 1:2 slope, and its outer edge (past the mask's hw+1.9) always meets the ground
    const ring=new Int32Array(n).fill(-1),at=i=>{if(ring[i]<0){ring[i]=bp.length/3;const p=P[i],nn=N[i];
      for(const s of[-1,1])for(const o of OFF){const d=K.hw+o,x=p[0]+nn[0]*d*s,z=p[1]+nn[1]*d*s,t=o>1.8?top(x,z):NaN,e=K.hw+Math.max(o,OFF[OFF.length-1]);
        vert([x,o<0?L[i]+o*.6:o>1.8?(t===t?t+(wide?.03:-.02):G0(x,z)+.03):Math.min(G0(x,z),L[i]+o*.5),z],mud(x,z,o),[p[0]+nn[0]*e*s,0,p[1]+nn[1]*e*s]);}}return ring[i];};
    for(let i=0;i<n-1;i++){if(hid[i]||hid[i+1])continue;
      const a=P[i],b=P[i+1],na=N[i],nb=N[i+1],ra=at(i),rb=at(i+1),m=OFF.length;
      segs.push(a[0],a[1],b[0],b[1],L[i],L[i+1],K.hw,K.wd);
      for(let k=0;k<2*m;k++){if(k%m===m-1)continue;bi.push(ra+k,rb+k,rb+k+1,ra+k,rb+k+1,ra+k+1);}
      const fx=b[0]-a[0],fz=b[1]-a[1],fl=Math.hypot(fx,fz)||1,F=[fx/fl*W4_FLOW,fz/fl*W4_FLOW],wv=(p,nn,o,Lv)=>[p[0]+nn[0]*o,Lv,p[1]+nn[1]*o];
      {const o=K.hw+.1,A=wv(a,na,-o,L[i]),B=wv(b,nb,-o,L[i+1]),C=wv(b,nb,o,L[i+1]),D=wv(a,na,o,L[i]);
        for(const v of[A,C,B,A,D,C]){wp.push(...v);wc.push(...W3_COL);wn.push(0,1,0);wf.push(...F);}}
      // the footprint the terrain gives way over; the grass map sees it too (layer 7) and grows nothing there
      {const R=K.hw+1.9,A=wv(a,na,-R,G0(a[0],a[1])+.6),B=wv(b,nb,-R,G0(b[0],b[1])+.6),C=wv(b,nb,R,G0(b[0],b[1])+.6),D=wv(a,na,R,G0(a[0],a[1])+.6);hp.push(...A,...B,...C,...A,...C,...D);
        // and 0.8 m on each side where the mask fades out, so the ground's edge frays instead of a straight cut
        for(const s of[-1,1]){const A=wv(a,na,R*s,0),B=wv(b,nb,R*s,0),C=wv(b,nb,(R+.8)*s,0),D=wv(a,na,(R+.8)*s,0);fp.push(...A,...B,...C,...A,...C,...D);fc.push(1,1,1,1,1,1,0,0,0,1,1,1,0,0,0,0,0,0);}}
      if(((i*7919+n)%5)<3){const s=(i*31+n)%2?1:-1,o=.05+((i*13)%7)/7*.55,rx=a[0]+na[0]*(K.hw+o)*s,rz=a[1]+na[1]*(K.hw+o)*s;reeds.push(rx,rz,Math.min(G0(rx,rz)-.02,L[i]+o*.5),(i*2.7)%6.28,.7+((i*17)%9)/12);}
    }
    for(let i=1;i<n;i++){if(hid[i]===hid[i-1])continue;const j=hid[i]?i-1:i,o=hid[i]?1:-1,p=P[j],nn=N[j];mouth(p[0]+nn[2]*o*.3,p[1]+nn[3]*o*.3,-nn[2]*o,-nn[3]*o,K,L[j]);}
  }
  if(!segs.length)return;
  const geo=(p,c,nn)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(c)g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));if(nn)g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));return g;};
  const bg2=geo(bp,bc);bg2.setAttribute('aSwL',new THREE.Float32BufferAttribute(bl,2));bg2.setIndex(bi);bg2.computeVertexNormals();
  const banks=new THREE.Mesh(bg2,swBankMat);banks.receiveShadow=true;worldGroup.add(banks);
  const wg=geo(wp,wc,wn);wg.setAttribute('aFlow',new THREE.Float32BufferAttribute(wf,2));
  const water=new THREE.Mesh(wg,waterMat);water.receiveShadow=true;worldGroup.add(water);
  const hg=geo(hp),block=new THREE.Mesh(hg,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));block.layers.set(7);block.frustumCulled=false;worldGroup.add(block);
  // drawn with max blending, so overlapping footprints and fades never darken each other
  const mx=c=>new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:c,side:THREE.DoubleSide,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
  SWH.scene.add(new THREE.Mesh(hg,mx(false)),new THREE.Mesh(geo(fp,fc),mx(true)));
  const rn=Math.min(reeds.length/5,5000)|0;
  if(rn){const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});m.userData.keep=true;
    m.onBeforeCompile=sh=>{sh.uniforms.uT=ENV.t;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(uT*1.4+instanceMatrix[3].x*.7+instanceMatrix[3].z*.5)*.06*position.y;');};
    const im=new THREE.InstancedMesh(SW_REED,m,rn),M=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),sc=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
    for(let i=0;i<rn;i++){const r=reeds.slice(i*5,i*5+5);q.setFromAxisAngle(up,r[3]);M.compose(v.set(r[0],r[2]-.05,r[1]),q,sc.setScalar(r[4]));im.setMatrixAt(i,M);}
    im.receiveShadow=true;worldGroup.add(im);W.swReeds=im;}
  // the carve grid for GY: 8 m cells, every segment in the cells its bank reaches
  const B=W.box,C=8,x0=B.minX-300,z0=B.minZ-300,nx=Math.ceil((B.maxX-B.minX+600)/C),nz=Math.ceil((B.maxZ-B.minZ+600)/C),cnt=new Int32Array(nx*nz+1),ns=segs.length/8;
  const cells=(q,f)=>{const o=q*8,r=segs[o+6]+3,i0=Math.max(0,Math.floor((Math.min(segs[o],segs[o+2])-r-x0)/C)),i1=Math.min(nx-1,Math.floor((Math.max(segs[o],segs[o+2])+r-x0)/C)),
    j0=Math.max(0,Math.floor((Math.min(segs[o+1],segs[o+3])-r-z0)/C)),j1=Math.min(nz-1,Math.floor((Math.max(segs[o+1],segs[o+3])+r-z0)/C));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)f(j*nx+i);};
  for(let q=0;q<ns;q++)cells(q,k=>cnt[k+1]++);
  for(let k=0;k<nx*nz;k++)cnt[k+1]+=cnt[k];
  const fill=cnt.slice(),ix=new Int32Array(cnt[nx*nz]);for(let q=0;q<ns;q++)cells(q,k=>{ix[fill[k]++]=q;});
  Object.assign(SWG,{st:cnt,ix,S:new Float32Array(segs),nx,nz,x0,z0});
  W.swChan={banks,water,n:ns};
}
// the top of the ground as drawn (grass sheets, the ground plane, fix_ground's finer cells) near the channels, or NaN
function swTop(lines){
  const C=8,K=(i,j)=>i*100003+j,want=new Set(),cell=new Map();
  for(const ln of lines)for(const p of densify(ln.pts,4)){const i=Math.floor(p[0]/C),j=Math.floor(p[1]/C);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)want.add(K(i+a,j+b));}
  for(const o of worldGroup.children){if(!o.isMesh||!o.userData.grass)continue;o.updateMatrixWorld();
    const e=o.matrixWorld.elements,P=o.geometry.attributes.position.array,I=o.geometry.index&&o.geometry.index.array,n=(I?I.length:P.length/3)/3,v=new Float32Array(9);
    for(let t=0;t<n;t++){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
      for(let q=0;q<3;q++){const k=(I?I[t*3+q]:t*3+q)*3,x=P[k],y=P[k+1],z=P[k+2],X=e[0]*x+e[4]*y+e[8]*z+e[12],Z=e[2]*x+e[6]*y+e[10]*z+e[14];
        v[q*3]=X;v[q*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];v[q*3+2]=Z;x0=Math.min(x0,X);x1=Math.max(x1,X);z0=Math.min(z0,Z);z1=Math.max(z1,Z);}
      if(x1-x0<1e-3&&z1-z0<1e-3||x1-x0>60||z1-z0>60)continue;
      for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=K(i,j);if(!want.has(k))continue;
        (cell.get(k)||cell.set(k,[]).get(k)).push(v.slice());}}}
  return(x,z)=>{const l=cell.get(K(Math.floor(x/C),Math.floor(z/C)));let y=NaN;if(!l)return y;
    for(const T of l){const d=(T[5]-T[8])*(T[0]-T[6])+(T[6]-T[3])*(T[2]-T[8]);if(Math.abs(d)<1e-9)continue;
      const u=((T[5]-T[8])*(x-T[6])+(T[6]-T[3])*(z-T[8]))/d,w=((T[8]-T[2])*(x-T[6])+(T[0]-T[6])*(z-T[8]))/d;
      if(u<-1e-4||w<-1e-4||u+w>1+1e-4)continue;const h=u*T[1]+w*T[4]+(1-u-w)*T[7];if(!(h<=y))y=h;}
    return y;};
}
// the channel's surface at (x,z), or NaN outside every channel; leaves the water level and depth there in SWG.L / SWG.w
function swCarve(x,z){
  SWG.w=0;if(!SWG.st)return NaN;const i=Math.floor((x-SWG.x0)/8),j=Math.floor((z-SWG.z0)/8);if(i<0||j<0||i>=SWG.nx||j>=SWG.nz)return NaN;
  const k=j*SWG.nx+i,a=SWG.st[k],b=SWG.st[k+1];if(a===b)return NaN;
  const S=SWG.S;let y=NaN;
  for(let q=a;q<b;q++){const o=SWG.ix[q]*8,dx=S[o+2]-S[o],dz=S[o+3]-S[o+1],t=clamp(((x-S[o])*dx+(z-S[o+1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-S[o]-dx*t,z-S[o+1]-dz*t),hw=S[o+6];
    if(d>hw+3)continue;const L=S[o+4]+(S[o+5]-S[o+4])*t,yy=d<hw?L-S[o+7]*(1-(d/hw)**2):L+(d-hw)*.5;
    if(!(yy>=y)){y=yy;if(d<hw){SWG.L=L;SWG.w=L-yy;}}}
  return y;
}
{const bw=buildWorld;buildWorld=function(ways,meta){
  SWG.st=null;const W=bw(ways,meta),G0=GY;
  try{swChanBuild(W,G0);}catch(e){console.warn('stream channels off:',e.message);}
  if(SWG.st)GY=(x,z)=>{const g=G0(x,z),c=swCarve(x,z);return c<g?c:g;};
  return W;};}
