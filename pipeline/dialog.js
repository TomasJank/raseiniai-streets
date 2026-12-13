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
  const B=DLG.blocks=DIALOG.map(b=>({...b})),old={'':[],cops:['wanted'],kid:['kid']},O=new Map(DIALOG_OLD.map(o=>[o.key,o]));
  const add=(k,w,l)=>B.push({k,w,...O.get(l[0]),l});
  TALKS.forEach(t=>add('topic',[...(old[t[0]]||[t[0]]),...(t[2]?['meet']:[])],t[1]));
  TALK_BYE.forEach(l=>add('bye',[],l));TALK_GO.forEach(l=>add('go',['comp'],l));
  // specificity counts kinds of fact, not conditions; sex, 'adult', meet/comp, negations and the long windows that only keep
  // a block true (day, workday, school, more than 6 hours or 2 months) add nothing
  const has=(b,r)=>b.w.some(c=>r.test(c)),span=(c,n,f)=>{const m=c.split(/[:-]/);return(f(m[2])-f(m[1])+n)%n;};
  const short=b=>b.w.some(c=>/^h:/.test(c)&&span(c,24,Number)<=6),brief=b=>b.w.some(c=>/^date:/.test(c)&&span(c,372,v=>Math.floor(v/100)*31+v%100)<=62);
  for(const b of B){b.wt=1+6*b.w.filter(c=>/^(ev|saw|f|c|street):/.test(c)).length+2*has(b,/^(shop|stop|center|club)$/)+2*has(b,/^[AB]=(young|old)$/)
      +(has(b,/^(morning|afternoon|evening|night|lunch|weekend|mon|tue|wed|thu|fri|sat|sun)$/)||short(b))+has(b,/^(rain|snow|cold|warm|clear|frost)$/)
      +(has(b,/^(spring|summer|autumn|winter|easter|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/)||brief(b));
    b.news=has(b,/^(ev|saw):/);}}
const dlgMale=p=>{const L=p&&p.look||{};return L.male!=null?!!L.male:hash(peds.indexOf(p)+':v')<.5;};
const dlgAge=p=>{const L=p&&p.look||{};return L.age==='kid'?'kid':L.age==='old'?'old':L.young?'young':'adult';};
const dlgEaster=y=>{const a=y%19,b=Math.floor(y/100),c=y%100,h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,
  l=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7,f=h+l-7*Math.floor((a+11*h+22*l)/451)+114;return new Date(y,Math.floor(f/31)-1,f%31+1);};
function dlgFacts(mem,cx,cz){
  const F=new Set(),T=tod,D=new Date(),y=D.getFullYear(),mo=D.getMonth(),dd=D.getDay(),md=(mo+1)*100+D.getDate(),tp=weather.temp??MONTH_T[mo],add=(c,k)=>{if(c)F.add(k);};
  const snow=weather.kind==='snow',season=['winter','spring','summer','autumn'][Math.floor((mo+1)%12/3)],toEaster=Math.round((dlgEaster(y)-new Date(y,mo,D.getDate()))/864e5);
  const workday=dd>0&&dd<6&&toEaster!==-1&&![101,216,311,501,624,706,815,1101,1102,1224,1225,1226].includes(md);
  F.T=T;F.md=md;
  add(T>=5&&T<11,'morning');add(T>=11&&T<17,'afternoon');add(T>=17&&T<22,'evening');add(T>=21.5||T<5,'night');add(T>=6&&T<20,'day');
  add(weather.kind==='rain','rain');add(snow,'snow');add(tp<6&&!snow,'cold');add(tp>=16&&weather.kind==='clear','warm');add(weather.kind==='clear','clear');add(tp<-5,'frost');
  // the Y key brings snow in any month: snow on screen outweighs the calendar's summer
  add(!(snow&&season==='summer'),season);add(mo===10,'nov');add(dd===0||dd===6,'weekend');
  F.add(['sun','mon','tue','wed','thu','fri','sat'][dd]);F.add(['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'][mo]);
  add(workday,'workday');add(workday&&T>=11.5&&T<14,'lunch');add(workday&&(md>=901&&md<1223||md>106&&md<=620),'school');add(toEaster>=0&&toEaster<=7,'easter');
  add(mem.some(p=>p.stop)||!!(bus&&bus.at.some(a=>a.st&&a.st.x!=null&&Math.hypot(a.st.x-cx,a.st.z-cz)<25)),'stop');
  add(world.labels.some(L=>/maxima|norfa|iki|lidl|rimi/i.test(L.text||'')&&Math.hypot(L.x-cx,L.z-cz)<80),'shop');
  add(CENTRE&&Math.hypot(CENTRE[0]-cx,CENTRE[1]-cz)<130,'center');add(club&&Math.hypot(club.x-cx,club.z-cz)<70,'club');
  F.add('street:'+STREET_SLUG[world.street(cx,cz)]);
  add(stars()>0||heat>.3,'wanted');
  const comp=talkComp(mem),kid=!!talkKid(mem[1]);add(kid,'kid');add(comp&&!kid,'comp');add(!comp,'meet');
  for(const e of DLG.ev)if(pedClock-e.t<300){F.add('ev:'+e.k);if(Math.hypot(e.x-cx,e.z-cz)<80){F.add('saw:'+e.k);F.add('seen');}}
  for(const [k,t] of DLG.flags)if(t>pedClock)F.add('f:'+k);
  return F;}
function dlgHas(c,F,A,B){
  if(c[0]==='!')return!dlgHas(c.slice(1),F,A,B);
  const w=/^(h|date):([\d.]+)-([\d.]+)$/.exec(c);
  if(w){const v=w[1]==='h'?F.T:F.md,a=+w[2],b=+w[3]+(w[1]==='h'?0:.5);return a<b?v>=a&&v<b:v>=a||v<b;}
  if(c[1]!=='=')return F.has(c);
  const p=c[0]==='A'?A:B,v=c.slice(2);
  return v==='m'?dlgMale(p):v==='f'?!dlgMale(p):v===dlgAge(p);}
// blocks sharing an about-word share one block's weight
function dlgPick(L){const n={};for(const b of L)if(b.about)n[b.about]=(n[b.about]||0)+1;
  const w=b=>b.wt/(b.about?n[b.about]:1);let s=0;for(const b of L)s+=w(b);let r=Math.random()*s;for(const b of L)if((r-=w(b))<0)return b;return L[L.length-1];}
function dialogTalk(mem,cx,cz){
  if(!DLG.blocks)dlgInit();
  const F=dlgFacts(mem,cx,cz),kid=F.has('kid'),out=[],about=new Set();let last=1,job=null;
  const next=()=>kid?0:1-last;
  const unsaid=b=>!(b.about&&about.has(b.about))&&!b.l.some(l=>(typeof l==='string'?[l]:Object.values(l)).some(t=>out.some(o=>o[1]===t)));
  const tuOk=(b,A,B)=>!b.tu||![...b.tu].some(r=>dlgAge(r==='A'?A:B)==='young'&&dlgAge(r==='A'?B:A)==='old');
  // job: the errand a greeting or topic gave someone; the closer's A is that person (by: own) or the other (by: other)
  const who=b=>job&&job[1]>=0&&b.by==='own'?job[1]:job&&job[1]>=0&&b.by==='other'?1-job[1]:next();
  const find=(k,aOf)=>{const ok=b=>{if(b.k!==k||kid&&k!=='bye'&&!b.w.includes('kid')||!unsaid(b))return false;const a=aOf(b),A=mem[a],B=mem[1-a];
      return b.w.every(c=>dlgHas(c,F,A,B))&&tuOk(b,A,B)&&!(k==='topic'&&job&&b.then&&b.then[0]!==job[0]);};
    let L=DLG.blocks.filter(b=>ok(b)&&!DLG.recent.includes(b));if(!L.length)L=DLG.blocks.filter(ok);
    // speakers keep alternating: a closer whose errand would make the last speaker go on is left out when another fits
    if(k==='bye'||k==='go'){const M=L.filter(b=>aOf(b)===next());if(M.length)L=M;}
    const N=L.filter(b=>b.news);if(N.length&&Math.random()<.8)L=N;return L.length?dlgPick(L):null;};
  const add=(b,a,filler)=>{
    b.l.forEach((l,i)=>{const s=i&1?1-a:a,t=typeof l==='string'?l:l[(dlgMale(mem[s])?'m':'f')+(dlgMale(mem[1-s])?'m':'f')];out.push([s,t]);last=s;
      if(filler&&mem.length>2&&i&1&&!t.endsWith('?')&&Math.random()<.35)out.push([2+Math.floor(Math.random()*(mem.length-2)),pick(TALK_HM.filter(f=>!out.some(o=>o[1]===f)))]);});
    if(b.about)about.add(b.about);if(b.then)job=[b.then[0],b.then[1]==='A'?a:b.then[1]==='B'?1-a:-1,b.then[2]==='plan'];
    DLG.recent=[b,...DLG.recent].slice(0,60);if(b.set)DLG.flags.set(b.set[0],pedClock+b.set[1]);};
  if(F.has('meet')){const g=find('greet',()=>0);if(g)add(g,0,false);}
  const t=find('topic',next);if(t)add(t,next(),true);
  if(job){F.add('c:'+job[0]);if(job[2])F.add('plan');}
  out.bye=out.length;
  const c=find(F.has('meet')?'bye':'go',who);if(c)add(c,who(c),false);
  return out;}
