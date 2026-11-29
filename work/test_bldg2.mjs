// bldg2: node test_bldg2.mjs page.html [shotsDir]   (Metal; writes _bldg2.html beside itself; exits 1 on a failed check)
// Clutter data and numbering, eight draw calls flat, off switch, perf levels, grass mask, wall shader patch, plate pixels on screen,
// lamp share by hour, no new shader program after the first render.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,shots]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
const h=fs.readFileSync(file,'utf8'),o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_bldg2.html',h.replace(o,'window.__ev=s=>eval(s);'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
let fails=0;
const open=async(init)=>{const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript('window.__GFX={level:0,auto:false};'+(init||''));
  await p.goto('file://'+dir+'_bldg2.html',{timeout:300000,waitUntil:'commit'});
  await p.waitForFunction(()=>window.__ev&&__ev('world&&world.cars.length&&!FS.hold&&gfxState.comp&&gfxState.sky'),null,{timeout:300000,polling:200});await p.waitForTimeout(1500);
  return{p,errs,ev:s=>p.evaluate(s=>__ev(s),s)};};
const {p,errs,ev}=await open();
const check=async(name,fn)=>{let r;try{r=await fn();}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(r&&r.ok?'PASS':'FAIL',name,JSON.stringify(r));if(!r||!r.ok)fails++;};
await ev(`$('#help').hidden=true;weather.kind='clear';weather.amt=0;weather.want=0;weather.force=999;1`);
const cam=(x,y,z,tx,ty,tz,td)=>ev(`(()=>{tod=${td||13};for(let i=0;i<30;i++)updateEnv(.05);camera.position.set(${x},${y},${z});sun.target.position.set(${tx},${ty},${tz});sun.position.set(${tx}+105,${ty}+85,${tz}+65);sun.target.updateMatrixWorld();
  camera.lookAt(${tx},${ty},${tz});camera.updateMatrixWorld();B2.at=null;perfT=0;perfTick(.016);for(let i=0;i<3;i++)gfxRender();})()`);

await check('data: every kind placed, numbers unique per street side, grass mask set',async()=>{
  const r=await ev(`(()=>{const n=B2.n,a=B2.addr,seen=new Map();let dup=0;for(const q of a){const k=q[0]+'|'+q[2]+'|'+q[1];if(seen.has(k))dup++;seen.set(k,1);}
    let par=0;for(const q of a)if(parseInt(q[1])%2===(q[2]?0:1))par++;
    return{n,addr:a.length,dup,par,mask:(GRASS_MASK.bldg2||[]).length,bad:(GRASS_MASK.bldg2||[]).filter(m=>m.some(v=>!isFinite(v))).length}})()`);
  return{ok:Object.keys(r.n).length===8&&r.addr>1500&&r.dup<r.addr*.02&&r.par>r.addr*.98&&r.mask>200&&!r.bad,...r};});

await check('eight meshes, each a single draw; draw calls flat whatever the count',async()=>{
  const r=await ev(`(()=>{B2.at=null;b2Tick();gfxRender();const meshes=B2.m.length,all=B2.m.map(m=>m.count);
    const c=()=>{renderer.info.autoReset=false;renderer.info.reset();gfxRender();const n=renderer.info.render.calls;renderer.info.autoReset=true;return n;};
    const on=c();B2.m.forEach(m=>m.visible=false);const off=c();B2.m.forEach(m=>m.visible=true);return{meshes,on,off,extra:on-off,all}})()`);
  return{ok:r.meshes===8&&r.extra<=16,...r};});

await check('walls patched: weathering uniforms and moss, sill streak and damp code present',async()=>{
  const r=await ev(`(()=>{let m=null;worldGroup.traverse(o=>{const a=o.geometry&&o.geometry.attributes;if(!m&&o.isMesh&&a&&a.sty&&a.tex&&o.material)m=o.material;});
    const L=THREE.ShaderLib.lambert,sh={vertexShader:L.vertexShader,fragmentShader:L.fragmentShader,uniforms:{},defines:{}};m.onBeforeCompile(sh,renderer);
    return{b2Q:sh.fragmentShader.includes('uniform float b2Q,b2Wet'),moss:sh.fragmentShader.includes('vec3(.74,.9,.6)'),sill:sh.fragmentShader.includes('sc2'),u:!!sh.uniforms.b2Q&&!!sh.uniforms.b2Wet,
      key:typeof m.customProgramCacheKey==='function'&&String(m.customProgramCacheKey()).includes('b2')}})()`);
  return{ok:r.b2Q&&r.moss&&r.sill&&r.u&&r.key,...r};});

await check('plates on screen: a plate in front of the camera paints blue',async()=>{
  const r=await ev(`(()=>{B2.at=null;const l=[...B2.grid.values()].flat().filter(r=>r[28]===0&&r[13]>0);const q=l[Math.floor(l.length/3)],L=Math.hypot(q[8],q[10]),nx=q[8]/L,nz=q[10]/L;
    return{x:q[12],y:q[13],z:q[14],nx,nz}})()`);
  await cam(r.x+r.nx*1.4,r.y,r.z+r.nz*1.4,r.x,r.y,r.z);
  const px=await ev(`(()=>{gfxRender();const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);let n=0;
    for(let i=0;i<a.length;i+=4)if(a[i+2]>a[i]+50&&a[i+2]>a[i+1]+30)n++;return n})()`);
  if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:shots+'/plate.png'});}
  return{ok:px>1500,blue:px};});

await check('lamp share: none by day, falls after midnight',async()=>{
  const r=await ev(`(()=>{const o=[];for(const h of[12,19,21,23,1,4,7]){tod=h;b2Tick();o.push([h,+B2.share.value.toFixed(2)]);}return o})()`);
  const m=Object.fromEntries(r);return{ok:m[12]===0&&m[7]===0&&m[21]>.5&&m[1]<m[21]*.5&&m[4]<m[1],r};});

await check('perf levels: weathering off at level 1, clutter hidden at level 2, both back at 0',async()=>{
  const r=await ev(`(()=>{const o={};for(const L of[0,1,2,0]){perfLevel(L);B2.at=null;b2Tick();o[L+(o[L]?'b':'')]=[B2U.b2Q.value,B2.m.some(m=>m.visible)?1:0];}return o})()`);
  return{ok:r[0][0]===1&&r[0][1]===1&&r[1][0]===0&&r[1][1]===1&&r[2][0]===0&&r[2][1]===0&&r['0b'][0]===1&&r['0b'][1]===1,r};});

await check('no new shader program after the first render: day, dusk, night, rain, levels',async()=>{
  const r=await ev(`(()=>{const n0=renderer.info.programs.length,keys=renderer.info.programs.map(q=>q.cacheKey);
    for(const [t,w] of[[13,'clear'],[19,'clear'],[23,'clear'],[13,'rain']]){weather.kind=w;weather.amt=weather.want=w==='clear'?0:1;weather.force=999;tod=t;for(let i=0;i<20;i++)updateEnv(.05);B2.at=null;perfTick(.016);gfxRender();gfxRender();}
    weather.kind='clear';weather.amt=weather.want=0;perfLevel(1);gfxRender();perfLevel(0);gfxRender();
    return{n0,n1:renderer.info.programs.length,fresh:renderer.info.programs.filter(q=>!keys.includes(q.cacheKey)).length}})()`);
  return{ok:r.fresh===0,...r};});

await check('grass mask reaches the blade map: reset, rebuilt, no error',async()=>{
  const r=await ev(`(()=>{const q=GRASS_MASK.bldg2[0];grass.cx=1e9;player.x=q[0];player.z=q[1];updateGrass(.016);updateGrass(.016);return{cx:grass.cx<1e8,n:GRASS_MASK.bldg2.length}})()`);
  return{ok:r.cx,...r};});

await check('render cost: clutter and weathering on vs off, same frame (ms)',async()=>{
  const r=await ev(`(()=>{const sync=()=>{const gl=renderer.getContext(),px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);},
    run=()=>{const a=[];for(let i=0;i<7;i++){sync();const s=performance.now();for(let k=0;k<6;k++)gfxRender();sync();a.push((performance.now()-s)/6);}return a.sort((x,y)=>x-y)[3];};
    const L=world.labels.find(q=>/Žemaičio aikštė/.test(q.text))||{x:0,z:0};camera.position.set(L.x+20,GY(L.x,L.z)+4,L.z+20);camera.lookAt(L.x,GY(L.x,L.z)+2,L.z);camera.updateMatrixWorld();B2.at=null;perfTick(.016);
    const d=Object.getOwnPropertyDescriptor(B2U.b2Q,'value'),res=[];
    for(let r=0;r<3;r++){B2.m.forEach(m=>m.visible=true);Object.defineProperty(B2U.b2Q,'value',d);run();const on=run();
      B2.m.forEach(m=>m.visible=false);Object.defineProperty(B2U.b2Q,'value',{get(){return 0},configurable:true});run();const off=run();res.push(on-off);}
    Object.defineProperty(B2U.b2Q,'value',d);B2.m.forEach(m=>m.visible=true);res.sort((a,b)=>a-b);return{extraMs:+res[1].toFixed(2),all:res.map(v=>+v.toFixed(2))}})()`);
  return{ok:r.extraMs<.8,...r};});
await p.close();

{const o=await open('window.__B2=false;');
  await check('off switch: window.__B2=false builds nothing and patches nothing',async()=>{
    const r=await o.ev(`(()=>{let m=null;worldGroup.traverse(x=>{const a=x.geometry&&x.geometry.attributes;if(!m&&x.isMesh&&a&&a.sty&&a.tex&&x.material)m=x.material;});
      const L=THREE.ShaderLib.lambert,sh={vertexShader:L.vertexShader,fragmentShader:L.fragmentShader,uniforms:{},defines:{}};m.onBeforeCompile(sh,renderer);
      return{meshes:B2.m.length,mask:!!GRASS_MASK.bldg2,patched:sh.fragmentShader.includes('b2Q')}})()`);
    return{ok:r.meshes===0&&!r.mask&&!r.patched,...r};});
  await o.p.close();}

await check('page errors',async()=>({ok:errs.length===0,errs:errs.slice(0,3)}));
await b.close();
try{fs.unlinkSync(dir+'_bldg2.html');}catch(e){}
console.log(fails?'FAILED '+fails:'PASS');process.exit(fails?1:0);
