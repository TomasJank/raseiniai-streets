// ---------- dialog: talks assembled from rule blocks (DIALOG from add_dialog.py, plus the old TALKS) ----------
// greeting (people who meet) + topic + closer. Each block is picked among those whose conditions all
// hold right now, weighted towards the most specific; a topic's `then` concept steers the closer so the talk winds down from
// what was said. Fresh news outweighs everything else, so the first talks after an event are about it. Town memory: what the player did lately (DLG.ev) and facts set by earlier talks (DLG.flags).
const DLG={blocks:null,ev:[],flags:new Map(),recent:[]};
const DLG_TOAST={'Mašina paimta':'theft','Policija sugavo':'busted','Pabėgai nuo policijos':'escaped','Važiavai per raudoną':'redlight',
  'Kažkas skambina policijai':'fight','Muštynės prie L klubo':'clubfight','Nuskendo':'sunk','Nuskendai':'sunk'};
function dlgEvent(k){const P=player.mode==='car'&&player.car?player.car:player;DLG.ev.push({k,t:pedClock,x:P.x,z:P.z});if(DLG.ev.length>40)DLG.ev.shift();}
{const t0=toast,r0=runOver;
  toast=function(big,small){for(const s in DLG_TOAST)if(String(big).startsWith(s)){dlgEvent(DLG_TOAST[s]);break;}return t0(big,small);};
  runOver=function(p){const m=p.mode;r0(p);if(m!=='down'&&p.mode==='down')dlgEvent('runover');};}
{const tv0=talkVoice,vi0=voiceInfo;let edge=false;
  voiceInfo=function(t){const v=vi0(t),e=edge&&voiceData&&voiceData.edge&&voiceData.edge[t];return e?[e[0],e[1],1]:v;};
  talkVoice=function(g){edge=true;try{return tv0(g);}finally{edge=false;}};}
function dlgInit(){
  const B=DLG.blocks=DIALOG.map(b=>({...b})),old={'':[],cops:['wanted'],kid:['kid']};
  TALKS.forEach(t=>B.push({k:'topic',w:[...(old[t[0]]||[t[0]]),...(t[2]?['meet']:[])],l:t[1]}));
  TALK_BYE.forEach(l=>B.push({k:'bye',w:[],l}));TALK_GO.forEach(l=>B.push({k:'go',w:['comp'],l}));
  for(const b of B){const pos=b.w.filter(c=>c[0]!=='!');b.wt=1+2*pos.length+6*pos.filter(c=>/^(ev|saw|f|c|street):/.test(c)).length;b.news=pos.some(c=>/^(ev|saw):/.test(c));}}
const dlgMale=p=>{const L=p&&p.look||{};return L.male!=null?!!L.male:hash(peds.indexOf(p)+':v')<.5;};
const dlgAge=p=>{const L=p&&p.look||{};return L.age==='kid'?'kid':L.age==='old'?'old':L.young?'young':'adult';};
function dlgFacts(mem,cx,cz){
  const F=new Set(),T=tod,mo=new Date().getMonth(),dd=new Date().getDay(),tp=weather.temp??MONTH_T[mo],add=(c,k)=>{if(c)F.add(k);};
  add(T>=5&&T<11,'morning');add(T>=11&&T<17,'afternoon');add(T>=17&&T<22,'evening');add(T>=21.5||T<5,'night');add(T>=6&&T<20,'day');
  add(weather.kind==='rain','rain');add(weather.kind==='snow','snow');add(tp<6&&weather.kind!=='snow','cold');add(tp>=16&&weather.kind!=='rain','warm');add(weather.kind==='clear','clear');
  F.add(['winter','spring','summer','autumn'][Math.floor((mo+1)%12/3)]);add(mo===10,'nov');add(dd===0||dd===6,'weekend');
  add(mem.some(p=>p.stop)||!!(bus&&bus.at.some(a=>a.st&&a.st.x!=null&&Math.hypot(a.st.x-cx,a.st.z-cz)<25)),'stop');
  add(world.labels.some(L=>/maxima|norfa|iki|lidl|rimi/i.test(L.text||'')&&Math.hypot(L.x-cx,L.z-cz)<80),'shop');
  add(CENTRE&&Math.hypot(CENTRE[0]-cx,CENTRE[1]-cz)<130,'center');add(club&&Math.hypot(club.x-cx,club.z-cz)<70,'club');
  F.add('street:'+STREET_SLUG[world.street(cx,cz)]);
  add(stars()>0||heat>.3,'wanted');
  const comp=talkComp(mem),kid=!!talkKid(mem[1]);add(kid,'kid');add(comp&&!kid,'comp');add(!comp,'meet');
  for(const e of DLG.ev)if(pedClock-e.t<300){F.add('ev:'+e.k);if(Math.hypot(e.x-cx,e.z-cz)<80)F.add('saw:'+e.k);}
  for(const [k,t] of DLG.flags)if(t>pedClock)F.add('f:'+k);
  return F;}
function dlgHas(c,F,A,B){
  if(c[0]==='!')return!dlgHas(c.slice(1),F,A,B);
  if(c[1]!=='=')return F.has(c);
  const p=c[0]==='A'?A:B,v=c.slice(2),a=dlgAge(p);
  return v==='m'?dlgMale(p):v==='f'?!dlgMale(p):v===a||v==='adult'&&a==='young';}
function dlgPick(L){let s=0;for(const b of L)s+=b.wt;let r=Math.random()*s;for(const b of L)if((r-=b.wt)<0)return b;return L[L.length-1];}
function dialogTalk(mem,cx,cz){
  if(!DLG.blocks)dlgInit();
  const F=dlgFacts(mem,cx,cz),kid=F.has('kid'),out=[];let last=1;
  const next=()=>kid?0:1-last;
  const find=(k,a)=>{const A=mem[a],B=mem[1-a],ok=b=>b.k===k&&(!kid||k==='bye'||b.w.includes('kid'))&&b.w.every(c=>dlgHas(c,F,A,B));
    let L=DLG.blocks.filter(b=>ok(b)&&!DLG.recent.includes(b));if(!L.length)L=DLG.blocks.filter(ok);
    const N=L.filter(b=>b.news);if(N.length&&Math.random()<.8)L=N;return L.length?dlgPick(L):null;};
  const add=(b,a,filler)=>{
    b.l.forEach((l,i)=>{const s=i&1?1-a:a,t=typeof l==='string'?l:l[(dlgMale(mem[s])?'m':'f')+(dlgMale(mem[1-s])?'m':'f')];out.push([s,t]);last=s;
      if(filler&&mem.length>2&&i&1&&!t.endsWith('?')&&Math.random()<.35)out.push([2+Math.floor(Math.random()*(mem.length-2)),pick(TALK_HM.filter(f=>!out.some(o=>o[1]===f)))]);});
    DLG.recent=[b,...DLG.recent].slice(0,60);if(b.set)DLG.flags.set(b.set[0],pedClock+b.set[1]);};
  if(F.has('meet')){const g=find('greet',0);if(g)add(g,0,false);}
  const t=find('topic',next());if(t)add(t,next(),true);
  if(t&&t.then)F.add('c:'+t.then);
  out.bye=out.length;
  const c=find(F.has('meet')?'bye':'go',next());if(c)add(c,next(),false);
  return out;}
