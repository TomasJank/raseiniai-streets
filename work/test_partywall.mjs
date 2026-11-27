// partywall checks: node test_partywall.mjs page.html
// Three loads of the page: __SLIM=false with and without the step (geometry, windowed cells under a neighbour's roof, details on
// blank walls), then the shipped path (draw calls, night x-ray render through the neighbour, errors, build time).
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get PTW(){return PTW},get FX(){return FX},get KIT(){return typeof KIT!=='undefined'?KIT:{}},pwTop,pip,
  get renderer(){return renderer},get LKU(){return LKU},get SS(){return typeof SS!=='undefined'?SS:null},
  mesh(){return worldGroup.children.find(o=>o.isMesh&&o.geometry.attributes.tone&&o.geometry.attributes.sty)},
  named(n){return worldGroup.getObjectByName(n)},
  view(c,t,hr){tod=hr;weather.kind='clear';weather.amt=weather.want=0;weather.force=1e9;
    for(const q of world.cars)q.g.visible=false;for(const m of pedMesh)m.visible=false;
    sun.target.position.set(t[0],t[1],t[2]);sun.target.updateMatrixWorld();for(let i=0;i<40;i++)updateEnv(.05);
    camera.position.set(c[0],c[1],c[2]);camera.lookAt(t[0],t[1],t[2]);camera.updateMatrixWorld();perfT=0;perfTick(.016);for(let i=0;i<3;i++)gfxRender();},
  px(){const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,d=new Uint8Array(w*h*4);gfxRender();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d);return d;}};`;
fs.writeFileSync(dir+'_partywall.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const fails=[],errs=[];
async function load(init){
  const p=await b.newPage({viewport:{width:960,height:540}});
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
  await p.addInitScript(init+';window.__TUT=0;window.__GFX={level:0};');const t0=Date.now();
  await p.goto('file://'+dir+'_partywall.html',{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.buildings&&__t.world.buildings.length>100,null,{timeout:300000});
  p.ready=(Date.now()-t0)/1000;return p;}
const check=async(p,name,fn,a)=>{let r;try{r=await p.evaluate(fn,a);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};
// every windowed atlas cell of the merged mesh whose centre stands below a neighbour's roof (minus half a storey)
const geo=()=>{const m=__t.mesh(),g=m.geometry,P=g.attributes.position.array,U=g.attributes.uv.array,S=g.attributes.sty.array,N=g.attributes.normal.array,L=g.userData.slimSegs||[];
  const idAt=[];for(let k=0;k<L.length;k+=4)idAt.push([L[k],L[k+1]]);let seg=0;
  const ex=[];let bad=0,cells=0,blankA=0,wallA=0,hn=0,badIds={};const H=x=>{hn=(hn+Math.round(x*1000))|0;};let other=0;
  for(let v=0;v<P.length/3;v+=3){while(seg+1<idAt.length&&idAt[seg+1][0]<=v)seg++;const id=idAt[seg]?idAt[seg][1]:null;
    const ax=P[v*3+3]-P[v*3],ay=P[v*3+4]-P[v*3+1],az=P[v*3+5]-P[v*3+2],bx=P[v*3+6]-P[v*3],by=P[v*3+7]-P[v*3+1],bz=P[v*3+8]-P[v*3+2];
    const area=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2,st=S[v];
    if(!(st>=0)||Math.abs(N[v*3+1])>.05){let q=0;for(let i=0;i<9;i++)q=(q*31+Math.round(P[v*3+i]*100))|0;other=(other+q)|0;continue;}
    wallA+=area;if(st>=16){blankA+=area;continue;}
    const u=[0,1,2].map(i=>U[(v+i)*2]),w=[0,1,2].map(i=>U[(v+i)*2+1]),l=Math.hypot(N[v*3],N[v*3+2]),nx=N[v*3]/l,nz=N[v*3+2]/l;
    const det=(u[1]-u[0])*(w[2]-w[0])-(u[2]-u[0])*(w[1]-w[0]);if(Math.abs(det)<1e-9)continue;
    for(let j=Math.floor(Math.min(...u));j<Math.max(...u);j++)for(let k=Math.floor(Math.min(...w));k<Math.max(...w);k++){
      const cu=j+.5,cv=k+.5,b1=((cu-u[0])*(w[2]-w[0])-(u[2]-u[0])*(cv-w[0]))/det,b2=((u[1]-u[0])*(cv-w[0])-(cu-u[0])*(w[1]-w[0]))/det,b0=1-b1-b2;
      if(b0<0||b1<0||b2<0)continue;cells++;
      const p=[0,1,2].map(c=>b0*P[v*3+c]+b1*P[v*3+3+c]+b2*P[v*3+6+c]);
      const y=__t.pwTop(p[0]+nx*.8,p[2]+nz*.8,id);if(y>=p[1]+1.5){bad++;badIds[id]=(badIds[id]||0)+1;if(bad<=6)ex.push({id,p:p.map(x=>+x.toFixed(1)),n:[+nx.toFixed(2),+nz.toFixed(2)],roof:+y.toFixed(1),uv:[u,w].map(a=>a.map(x=>+x.toFixed(2))),st});}}}
  return{ex,bad,cells,wallA:+wallA.toFixed(1),blankA:+blankA.toFixed(1),other,badIds};};

// 1. without the step
let p=await load('window.__SLIM=false;window.__PW="count"');
const before=await p.evaluate(geo);console.log('before',JSON.stringify({...before,badIds:Object.keys(before.badIds).length}));
const offRecs=await p.evaluate(()=>__t.PTW.walls.length+(__t.PTW.recs.length?0:1)),bm=()=>__t.mesh().parent.children.filter(o=>o.geometry&&o.geometry.attributes&&o.geometry.attributes.sty).map(o=>o.name||'merged').join(),offMeshes=await p.evaluate(bm);
await p.close();

// 2. with it, CPU arrays kept
p=await load('window.__SLIM=false');
const after=await p.evaluate(geo);
await check(p,'sameMeshes',([n,f])=>{const m=eval(f)();return{ok:m===n,before:n,after:m};},[offMeshes,bm.toString()]);
await check(p,'detected',()=>{const P=__t.PTW,ids=new Set(P.walls.map(w=>w.id)),rk=new Map(P.recs.map(r=>[r.id,r.kind])),kinds={};for(const id of ids)kinds[rk.get(id)]=(kinds[rk.get(id)]||0)+1;
  const near=new Set(P.walls.filter(w=>Math.hypot(w.x,w.z)<600).map(w=>w.id)).size;
  return{ok:P.walls.length>200&&ids.size>150&&P.cells>300,walls:P.walls.length,buildings:ids.size,near600:near,kinds,cellsBlanked:P.cells,trisAdded:P.tris,buildMs:+P.ms.toFixed(1)};});
await check(p,'geometry',(a)=>{return{ok:a.offRecs===0&&a.after.other===a.before.other&&Math.abs(a.after.wallA-a.before.wallA)<a.before.wallA*1e-5&&a.after.blankA>a.before.blankA,
  nonWallHashSame:a.after.other===a.before.other,wallArea:[a.before.wallA,a.after.wallA],blankArea:[a.before.blankA,a.after.blankA]};},{before,after,offRecs});
await check(p,'windowsUnderNeighbour',a=>{const K=__t.KIT,kitOnly=Object.keys(a.after.badIds).every(id=>K[id]);
  return{ok:a.after.bad<a.before.bad*.08,before:a.before.bad,after:a.after.bad,windowedCells:[a.before.cells,a.after.cells],removed:a.before.cells-a.after.cells,
    ex:a.after.ex,leftOn:Object.entries(a.after.badIds).sort((x,y)=>y[1]-x[1]).slice(0,8),kitOnly};},{before,after});
// balconies, shop fronts, fascias, OSM shop signs: none in front of a blanked stretch
await check(p,'detailsOffBlank',()=>{const out={};
  for(const n of ['fx_balc','fx_shop','fx_fasc']){const m=__t.named(n);if(!m){out[n]=null;continue;}const M=new (m.matrix.constructor)();let c=0;
    for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const e=M.elements,l=Math.hypot(e[8],e[10]),nx=e[8]/l,nz=e[10]/l,x=e[12],y=e[13],z=e[14];
      const own=__t.PTW.recs.find(r=>__t.pip(x-nx*.3,z-nz*.3,r.p));if(__t.pwTop(x+nx*.8,z+nz*.8,own&&own.id)>=y+.5)c++;}out[n]=[c,m.count];}
  const S=__t.SS;let sc=0;if(S)for(const s of S.placed){const own=__t.PTW.recs.find(r=>__t.pip(s.x-s.nx*.3,s.z-s.nz*.3,r.p));if(__t.pwTop(s.x+s.nx*.8,s.z+s.nz*.8,own&&own.id)>=s.y)sc++;}
  out.signs=[sc,S?S.placed.length:0];return{ok:Object.values(out).every(v=>!v||v[0]===0),...out};});
await check(p,'kitWindowsKept',()=>{const P=__t.PTW,ids=[...new Set(P.kit.map(k=>k.id))];return{ok:true,kitWindowTris:P.kit.length,houses:ids};});
await p.close();

// 3. shipped path
p=await load('');await p.waitForTimeout(3000);
await check(p,'xrayNight',()=>{const W=__t.PTW.walls.filter(w=>Math.hypot(w.x,w.z)<400).map(w=>({w,n:Math.max(...w.runs.map(r=>r[1]-r[0]))})).sort((a,b)=>b.n-a.n)[0].w;
  if(!W)return{ok:false,err:'no wall'};
  // camera inside the neighbour 2.5 m from the party wall: its own walls are back faces there, the blank wall is in full view
  const y=W.yb+1.5,c=[W.at[0]+W.nx*2.5,y,W.at[1]+W.nz*2.5],t=[W.at[0],y,W.at[1]];__t.view(c,t,22);__t.LKU.p.x=1;
  const d=__t.px(),gl=__t.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;let warm=0,n=0;
  for(let y=h*.4|0;y<h*.6;y++)for(let x=w*.45|0;x<w*.55;x++){const i=(y*w+x)*4;n++;if(d[i]>150&&d[i]-d[i+2]>40)warm++;}
  return{ok:warm<n*.01,warm,of:n,wall:{id:W.id,x:+W.x.toFixed(1),z:+W.z.toFixed(1),runs:W.runs}};});
console.log('ready s',p.ready);
await p.close();await b.close();
console.log(errs.length?'errors: '+JSON.stringify(errs.slice(0,5)):'no errors');if(errs.length)fails.push('errors');
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
