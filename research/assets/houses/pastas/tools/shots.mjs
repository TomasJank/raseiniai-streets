// fixed cameras on the post office (c2683): node shots.mjs page.html outDir prefix c2683 [view ...]
// Cameras are in the model frame used by pipeline/lmcivic.js: x along the footprint edge io->it, y into the building, z above the ground.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,prefix,bid,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const B={
  c2683:{io:1,it:0,V:{
    photo:{c:[18,-30,1.6],t:[20,0,5.5],tod:15,fov:58},             // Commons "2022, Smetonos ąžuolas" (Vilensija): from the park edge (the oak itself is about 44 m out; game trees hide the front from there)
    pano3:{c:[39.5,-21,2.4],t:[22,2,5],tod:15,fov:62},             // Mapillary 2873320206215250 (2015 panorama): the road south-west of the entrance
    sw:{c:[62,-21.7,1.4],t:[30,0,6],tod:15,fov:45},               // Mapillary 1308208114440138 (2025): driving north-east, the building on the right
    ne:{c:[-2.6,-17.5,2.4],t:[25,3,6],tod:15,fov:62},              // Mapillary 255203872959894 (2015 panorama): the crossing at the north-east end
    back:{c:[25,32,1.7],t:[25,8,6],tod:15},                        // the yard behind (no photo)
    negable:{c:[-16,8,1.7],t:[0,6,6],tod:15},
    swgable:{c:[66,6,1.7],t:[50,6,6],tod:15},
    aerial:{c:[70,-55,45],t:[25,6,0],tod:13},
    top:{c:[25,6,110],t:[25,6.01,0],tod:13},
    night:{c:[18,-30,1.6],t:[20,0,5.5],tod:23,fov:58}}}};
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
  await p.evaluate(([v,bid,io,it])=>__q(`(()=>{const r=FX.recs.find(q=>q.id==='${bid}'),P=r.pts,o=P[${io}],t=P[${it}],l=Math.hypot(t[0]-o[0],t[1]-o[1]),R=[(t[0]-o[0])/l,(t[1]-o[1])/l],N=[R[1],-R[0]],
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
