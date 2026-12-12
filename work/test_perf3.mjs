// perf3: node test_perf3.mjs page.html   (Metal; exits 1 on a failed check; writes _perf3.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
const h=fs.readFileSync(file,'utf8'),o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_perf3.html',h.replace(o,'window.__t={e:s=>eval(s)};'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files']});
let fails=0;const errs=[];
const say=(ok,name,r)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(r));if(!ok)fails++;};
const open=async({gfx,w=1280,ht=720,ctx:co={},init}={})=>{const ctx=await b.newContext({viewport:{width:w,height:ht},...co});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message));if(gfx)await p.addInitScript(g=>{window.__GFX=g;},gfx);if(init)await p.addInitScript(init);
  await p.goto('file://'+dir+'_perf3.html',{timeout:300000,waitUntil:'commit'});
  await p.waitForFunction(()=>window.__t&&__t.e('world&&world.cars.length')&&!document.getElementById('boot'),null,{timeout:300000});
  await p.waitForTimeout(2000);return {p,ctx,e:s=>p.evaluate(s=>__t.e(s),s)};};

// renderer strings
{const {p,ctx,e}=await open({gfx:{auto:false}});
  const r=await e(`(()=>{const n={hardwareConcurrency:8,deviceMemory:8,maxTouchPoints:0},t={...n,maxTouchPoints:5};return[
    p3Weak('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)',n),p3Weak('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)',n),
    p3Weak('Mali-G52 MC2',n),p3Weak('Adreno (TM) 540',n),p3Weak('Adreno (TM) 650',n),p3Weak('Apple GPU',t),p3Weak('Apple GPU',n),
    p3Weak('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)',n),p3Weak('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)',n),
    p3Weak('ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics)',n),p3Weak('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)',{...n,hardwareConcurrency:4}),
    p3Weak('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)',{...n,deviceMemory:4}),p3Weak('ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Pro)',n)];})()`);
  say(JSON.stringify(r)==='[1,1,1,1,0,1,0,2,0,0,1,1,0]','renderer strings and core/memory counts classify weak GPUs',r);

// level 0 is the full look; each level drops what the ladder says
  // shadows and AO switch once their programs are compiled (fixshader), so each level is read a moment later
  const lv=[];for(let L=0;L<=5;L++){await e(`perfLevel(${L})`);await p.waitForTimeout(700);
    lv.push(await e(`({L:${L},bloom:LK.bloom,inQ:IN_U.inQ.value,gq:P3.U.gq.value,leaf:T3.R[${L}],ao:GFX.ao,sh:sun.shadow.mapSize.x,cast:sun.castShadow,px:PERF.px,pr:renderer.getPixelRatio()})`));}
  await e('perfLevel(0)');await p.waitForTimeout(700);
  const [l0,l1,l2,l3,l4,l5]=lv;
  say(l0.bloom&&l0.inQ===1&&l0.gq===1&&l0.leaf===60&&l0.ao&&l0.sh===2048&&l0.cast&&l0.px===4&&l0.pr===1,'level 0: bloom, interiors, ground tiles, leaf cards to 60 m, AO, 2048 shadows',l0);
  say(!l1.bloom&&l1.inQ===0&&l1.gq===1&&l1.leaf<60&&l1.ao&&l1.cast,'level 1: no bloom or interiors, shorter leaf cards; AO and ground tiles kept',l1);
  say(!l2.ao&&l2.cast&&l2.sh===2048,'level 2: no AO, shadows kept',l2);
  say(l3.sh===1024&&l3.gq===1&&!l4.ao&&l4.px===8&&l4.gq===0&&!l5.cast&&l5.pr<=.75&&l5.leaf===0,'levels 3-5: shadow detail; draw distance and ground tiles; no sun shadows',{l3,l4,l5});

// the auto steps: GPU-bound windows lower the resolution first, CPU-bound ones the CPU tier, then the levels that cut draw calls
  // each step makes the next windows 10% faster (else it is undone), still slow until the last; AO and shadows are set
  // at once, as fixshader does once their programs are linked
  const st=await e(`(()=>{const P=PERF,win=(fps,jf)=>{P.t0=performance.now()-2100;P.f=Array(Math.round(2.1*fps)).fill(1000/fps);P3.J=Array(P.f.length).fill(jf*1000/fps);P3.js=jf*1000/fps;perfAuto();P.wait=0;const o=p3Opts(P.level);GFX.ao=o.ao;sun.castShadow=o.cast;
      return P3.sc+'/'+P.level+'/'+P3.cpu;},reset=()=>{P3.sc=1;P3.cpu=0;P3.st.length=0;P3.bad={};perfLevel(0);P.wait=0;P.slow=P.fast=0;P.up=-1e9;P.hold=0;P.chk=null;},
      down=[20,20,23,23,26,26,30,30,34,34,38,38];
    reset();const gpu=down.map(f=>win(f,.1)),up=[];for(let i=0;i<18;i++)up.push(win(60,.3));
    reset();const cpu=down.slice(0,8).map(f=>win(f,.9)),cpuUp=[];for(let i=0;i<12;i++)cpuUp.push(win(60,.8));
    reset();const cap=[win(30,.12),win(30,.12),win(30,.12)],held=P.hold>performance.now();
    reset();return{gpu,up,cpu,cpuUp,cap,held};})()`);
  const seq=a=>a.filter((x,i)=>x!==a[i-1]);
  say(JSON.stringify(seq(st.gpu))===JSON.stringify(['1/0/0','0.85/0/0','0.7/0/0','0.7/1/0','0.7/2/0','0.7/3/0','0.7/4/0']),'GPU-bound: resolution 1 -> .85 -> .7 (floor), then levels 1, 2, 3, 4',st.gpu);
  say(JSON.stringify(seq(st.up))===JSON.stringify(['0.7/4/0','0.7/3/0','0.7/2/0','0.7/1/0','0.7/0/0','0.85/0/0','1/0/0']),'fast windows climb back the same way, three windows a step',st.up);
  say(JSON.stringify(seq(st.cpu))===JSON.stringify(['1/0/0','1/2/1','1/3/1','1/4/1','1/5/1']),'CPU-bound: CPU tier with level 2 (level 1 only saves GPU time), then 3, 4, 5; resolution kept',st.cpu);
  say(seq(st.cpuUp).slice(-1)[0]==='1/0/0','CPU-bound: climbs back',st.cpuUp);
  say(JSON.stringify(st.cap)===JSON.stringify(['1/0/0','0.85/0/0','1/0/0'])&&st.held,'a step that does not help (30 Hz cap) is undone and held',st);

// pixel ceiling
  await p.setViewportSize({width:3840,height:2160});await p.waitForTimeout(600);
  const big=await e(`({w:renderer.domElement.width,h:renderer.domElement.height})`);
  say(big.w*big.h<=2560*1440*1.01&&big.w>=2500,'a 4K window draws at most 2560x1440',big);
  await ctx.close();}

// cadence: far people pose at 10-15 Hz on the CPU tier, their clocks get the whole time; near ones and the player every frame
{const {p,ctx,e}=await open({gfx:{auto:false}});
  await e(`(()=>{P3.cpu=1;const q=world.labels.find(q=>/Žemaičio aikštė/.test(q.text));if(player.mode==='car')enterExit();player.x=q.x;player.z=q.z;})()`);
  await p.waitForTimeout(3000);
  const r=await e(`new Promise(res=>{const n=new Map(),t=new Map(),a0=charAnim0,t0=performance.now();let f=0;charAnim0=function(st,dt){if(!n.has(st)&&performance.now()-t0>200)n.set(st,-1e9);n.set(st,(n.get(st)||0)+1);t.set(st,(t.get(st)||0)+dt);return a0(st,dt);};
    const cnt=()=>{f++;if(performance.now()-t0<2000)return requestAnimationFrame(cnt);charAnim0=a0;const s=(performance.now()-t0)/1000,o=[];
      for(const [st,k] of n){if(!st.o.visible||k<0)continue;o.push({d:Math.round(st.o.position.distanceTo(camera.position)),hz:+(k/s).toFixed(1),clock:+(t.get(st)/s).toFixed(2)});}res({f,fps:+(f/s).toFixed(1),o});};requestAnimationFrame(cnt);})`);
  const near=r.o.filter(x=>x.d<25),mid=r.o.filter(x=>x.d>35&&x.d<60),far=r.o.filter(x=>x.d>70);
  say(near.every(x=>x.hz>r.fps*.8)&&mid.every(x=>x.hz<17)&&far.every(x=>x.hz<12)&&mid.length+far.length>0,'near people every frame, 30-65 m at 15 Hz, beyond at 10 Hz',{fps:r.fps,near:near.length,mid:mid.map(x=>x.hz),far:far.map(x=>x.hz)});
  say(r.o.length>0&&r.o.every(x=>x.clock>.9&&x.clock<1.1),'their animation clocks still advance by the full time',r.o.map(x=>x.clock));
  // a real mixer update moves mixer.time; count those a second
  const an=await e(`new Promise(res=>{const R=AG&&AG.rigs.filter(r=>r.a);if(!R||!R.length)return res(null);const n=R.map(()=>0),t=R.map(r=>r.mx.time),t0=performance.now();
    const f=()=>{R.forEach((r,i)=>{if(r.mx.time!==t[i]){n[i]++;t[i]=r.mx.time;}});if(performance.now()-t0<1000)return requestAnimationFrame(f);
      res(R.map((r,i)=>({d:Math.round(r.holder.position.distanceTo(camera.position)),calls:n[i]})));};requestAnimationFrame(f);})`);
  say(an===null||an.every(x=>x.d<30||x.calls<=16),'animals beyond 30 m: mixer at 15 Hz or less',an);
  await ctx.close();}

// a weak GPU starts lower, and can climb back
{const {ctx,e}=await open({init:()=>{const f=WebGL2RenderingContext.prototype.getParameter;WebGL2RenderingContext.prototype.getParameter=function(k){return k===0x9246?'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)':f.call(this,k);};}});
  const r=await e(`({weak:P3.weak,level:PERF.level,ao:GFX.ao,up:p3Up()})`);
  say(r.weak===1&&r.level===2&&!r.ao&&r.up&&r.up.L===1,'Intel UHD starts at level 2 (no AO), the next step up is level 1',r);
  await ctx.close();}

// phone: 30 fps presentation, the game clock keeps real time, no level changes
{const {p,ctx,e}=await open({w:844,ht:390,ctx:{deviceScaleFactor:3,isMobile:true,hasTouch:true}});
  await p.waitForTimeout(8000);
  // game time in real seconds, frame by frame by the page's own clock: 40 s a game hour, or todSec(tod) by light phase (daypace)
  const r=await e(`new Promise(res=>{const I=[],L=new Set(),t0=performance.now(),td0=tod,sec=t=>typeof todSec==='function'?todSec(t):40;let last=0,lt=tod,g=0;
    const g0=gfxRender;gfxRender=function(){const n=performance.now();if(last)I.push(n-last);last=n;L.add(PERF.level+'/'+P3.sc);g+=(tod-lt+24)%24*sec(lt);lt=tod;return g0.apply(this,arguments);};
    setTimeout(()=>{gfxRender=g0;I.sort((a,b)=>a-b);const s=(performance.now()-t0)/1000;g+=(tod-lt+24)%24*sec(lt);
      res({phone:PHONE,med:+I[I.length>>1].toFixed(1),p95:+I[Math.floor(I.length*.95)].toFixed(1),fps:+(I.length/s).toFixed(1),levels:[...L],todRate:+(g/s).toFixed(2),td0:+td0.toFixed(3),hourSec:+sec(td0).toFixed(1),
        buf:renderer.domElement.width*renderer.domElement.height});},12000);})`);
  say(r.phone&&r.fps>27&&r.fps<31&&r.med>30&&r.med<37,'phone: presents at 30 fps',r);
  say(r.levels.length===1,'phone: no level changes while it holds 30',r.levels);
  say(r.todRate>.9&&r.todRate<1.1,'phone: game time advances at real time (the full elapsed time per frame)',{todRate:r.todRate,td0:r.td0,hourSec:r.hourSec});
  say(r.buf<=1280*720,'phone: drawing buffer at most 1280x720',r.buf);
  await ctx.close();}

say(!errs.length,'no page errors',errs.slice(0,4));
await b.close();
console.log(fails?`${fails} FAILED`:'ALL PASS');process.exit(fails?1:0);
