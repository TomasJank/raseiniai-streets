// rule-built talks (step dialog): node test_dialog.mjs page.html   (exit 1 on a failed assertion)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get peds(){return peds},get pedGroups(){return pedGroups},set tod(v){tod=v},
get DLG(){return DLG},get DIALOG(){return DIALOG},get dlgMale(){return dlgMale},get voiceData(){voiceInfo('');return voiceData},talkVoiceOf:t=>{let v;const g={text:t,i:0,mem:[peds[0]],spk:0,say:0},o=voiceInfo;voiceInfo=x=>(v=o(x));try{talkVoice(g);}finally{voiceInfo=o;}return v;},dialogTalk,dlgFacts,toast:(...a)=>toast(...a),voiceInfo,resetToRoad,resetPed,startTalk,pedTarget,
steps(n,dt=.033){for(let i=0;i<n;i++){updateTraffic(dt);updatePeople(dt);}}};`;
fs.writeFileSync(dir+'_dialog.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:900,height:520}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_dialog.html');
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:180000,polling:500});await p.waitForTimeout(1500);
let fails=0;
const check=(name,ok,info)=>{console.log(ok?'ok  ':'FAIL',name,JSON.stringify(info).slice(0,600));if(!ok)fails++;};

await p.evaluate(()=>{const T=__t,L=T.world.labels.find(q=>/maxima/i.test(q.text)),c=T.player.car;c.x=L.x+40;c.z=L.z+40;c.speed=0;T.resetToRoad();T.player.car.speed=0;
  T.tod=13;T.steps(200);
  // two fresh people as adults (or a parent with a kid / companions), standing at x,z
  T.pair=(kind,ages=['adult','adult'],x=L.x+20,z=L.z+20)=>{const m=T.peds.filter(q=>q.mode!=='talk'&&!q.grp).slice(0,2);
    const G=T.world.graph,E=T.world.edges.reduce((b,e)=>{const A=G.get(e.a),B=G.get(e.b);if(!A||!B)return b;const d=Math.hypot((A.x+B.x)/2-x,(A.z+B.z)/2-z);return d<b[0]?[d,e]:b;},[1e9,null])[1];
    m.forEach((q,i)=>{T.resetPed(q);Object.assign(q,{mode:'idle',timer:1e3,e:E,t:.5,dir:1,side:1,x:x+i,z,sp:1.3,lead:null});q.look={...q.look,age:ages[i],young:false};});
    if(kind==='kid'){m[1].look.age='kid';m[1].lead=m[0];}if(kind==='comp')m[1].lead=m[0];return m;};
  T.blockOf=line=>T.DLG.blocks.filter(b=>b.l.some(l=>l===line||typeof l==='object'&&Object.values(l).includes(line)));});

// 1. people who meet: greeting first, closer last, script.bye marks where the closer starts; no gender marks left
const meet=await p.evaluate(()=>{const T=__t,r=[];for(let k=0;k<60;k++){const m=T.pair('meet'),s=T.dialogTalk(m,m[0].x,m[0].z);
  const first=T.blockOf(s[0][1]),last=T.blockOf(s[s.length-1][1]);
  r.push({greet:first.some(b=>b.k==='greet'),bye:last.some(b=>b.k==='bye'),at:s.bye>0&&s.bye<s.length,marks:s.some(([,t])=>/[{}<>|]/.test(t)),n:s.length});}
  return{greet:r.filter(x=>x.greet).length,bye:r.filter(x=>x.bye).length,at:r.filter(x=>x.at).length,marks:r.filter(x=>x.marks).length,len:[Math.min(...r.map(x=>x.n)),Math.max(...r.map(x=>x.n))]};});
check('meet: greeting, topic, closer',meet.greet===60&&meet.bye===60&&meet.at===60&&meet.marks===0,meet);

// 2. parent and kid: only kid blocks, the parent opens every block, no greeting and no goodbye
const kid=await p.evaluate(()=>{const T=__t,bad=[];for(let k=0;k<30;k++){const m=T.pair('kid'),s=T.dialogTalk(m,m[0].x,m[0].z);
  for(const [w,t] of s){const bs=T.blockOf(t);if(!bs.some(b=>b.w.includes('kid')))bad.push(t);}
  if(s[0][0]!==0||s[s.bye]&&s[s.bye][0]!==0)bad.push('A not parent');}return bad;});
check('kid: kid blocks only, parent speaks first',kid.length===0,kid.slice(0,5));

// 3. companions: no greeting, closer is a go block
const comp=await p.evaluate(()=>{const T=__t,bad=[];for(let k=0;k<30;k++){const m=T.pair('comp'),s=T.dialogTalk(m,m[0].x,m[0].z);
  if(T.blockOf(s[0][1]).some(b=>b.k==='greet'))bad.push('greet '+s[0][1]);
  if(s.bye<s.length&&!T.blockOf(s[s.bye][1]).some(b=>b.k==='go'))bad.push('closer '+s[s.bye][1]);}return bad;});
check('companions: no greeting, a go closer',comp.length===0,comp);

// 4. the same topic does not come back within 20 talks
const rep=await p.evaluate(()=>{const T=__t,seen=[];let dup=0;for(let k=0;k<20;k++){const m=T.pair('meet'),s=T.dialogTalk(m,m[0].x,m[0].z);
  const tb=T.blockOf(s[s.bye-1][1]).find(b=>b.k==='topic');if(seen.includes(tb))dup++;seen.push(tb);}return dup;});
check('no topic repeats within 20 talks',rep===0,rep);

// 5. gender: a line with marks agrees with speaker and listener
const sex=await p.evaluate(()=>{const T=__t,bad=[];let n=0;for(let k=0;k<80;k++){const m=T.pair('meet');m[0].look.male=k&1?true:false;m[1].look.male=k&2?true:false;
  const s=T.dialogTalk(m,m[0].x,m[0].z);for(const [w,t] of s){if(w>1)continue;for(const b of T.blockOf(t))for(const l of b.l)if(typeof l==='object'&&Object.values(l).includes(t)){n++;
    const key=(T.dlgMale(m[w])?'m':'f')+(T.dlgMale(m[1-w])?'m':'f');if(l[key]!==t&&!Object.entries(l).some(([k2,v])=>v===t&&l[key]===v))bad.push([key,t]);}}}return{n,bad:bad.slice(0,5)};});
check('gendered lines agree with speaker and listener',sex.bad.length===0,sex);

// 6. town memory: a stolen car makes theft gossip likely nearby, and a block's set: fact is seen by later talks
const ev=await p.evaluate(()=>{const T=__t;T.toast('Mašina paimta');const m0=T.pair('meet'),F=T.dlgFacts(m0,T.player.car.x,T.player.car.z);let hit=0;
  for(let k=0;k<20;k++){T.DLG.recent=[];const m=T.pair('meet',undefined,T.player.car.x+3,T.player.car.z+3),s=T.dialogTalk(m,m[0].x,m[0].z);
    if(s.some(([,t])=>T.blockOf(t).some(b=>b.w.some(c=>/^(ev|saw):theft$/.test(c)))))hit++;}
  const setter=T.DLG.blocks.find(b=>b.set);let flag=false;if(setter){T.DLG.flags.clear();const m=T.pair('meet');
    for(let k=0;k<400&&!flag;k++){T.dialogTalk(m,m[0].x,m[0].z);flag=T.DLG.flags.size>0;}}
  return{facts:[...F].filter(f=>/theft/.test(f)),hit,setters:T.DLG.blocks.filter(b=>b.set).length,flag};});
check('theft heard and seen, the next talk nearby is mostly about it',ev.facts.length===2&&ev.hit>=14,ev);
// every pop-up the town talks about starts with its DLG_TOAST key, as the game writes it
const popEv={'Mašina paimta':'theft','Policija sugavo':'busted','Pabėgai nuo policijos':'escaped','Važiavai per raudoną':'redlight',
  'Kažkas skambina policijai':'fight','Muštynės prie L klubo':'clubfight','Nuskendo':'sunk','Nuskendai':'sunk'};
const popWritten=Object.keys(popEv).filter(t=>new RegExp("toast\\([^;]*'"+t).test(h));
// later steps queue pop-ups behind the one showing, so wait for each to reach dialog's wrapper
const popGot=await p.evaluate(async E=>{const miss=[];for(const [t,k] of Object.entries(E)){const n=__t.DLG.ev.length;__t.toast(t,'x');
  const t0=performance.now();while(__t.DLG.ev.length===n&&performance.now()-t0<9000)await new Promise(r=>setTimeout(r,100));
  const e=__t.DLG.ev[__t.DLG.ev.length-1];if(!(e&&e.k===k&&__t.DLG.ev.length>n))miss.push(t);}return miss;},popEv);
check('pop-ups to town events',popWritten.length===8&&popGot.length===0,{written:popWritten.length,missed:popGot});
check('a set: block leaves a town fact',ev.setters>0&&ev.flag,ev);

// 7. a talk plays out to the end of its closer, and a timeout jumps to the start of the closer, not into it
const play=await p.evaluate(()=>{const T=__t,run=cut=>{const m=T.pair('meet',undefined,T.player.car.x+6,T.player.car.z+6);T.startTalk(m,m[0].x+.5,m[0].z);
  const g=T.pedGroups[T.pedGroups.length-1],said=[];let last=null;
  for(let k=0;k<6000&&T.pedGroups.includes(g);k++){T.steps(1);if(cut&&g.i===1&&g.end>.02)g.end=.01;if(g.i!==last&&g.i>=0&&g.i<g.script.length){said.push(g.text);last=g.i;}}
  const closer=g.script.slice(g.script.bye).map(x=>x[1]);return{done:!T.pedGroups.includes(g),full:closer.every((t,i)=>said[said.length-closer.length+i]===t),said:said.length,n:g.script.length,bye:g.script.bye};};
  return[run(false),run(true)];});
check('talk plays its whole closer',play[0].done&&play[0].full&&play[0].said===play[0].n,play[0]);
check('timeout skips to the closer start',play[1].done&&play[1].full&&play[1].said<play[1].n,play[1]);

// 8. every dialog line has a voice clip
const mute=await p.evaluate(()=>{const T=__t,all=new Set();for(const b of T.DIALOG)for(const l of b.l)for(const t of typeof l==='string'?[l]:Object.values(l))all.add(t);
  return{n:all.size,missing:[...all].filter(t=>!T.voiceInfo(t))};});
check('every dialog line is voiced',mute.missing.length===0,{n:mute.n,missing:mute.missing.length,first:mute.missing.slice(0,3)});
const one=await p.evaluate(()=>{const T=__t,E=T.voiceData.edge||{},ks=Object.keys(E);
  return{n:ks.length,bad:ks.filter(k=>!E[k].every(i=>T.voiceData.clips[i])).length,talk:ks.length?T.talkVoiceOf(ks[0]):null,plain:ks.length?T.voiceInfo(ks[0]):null,edge:ks.length?E[ks[0]]:null};});
check('talks play old ElevenLabs lines with the Edge clip, other callers keep ElevenLabs',one.n>0&&one.bad===0&&one.talk[0]===one.edge[0]&&one.plain[0]!==one.edge[0],one);
check('no page errors',errs.length===0,errs.slice(0,4));
await b.close();
if(fails){console.log(fails,'failed');process.exit(1);}
console.log('all passed');
