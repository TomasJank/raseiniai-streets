// ---------- start: first minutes on a first visit, and a fuller save (research/reports/start.md) ----------
// save.v 2 adds save.tut (onboarding done) and save.st (where you are, your car, the hour, the weather, a plain delivery,
// settings). A save without v is older: it loads as before and skips the onboarding (that player has played).
const ST_FIRST=(()=>{try{return localStorage.getItem(SAVE_KEY)==null;}catch(e){return false;}})();
if(!save.v)save.tut=ST_FIRST?0:1;
save.v=2;
let stLast=null,stDead=false,TUT=null;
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
  if(!world||!world.meta.builtin||TUT)return;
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

// the start car parked at the kerb of the road nearest Žemaičių aikštė, the player on the pavement behind it, a clear afternoon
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
  tod=16;Object.assign(weather,{kind:'clear',amt:0,want:0,force:150});if(typeof W2!=='undefined')W2.cover=0;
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
  if(!TUT||document.getElementById('boot'))return;
  const now=performance.now();
  if(!TUT.t0){TUT.t0=now;toast('Sveikas atvykęs į Raseinius','Trumpa pamoka'+(tutHow().tf?'':' · Esc: praleisti'));}
  if(!TUT.shown){if(now<TUT.at||mapOpen)return;TUT.shown=true;tutShow();}
  if(!TUT_STEPS[TUT.steps[TUT.i]][1](TUT))return;
  TUT.i++;TUT.shown=false;TUT.at=now+700;$('#stTip').hidden=true;
  if(TUT.i>=TUT.steps.length)tutEnd(true);
}
{const f=frame;frame=function(now){f(now);tutTick();};}
{const f=press;press=function(code){
  if(TUT&&code==='Escape'&&!mapOpen&&$('#gpanel')?.hidden!==false){tutEnd(false);return;}
  if(TUT&&code==='KeyN')TUT.n=true;
  return f(code);};}
{const sw=startWorld;let n=0;startWorld=function(){const r=sw.apply(this,arguments);
  // automated browsers (the test suites) start in the car as before unless they ask with window.__TUT
  if(!n++){stSettings();if(!save.tut&&(!navigator.webdriver||window.__TUT))tutBegin();else stRestore();}
  return r;};}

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
