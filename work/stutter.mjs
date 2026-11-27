// stutter probe: node stutter.mjs page.html [--json]
// ~30 s of driving and walking through night, rain, snow, a police chase, a race and taking another car after the boot screen goes;
// prints every shader program linked after that, every frame over 50 ms and the worst frame
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);const asJson=process.argv.includes('--json');
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get tod(){return tod},set tod(v){tod=v},get player(){return player},get races(){return races},get cops(){return cops},
  addHeat,nextWeather,startRace,enterExit,newCar};
{const l=ASSETS.load,seen=new Set();ASSETS.load=function(n){const r=l.apply(this,arguments);
  if(!seen.has(n)){seen.add(n);const t=performance.now();r.then(()=>window.__st&&__st.assets.push([n,t,performance.now()]),()=>{});}return r;};}`;
fs.writeFileSync(dir+'_stutter.html',h.replace(o,api+o));

const probe=()=>{
  const S=window.__st={assets:[],links:[],waits:[],frames:[],long:[],bootT:0,marks:[]};
  const src=new WeakMap(),P=WebGL2RenderingContext.prototype;
  const sig=a=>{const s=(a||[]).join('\n'),g=re=>(s.match(re)||[])[1];
    const f=['INSTANCING','SKINNING','MAP','COLOR','FOG','MORPHTARGETS'].filter(k=>s.includes('#define USE_'+k+'\n'));
    const u=/SHADER_TYPE (Raw)?ShaderMaterial/.test(s)?[...s.matchAll(/uniform \w+ (\w+)/g)].slice(-3).map(m=>m[1]):[];
    return [g(/#define SHADER_TYPE (\S+)/)||g(/#define SHADER_NAME (\S+)/)||'raw',g(/#define SHADER_NAME (\S+)/)||'',...f,...u].join(' ');};
  const ss=P.shaderSource;P.shaderSource=function(sh,s){src.set(sh,s);return ss.call(this,sh,s);};
  const at=P.attachShader;P.attachShader=function(p,sh){if(!src.has(p))src.set(p,[]);src.get(p).push(src.get(sh));return at.call(this,p,sh);};
  const lp=P.linkProgram;P.linkProgram=function(p){const t=performance.now(),r=lp.call(this,p);S.links.push({t,sig:sig(src.get(p))});return r;};
  for(const k of ['getProgramParameter','getShaderParameter','getProgramInfoLog']){const f=P[k];
    P[k]=function(...a){const t=performance.now(),r=f.apply(this,a),d=performance.now()-t;if(d>4)S.waits.push([t,d,k]);return r;};}
  let last=0,seen=false;
  const tick=t=>{if(last)S.frames.push([t,t-last]);last=t;const b=document.getElementById('boot');
    if(b)seen=true;else if(seen&&!S.bootT)S.bootT=t;requestAnimationFrame(tick);};
  requestAnimationFrame(tick);
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())S.long.push([e.startTime,e.duration]);}).observe({type:'longtask',buffered:true});}catch(e){}
};

const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(probe);
await p.goto('file://'+dir+'_stutter.html',{timeout:300000});
await p.waitForFunction(()=>window.__st&&__st.bootT&&window.__t,null,{timeout:300000});
const mark=n=>p.evaluate(n=>__st.marks.push([performance.now(),n]),n);
const at=async(s,n,fn)=>{const t=await p.evaluate(()=>(performance.now()-__st.bootT)/1000);if(s>t)await p.waitForTimeout((s-t)*1000);await mark(n);if(fn)await fn();};
await at(1.5,'drive',()=>p.keyboard.down('ArrowUp'));
await at(4,'steer',async()=>{await p.keyboard.down('ArrowLeft');await p.waitForTimeout(600);await p.keyboard.up('ArrowLeft');});
await at(6,'night',()=>p.evaluate(()=>{__t.tod=22;}));
await at(9,'rain',()=>p.evaluate(()=>__t.nextWeather(true)));
await at(12,'police',()=>p.evaluate(()=>__t.addHeat(3)));
await at(16,'race',()=>p.evaluate(()=>{if(__t.races[0])__t.startRace(__t.races[0]);}));
await at(19,'snow',()=>p.evaluate(()=>__t.nextWeather(true)));
await at(22,'walk',async()=>{await p.keyboard.up('ArrowUp');await p.waitForTimeout(400);await p.evaluate(()=>{if(__t.player.mode==='car')__t.enterExit();});await p.keyboard.down('ArrowUp');});
await at(25,'newcar',()=>p.evaluate(()=>{const P=__t.player;__t.newCar(P.x+.5,P.z+.5,P.h,0x7a7d80);__t.enterExit();}));
await at(28,'day',()=>p.evaluate(()=>{__t.tod=12;__t.nextWeather(true);}));
await at(31,'end',()=>p.keyboard.up('ArrowUp'));
const r=await p.evaluate(()=>{const S=__st,B=S.bootT,rel=t=>+((t-B)/1000).toFixed(2);
  const ev=t=>{let n='';for(const m of S.marks)if(m[0]<=t)n=m[1];return n||'boot';};
  const after=S.frames.filter(f=>f[0]>B);
  return{loaderMs:Math.round(B),programsBeforeBoot:S.links.filter(l=>l.t<=B).length,
    lateLinks:S.links.filter(l=>l.t>B).map(l=>[rel(l.t),ev(l.t),l.sig]),
    syncWaits:S.waits.filter(w=>w[0]>B).map(w=>[rel(w[0]),Math.round(w[1]),w[2]]),
    frames:after.length,over50:after.filter(f=>f[1]>50).map(f=>[rel(f[0]),Math.round(f[1]),ev(f[0])]),
    worst:after.reduce((a,f)=>f[1]>a[1]?f:a,[0,0]).map((v,i)=>i?Math.round(v):rel(v)),
    longTasksAfter:S.long.filter(l=>l[0]>B).map(l=>[rel(l[0]),Math.round(l[1])]),
    assetsAfter:S.assets.filter(a=>a[2]>B).map(a=>[a[0],rel(a[1]),rel(a[2])]),
    medianMs:+after.map(f=>f[1]).sort((a,b)=>a-b)[after.length>>1].toFixed(1)};});
if(asJson)console.log(JSON.stringify({...r,errors:errs.slice(0,5)}));
else{
  console.log('loader (nav -> #boot gone):',r.loaderMs,'ms; programs linked before:',r.programsBeforeBoot);
  console.log('programs linked after boot:',r.lateLinks.length);for(const l of r.lateLinks)console.log('  ',l[0]+'s',l[1].padEnd(7),l[2]);
  console.log('sync shader waits >4 ms after boot:',r.syncWaits.length,JSON.stringify(r.syncWaits.slice(0,20)));
  console.log('frames:',r.frames,'median',r.medianMs,'ms; over 50 ms:',r.over50.length);for(const f of r.over50)console.log('  ',f[0]+'s',f[1]+'ms',f[2]);
  console.log('worst frame:',r.worst[1],'ms at',r.worst[0]+'s');
  console.log('long tasks after boot:',r.longTasksAfter.length,JSON.stringify(r.longTasksAfter.slice(0,30)));
  console.log('assets resolved after boot [name, asked s, ready s]:',JSON.stringify(r.assetsAfter));
  if(errs.length)console.log('errors',JSON.stringify(errs.slice(0,5)));
}
await b.close();
