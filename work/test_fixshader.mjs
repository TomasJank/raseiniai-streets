// fixshader checks: Maxima's glow and sign get their own programs and emissive, no two different patched shaders share a
// program anywhere in the scene, nothing compiles on night/rain/snow/race/police after the boot screen, a quality step
// compiles before it switches, a late GLB starts a background compile.  node test_fixshader.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get LK(){return typeof LK==='undefined'?null:LK},THREE,renderer,scene,ENV,ASSETS,sun,get MXR(){return MXR},get FS(){return typeof FS==='undefined'?null:FS},
  get PERF(){return PERF},perfLevel:L=>perfLevel(L),get tod(){return tod},set tod(v){tod=v},get races(){return races},nextWeather,startRace,addHeat};`;
fs.writeFileSync(dir+'_fixshader.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1000,height:600}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
const t0=Date.now();
await p.goto('file://'+dir+'_fixshader.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&!document.getElementById('boot'),null,{timeout:300000});
const loadMs=Date.now()-t0;
await p.waitForFunction(()=>__t.MXR&&__t.MXR.loaded,null,{timeout:60000});await p.waitForTimeout(500);
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};
console.log('load',JSON.stringify({loadMs,warmMs:await p.evaluate(()=>__t.FS&&Math.round(__t.FS.ms))}));

// the text a material's onBeforeCompile makes from the stock shader, as three.js would compile it
await p.evaluate(()=>{const T=__t.THREE,ids={MeshDepthMaterial:'depth',MeshDistanceMaterial:'distance',MeshNormalMaterial:'normal',MeshBasicMaterial:'basic',
    MeshLambertMaterial:'lambert',MeshPhongMaterial:'phong',MeshToonMaterial:'toon',MeshStandardMaterial:'physical',MeshPhysicalMaterial:'physical',
    MeshMatcapMaterial:'matcap',LineBasicMaterial:'basic',PointsMaterial:'points',SpriteMaterial:'sprite'};
  window.__txt=m=>{const L=T.ShaderLib[ids[m.type]]||m,sh={vertexShader:L.vertexShader,fragmentShader:L.fragmentShader,uniforms:{},defines:{}};
    m.onBeforeCompile(sh,__t.renderer);return sh.vertexShader+'\n'+sh.fragmentShader;};
  window.__prog=m=>__t.renderer.properties.get(m).currentProgram;
  window.__maxima=()=>{const ms=new Set();__t.MXR.group.traverse(o=>{if(o.isMesh)ms.add(o.material);});
    const f=s=>[...ms].find(m=>m.onBeforeCompile!==__t.THREE.Material.prototype.onBeforeCompile&&__txt(m).includes(s));
    return{glow:f('vec3(1.,.82,.55)'),sign:f('diffuseColor.rgb*.9')};};});

await check('maximaOwnPrograms',()=>{const {glow,sign}=__maxima(),R=__t.renderer,gl=R.getContext();if(!glow||!sign)return{ok:false,glow:!!glow,sign:!!sign};
  const pg=__prog(glow),ps=__prog(sign),fs=q=>q?gl.getAttachedShaders(q.program).map(s=>gl.getShaderSource(s)).join('\n'):'';
  return{ok:!!pg&&!!ps&&pg!==ps&&fs(pg).includes('vec3(1.,.82,.55)')&&fs(ps).includes('diffuseColor.rgb*.9'),ids:[pg&&pg.id,ps&&ps.id]};});

// no lights, no fog: what a quad draws is the emissive alone (glow: the constant warm light; sign: .9 of its own texel)
await check('maximaOwnEmissive',()=>{const T=__t.THREE,R=__t.renderer,{glow,sign}=__maxima(),sc=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const q=new T.Mesh(new T.PlaneGeometry(2,2));q.position.z=-1;sc.add(q);const rt=new T.WebGLRenderTarget(1,1),px=m=>{q.material=m;R.setRenderTarget(rt);R.render(sc,cam);
    const b=new Uint8Array(4);R.readRenderTargetPixels(rt,0,0,1,1,b);R.setRenderTarget(null);return[...b.slice(0,3)];};
  const n0=__t.ENV.night.value;__t.ENV.night.value=1;const a=px(glow),s=px(sign);__t.ENV.night.value=n0;rt.dispose();
  // look2 linearises emissive and multiplies it by 2.5 (a render target stores linear values)
  const lk=__t.LK&&__t.LK.tone,want=[.75,.615,.4125].map(v=>Math.round(Math.min(1,lk?2.5*Math.pow((v+.055)/1.055,2.4):v)*255));
  return{ok:a.every((v,i)=>Math.abs(v-want[i])<=3)&&s.some((v,i)=>Math.abs(v-a[i])>8),glow:a,sign:s,want};});

await check('noSharedPrograms',()=>{const by=new Map(),noop=__t.THREE.Material.prototype.onBeforeCompile;
  __t.scene.traverse(o=>{for(const m of [].concat(o.material||[])){if(m.onBeforeCompile===noop)continue;const pg=__prog(m);if(!pg)continue;
    let t;try{t=__txt(m);}catch(e){continue;}if(!by.has(pg))by.set(pg,new Map());by.get(pg).set(t,m.type+(m.name?':'+m.name:''));}});
  const bad=[...by].filter(([,v])=>v.size>1).map(([pg,v])=>[pg.id,[...v.values()]]);
  return{ok:bad.length===0,programs:by.size,shared:bad.slice(0,8)};});

await check('noLateCompiles',async()=>{const R=__t.renderer,n0=R.info.programs.length,f=()=>new Promise(r=>setTimeout(r,700));
  __t.tod=22;await f();__t.nextWeather(true);await f();__t.nextWeather(true);await f();
  if(__t.races[0])__t.startRace(__t.races[0]);await f();__t.addHeat(3);await f();await f();
  const late=R.info.programs.slice(n0).map(q=>q.name+' '+q.cacheKey.slice(0,40));
  return{ok:late.length===0,before:n0,late};});

await check('qualityStepCompilesFirst',async()=>{const R=__t.renderer,P=__t.PERF,S=__t.sun,L0=P.level,f=()=>new Promise(r=>requestAnimationFrame(r));
  __t.perfLevel(5);const level=P.level===5,deferred=S.castShadow===true,n1=R.info.programs.length;
  for(let i=0;i<300&&S.castShadow;i++)await f();const switched=!S.castShadow,n2=R.info.programs.length;for(let i=0;i<5;i++)await f();
  const n3=R.info.programs.length;__t.perfLevel(L0);for(let i=0;i<300&&!S.castShadow;i++)await f();
  return{ok:level&&deferred&&switched&&n3===n2&&S.castShadow,level,deferred,switched,atCall:n1,atSwitch:n2,afterFrames:n3,back:P.level};});

await check('lateGlbCompiles',async()=>{const T=__t.THREE,R=__t.renderer,c0=R.compile;let n=0,ms=0;
  R.compile=function(){n++;const t=performance.now(),r=c0.apply(this,arguments);ms+=performance.now()-t;return r;};
  const m=new T.MeshLambertMaterial({color:0x123456});m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.r+=.0123;');};
  const o=new T.Mesh(new T.BoxGeometry(),m);
  const done=__t.ASSETS.bytes('asset_maxima').then(()=>{__t.scene.add(o);});await done;await new Promise(r=>setTimeout(r,400));R.compile=c0;
  const q=R.properties.get(m).currentProgram;__t.scene.remove(o);
  return{ok:n===1&&!!q&&q.isReady()&&!!(o.layers.mask&1),calls:n,compileMs:+ms.toFixed(1)};});

await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
