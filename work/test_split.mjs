// The split build (pipeline/split.py) over http: node test_split.mjs split_dir. Serves the folder with python3 -m http.server,
// loads it three times (cold, warm, server stopped) and exits 1 on a failed check.
import {createRequire} from 'module';import fs from 'fs';import {spawn} from 'child_process';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const dir=process.argv[2].replace(/\/$/,'');
let fails=0;const check=(name,ok,info)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));if(!ok)fails++;};

const h=fs.readFileSync(dir+'/index.html','utf8');
const inline=[...h.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map(m=>[(m[1].match(/type="([^"]+)"/)||[,'classic'])[1],m[2].length]).filter(s=>s[1]>2000);
check('index.html is small: code and markup only',h.length<2.5e6&&!/<script type="application\/(json|octet-stream)"/.test(h),{bytes:Buffer.byteLength(h),inline});

const o='function drawMini(){';
const api=`window.__t={get world(){return world},get MH(){return MH},get CHAR(){return CHAR},voiceInfo,
near(){return MH.on.filter(Boolean).map(e=>Math.round(Math.hypot(e.o.position.x-camera.position.x,e.o.position.z-camera.position.z)));}};`;
fs.writeFileSync(dir+'/_split.html',h.replace(o,api+o));

const port=8700+Math.floor(Math.random()*200),hits=[];
const srv=spawn('python3',['-m','http.server',String(port),'-b','127.0.0.1','-d',dir]);
srv.stderr.on('data',d=>hits.push(...String(d).split('\n').filter(l=>l.includes('"GET '))));
for(let i=0;i<50;i++){if(await fetch(`http://127.0.0.1:${port}/sw.js`).then(r=>r.ok,()=>false))break;await new Promise(r=>setTimeout(r,200));}
const url=`http://127.0.0.1:${port}/_split.html`;

const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:900,height:700}});
const errs=[],failed=[];
const open=async()=>{const p=await ctx.newPage(),sw={sw:0,net:0};
  p.on('pageerror',e=>errs.push((e.stack||e.message).slice(0,300)));
  p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300));});
  p.on('requestfailed',r=>failed.push(r.url().slice(-80)));
  p.on('response',r=>{if(r.url().includes('/assets/'))sw[r.fromServiceWorker()?'sw':'net']++;});
  const t0=Date.now();await p.goto(url);
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('placeSub').textContent!=='Kraunama…',null,{timeout:120000});
  return {p,sw,ms:Date.now()-t0};};

// cold
let {p,ms}=await open();
const early=await p.evaluate(()=>({voice:!!document.getElementById('rasVoice'),line:__t.voiceInfo('x')}));
check('the world is up before the voice pack arrives',!early.voice,{ms,...early});
await p.waitForFunction(()=>__t.MH.ready,null,{timeout:300000,polling:500}).catch(()=>{});
await p.waitForTimeout(1500);
const mh=await p.evaluate(()=>({ready:__t.MH.ready,vars:__t.MH.vars.length,near:__t.near()}));
check('townsfolk bodies stream in and stand near the camera',mh.ready&&mh.vars>30&&mh.near.some(d=>d<80),mh);
await p.waitForFunction(()=>document.getElementById('rasVoice'),null,{timeout:300000,polling:500}).catch(()=>{});
const v=await p.evaluate(()=>{const e=document.getElementById('rasVoice');if(!e)return{};const k=Object.keys(JSON.parse(e.textContent).lines);return{lines:k.length,info:__t.voiceInfo(k[0])};});
check('voiceInfo finds a line once rasVoice arrives (after it was asked too early)',!!v.info,v);
const g=await p.evaluate(()=>{const e=document.getElementById('gvpVoice');return e?Object.keys(JSON.parse(e.textContent)).length:0;});
check('gvpVoice is readable',g>0,{clips:g});
const late=await p.evaluate(()=>['rasHurt','rasAnim','rasCarSnd'].filter(id=>!document.getElementById(id)));
check('the other late JSON packs are in',!late.length,{missing:late});
const ctl=await p.evaluate(()=>!!navigator.serviceWorker.controller);
check('the service worker controls the page',ctl,{});
await p.waitForTimeout(3000);await p.close();

// warm: everything from the worker's cache
hits.length=0;let r=await open();await r.p.waitForFunction(()=>__t.MH.ready&&document.getElementById('rasVoice'),null,{timeout:120000,polling:500}).catch(()=>{});
const fromNet=hits.filter(l=>l.includes('/assets/'));
check('second load: assets come from the service worker cache',r.sw.sw>100&&!r.sw.net&&!fromNet.length,{ms:r.ms,...r.sw,serverHits:hits.length,assetHits:fromNet.slice(0,3)});
await r.p.close();

// offline: server stopped
srv.kill();await new Promise(r=>srv.once('exit',r));failed.length=0;
r=await open().catch(e=>({err:e.message.split('\n')[0]}));
check('third load works with the server stopped',!r.err,{ms:r.ms,err:r.err,failed:failed.slice(0,8)});
if(r.p)await r.p.close();

check('no page errors',!errs.length,errs.slice(0,5));
fs.unlinkSync(dir+'/_split.html');await b.close();
console.log(fails?`${fails} FAILED`:'PASS');process.exit(fails?1:0);
