// ---------- pad: gamepad and a phone thumbstick feeding analog steer, throttle, brake and walk ----------
// PADN is read by driveCar0 (patched in add_pad.py) and ceKeys; null means "use the keys", so the keyboard is untouched.
const PADN={st:null,th:null,bk:null,mx:null,my:null};
const PG={pad:null,id:'',v:[],prev:[],hold:{},sup:[],x:0,y:0,th:0,bk:0,type:'xbox'},PT={on:false,id:null,x:0,y:0};
const PAD_FF={10:{t:[3,4],h:9},7:{t:[4,5],h:6}};
const PAD_HAT=[[-1,-.7142857,1],[-.1428571,.1428571,.4285714],[.4285714,.7142857,1],[-.7142857,-.4285714,-.1428571]];
const PAD_NAMES={xbox:['A','B','X','Y','LB','RB','LT','RT','View','Menu'],ps:['✕','○','□','△','L1','R1','L2','R2','Create','Options']};
// standard index -> [in a car, on foot]; every one goes through a keydown/keyup on window, the same path as the keyboard
const PAD_KEYS={0:['Space','Space'],1:['KeyE','KeyE'],2:['KeyQ','KeyX'],3:['KeyC','KeyZ'],4:[null,'KeyJ'],5:[null,'KeyB'],8:['KeyR','KeyR'],9:['KeyH','KeyH'],12:['KeyM','KeyM'],13:['KeyN','KeyN']};
const padDead=x=>{const a=Math.abs(x);return a<.18?0:Math.min(1,(a-.18)/.82)*Math.sign(x);};
function padVals(p){
  const b=p.buttons,a=p.axes,f=p.mapping!=='standard'&&PAD_FF[a.length],v=[];
  for(let i=0;i<16;i++)v[i]=b[i]?b[i].value:0;
  if(!f)return v;
  [v[0],v[1],v[2],v[3]]=[1,2,0,3].map(i=>v[i]);
  v[6]=(a[f.t[0]]??-1)*.5+.5;v[7]=(a[f.t[1]]??-1)*.5+.5;
  PAD_HAT.forEach((L,i)=>v[12+i]=L.some(x=>Math.abs(x-a[f.h])<.1)?1:0);
  return v;
}
function padKeyEv(type,code){dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));}
function padHelp(on){
  $('#hPad')?.remove();
  if(!on)return;
  const n=PAD_NAMES[PG.type],h=document.createElement('section');h.id='hPad';h.innerHTML='<h4>Valdiklis</h4>';
  for(const[k,t]of[['Kairioji svirtelė','Vairuoti, eiti'],[n[7]+' / '+n[6],'Dujos / stabdys, atbulinė'],[n[0],'Rankinis · pėsčiomis: šuolis'],
    [n[1],'Išlipti ar sėsti (laikyk – sustos) · uždaro žemėlapį'],[n[2],'Signalas · pėsčiomis: smūgis'],[n[3],'Kamera · pėsčiomis: spyris'],
    [n[5],'Pėsčiomis: laikyk – blokas'],[n[4],'Pėsčiomis: išsisukti'],['D-pad ↑ / ↓','Žemėlapis / naujas darbas'],[n[9],'Šis langas'],[n[8],'Atgal į kelią']]){
    const a=document.createElement('kbd'),b=document.createElement('span');a.className=b.className='padh';a.textContent=k;b.textContent=t;h.append(a,b);}
  $('#hTips').before(h);
}
function padPoll(){
  let p=null;
  try{for(const q of navigator.getGamepads()||[])if(q&&q.connected){p=q;break;}}catch(e){}
  if(!p||document.hidden){
    if(PG.pad){for(const i in PG.hold)padKeyEv('keyup',PG.hold[i]);PG.hold={};PG.pad=null;PG.id='';PG.x=PG.y=PG.th=PG.bk=0;padHelp(false);}
    return;
  }
  const v=padVals(p);
  if(p.id!==PG.id){
    for(const i in PG.hold)padKeyEv('keyup',PG.hold[i]);
    PG.hold={};PG.id=p.id;PG.sup=v.map(x=>x>.2);PG.prev=PG.sup.slice();
    PG.type=/xbox/i.test(p.id)?'xbox':/playstation|dualshock|dualsense|ps\d|054c/i.test(p.id)?'ps':'xbox';
    padHelp(true);toast('Valdiklis prijungtas',p.id.replace(/\s*\(.*$/,''));
  }
  PG.pad=p;
  const car=player.mode==='car';
  for(const i in PAD_KEYS){
    const on=v[i]>.2;
    if(!on)PG.sup[i]=false;
    if(on&&!PG.prev[i]&&!PG.sup[i]){
      let code=PAD_KEYS[i][car?0:1];
      if(i==1&&mapOpen)code='Escape';
      if(code){PG.hold[i]=code;padKeyEv('keydown',code);}
    }else if(!on&&PG.hold[i]){padKeyEv('keyup',PG.hold[i]);delete PG.hold[i];}
  }
  PG.prev=v.map(x=>x>.2);
  PG.x=padDead(p.axes[0]);PG.y=-padDead(p.axes[1]);
  const trig=x=>x<.06?0:(x-.06)/.94;
  PG.th=trig(v[7]);PG.bk=trig(v[6]);
}
const padProxy={};
function padKey(code,on){if(padProxy[code]===!!on)return;padProxy[code]=!!on;KEY[code]=!!on;}
function padApply(){
  const car=player.mode==='car',t=PT.on,x=t?PT.x:PG.x,y=t?PT.y:PG.y,th=t?Math.max(0,y):PG.th,bk=t?Math.max(0,-y):PG.bk;
  PADN.st=car&&x?-x:null;PADN.th=car&&th?th:null;PADN.bk=car&&bk?bk:null;
  const walk=!car&&(x||y);PADN.mx=walk?x:null;PADN.my=walk?y:null;
  padKey('ArrowUp',car&&th>.04);padKey('ArrowDown',car&&bk>.04);
  padKey('ArrowLeft',walk&&x<-.35);padKey('ArrowRight',walk&&x>.35);
  if(walk&&Math.hypot(x,y)>.3&&CE.ph==='walk')CE.ph=null;
}
function padWalk(){const y=PADN.my;return[y>=0?(y<.6?y/.6*3.3:3.3+(y-.6)/.4*3.7):y*1.8,-PADN.mx*2.8];}
{const d0=driveCar;
  driveCar=function(c,dt){
    if(c===player.car&&CE.ph!=='stop')return d0(c,dt);
    const n={...PADN};PADN.st=PADN.th=PADN.bk=null;
    try{return d0(c,dt);}finally{Object.assign(PADN,n);}
  };}

// phone: a thumbstick that tracks one touch, and buttons that change between the car and walking
const PAD_TF=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(pointer:fine)').matches&&!matchMedia('(hover:hover)').matches&&!matchMedia('(any-pointer:fine)').matches;
const PADU={s:1,m:false},padBtn=new Map();
let padStick,padKnob,padBox,padMode='';
try{Object.assign(PADU,JSON.parse(localStorage.getItem('raseiniai-pad')));}catch(e){}
function padClear(){
  PT.on=false;PT.id=null;PT.x=PT.y=0;
  if(padKnob)padKnob.style.transform='';
  for(const[b,k]of padBtn)if(b.classList.contains('on')){b.classList.remove('on');if(k)KEY[k]=false;}
  padBtn.clear();
}
function padUI(){
  const st=document.createElement('style');
  st.textContent=`#padT{display:none}
body.tf #padT{display:block}body.tf #touch{display:none!important}body.gvpCine #padT{visibility:hidden}
#padS{position:fixed;z-index:6;left:max(10px,env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));width:calc(170px*var(--ps));height:calc(170px*var(--ps));border-radius:50%;touch-action:none;user-select:none;-webkit-user-select:none}
#padS i{position:absolute;inset:12.5%;border:2px solid #fff;border-radius:50%;opacity:.25;pointer-events:none}
#padS.on i{opacity:.5}
#padS b{position:absolute;left:calc(50% - 30px);top:calc(50% - 30px);width:60px;height:60px;border:2px solid #fff;border-radius:50%;opacity:.7;pointer-events:none;will-change:transform}
#padB{position:fixed;z-index:6;right:max(12px,env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:repeat(3,calc(56px*var(--ps)));gap:6px;justify-items:stretch}
#padB button,#padC button{font:600 10.5px var(--sans,system-ui);color:#fff;height:calc(56px*var(--ps));border-radius:50%;background:rgba(14,21,19,.6);border:1px solid var(--line);touch-action:none;padding:0;user-select:none;-webkit-user-select:none}
#padB button.on,#padC button.on{background:rgba(242,183,5,.35)}
#padT[data-m=c] .f,#padT[data-m=f] .c{display:none}
#padC{grid-column:1/4;display:flex;justify-content:flex-end;gap:6px}
#padC button{height:34px;width:34px;font-size:10px}#padC button:first-child{width:auto;padding:0 10px;border-radius:17px}
body.tf #credit{bottom:calc(16px + 180px*var(--ps) + env(safe-area-inset-bottom,0px))}
@media (orientation:landscape){body.tf #credit{left:calc(24px + 180px*var(--ps));bottom:calc(6px + env(safe-area-inset-bottom,0px))}}
#padT.m #padS{left:auto;right:max(10px,env(safe-area-inset-right,0px))}#padT.m #padB{right:auto;left:max(12px,env(safe-area-inset-left,0px))}#padT.m #padC{justify-content:flex-start}`;
  document.head.append(st);
  const r=document.createElement('div');r.id='padT';
  padStick=document.createElement('div');padStick.id='padS';padKnob=document.createElement('b');padStick.append(document.createElement('i'),padKnob);
  padBox=document.createElement('div');padBox.id='padB';
  const cfg=document.createElement('div');cfg.id='padC';
  const mk=(par,label,cls,code,hold,area)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',label);if(cls)b.className=cls;if(area)b.style.gridArea=area;
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');padBtn.set(b,hold?code:null);if(hold)KEY[code]=true;else press(code);try{b.setPointerCapture(e.pointerId);}catch(_){}});
    const up=()=>{if(!padBtn.has(b))return;b.classList.remove('on');if(hold)KEY[code]=false;padBtn.delete(b);};
    b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
    par.append(b);return b;
  };
  const save=()=>{document.documentElement.style.setProperty('--ps',PADU.s);r.classList.toggle('m',PADU.m);try{localStorage.setItem('raseiniai-pad',JSON.stringify(PADU));}catch(e){}};
  const cfgBtn=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>{fn();save();});cfg.append(b);};
  cfgBtn('Kamera',()=>press('KeyC'));cfgBtn('⇄',()=>PADU.m=!PADU.m);cfgBtn('A↕',()=>PADU.s=PADU.s>=1.25?.85:PADU.s<1?1:1.25);
  // [label, key, hold, grid area]
  for(const[l,k,h,a]of[['Signalas','KeyQ',1,'1/3'],['Rankinis','Space',1,'2/1'],['Stabdis','ArrowDown',1,'2/2'],['Išlipti','KeyE',0,'2/3']])mk(padBox,l,'c',k,h,a);
  for(const[l,k,h,a]of[['Blokas','KeyB',1,'1/1'],['Išsukti','KeyJ',0,'1/2'],['Sėsti','KeyE',0,'1/3'],['Spyris','KeyZ',0,'2/1'],['Smūgis','KeyX',0,'2/2'],['Šuolis','Space',0,'2/3']])mk(padBox,l,'f',k,h,a);
  padBox.append(cfg);
  cfg.style.gridArea='3/1/4/4';
  r.append(padStick,padBox);document.body.append(r);document.body.classList.add('tf');save();
  const move=e=>{
    if(e.pointerId!==PT.id)return;
    const b=padStick.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,d=Math.hypot(dx,dy)||1,s=b.width/170;
    const r=Math.min(1,Math.max(0,(d/s-10)/50));
    PT.x=dx/d*r;PT.y=-dy/d*r;
    const k=Math.min(43,d/s>20?20+Math.log1p(d/s-20)*5:d/s)*s;
    padKnob.style.transform=`translate(${dx/d*k}px,${dy/d*k}px)`;
  };
  const end=e=>{if(e.pointerId===PT.id){padStick.classList.remove('on');padClear();}};
  padStick.addEventListener('pointerdown',e=>{
    if(PT.id!=null)return;e.preventDefault();PT.id=e.pointerId;PT.on=true;padStick.classList.add('on');
    try{padStick.setPointerCapture(e.pointerId);}catch(_){}move(e);});
  padStick.addEventListener('pointermove',move);
  for(const t of['pointerup','pointercancel','lostpointercapture'])padStick.addEventListener(t,end);
  for(const t of['blur','resize','pagehide','orientationchange'])addEventListener(t,()=>{padStick.classList.remove('on');padClear();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){padStick.classList.remove('on');padClear();}});
  return r;
}
const padRoot=PAD_TF?padUI():null;
function padStep(){
  if(!world)return;
  padPoll();
  if(padRoot){
    const m=player.mode==='car'?'c':'f';
    if(m!==padMode){padMode=m;padRoot.dataset.m=m;for(const[b,k]of padBtn){b.classList.remove('on');if(k)KEY[k]=false;}padBtn.clear();}
  }
  padApply();
}
{const f0=frame;frame=function(now){padStep();f0(now);};}
