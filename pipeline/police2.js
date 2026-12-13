// ---------- police2: police that need to see you; traffic on the Intelligent Driver Model ----------
// After Helsinki-rides (MIT) wanted.ts and police.ts. A cop sees the player within 90 m in a car or 70 m on foot along a
// clear line and loses him on the second miss in a row. A crime a cop sees counts at once; any other reaches the police
// 3-6 s later as a report of where it happened and which way he went. Stars drop one per timer, and the timers run only
// while no officer sees him. Units: patrol (one, at no stars), respond (to the report), pursue (sees him, or another
// officer does), search (three legs along the last heading, then around the spot), return (drive off at no stars).
const PW={t:0,seen:false,last:null,pend:[],decay:0,n:0,patrol:null,patrolT:8,u:false},PW_DECAY=[20,40,70,110,150];
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'#stars.unseen i.on{animation:pwu 1s steps(1) infinite}@keyframes pwu{50%{color:#fff;opacity:.45}}'}));
function pwHere(){const c=player.mode==='car'?player.car:null;return{x:player.x,z:player.z,h:c?c.h+(c.speed<0?Math.PI:0):player.h,t:PW.t};}
const pwUnits=()=>PW.patrol?cops.concat(blocks,[PW.patrol]):cops.concat(blocks);
function pwSight(){
  const R=player.mode==='car'?90:70;PW.seen=false;
  for(const c of pwUnits()){
    const ok=!c.dead&&Math.hypot(c.x-player.x,c.z-player.z)<R&&clearLine(c.x,c.z,player.x,player.z);
    if(ok){c.miss=0;c.sees=true;}else if(c.sees&&++c.miss>=2)c.sees=false;
    if(c.sees)PW.seen=true;
  }
}
// a random road node r0..r1 m from (x,z); hidden: one the player has no clear line to
function pwNode(x,z,r0,r1,hidden){
  const G=world.graph,out=[];
  for(const k of roadAdj.keys()){const n=G.get(k),d=Math.hypot(n.x-x,n.z-z);if(d>=r0&&d<=r1&&!(hidden&&clearLine(n.x,n.z,player.x,player.z)))out.push(k);}
  return out.length?out[Math.floor(Math.random()*out.length)]:null;
}
// buildField routes to the player's position; borrow it for a goal
function pwField(x,z){const f=field,px=player.x,pz=player.z;player.x=x;player.z=z;buildField();const r=field;field=f;player.x=px;player.z=pz;return r;}
function pwGoal(c,k){const G=world.graph,n=G.get(k)||G.get(nearestKey(c.x,c.z));c.goal=n;c.gf=pwField(n.x,n.z);c.goalT=15;}
function pwSearch(c){
  const L=c.from,along=c.legs<3,a=along?L.h+(Math.random()*2-1)*Math.PI/6:Math.random()*TAU,r=along?50*(c.legs+1):60*(.3+.7*Math.random());
  c.legs++;c.aim=[L.x+Math.sin(a)*r,L.z+Math.cos(a)*r,a];pwGoal(c,nearestKey(c.aim[0],c.aim[1]));
}
function pwWanted(dt){
  PW.t+=dt;
  for(let i=PW.pend.length;i--;){const r=PW.pend[i];if(r.at>PW.t)continue;PW.pend.splice(i,1);
    if(!PW.last||r.t>=PW.last.t)PW.last=r;if(r.to>heat)pwAdd(r.to-heat);}
  const n=stars();if(!n){PW.n=0;return;}
  if(n!==PW.n){PW.n=n;PW.decay=PW_DECAY[n-1];}
  if(PW.seen||!PW.last){PW.last=pwHere();if(PW.seen)PW.decay=PW_DECAY[n-1];}
  else if((PW.decay-=dt)<=0){heat=n-1;PW.n=n-1;PW.decay=n>1?PW_DECAY[n-2]:0;if(n===1)toast('Pabėgai nuo policijos','Jie nustojo vytis.');showWanted();}
}
function pwPatrol(dt){
  let c=PW.patrol;
  if(c&&!world.cars.includes(c))c=PW.patrol=null;
  if(c&&stars()){c.st=null;cops.push(c);c=PW.patrol=null;}
  if(!c){
    if(stars()||(PW.patrolT-=dt)>0)return;
    PW.patrolT=30;buildField();const n=cops.length;spawnCop();if(cops.length===n)return;
    c=PW.patrol=cops.pop();c.st='patrol';c.goal=null;
  }
  const d=Math.hypot(c.x-player.x,c.z-player.z);
  if(c.dead&&d>140||d>450){worldGroup.remove(c.g);world.cars.splice(world.cars.indexOf(c),1);PW.patrol=null;return;}
  if(!c.goal||Math.hypot(c.x-c.goal.x,c.z-c.goal.z)<12||(c.goalT-=dt)<=0)pwGoal(c,pwNode(c.x,c.z,80,300));
  c.vmax=Math.min(9,Math.max(0,(idmLead(c.x,c.z,c.h,2.25,c).gap-2)*1.5));
  driveCop(c,dt);
}
function pwCops(dt){
  const n=stars(),L=PW.last;
  for(const c of cops.slice()){
    if(c.dead)continue;
    if(!n){
      if(c.st!=='return'){c.st='return';c.vmax=12;pwGoal(c,pwNode(c.x,c.z,150,300));}
      if(!c.sees&&(Math.hypot(c.x-player.x,c.z-player.z)>130||!clearLine(c.x,c.z,player.x,player.z)))removeCop(c);
      continue;
    }
    if(c.sees)c.seenT=PW.t;
    if(c.sees||PW.seen||c.st==='pursue'&&PW.t-c.seenT<3||!L){c.st='pursue';continue;}
    if(c.st==='search'&&c.from===L){if(Math.hypot(c.x-c.goal.x,c.z-c.goal.z)<12||(c.goalT-=dt)<=0)pwSearch(c);continue;}
    if(Math.hypot(c.x-L.x,c.z-L.z)<25){c.st='search';c.from=L;c.legs=0;c.vmax=12;pwSearch(c);continue;}
    if(c.st!=='respond'||c.from!==L){c.st='respond';c.from=L;c.vmax=null;pwGoal(c,nearestKey(L.x,L.z));}
  }
}
const pwAdd=addHeat;
addHeat=function(v){
  if(pwUnits().some(c=>c.sees)){PW.last=pwHere();pwAdd(v);return;}
  const q=PW.pend.reduce((s,r)=>s+r.v,0);
  PW.pend.push(Object.assign(pwHere(),{v,to:Math.min(5.99,heat+q+v),at:PW.t+3+Math.random()*3}));
};
// every reset (garage, busted, towed, sunk) sets heat to 0 and calls showWanted
{const sw0=showWanted;showWanted=function(){if(heat===0){PW.pend.length=0;PW.last=null;}sw0();};}
{const sc0=spawnCop0;
  spawnCop0=function(){
    const n=cops.length;sc0();const c=cops[n];if(!c)return;
    const k=pwNode(player.x,player.z,100,120,true)??pwNode(player.x,player.z,100,120);if(k==null)return;
    const G=world.graph,a=G.get(k),b=field&&G.get(field.next.get(k));
    c.x=c.px=c.wx=a.x;c.z=c.pz=c.wz=a.z;c.nk=k;if(b)c.h=Math.atan2(b.x-a.x,b.z-a.z);syncCar(c);
  };}
{const dc0=driveCop;
  // driveCop steers at the player; a cop that is not after him is sent to its goal by standing the player there for the call,
  // along the route all the way (its straight line at a goal within 55 m took the patrol down Prabaudos g.'s pond bank)
  driveCop=function(c,dt){
    if(!c.goal||!c.st||c.st==='pursue')return dc0(c,dt);
    const f=field,x=player.x,z=player.z,m=player.mode,cl=clearLine;field=c.gf;player.x=c.goal.x;player.z=c.goal.z;player.mode='foot';clearLine=()=>false;
    try{dc0(c,dt);}finally{field=f;player.x=x;player.z=z;player.mode=m;clearLine=cl;}
    if(c.st==='patrol'||c.st==='return')c.bar[0].material=c.bar[1].material=copOff;
  };}
{const d0=d3Cop;d3Cop=function(c,t,dt){return d0(c,c.vmax!=null&&c.st!=='pursue'?Math.min(t,c.vmax):t,dt);};}
// the red-light rule counts only cops in the chase list; the patrol is kept out of it (siren, garage, busts)
{const us0=updateSignals;updateSignals=function(dt){const p=PW.patrol;if(!p)return us0(dt);cops.push(p);us0(dt);cops.splice(cops.indexOf(p),1);};}
{const up0=updatePolice;
  updatePolice=function(dt){
    pwSight();pwWanted(dt);pwPatrol(dt);pwCops(dt);
    lostT=-1e9; // the old rule gave up after 10 s beyond 140 m; stars now drop only on PW's timers
    up0(dt);
    if(!stars()&&bustT>0){bustT=0;$('#bust').parentNode.hidden=true;}
    const u=stars()>0&&!PW.seen;if(u!==PW.u){PW.u=u;$('#stars').classList.toggle('unseen',u);}
  };}
{const dm0=drawMini;
  drawMini=function(){
    dm0();const L=PW.last;if(!world||!L||PW.seen||!stars())return;
    const M=world.map,w=mini.width,R=w/2,zoom=(w/176)*M.mpp*.75/(1+Math.abs(player.mode==='car'?player.car.speed:0)/35)/M.mpp,
      rot=camMode===1?0:-Math.PI/2-Math.atan2(Math.cos(player.h),Math.sin(player.h)),co=Math.cos(rot),si=Math.sin(rot),
      dx=(L.x-player.x)*zoom,dz=(L.z-player.z)*zoom;
    mctx.save();mctx.beginPath();mctx.arc(R,R,R,0,TAU);mctx.clip();
    mctx.globalAlpha=clamp(1-(PW.t-L.t)/40,.25,1);mctx.fillStyle='rgba(255,140,30,.2)';mctx.strokeStyle='#ff8c1e';mctx.lineWidth=2*(w/176);
    mctx.beginPath();mctx.arc(R+dx*co-dz*si,R+dx*si+dz*co,60*zoom,0,TAU);mctx.fill();mctx.stroke();mctx.restore();
  };}

// traffic: Intelligent Driver Model (slop-newyork traffic.js, MIT): free acceleration from drive3's per-car curve,
// braking for the nearest thing ahead from the gap and its speed, a red light as a standing car at the stop line
const IDM={car:{a:2,b:3,T:1.2,s0:2},bus:{a:1.1,b:2.5,T:1.5,s0:2.5}},IDM_LOOK=40;
const idmAcc=(P,v,gap,vl)=>P.a*(1-((P.s0+Math.max(0,v*P.T+v*(v-vl)/(2*Math.sqrt(P.a*P.b))))/Math.max(gap,.1))**2);
// a line d m ahead, stopping 1 m short of it with no time gap
const idmStop=(P,v,d)=>P.a*(1-((1+v*v/(2*Math.sqrt(P.a*P.b)))/Math.max(d,.1))**2);
// the nearest thing in the lane ahead of a body at (x,z) heading h, half-length hl: gap bumper to bumper and its speed along h;
// beyond 10 m only traffic going roughly the same way counts, so cars round a bend or across a junction do not stop it
function idmLead(x,z,h,hl,self){
  const fx=Math.sin(h),fz=Math.cos(h);let gap=IDM_LOOK,v=0,who=null;
  const see=(o,ox,oz,oh,ov,half)=>{const dx=ox-x,dz=oz-z,al=dx*fx+dz*fz;if(al<.5||al-hl-half>=gap||Math.abs(dx*fz-dz*fx)>2.3)return;
    const cs=Math.cos(oh-h);if(al>10+hl&&cs<.5)return;gap=al-hl-half;v=Math.max(0,ov*cs);who=o;};
  if(player.mode==='foot')see(player,player.x,player.z,h,0,.3);
  for(const o of world.cars)if(o!==self)see(o,o.x,o.z,o.h,o.speed,2.25);
  if(bus&&bus!==self)for(const k of[-5,0,5])see(bus,bus.x+Math.sin(bus.h)*k,bus.z+Math.cos(bus.h)*k,bus.h,bus.v,1);
  for(const p of peds)if(p.mode==='cross'||p.mode==='flee'||p.mode==='down')see(p,p.x,p.z,h,0,.3);
  return{gap,v,who};
}
// stop line 6 m before the signal node; amber is ignored when stopping would take more than comfortable braking
function idmSignal(P,x,z,h,hl,v){
  const fx=Math.sin(h),fz=Math.cos(h);let acc=Infinity;
  for(const s of signals){const dx=s.n.x-x,dz=s.n.z-z,al=dx*fx+dz*fz,d=al-6-hl;
    if(d<-1||d>IDM_LOOK||Math.abs(dx*fz-dz*fx)>7)continue;
    const l=light(s,h);if(l==='g')continue;const a=idmStop(P,v,d);if(l==='a'&&a<-P.b)continue;acc=Math.min(acc,a);}
  return acc;
}
// updateTraffic's 4 s give-up is for deadlocks, not for a queue that will move off
blockedAhead=function(c){const L=c.idm=idmLead(c.x,c.z,c.h,2.25,c),o=L.who;return!!o&&L.gap<3&&c.speed<.5&&!(o.ai&&Math.cos(o.h-c.h)>.5);};
{const ai0=d3AI;
  d3AI=function(c,target,dt){
    if(!(dt>0)||!c.ai)return ai0(c,target,dt);
    const P=IDM.car,v=c.speed,L=c.ignore>0?null:c.idm;
    let acc=Math.min(ai0(c,c.ai.cruise*(1-.35*Math.min(1,Math.abs(c.steer))),dt)/dt,idmSignal(P,c.x,c.z,c.h,2.25,v));
    if(L&&L.who)acc=Math.min(acc,idmAcc(P,v,L.gap,L.v));
    return Math.max(acc*dt,-8*dt,-v);
  };}
{const ub0=updateBus;busBlocked=()=>false;
  updateBus=function(dt){
    if(!bus||!(dt>0))return ub0(dt);
    const v=bus.v;ub0(dt);if(bus.wait>0)return;
    const L=idmLead(bus.x,bus.z,bus.h,5.9,bus);if(!L.who)return;
    const nv=Math.max(0,Math.min(bus.v,v+Math.max(-6,idmAcc(IDM.bus,v,L.gap,L.v))*dt));
    if(nv<bus.v){bus.s+=(nv-bus.v)*dt;bus.v=nv;placeBus(dt);}
  };}
