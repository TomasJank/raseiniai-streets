// ---------- start: first minutes on a first visit, and a fuller save (research/reports/start.md) ----------
// save.v 2 adds save.tut (onboarding done) and save.st (where you are, your car, the hour, the weather, a plain delivery,
// settings). A save without v is older: it loads as before and skips the onboarding (that player has played).
const ST_FIRST=(()=>{try{return localStorage.getItem(SAVE_KEY)==null;}catch(e){return false;}})();
if(!save.v)save.tut=ST_FIRST?0:1;
save.v=2;
let stLast=null,stDead=false,TUT=null,TV=null;
const store0=store;
store=function(){if(stDead)return;stSnap();store0();};
addEventListener('pagehide',()=>store());

// which car: the model a car was made from and its colour, plus a respray (garage, paint swatch, takepark) on top
{const mk=makeCarMesh;makeCarMesh=function(color,G){
  const g=mk.apply(this,arguments),b=g.userData.body.children[0],d=Object.getOwnPropertyDescriptor(b,'material'),s=g.userData.st={G,col:color,paint:null};
  let cur=d.value;
  Object.defineProperty(b,'material',{configurable:true,get:d.get||(()=>cur),set(v){if(v&&v.color&&!v.map)s.paint=v.color.getHex();if(d.set)d.set(v);else cur=v;}});
  return g;};}
const stKey=G=>G==null?null:G.key!=null?G.key:TRAFFIC_GEOS.includes(G)?TRAFFIC_GEOS.indexOf(G):null;
const stModel=k=>k==null?undefined:typeof k==='number'?TRAFFIC_GEOS[k]:CARS2.models&&CARS2.models[k]||(typeof CARS4!=='undefined'&&CARS4.extra||{})[k];
const r2=v=>Math.round(v*100)/100;

function stSnap(){
  if(!world||!world.meta.builtin||TUT||TV)return;
  if(player.car)stLast=player.car;
  const c=player.mode==='car'?player.car:stLast&&world.cars.includes(stLast)?stLast:null,s=c&&c.g.userData.st,m=mission;
  save.st={x:r2(player.x),z:r2(player.z),h:r2(player.h),foot:player.mode!=='car',
    car:s?{x:r2(c.x),z:r2(c.z),h:r2(c.h),k:stKey(s.G),col:s.col,paint:s.paint,hp:r2(c.hp??1)}:null,
    tod:r2(tod),w:{k:weather.kind,a:r2(weather.amt),w:r2(weather.want),n:r2(weather.next),f:r2(weather.force||0),x:r2(wxT),c:typeof W2!=='undefined'?r2(W2.cover):0},
    // ponytail: only a plain delivery or a passenger already aboard comes back; races, errands and odd jobs hold live state
    m:m&&!m.stage&&(!m.kind||m.kind==='taxi')?{x:r2(m.x),z:r2(m.z),name:m.name,d:m.d,time:r2(m.time),kind:m.kind}:null,
    set:{mute:muted,cam:camMode,q:(window.__GFX||{}).level??null}};
}
function stSettings(){
  const S=save.st&&save.st.set;if(!S)return;
  muted=!!S.mute;camMode=S.cam|0;
  if(S.q!=null&&(window.__GFX||{}).level==null){(window.__GFX=window.__GFX||{}).level=S.q;perfLevel(S.q);}
}
function stMission(m){
  mission=m;fare=null;
  if(!m){beam.visible=ring.visible=false;missionCool=.5;return;}
  $('#mLbl').textContent=m.kind==='taxi'?'Drive passenger to':'Delivery to';$('#mTarget').textContent=m.name;
  const gy=GY(m.x,m.z);beam.visible=ring.visible=true;beam.position.set(m.x,gy+23,m.z);ring.position.set(m.x,gy+.15,m.z);showBonus();
}
// swap the start car for a given one (the old one never drew, so it has no lamps or doors yet)
function stPutCar(x,z,h,col,G){
  const o=player.car;if(o){worldGroup.remove(o.g);world.cars.splice(world.cars.indexOf(o),1);}
  const c=newCar(x,z,h,col,G);c.trav=h;return c;
}
function stRestore(){
  const S=save.st;if(!S)return;
  tod=S.tod;
  const w=S.w;Object.assign(weather,{kind:w.k,amt:w.a,want:w.w,next:w.n,force:w.f});wxT=w.x;if(typeof W2!=='undefined')W2.cover=w.c;
  let c=player.car;
  if(S.car){const q=S.car;c=stPutCar(q.x,q.z,q.h,q.col,stModel(q.k));
    if(q.paint!=null&&q.paint!==q.col){let m=carMats[q.paint];if(!m){m=carMats[q.paint]=new THREE.MeshPhongMaterial({color:q.paint,specular:0x383838,shininess:60});m.userData.keep=true;}c.g.userData.body.children[0].material=m;}
    c.hp=q.hp;if(q.hp<=0)c.dead=true;}
  if(S.foot||!S.car){player.mode='foot';player.car=null;personMesh.visible=true;player.x=S.x;player.z=S.z;player.h=S.h;}
  else{player.mode='car';player.car=c;personMesh.visible=false;player.x=c.x;player.z=c.z;player.h=c.h;}
  stLast=c;stMission(S.m);camH=player.h;snapCamera();
}

// ---------- onboarding ----------
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#stTip{left:50%;bottom:calc(250px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:var(--panel);border:1px solid var(--line);border-left:3px solid var(--amber);border-radius:4px;padding:7px 8px 7px 12px;font-size:14px;display:flex;gap:12px;align-items:center;max-width:calc(100vw - 32px)}
#stTip kbd{font-family:var(--mono);color:var(--amber)}#stTip i{font-style:normal;font-family:var(--mono);font-size:11px;color:var(--muted)}
body.tf #stTip{bottom:auto;top:55%}
#stTip button{background:none;border:0;padding:2px 4px;font-size:11px;color:var(--muted);white-space:nowrap}#stTip button:hover{color:var(--fg)}`}));
document.body.insertAdjacentHTML('beforeend','<div class="hud click" id="stTip" hidden><i></i><span></span><button type="button">Esc · praleisti</button></div>');
$('#stTip button').addEventListener('click',()=>tutEnd(false));
const stK=s=>'<kbd>'+s+'</kbd>';
const tutHow=()=>({tf:document.body.classList.contains('tf'),n:typeof PG!=='undefined'&&PG.pad?PAD_NAMES[PG.type]:null});
const TUT_STEPS={
  walk:[({tf,n})=>'Paeik: '+(tf?'svirtelė kairėje':n?'kairioji svirtelė':stK('W A S D')+' arba rodyklės'),T=>Math.hypot(player.x-T.x0,player.z-T.z0)>3],
  enter:[({tf,n})=>'Prieik prie mašinos ir '+(tf?'bakstelk '+stK('Sėsti'):'spausk '+stK(n?n[1]:'E'))+': durys atsidarys',()=>player.mode==='car'],
  drive:[({tf,n})=>'Nuvežk siuntą iki geltono žiedo: '+(tf?'svirtelė aukštyn gazas, žemyn stabdis':n?stK(n[7])+' gazas, '+stK(n[6])+' stabdis':stK('W')+' gazas, '+stK('S')+' stabdis, '+stK('A D')+' vairas'),T=>T.m&&mission!==T.m],
  map:[({tf,n})=>(tf?'Bakstelk '+stK('Map (M)'):'Spausk '+stK(n?'D-pad ↑':'M'))+': miesto žemėlapis',()=>mapOpen],
  job:[({n})=>'Spausk '+stK(n?'D-pad ↓':'N')+': naujas užsakymas',T=>T.n],
  ach:[({tf,n})=>(tf?'Bakstelk ':'Spausk '+stK('P')+' arba ')+stK('Pasiekimai (P)')+': pasiekimai ir dažai',()=>!$('#gpanel').hidden],
  help:[({n})=>'Spausk '+stK(n?n[9]:'H')+': visi mygtukai ir nustatymai',()=>!$('#help').hidden]};
if(typeof ACH!=='undefined'){ACH.push(['start','Pirmieji žingsniai','Baik pradžios pamoką',1]);GN.start='Pradžia';}

// the start car parked at the kerb of the road nearest Žemaičių aikštė, the player on the pavement behind it, a clear morning
function tutBegin(){
  const G=world.graph,[cx,cz]=CENTRE||world.center;let best=null,bd=Infinity;
  for(const e of world.edges){if(e.cls>1)continue;const A=G.get(e.a),B=G.get(e.b);if(!A||!B)continue;
    const dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz);if(L<16)continue;
    for(const side of[1,-1]){const off=e.w/2+1.05,x=(A.x+B.x)/2-dz/L*off*side,z=(A.z+B.z)/2+dx/L*off*side,d=Math.hypot(x-cx,z-cz);
      if(d>=bd||world.inBuilding(x,z)||world.collide(x,z,1.4).hit||[...PARKED.cars,...world.cars].some(o=>o!==player.car&&Math.hypot(o.x-x,o.z-z)<6))continue;
      bd=d;best={x,z,h:Math.atan2(dx,dz)+(side<0?Math.PI:0)};}}
  const c=best?stPutCar(best.x,best.z,best.h,0x74767a):player.car,fx=Math.sin(c.h),fz=Math.cos(c.h);
  let px=c.x-fx*5.5-fz*1.6,pz=c.z-fz*5.5+fx*1.6;if(world.inBuilding(px,pz)){px=c.x-fx*5.5;pz=c.z-fz*5.5;}
  player.mode='foot';player.car=null;personMesh.visible=true;player.x=px;player.z=pz;player.h=c.h;stLast=c;
  tod=PACE.start;Object.assign(weather,{kind:'clear',amt:0,want:0,force:PACE.startClear*60});if(typeof W2!=='undefined')W2.cover=0;
  mission=null;fare=null;missionCool=0;beam.visible=ring.visible=false;$('#mission').hidden=true;
  $('#help').hidden=true;camH=player.h;snapCamera();
  const how=tutHow(),steps=Object.keys(TUT_STEPS).filter(k=>!(how.tf&&(k==='job'||k==='help'))&&!(k==='ach'&&!$('#gpanel')));
  TUT={steps,i:0,shown:false,at:0,x0:px,z0:pz,car:c,m:null,n:false,t0:0};
}
// a first job a few hundred metres off, on a named street, with plenty of time
function tutMission(){
  const c=TUT.car;let best=null,bd=Infinity;
  for(const n of world.graph.values()){if(n.cls>1)continue;const d=Math.hypot(n.x-c.x,n.z-c.z),nm=world.street(n.x,n.z);if(!nm||Math.abs(d-300)>=bd)continue;bd=Math.abs(d-300);best={x:n.x,z:n.z,name:nm,d};}
  if(!best)return;
  $('#mission').hidden=false;TUT.m={...best,time:Math.round(best.d/4+60)};streak=0;cargo=1;stMission(TUT.m);
}
function tutShow(){
  const k=TUT.steps[TUT.i],el=$('#stTip');
  el.children[0].textContent=(TUT.i+1)+'/'+TUT.steps.length;el.children[2].textContent=document.body.classList.contains('tf')?'Praleisti':'Esc · praleisti';el.children[1].innerHTML=TUT_STEPS[k][0](tutHow());el.hidden=false;
  if(k==='drive'&&!TUT.m)tutMission();
}
function tutEnd(done){
  if(!TUT)return;
  TUT=null;save.tut=1;$('#stTip').hidden=true;$('#mission').hidden=false;
  if(done){cash+=50;money();if(typeof aMax==='function')aMax('start',1);toast('Pamoka baigta +€50','Gero kelio po Raseinius!');}
  else{if(!mission&&missionCool<=0)missionCool=.5;toast('Pamoka praleista','H: visi valdymo mygtukai');}
  store();
}
function tutTick(){
  if(player.car)stLast=player.car;
  if(!TUT||TV||document.getElementById('boot'))return;
  const now=performance.now();
  if(!TUT.t0){TUT.t0=now;toast('Sveikas atvykęs į Raseinius','Trumpa pamoka'+(tutHow().tf?'':' · Esc: praleisti'));}
  if(!TUT.shown){if(now<TUT.at||mapOpen)return;TUT.shown=true;tutShow();}
  if(!TUT_STEPS[TUT.steps[TUT.i]][1](TUT))return;
  TUT.i++;TUT.shown=false;TUT.at=now+700;$('#stTip').hidden=true;
  if(TUT.i>=TUT.steps.length)tutEnd(true);
}
{const f=frame;frame=function(now){f(now);tutTick();};}
{const f=press;press=function(code){
  if(TV){tvGo();return;}
  if(TUT&&code==='Escape'&&!mapOpen&&$('#gpanel')?.hidden!==false){tutEnd(false);return;}
  if(TUT&&code==='KeyN')TUT.n=true;
  return f(code);};}
{const sw=startWorld;let n=0;startWorld=function(){const r=sw.apply(this,arguments);
  // automated browsers (the test suites) start in the car as before unless they ask with window.__TUT
  if(!n++){stSettings();if(!save.tut&&(!navigator.webdriver||window.__TUT))tutBegin();else stRestore();
    if(world.meta.builtin&&(!navigator.webdriver||location.hash==='#title'))tvBegin();}
  return r;};}

// ---------- title: the town live under the name and Start, on every visit ----------
// The camera drifts round a few places, a dip to black between them. People are placed round the camera (updatePeople is told
// it is the player) and the sun's shadow box follows what it looks at; the player stays where he is, undrawn, so a save
// during the title keeps his place. Start, any key or a tap eases the camera down to his own in 1.5 s, then play begins.
// shots: look-at x, z; the camera's bearing from it, start and end (radians); its distance and height (m)
// Žemaičio aikštė and its monument; the Ėmimo į Dangų church; the pond south of it, the church across the water
const TV_SHOTS=[[-189,-419,3.15,3.6,80,26],[173,-116,2.2,2.7,75,24],[203,-287,2.9,3.4,95,20]],TV_LEN=9,TV_HOLD=.3,TV_DIP=.4,TV_EASE=1.5,_tvP=new THREE.Vector3(),_tvL=new THREE.Vector3(),_tvD=new THREE.Vector3();
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
body.tv>*:not(#stage):not(#tv):not(#boot){display:none!important}
#tv{position:fixed;inset:0;z-index:30;display:grid;align-content:end;justify-items:center;gap:24px;padding:0 16px calc(12vh + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent 40%,rgba(8,12,11,.62));transition:opacity .6s}
#tv i{position:fixed;inset:0;background:#000;pointer-events:none}
#tv h1{position:relative;margin:0;font:900 clamp(40px,min(11vw,17vh),120px)/.86 var(--display);letter-spacing:.02em;text-transform:uppercase;text-align:center;color:var(--amber);text-shadow:0 3px 0 rgba(0,0,0,.55),0 0 28px rgba(0,0,0,.5)}
#tv button{position:relative;font-size:18px;padding:12px 48px}
#tv.go{opacity:0;pointer-events:none}`}));
document.body.insertAdjacentHTML('beforeend','<div id="tv" hidden><i></i><h1>Raseiniai Streets</h1><button class="btn primary" type="button">Start</button></div>');
const tvEl=$('#tv'),tvBlack=tvEl.firstChild;
function tvBegin(){TV={t:0,i:-1,go:null,dxz:0,p0:new THREE.Vector3(),l0:new THREE.Vector3()};tvEl.hidden=false;document.body.classList.add('tv');tvBlack.style.opacity=1;tvEl.lastChild.focus({preventScroll:true});}
function tvGo(){
  if(!TV||TV.go!=null||document.getElementById('boot'))return;
  TV.go=0;TV.p0.copy(camera.position);TV.l0.copy(_tvL);TV.dxz=Math.hypot(camPos.x-TV.p0.x,camPos.z-TV.p0.z);
  tvEl.classList.add('go');initAudio();
}
// after the frame has placed the chase camera, the sun and the place labels round the player, and before culling and the render;
// the labels come back with the HUD
function tvCam(dt){
  const T=TV,n=TV_SHOTS.length;if(T.go==null&&!document.getElementById('boot'))T.t+=dt;
  const i=Math.floor(T.t/TV_LEN)%n,s=T.t%TV_LEN,[lx,lz,b0,b1,d,hh]=TV_SHOTS[i],b=b0+(b1-b0)*s/TV_LEN,gy=GY(lx,lz),cx=lx+Math.sin(b)*d,cz=lz+Math.cos(b)*d;
  if(i!==T.i){T.i=i;perfT=0;}
  if(T.go==null){_tvP.set(cx,Math.max(gy+hh,GY(cx,cz)+3),cz);_tvL.set(lx,gy+2,lz);
    T.k=s<TV_HOLD?1:s<TV_HOLD+TV_DIP?1-(s-TV_HOLD)/TV_DIP:s>TV_LEN-TV_DIP?(s-TV_LEN+TV_DIP)/TV_DIP:0;tvBlack.style.opacity=T.k;}
  else{
    // to the camera the frame has just asked for, with a lift over the roofs when he is far from the shot
    const e=smooth(0,TV_EASE,T.go+=dt);T.k=0;
    _tvP.lerpVectors(T.p0,camPos,e);_tvP.y+=Math.sin(Math.PI*e)*Math.min(40,T.dxz*.1);_tvL.lerpVectors(T.l0,look,e);
    if(e>=1){TV=null;tvEl.hidden=true;document.body.classList.remove('tv');}
  }
  camera.position.copy(_tvP);camera.lookAt(_tvL);camera.rotateX(-.12*(1-(T.go==null?0:smooth(0,TV_EASE,T.go))));
  const t=sun.target.position;t.set(lx,gy,lz);if(T.go!=null)t.lerp(_tvD.set(player.x,GY(player.x,player.z),player.z),smooth(0,TV_EASE,T.go));
  sun.position.set(t.x+105,t.y+85,t.z+65);
  if(world.labels)for(const L of world.labels)L.sp.visible=false;
}
{const f=perfTick;perfTick=function(dt){if(TV)tvCam(dt);return f(dt);};}
// the delivery beam and ring are play, not town
{const f=gfxRender;gfxRender=function(){if(!TV)return f.apply(this,arguments);const b=beam.visible,r=ring.visible;beam.visible=ring.visible=false;
  try{return f.apply(this,arguments);}finally{beam.visible=b;ring.visible=r;}};}
// people come and go round the camera; while the screen is black they are placed in front of it
{const f=updatePeople;updatePeople=function(dt){
  if(!TV)return f(dt);
  const P=player,x=P.x,z=P.z,h=P.h,v=personMesh.visible,c=camera.position;camera.getWorldDirection(_tvD);
  P.x=c.x;P.z=c.z;P.h=Math.atan2(_tvD.x,_tvD.z)+(TV.k>.99?Math.PI:0);personMesh.visible=false;
  try{return f(dt);}finally{P.x=x;P.z=z;P.h=h;personMesh.visible=v;}};}
// any key starts, and none reaches the game until play begins (Tab and shortcuts with a modifier pass)
addEventListener('keydown',e=>{if(!TV)return;e.stopImmediatePropagation();if(e.code==='Tab'||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();tvGo();},true);
tvEl.addEventListener('pointerdown',tvGo);tvEl.lastChild.addEventListener('click',tvGo);

// ---------- controls panel: quality override and a new game ----------
// first rows: the panel runs off a short window at the bottom
$('#help').insertAdjacentHTML('afterbegin','<kbd>Grafika</kbd><span><button class="chip" id="stQ" type="button"></button></span><kbd>Žaidimas</kbd><span><button class="chip" id="stNew" type="button">Naujas žaidimas</button></span>');
function stQLabel(){const L=(window.__GFX||{}).level;$('#stQ').textContent='Kokybė: '+(L==null?'auto':L===0?'geriausia':L===5?'greičiausia':L);}
stQLabel();
$('#stQ').addEventListener('click',()=>{const G=window.__GFX=window.__GFX||{},L=G.level==null?0:G.level>=5?null:G.level+1;
  if(L==null)delete G.level;else{G.level=L;perfLevel(L);}stQLabel();store();});
{let armed=0;const b=$('#stNew');
  b.addEventListener('click',()=>{
    if(performance.now()-armed>4000){armed=performance.now();b.textContent='Ištrinti viską? Spausk dar kartą';setTimeout(()=>{if(performance.now()-armed>=4000)b.textContent='Naujas žaidimas';},4000);return;}
    stDead=true;removeEventListener('pagehide',store0);try{localStorage.removeItem(SAVE_KEY);}catch(e){}location.reload();});}
