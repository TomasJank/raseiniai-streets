// shopsigns checks (signs on walls, no landmark footprints, one mesh, atlas, render cost): node test_shopsigns.mjs page.html [base.html]
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get SS(){return SS},get FX(){return FX},get data(){return SHOPSIGNS_DATA},get renderer(){return renderer},get worldGroup(){return worldGroup},get GY(){return GY},
  draw(){gfxRender();},
  aim(s){tod=22;weather.kind='clear';weather.amt=weather.want=0;weather.force=1e9;for(let i=0;i<40;i++)updateEnv(.05);
    const x=s.x+s.nx*10,z=s.z+s.nz*10;camera.position.set(x,GY(x,z)+2.2,z);camera.lookAt(s.x,s.y,s.z);camera.updateMatrixWorld();perfT=0;perfTick(.016);for(let i=0;i<3;i++)gfxRender();},
  ms(n){const gl=renderer.getContext(),d=new Uint8Array(4),a=[];for(let i=0;i<n;i++){const t=performance.now();gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,d);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[n>>1];}};`;
fs.writeFileSync(dir+'_shopsigns.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.addInitScript('window.__GFX={level:0}');
await p.goto('file://'+dir+'_shopsigns.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.SS.mesh!==undefined,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(300);
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};

await check('placed',()=>{const S=__t.SS;return{ok:!!S.mesh&&S.placed.length>=10&&S.mesh.geometry.index.count===S.placed.length*6,n:S.placed.length};});
await check('oneMeshInScene',()=>{let n=0;__t.worldGroup.traverse(o=>{if(o.name==='shopsigns')n++;});return{ok:n===1,n};});
await check('onWalls',()=>{const W=__t.world;let bad=[];for(const s of __t.SS.placed){const b=s.b;let d=1e9;
  for(let i=0;i<b.pts.length;i++){const p=b.pts[i],q=b.pts[(i+1)%b.pts.length],dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((s.x-p[0])*dx+(s.z-p[1])*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(s.x-p[0]-dx*t,s.z-p[1]-dz*t));}
  if(Math.abs(d-.06)>.01||W.inBuilding(s.x+s.nx*1.5,s.z+s.nz*1.5))bad.push([s.name,d]);}return{ok:!bad.length,bad};});
await check('spacing',()=>{const P=__t.SS.placed;let m=1e9;for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)m=Math.min(m,Math.hypot(P[i].x-P[j].x,P[i].z-P[j].z));return{ok:m>=2.5,m};});
await check('sizes',()=>{const bad=__t.SS.placed.filter(s=>s.w<2||s.w>6.6||Math.abs(s.h-s.w*40/256)>1e-6);return{ok:!bad.length};});
await check('heights',()=>{const bad=__t.SS.placed.filter(s=>{const g=__t.GY(s.x,s.z)+0;return s.y-s.h/2-g<2.0||s.y+s.h/2-g>4.3;});return{ok:!bad.length,bad:bad.map(s=>s.name)};});
await check('noLandmarks',()=>{const L=new Set(['c2181','c8100','c2134','c3293','c5688','c5290','c7167','c2683','c2940','c2222']);const bad=__t.SS.placed.filter(s=>__t.FX.recs.some(r=>r.pts===s.b.pts&&L.has(r.id)));return{ok:!bad.length,bad:bad.map(s=>s.name)};});
await check('chainsNotPlacedOnLandmarks',()=>{const n=__t.SS.placed.map(s=>s.name);return{ok:!n.some(x=>/^(Lidl|IKI Raseiniai|Maxima XX|Maxima X|Baltic)/.test(x))};});
await check('atlas',()=>{const t=__t.SS.mesh.material.map.image;return{ok:t.width===2048&&t.height%40===0,w:t.width,h:t.height};});
await check('lithuanianGlyphs',()=>{const c=document.createElement('canvas').getContext('2d');c.font='bold 26px Arial,Helvetica,sans-serif';const w=[...'ąčęėįšųūž'].map(ch=>c.measureText(ch).width);const e=c.measureText('￿').width;return{ok:w.every(x=>x>5),w};});
await check('data',()=>{const d=__t.data;return{ok:d.length>=20&&d.every(s=>s.length===4&&typeof s[1]==='number'),n:d.length};});
await check('rendersAtNight',()=>{const s=__t.SS.placed.find(q=>q.name==='Bitė')||__t.SS.placed[0];__t.aim(s);const gl=__t.renderer.getContext(),w=gl.drawingBufferWidth,hh=gl.drawingBufferHeight,d=new Uint8Array(w*hh*4);gl.readPixels(0,0,w,hh,gl.RGBA,gl.UNSIGNED_BYTE,d);
  let y=0;for(let i=0;i<d.length;i+=4)if(d[i]>110&&d[i+1]>85&&d[i+2]<70&&d[i]-d[i+2]>60)y++;return{ok:y>1500,yellow:y};});
const ms=await p.evaluate(()=>{const s=__t.SS.placed[0];__t.aim(s);const A=[],B=[];for(let i=0;i<12;i++){__t.SS.mesh.visible=true;A.push(__t.ms(8));__t.SS.mesh.visible=false;B.push(__t.ms(8));}__t.SS.mesh.visible=true;const m=a=>a.sort((x,y)=>x-y)[a.length>>1],on=m(A),off=m(B);return{on,off,diff:on-off};});
console.log('renderMs',JSON.stringify(ms));
await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();fs.unlinkSync(dir+'_shopsigns.html');process.exit(fails.length?1:0);
