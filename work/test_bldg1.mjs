// bldg1 checks: node work/test_bldg1.mjs page.html
// 1. __SLIM=false: every windowed atlas cell of the merged mesh sampled (work/bldg1/tools/winsweep.page.js): none cut by a seam, a
//    wall end or a blank piece, none half hidden, sills clear of the ground on all but a few; then atlas windows, kit windows and
//    doors against the rendered ground (bldg1/tools/buried.page.js). 2. shipped path: gutters near the camera
//    and none past B1.R, level 2 hides them and turns the shader part off, frame cost on/off, windows sit back (pixels move), errors.
// 3. phone context: nothing built.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_bldg1.html',h.replace(o,'window.__x={e:s=>eval(s)};'+o));
const sweep=fs.readFileSync(dir+'bldg1/tools/winsweep.page.js','utf8');
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const fails=[],errs=[];
async function load(init,ctxo={}){
  const ctx=await b.newContext({viewport:{width:1280,height:720},...ctxo});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
  await p.addInitScript(init+';window.__TUT=0;window.__GFX={level:0,auto:false};');
  await p.goto('file://'+dir+'_bldg1.html',{timeout:300000});
  await p.waitForFunction(()=>window.__x&&__x.e('typeof world!=="undefined"&&world&&world.buildings.length>100&&(typeof FS==="undefined"||!FS.hold)'),null,{timeout:300000,polling:300});
  await p.waitForTimeout(2000);return p;}
const check=async(p,name,expr)=>{let r;try{r=await p.evaluate(e=>__x.e(e),expr);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}
  console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};

let p=await load('window.__SLIM=false');
const s=await p.evaluate(c=>__x.e('window.__WSP=[];'+c),sweep);delete s.ex;console.log('sweep',JSON.stringify(s));
const ok=s.kink===0&&s.cut===0&&s.hidden<60&&s.buried<s.cells*.004&&s.rowsOff<40&&s.cells>100000;
console.log('windowsWhole',JSON.stringify({ok,cells:s.cells,kink:s.kink,cut:s.cut,hidden:s.hidden,buried:s.buried,squeezed:s.squeezed,rowsOff:s.rowsOff}));if(!ok)fails.push('windowsWhole');
await check(p,'singleSlopeWallsLevel',`(()=>{const m=worldGroup.children.find(o=>o.isMesh&&o.geometry.attributes.tone&&o.geometry.attributes.sty),g=m.geometry,P=g.attributes.position.array,U=g.attributes.uv.array,S=g.attributes.sty.array,N=g.attributes.normal.array;
  // a styled wall triangle has v linear in y with one slope: three corners at three heights must give one dv/dy
  let three=0,bad=0;for(let v=0;v<P.length/3;v+=3){if(Math.abs(N[v*3+1])>.05||![0,1,2,3,4,5,11,12,13].includes(S[v]%16))continue;const y=[0,1,2].map(i=>P[(v+i)*3+1]);
    if(new Set(y.map(q=>Math.round(q*100))).size<3)continue;three++;const w=[0,1,2].map(i=>U[(v+i)*2+1]);
    const lo=y.indexOf(Math.min(...y)),hi=y.indexOf(Math.max(...y)),md=3-lo-hi,k=(w[hi]-w[lo])/(y[hi]-y[lo]);if(Math.abs(w[lo]+k*(y[md]-y[lo])-w[md])>.02)bad++;}
  return{ok:bad===0,threeLevelStyled:three,bad};})()`);
// windows and doors against the rendered ground (QA's height map of the ground sheets): sill, 15 cm out, under the ground by > 5 cm; kit 3 since 4679147 keeps ground-floor windows whose sill clears the ground at the wall: three have it 5-8 cm over the sill 15 cm out (c2923 twice, c2186), the owner keeps them
await p.evaluate(c=>__x.e(c),fs.readFileSync(dir+'qa/page.js','utf8'));
{const r=await p.evaluate(c=>__x.e(c),fs.readFileSync(dir+'bldg1/tools/buried.page.js','utf8'));const sum={};for(const k in r)sum[k]={items:r[k].items,buried:r[k].buried,worst:r[k].worst.slice(0,3)};
  const ok=r.windows.buried<=10&&r.kit.buried<=3&&r.doors.buried<=5;console.log('windowsAboveGround',JSON.stringify({ok,...sum}));if(!ok)fails.push('windowsAboveGround');}
await p.close();

p=await load('');
await check(p,'shaderPatched',`(()=>{const gl=renderer.getContext();let n=0;for(const pr of renderer.info.programs){const sh=gl.getAttachedShaders(pr.program);if(gl.getShaderSource(sh[1]).includes('b1Q'))n++;}return{ok:n>=1,programs:n};})()`);
await check(p,'guttersNear',`(()=>{const L=world.labels.find(q=>/Žemaičio aikštė/.test(q.text));camera.position.set(L.x+40,GY(L.x+40,L.z+30)+20,L.z+30);camera.lookAt(L.x,GY(L.x,L.z),L.z);camera.updateMatrixWorld();perfT=0;perfTick(.016);
  const [t,c]=B1.m,cp=camera.position;let far=0;const e=t.instanceMatrix.array;for(let i=0;i<t.count;i++)if(Math.hypot(e[i*16+12]-cp.x,e[i*16+14]-cp.z)>B1.R+8)far++;
  return{ok:t.count>50&&far===0&&B1.n.gutter>5000&&B1.n.pipe>5000,near:t.count,caps:c.count,far,town:B1.n};})()`);
await check(p,'level2Off',`(()=>{__GFX.level=2;perfLevel(2);perfT=0;perfTick(.016);const off={vis:B1.m.map(m=>m.visible),q:B1U.b1Q.value};__GFX.level=0;perfLevel(0);perfT=0;perfTick(.016);
  const on={vis:B1.m.map(m=>m.visible),q:B1U.b1Q.value};return{ok:!off.vis[0]&&!off.vis[1]&&off.q===0&&on.vis[0]&&on.q===1,off,on};})()`);
// frame cost: GPU time of the street view with bldg1 on and off (B1.on is read per frame), interleaved; and the inset moves pixels
await check(p,'costAndInset',`(()=>{const gl=renderer.getContext(),px=new Uint8Array(4),sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  const v=[-78.9,-535.9],t=[-117.1,-574.1];tod=13;weather.kind='clear';weather.amt=weather.want=0;weather.force=1e9;for(let i=0;i<30;i++)updateEnv(.05);
  camera.position.set(v[0],GY(v[0],v[1])+2.2,v[1]);camera.lookAt(t[0],GY(t[0],t[1])+3,t[1]);camera.updateMatrixWorld();
  const ms=()=>{B1.at=null;perfT=0;perfTick(.016);gfxRender();sync();const s=performance.now();for(let k=0;k<8;k++)gfxRender();sync();return(performance.now()-s)/8;};
  const on=[],off=[];for(let r=0;r<12;r++){B1.on=true;on.push(ms());B1.on=false;off.push(ms());}B1.on=true;
  const md=a=>a.sort((x,y)=>x-y)[a.length>>1],grab=()=>{gfxRender();const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,d=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d);return d;};
  // a house window 6 m off at an angle: pixels change when the inset is on
  const c=[-117.1,-574.1];B1.on=false;ms();const a=grab();B1.on=true;ms();const b2=grab();let ch=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b2[i])+Math.abs(a[i+1]-b2[i+1])>30)ch++;
  const r={on:+md(on).toFixed(2),off:+md(off).toFixed(2),calls:renderer.info.render.calls,changed:ch};r.added=+(r.on-r.off).toFixed(2);r.ok=r.added<.5&&ch>200;return r;})()`);
await check(p,'noErrors',`({ok:${JSON.stringify(errs)}.length===0})`);
await p.close();

p=await load('',{isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:2});
await check(p,'phoneNothing',`(()=>{const gl=renderer.getContext();let n=0;for(const pr of renderer.info.programs){const sh=gl.getAttachedShaders(pr.program);if(gl.getShaderSource(sh[1]).includes('b1Q'))n++;}return{ok:PHONE&&!B1.on&&B1.m.length===0&&n===0,phone:PHONE,meshes:B1.m.length,programs:n};})()`);
await p.close();await b.close();fs.unlinkSync(dir+'_bldg1.html');
console.log('errors',JSON.stringify(errs.slice(0,5)));
console.log(fails.length||errs.length?'FAIL '+fails.join(' '):'PASS');
