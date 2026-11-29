// fight3 checks: node test_fight3.mjs page.html   (page = build.sh with add_fight3.py after policehit)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get peds(){return peds},get fight(){return fight},get cmb(){return cmb},get CHAR(){return CHAR},get clock(){return pedClock},
get F3(){return F3},foeMove,get MOVES(){return MOVES},get PMOVES(){return PMOVES},get STYLES(){return STYLES},get styleOf(){return styleOf},get aiInit(){return aiInit},get camera(){return camera},get GY(){return GY},
set tod(v){tod=v},press,enterExit,updatePeople,resetToRoad,startMove,
steps(n,dt=.033,each){for(let i=0;i<n;i++){updatePeople(dt);if(each)each(i);}},
hideAll(keep){for(const q of peds)if(!keep.includes(q)){q.mode='hide';q.lead=null;}},
put(q,d,look,side=0){Object.assign(q.look,look);Object.assign(q,{mode:'idle',timer:999,lead:null,pair:null,grp:null,seat:null,react:0,nerv:0,hp:null,ko:0,fall:0,hop:0,dest:null,seen:1e9,mv:null,ai:null,kb:null,kd:null,blk:0,back:0,f3rx:null,f3dn:null});
  const f=player.h,rx=Math.cos(f),rz=-Math.sin(f);q.x=player.x+Math.sin(f)*d+rx*side;q.z=player.z+Math.cos(f)*d+rz*side;q.h=f+Math.PI;return q;},
fighter(q){q.mode='fight';q.hp=99;q.ai=aiInit();return q;},
st(q){return CHAR.list[q===player?PLAYER_I:peds.indexOf(q)]},
key(type,code){dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));},
reset(){cmb.mv=cmb.dodge=cmb.lunge=cmb.pk=cmb.buf=null;cmb.atks.length=0;cmb.nextStart=cmb.nextHit=0;cmb.stam=100;cmb.hs=0;cmb.stage=-1;cmb.chain=0;cmb.endT=-9;player.hp=5;fight.pDown=0;fight.pStag=0;}};`;
fs.writeFileSync(dir+'_fight3.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1100,height:640}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_fight3.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.CHAR.ready&&__t.CHAR.clips.fs_l,null,{timeout:300000,polling:500});await p.waitForTimeout(1500);
const fails=[];
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};
await p.evaluate(()=>{window.Y={age:'adult',male:true,young:true};});

await check('setup',()=>{const T=__t,L=T.world.labels.find(q=>/maxima/i.test(q.text)),c=T.player.car;c.x=L.x+40;c.z=L.z+40;c.speed=0;T.resetToRoad();T.player.car.speed=0;T.tod=13;
  T.enterExit();T.hideAll([]);T.steps(2);const P=T.player;window.HOME=[P.x,P.z,P.h];return{ok:T.player.mode==='foot'};});
await check('clipsLoaded',()=>{const C=__t.CHAR.clips,n=['hook_l','hook_r','upper','haymaker','kick2','rx_head','rx_head_m','rx_body','rx_body_m','rx_light','rx_light_m','rx_stumble','rx_stumble_m',
  'ko_fwd','ko_fly_m','getup_f','dodge_l','dodge_r','dodge_b','block','block_hit','fs_l','fs_r','fs_b','fs_f'],miss=n.filter(k=>!C[k]||!(C[k].duration>0));
  return{ok:!miss.length&&C.upper.userData.contact>0,clips:n.length,missing:miss};});

// three foes of three styles for 30 s; the player throws a punch every 0.6 s and never goes down
await check('spacingRingAndVariety',()=>{const T=__t;T.reset();
  const pick=[],seen=new Set();for(let i=0;i<40&&pick.length<3;i++){const s=T.styleOf(T.peds[i]);if(!seen.has(s)){seen.add(s);pick.push(T.peds[i]);}}
  const F=pick.map((q,k)=>T.fighter(T.put(q,1.8,Y,[-1.2,0,1.2][k])));T.hideAll(F);
  const P=T.player,px=P.x,pz=P.z,moves=new Set(),prev=F.map(()=>null),endAt=F.map(()=>-9);let minPF=9,minFF=9,feints=0,combos=0,ring=0,idle=0;
  T.steps(900,.033,i=>{P.x=px;P.z=pz;P.hp=99;T.fight.hurtT=T.clock;if(i%18===0)T.press('KeyX');
    F.forEach((q,k)=>{if(q.mode!=='fight'&&q.mode!=='stagger')return;minPF=Math.min(minPF,Math.hypot(q.x-P.x,q.z-P.z));
      if(q.mv&&q.mv!==prev[k]){moves.add(q.mv.n);if(q.mv.feint)feints++;if(prev[k]&&T.clock-endAt[k]<.12)combos++;}
      if(q.mv)endAt[k]=T.clock;prev[k]=q.mv;
      if(q.mode==='fight'&&!q.mv&&!(q.back>0)){idle++;const d=Math.hypot(q.x-P.x,q.z-P.z);if(d>=1.2&&d<=2.3)ring++;}});
    for(let a=0;a<3;a++)for(let c=a+1;c<3;c++)if(F[a].mode==='fight'&&F[c].mode==='fight')minFF=Math.min(minFF,Math.hypot(F[a].x-F[c].x,F[a].z-F[c].z));});
  for(const q of F)q.mode='hide';T.reset();
  return{ok:minPF>=.78&&minFF>=.7&&moves.size>=4&&feints>=1&&combos>=1&&ring/idle>.6,styles:[...seen].map(s=>Object.keys(T.STYLES).find(k=>T.STYLES[k]===s)),
    minPlayerFoeM:+minPF.toFixed(2),minFoeFoeM:+minFF.toFixed(2),moves:[...moves],feints,combos,onRing:+(ring/idle).toFixed(2)};});

await check('reactionsVaryByBlow',()=>{const T=__t,got={};
  for(let r=0;r<3;r++)for(const n of['jab','cross','hook','upper','kick']){T.reset();const q=T.put(T.peds[3],.95,Y);T.hideAll([q]);q.hp=99;T.startMove(n);T.steps(25,.016);
    (got[n]=got[n]||new Set()).add(q.f3dn?q.f3dn.n:q.f3rx&&q.f3rx.n);}
  T.peds[3].mode='hide';T.reset();const all=new Set(Object.values(got).flatMap(s=>[...s]));
  return{ok:all.size>=5&&!all.has(null)&&!all.has(undefined),distinct:all.size,byMove:Object.fromEntries(Object.entries(got).map(([k,v])=>[k,[...v]]))};});

await check('hookPlaysOnBothBodies',()=>{const T=__t;T.reset();const q=T.put(T.peds[4],.95,Y);T.hideAll([q]);T.steps(20);T.put(q,.95,Y);q.hp=99;
  T.startMove('hook');let pl=null,vi=null;
  for(let i=0;i<40;i++){T.steps(1,.016);const a=T.st(T.player),v=T.st(q);if(a&&a.f3&&a.f3.n==='hook_l'&&a.f3.w>.9)pl=pl||a.f3.n;if(v&&v.f3&&/^rx_/.test(v.f3.n||''))vi=vi||v.f3.n;}
  q.mode='hide';T.reset();return{ok:pl==='hook_l'&&!!vi,player:pl,victim:vi};});

await check('knockdownFallsThenGetsUp',()=>{const T=__t;T.reset();const q=T.put(T.peds[5],.95,Y);T.hideAll([q]);T.steps(20);T.put(q,.95,Y);q.hp=99;q.mode='stagger';q.stag=.6;q.next='fight';
  T.startMove('kick');T.steps(40,.016);const fall=q.f3dn&&q.f3dn.n,mode=q.mode;let g=0;while(q.mode==='down'&&g++<400)T.steps(1,.033);
  const st=T.st(q),seen=st&&st.f3?st.f3.seen.slice():[];T.steps(3);const one=st&&st.one;
  const fi=seen.lastIndexOf(fall),gi=seen.findIndex((n,i)=>i>fi&&/^getup/.test(n));q.mode='hide';T.reset();
  return{ok:mode==='down'&&!!fall&&fi>=0&&gi>fi&&one!=='getup',fall,seen,afterOne:one};});

await check('circlingFoesStepInGuard',()=>{const T=__t;T.reset();const q=T.fighter(T.put(T.peds[6],1.6,Y));q.ai.atk=999;T.hideAll([q]);let mv=0,fs=0;const P=T.player,px=P.x,pz=P.z;
  T.steps(200,.033,()=>{P.x=px;P.z=pz;const st=T.st(q);if(!st||!st.f3v)return;if(Math.hypot(st.f3v.f,st.f3v.l)>.5){mv++;if(/^fs_/.test(st.f3.n||''))fs++;}});
  q.mode='hide';T.reset();return{ok:mv>20&&fs/mv>.7,movingFrames:mv,inStepClip:+(fs/Math.max(1,mv)).toFixed(2)};});

// back where setup left him: a lunge stops at a fence, and earlier checks walk the player about
await check('magnetismStepsIn',()=>{const T=__t;T.reset();[T.player.x,T.player.z,T.player.h]=HOME;const q=T.fighter(T.put(T.peds[7],1.7,Y,.4));q.ai.atk=999;T.hideAll([q]);T.steps(2);
  T.put(q,1.7,Y,.4);T.fighter(q);q.ai.atk=999;T.steps(1);const d0=Math.hypot(q.x-T.player.x,q.z-T.player.z),hp=q.hp;
  // a young man blocks 30% of blows: this one does not
  T.cmb.rand=()=>.9;T.press('KeyX');T.steps(12,.016);T.cmb.rand=Math.random;const d1=Math.hypot(q.x-T.player.x,q.z-T.player.z),hit=q.hp<hp;q.mode='hide';T.reset();
  return{ok:hit&&d0>1.6,startM:+d0.toFixed(2),afterM:+d1.toFixed(2),hit};});

// every blow of the player's chains (presses 0.1-0.6 s apart, kicks between) and every foe move, foes in front, at 45 and 90 degrees: no hand
// goes behind the back below the chest (UAL2's Melee_Hook wound the fist up behind the hip) or below the standing knee, player or foe
await check('handsStayInFront',()=>{const T=__t,bad=[],seen=new Set();let frames=0;
  const look=(who,tag)=>{const st=T.st(who);if(!st||!st.o.visible||who.mode==='down'||who===T.player&&T.fight.pDown>0)return;const B=st.bone,v=b=>b.getWorldPosition(new T.camera.position.constructor());
    const ch=v(B.spine_03),kn=Math.min(v(B.calf_l).y,v(B.calf_r).y),h=st.o.rotation.y,fx=Math.sin(h),fz=Math.cos(h);frames++;if(st.f3&&st.f3.n)seen.add(st.f3.n);
    for(const n of['hand_l','hand_r']){const p=v(B[n]),f=(p.x-ch.x)*fx+(p.z-ch.z)*fz;if(f<-.25&&p.y<ch.y||p.y<kn)bad.push([tag,n,st.f3&&st.f3.n,+f.toFixed(2)].join(':'));}};
  const sides=[[1.05,0],[.75,.75],[0,1.05]];
  for(const [d,sd] of sides)for(const gap of[6,15,25,37]){T.reset();T.cmb.rand=()=>.9;const q=T.put(T.peds[10],d,Y,sd);T.hideAll([q]);q.hp=99;q.mode='fight';q.ai=T.aiInit();q.ai.atk=999;
    for(let k=0;k<7;k++){T.press(k===4?'KeyZ':'KeyX');T.steps(gap,.016,()=>{look(T.player,'pl'+gap);q.hp=99;});}T.steps(40,.016,()=>look(T.player,'pl'+gap));}
  T.cmb.rand=Math.random;
  for(const [d,sd] of sides)for(const n of Object.keys(T.PMOVES)){T.reset();T.player.hp=99;const q=T.put(T.peds[10],d*1.5,Y,sd*1.5);T.hideAll([q]);q.hp=99;q.mode='fight';q.ai=T.aiInit();q.ai.atk=999;T.steps(3);
    T.foeMove(q,n);T.steps(70,.016,()=>{look(q,'foe');T.player.hp=99;});}
  T.peds[10].mode='hide';T.reset();
  return{ok:frames>500&&!bad.length&&seen.has('hook_l')&&seen.has('hook_r'),frames,bad:bad.length,first:bad.slice(0,6),clips:[...seen]};});

// real frames from here on: the lock-on turns the player and the camera frames both
await check('lockOnAndFightCamera',async()=>{const T=__t;T.reset();const q=T.fighter(T.put(T.peds[8],1.6,Y,1.2));q.ai.atk=999;T.hideAll([q]);
  await new Promise(r=>setTimeout(r,1800));
  const P=T.player,dh=Math.abs(((Math.atan2(q.x-P.x,q.z-P.z)-P.h+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI),cam=T.F3.cam;
  const C=T.camera,y=T.GY(P.x,P.z),ndc=[[P.x,y+1.6,P.z],[q.x,y+1.6,q.z],[P.x,y+.2,P.z],[q.x,y+.2,q.z]].map(v=>new C.position.constructor(...v).project(C));
  const inView=ndc.every(v=>Math.abs(v.x)<.97&&Math.abs(v.y)<.97&&v.z<1),dist=Math.hypot(C.position.x-(P.x+q.x)/2,C.position.z-(P.z+q.z)/2);
  q.mode='hide';await new Promise(r=>setTimeout(r,1800));const after=T.F3.cam;T.reset();
  return{ok:dh<.26&&cam===1&&inView&&dist>2&&dist<4.6&&after===0,facingErrRad:+dh.toFixed(2),cam,inView,camToMidM:+dist.toFixed(2),camAfter:after,ndc:ndc.map(v=>[+v.x.toFixed(2),+v.y.toFixed(2)])};});
await check('strafeRoundFoe',async()=>{const T=__t;T.reset();const q=T.fighter(T.put(T.peds[9],1.5,Y));q.ai.atk=999;T.hideAll([q]);await new Promise(r=>setTimeout(r,600));
  const P=T.player,x0=P.x,z0=P.z;T.key('keydown','KeyA');await new Promise(r=>setTimeout(r,700));T.key('keyup','KeyA');
  const moved=Math.hypot(P.x-x0,P.z-z0),d=Math.hypot(q.x-P.x,q.z-P.z);q.mode='hide';T.reset();
  return{ok:moved>.6&&d<3,movedM:+moved.toFixed(2),distToFoeM:+d.toFixed(2)};});
console.log('errors',JSON.stringify(errs.slice(0,6)));
await b.close();
if(errs.length)fails.push('errors');
if(fails.length){console.log('FAIL',fails.join(' '));process.exit(1);}
console.log('PASS');
