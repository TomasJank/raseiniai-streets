// ---------- fight3: every blow, hit, fall and get-up is a clip; fighters never stand inside each other; lock-on, strafing and a fight camera ----------
// clips: agz_fight_clips (research/assets/characters/build_fight.mjs: Quaternius UAL1/UAL2 and KayKit CC0 clips on the mannequin skeleton, mirrored
// copies for the other side, guard-stance stepping). They play as a layer over whatever charAnim chose: an action weight of w/(1-w) against the base
// clips' summed weight of 1 gives the layer fraction w of every bone it animates. Wraps charInit, charAnim, startMove, dmgPed, hurtPlayer,
// hurtPlayer0, walk0, updateFight, desiredCam and camFeel.
const F3={tgt:null,cam:0,side:1,ct:null,cp:new THREE.Vector3(),lk:new THREE.Vector3(),pdn:null,prx:null,bh:-9,dup:{}};
// contact frames of the punches in clips.glb, which carries no extras
const F3C={jab:.2,cross:.3};
// get-up for each fall, played at UPK speed over the last part of the time down
const F3UP={death:'getup',knockback:'getup',ko_fly_m:'getup',ko_fwd:'getup_f'},UPK=1.4;
{const i0=charInit;charInit=async function(){
  const[,a]=await Promise.all([i0(),agzClips('fight_clips').catch(e=>{console.warn('fight clips off:',e.message);})]);
  if(a)for(const c of a)CHAR.clips[c.name]=c;};}

const f3Pick=a=>a[Math.random()*a.length|0];
// the side a blow lands on picks the mirror: a left-hand punch turns the head one way, a right-hand one the other
function f3Rx(d){
  const m=d.hand==='l'?'':'_m';
  if(d.body)return{n:'rx_body'+m,t:0,k:1.2};
  if(d.kb>=1||d.dmg>1)return{n:'rx_stumble'+m,t:0,k:1.15};
  if(d.kb<.6)return{n:f3Pick(['rx_head','rx_light'])+m,t:0,k:1.35};
  return{n:f3Pick(['rx_head','rx_light','rx_stumble'])+m,t:0,k:1.25};
}
// a knockdown (2.6 s down) is thrown back; a knockout may crumple forward too
function f3Fall(d,ko){
  const heavy=d&&(d.kb>=1||d.dmg>1);
  return{n:f3Pick(!ko?['knockback','ko_fly_m']:heavy?['knockback','ko_fly_m','death','ko_fwd']:['death','ko_fwd','knockback']),t:0,k:1.4};
}
{const dm0=dmgPed;dmgPed=function(V,d,...a){const was=V.mode;dm0(V,d,...a);
  if(V.mode==='down'){if(was!=='down')V.f3dn=f3Fall(d,V.ko);}else if(d)V.f3rx=f3Rx(d);};}
{const h0=hurtPlayer;hurtPlayer=function(att,mv){const hp=player.hp,bl=cmb.blk,dg=cmb.dodged;h0(att,mv);
  if(player.hp<hp&&fight.pDown<=0)F3.prx=f3Rx(mv||MOVES.jab);else if(player.hp===hp&&bl&&cmb.dodged===dg)F3.bh=pedClock;};}
// knocked out in a fight; a fall from a car or under a police car keeps charAnim's own
{const h0=hurtPlayer0;hurtPlayer0=function(){const dn=fight.pDown>0,fx=pedClock-fight.last<4;h0();if(fight.pDown>0&&!dn&&fx)F3.pdn=f3Fall(null,true);};}

// ---------- the clip layer ----------
// each mannequin gets its own actions on shared copies of the clips: an action of the clip itself would be the one charAnim fades
function f3Act(st,n){
  const A=st.f3a||(st.f3a={});if(A[n])return A[n];
  const c=F3.dup[n]||(F3.dup[n]=CHAR.clips[n].clone());return A[n]=st.mx.clipAction(c);
}
function f3Apply(st,L){
  let tot=0;for(const e of L)tot+=e[2];if(tot<.002)return;
  const k=1/(1.001-Math.min(1,tot)),hip=st.b==='f'&&CHAR.body.f.hip;
  // the mixer only writes a value that changed: the female hips must be back at clip height for one that did not
  if(hip)st.bone.pelvis.position.divideScalar(hip);
  for(const[n,t,w]of L){const a=f3Act(st,n);if(!a.isRunning())a.play();a.setEffectiveWeight(w*k);a.time=clamp(t,0,a.getClip().duration-1e-3);}
  st.mx.update(0);
  for(const[n]of L)st.f3a[n].setEffectiveWeight(0);
  if(hip)st.bone.pelvis.position.multiplyScalar(hip);
  st.o.updateMatrixWorld(true);
}
// D: [clip, time, kind]; kind 0 steps (slow fade), 1 holds, 2 attacks (fast), 3 hits (cut in)
function f3Blend(st,D,dt){
  const s=st.f3||(st.f3={n:null,t:0,w:0,pn:null,pt:0,pw:0,seen:[]});
  if(D&&D[0]!==s.n){if(s.n&&s.w>.05){s.pn=s.n;s.pt=s.t;s.pw=s.w;}s.n=D[0];s.w=0;if(D[2]===3){s.w=1;s.pw=0;}
    if(s.seen.at(-1)!==s.n){s.seen.push(s.n);if(s.seen.length>12)s.seen.shift();}}
  const r=dt*(D?[8,12,25,30][D[2]]:9);
  if(D){s.t=D[1];s.w=Math.min(1,s.w+r);}else if((s.w-=r)<=0){s.w=0;s.n=null;}
  s.pw=Math.max(0,s.pw-r);
  const L=[];if(s.n)L.push([s.n,s.t,s.w]);if(s.pn&&s.pw>0)L.push([s.pn,s.pt,s.pw*(1-s.w)]);
  f3Apply(st,L);
}
// move time to clip time: the clip's contact frame lands mid active window. During a hitstop the attacker's clip runs on to its
// contact frame and holds there, so a blow that lands on its first active frame still shows the arm out.
function f3AtkT(m,c,dt){
  const C=CHAR.clips[c],d=m.d,k=F3C[c]??C.userData.contact??C.duration*.4,al=d.su+d.ac*.5,tot=d.su+d.ac+d.rc;
  m.vt=Math.max(m.t,Math.min((m.vt||0)+dt,Math.max(m.t,al)));
  return m.vt<al?m.vt/al*k:k+(m.vt-al)/(tot-al)*(C.duration-k);
}
function f3Want(st,who,pl,dt,fr){
  const dd=fr?0:dt,C=CHAR.clips;
  const v=st.f3v||(st.f3v={x:who.x,z:who.z,f:0,l:0,ph:0});
  if(dd>0){let vx=(who.x-v.x)/dd,vz=(who.z-v.z)/dd;if(vx*vx+vz*vz>100)vx=vz=0;v.x=who.x;v.z=who.z;
    const h=who.h||0,f=vx*Math.sin(h)+vz*Math.cos(h),l=vx*Math.cos(h)-vz*Math.sin(h),r=Math.min(1,dd*10);v.f+=(f-v.f)*r;v.l+=(l-v.l)*r;}
  const down=pl?fight.pDown>0:who.mode==='down',dn=pl?F3.pdn:who.f3dn;
  if(!down){if(pl)F3.pdn=null;else who.f3dn=null;}
  else if(dn){const left=pl?fight.pDown:who.timer,up=F3UP[dn.n],ud=C[up].duration/UPK;
    if(left<ud){st.f3up=true;return[up,(ud-left)*UPK,1];}
    dn.t+=dd*dn.k;return[dn.n,dn.t,3];}
  else return null;
  const mv=pl?cmb.mv:who.mv;
  if(mv){const c=mv.d.clip||mv.n;if(C[c])return[c,f3AtkT(mv,c,dt),2];}
  if(pl&&cmb.dodge){const D=cmb.dodge,n=D.side>0?'dodge_l':'dodge_r';return[n,D.t/D.dur*C[n].duration,2];}
  const rx=pl?F3.prx:who.f3rx;
  if(rx&&rx.t<C[rx.n].duration-.02){rx.t+=dd*rx.k;return[rx.n,rx.t,3];}
  if(pl&&cmb.blk)return pedClock-F3.bh<.45?['block_hit',pedClock-F3.bh,3]:['block',0,1];
  if(!pl&&who.blk>0)return['block_hit',.45-who.blk,3];
  const fp=pl?player.gait<.8&&(F3.tgt||pedClock-fight.last<4):who.mode==='fight';
  const s=Math.hypot(v.f,v.l);
  if(fp&&s>.35){v.ph+=s*dd/.9;const n=Math.abs(v.l)>Math.abs(v.f)?(v.l>0?'fs_l':'fs_r'):(v.f>0?'fs_f':'fs_b');return[n,(v.ph%1)*C[n].duration,0];}
  return null;
}
function f3Who(st){
  const i=CHAR.list.indexOf(st);if(i===PLAYER_I)return player;if(i>=0&&i<PED_N)return peds[i];
  return typeof GV!=='undefined'&&GV.look&&st.look===GV.look?GV.f:null;
}
{const a0=charAnim;charAnim=function(st,dt){
  const who=f3Who(st),pl=who===player,mv=who&&(pl?cmb.mv:who.mv);
  // fight2 would start a one-shot of the move's name: the layer plays the move, and a name with no clip must never reach charOne
  if(mv&&(CHAR.clips.fs_l||!CHAR.clips[mv.n]))st.mvSeen=mv;
  if(!who||!CHAR.clips.fs_l)return a0(st,dt);
  // the layer played the get-up: charAnim must not start its own from the lying pose
  if(st.f3up&&st.mode!=='down'&&st.prev==='down')st.prev=st.mode;
  st.f3up=false;
  a0(st,dt);
  const fr=cmb.hs>0&&(cmb.hsA===who||cmb.hsB===who);
  f3Blend(st,f3Want(st,who,pl,dt,fr),dt);
};}

// ---------- spacing, lock-on, the step in ----------
// bodies keep .8 m from the player and .75 m from each other (torso to torso): a jab lands at about 1 m
function f3Space(){
  const L=[];if(player.mode==='foot'&&fight.pDown<=0)L.push(player);
  for(const q of foes())if(q.mode==='fight'||q.mode==='stagger'||FOE_X.includes(q)&&q.mode!=='down'&&pedClock-(q.hitT??-9)<5)L.push(q);
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){
    const a=L[i],b=L[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),m=a===player?.8:.75;if(d>=m)continue;
    const ux=d>1e-4?dx/d:Math.sin(a.h||0),uz=d>1e-4?dz/d:Math.cos(a.h||0),e=m-d;
    if(a===player){if(!nudge(b,ux*e,uz*e))nudge(player,-ux*e,-uz*e);continue;}
    const okA=nudge(a,-ux*e/2,-uz*e/2),okB=nudge(b,ux*e/2,uz*e/2);
    if(!okA)nudge(b,ux*e/2,uz*e/2);if(!okB)nudge(a,-ux*e/2,-uz*e/2);
  }
}
// the foe the player fights: the nearest one fighting (or just hit) within 4.5 m, one behind counting up to a metre further; the current one
// keeps it unless another is .8 m nearer
function f3Target(){
  if(player.mode!=='foot'||fight.pDown>0||typeof SW!=='undefined'&&SW.swim||down('ShiftLeft','ShiftRight'))return null;
  let best=null,bd=4.5;
  for(const q of foes()){if(!alive(q)||!(q.mode==='fight'||q.mode==='stagger'||pedClock-(q.hitT??-9)<3))continue;
    const dx=q.x-player.x,dz=q.z-player.z,r=Math.hypot(dx,dz)||1,d=r+(1-(dx*Math.sin(player.h)+dz*Math.cos(player.h))/r)*.5-(q===F3.tgt?.8:0);
    if(d<bd){bd=d;best=q;}}
  return best;
}
{const u0=updateFight;updateFight=function(dt){
  // the step in (9 m/s) follows a foe still sliding back from the last blow, until the blow lands or the move ends
  const L=cmb.lunge,G=L&&L.tg;
  if(G){if(!cmb.mv||cmb.mv.hit||!alive(G))cmb.lunge=null;
    else{const dx=G.x-player.x,dz=G.z-player.z,d=Math.hypot(dx,dz)||1;L.dx=dx/d;L.dz=dz/d;L.left=clamp(d-1,0,1.4);L.t=Math.max(.02,L.left/9);player.h=Math.atan2(dx,dz);}}
  u0(dt);f3Space();F3.tgt=f3Target();
  const T=F3.tgt;if(T){if(!F3.ct)F3.ct={x:T.x,z:T.z};const r=Math.min(1,dt*6);F3.ct.x+=(T.x-F3.ct.x)*r;F3.ct.z+=(T.z-F3.ct.z)*r;}};}
// a blow thrown at a foe up to 1.9 m away (2.4 m for the slower hook, uppercut and kick) turns to it and steps in to about a metre
// (Arkham-style magnetism)
{const s0=startMove;startMove=function(n){
  const T=F3.tgt=f3Target(),dx=T?T.x-player.x:0,dz=T?T.z-player.z:0,d=Math.hypot(dx,dz),slow=MOVES[n].su>=.08,r=slow?2.4:1.9;
  const near=T&&alive(T)&&d<r&&d>.01;if(near)player.h=Math.atan2(dx,dz);
  const m=s0(n);if(near&&d>1.05)cmb.lunge={dx:dx/d,dz:dz/d,left:Math.min(d-1,r-1),t:slow?.14:.12,tg:T};
  return m;};}
// locked on: the player turns to face the foe and A / D step round it instead of turning
{const w0=walk0;walk0=function(dt){
  const h=player.h;w0(dt);const T=F3.tgt;if(!T||fight.pDown>0)return;
  const s=(down('KeyA','ArrowLeft')?1:0)-(down('KeyD','ArrowRight')?1:0);
  player.h=lerpAngle(h,Math.atan2(T.x-player.x,T.z-player.z),Math.min(1,dt*8));
  if(s&&!cmb.dodge)nudge(player,Math.cos(player.h)*s*2.2*dt,-Math.sin(player.h)*s*2.2*dt);
  personMesh.position.x=player.x;personMesh.position.z=player.z;personMesh.rotation.y=player.h;};}

// ---------- fight camera ----------
// pulled in behind the player and off to one side, so both bodies and the gap between them are in frame, looking at the middle;
// eases in over half a second and back out over a second when the fight ends. It takes the side it is already on unless a wall or a
// car stands there and not on the other. misc3's boom cut, wrapping this, still applies.
function f3CamAt(s,c){
  const ax=c.x-player.x,az=c.z-player.z,d=Math.max(.6,Math.hypot(ax,az)),fx=ax/d,fz=az/d,mx=(player.x+c.x)/2,mz=(player.z+c.z)/2;
  const back=1.7+d*.8,off=(1.4+d*.5)*s;return[mx-fx*back+fz*off,mz-fz*back-fx*off];
}
const f3Blocked=([x,z])=>!!world.inBuilding(x,z)||world.collide(x,z,.6).hit||[...world.cars,...parkedNear(x,z)].some(o=>(o.x-x)**2+(o.z-z)**2<9);
{const d0=desiredCam;desiredCam=function(out){d0(out);
  const w=F3.cam*F3.cam*(3-2*F3.cam),c=F3.ct;if(w<.001||!c||camMode===1||player.mode!=='foot')return;
  const[x,z]=f3CamAt(F3.side,c);F3.cp.set(x,Math.max(GY(player.x,player.z)+1.85,GY(x,z)+1.2),z);out.lerp(F3.cp,w);};}
{const f0=camFeel;camFeel=function(dt){
  const on=!!F3.tgt&&camMode!==1&&player.mode==='foot',c=F3.ct;
  if(on&&F3.cam===0&&c){const ax=c.x-player.x,az=c.z-player.z;F3.side=(camera.position.x-player.x)*az-(camera.position.z-player.z)*ax>=0?1:-1;F3.sideT=0;}
  if(on&&c&&(F3.sideT=(F3.sideT||0)+dt)>.5){F3.sideT=0;if(f3Blocked(f3CamAt(F3.side,c))&&!f3Blocked(f3CamAt(-F3.side,c)))F3.side=-F3.side;}
  F3.cam=clamp(F3.cam+(on?dt*2:-dt),0,1);
  if(F3.cam>0&&c&&player.mode==='foot'&&camMode!==1){const w=F3.cam*F3.cam*(3-2*F3.cam);
    look.lerp(F3.lk.set((player.x+c.x)/2,GY(player.x,player.z)+1.15,(player.z+c.z)/2),w);camera.lookAt(look);}
  else if(!F3.cam)F3.ct=null;
  f0(dt);};}
