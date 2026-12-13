// ---------- goals: achievements and paint unlocks, race splits, ghost and daily race, toast queue, respawn fade, confetti (research/reports/goals.md) ----------
// save.ach holds group progress only (a number, or an array of ids for unique groups); titles and totals can be retuned freely
save.ach=save.ach||{};save.rsp=save.rsp||{};save.achT=save.achT||[0,0];
const GN={km:'Kilometrai',tokens:'Lankytinos vietos',church:'Bažnyčios',races:'Lenktynės',par:'Lenktynės',daily:'Lenktynės',rec:'Lenktynės',streak:'Užsakymai',jobs:'Užsakymai',snow:'Oras ir laikas',rain:'Oras ir laikas',night:'Oras ir laikas',
  chase:'Policija',busted:'Policija',fight:'Muštynės',fast:'Vairavimas',jump:'Vairavimas',taken:'Vairavimas',drown:'Vairavimas',poker:'Istorijos',cash:'Pinigai'};
const ACH=[
  ['km','Pirmas kilometras','Nuvažiuok 1 km',1],
  ['km','Aplink miestą','Nuvažiuok 10 km',10],
  ['km','Raseinių vilkikas','Nuvažiuok 100 km',100],
  ['tokens','Pirmas radinys','Surask pirmą lankytiną vietą',1,true],
  ['tokens','Miesto žvalgas','Surask 10 lankytinų vietų',10,true],
  ['tokens','Visi Raseiniai','Surask visas lankytinas vietas',()=>landmarks.length,true],
  ['church','Šventoriaus svečias','Aplankyk visas Raseinių bažnyčias',()=>churches().length,true],
  ['races','Starto linija','Baik lenktynes',1,true],
  ['races','Visos trasos','Baik visas lenktynių trasas',()=>races.filter(r=>!r.daily).length,true],
  ['par','Pagal planą','Baik lenktynes greičiau nei plano laikas',1,true],
  ['par','Greičiau už planą','Visose trasose įveik plano laiką',()=>races.filter(r=>!r.daily).length,true],
  ['daily','Dienos lenktynės','Baik dienos trasą',1],
  ['rec','Naujas rekordas','Pagerink savo geriausią lenktynių laiką',1],
  ['streak','Penkių serija','Pristatyk penkis užsakymus iš eilės',5],
  ['streak','Dešimties serija','Pristatyk dešimt užsakymų iš eilės',10],
  ['jobs','Kurjeris','Įvykdyk 10 užsakymų',10],
  ['jobs','Raseinių kurjeris','Įvykdyk 50 užsakymų',50],
  ['snow','Sniege','Pavažinėk sningant (45 s)',45],
  ['rain','Lietuje','Pavažinėk lyjant (45 s)',45],
  ['night','Trečią nakties','Pavažinėk apie 3 val. ryto',1],
  ['chase','Išsisukai','Pabėk nuo policijos, kai ieško 3 žvaigždučių',1],
  ['busted','Pasivažinėjimas nuovadoje','Būk sučiuptas policijos',1],
  ['fight','Prie klubo','Išgyvenk muštynes su trimis žmonėmis',1],
  ['fast','Vilniaus gatvės karalius','Pasiek 150 km/h Vilniaus g.',1],
  ['jump','Kalnelis','Peršok per greičio kalnelį mašina',1],
  ['taken','Pasiskolinau','Paimk svetimą mašiną',1],
  ['drown','Nepaplaukė','Nuskęsk Raseiniuose',1],
  ['poker','Pokerio naktis','Pabaik Gvido pokerio istoriją',1],
  ['cash','Pirmas tūkstantis','Turėk €1 000',1000],
  ['cash','Pilna kišenė','Turėk €5 000',5000]];
const LIVE={tokens:()=>save.found.length,streak:()=>Math.max(save.best,streak),poker:()=>(save.story||{}).gvpoker||0};
const GOAL_CHURCH_R=30,PAR_V=14;
const churches=()=>{const s=new Set();for(const l of world.labels||[])if(l.kind==='church')s.add(l.text);return[...s];};
const aProg=g=>{const v=LIVE[g]?LIVE[g]():save.ach[g];return Array.isArray(v)?v.length:v||0;};
const aTot=a=>(typeof a[3]==='function'?a[3]():a[3])||Infinity;
const aDone=a=>aProg(a[0])>=aTot(a);
function aAdd(g,n){save.ach[g]=(save.ach[g]||0)+n;}
function aMax(g,v){if(v>(save.ach[g]||0))save.ach[g]=v;}
function aMark(g,id){const l=save.ach[g]||(save.ach[g]=[]);if(!l.includes(id)){l.push(id);return true;}return false;}
let aWas=null,aChk=0,aPeak=0,aFightMax=0,aFightQuiet=0,aChT=0,aDailyHint=false;
const doneCount=()=>ACH.filter(aDone).length;
const unlockedPaints=()=>1+Math.floor(doneCount()*(CAR_COLORS.length-1)/ACH.length);

// ---------- confetti: one instanced quad mesh, every piece's arc computed in the vertex shader from its seed and the time since the burst ----------
const cfGeo=new THREE.PlaneGeometry(.2,.12),CF_N=PHONE?70:150,cfSeed=new Float32Array(CF_N*4);
for(let i=0;i<cfSeed.length;i++)cfSeed[i]=Math.random();
cfGeo.setAttribute('aS',new THREE.InstancedBufferAttribute(cfSeed,4));cfGeo.userData.keep=true;
const cfM=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uT:{value:0},uO:{value:new THREE.Vector3()}},
  vertexShader:`uniform float uT;uniform vec3 uO;attribute vec4 aS;varying vec3 vC;
  void main(){float a=aS.x*6.2832,sp=2.+aS.y*6.,vy=5.+aS.z*7.,k=1.6,g=9.,d=exp(-uT*k);
    vec3 p=uO+vec3(cos(a)*sp,0.,sin(a)*sp)*(1.-d)/k+vec3(0.,(vy+g/k)*(1.-d)/k-g/k*uT,0.);
    p.xz+=vec2(sin(uT*5.+aS.w*30.),cos(uT*4.+aS.w*20.))*.3*(1.-d);
    float s=1.-smoothstep(2.4,3.2,uT),fl=cos(uT*(6.+aS.w*8.)+aS.y*9.);
    vec4 mv=viewMatrix*vec4(p,1.);mv.xy+=position.xy*vec2(fl,1.)*s*.9;
    vC=.55+.45*cos(6.2832*(aS.w+vec3(0.,.33,.67)));gl_Position=projectionMatrix*mv;}`,
  fragmentShader:'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}'});
cfM.userData.keep=true;
const cf=new THREE.InstancedMesh(cfGeo,cfM,CF_N);cf.frustumCulled=false;cf.visible=false;scene.add(cf);
function confetti(){cfM.uniforms.uO.value.set(player.x,GY(player.x,player.z)+2.6,player.z);cfM.uniforms.uT.value=0;cf.visible=true;}

// ---------- toast queue ----------
const TQ={q:[],cur:'',at:-1e9,tm:0},TQ_MIN=1000,toast0g=toast;
function tqShow(a){
  TQ.cur=a[0]+'|'+(a[1]||'');TQ.at=performance.now();toast0g(a[0],a[1]);
  $('#toast').style.color=/^[+−]\d/.test(a[0])?(a[0][0]==='−'?'#5fbf7a':'#ff6a5c'):'';
}
function tqPump(){
  clearTimeout(TQ.tm);TQ.tm=0;if(!TQ.q.length)return;
  const w=TQ.at+TQ_MIN-performance.now();
  if(w>0){TQ.tm=setTimeout(tqPump,w);return;}
  tqShow(TQ.q.shift());if(TQ.q.length)TQ.tm=setTimeout(tqPump,TQ_MIN);
}
toast=function(big,small){
  goalsToast(String(big));
  const k=big+'|'+(small||'');
  if((k===TQ.cur&&toastT>0)||TQ.q.some(a=>a[0]+'|'+(a[1]||'')===k))return;
  if(!TQ.q.length&&performance.now()-TQ.at>=TQ_MIN){tqShow([big,small]);return;}
  if(TQ.q.length>=5)TQ.q.shift();
  TQ.q.push([big,small]);tqPump();
};

// ---------- achievements ----------
function goalsToast(t){
  if(t.startsWith('Pristatyta +')||t.startsWith('Kelionė apmokėta +'))aAdd('jobs',1);
  else if(t==='Pabėgai nuo policijos'&&aPeak>=3)aAdd('chase',1);
  else if(t==='Policija sugavo')aAdd('busted',1);
  else if(t==='Nuskendai')aAdd('drown',1);
  else if(t==='Mašina paimta')aAdd('taken',1);
  else if(t==='Visos lankytinos vietos rastos')confetti();
  else if(t==='Suremontuota ir perdažyta')respray();
}
function aCheck(){
  const n=ACH.length;
  if(!aWas){aWas=ACH.map(aDone);return;}
  ACH.forEach((a,i)=>{
    if(aWas[i]||!aDone(a))return;
    aWas[i]=true;const d=aWas.filter(Boolean).length;
    toast('Pasiekimas: '+a[1],a[2]+' · '+d+'/'+n);notes([[784,.1],[988,.1],[1319,.25]],'triangle',.14);confetti();
    if(d===n){save.achT[1]=save.achT[0];}
    store();
  });
}
function goalsTick(dt){
  if(!(dt>0))return;
  save.achT[0]+=dt;
  const c=player.mode==='car'?player.car:null;
  if(c){
    const v=Math.abs(c.speed);
    aAdd('km',v*dt/1000);
    if(v>4){
      if(weather.kind==='snow'&&weather.amt>.5)aAdd('snow',dt);
      if(weather.kind==='rain'&&weather.amt>.5)aAdd('rain',dt);
      if(tod>=2.5&&tod<3.5)aMax('night',1);
    }
    if(v*3.6>150&&world.street(player.x,player.z)==='Vilniaus g.')aMax('fast',1);
    const L=D3.log[D3.log.length-1];
    if(c.ride&&c.ride.air>.25&&L&&L.car==='player'&&ENV.t.value-L.t<1.5)aMax('jump',1);
  }
  aPeak=heat>0?Math.max(aPeak,stars()):0;
  aMax('cash',cash);
  const fighting=peds.filter(p=>p.mode==='fight'&&Math.hypot(p.x-player.x,p.z-player.z)<25).length;
  if(player.mode==='foot'&&pedClock-fight.last<8){
    aFightMax=Math.max(aFightMax,fighting);
    if(aFightMax>=3){if(fighting)aFightQuiet=0;else if((aFightQuiet+=dt)>3&&player.hp>0&&!(fight.pDown>0)){aMax('fight',1);aFightMax=0;}}
  }else if(!fighting){aFightMax=0;aFightQuiet=0;}
  if((aChT-=dt)<=0){aChT=.5;
    for(const t of churches()){const l=world.labels.find(q=>q.kind==='church'&&q.text===t);if(Math.hypot(l.x-player.x,l.z-player.z)<GOAL_CHURCH_R)aMark('church',t);}
    aCheck();
    if(panel.open)panelFill();
  }
  const d=races.find(r=>r.daily);
  if(d&&!race){const dd=Math.hypot(d.x-player.x,d.z-player.z);
    if(dd<60&&!aDailyHint){aDailyHint=true;toast('Dienos trasa','Naujas maršrutas po '+untilMidnight());}else if(dd>200)aDailyHint=false;}
}
function untilMidnight(){const n=new Date(),m=Math.ceil(((new Date(n.getFullYear(),n.getMonth(),n.getDate()+1))-n)/60000);return Math.floor(m/60)+' h '+(m%60)+' min';}
{const f=updateMore;updateMore=function(dt){f(dt);goalsTick(dt);};}

// ---------- paint ----------
const hexCss=c=>'#'+c.toString(16).padStart(6,'0');
function paintCar(c,i){
  const col=CAR_COLORS[i];let m=carMats[col];
  if(!m){m=carMats[col]=new THREE.MeshPhongMaterial({color:col,specular:0x383838,shininess:60});m.userData.keep=true;}
  c.g.userData.body.children[0].material=m;
}
function swatches(el){
  const n=unlockedPaints();el.innerHTML='';
  CAR_COLORS.forEach((col,i)=>{const b=document.createElement('button');b.type='button';b.className='gsw'+(i===save.paint?' on':'')+(i<n?'':' lock');
    b.style.background=hexCss(col);b.title=i<n?'':'Atrakinsi su daugiau pasiekimų';
    b.onclick=()=>{if(i>=n)return;save.paint=i;if(player.mode==='car'&&player.car)paintCar(player.car,i);store();swatches(el);};el.appendChild(b);});
}
let paintTm=0;
function respray(){
  const c=player.car;if(c&&save.paint!=null&&save.paint<unlockedPaints())paintCar(c,save.paint);
  swatches($('#gpaintSw'));$('#gpaint').hidden=false;clearTimeout(paintTm);paintTm=setTimeout(()=>$('#gpaint').hidden=true,12000);
}

// ---------- panel (P) ----------
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#gpanel{position:fixed;left:50%;top:56px;transform:translateX(-50%);width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 110px);overflow:auto;z-index:5;background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:12px 14px;font-size:12.5px;line-height:1.45}
#gpanel h3{margin:0 0 2px;font-size:15px}#gpanel .sub{color:rgba(238,241,234,.65);margin-bottom:8px}
#gpanel .gh{margin:10px 0 3px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--amber)}
#gpanel .row{display:grid;grid-template-columns:1fr auto;gap:0 10px;padding:3px 0;border-top:1px solid var(--line)}
#gpanel .row.ok b{color:var(--amber)}#gpanel .row span{color:rgba(238,241,234,.65)}#gpanel .row i{font-style:normal;align-self:center;font-family:var(--mono);font-size:11px}
#gpanel .bar{grid-column:1/3;height:3px;background:rgba(238,241,234,.12);margin-top:2px}#gpanel .bar u{display:block;height:100%;background:var(--amber)}
.gsw{width:22px;height:22px;border-radius:50%;border:2px solid transparent;margin:2px;padding:0;cursor:pointer}.gsw.on{border-color:#fff}.gsw.lock{opacity:.25;cursor:default}
#gpaint{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:5;background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:6px 10px;font-size:12.5px}`}));
document.body.insertAdjacentHTML('beforeend','<div id="gpanel" class="click" hidden></div><div id="gpaint" class="click" hidden>Dažai: <span id="gpaintSw"></span></div>');
const panel={open:false};
const fmtT=s=>{const m=Math.floor(s/60);return m>=60?Math.floor(m/60)+' h '+m%60+' min':m+' min';};
function panelFill(){
  const el=$('#gpanel'),d=doneCount(),n=ACH.length;let h='',g0=null;
  const eta=save.achT[1]?'100 % per '+fmtT(save.achT[1]):'Žaista '+fmtT(save.achT[0]);
  h+=`<h3>Pasiekimai · ${d}/${n} · ${Math.round(d/n*100)} %</h3><div class="sub">${eta} · uždaryti: P</div><div id="gpanelSw"></div>`;
  for(const a of ACH){
    const gn=GN[a[0]];if(gn!==g0){h+=`<div class="gh">${gn}</div>`;g0=gn;}
    const t=aTot(a),p=Math.min(aProg(a[0]),t),ok=p>=t,sh=a[0]==='km'||a[0]==='snow'||a[0]==='rain'?Math.floor(p):p;
    h+=`<div class="row${ok?' ok':''}"><b>${a[1]}</b><i>${ok?'✓':sh+'/'+t}</i><span>${a[2]}</span>${ok?'':`<div class="bar"><u style="width:${p/t*100}%"></u></div>`}</div>`;
  }
  el.innerHTML=h;swatches($('#gpanelSw'));
}
function togglePanel(v){panel.open=v===undefined?!panel.open:v;$('#gpanel').hidden=!panel.open;if(panel.open)panelFill();}
$('#hWorld').insertAdjacentHTML('beforeend','<kbd>P</kbd><span>Pasiekimai ir automobilio dažai</span>');
$('#bHelp').insertAdjacentHTML('afterend','<button class="chip" id="bAch" type="button">Pasiekimai (P)</button>');
$('#bAch').addEventListener('click',()=>togglePanel());
{const f=press;press=function(code){if(code==='KeyP'){togglePanel();return;}if(code==='Escape'&&panel.open){togglePanel(false);return;}return f(code);};}

// ---------- races: splits, ghost, daily route, R returns to the last checkpoint ----------
// save.races[name] stays the plain best time; save.rsp[name]={t,s:[time at each checkpoint],g:[x*10,z*10,h*100 every 0.1 s]} sits beside it
let RR=null;
const ghost=new THREE.Group(),gM=new THREE.MeshBasicMaterial({color:0x6fd6ff,transparent:true,opacity:.35,depthWrite:false});gM.userData.keep=true;
{const b=new THREE.Mesh(new THREE.BoxGeometry(1.8,.7,4.3),gM),t=new THREE.Mesh(new THREE.BoxGeometry(1.5,.6,2.1),gM);b.position.y=.55;t.position.set(0,1.15,-.2);ghost.add(b,t);}
ghost.visible=false;scene.add(ghost);
function ghostAt(t){
  const g=RR&&RR.best&&RR.best.g;if(!g||!g.length){ghost.visible=false;return;}
  const n=g.length/3,f=clamp(t/.1-1,0,n-1),i=Math.floor(f),j=Math.min(n-1,i+1),u=f-i,x=(g[i*3]+(g[j*3]-g[i*3])*u)/10,z=(g[i*3+1]+(g[j*3+1]-g[i*3+1])*u)/10,
    h=g[i*3+2]/100+wrapA(g[j*3+2]/100-g[i*3+2]/100)*u;
  ghost.position.set(x,GY(x,z)+(world.surf(x,z)||0),z);ghost.rotation.y=h;ghost.visible=true;
}
{const f=startRace;startRace=function(r){f(r);const b=save.rsp[r.name];RR={s:[],g:[],at:0,best:b&&b.t===save.races[r.name]?b:null};ghostAt(0);};}
{const f=updateRace;updateRace=function(dt,c){
  const pre=race,i0=race.i,go=race.count<=0;f(dt,c);
  if(!RR)return;
  if(race!==pre){return;}
  if(go){
    RR.at+=dt;while(RR.at>=.1){RR.at-=.1;RR.g.push(Math.round(player.x*10),Math.round(player.z*10),Math.round(player.h*100));}
    if(race.i>i0){RR.s.push(race.t);const b=RR.best;
      if(b&&b.s[i0]!=null){const d=race.t-b.s[i0];toast((d<0?'−':'+')+Math.abs(d).toFixed(2)+' s','Kontrolinis taškas '+race.i+'/'+race.cps.length);}}
  }
  ghostAt(race.count>0?0:race.t);
};}
{const f=endRace;endRace=function(done){
  const r=race.r,t=race.t,prev=save.races[r.name],run=RR;
  if(done&&run)run.s.push(t);
  f(done);ghost.visible=false;RR=null;
  if(!done||!run)return;
  if(t<(prev??Infinity)){save.rsp[r.name]={t,s:run.s,g:run.g};aAdd('rec',1);confetti();}
  if(!r.daily)aMark('races',r.name);else aMax('daily',1);
  let L=0,a=r;for(const p of r.cps){L+=Math.hypot(p.x-a.x,p.z-a.z);a=p;}
  if(t<=L*1.1/PAR_V&&!r.daily)aMark('par',r.name);
  store();
};}
{const f=resetToRoad;resetToRoad=function(){
  if(race&&race.count<=0&&player.mode==='car'){
    const from=race.i?race.cps[race.i-1]:race.r,to=race.cps[race.i],c=player.car,h=Math.atan2(to.x-from.x,to.z-from.z);
    c.x=from.x;c.z=from.z;c.h=c.trav=h;c.speed=0;c.ride=null;syncCar(c);player.x=c.x;player.z=c.z;player.h=h;snapCamera();toast('Atgal į kontrolinį tašką');
  }else f();
  gfade();
};}
let gfadeEl=null;
function gfade(){
  if(!gfadeEl){gfadeEl=document.createElement('div');gfadeEl.style.cssText='position:fixed;inset:0;background:#05090c;opacity:0;pointer-events:none;z-index:4';document.body.appendChild(gfadeEl);}
  gfadeEl.style.transition='none';gfadeEl.style.opacity=.85;gfadeEl.offsetWidth;gfadeEl.style.transition='opacity .25s linear';gfadeEl.style.opacity=0;
}
function buildDaily(){
  const d=new Date(),key=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate(),name='Dienos trasa '+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  for(const k of Object.keys(save.races))if(k.startsWith('Dienos trasa ')&&k!==name){delete save.races[k];delete save.rsp[k];}
  const G=world.graph,rnd=mulberry(key),starts=[...roadAdj.keys()].filter(k=>{const n=G.get(k);return n.cls<=1&&CENTRE&&Math.hypot(n.x-CENTRE[0],n.z-CENTRE[1])<1400;}).sort();
  for(let tries=0;tries<80&&starts.length;tries++){
    const k=starts[Math.floor(rnd()*starts.length)],s=G.get(k);
    if(races.some(r=>Math.hypot(r.x-s.x,r.z-s.z)<250))continue;
    const cps=raceRoute(k,rnd);if(cps.length<6)continue;
    const r=ringOf(0xf2b705,7);r.position.set(s.x,GY(s.x,s.z)+.3,s.z);worldGroup.add(r);
    races.push({x:s.x,z:s.z,name,cps,ring:r,daily:true,sp:sign('Lenktynės · '+name,'race',s.x,s.z,5)});return;
  }
}
{const f=buildMore;buildMore=function(){f();aDailyHint=false;buildDaily();};}
{const f=updateEnv;updateEnv=function(dt){f(dt);if(cf.visible){cfM.uniforms.uT.value+=dt;if(cfM.uniforms.uT.value>3.3)cf.visible=false;}};}
