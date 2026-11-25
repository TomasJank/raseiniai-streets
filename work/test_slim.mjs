// slim: node test_slim.mjs base.html slim.html [outdir] [base2.html]   (Metal; exits 1 on a failed check; writes _slim_N.html beside itself)
// Opens each page in turn and reads: load time; JS heap and ArrayBuffer memory after GC (CDP); WebGL buffer and texture bytes
// (webgl-memory, wrapped around the context before the game makes it); building geometry kept in JS; draw calls and triangles
// per pass, whole frame and with every building mesh hidden, at seven views; and one still frame per view (loop paused, traffic
// people hidden, clear noon unless the view says night). Frames of each later page are compared with the first page's.
// With base2.html (the base page again) the run also prints the noise floor, base against itself.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [baseF,slimF,outArg,base2F]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,out=outArg||dir+'shots_slim';fs.mkdirSync(out,{recursive:true});
const WM=fs.readFileSync('/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/research/prototypes/slim/tools/webgl-memory.js','utf8');
const api=`window.__s={ev(s){return eval(s)}};`;
const args=['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files'];
// view: [name, place ('start'|label regex|building id), camera (null = the game's own), tod]
const VIEWS=[['start','start',null,13],['square','Žemaičio aikštė',null,13],['park','Raseinių parkas',null,13],
  ['aerial','start',{up:140,back:260},13],['twotone','c3823',{d:26,h:4},13],['house5a','c1583',{h5a:1},13],['night','start',null,22]];
const isB=`o=>{const g=o.geometry;let q=o,n=o.name;while(q.parent&&q.parent!==worldGroup&&q.parent!==scene){q=q.parent;if(q.name)n=q.name;}
  return !!(g&&g.attributes&&g.attributes.sty)||/^(fx|def)_/.test(o.name)||o.name==="kit"||/house5a|maxima|lmchurch|lmmaxx|lmx_|policija|lmshops|lmstation|lmvil|savivald|kultur|pastas|sport|zemaitis|cerkv|lidl|iki/i.test(n+' '+o.name);}`;
async function run(file,tag){
  const page=dir+'_slim_'+tag+'.html';let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';if(h.split(o).length!==2)throw new Error('hook');
  fs.writeFileSync(page,h.replace(o,api+o));
  const b=await chromium.launch({args});const ctx=await b.newContext({viewport:{width:1280,height:720}});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(WM);await p.addInitScript(()=>{window.__GFX={auto:false};
    // Math.random seeded per calling function and column (lines move when a step adds code): grass, props, weather and the AO
    // noise come out the same on every page, however many frames ran before them and whatever objects a step adds
    const S=new Map();Math.random=()=>{const k=(new Error().stack.split('\n')[2]||'').replace(/[(]?file:.*:\d+:/,':');let s=S.get(k);
      if(s===undefined){s=2166136261;for(let i=0;i<k.length;i++)s=Math.imul(s^k.charCodeAt(i),16777619);s|=1;}
      s^=s<<13;s^=s>>>17;s^=s<<5;S.set(k,s);return(s>>>0)/4294967296;};});
  const t0=Date.now();await p.goto('file://'+page,{timeout:300000,waitUntil:'commit'});
  await p.waitForFunction(()=>window.__s&&__s.ev('world&&world.cars.length')&&document.getElementById('loader').hidden,null,{timeout:300000,polling:100});
  const loadMs=Date.now()-t0;await p.waitForTimeout(12000);
  const cdp=await ctx.newCDPSession(p);
  const R={tag,loadMs,errs,views:{}};
  for(const[name,pl,cam,tod]of VIEWS){
    await p.evaluate(([pl,tod])=>__s.ev(`(()=>{const W=world,pl=${JSON.stringify(pl)};let q;
      if(pl==='start')q=window.__start||(window.__start=[player.x,player.z,player.h]);
      else if(/^c\\d+$/.test(pl)){const r=FX.recs.find(r=>r.id===pl);let x=0,z=0;for(const p of r.pts){x+=p[0];z+=p[1];}q=[x/r.pts.length,z/r.pts.length,null];}
      else{const l=W.labels.find(l=>l.text.includes(pl));q=[l.x,l.z,null];}
      tod=13;weather.kind='clear';weather.amt=weather.want=0;weather.force=1e9;for(let i=0;i<40;i++)updateEnv(.05);player.x=q[0];player.z=q[1];resetToRoad();const c=player.car;if(q[2]!=null){c.h=c.trav=player.h=q[2];syncCar(c);}
      if(${tod}!==13){tod=${tod};for(let i=0;i<40;i++)updateEnv(.05);}})()`),[pl,tod]);
    await p.waitForTimeout(2500);
    const r=await p.evaluate(([pl,cam,isB])=>__s.ev(`new Promise(res=>{const S=scene,Rr=renderer,raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
      setTimeout(()=>{const cam=${JSON.stringify(cam)},pl=${JSON.stringify(pl)},isB=${isB};
        const hid=[];for(const c of world.cars)if(c.g.visible){c.g.visible=false;hid.push(c.g);}if(bus&&bus.mesh&&bus.mesh.visible){bus.mesh.visible=false;hid.push(bus.mesh);}ENV.t.value=100;
        S.traverse(o=>{if(o.visible&&(o.isSkinnedMesh||(o.isInstancedMesh&&o.frustumCulled===false&&!o.userData.keep&&o.name!=="def_quads"))){o.visible=false;hid.push(o);}});
        if(cam&&cam.back){const h=player.h||0;camera.position.set(player.x-Math.sin(h)*cam.back,GY(player.x,player.z)+cam.up,player.z-Math.cos(h)*cam.back);camera.lookAt(player.x,GY(player.x,player.z),player.z);}
        else if(cam&&cam.h5a){const F=H5A.F,A=F.at(5,-20),B=F.at(5,4);camera.position.set(A[0],GY(A[0],A[1])+1.7,A[1]);camera.lookAt(B[0],F.y0+3,B[1]);}
        else if(cam){const r=FX.recs.find(r=>r.id===pl),P=r.pts;let best=null;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!best||L>best.L)best={a,b,L};}
          let cx=0,cz=0;for(const p of P){cx+=p[0];cz+=p[1];}cx/=P.length;cz/=P.length;const{a,b,L}=best,ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
          let nx=-uz,nz=ux;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}const gy=GY(mx,mz),D=Math.max(cam.d,L*.8);
          camera.position.set(mx+nx*D,GY(mx+nx*D,mz+nz*D)+cam.h,mz+nz*D);camera.lookAt(mx,gy+3,mz);}
        camera.updateMatrixWorld();
        const count=()=>{if(typeof PERF!=='undefined'){perfT=0;perfTick(.016);}gfxRender();const acc={shadow:[0,0],ao:[0,0],beauty:[0,0]};Rr.info.autoReset=false;Rr.info.reset();
          const sr=Rr.shadowMap.render;Rr.shadowMap.render=function(...a){const c=Rr.info.render.calls,t=Rr.info.render.triangles;sr.apply(this,a);acc.shadow[0]+=Rr.info.render.calls-c;acc.shadow[1]+=Rr.info.render.triangles-t;};
          const rr=Rr.render;Rr.render=function(sc,cm){const c=Rr.info.render.calls,t=Rr.info.render.triangles,s0=acc.shadow.slice();rr.call(this,sc,cm);
            if(sc===S){const k=sc.overrideMaterial?'ao':'beauty';acc[k][0]+=Rr.info.render.calls-c-(acc.shadow[0]-s0[0]);acc[k][1]+=Rr.info.render.triangles-t-(acc.shadow[1]-s0[1]);}};
          gfxRender();Rr.shadowMap.render=sr;Rr.render=rr;Rr.info.autoReset=true;
          return{calls:acc.shadow[0]+acc.ao[0]+acc.beauty[0],Mtris:+((acc.shadow[1]+acc.ao[1]+acc.beauty[1])/1e6).toFixed(3),pass:acc};};
        const all=count();const url=Rr.domElement.toDataURL('image/png');
        const hb=[];S.traverse(o=>{if((o.isMesh||o.isInstancedMesh)&&o.visible&&isB(o)){o.visible=false;hb.push(o);}});const nob=count();for(const o of hb)o.visible=true;
        for(const o of hid)o.visible=true;window.requestAnimationFrame=raf;raf(frame);
        res({all,bld:{calls:all.calls-nob.calls,Mtris:+(all.Mtris-nob.Mtris).toFixed(3)},url});},50);})`),[pl,cam,isB]);
    fs.writeFileSync(`${out}/${name}_${tag}.png`,Buffer.from(r.url.split(',')[1],'base64'));delete r.url;R.views[name]=r;}
  await cdp.send('HeapProfiler.collectGarbage');await p.waitForTimeout(500);await cdp.send('HeapProfiler.collectGarbage');
  const hu=await cdp.send('Runtime.getHeapUsage');
  R.mem=await p.evaluate(isB=>__s.ev(`(()=>{const isB=${isB},o={};const gl=renderer.getContext(),x=gl.getExtension('GMAN_webgl_memory');
    if(x){const i=x.getMemoryInfo();o.gpuMB={buffer:+(i.memory.buffer/2**20).toFixed(1),texture:+(i.memory.texture/2**20).toFixed(1),total:+(i.memory.total/2**20).toFixed(1)};}
    o.info=renderer.info.memory;let geo=0,cpu=0,meshes=0;const seen=new Set();
    scene.traverse(m=>{if(!(m.isMesh&&m.geometry&&m.geometry.attributes.sty))return;meshes++;const g=m.geometry;
      for(const a of[...Object.values(g.attributes),g.index].filter(Boolean)){const b=a.data||a;if(seen.has(b))continue;seen.add(b);
        if(b.array)cpu+=b.array.byteLength;}});
    o.bldMeshes=meshes;o.bldCpuMB=+(cpu/2**20).toFixed(1);o.slim=typeof SLIM!=='undefined'&&SLIM.stats?{...SLIM.stats,MB:+(SLIM.stats.bytes/2**20).toFixed(1),wasMB:+(SLIM.stats.was/2**20).toFixed(1)}:null;
    const tex=new Map();scene.traverse(m=>{if(!m.isMesh)return;let q=m,n=m.name;while(q.parent&&q.parent!==worldGroup&&q.parent!==scene){q=q.parent;if(q.name)n=q.name;}
      if(!isB(m)||m.geometry.attributes.sty)return;for(const mt of[].concat(m.material))if(mt&&mt.map&&mt.map.image){const s=mt.map.source||mt.map;const im=mt.map.image;tex.set(s,[n,im.width,im.height,!!mt.map.isCompressedTexture]);}});
    o.modelTex=[...tex.values()];o.modelTexMB=+([...tex.values()].reduce((s,t)=>s+t[1]*t[2]*(t[3]?1:4)*4/3,0)/2**20).toFixed(1);return o;})()`),isB);
  R.mem.heapMB=+(hu.usedSize/2**20).toFixed(1);R.mem.arrayBuffersMB=+(hu.backingStorageSize/2**20).toFixed(1);
  await b.close();fs.rmSync(page);return R;}
async function diff(a,c){
  const b=await chromium.launch();const p=await b.newPage();const res={};
  for(const[name]of VIEWS){const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
    res[name]=await p.evaluate(async([x,y])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s;});const[A,B]=await Promise.all([ld(x),ld(y)]);
      const g=i=>{const cv=new OffscreenCanvas(i.width,i.height),k=cv.getContext('2d');k.drawImage(i,0,0);return k.getImageData(0,0,i.width,i.height).data;};
      const d1=g(A),d2=g(B);let s=0,big=0,any=0;for(let i=0;i<d1.length;i+=4){const e=Math.max(Math.abs(d1[i]-d2[i]),Math.abs(d1[i+1]-d2[i+1]),Math.abs(d1[i+2]-d2[i+2]));s+=e;if(e>24)big++;if(e>2)any++;}
      const n=d1.length/4;return{mean:+(s/n).toFixed(3),over2Pct:+(any/n*100).toFixed(2),over24Pct:+(big/n*100).toFixed(3)};},[u(`${out}/${name}_${a}.png`),u(`${out}/${name}_${c}.png`)]);}
  await b.close();return res;}
const runs=[await run(baseF,'base'),await run(slimF,'slim')];if(base2F)runs.push(await run(base2F,'base2'));
const D=await diff('base','slim'),N=base2F?await diff('base','base2'):null;
for(const r of runs)console.log(JSON.stringify(r));
console.log('diff base/slim',JSON.stringify(D));if(N)console.log('noise base/base2',JSON.stringify(N));
let fails=0;const say=(ok,name,info)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));if(!ok)fails++;};
const[B,S]=runs;
say(!S.errs.length,'slim page: no errors',S.errs.slice(0,3));
say(S.mem.slim&&S.mem.slim.tiles>1&&S.mem.slim.bytes<S.mem.slim.was*.5,'building mesh: split into tiles, under half the bytes',S.mem.slim);
say(S.mem.heapMB+S.mem.arrayBuffersMB<B.mem.heapMB+B.mem.arrayBuffersMB-30,'JS heap + ArrayBuffers: at least 30 MB lower',{base:[B.mem.heapMB,B.mem.arrayBuffersMB],slim:[S.mem.heapMB,S.mem.arrayBuffersMB]});
say(S.mem.gpuMB.buffer<B.mem.gpuMB.buffer-15,'WebGL buffers: at least 15 MB lower',{base:B.mem.gpuMB,slim:S.mem.gpuMB});
for(const[name]of VIEWS){const b=B.views[name],s=S.views[name];
  say(s.bld.Mtris<=b.bld.Mtris&&s.bld.calls<=b.bld.calls+3,`${name}: building triangles not up, at most 3 more building draw calls (one a pass for the two-tone batch)`,{base:[b.all.calls,b.all.Mtris,b.bld],slim:[s.all.calls,s.all.Mtris,s.bld]});
  const d=D[name],n=N&&N[name];
  say(d.over24Pct<=(n?n.over24Pct:0)+1&&d.mean<=(n?n.mean:0)+1,`${name}: frame as before (mean and % of pixels off by more than 24 levels within 1 of the noise floor; the rest is the speckle on close window edges)`,{diff:d,noise:n});}
process.exit(fails?1:0);
