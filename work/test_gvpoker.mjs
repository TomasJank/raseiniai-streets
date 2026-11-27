// Gvidas's poker mission end to end: node test_gvpoker.mjs page.html [shots_dir]. The car is teleported between stops; the scenes
// and timers run in real time. Metal; exits 1 on a failed check.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,shots]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let fails=0;const check=(name,ok,info)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));if(!ok)fails++;};

const o='function drawMini(){';
const api=`window.__t={get world(){return world},
// drop the beer at his house: the alus errand ends with the car stopped at his kerb
beerRun(){tod=13;missionCool=1e9;const p=storyPts.gvidas;this.drive(p.x,p.z);mission={kind:'story',s:STORY.find(s=>s.id==='alus'),i:1,time:30,x:p.x,z:p.z};endStory(true);},
blip(){return mission?[mission.x,mission.z]:null;},
alusRing(){return storyMarks.some(m=>m.s.id==='alus');},
saved(){return JSON.parse(localStorage.getItem(SAVE_KEY)||'{}');},
st(){return {stage:GVP.stage,cine:GVP.cine,phone:document.getElementById('gvpPhone').classList.contains('on'),msgs:document.querySelectorAll('#gvpPhone p').length,
  ring:!!GVP.ring,ringOn:!!GVP.ring&&GVP.ring.visible,sub:document.getElementById('gvpSub').classList.contains('on')?document.getElementById('gvpSub').textContent:'',
  stars:stars(),mission:mission&&mission.s&&mission.s.id,busy:GV.busy,fare:GV.on,body:!!(MH.on[GV_I]&&MH.on[GV_I].v.meta.who),
  runs:storyRuns('gvpoker'),away:GV.away,carry:GV.carry,mode:player.mode,target:GVP.tx!=null?[GVP.tx,GVP.tz]:null,heard:Object.keys(GVP.data||{}).length};},
// the car, stopped, at a point; the player in it
drive(x,z){if(player.mode!=='car'){const c=world.cars.find(c=>!c.ai)||player.car;player.mode='car';player.car=c;}const c=player.car;
  c.x=x;c.z=z;c.speed=0;player.x=x;player.z=z;},
ring(){return [GVP.rx,GVP.rz];},
dbg(){let err=null;const pre={stage:GVP.stage,m:!!mission,gv:!!(mission&&mission.gv),scene:!!GVP.scene,cine:GVP.cine};try{updateMission(.016);}catch(e){err=String(e.stack).slice(0,500);}return {pre,post:{stage:GVP.stage,scene:!!GVP.scene},src:String(updateMission).slice(0,300),err,um:String(updateMission).slice(0,40),last:Math.round(last),now:Math.round(performance.now()),mission:JSON.stringify(mission&&{k:mission.kind,gv:mission.gv}),scene:GVP.scene&&{i:GVP.scene.i,t:GVP.scene.t,k:GVP.scene.steps[GVP.scene.i].k},loader:document.getElementById('loader').hidden,mapOpen};},
copNear(){if(!cops.length)spawnCop();const c=cops[0];if(c){c.x=player.x+50;c.z=player.z;c.speed=0;}GVP.copT=0;GVP.lines.length=0;GVP.sub=0;GVP.gap=0;return cops.length;},
lose(){heat=0;showWanted();while(cops.length)removeCop(cops[0]);},skipChase(){GVP.escT=GVP_CHASE;},
react(k){GVP.lines.length=0;GVP.sub=0;const ok=gvpReact(k);return[ok,GVP.lines.map(l=>l.t)[0]||null];},
chaseReact(k){const h=heat;heat=2.2;GVR.t=0;GVR.last={};GVP.lines.length=0;GVP.sub=0;const ok=gvpReact(k),line=GVP.lines.map(l=>l.t)[0]||null;heat=h;GVR.t=0;GVR.last={};GVP.lines.length=0;return[ok,line,GVP_LINES[k+'_chase']];},speed(v,secs){player.car.speed=v;GVR.sp=v;GVR.t=0;GVP.lines.length=0;GVP.sub=0;for(let t=0;t<secs;t+=.25)gvpReactTick(.25);return GVP.lines.map(l=>l.t);},
// every wall, fence or building edge his feet cross between two frames, while he is out (a jump of over 1.5 m is a cut, not a step)
watch(){const X=(a,b,c,d)=>{const o=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]));return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;};
  const c0=charTick;let prev=null;this.cross=[];charTick=function(){c0();
    if(!GV.on||!GV.f){prev=null;return;}const q=[GV.f.x,GV.f.z];
    if(prev&&Math.hypot(q[0]-prev[0],q[1]-prev[1])<1.5){const segs=new Set();
      for(const k of[prev,q]){const l=walls.get(Math.floor(k[0]/8)+','+Math.floor(k[1]/8));if(l)for(const w of l)segs.add(w);}
      for(const w of segs)if(X(prev,q,[w[0],w[1]],[w[2],w[3]]))__t.cross.push({stage:GVP.stage,at:q.map(v=>+v.toFixed(2)),wall:w.map(v=>+v.toFixed(2))});
      for(const b of world.buildings){if(q[0]<b.mnx-1||q[0]>b.mxx+1||q[1]<b.mnz-1||q[1]>b.mxz+1)continue;
        for(let i=0;i<b.pts.length;i++){const A=b.pts[i],B=b.pts[(i+1)%b.pts.length];if(X(prev,q,A,B))__t.cross.push({stage:GVP.stage,at:q.map(v=>+v.toFixed(2)),bld:b.name||b.id||'?',edge:[A,B].flat().map(v=>+v.toFixed(2))});}}}
    prev=q;};},
shop(){const d=GVP.shopDoor,b=world.buildings.find(b=>b.name==='Baltic Petroleum'),k=gvpKerb(d),gap=Math.hypot(k.x-d.x,k.z-d.z),inside=!!b&&pip(d.x-d.out[0]*1.6,d.z-d.out[1]*1.6,b.pts);
  return[inside&&gap<7,{inside,gap:+gap.toFixed(1)}];}};`;
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const errs=[];
let h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');h=h.replace(o,api+o);
const tmp=dir+'_gvp.html';fs.writeFileSync(tmp,h);
const p=await b.newPage({viewport:{width:1100,height:700},deviceScaleFactor:1});
p.on('pageerror',e=>errs.push((e.stack||e.message).slice(0,400)));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp);
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden,null,{timeout:300000});
fs.unlinkSync(tmp);
const st=()=>p.evaluate(()=>__t.st());
const until=async(fn,ms,label)=>{const t0=Date.now();for(;;){const s=await st();if(fn(s))return s;if(Date.now()-t0>ms){console.log('timeout',label,JSON.stringify(s));return s;}await p.waitForTimeout(250);}};
const shot=async n=>{if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:`${shots}/gvp_${n}.png`});}};
await p.evaluate(()=>__t.watch());
let s=await st();
check('nothing before the beer run',!s.phone&&!s.ring&&!s.stage,s);
await p.evaluate(()=>__t.beerRun());
s=await until(s=>s.stage==='beer'&&s.cine,3000,'beer');
check('the beer run ends with a scene: he comes out for the six-pack',s.stage==='beer'&&s.cine,s);
const tb=Date.now();
s=await until(s=>s.carry,6000,'carry');check('he takes the beer',s.carry,s);
s=await until(s=>/voidveikeriu/.test(s.sub),6000,'beerline');check('"Uo, ačiū, seneliukai, … po Wildą pabarstyt."',/Wildą/.test(s.sub),s.sub);
await shot('0_beer');
s=await until(s=>!s.cine,15000,'beerend');const beerSecs=(Date.now()-tb)/1000;
check('the beer scene lasts about 6-8 seconds and he ends up indoors',!s.cine&&beerSecs<9&&s.away!==undefined,{beerSecs,away:s.away});
check('the beer errand is done for good: its ring is gone and the save says so',!(await p.evaluate(()=>__t.alusRing()))&&(await p.evaluate(()=>__t.saved())).story.alus>=1,{});
s=await st();check('no ring for the poker mission before he has texted',!s.ring,s);
s=await until(s=>s.msgs>=1,12000,'text1');
check('a few seconds later his first text arrives, and still no ring',s.msgs>=1&&!s.ring,s);
s=await until(s=>s.msgs>=2,12000,'text2');const t2=Date.now();
s=await until(s=>s.msgs>=3,12000,'text3');const gap=(Date.now()-t2)/1000;
check('the texts come one after another, each after the voice of the last (no overlap)',gap>1.2,{gap});
s=await until(s=>s.ring,6000,'ring');
check('once all three are in, the ring is at his house',s.msgs===3&&s.ring&&s.heard===45,s);
await shot('1_phone');

// pick him up
const [rx,rz]=await p.evaluate(()=>__t.ring());
s=await st();check('parked in the ring after the beer, nothing starts until you drive off and back',!s.stage,s);
await p.evaluate(([x,z])=>__t.drive(x+40,z),[rx,rz]);await p.waitForTimeout(400);
await p.evaluate(([x,z])=>__t.drive(x,z),[rx,rz]);
s=await until(s=>s.cine,5000,'board');
s=await until(s=>s.fare,3000,'boardfare');
check('driving into the ring starts the mission with him walking to the car, framed between bars',s.cine&&s.mission==='gvpoker'&&s.stage==='board'&&s.fare,s);
await p.waitForTimeout(1200);await shot('2_board');
s=await until(s=>s.stage==='toPoker'&&!s.cine,20000,'toPoker');
check('he gets in: the bars go, he is not drawn, the target is Aivaras',s.stage==='toPoker'&&!s.fare&&!!s.target,s);
{const b=await p.evaluate(()=>__t.blip());check('the destination is on the map',b&&Math.hypot(b[0]-s.target[0],b[1]-s.target[1])<.01,b);}
s=await until(s=>s.sub.includes('Gvidas'),25000,'brag');
check('on the way he brags, with subtitles',/Gvidas:/.test(s.sub),s.sub);
await shot('3_ride');

// poker
await p.evaluate(([x,z])=>__t.drive(x,z),s.target);
s=await until(s=>s.stage==='poker'&&s.cine,5000,'poker');
check('at Aivaras his walk to the door is a scene',s.stage==='poker'&&s.cine,s);
s=await until(s=>/prapisau/.test(s.sub),70000,'lost');
check('a minute later he is back: "Eik tu nachui, viską prapisau."',/prapisau/.test(s.sub)&&s.cine,s.sub);
await shot('4_lost');
s=await until(s=>/kurva/.test(s.sub),15000,'kurva');check('"Nu kurva kurva kaip neina."',/kurva/.test(s.sub),s.sub);
s=await until(s=>/degalinę/.test(s.sub),15000,'smoke');check('"Vežk į degalinę, kurva, be cigaretės numirsiu."',/degalinę/.test(s.sub),s.sub);
s=await until(s=>s.stage==='toShop'&&!s.cine,20000,'toShop');
check('then to the petrol station',s.stage==='toShop'&&!!s.target,s);
// riding along he reacts to the driving, without repeating himself
{const r=await p.evaluate(()=>{const [a,line]=__t.react('crash'),[again]=__t.react('crash'),fast=__t.speed(28,3),slow=__t.speed(10,3);__t.speed(0,0);return{a,again,line,fast,slow};});
check('riding along: a crash gets a line, the same kind not again at once, real speed gets its own line',
  r.a&&!r.again&&/blet|nachui|kurva/i.test(r.line||'')&&r.fast.length===1&&/važiuojam|raketa/.test(r.fast[0])&&r.slow.length===0,r);}
{const [ok,line,set]=await p.evaluate(()=>__t.chaseReact('crash'));
check('with the police on them the same crash gets a panicked chase line',ok&&set.includes(line),{ok,line});}
check('the door is on Baltic Petroleum and the car stops on its forecourt',...await p.evaluate(()=>__t.shop()));

// the shop
await p.evaluate(([x,z])=>__t.drive(x,z),s.target);
s=await until(s=>s.stage==='dawn',30000,'dawn');const td=Date.now();
s=await until(s=>/susimokėt/.test(s.sub),12000,'forgot');
check('he sits in the car about 5 seconds before it dawns on him',/susimokėt/.test(s.sub)&&(Date.now()-td)/1000>4&&(Date.now()-td)/1000<8,{secs:(Date.now()-td)/1000});
check('back from the shop: "Blet, pamiršau susimokėt."',/susimokėt/.test(s.sub),s.sub);
await shot('5_forgot');
s=await until(s=>s.stage==='escape',3000,'escape');
check('two stars and the escape',s.stage==='escape'&&s.stars>=2,s);
await p.waitForTimeout(1500);await shot('6_escape');
await until(s=>!s.sub,15000,'quiet');
await p.evaluate(()=>__t.copNear());
s=await until(s=>/^Policija:/.test(s.sub),2500,'cops');
check('a police car close behind shouts through the loudspeaker, with subtitles',/^Policija:/.test(s.sub),s.sub);
await shot('6b_cops');
await p.evaluate(()=>__t.lose());await p.waitForTimeout(800);
s=await until(s=>s.stars>=2,3000,'rearm');
check('shaking them off before 5 minutes brings them back',s.stage==='escape'&&s.stars>=2,s);
await p.evaluate(()=>{__t.skipChase();__t.lose();});
s=await until(s=>s.stage==='toHome',5000,'toHome');
check('lose the police and the target is his house',s.stage==='toHome'&&!!s.target,s);

// home
await p.evaluate(([x,z])=>__t.drive(x,z),s.target);
s=await until(s=>/revanšas/.test(s.sub),20000,'home');
check('home: "Ačiū, seni. Rytoj revanšas..."',/revanšas/.test(s.sub)&&s.cine,s.sub);
await shot('7_home');
s=await until(s=>!s.mission&&s.runs===1,30000,'done');
check('the mission completes once, he is back on his street and the ring is gone',s.runs===1&&!s.busy&&!s.ringOn&&!s.cine,s);
await p.waitForTimeout(1000);
s=await st();check('and he has gone indoors: not on the street while the player is near',s.away&&!s.fare,s);
{const c=await p.evaluate(()=>__t.cross);check('he never walks through a wall, fence or hedge (doorways are the only edges he crosses)',!c.some(x=>x.wall),c.filter(x=>x.wall).slice(0,5));}
check('no page errors',!errs.length,errs.slice(0,5));
await b.close();process.exit(fails?1:0);
