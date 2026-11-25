// fixed cameras on the vil3 houses: node shots.mjs page.html outDir prefix views.json [name ...]   (Metal GPU, headless)
// views.json: {name: {id, c:[x,y,z], t:[x,y,z], fov, tod, w, h}}; x/y are metres in the house frame (x along the street face from its left
// corner seen from the street, y back from the street face), z above the ground there (c) or above y0 (t = look-at target height above ground).
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,prefix,vfile,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const V=JSON.parse(fs.readFileSync(vfile,'utf8'));
const IDX={c2467:[2,1],c1525:[0,3]};
let h=fs.readFileSync(file,'utf8');const a='camFeel(dt);';if(h.split(a).length!==2)throw new Error('hook');
h=h.replace(a,a+'if(window.__cam){camera.position.set(...__cam[0]);camera.lookAt(...__cam[1]);if(__cam[2]&&camera.fov!==__cam[2]){camera.fov=__cam[2];camera.updateProjectionMatrix();}}');
const o='function drawMini(){';h=h.replace(o,'window.__q=s=>eval(s);'+o);
const tmp=path.resolve(out,'_shots_'+prefix+'.html');fs.writeFileSync(tmp,h);
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1024,height:768}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp,{timeout:300000});
await p.waitForFunction(()=>window.__q&&__q('world&&world.cars.length'),null,{timeout:300000,polling:500});
await p.evaluate(()=>{const L=document.getElementById('loader');if(L)L.hidden=true;for(const e of document.body.querySelectorAll('*'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.setProperty('visibility','hidden','important');});
await p.waitForTimeout(6000);
for(const [name,v] of Object.entries(V)){if(only.length&&!only.includes(name))continue;
  await p.setViewportSize({width:v.w||1024,height:v.h||768});
  await p.evaluate(({v,ix})=>__q(`(()=>{const r=FX.recs.find(q=>q.id==='${v.id}'),P=r.pts,o=P[${ix[0]}],e=P[${ix[1]}],l=Math.hypot(e[0]-o[0],e[1]-o[1]),R=[(e[0]-o[0])/l,(e[1]-o[1])/l],N=[R[1],-R[0]],
    at=(q)=>[o[0]+R[0]*q[0]+N[0]*q[1],o[1]+R[1]*q[0]+N[1]*q[1]],v=${JSON.stringify(v)},c=at(v.c),t=at(v.t),g=GY(c[0],c[1]);
    tod=v.tod||13;weather.kind='clear';weather.amt=weather.want=0;
    player.x=c[0]-N[0]*2.5;player.z=c[1]-N[1]*2.5;
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[1])<70){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[1])<50&&k!==player.car){k.x+=500;k.g.position.x+=500;}
    renderer.setSize(${v.w||1024},${v.h||768},false);camera.aspect=${v.w||1024}/${v.h||768};camera.updateProjectionMatrix();
    window.__cam=[[c[0],g+v.c[2],c[1]],[t[0],GY(t[0],t[1])+v.t[2],t[1]],v.fov||null];})()`),{v:{...v,id:v.id},ix:IDX[v.id]});
  await p.waitForTimeout(3500);
  const buf=await p.screenshot({type:'jpeg',quality:88});fs.writeFileSync(`${out}/${prefix}_${name}.jpg`,buf);console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await b.close();fs.rmSync(tmp);
