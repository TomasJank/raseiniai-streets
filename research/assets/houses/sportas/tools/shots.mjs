// fixed cameras on the sports centre (c19): node shots.mjs page.html outDir prefix c19 [view ...]
// Cameras are in the model frame of pipeline/lmsport.js: u along the north-east face from corner 0 to corner 1, v into the building, z above the ground.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,prefix,bid,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const B={
  c19:{io:0,it:1,V:{
    commons:{c:[-16,-5,1.6],t:[2,10,4.5],tod:13,fov:55},           // Commons "Raseinių kūno kultūros ir sporto centras.JPG" (Vilensija, 2013): the path north-west of the north corner
    pano195:{c:[24.3,-21.4,2.5],t:[12,8,5],tod:13,fov:62},         // Mapillary 195222292425928 (2015 panorama, Savanoriu g. east of the north-east end)
    pano158:{c:[12,-21.2,2.5],t:[10,8,5],tod:13,fov:62},           // Mapillary 1585173365004941 (2015 panorama, in front of the north-east end)
    dash:{c:[-48.2,-24.3,1.5],t:[2,6,4],tod:12,fov:30},           // Mapillary 1419419936639599 (2026-01 dashcam, driving south-east; zoomed like the crop)
    se:{c:[36.8,-21.6,2.5],t:[25,25,5],tod:13,fov:62},             // Mapillary 327617152109139 (2015 panorama): the south-east face
    nw:{c:[-14,14,1.7],t:[0,14,4],tod:13,fov:62},                  // the path and car park side (no close photo)
    sw:{c:[45,95,1.7],t:[15,60,5],tod:13,fov:55},                  // from the stadium side, the south-west block (no photo)
    door:{c:[-8,2.5,1.7],t:[0,2.5,2],tod:13,fov:60},
    aerial:{c:[60,-45,50],t:[14,35,0],tod:13},
    top:{c:[14,36,140],t:[14,36.01,0],tod:13},
    night:{c:[24.3,-21.4,2.5],t:[12,8,5],tod:23,fov:62}}}};
const b=B[bid];
let h=fs.readFileSync(file,'utf8');const a='camFeel(dt);';if(h.split(a).length!==2)throw new Error('hook');
h=h.replace(a,a+'if(window.__cam){camera.position.set(...__cam[0]);camera.lookAt(...__cam[1]);if(__cam[2]&&camera.fov!==__cam[2]){camera.fov=__cam[2];camera.updateProjectionMatrix();}}');
const o='function drawMini(){';h=h.replace(o,'window.__q=s=>eval(s);'+o);
const tmp=path.resolve(out,'_shots.html');fs.writeFileSync(tmp,h);
const br=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await br.newPage({viewport:{width:1100,height:640}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp,{timeout:0});
await p.waitForFunction(()=>window.__q&&__q('world&&world.cars.length'),null,{timeout:300000,polling:500});
await p.evaluate(()=>{const L=document.getElementById('loader');if(L)L.hidden=true;for(const e of document.body.querySelectorAll('*'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.setProperty('visibility','hidden','important');});
await p.waitForTimeout(6000);
for(const [name,v] of Object.entries(b.V)){if(only.length&&!only.includes(name))continue;
  await p.evaluate(([v,bid,io,it])=>__q(`(()=>{const r=FX.recs.find(q=>q.id==='${bid}'),P=r.pts,o=P[${io}],t=P[${it}],l=Math.hypot(t[0]-o[0],t[1]-o[1]),R=[(t[0]-o[0])/l,(t[1]-o[1])/l],N=[-R[1],R[0]],
    at=q=>[o[0]+R[0]*q[0]+N[0]*q[1],o[1]+R[1]*q[0]+N[1]*q[1]],v=${JSON.stringify(v)},c=at(v.c),t2=at(v.t),g=GY(c[0],c[1]);
    tod=v.tod;weather.kind='clear';weather.amt=weather.want=0;
    if(player.mode==='car'){player.mode='foot';}player.x=c[0]-N[0]*2.5;player.z=c[1]-N[1]*2.5;
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[1])<60){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[1])<40){k.x+=500;k.g.position.x+=500;}
    window.__cam=[[c[0],g+v.c[2],c[1]],[t2[0],GY(t2[0],t2[1])+v.t[2],t2[1]],v.fov||55];})()`),[v,bid,b.io,b.it]);
  await p.waitForTimeout(2500);
  fs.writeFileSync(`${out}/${prefix}_${name}.jpg`,await p.screenshot({type:'jpeg',quality:88}));console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await br.close();fs.rmSync(tmp);
