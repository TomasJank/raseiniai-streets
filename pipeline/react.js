// ---------- react: on foot, walk into someone or hit them and they snap back with a line (bubble and voice) and turn to face the player;
// walk past someone facing the player and they greet him or admire her ----------
// from add_react.py (pipeline/react/lines.json): REACT_LINES his {bump|again|hit|greet:{kid|man|woman|oldm|oldf:[...]}}, REACT_HER hers
// (bump|again|hit|admire), REACT_SUB {line about the player: its feminine form}
const RX_R=.5;let rxAt=null;
const RX={last:-1e9,line:'',on:[],spr:[],her:false},RX_STILL={walk:1,idle:1,wait:1,stop:1,cross:1,goto:1,talk:1};
// pass-by lines: one in the town every RX_PASS_GAP s, the same person once in RX_PASS_ONE s
const RX_PASS_GAP=8,RX_PASS_ONE=180;let rxPassT=-1e9,rxPassChk=0;
// when she is the player, lines about the player take the feminine form where they are drawn, after every hook has seen the
// original; a changed line loses its clip (clips are keyed by text), so it is a bubble only
const RX_SUB_RE=new RegExp(Object.keys(REACT_SUB).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
function gx(s){return PLAYER_LOOK.male!==false||typeof s!=='string'?s:s.replace(RX_SUB_RE,m=>REACT_SUB[m]);}
{const t0=toast,tb=talkBubble,vi=voiceInfo,tv=talkVoice;
  toast=function(big,small){return t0(gx(big),gx(small));};
  talkBubble=s=>tb(gx(s));
  voiceInfo=t=>gx(t)===t?vi(t):undefined;
  // dialog's wrapper outside this one answers voiceInfo from its Edge clips during a talk, so the talk is stopped here
  talkVoice=g=>gx(g.text)===g.text?tv(g):0;}
// gvpoker, goals, jobs and fightvox come later in build.sh; their functions are hoisted, so these are the innermost layers. The
// chains cut for test_kit, test_slim and test_tex end before those steps.
if(typeof gvpSay==='function'){const s0=gvpSay,g0=gvpText;gvpSay=(l,w)=>s0(l.map(gx),w);
  gvpText=function(){const L=GVP_LINES.text;GVP_LINES.text=L.map(gx);try{return g0();}finally{GVP_LINES.text=L;}};}
if(typeof panelFill==='function'){const f0=panelFill;panelFill=function(){f0();
  const w=document.createTreeWalker($('#gpanel'),NodeFilter.SHOW_TEXT);for(let n;(n=w.nextNode());)n.nodeValue=gx(n.nodeValue);};}
if(typeof jVoice==='function'){const j0=jVoice;jVoice=t=>{if(gx(t)===t)j0(t);};}
if(typeof fvCry==='function'){const c0=fvCry;fvCry=(w,x,z,r,v)=>c0(w,x,z,w===player&&PLAYER_LOOK.male===false?1.2:r,v);}
// same male/female call as talkVoice, so the pool matches the clip's voice
function reactWho(p){
  const L=p.look,m=L.male!=null?!!L.male:hash(peds.indexOf(p)+':v')<.5;
  return L.age==='kid'?'kid':L.age==='old'?(m?'oldm':'oldf'):m?'man':'woman';
}
function reactEnd(r){voiceStop(r);r.p.rcE=0;RX.on.splice(RX.on.indexOf(r),1);}
// a bump within 6 s of his last line says nothing, a later one within 30 s escalates; a hit may follow a bump line after 1.5 s
function reactSay(p,kind){
  const m=p.mode;
  if(player.mode!=='foot'||m==='down'||m==='flee'||m==='cower'||m==='hide'||pedClock-RX.last<1)return;
  if(pedClock-(p.rcT??-1e9)<(kind==='hit'&&p.rcK!=='hit'?1.5:6))return;
  if(kind==='bump'){if(pedClock-(p.rcB??-1e9)<30)kind='again';p.rcB=pedClock;}
  const t=pick((PLAYER_LOOK.male===false&&REACT_HER[kind]||REACT_LINES[kind])[reactWho(p)].filter(l=>l!==RX.line));
  for(const o of RX.on)if(o.p===p){reactEnd(o);break;}
  RX.last=p.rcT=pedClock;p.rcK=kind;RX.line=t;
  const r={p,t,vsrc:null};RX.on.push(r);
  const dur=Math.max(1.2+t.length*.07,reactVoice(r));r.end=p.rcE=pedClock+dur;
  const g=p.grp;if(g&&g.mem.includes(p)){if(g.mem[g.spk]===p&&g.say>0){voiceStop(g);g.say=0;}g.sw=Math.max(g.sw,dur+.3);}
  return r;
}
function reactVoice(r){
  const p=r.p,v=voiceInfo(r.t);if(!v)return 0;
  const {id,male,rate}=voiceFor(p,v);
  if(snd&&!muted&&Math.hypot(p.x-camera.position.x,p.z-camera.position.z)<40)
    voiceBuffer(id).then(b=>{if(!b||!RX.on.includes(r))return;const out=soundAt(p.x,p.z,40,1.6);if(!out)return;
      const s=AC.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(out);r.vsrc=s;s.onended=()=>{if(r.vsrc===s)r.vsrc=null;};s.start();
      voiceLast={text:r.t,voice:male?'m':'f',rate,len:b.duration};});
  return voiceData.clips[id][1]/rate;
}
// contact is .6 m between centres while he moves towards them; it re-arms once they are 1.2 m apart
{const up0=updatePeople,sp0=stepPed,pb0=pedBubbles,dm0=dmgPed;
  updatePeople=function(dt){
    up0(dt);
    const her=PLAYER_LOOK.male===false;if(her!==RX.her){RX.her=her;for(const r of RX.on.slice())reactEnd(r);}
    if(!pedGrid||player.mode!=='foot'){rxAt=null;return;}
    // people are solid to a walking player: a step that ends inside RX_R of someone is moved back out to that distance, which
    // also lets him slide round them; a jump of more than a metre in one frame is a teleport (tests, respawns) and is left alone
    if(rxAt&&Math.hypot(player.x-rxAt[0],player.z-rxAt[1])<1)for(const p of peds){
      if(p.mode==='hide'||p.mode==='down')continue;const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz);if(d>=RX_R||d<1e-3)continue;
      const nx=p.x+dx/d*RX_R,nz=p.z+dz/d*RX_R;if(world.inBuilding(nx,nz)){player.x=rxAt[0];player.z=rxAt[1];}else{player.x=nx;player.z=nz;}}
    rxAt=[player.x,player.z];
    const fx=Math.sin(player.h)*Math.sign(player.speed),fz=Math.cos(player.h)*Math.sign(player.speed),mv=Math.abs(player.speed)>.5;
    for(const p of peds){
      if(p.mode==='hide')continue;const dx=p.x-player.x,dz=p.z-player.z,d2=dx*dx+dz*dz;
      if(d2>1.44){p.rcIn=0;continue;}if(p.rcIn||d2>.36)continue;
      p.rcIn=1;if(mv&&dx*fx+dz*fz>0)reactSay(p,'bump');
    }
    // pass-by: someone standing or walking within 2-8 m and facing the player as the player walks past
    if(!mv||pedClock-rxPassT<RX_PASS_GAP||(rxPassChk-=dt)>0)return;rxPassChk=.5;
    if(typeof SW!=='undefined'&&SW.swim||stars()>0||heat>.3||pedClock-fight.last<8||fight.pDown>0||pedClock-RX.last<3)return;
    for(const p of peds){
      if(!RX_STILL[p.mode]||pedClock-(p.rcP??-1e9)<RX_PASS_ONE)continue;
      const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz);
      if(d<2||d>8||(Math.sin(p.h)*dx+Math.cos(p.h)*dz)/d<.6||Math.random()>.35)continue;
      p.rcP=pedClock;if(reactSay(p,her?'admire':'greet'))rxPassT=pedClock;break;
    }
  };
  stepPed=function(p,dt,M){
    if(!(pedClock<p.rcE)||!RX_STILL[p.mode])return sp0(p,dt,M);
    const x=p.x,z=p.z,t=p.t,e=p.e;sp0(p,dt,M);if(!RX_STILL[p.mode])return;
    if(p.mode!=='talk'){p.x=x;p.z=z;if(p.e===e)p.t=t;p.gait=0;}
    p.h=lerpAngle(p.h,Math.atan2(player.x-p.x,player.z-p.z),Math.min(1,dt*8));
  };
  dmgPed=function(V,...a){dm0(V,...a);reactSay(V,'hit');};
  pedBubbles=function(){
    pb0();
    if(!RX.spr.length)for(let i=0;i<3;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,fog:false}));s.visible=false;s.renderOrder=5;scene.add(s);RX.spr.push(s);}
    for(let i=RX.on.length;i--;){const r=RX.on[i];if(pedClock>=r.end||r.p.mode==='down'||r.p.mode==='hide')reactEnd(r);}
    const cx=camera.position.x,cz=camera.position.z,on=RX.on.filter(r=>(r.p.x-cx)**2+(r.p.z-cz)**2<900);
    RX.spr.forEach((s,i)=>{const r=on[on.length-1-i];s.visible=!!r;if(!r)return;const p=r.p,T=talkBubble(r.t);
      if(s.material.map!==T.t){s.material.map=T.t;s.material.needsUpdate=true;}
      s.scale.set(T.w/78*.36,.36,1);s.position.set(p.x,GY(p.x,p.z)+world.surf(p.x,p.z)+2.1*p.look.s,p.z);});
  };
}
